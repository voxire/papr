/*!
 * glyph-image — low-level image manipulation primitives.
 * Wraps the `image` crate with Glyph-specific types and utilities.
 */

use image::{DynamicImage, GrayImage, ImageBuffer, RgbImage};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum ImageError {
    #[error("Failed to decode image: {0}")]
    Decode(#[from] image::ImageError),
    #[error("Image has unsupported format: {0}")]
    UnsupportedFormat(String),
    #[error("Image dimensions are invalid: {width}x{height}")]
    InvalidDimensions { width: u32, height: u32 },
}

pub type ImageResult<T> = Result<T, ImageError>;

/// Raw image data in RGBA byte order.
#[derive(Debug, Clone)]
pub struct RawImage {
    pub data: Vec<u8>,
    pub width: u32,
    pub height: u32,
    pub channels: u8,
}

impl RawImage {
    pub fn from_bytes(data: &[u8]) -> ImageResult<Self> {
        let img = image::load_from_memory(data)?;
        Ok(Self::from_dynamic(img))
    }

    pub fn from_dynamic(img: DynamicImage) -> Self {
        let rgb = img.to_rgb8();
        let (width, height) = rgb.dimensions();
        RawImage {
            data: rgb.into_raw(),
            width,
            height,
            channels: 3,
        }
    }

    pub fn to_dynamic(&self) -> ImageResult<DynamicImage> {
        match self.channels {
            3 => {
                let img: RgbImage =
                    ImageBuffer::from_raw(self.width, self.height, self.data.clone()).ok_or(
                        ImageError::InvalidDimensions {
                            width: self.width,
                            height: self.height,
                        },
                    )?;
                Ok(DynamicImage::ImageRgb8(img))
            }
            1 => {
                let img: GrayImage =
                    ImageBuffer::from_raw(self.width, self.height, self.data.clone()).ok_or(
                        ImageError::InvalidDimensions {
                            width: self.width,
                            height: self.height,
                        },
                    )?;
                Ok(DynamicImage::ImageLuma8(img))
            }
            c => Err(ImageError::UnsupportedFormat(format!("{c} channels"))),
        }
    }

    pub fn pixel_count(&self) -> usize {
        (self.width * self.height) as usize
    }
}

/// Convert an RGB image to grayscale using luminosity formula.
pub fn to_grayscale(img: &RawImage) -> RawImage {
    let mut gray = Vec::with_capacity(img.pixel_count());
    let channels = img.channels as usize;

    for chunk in img.data.chunks_exact(channels) {
        let r = chunk[0] as f32;
        let g = chunk[1] as f32;
        let b = if channels >= 3 { chunk[2] as f32 } else { g };
        let lum = 0.299 * r + 0.587 * g + 0.114 * b;
        gray.push(lum as u8);
    }

    RawImage {
        data: gray,
        width: img.width,
        height: img.height,
        channels: 1,
    }
}

/// Resize image to target dimensions using Lanczos3 resampling.
pub fn resize(img: &RawImage, target_width: u32, target_height: u32) -> ImageResult<RawImage> {
    let dynamic = img.to_dynamic()?;
    let resized = dynamic.resize_exact(
        target_width,
        target_height,
        image::imageops::FilterType::Lanczos3,
    );
    Ok(RawImage::from_dynamic(resized))
}

/// Resize preserving aspect ratio, fitting within max_dimension.
pub fn resize_fit(img: &RawImage, max_dimension: u32) -> ImageResult<RawImage> {
    let dynamic = img.to_dynamic()?;
    let resized = dynamic.resize(
        max_dimension,
        max_dimension,
        image::imageops::FilterType::Lanczos3,
    );
    Ok(RawImage::from_dynamic(resized))
}

/// Apply Gaussian blur for denoising.
pub fn denoise(img: &RawImage, sigma: f32) -> ImageResult<RawImage> {
    let dynamic = img.to_dynamic()?;
    let blurred = dynamic.blur(sigma);
    Ok(RawImage::from_dynamic(blurred))
}

/// Sharpen image using an unsharp mask.
pub fn sharpen(img: &RawImage, sigma: f32, threshold: i32) -> ImageResult<RawImage> {
    let dynamic = img.to_dynamic()?;
    let sharpened = dynamic.unsharpen(sigma, threshold);
    Ok(RawImage::from_dynamic(sharpened))
}

/// Normalize contrast by stretching histogram to full range.
pub fn normalize_contrast(img: &RawImage) -> RawImage {
    let min_val = img.data.iter().copied().min().unwrap_or(0);
    let max_val = img.data.iter().copied().max().unwrap_or(255);

    if min_val == max_val {
        return img.clone();
    }

    let range = (max_val - min_val) as f32;
    let normalized: Vec<u8> = img
        .data
        .iter()
        .map(|&p| (((p - min_val) as f32 / range) * 255.0) as u8)
        .collect();

    RawImage {
        data: normalized,
        width: img.width,
        height: img.height,
        channels: img.channels,
    }
}

/// Apply adaptive Otsu thresholding for binarization.
pub fn binarize_otsu(img: &RawImage) -> ImageResult<RawImage> {
    let gray = if img.channels == 1 {
        img.clone()
    } else {
        to_grayscale(img)
    };

    let threshold = otsu_threshold(&gray.data);
    let binary: Vec<u8> = gray
        .data
        .iter()
        .map(|&p| if p >= threshold { 255 } else { 0 })
        .collect();

    Ok(RawImage {
        data: binary,
        width: gray.width,
        height: gray.height,
        channels: 1,
    })
}

fn otsu_threshold(pixels: &[u8]) -> u8 {
    let mut histogram = [0usize; 256];
    for &p in pixels {
        histogram[p as usize] += 1;
    }

    let total = pixels.len() as f64;
    let mut sum = 0f64;
    for (i, &h) in histogram.iter().enumerate() {
        sum += i as f64 * h as f64;
    }

    let mut sum_b = 0f64;
    let mut w_b = 0usize;
    let mut max_var = 0f64;
    let mut threshold = 0u8;

    for (t, &h) in histogram.iter().enumerate() {
        w_b += h;
        if w_b == 0 {
            continue;
        }
        let w_f = total as usize - w_b;
        if w_f == 0 {
            break;
        }
        sum_b += t as f64 * h as f64;
        let mean_b = sum_b / w_b as f64;
        let mean_f = (sum - sum_b) / w_f as f64;
        let var = w_b as f64 * w_f as f64 * (mean_b - mean_f).powi(2);
        if var > max_var {
            max_var = var;
            threshold = t as u8;
        }
    }

    threshold
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_test_image(width: u32, height: u32) -> RawImage {
        let data = (0..(width * height * 3) as usize)
            .map(|i| (i % 256) as u8)
            .collect();
        RawImage {
            data,
            width,
            height,
            channels: 3,
        }
    }

    #[test]
    fn test_grayscale() {
        let img = make_test_image(10, 10);
        let gray = to_grayscale(&img);
        assert_eq!(gray.channels, 1);
        assert_eq!(gray.data.len(), 100);
    }

    #[test]
    fn test_normalize_contrast() {
        let img = RawImage {
            data: vec![100, 150, 200],
            width: 3,
            height: 1,
            channels: 1,
        };
        let normalized = normalize_contrast(&img);
        assert_eq!(normalized.data[0], 0);
        assert_eq!(*normalized.data.last().unwrap(), 255);
    }

    #[test]
    fn test_otsu_threshold() {
        let pixels: Vec<u8> = (0..=255u8).cycle().take(512).collect();
        let t = otsu_threshold(&pixels);
        assert!(t > 0 && t < 255);
    }
}

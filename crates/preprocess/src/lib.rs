/*!
 * glyph-preprocess — image preprocessing pipeline for OCR optimization.
 *
 * Provides a composable preprocessing pipeline that applies transformations
 * to raw image data before OCR. Each step is optional and configurable.
 */

use glyph_image::{
    binarize_otsu, denoise, normalize_contrast, resize_fit, sharpen, to_grayscale, RawImage,
};
use serde::{Deserialize, Serialize};
use thiserror::Error;
use tracing::debug;

#[derive(Debug, Error)]
pub enum PreprocessError {
    #[error("Image processing failed: {0}")]
    ImageError(#[from] glyph_image::ImageError),
    #[error("Invalid preprocessing options: {0}")]
    InvalidOptions(String),
}

pub type PreprocessResult<T> = Result<T, PreprocessError>;

/// Configuration for the preprocessing pipeline.
/// All fields are optional; omitting means "skip this step".
#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct PreprocessOptions {
    /// Maximum dimension (width or height) to resize to
    pub max_dimension: Option<u32>,
    /// Target exact width (preserves aspect ratio if height is None)
    pub target_width: Option<u32>,
    /// Target exact height (preserves aspect ratio if width is None)
    pub target_height: Option<u32>,
    /// Convert to grayscale
    pub grayscale: Option<bool>,
    /// Denoise with Gaussian blur (sigma value, e.g. 1.0)
    pub denoise_sigma: Option<f32>,
    /// Normalize contrast (histogram stretching)
    pub normalize_contrast: Option<bool>,
    /// Binarize with Otsu threshold
    pub binarize: Option<bool>,
    /// Sharpen (sigma, threshold)
    pub sharpen: Option<[f32; 2]>,
}

/// The result of a preprocessing pipeline run.
#[derive(Debug)]
pub struct PreprocessOutput {
    pub image: RawImage,
    pub steps_applied: Vec<String>,
}

/// Run the full preprocessing pipeline on a raw image buffer.
pub fn preprocess(data: &[u8], options: &PreprocessOptions) -> PreprocessResult<PreprocessOutput> {
    let mut img = RawImage::from_bytes(data)?;
    let mut steps = Vec::new();

    // 1. Resize
    if let Some(max_dim) = options.max_dimension {
        img = resize_fit(&img, max_dim)?;
        steps.push(format!("resize_fit({})", max_dim));
        debug!(
            "Applied resize_fit({}): {}x{}",
            max_dim, img.width, img.height
        );
    }

    // 2. Grayscale
    if options.grayscale.unwrap_or(false) {
        img = to_grayscale(&img);
        steps.push("grayscale".into());
        debug!("Applied grayscale");
    }

    // 3. Denoise
    if let Some(sigma) = options.denoise_sigma {
        img = denoise(&img, sigma)?;
        steps.push(format!("denoise(sigma={})", sigma));
        debug!("Applied denoise(sigma={})", sigma);
    }

    // 4. Normalize contrast
    if options.normalize_contrast.unwrap_or(false) {
        img = normalize_contrast(&img);
        steps.push("normalize_contrast".into());
        debug!("Applied normalize_contrast");
    }

    // 5. Sharpen
    if let Some([sigma, threshold]) = options.sharpen {
        img = sharpen(&img, sigma, threshold as i32)?;
        steps.push(format!("sharpen(sigma={}, threshold={})", sigma, threshold));
        debug!("Applied sharpen");
    }

    // 6. Binarize (last — needs grayscale)
    if options.binarize.unwrap_or(false) {
        img = binarize_otsu(&img)?;
        steps.push("binarize_otsu".into());
        debug!("Applied binarize_otsu");
    }

    Ok(PreprocessOutput {
        image: img,
        steps_applied: steps,
    })
}

/// Preset: optimized for document OCR (passport, ID, invoice)
pub fn preset_document() -> PreprocessOptions {
    PreprocessOptions {
        max_dimension: Some(2000),
        grayscale: Some(true),
        denoise_sigma: Some(0.5),
        normalize_contrast: Some(true),
        binarize: Some(false),
        ..Default::default()
    }
}

/// Preset: optimized for MRZ reading
pub fn preset_mrz() -> PreprocessOptions {
    PreprocessOptions {
        max_dimension: Some(1500),
        grayscale: Some(true),
        normalize_contrast: Some(true),
        binarize: Some(true),
        ..Default::default()
    }
}

/// Preset: optimized for printed text (receipts, invoices)
pub fn preset_text() -> PreprocessOptions {
    PreprocessOptions {
        max_dimension: Some(2000),
        grayscale: Some(true),
        denoise_sigma: Some(1.0),
        normalize_contrast: Some(true),
        sharpen: Some([1.5, 0.0]),
        ..Default::default()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_preset_document_options() {
        let opts = preset_document();
        assert_eq!(opts.max_dimension, Some(2000));
        assert_eq!(opts.grayscale, Some(true));
    }

    #[test]
    fn test_preset_mrz_binarizes() {
        let opts = preset_mrz();
        assert_eq!(opts.binarize, Some(true));
    }
}

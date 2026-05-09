/*!
 * glyph-pipeline — Rust-side pipeline orchestration.
 *
 * Coordinates the native preprocessing → inference → result serialization flow.
 * This crate is the bridge between the Rust domain logic and the napi-rs bindings.
 */

use glyph_image::RawImage;
use glyph_inference::{normalize_pixels, InputTensor, TensorShape};
use glyph_preprocess::{preprocess, PreprocessOptions};
use serde::{Deserialize, Serialize};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum PipelineError {
    #[error("Preprocessing error: {0}")]
    Preprocess(#[from] glyph_preprocess::PreprocessError),
    #[error("Inference error: {0}")]
    Inference(#[from] glyph_inference::InferenceError),
    #[error("Serialization error: {0}")]
    Serialize(#[from] serde_json::Error),
}

pub type PipelineResult<T> = Result<T, PipelineError>;

/// A detected text region from native inference
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DetectedRegion {
    pub text: String,
    pub confidence: f32,
    pub bounding_box: BoundingBox,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BoundingBox {
    pub x: f32,
    pub y: f32,
    pub width: f32,
    pub height: f32,
}

/// Pipeline input
#[derive(Debug)]
pub struct PipelineInput {
    pub image_data: Vec<u8>,
    pub preprocess_options: PreprocessOptions,
}

/// Pipeline output
#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PipelineOutput {
    pub regions: Vec<DetectedRegion>,
    pub processing_ms: u64,
    pub steps_applied: Vec<String>,
}

/// Run the native preprocessing pipeline.
pub fn run_preprocess(
    image_data: &[u8],
    options: &PreprocessOptions,
) -> PipelineResult<(RawImage, Vec<String>)> {
    let output = preprocess(image_data, options)?;
    Ok((output.image, output.steps_applied))
}

/// Convert a preprocessed image to a float tensor for ONNX inference.
pub fn image_to_tensor(img: &RawImage) -> InputTensor {
    let float_data = normalize_pixels(&img.data);
    let (h, w, c) = (
        img.height as usize,
        img.width as usize,
        img.channels as usize,
    );

    InputTensor {
        name: "input".to_string(),
        data: float_data,
        shape: TensorShape::new(vec![1, c, h, w]), // NCHW format
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_pipeline_preprocess() {
        // Create a minimal 2x2 RGB image (JPEG-like bytes are not valid but test error handling)
        let fake_data = vec![0u8; 100]; // will fail to decode — test error propagation
        let opts = PreprocessOptions::default();
        let result = run_preprocess(&fake_data, &opts);
        // Should fail gracefully (invalid image data)
        assert!(result.is_err());
    }
}

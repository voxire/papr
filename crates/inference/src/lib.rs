/*!
 * glyph-inference — ONNX runtime abstraction layer.
 *
 * Provides a unified interface for running ONNX models for OCR tasks.
 * Supports CPU (default) with optional GPU via feature flags.
 *
 * This crate intentionally avoids depending on ort/onnxruntime directly
 * in the workspace so that the native bindings crate can feature-gate it.
 */

use thiserror::Error;

#[derive(Debug, Error)]
pub enum InferenceError {
    #[error("Model load failed: {0}")]
    ModelLoad(String),
    #[error("Inference execution failed: {0}")]
    Execution(String),
    #[error("Input shape mismatch: expected {expected:?}, got {got:?}")]
    ShapeMismatch {
        expected: Vec<usize>,
        got: Vec<usize>,
    },
    #[error("Output tensor not found: {0}")]
    OutputNotFound(String),
}

pub type InferenceResult<T> = Result<T, InferenceError>;

/// Tensor shape descriptor
#[derive(Debug, Clone)]
pub struct TensorShape {
    pub dims: Vec<usize>,
}

impl TensorShape {
    pub fn new(dims: impl Into<Vec<usize>>) -> Self {
        TensorShape { dims: dims.into() }
    }

    pub fn total_elements(&self) -> usize {
        self.dims.iter().product()
    }
}

/// A named input tensor for ONNX inference
#[derive(Debug)]
pub struct InputTensor {
    pub name: String,
    pub data: Vec<f32>,
    pub shape: TensorShape,
}

/// A named output tensor from ONNX inference
#[derive(Debug)]
pub struct OutputTensor {
    pub name: String,
    pub data: Vec<f32>,
    pub shape: TensorShape,
}

/// Backend capability flags
#[derive(Debug, Clone)]
pub struct BackendCapabilities {
    pub supports_gpu: bool,
    pub supports_cpu: bool,
    pub max_batch_size: Option<usize>,
    pub name: String,
}

/// Trait for ONNX inference backends
pub trait InferenceBackend: Send + Sync {
    fn capabilities(&self) -> BackendCapabilities;

    fn run(
        &self,
        inputs: Vec<InputTensor>,
        output_names: &[&str],
    ) -> InferenceResult<Vec<OutputTensor>>;
}

/// Stub backend for testing without ONNX runtime
pub struct StubBackend {
    pub model_name: String,
}

impl InferenceBackend for StubBackend {
    fn capabilities(&self) -> BackendCapabilities {
        BackendCapabilities {
            supports_gpu: false,
            supports_cpu: true,
            max_batch_size: Some(1),
            name: format!("stub({})", self.model_name),
        }
    }

    fn run(
        &self,
        inputs: Vec<InputTensor>,
        output_names: &[&str],
    ) -> InferenceResult<Vec<OutputTensor>> {
        // Return zero tensors for each requested output
        Ok(output_names
            .iter()
            .map(|&name| OutputTensor {
                name: name.to_string(),
                data: vec![
                    0.0;
                    inputs
                        .first()
                        .map(|i| i.shape.total_elements())
                        .unwrap_or(1)
                ],
                shape: TensorShape::new(vec![1]),
            })
            .collect())
    }
}

/// Normalize image pixels to [0, 1] float range
pub fn normalize_pixels(data: &[u8]) -> Vec<f32> {
    data.iter().map(|&p| p as f32 / 255.0).collect()
}

/// Convert CHW (channels-first) to HWC (channels-last) layout
pub fn chw_to_hwc(data: &[f32], c: usize, h: usize, w: usize) -> Vec<f32> {
    let mut result = vec![0f32; c * h * w];
    for ci in 0..c {
        for hi in 0..h {
            for wi in 0..w {
                result[hi * w * c + wi * c + ci] = data[ci * h * w + hi * w + wi];
            }
        }
    }
    result
}

/// Convert HWC to CHW layout
pub fn hwc_to_chw(data: &[f32], h: usize, w: usize, c: usize) -> Vec<f32> {
    let mut result = vec![0f32; c * h * w];
    for ci in 0..c {
        for hi in 0..h {
            for wi in 0..w {
                result[ci * h * w + hi * w + wi] = data[hi * w * c + wi * c + ci];
            }
        }
    }
    result
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_stub_backend() {
        let backend = StubBackend {
            model_name: "test".into(),
        };
        let caps = backend.capabilities();
        assert!(caps.supports_cpu);
        assert!(!caps.supports_gpu);
    }

    #[test]
    fn test_normalize_pixels() {
        let pixels = vec![0u8, 128, 255];
        let normalized = normalize_pixels(&pixels);
        assert!((normalized[0] - 0.0).abs() < 1e-6);
        assert!((normalized[2] - 1.0).abs() < 1e-6);
    }

    #[test]
    fn test_shape_total_elements() {
        let shape = TensorShape::new(vec![2, 3, 4]);
        assert_eq!(shape.total_elements(), 24);
    }
}

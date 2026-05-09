/*!
 * glyph-bindings — napi-rs Node.js bindings for Glyph native operations.
 *
 * Exposes Rust preprocessing and inference functionality to TypeScript.
 * All public functions/classes must be #[napi] annotated.
 */

#![deny(clippy::all)]

use napi::bindgen_prelude::*;
use napi_derive::napi;
use serde::{Deserialize, Serialize};

use glyph_preprocess::{PreprocessOptions, preprocess, preset_document, preset_mrz, preset_text};

// ---------------------------------------------------------------------------
// Type re-exports to JavaScript
// ---------------------------------------------------------------------------

#[napi(object)]
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JsPreprocessOptions {
    pub max_dimension: Option<u32>,
    pub target_width: Option<u32>,
    pub target_height: Option<u32>,
    pub grayscale: Option<bool>,
    pub denoise_sigma: Option<f64>,
    pub normalize_contrast: Option<bool>,
    pub binarize: Option<bool>,
    pub sharpen_sigma: Option<f64>,
    pub sharpen_threshold: Option<f64>,
}

#[napi(object)]
pub struct JsPreprocessResult {
    /// Processed image data as a Buffer (RGB or grayscale bytes)
    pub data: Buffer,
    pub width: u32,
    pub height: u32,
    pub channels: u32,
    pub steps_applied: Vec<String>,
}

// ---------------------------------------------------------------------------
// Preprocessing functions
// ---------------------------------------------------------------------------

/// Preprocess an image buffer with configurable options.
/// Returns the processed image data, dimensions, and applied steps.
#[napi]
pub fn preprocess_image(
    data: Buffer,
    options: Option<JsPreprocessOptions>,
) -> napi::Result<JsPreprocessResult> {
    let opts = options.map(|o| js_to_preprocess_opts(o)).unwrap_or_default();
    let result = preprocess(&data, &opts)
        .map_err(|e| napi::Error::from_reason(e.to_string()))?;

    Ok(JsPreprocessResult {
        data: Buffer::from(result.image.data),
        width: result.image.width,
        height: result.image.height,
        channels: result.image.channels as u32,
        steps_applied: result.steps_applied,
    })
}

/// Apply the "document" preprocessing preset (good for passports, IDs, invoices).
#[napi]
pub fn preprocess_document(data: Buffer) -> napi::Result<JsPreprocessResult> {
    let opts = preset_document();
    let result = preprocess(&data, &opts)
        .map_err(|e| napi::Error::from_reason(e.to_string()))?;

    Ok(JsPreprocessResult {
        data: Buffer::from(result.image.data),
        width: result.image.width,
        height: result.image.height,
        channels: result.image.channels as u32,
        steps_applied: result.steps_applied,
    })
}

/// Apply the "MRZ" preprocessing preset (optimized for passport MRZ zone reading).
#[napi]
pub fn preprocess_mrz(data: Buffer) -> napi::Result<JsPreprocessResult> {
    let opts = preset_mrz();
    let result = preprocess(&data, &opts)
        .map_err(|e| napi::Error::from_reason(e.to_string()))?;

    Ok(JsPreprocessResult {
        data: Buffer::from(result.image.data),
        width: result.image.width,
        height: result.image.height,
        channels: result.image.channels as u32,
        steps_applied: result.steps_applied,
    })
}

/// Apply the "text" preprocessing preset (optimized for printed text).
#[napi]
pub fn preprocess_text(data: Buffer) -> napi::Result<JsPreprocessResult> {
    let opts = preset_text();
    let result = preprocess(&data, &opts)
        .map_err(|e| napi::Error::from_reason(e.to_string()))?;

    Ok(JsPreprocessResult {
        data: Buffer::from(result.image.data),
        width: result.image.width,
        height: result.image.height,
        channels: result.image.channels as u32,
        steps_applied: result.steps_applied,
    })
}

// ---------------------------------------------------------------------------
// Version info
// ---------------------------------------------------------------------------

#[napi]
pub fn native_version() -> String {
    env!("CARGO_PKG_VERSION").to_string()
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

fn js_to_preprocess_opts(o: JsPreprocessOptions) -> PreprocessOptions {
    PreprocessOptions {
        max_dimension: o.max_dimension,
        target_width: o.target_width,
        target_height: o.target_height,
        grayscale: o.grayscale,
        denoise_sigma: o.denoise_sigma.map(|s| s as f32),
        normalize_contrast: o.normalize_contrast,
        binarize: o.binarize,
        sharpen: match (o.sharpen_sigma, o.sharpen_threshold) {
            (Some(sigma), Some(threshold)) => Some([sigma as f32, threshold as f32]),
            (Some(sigma), None) => Some([sigma as f32, 0.0]),
            _ => None,
        },
        ..Default::default()
    }
}

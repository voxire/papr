/*!
 * glyph-pdf — PDF rasterization utilities.
 *
 * Converts PDF pages into RawImage instances for OCR processing.
 * Currently provides a stub with the interface; full implementation
 * requires linking against a PDF rendering library (e.g., pdfium, mupdf).
 *
 * Phase 3 will add actual PDF rendering support.
 */

use thiserror::Error;

#[derive(Debug, Error)]
pub enum PdfError {
    #[error("PDF parsing failed: {0}")]
    Parse(String),
    #[error("PDF rendering failed at page {page}: {reason}")]
    Render { page: u32, reason: String },
    #[error("PDF has no pages")]
    NoPages,
    #[error("PDF is encrypted")]
    Encrypted,
    #[error("Feature not yet implemented: {0}")]
    NotImplemented(String),
}

pub type PdfResult<T> = Result<T, PdfError>;

/// Configuration for PDF rasterization
#[derive(Debug, Clone)]
pub struct PdfRasterizeOptions {
    /// DPI for rasterization (default: 150)
    pub dpi: u32,
    /// Page range to rasterize (None = all pages)
    pub page_range: Option<std::ops::Range<u32>>,
    /// Whether to render with anti-aliasing
    pub anti_aliasing: bool,
}

impl Default for PdfRasterizeOptions {
    fn default() -> Self {
        PdfRasterizeOptions {
            dpi: 150,
            page_range: None,
            anti_aliasing: true,
        }
    }
}

/// PDF page information
#[derive(Debug, Clone)]
pub struct PdfPageInfo {
    pub index: u32,
    pub width_pts: f32,
    pub height_pts: f32,
}

/// Stub: get page count from PDF data
pub fn get_page_count(_data: &[u8]) -> PdfResult<u32> {
    Err(PdfError::NotImplemented(
        "PDF rendering requires linking against a PDF library. \
        Install pdfium or mupdf and enable the 'pdf-rendering' feature."
            .to_string(),
    ))
}

/// A rasterized PDF page (raw RGB bytes)
#[derive(Debug)]
pub struct PdfPage {
    pub data: Vec<u8>,
    pub width: u32,
    pub height: u32,
    pub channels: u8,
}

/// Stub: rasterize a single PDF page to raw RGB bytes
pub fn rasterize_page(
    _data: &[u8],
    _page_index: u32,
    _options: &PdfRasterizeOptions,
) -> PdfResult<PdfPage> {
    Err(PdfError::NotImplemented(
        "PDF rendering requires linking against a PDF library.".to_string(),
    ))
}

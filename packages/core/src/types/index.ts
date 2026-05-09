/**
 * Core type definitions for @voxire/glyph
 * These types form the stable contract between all pipeline stages.
 */

// ---------------------------------------------------------------------------
// Primitives
// ---------------------------------------------------------------------------

export type Confidence = number; // 0.0 – 1.0

export type Milliseconds = number;

export type Base64 = string;

export type FilePath = string;

export type MimeType = string;

// ---------------------------------------------------------------------------
// Input types
// ---------------------------------------------------------------------------

export type ImageFormat = 'jpeg' | 'png' | 'webp' | 'tiff' | 'bmp' | 'gif';

export type DocumentFormat = 'image' | 'pdf' | 'tiff-multipage';

export interface RawInput {
  /** Raw binary buffer of the document */
  data: Buffer | Uint8Array;
  /** MIME type of the input */
  mimeType: MimeType;
  /** Optional source path for diagnostics */
  sourcePath?: FilePath;
  /** Optional metadata attached by the caller */
  metadata?: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Image representation (output of preprocessing)
// ---------------------------------------------------------------------------

export interface ProcessedImage {
  /** Raw pixel data in RGBA format */
  data: Uint8Array;
  width: number;
  height: number;
  channels: 1 | 3 | 4;
  /** Color space of the image data */
  colorSpace: 'rgb' | 'rgba' | 'grayscale';
  /** DPI resolution if known */
  dpi?: number;
  /** Page index (0-based) for multi-page documents */
  pageIndex?: number;
}

// ---------------------------------------------------------------------------
// OCR blocks (output of OCR providers)
// ---------------------------------------------------------------------------

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface OcrWord {
  text: string;
  confidence: Confidence;
  boundingBox: BoundingBox;
}

export interface OcrLine {
  text: string;
  confidence: Confidence;
  boundingBox: BoundingBox;
  words: OcrWord[];
}

export interface OcrBlock {
  /** Block-level text (joined lines) */
  text: string;
  confidence: Confidence;
  boundingBox: BoundingBox;
  lines: OcrLine[];
  /** Page index (0-based) for multi-page documents */
  pageIndex: number;
  /** Detected language if available */
  language?: string;
}

export interface OcrResult {
  /** All extracted blocks across all pages */
  blocks: OcrBlock[];
  /** Full document text (all blocks joined) */
  fullText: string;
  /** Provider-level confidence score (0–1) */
  confidence: Confidence;
  /** Number of pages processed */
  pageCount: number;
  /** Time taken by the OCR provider in ms */
  ocrMs: Milliseconds;
  /** Name of the provider that produced this result */
  provider: string;
  /** Provider-specific raw output if preserved */
  raw?: unknown;
}

// ---------------------------------------------------------------------------
// Parsed fields (output of parsers)
// ---------------------------------------------------------------------------

export interface FieldValueArray extends Array<FieldValue> {}
export interface FieldValueRecord extends Record<string, FieldValue> {}
export type FieldValue = string | number | boolean | null | FieldValueArray | FieldValueRecord;

export interface ParsedField {
  /** Extracted field value */
  value: FieldValue;
  /** Confidence of this specific field extraction */
  confidence: Confidence;
  /** Whether this field passed validation */
  valid?: boolean;
  /** Source OCR text that produced this field */
  rawText?: string;
  /** Normalized representation if applicable */
  normalized?: string;
}

export type ParsedFields = Record<string, ParsedField | undefined>;

// ---------------------------------------------------------------------------
// Document output schema
// ---------------------------------------------------------------------------

export interface DocumentWarning {
  code: string;
  message: string;
  field?: string;
  severity: 'low' | 'medium' | 'high';
}

export interface DocumentMetadata {
  /** OCR provider used */
  provider: string;
  /** Total processing time in ms */
  processingMs: Milliseconds;
  /** Input MIME type */
  mimeType: MimeType;
  /** Number of pages processed */
  pageCount: number;
  /** Glyph SDK version */
  glyphVersion?: string;
  /** Arbitrary pipeline metadata */
  pipeline?: Record<string, unknown>;
}

export interface GlyphDocument<T extends ParsedFields = ParsedFields> {
  /** Detected or declared document type */
  documentType: string;
  /** Overall document confidence */
  confidence: Confidence;
  /** Extracted structured fields */
  fields: T;
  /** Raw OCR blocks for downstream use */
  blocks: OcrBlock[];
  /** Validation and parsing warnings */
  warnings: DocumentWarning[];
  /** Pipeline metadata */
  metadata: DocumentMetadata;
}

// ---------------------------------------------------------------------------
// Plugin / hook events
// ---------------------------------------------------------------------------

export type HookName =
  | 'beforePreprocess'
  | 'afterPreprocess'
  | 'beforeOcr'
  | 'afterOcr'
  | 'beforeParse'
  | 'afterParse'
  | 'beforeValidate'
  | 'afterValidate'
  | 'beforeOutput'
  | 'afterOutput';

export interface HookContext<T = unknown> {
  hookName: HookName;
  data: T;
  pipelineId: string;
  metadata: Record<string, unknown>;
}

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

export type GlyphErrorCode =
  | 'INPUT_ERROR'
  | 'PREPROCESS_ERROR'
  | 'OCR_ERROR'
  | 'PARSE_ERROR'
  | 'VALIDATION_ERROR'
  | 'OUTPUT_ERROR'
  | 'PROVIDER_ERROR'
  | 'NATIVE_ERROR'
  | 'TIMEOUT_ERROR'
  | 'UNKNOWN_ERROR';

export class GlyphError extends Error {
  constructor(
    message: string,
    public readonly code: GlyphErrorCode,
    public override readonly cause?: unknown,
  ) {
    super(message);
    this.name = 'GlyphError';
  }
}

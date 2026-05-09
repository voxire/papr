import type { ProcessedImage, RawInput } from '../types/index.js';

/**
 * PreprocessorOptions — controls applied preprocessing steps.
 * All fields are optional; omitting a key means "use pipeline default".
 */
export interface PreprocessorOptions {
  /** Target output width in px (aspect ratio preserved if only width or height given) */
  targetWidth?: number;
  targetHeight?: number;
  /** Convert to grayscale before OCR */
  grayscale?: boolean;
  /** Apply noise reduction */
  denoise?: boolean;
  /** Correct skew/rotation */
  deskew?: boolean;
  /** Normalize histogram / lighting */
  normalizeContrast?: boolean;
  /** Apply adaptive thresholding for binarization */
  binarize?: boolean;
  /** Sharpen image */
  sharpen?: boolean;
  /** DPI target to use during PDF rasterization */
  pdfDpi?: number;
  /** Perspective/warp correction */
  perspectiveCorrection?: boolean;
  /** Arbitrary provider-specific options */
  [key: string]: unknown;
}

/**
 * Preprocessor — transforms raw input into one or more processed images
 * ready for OCR. Multi-page documents produce multiple ProcessedImage items.
 */
export interface Preprocessor {
  readonly name: string;

  preprocess(input: RawInput, options?: PreprocessorOptions): Promise<ProcessedImage[]>;
}

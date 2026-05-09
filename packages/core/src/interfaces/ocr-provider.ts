import type { Confidence, OcrResult, ProcessedImage } from '../types/index.js';

export interface OcrProviderOptions {
  /** Language hints (ISO 639-1 codes, e.g. ['en', 'fr']) */
  languages?: string[];
  /** Minimum word confidence threshold (0–1); words below are discarded */
  minWordConfidence?: Confidence;
  /** Whether to preserve raw provider output in the result */
  preserveRaw?: boolean;
  /** Timeout in ms for provider execution */
  timeoutMs?: number;
  /** Provider-specific passthrough options */
  [key: string]: unknown;
}

export interface OcrProviderInfo {
  name: string;
  version: string;
  supportsMultiPage: boolean;
  requiresNetwork: boolean;
  supportedLanguages?: string[];
}

/**
 * OcrProvider — the core abstraction for any OCR engine.
 * Implementations can wrap local engines (RapidOCR, Tesseract) or
 * cloud APIs (AWS Textract, Google Cloud Vision).
 */
export interface OcrProvider {
  readonly info: OcrProviderInfo;

  /**
   * Initialize the provider (load models, warm up connections, etc.)
   * Called once before the first `recognize` call.
   */
  initialize(): Promise<void>;

  /**
   * Run OCR on one or more processed images.
   * Multi-page documents pass all pages; the provider returns a unified OcrResult.
   */
  recognize(images: ProcessedImage[], options?: OcrProviderOptions): Promise<OcrResult>;

  /**
   * Release provider resources (model handles, connections, etc.)
   */
  dispose(): Promise<void>;
}

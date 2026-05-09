import type { GlyphDocument, OcrResult, ParsedFields } from '../types/index.js';

export interface ParserOptions {
  /** Parser-specific configuration passthrough */
  [key: string]: unknown;
}

export interface ParserInfo {
  name: string;
  version: string;
  documentType: string;
  description?: string;
}

/**
 * DocumentParser — transforms an OcrResult into structured ParsedFields.
 * Parsers are completely independent of OCR logic; they work purely on
 * OCR text/blocks to extract domain-specific fields.
 *
 * Parsers must NEVER contain OCR logic.
 * Parsers must NEVER be coupled to a specific OCR provider.
 */
export interface DocumentParser<T extends ParsedFields = ParsedFields> {
  readonly info: ParserInfo;

  /**
   * Returns true if this parser believes it can handle the given OCR output.
   * Used for auto-detection when documentType is not specified.
   */
  canParse(ocrResult: OcrResult): boolean;

  /**
   * Parse an OcrResult into a typed document with structured fields.
   */
  parse(ocrResult: OcrResult, options?: ParserOptions): Promise<GlyphDocument<T>>;
}

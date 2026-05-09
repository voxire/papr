import type { GlyphDocument, ParsedFields } from '../types/index.js';

export interface OutputOptions {
  /** Whether to include raw OCR blocks in the output */
  includeBlocks?: boolean;
  /** Whether to include low-confidence warnings in output */
  includeWarnings?: boolean;
  /** Confidence threshold below which fields are omitted */
  minConfidence?: number;
  /** Formatter-specific options */
  [key: string]: unknown;
}

export interface OutputFormatterInfo {
  name: string;
  mimeType: string;
  description?: string;
}

/**
 * OutputFormatter — transforms a GlyphDocument into a serialized output.
 * Outputs are format-specific: JSON, CSV, plain text, custom API payloads, etc.
 */
export interface OutputFormatter<T extends ParsedFields = ParsedFields, TOutput = string> {
  readonly info: OutputFormatterInfo;

  format(document: GlyphDocument<T>, options?: OutputOptions): Promise<TOutput>;
}

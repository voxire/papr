/**
 * GenericParser — fallback parser that extracts key-value pairs
 * from unstructured OCR text using configurable patterns.
 * Useful as a starting point for custom parsers.
 */
import type { GlyphDocument, OcrResult, ParsedField, ParsedFields, ParserInfo, ParserOptions } from '@voxire/core';
import { BaseParser } from '../base.js';

export interface GenericFields extends ParsedFields {
  [key: string]: ParsedField;
}

export interface GenericParserConfig {
  /** Named regex patterns to extract fields. Capture group 1 is the value. */
  patterns?: Record<string, RegExp>;
  /** Reported document type */
  documentType?: string;
}

export class GenericParser extends BaseParser<GenericFields> {
  readonly info: ParserInfo = {
    name: 'generic',
    version: '0.1.0',
    documentType: 'generic',
    description: 'Extracts key-value fields using configurable regex patterns',
  };

  constructor(private readonly config: GenericParserConfig = {}) {
    super();
  }

  canParse(_ocrResult: OcrResult): boolean {
    return true; // Always accepts — intended as fallback
  }

  protected async doParse(
    ocrResult: OcrResult,
    _options?: ParserOptions,
  ): Promise<GlyphDocument<GenericFields>> {
    const text = this.allText(ocrResult);
    const fields: GenericFields = {};

    for (const [name, pattern] of Object.entries(this.config.patterns ?? {})) {
      const match = this.findPattern(text, pattern);
      fields[name] = this.makeField(match, match ? 0.8 : 0, text);
    }

    return this.makeDocument(
      this.config.documentType ?? 'generic',
      fields,
      ocrResult,
    );
  }
}

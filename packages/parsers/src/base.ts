import type {
  DocumentParser,
  GlyphDocument,
  OcrBlock,
  OcrResult,
  ParsedField,
  ParsedFields,
  ParserInfo,
  ParserOptions,
} from '@voxire/core';

/**
 * BaseParser — shared utilities for document parsers.
 * Parsers extend this class and implement `doParse`.
 */
export abstract class BaseParser<T extends ParsedFields> implements DocumentParser<T> {
  abstract readonly info: ParserInfo;

  abstract canParse(ocrResult: OcrResult): boolean;

  async parse(ocrResult: OcrResult, options?: ParserOptions): Promise<GlyphDocument<T>> {
    return this.doParse(ocrResult, options);
  }

  protected abstract doParse(
    ocrResult: OcrResult,
    options?: ParserOptions,
  ): Promise<GlyphDocument<T>>;

  // ---------------------------------------------------------------------------
  // Utility helpers available to all parsers
  // ---------------------------------------------------------------------------

  protected allText(ocrResult: OcrResult): string {
    return ocrResult.fullText;
  }

  protected blockTexts(ocrResult: OcrResult): string[] {
    return ocrResult.blocks.map((b) => b.text);
  }

  protected findPattern(text: string, pattern: RegExp): string | null {
    return pattern.exec(text)?.[1] ?? null;
  }

  protected makeField(
    value: string | null | undefined,
    confidence: number,
    rawText?: string,
  ): ParsedField {
    return {
      value: value ?? null,
      confidence,
      rawText,
    };
  }

  protected makeDocument(
    documentType: string,
    fields: T,
    ocrResult: OcrResult,
    overrides: Partial<GlyphDocument<T>> = {},
  ): GlyphDocument<T> {
    const confidence =
      Object.values(fields).reduce((sum: number, f) => sum + ((f as ParsedField).confidence ?? 0), 0) /
      Math.max(Object.keys(fields).length, 1);

    return {
      documentType,
      confidence,
      fields,
      blocks: ocrResult.blocks,
      warnings: [],
      metadata: {
        provider: ocrResult.provider,
        processingMs: ocrResult.ocrMs,
        mimeType: 'unknown',
        pageCount: ocrResult.pageCount,
      },
      ...overrides,
    };
  }

  protected blocksOnPage(ocrResult: OcrResult, pageIndex: number): OcrBlock[] {
    return ocrResult.blocks.filter((b) => b.pageIndex === pageIndex);
  }
}

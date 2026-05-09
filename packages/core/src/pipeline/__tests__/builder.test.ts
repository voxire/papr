import { describe, it, expect, vi } from 'vitest';
import { PipelineBuilder } from '../builder.js';
import type { OcrProvider, OcrProviderInfo, OcrProviderOptions } from '../../interfaces/ocr-provider.js';
import type { OcrResult, ProcessedImage } from '../../types/index.js';
import type { DocumentParser, ParserOptions } from '../../interfaces/parser.js';
import type { GlyphDocument, ParsedFields } from '../../types/index.js';

// Minimal mock OCR provider
class MinimalOcrProvider implements OcrProvider {
  readonly info: OcrProviderInfo = {
    name: 'test',
    version: '1.0.0',
    supportsMultiPage: false,
    requiresNetwork: false,
  };

  async initialize() {}
  async dispose() {}

  async recognize(_images: ProcessedImage[], _options?: OcrProviderOptions): Promise<OcrResult> {
    return {
      blocks: [{ text: 'hello world', confidence: 0.99, boundingBox: { x: 0, y: 0, width: 100, height: 20 }, lines: [], pageIndex: 0 }],
      fullText: 'hello world',
      confidence: 0.99,
      pageCount: 1,
      ocrMs: 10,
      provider: 'test',
    };
  }
}

// Minimal mock parser
class MinimalParser implements DocumentParser {
  readonly info = { name: 'test', version: '1.0.0', documentType: 'test' };

  canParse() { return true; }

  async parse(ocrResult: OcrResult): Promise<GlyphDocument> {
    return {
      documentType: 'test',
      confidence: 0.99,
      fields: {},
      blocks: ocrResult.blocks,
      warnings: [],
      metadata: {
        provider: ocrResult.provider,
        processingMs: 0,
        mimeType: 'test',
        pageCount: 1,
      },
    };
  }
}

describe('PipelineBuilder', () => {
  it('throws if OCR provider is missing', () => {
    expect(() =>
      new PipelineBuilder()
        .useParser(new MinimalParser())
        .build()
    ).toThrow('OCR provider is required');
  });

  it('throws if parser is missing', () => {
    expect(() =>
      new PipelineBuilder()
        .useOCR(new MinimalOcrProvider())
        .build()
    ).toThrow('parser is required');
  });

  it('builds and runs a minimal pipeline', async () => {
    const pipeline = new PipelineBuilder()
      .useOCR(new MinimalOcrProvider())
      .useParser(new MinimalParser())
      .build();

    const result = await pipeline.run(Buffer.from('test'));
    expect(result.documentType).toBe('test');
    expect(result.blocks[0]?.text).toBe('hello world');

    await pipeline.dispose();
  });

  it('fires lifecycle hooks', async () => {
    const beforeOcr = vi.fn();
    const afterOcr = vi.fn();

    const pipeline = new PipelineBuilder()
      .useOCR(new MinimalOcrProvider())
      .useParser(new MinimalParser())
      .on('beforeOcr', beforeOcr)
      .on('afterOcr', afterOcr)
      .build();

    await pipeline.run(Buffer.from('test'));
    expect(beforeOcr).toHaveBeenCalledOnce();
    expect(afterOcr).toHaveBeenCalledOnce();

    await pipeline.dispose();
  });
});

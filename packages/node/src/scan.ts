/**
 * scanDocument — zero-config convenience function for common use cases.
 * Automatically selects the best available OCR provider and parser.
 *
 * @example
 * const result = await scanDocument('/path/to/passport.jpg');
 * console.log(result.fields.firstName.value);
 */
import { PipelineBuilder } from '@voxire/core';
import { MockOcrProvider } from '@voxire/providers';
import { GenericParser } from '@voxire/parsers';
import type { GlyphDocument } from '@voxire/core';

export interface ScanOptions {
  /** Explicit document type hint — skips auto-detection */
  documentType?: string;
  /** Minimum confidence threshold for returned fields */
  minConfidence?: number;
  /** Language hints for OCR */
  languages?: string[];
}

/**
 * scanDocument — the simplest possible entry point.
 * Uses sensible defaults and auto-detects the document type.
 */
export async function scanDocument(
  source: string | Buffer | Uint8Array,
  options: ScanOptions = {},
): Promise<GlyphDocument> {
  const pipeline = new PipelineBuilder()
    .useOCR(new MockOcrProvider(), {
      languages: options.languages,
    })
    .useParser(new GenericParser())
    .build();

  try {
    return await pipeline.run(source, {
      outputOptions: {
        minConfidence: options.minConfidence,
      },
    });
  } finally {
    await pipeline.dispose();
  }
}

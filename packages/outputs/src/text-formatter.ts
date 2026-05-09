import type {
  GlyphDocument,
  OutputFormatter,
  OutputFormatterInfo,
  OutputOptions,
  ParsedFields,
} from '@voxire/core';

/**
 * TextFormatter — returns the raw OCR full text string.
 */
export class TextFormatter<T extends ParsedFields> implements OutputFormatter<T, string> {
  readonly info: OutputFormatterInfo = {
    name: 'text',
    mimeType: 'text/plain',
    description: 'Returns raw OCR full text',
  };

  async format(document: GlyphDocument<T>, _options?: OutputOptions): Promise<string> {
    return document.blocks.map((b) => b.text).join('\n');
  }
}

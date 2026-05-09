import type {
  GlyphDocument,
  OutputFormatter,
  OutputFormatterInfo,
  OutputOptions,
  ParsedFields,
} from '@voxire/core';

/**
 * FlatJsonFormatter — serializes only the field values (no confidence metadata).
 * Useful for downstream APIs that just need flat key→value data.
 */
export class FlatJsonFormatter<T extends ParsedFields> implements OutputFormatter<T, Record<string, unknown>> {
  readonly info: OutputFormatterInfo = {
    name: 'flat-json',
    mimeType: 'application/json',
    description: 'Returns flat key→value field map without confidence metadata',
  };

  async format(
    document: GlyphDocument<T>,
    options: OutputOptions = {},
  ): Promise<Record<string, unknown>> {
    const minConf = options.minConfidence ?? 0;
    const result: Record<string, unknown> = {
      documentType: document.documentType,
      confidence: document.confidence,
    };

    for (const [key, field] of Object.entries(document.fields)) {
      if (field && field.confidence >= minConf) {
        result[key] = field.value;
      }
    }

    return result;
  }
}

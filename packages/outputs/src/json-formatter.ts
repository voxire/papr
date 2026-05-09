import type {
  GlyphDocument,
  OutputFormatter,
  OutputFormatterInfo,
  OutputOptions,
  ParsedFields,
} from '@voxire/core';

/**
 * JsonFormatter — serializes a GlyphDocument to a stable JSON string.
 * This is the default output format.
 */
export class JsonFormatter<T extends ParsedFields> implements OutputFormatter<T, string> {
  readonly info: OutputFormatterInfo = {
    name: 'json',
    mimeType: 'application/json',
    description: 'Serializes documents to JSON',
  };

  async format(document: GlyphDocument<T>, options: OutputOptions = {}): Promise<string> {
    const output: Record<string, unknown> = {
      documentType: document.documentType,
      confidence: document.confidence,
      fields: this.mapFields(document, options),
      metadata: document.metadata,
    };

    if (options.includeBlocks !== false) {
      output['blocks'] = document.blocks;
    }

    if (options.includeWarnings !== false) {
      output['warnings'] = document.warnings;
    }

    return JSON.stringify(output, null, 2);
  }

  private mapFields(document: GlyphDocument<T>, options: OutputOptions): Record<string, unknown> {
    const minConf = options.minConfidence ?? 0;
    const result: Record<string, unknown> = {};

    for (const [key, field] of Object.entries(document.fields)) {
      if (field && field.confidence >= minConf) {
        result[key] = {
          value: field.value,
          confidence: field.confidence,
          ...(field.valid !== undefined ? { valid: field.valid } : {}),
          ...(field.normalized ? { normalized: field.normalized } : {}),
        };
      }
    }

    return result;
  }
}

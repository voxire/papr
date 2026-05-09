import type {
  GlyphDocument,
  OutputFormatter,
  OutputFormatterInfo,
  OutputOptions,
  ParsedFields,
} from '@voxire/core';

/**
 * CsvFormatter — serializes field values as a CSV string.
 * Row 1: header (field names). Row 2: values.
 */
export class CsvFormatter<T extends ParsedFields> implements OutputFormatter<T, string> {
  readonly info: OutputFormatterInfo = {
    name: 'csv',
    mimeType: 'text/csv',
    description: 'Serializes document fields as CSV',
  };

  async format(document: GlyphDocument<T>, options: OutputOptions = {}): Promise<string> {
    const minConf = options.minConfidence ?? 0;
    const headers: string[] = ['documentType', 'confidence'];
    const values: string[] = [document.documentType, String(document.confidence)];

    for (const [key, field] of Object.entries(document.fields)) {
      if (field && field.confidence >= minConf) {
        headers.push(key);
        values.push(this.escape(String(field.value ?? '')));
      }
    }

    return [headers.join(','), values.join(',')].join('\n');
  }

  private escape(value: string): string {
    if (/[",\n\r]/.test(value)) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}

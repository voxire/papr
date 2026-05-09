/**
 * ReceiptParser — extracts structured fields from retail receipt OCR output.
 */
import type { GlyphDocument, OcrResult, ParsedField, ParsedFields, ParserInfo, ParserOptions } from '@voxire/core';
import { BaseParser } from '../base.js';

export interface ReceiptFields extends ParsedFields {
  merchantName: ParsedField;
  merchantAddress: ParsedField;
  transactionDate: ParsedField;
  transactionTime: ParsedField;
  total: ParsedField;
  subtotal: ParsedField;
  tax: ParsedField;
  tip: ParsedField;
  paymentMethod: ParsedField;
  currency: ParsedField;
}

export class ReceiptParser extends BaseParser<ReceiptFields> {
  readonly info: ParserInfo = {
    name: 'receipt',
    version: '0.1.0',
    documentType: 'receipt',
    description: 'Parses retail/restaurant receipts into structured fields',
  };

  canParse(ocrResult: OcrResult): boolean {
    const text = this.allText(ocrResult).toLowerCase();
    return (
      text.includes('receipt') ||
      text.includes('thank you') ||
      text.includes('subtotal') ||
      text.includes('total') ||
      text.includes('change due')
    );
  }

  protected async doParse(
    ocrResult: OcrResult,
    _options?: ParserOptions,
  ): Promise<GlyphDocument<ReceiptFields>> {
    const text = this.allText(ocrResult);
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);

    const fields: ReceiptFields = {
      merchantName: this.makeField(lines[0] ?? null, 0.6),
      merchantAddress: this.makeField(lines[1] ?? null, 0.5),
      transactionDate: this.extractDate(text),
      transactionTime: this.extractTime(text),
      total: this.extractAmount(text, 'total|amount'),
      subtotal: this.extractAmount(text, 'subtotal|sub total|sub-total'),
      tax: this.extractAmount(text, 'tax|vat|gst'),
      tip: this.extractAmount(text, 'tip|gratuity'),
      paymentMethod: this.extractPaymentMethod(text),
      currency: this.extractCurrency(text),
    };

    return this.makeDocument('receipt', fields, ocrResult);
  }

  private extractDate(text: string): ParsedField {
    const val = this.findPattern(text, /(\d{1,2}[\/\-. ]\d{1,2}[\/\-. ]\d{2,4})/);
    return this.makeField(val, val ? 0.8 : 0);
  }

  private extractTime(text: string): ParsedField {
    const val = this.findPattern(text, /(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AP]M)?)/i);
    return this.makeField(val, val ? 0.8 : 0);
  }

  private extractAmount(text: string, labels: string): ParsedField {
    const pattern = new RegExp(`(?:${labels})[:\\s$€£]*([\\d,]+\\.\\d{2})`, 'i');
    const val = this.findPattern(text, pattern);
    return this.makeField(val ? val.replace(/,/g, '') : null, val ? 0.85 : 0);
  }

  private extractPaymentMethod(text: string): ParsedField {
    const lower = text.toLowerCase();
    if (lower.includes('visa')) return this.makeField('VISA', 0.9);
    if (lower.includes('mastercard') || lower.includes('master card')) return this.makeField('MASTERCARD', 0.9);
    if (lower.includes('amex') || lower.includes('american express')) return this.makeField('AMEX', 0.9);
    if (lower.includes('cash')) return this.makeField('CASH', 0.9);
    if (lower.includes('debit')) return this.makeField('DEBIT', 0.8);
    return this.makeField(null, 0);
  }

  private extractCurrency(text: string): ParsedField {
    if (/\$/.test(text)) return this.makeField('USD', 0.7);
    if (/€/.test(text)) return this.makeField('EUR', 0.7);
    if (/£/.test(text)) return this.makeField('GBP', 0.7);
    return this.makeField(null, 0);
  }
}

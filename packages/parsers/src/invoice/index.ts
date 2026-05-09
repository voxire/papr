/**
 * InvoiceParser — extracts structured fields from invoice OCR output.
 * Supports common invoice layouts via regex patterns and heuristics.
 */
import type { GlyphDocument, OcrResult, ParsedField, ParsedFields, ParserInfo, ParserOptions } from '@voxire/core';
import { BaseParser } from '../base.js';

export interface InvoiceLineItem {
  description: string;
  quantity?: number;
  unitPrice?: number;
  total?: number;
}

export interface InvoiceFields extends ParsedFields {
  invoiceNumber: ParsedField;
  invoiceDate: ParsedField;
  dueDate: ParsedField;
  vendorName: ParsedField;
  vendorAddress: ParsedField;
  customerName: ParsedField;
  customerAddress: ParsedField;
  subtotal: ParsedField;
  taxAmount: ParsedField;
  taxRate: ParsedField;
  total: ParsedField;
  currency: ParsedField;
  iban: ParsedField;
  poNumber: ParsedField;
}

export class InvoiceParser extends BaseParser<InvoiceFields> {
  readonly info: ParserInfo = {
    name: 'invoice',
    version: '0.1.0',
    documentType: 'invoice',
    description: 'Parses invoice documents into structured fields',
  };

  canParse(ocrResult: OcrResult): boolean {
    const text = this.allText(ocrResult).toLowerCase();
    return (
      text.includes('invoice') ||
      text.includes('rechnung') ||
      text.includes('facture') ||
      text.includes('fattura')
    );
  }

  protected async doParse(
    ocrResult: OcrResult,
    _options?: ParserOptions,
  ): Promise<GlyphDocument<InvoiceFields>> {
    const text = this.allText(ocrResult);

    const fields: InvoiceFields = {
      invoiceNumber: this.extractInvoiceNumber(text),
      invoiceDate: this.extractDate(text, 'invoice date|date'),
      dueDate: this.extractDate(text, 'due date|payment due|pay by'),
      vendorName: this.extractVendorName(text),
      vendorAddress: this.makeField(null, 0),
      customerName: this.makeField(null, 0),
      customerAddress: this.makeField(null, 0),
      subtotal: this.extractAmount(text, 'subtotal|sub-total|net'),
      taxAmount: this.extractAmount(text, 'tax|vat|gst|hst'),
      taxRate: this.extractTaxRate(text),
      total: this.extractAmount(text, 'total|amount due|balance due'),
      currency: this.extractCurrency(text),
      iban: this.extractIban(text),
      poNumber: this.makeField(this.findPattern(text, /p\.?o\.?\s*(?:number|no\.?|#)[:\s]+([A-Z0-9\-]+)/i), 0.7),
    };

    return this.makeDocument('invoice', fields, ocrResult);
  }

  private extractInvoiceNumber(text: string): ParsedField {
    const val = this.findPattern(
      text,
      /(?:invoice\s*(?:number|no\.?|#)|inv\.?\s*#?)[:\s]+([A-Z0-9\-\/]+)/i,
    );
    return this.makeField(val, val ? 0.85 : 0);
  }

  private extractDate(text: string, labels: string): ParsedField {
    const pattern = new RegExp(
      `(?:${labels})[:\\s]+([\\d]{1,2}[/\\-. ][\\d]{1,2}[/\\-. ][\\d]{2,4}|[\\d]{4}-[\\d]{2}-[\\d]{2})`,
      'i',
    );
    const val = this.findPattern(text, pattern);
    return this.makeField(val, val ? 0.8 : 0);
  }

  private extractAmount(text: string, labels: string): ParsedField {
    const pattern = new RegExp(
      `(?:${labels})[:\\s$€£¥]*([\\d,]+\\.?\\d{0,2})`,
      'i',
    );
    const val = this.findPattern(text, pattern);
    return this.makeField(val ? val.replace(/,/g, '') : null, val ? 0.8 : 0);
  }

  private extractTaxRate(text: string): ParsedField {
    const val = this.findPattern(text, /(?:tax|vat|gst)\s*(?:rate)?[:\s]*(\d+(?:\.\d+)?)\s*%/i);
    return this.makeField(val, val ? 0.8 : 0);
  }

  private extractCurrency(text: string): ParsedField {
    if (/\$/.test(text)) return this.makeField('USD', 0.7);
    if (/€/.test(text)) return this.makeField('EUR', 0.7);
    if (/£/.test(text)) return this.makeField('GBP', 0.7);
    if (/¥/.test(text)) return this.makeField('JPY', 0.7);
    const code = this.findPattern(text, /\b(USD|EUR|GBP|CAD|AUD|CHF|JPY|CNY|INR)\b/);
    return this.makeField(code, code ? 0.9 : 0);
  }

  private extractIban(text: string): ParsedField {
    const val = this.findPattern(text, /\b([A-Z]{2}\d{2}[A-Z0-9]{4,30})\b/);
    return this.makeField(val, val ? 0.85 : 0);
  }

  private extractVendorName(text: string): ParsedField {
    // Heuristic: first non-empty line of the document is often the vendor name
    const firstLine = text.split('\n').find((l) => l.trim().length > 3)?.trim() ?? null;
    return this.makeField(firstLine, firstLine ? 0.5 : 0);
  }
}

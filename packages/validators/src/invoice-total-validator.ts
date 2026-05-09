/**
 * InvoiceTotalValidator — validates that subtotal + tax ≈ total on invoices.
 */
import type { GlyphDocument, ParsedField, ParsedFields, ValidationResult, ValidatorInfo } from '@voxire/core';
import { BaseDocumentValidator } from './base.js';

interface InvoiceTotalFields extends ParsedFields {
  subtotal?: ParsedField;
  taxAmount?: ParsedField;
  total?: ParsedField;
}

export class InvoiceTotalValidator extends BaseDocumentValidator<InvoiceTotalFields> {
  readonly info: ValidatorInfo = {
    name: 'invoice-total-validator',
    version: '0.1.0',
    description: 'Validates invoice totals: subtotal + tax should equal total',
  };

  constructor(private readonly tolerancePct = 0.01) {
    super();
  }

  appliesTo(documentType: string): boolean {
    return documentType === 'invoice';
  }

  protected async doValidate(
    document: GlyphDocument<InvoiceTotalFields>,
  ): Promise<ValidationResult> {
    const subtotalRaw = document.fields['subtotal']?.value;
    const taxRaw = document.fields['taxAmount']?.value;
    const totalRaw = document.fields['total']?.value;

    const subtotal = parseFloat(String(subtotalRaw ?? ''));
    const tax = parseFloat(String(taxRaw ?? '0'));
    const total = parseFloat(String(totalRaw ?? ''));

    if (isNaN(subtotal) || isNaN(total)) return this.pass(); // Not enough data to validate

    const computed = subtotal + tax;
    const diff = Math.abs(computed - total);
    const tolerance = total * this.tolerancePct;

    if (diff > tolerance) {
      return this.fail(
        'INVOICE_TOTAL_MISMATCH',
        `Invoice total mismatch: subtotal (${subtotal}) + tax (${tax}) = ${computed.toFixed(2)}, but total is ${total}`,
        'total',
        'high',
      );
    }

    return this.pass();
  }
}

/**
 * IbanValidator — validates IBAN format and checksum on invoice documents.
 */
import type { GlyphDocument, ParsedField, ParsedFields, ValidationResult, ValidatorInfo } from '@voxire/core';
import { BaseDocumentValidator } from './base.js';

const IBAN_LENGTHS: Record<string, number> = {
  AD: 24, AE: 23, AL: 28, AO: 25, AT: 20, AZ: 28, BA: 20, BE: 16,
  BF: 27, BG: 22, BH: 22, BI: 27, BJ: 28, BR: 29, BY: 28, CF: 27,
  CG: 27, CH: 21, CI: 28, CM: 27, CR: 22, CV: 25, CY: 28, CZ: 24,
  DE: 22, DJ: 27, DK: 18, DO: 28, DZ: 24, EE: 20, EG: 29, ES: 24,
  FI: 18, FO: 18, FR: 27, GA: 27, GB: 22, GE: 22, GI: 23, GL: 18,
  GQ: 27, GR: 27, GT: 28, GW: 25, HN: 28, HR: 21, HU: 28, IE: 22,
  IL: 23, IQ: 23, IR: 26, IS: 26, IT: 27, JO: 30, KM: 27, KW: 30,
  KZ: 20, LB: 28, LC: 32, LI: 21, LT: 20, LU: 20, LV: 21, LY: 25,
  MA: 28, MC: 27, MD: 24, ME: 22, MG: 27, MK: 19, ML: 28, MR: 27,
  MT: 31, MU: 30, MZ: 25, NE: 28, NI: 32, NL: 18, NO: 15, PK: 24,
  PL: 28, PS: 29, PT: 25, QA: 29, RO: 24, RS: 22, SA: 24, SC: 31,
  SD: 18, SE: 24, SI: 19, SK: 24, SM: 27, SN: 28, ST: 25, SV: 28,
  TD: 27, TG: 28, TL: 23, TN: 24, TR: 26, UA: 29, VA: 22, VG: 24,
  XK: 20,
};

function mod97(str: string): number {
  let remainder = 0;
  for (const char of str) {
    remainder = (remainder * 10 + parseInt(char, 10)) % 97;
  }
  return remainder;
}

export function validateIban(iban: string): boolean {
  const cleaned = iban.replace(/\s+/g, '').toUpperCase();
  const country = cleaned.slice(0, 2);
  const expectedLength = IBAN_LENGTHS[country];
  if (!expectedLength || cleaned.length !== expectedLength) return false;

  // Move first 4 chars to end, replace letters with numbers (A=10, B=11, ...)
  const rearranged = cleaned.slice(4) + cleaned.slice(0, 4);
  const numeric = rearranged.replace(/[A-Z]/g, (c) => String(c.charCodeAt(0) - 55));
  return mod97(numeric) === 1;
}

interface IbanCapableFields extends ParsedFields {
  iban?: ParsedField;
}

export class IbanValidator extends BaseDocumentValidator<IbanCapableFields> {
  readonly info: ValidatorInfo = {
    name: 'iban-validator',
    version: '0.1.0',
    description: 'Validates IBAN format and checksum on invoice documents',
  };

  appliesTo(documentType: string): boolean {
    return documentType === 'invoice';
  }

  protected async doValidate(document: GlyphDocument<IbanCapableFields>): Promise<ValidationResult> {
    const ibanField = document.fields['iban'];
    if (!ibanField?.value) return this.pass();

    const iban = String(ibanField.value);
    if (!validateIban(iban)) {
      return this.fail(
        'IBAN_INVALID',
        `IBAN "${iban}" failed format/checksum validation`,
        'iban',
        'high',
      );
    }

    return this.pass();
  }
}

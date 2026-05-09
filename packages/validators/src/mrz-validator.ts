/**
 * MrzValidator — validates MRZ check digits on passport documents.
 */
import type { GlyphDocument, ParsedFields, ValidationResult, ValidatorInfo } from '@voxire/core';
import { computeMrzCheckDigit } from '@voxire/parsers';
import { BaseDocumentValidator } from './base.js';

interface MrzCapableFields extends ParsedFields {
  mrz?: { value: unknown; confidence: number };
  mrzValid?: { value: unknown; confidence: number };
}

export class MrzValidator extends BaseDocumentValidator<MrzCapableFields> {
  readonly info: ValidatorInfo = {
    name: 'mrz-validator',
    version: '0.1.0',
    description: 'Validates MRZ check digits on passport documents',
  };

  appliesTo(documentType: string): boolean {
    return documentType === 'passport';
  }

  protected async doValidate(document: GlyphDocument<MrzCapableFields>): Promise<ValidationResult> {
    const mrzField = document.fields['mrz'];
    if (!mrzField?.value) {
      return this.warn(
        'MRZ_MISSING',
        'No MRZ field found. Skipping MRZ validation.',
        'mrz',
        'medium',
      );
    }

    const mrzText = String(mrzField.value);
    const lines = mrzText.split('\n').map((l) => l.trim());
    if (lines.length < 2) {
      return this.fail('MRZ_INVALID_FORMAT', 'MRZ must contain at least 2 lines', 'mrz', 'high');
    }

    const [line1 = '', line2 = ''] = lines;
    const warnings: ValidationResult['warnings'] = [];

    // Validate document number check digit (positions 0-8 checked by digit at 9)
    const docNum = line2.slice(0, 9);
    const docCheckDigit = line2[9] ?? '';
    if (computeMrzCheckDigit(docNum) !== docCheckDigit) {
      warnings.push({
        code: 'MRZ_DOCNUM_CHECKSUM_FAILED',
        message: `Document number check digit mismatch (expected ${computeMrzCheckDigit(docNum)}, got ${docCheckDigit})`,
        field: 'documentNumber',
        severity: 'high',
      });
    }

    // Validate DOB check digit
    const dob = line2.slice(13, 19);
    const dobCheck = line2[19] ?? '';
    if (computeMrzCheckDigit(dob) !== dobCheck) {
      warnings.push({
        code: 'MRZ_DOB_CHECKSUM_FAILED',
        message: 'Date of birth check digit mismatch',
        field: 'dateOfBirth',
        severity: 'high',
      });
    }

    // Validate expiry check digit
    const expiry = line2.slice(21, 27);
    const expiryCheck = line2[27] ?? '';
    if (computeMrzCheckDigit(expiry) !== expiryCheck) {
      warnings.push({
        code: 'MRZ_EXPIRY_CHECKSUM_FAILED',
        message: 'Expiry date check digit mismatch',
        field: 'dateOfExpiry',
        severity: 'high',
      });
    }

    return {
      valid: warnings.length === 0,
      warnings,
    };
  }
}

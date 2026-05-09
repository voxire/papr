/**
 * PassportParser — extracts structured fields from passport OCR output.
 * Uses MRZ parsing as the primary data source, with VIZ field fallback.
 *
 * This parser knows nothing about OCR providers or image processing.
 * It operates only on OcrResult blocks/text.
 */
import type { GlyphDocument, OcrResult, ParsedField, ParsedFields, ParserInfo, ParserOptions } from '@voxire/core';
import { BaseParser } from '../base.js';
import { parseTd3, type MrzParseResult } from './mrz.js';

export interface PassportFields extends ParsedFields {
  firstName: ParsedField;
  lastName: ParsedField;
  documentNumber: ParsedField;
  nationality: ParsedField;
  dateOfBirth: ParsedField;
  dateOfExpiry: ParsedField;
  sex: ParsedField;
  issuingCountry: ParsedField;
  personalNumber: ParsedField;
  mrz: ParsedField;
  mrzValid: ParsedField;
}

export class PassportParser extends BaseParser<PassportFields> {
  readonly info: ParserInfo = {
    name: 'passport',
    version: '0.1.0',
    documentType: 'passport',
    description: 'Parses ICAO 9303 passport MRZ and VIZ fields',
  };

  canParse(ocrResult: OcrResult): boolean {
    const text = this.allText(ocrResult).toUpperCase();
    // Heuristic: presence of TD3 MRZ-like patterns (two lines of 44 chars starting with P)
    return /^P[<A-Z][A-Z]{3}/.test(text) || /[A-Z0-9<]{44}\n[A-Z0-9<]{44}/.test(text);
  }

  protected async doParse(
    ocrResult: OcrResult,
    _options?: ParserOptions,
  ): Promise<GlyphDocument<PassportFields>> {
    const mrz = this.extractMrz(ocrResult);

    if (mrz) {
      return this.buildFromMrz(mrz, ocrResult);
    }

    // Fallback: attempt VIZ extraction with patterns
    return this.buildFromViz(ocrResult);
  }

  private extractMrz(ocrResult: OcrResult): MrzParseResult | null {
    const text = this.allText(ocrResult).toUpperCase();
    const lines = text
      .split('\n')
      .map((l) => l.replace(/\s/g, '').replace(/[^A-Z0-9<]/g, '<'))
      .filter((l) => l.length >= 44 && /^[A-Z0-9<]+$/.test(l));

    // Find TD3 MRZ (two consecutive 44-char lines, first starting with P)
    for (let i = 0; i < lines.length - 1; i++) {
      const l1 = lines[i]!;
      const l2 = lines[i + 1]!;
      if (l1.length === 44 && l2.length === 44 && l1.startsWith('P')) {
        return parseTd3([l1, l2]);
      }
    }

    return null;
  }

  private buildFromMrz(mrz: MrzParseResult, ocrResult: OcrResult): GlyphDocument<PassportFields> {
    const mrzConfidence = mrz.compositeValid ? 0.98 : 0.7;

    const fields: PassportFields = {
      firstName: this.makeField(mrz.secondaryIdentifier, mrzConfidence),
      lastName: this.makeField(mrz.primaryIdentifier, mrzConfidence),
      documentNumber: this.makeField(mrz.documentNumber, mrz.documentNumberValid ? 0.99 : 0.6),
      nationality: this.makeField(mrz.nationality, mrzConfidence),
      dateOfBirth: this.makeField(mrz.dateOfBirth, mrz.dateOfBirthValid ? 0.99 : 0.6),
      dateOfExpiry: this.makeField(mrz.expiryDate, mrz.expiryDateValid ? 0.99 : 0.6),
      sex: this.makeField(mrz.sex === '<' ? null : mrz.sex, mrzConfidence),
      issuingCountry: this.makeField(mrz.issuingCountry, mrzConfidence),
      personalNumber: this.makeField(mrz.personalNumber ?? null, mrzConfidence),
      mrz: this.makeField(mrz.raw.join('\n'), 1.0),
      mrzValid: this.makeField(String(mrz.compositeValid ?? false), 1.0),
    };

    const doc = this.makeDocument('passport', fields, ocrResult);
    doc.confidence = mrzConfidence;

    if (!mrz.compositeValid) {
      doc.warnings.push({
        code: 'MRZ_COMPOSITE_CHECKSUM_FAILED',
        message: 'MRZ composite check digit validation failed. Data may be corrupted.',
        severity: 'high',
      });
    }

    return doc;
  }

  private buildFromViz(ocrResult: OcrResult): GlyphDocument<PassportFields> {
    const text = this.allText(ocrResult);

    const empty = (): ParsedField => this.makeField(null, 0);

    const fields: PassportFields = {
      firstName: empty(),
      lastName: empty(),
      documentNumber: this.makeField(this.findPattern(text, /(?:passport\s*no|document\s*no)[:\s]+([A-Z0-9]+)/i), 0.5),
      nationality: empty(),
      dateOfBirth: this.makeField(this.findPattern(text, /(?:date\s*of\s*birth|born)[:\s]+(\d{2}[/\-. ]\w+[/\-. ]\d{4}|\d{8})/i), 0.5),
      dateOfExpiry: this.makeField(this.findPattern(text, /(?:expiry|expiration|valid\s*until)[:\s]+(\d{2}[/\-. ]\w+[/\-. ]\d{4}|\d{8})/i), 0.5),
      sex: empty(),
      issuingCountry: empty(),
      personalNumber: empty(),
      mrz: empty(),
      mrzValid: this.makeField('false', 1.0),
    };

    const doc = this.makeDocument('passport', fields, ocrResult);
    doc.confidence = 0.4;
    doc.warnings.push({
      code: 'MRZ_NOT_FOUND',
      message: 'No valid MRZ detected. Fields extracted from VIZ only — accuracy may be limited.',
      severity: 'high',
    });

    return doc;
  }
}

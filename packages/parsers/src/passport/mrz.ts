/**
 * MRZ (Machine Readable Zone) parsing utilities.
 * Supports TD1 (3-line, ID cards) and TD3 (2-line, passports).
 */

export type MrzFormat = 'TD1' | 'TD3' | 'TD2' | 'unknown';

export interface MrzLine {
  raw: string;
  cleaned: string;
}

export interface MrzParseResult {
  format: MrzFormat;
  lines: MrzLine[];
  documentCode: string;
  issuingCountry: string;
  primaryIdentifier: string;
  secondaryIdentifier: string;
  documentNumber: string;
  documentNumberCheckDigit: string;
  documentNumberValid: boolean;
  nationality: string;
  dateOfBirth: string;
  dateOfBirthCheckDigit: string;
  dateOfBirthValid: boolean;
  sex: 'M' | 'F' | '<' | 'unknown';
  expiryDate: string;
  expiryDateCheckDigit: string;
  expiryDateValid: boolean;
  personalNumber?: string;
  compositeCheckDigit?: string;
  compositeValid?: boolean;
  raw: string[];
}

// MRZ check digit algorithm
const MRZ_CHAR_VALUES: Record<string, number> = {
  '<': 0, '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
  A: 10, B: 11, C: 12, D: 13, E: 14, F: 15, G: 16, H: 17, I: 18, J: 19,
  K: 20, L: 21, M: 22, N: 23, O: 24, P: 25, Q: 26, R: 27, S: 28, T: 29,
  U: 30, V: 31, W: 32, X: 33, Y: 34, Z: 35,
};
const MRZ_WEIGHTS = [7, 3, 1];

export function computeMrzCheckDigit(str: string): string {
  let sum = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str[i]?.toUpperCase() ?? '<';
    const value = MRZ_CHAR_VALUES[char] ?? 0;
    const weight = MRZ_WEIGHTS[i % 3] ?? 1;
    sum += value * weight;
  }
  return String(sum % 10);
}

export function validateMrzCheckDigit(str: string, checkDigit: string): boolean {
  return computeMrzCheckDigit(str) === checkDigit;
}

export function parseMrzDate(dateStr: string): string {
  // YYMMDD → YYYY-MM-DD
  if (dateStr.length !== 6) return dateStr;
  const yy = parseInt(dateStr.slice(0, 2), 10);
  const mm = dateStr.slice(2, 4);
  const dd = dateStr.slice(4, 6);
  const year = yy >= 0 && yy <= 30 ? 2000 + yy : 1900 + yy;
  return `${year}-${mm}-${dd}`;
}

export function parseMrzName(nameField: string): { primary: string; secondary: string } {
  const [primary = '', secondary = ''] = nameField.split('<<');
  return {
    primary: primary.replace(/</g, ' ').trim(),
    secondary: secondary.replace(/</g, ' ').trim(),
  };
}

export function parseTd3(lines: string[]): MrzParseResult {
  const [line1 = '', line2 = ''] = lines;

  const documentCode = line1.slice(0, 2).replace(/<+$/, '');
  const issuingCountry = line1.slice(2, 5);
  const { primary, secondary } = parseMrzName(line1.slice(5));

  const documentNumber = line2.slice(0, 9);
  const documentNumberCheckDigit = line2[9] ?? '';
  const nationality = line2.slice(10, 13);
  const dateOfBirth = line2.slice(13, 19);
  const dateOfBirthCheckDigit = line2[19] ?? '';
  const sex = parseSex(line2[20]);
  const expiryDate = line2.slice(21, 27);
  const expiryDateCheckDigit = line2[27] ?? '';
  const personalNumber = line2.slice(28, 42).replace(/<+$/, '');
  const compositeCheckDigit = line2[43] ?? '';

  return {
    format: 'TD3',
    lines: [{ raw: line1, cleaned: line1 }, { raw: line2, cleaned: line2 }],
    documentCode,
    issuingCountry,
    primaryIdentifier: primary,
    secondaryIdentifier: secondary,
    documentNumber: documentNumber.replace(/<+$/, ''),
    documentNumberCheckDigit,
    documentNumberValid: validateMrzCheckDigit(documentNumber, documentNumberCheckDigit),
    nationality,
    dateOfBirth: parseMrzDate(dateOfBirth),
    dateOfBirthCheckDigit,
    dateOfBirthValid: validateMrzCheckDigit(dateOfBirth, dateOfBirthCheckDigit),
    sex,
    expiryDate: parseMrzDate(expiryDate),
    expiryDateCheckDigit,
    expiryDateValid: validateMrzCheckDigit(expiryDate, expiryDateCheckDigit),
    personalNumber,
    compositeCheckDigit,
    compositeValid: validateMrzCheckDigit(
      line2.slice(0, 10) + line2.slice(13, 20) + line2.slice(21, 43),
      compositeCheckDigit,
    ),
    raw: lines,
  };
}

function parseSex(char?: string): 'M' | 'F' | '<' | 'unknown' {
  if (char === 'M') return 'M';
  if (char === 'F') return 'F';
  if (char === '<') return '<';
  return 'unknown';
}

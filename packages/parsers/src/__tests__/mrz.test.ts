import { describe, it, expect } from 'vitest';
import { computeMrzCheckDigit, validateMrzCheckDigit, parseTd3, parseMrzDate } from '../passport/mrz.js';

describe('MRZ check digit', () => {
  it('computes correct check digit for L898902C3 (ICAO example)', () => {
    // L898902C3 → check digit 6, from ICAO doc 9303
    expect(computeMrzCheckDigit('L898902C3')).toBe('6');
  });

  it('validates correct check digit', () => {
    expect(validateMrzCheckDigit('L898902C3', '6')).toBe(true);
  });

  it('rejects incorrect check digit', () => {
    expect(validateMrzCheckDigit('L898902C3', '5')).toBe(false);
  });
});

describe('parseMrzDate', () => {
  it('converts YYMMDD to YYYY-MM-DD (2000s)', () => {
    expect(parseMrzDate('900101')).toBe('1990-01-01');
  });

  it('converts YYMMDD to YYYY-MM-DD (1900s)', () => {
    expect(parseMrzDate('850615')).toBe('1985-06-15');
  });
});

describe('parseTd3', () => {
  it('parses a valid TD3 MRZ', () => {
    // Example from ICAO 9303
    const line1 = 'P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<';
    const line2 = 'L898902C36UTO7408122F1204159ZE184226B<<<<<10';
    const result = parseTd3([line1, line2]);

    expect(result.format).toBe('TD3');
    expect(result.primaryIdentifier).toBe('ERIKSSON');
    expect(result.secondaryIdentifier).toBe('ANNA MARIA');
    expect(result.issuingCountry).toBe('UTO');
    expect(result.nationality).toBe('UTO');
  });
});

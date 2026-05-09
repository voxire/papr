import { describe, it, expect } from 'vitest';
import { validateIban } from '../iban-validator.js';

describe('validateIban', () => {
  it('validates a correct UK IBAN', () => {
    expect(validateIban('GB82WEST12345698765432')).toBe(true);
  });

  it('validates a correct German IBAN', () => {
    expect(validateIban('DE89370400440532013000')).toBe(true);
  });

  it('rejects an invalid IBAN', () => {
    expect(validateIban('GB82WEST12345698765431')).toBe(false);
  });

  it('rejects an IBAN with wrong length', () => {
    expect(validateIban('GB82WEST1234')).toBe(false);
  });

  it('handles spaces in IBAN', () => {
    expect(validateIban('GB82 WEST 1234 5698 7654 32')).toBe(true);
  });
});

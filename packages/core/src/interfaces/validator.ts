import type { DocumentWarning, GlyphDocument, ParsedField, ParsedFields } from '../types/index.js';

export interface ValidationResult {
  valid: boolean;
  warnings: DocumentWarning[];
  /** Fields that were mutated/normalized by this validator */
  normalizedFields?: Record<string, ParsedField>;
}

export interface ValidatorInfo {
  name: string;
  version: string;
  description?: string;
}

/**
 * FieldValidator — validates and optionally normalizes a single field value.
 * Validators are composable and can be chained.
 */
export interface FieldValidator {
  readonly info: ValidatorInfo;
  /**
   * Validate a single parsed field.
   */
  validate(field: ParsedField, fieldName: string): ValidationResult;
}

/**
 * DocumentValidator — validates an entire parsed document.
 * Can perform cross-field validation (e.g. invoice total vs. line items sum).
 */
export interface DocumentValidator<T extends ParsedFields = ParsedFields> {
  readonly info: ValidatorInfo;
  /**
   * Returns true if this validator applies to the given document type.
   */
  appliesTo(documentType: string): boolean;
  /**
   * Validate the entire document, optionally mutating fields (normalization).
   */
  validate(document: GlyphDocument<T>): Promise<ValidationResult>;
}

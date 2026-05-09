import type {
  DocumentValidator,
  GlyphDocument,
  ParsedFields,
  ValidationResult,
  ValidatorInfo,
} from '@voxire/core';

/**
 * BaseDocumentValidator — shared scaffolding for document validators.
 */
export abstract class BaseDocumentValidator<T extends ParsedFields>
  implements DocumentValidator<T> {
  abstract readonly info: ValidatorInfo;

  abstract appliesTo(documentType: string): boolean;

  async validate(document: GlyphDocument<T>): Promise<ValidationResult> {
    return this.doValidate(document);
  }

  protected abstract doValidate(document: GlyphDocument<T>): Promise<ValidationResult>;

  protected pass(): ValidationResult {
    return { valid: true, warnings: [] };
  }

  protected fail(
    code: string,
    message: string,
    field?: string,
    severity: 'low' | 'medium' | 'high' = 'medium',
  ): ValidationResult {
    return {
      valid: false,
      warnings: [{ code, message, field, severity }],
    };
  }

  protected warn(
    code: string,
    message: string,
    field?: string,
    severity: 'low' | 'medium' | 'high' = 'low',
  ): ValidationResult {
    return {
      valid: true,
      warnings: [{ code, message, field, severity }],
    };
  }
}

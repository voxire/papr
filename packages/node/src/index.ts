/**
 * @voxire/glyph — Production-grade OCR & document intelligence platform.
 *
 * Quick start:
 *
 * ```ts
 * import { scanDocument, createPipeline } from '@voxire/glyph';
 *
 * // Zero-config
 * const result = await scanDocument('/path/to/document.jpg');
 *
 * // Full control
 * const pipeline = createPipeline()
 *   .usePreprocessor(myPreprocessor)
 *   .useOCR(rapidOcrProvider)
 *   .useParser(passportParser)
 *   .useValidator(mrzValidator)
 *   .build();
 * ```
 */

import { PipelineBuilder } from '@voxire/core';

// Convenience API
export { scanDocument } from './scan.js';
export type { ScanOptions } from './scan.js';

// Pipeline builder (re-exported for ergonomics)
export { PipelineBuilder, GlyphPipeline, GlyphError } from '@voxire/core';
export type {
  GlyphDocument,
  OcrResult,
  OcrBlock,
  OcrLine,
  OcrWord,
  ParsedField,
  ParsedFields,
  ProcessedImage,
  RawInput,
  BoundingBox,
  Confidence,
  DocumentWarning,
  DocumentMetadata,
  HookName,
  HookContext,
  InputAdapter,
  Preprocessor,
  PreprocessorOptions,
  OcrProvider,
  OcrProviderInfo,
  OcrProviderOptions,
  DocumentParser,
  ParserInfo,
  ParserOptions,
  DocumentValidator,
  ValidatorInfo,
  ValidationResult,
  OutputFormatter,
  OutputOptions,
  GlyphPlugin,
  PluginInfo,
  HookHandler,
  HookPayloadMap,
  PipelineConfig,
  PipelineRunOptions,
} from '@voxire/core';

// Providers
export { MockOcrProvider, TesseractProvider, RapidOcrProvider, BaseOcrProvider } from '@voxire/providers';
export type { MockOcrProviderConfig, TesseractConfig, RapidOcrConfig } from '@voxire/providers';

// Parsers
export { GenericParser, PassportParser, InvoiceParser, ReceiptParser, BaseParser } from '@voxire/parsers';
export type { GenericFields, PassportFields, InvoiceFields, ReceiptFields } from '@voxire/parsers';

// Validators
export { MrzValidator, IbanValidator, InvoiceTotalValidator, BaseDocumentValidator } from '@voxire/validators';
export { validateIban } from '@voxire/validators';

// Outputs
export { JsonFormatter, FlatJsonFormatter, CsvFormatter, TextFormatter } from '@voxire/outputs';

/**
 * createPipeline — alias for `new PipelineBuilder()`.
 * Preferred ergonomic entry point for the builder API.
 */
export function createPipeline() {
  return new PipelineBuilder();
}

/**
 * @voxire/core — Core SDK for the Glyph OCR & document intelligence platform.
 *
 * This package exports all public interfaces, types, and the pipeline builder.
 * Import from sub-paths for tree-shaking: '@voxire/core/pipeline', '@voxire/core/types'.
 */

// Types
export type {
  RawInput,
  ProcessedImage,
  BoundingBox,
  OcrWord,
  OcrLine,
  OcrBlock,
  OcrResult,
  ParsedField,
  ParsedFields,
  FieldValue,
  GlyphDocument,
  DocumentWarning,
  DocumentMetadata,
  HookName,
  HookContext,
  Confidence,
  Milliseconds,
  Base64,
  FilePath,
  MimeType,
  ImageFormat,
  DocumentFormat,
  GlyphErrorCode,
} from './types/index.js';

export { GlyphError } from './types/index.js';

// Interfaces
export type {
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
  FieldValidator,
  ValidatorInfo,
  ValidationResult,
  OutputFormatter,
  OutputFormatterInfo,
  OutputOptions,
  GlyphPlugin,
  HookRegistry,
  HookHandler,
  PluginInfo,
  HookPayloadMap,
  BeforePreprocessPayload,
  AfterPreprocessPayload,
  BeforeOcrPayload,
  AfterOcrPayload,
  BeforeParsePayload,
  AfterParsePayload,
  BeforeValidatePayload,
  AfterValidatePayload,
  BeforeOutputPayload,
  AfterOutputPayload,
} from './interfaces/index.js';

// Pipeline
export { PipelineBuilder, GlyphPipeline } from './pipeline/index.js';
export type { PipelineConfig, PipelineRunOptions } from './pipeline/index.js';

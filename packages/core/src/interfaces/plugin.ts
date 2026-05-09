import type {
  GlyphDocument,
  HookContext,
  HookName,
  OcrResult,
  ParsedFields,
  ProcessedImage,
  RawInput,
} from '../types/index.js';

// ---------------------------------------------------------------------------
// Hook payload types (one per hook)
// ---------------------------------------------------------------------------

export interface BeforePreprocessPayload {
  input: RawInput;
}
export interface AfterPreprocessPayload {
  input: RawInput;
  images: ProcessedImage[];
}
export interface BeforeOcrPayload {
  images: ProcessedImage[];
}
export interface AfterOcrPayload {
  images: ProcessedImage[];
  result: OcrResult;
}
export interface BeforeParsePayload {
  ocrResult: OcrResult;
}
export interface AfterParsePayload<T extends ParsedFields = ParsedFields> {
  ocrResult: OcrResult;
  document: GlyphDocument<T>;
}
export interface BeforeValidatePayload<T extends ParsedFields = ParsedFields> {
  document: GlyphDocument<T>;
}
export interface AfterValidatePayload<T extends ParsedFields = ParsedFields> {
  document: GlyphDocument<T>;
}
export interface BeforeOutputPayload<T extends ParsedFields = ParsedFields> {
  document: GlyphDocument<T>;
}
export interface AfterOutputPayload<T extends ParsedFields = ParsedFields> {
  document: GlyphDocument<T>;
  output: unknown;
}

// ---------------------------------------------------------------------------
// Hook registry type
// ---------------------------------------------------------------------------

export type HookPayloadMap<T extends ParsedFields = ParsedFields> = {
  beforePreprocess: BeforePreprocessPayload;
  afterPreprocess: AfterPreprocessPayload;
  beforeOcr: BeforeOcrPayload;
  afterOcr: AfterOcrPayload;
  beforeParse: BeforeParsePayload;
  afterParse: AfterParsePayload<T>;
  beforeValidate: BeforeValidatePayload<T>;
  afterValidate: AfterValidatePayload<T>;
  beforeOutput: BeforeOutputPayload<T>;
  afterOutput: AfterOutputPayload<T>;
};

export type HookHandler<T = unknown> = (
  context: HookContext<T>,
) => void | Promise<void>;

// ---------------------------------------------------------------------------
// Plugin interface
// ---------------------------------------------------------------------------

export interface PluginInfo {
  name: string;
  version: string;
  description?: string;
  author?: string;
}

/**
 * GlyphPlugin — the core extensibility mechanism.
 * A plugin can register handlers for any lifecycle hook.
 */
export interface GlyphPlugin {
  readonly info: PluginInfo;

  /**
   * Called when the plugin is registered in the pipeline.
   * Use to initialize resources or validate configuration.
   */
  install?(hooks: HookRegistry): void | Promise<void>;

  /**
   * Called when the pipeline is disposed.
   */
  uninstall?(): void | Promise<void>;
}

/**
 * HookRegistry — allows plugins to subscribe to pipeline lifecycle events.
 */
export interface HookRegistry {
  on<K extends HookName>(
    hook: K,
    handler: HookHandler<HookPayloadMap[K]>,
  ): void;

  off<K extends HookName>(
    hook: K,
    handler: HookHandler<HookPayloadMap[K]>,
  ): void;
}

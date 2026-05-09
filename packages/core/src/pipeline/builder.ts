import type { InputAdapter } from '../interfaces/input.js';
import type { Preprocessor, PreprocessorOptions } from '../interfaces/preprocessor.js';
import type { OcrProvider, OcrProviderOptions } from '../interfaces/ocr-provider.js';
import type { DocumentParser, ParserOptions } from '../interfaces/parser.js';
import type { DocumentValidator } from '../interfaces/validator.js';
import type { OutputFormatter, OutputOptions } from '../interfaces/output.js';
import type { GlyphPlugin, HookHandler, HookPayloadMap } from '../interfaces/plugin.js';
import type { GlyphDocument, HookName, ParsedFields, RawInput } from '../types/index.js';
import { GlyphError } from '../types/index.js';
import { InternalHookBus } from './hooks.js';
import { PipelineContext } from './context.js';

const MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  tiff: 'image/tiff',
  tif: 'image/tiff',
  bmp: 'image/bmp',
  pdf: 'application/pdf',
};

function mimeFromPath(p: string): string {
  const ext = p.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

export interface PipelineRunOptions {
  /** Override preprocessor options at run time */
  preprocessorOptions?: PreprocessorOptions;
  /** Override OCR provider options at run time */
  ocrOptions?: OcrProviderOptions;
  /** Override parser options at run time */
  parserOptions?: ParserOptions;
  /** Override output options at run time */
  outputOptions?: OutputOptions;
  /** Extra metadata attached to this run */
  metadata?: Record<string, unknown>;
}

export interface PipelineConfig<T extends ParsedFields, TOutput> {
  input?: InputAdapter;
  preprocessor?: Preprocessor;
  preprocessorOptions?: PreprocessorOptions;
  ocrProvider: OcrProvider;
  ocrOptions?: OcrProviderOptions;
  parser: DocumentParser<T>;
  parserOptions?: ParserOptions;
  validators?: DocumentValidator<T>[];
  outputFormatter?: OutputFormatter<T, TOutput>;
  outputOptions?: OutputOptions;
  plugins?: GlyphPlugin[];
}

/**
 * GlyphPipeline — the fully assembled, executable pipeline.
 * Created by PipelineBuilder.build().
 */
export class GlyphPipeline<T extends ParsedFields, TOutput = GlyphDocument<T>> {
  private readonly bus: InternalHookBus;
  private initialized = false;

  constructor(
    private readonly config: PipelineConfig<T, TOutput>,
    bus: InternalHookBus,
  ) {
    this.bus = bus;
  }

  private async ensureInitialized(): Promise<void> {
    if (this.initialized) return;
    await this.config.ocrProvider.initialize();
    this.initialized = true;
  }

  private makeHookContext<K extends HookName>(
    hookName: K,
    pipelineId: string,
    data: HookPayloadMap[K],
  ) {
    return { hookName, pipelineId, data, metadata: {} };
  }

  async run(source: unknown, options: PipelineRunOptions = {}): Promise<TOutput> {
    await this.ensureInitialized();

    const ctx = new PipelineContext(options.metadata ?? {});

    // ---- INPUT ----
    let rawInput: RawInput;
    if (this.config.input) {
      rawInput = await this.config.input.load(source);
    } else if (source instanceof Buffer || source instanceof Uint8Array) {
      rawInput = {
        data: source,
        mimeType: 'application/octet-stream',
        metadata: options.metadata,
      };
    } else if (typeof source === 'string') {
      const { readFile } = await import('fs/promises');
      const data = await readFile(source);
      rawInput = {
        data,
        mimeType: mimeFromPath(source),
        sourcePath: source,
        metadata: options.metadata,
      };
    } else {
      throw new GlyphError(
        'No InputAdapter configured and source is not a Buffer, Uint8Array, or file path string.',
        'INPUT_ERROR',
      );
    }

    // ---- BEFORE PREPROCESS ----
    await this.bus.emit(
      this.makeHookContext('beforePreprocess', ctx.id, { input: rawInput }),
    );

    // ---- PREPROCESS ----
    let images;
    try {
      const preprocessOpts = options.preprocessorOptions ?? this.config.preprocessorOptions;
      if (this.config.preprocessor) {
        images = await this.config.preprocessor.preprocess(rawInput, preprocessOpts);
      } else {
        // Default: pass raw buffer as a single image (let OCR provider handle decoding)
        images = [
          {
            data: rawInput.data instanceof Buffer ? new Uint8Array(rawInput.data) : rawInput.data,
            width: 0,
            height: 0,
            channels: 3 as const,
            colorSpace: 'rgb' as const,
            pageIndex: 0,
          },
        ];
      }
    } catch (err) {
      throw new GlyphError('Preprocessing failed', 'PREPROCESS_ERROR', err);
    }

    // ---- AFTER PREPROCESS ----
    await this.bus.emit(
      this.makeHookContext('afterPreprocess', ctx.id, { input: rawInput, images }),
    );

    // ---- BEFORE OCR ----
    await this.bus.emit(this.makeHookContext('beforeOcr', ctx.id, { images }));

    // ---- OCR ----
    let ocrResult;
    try {
      const ocrOpts = options.ocrOptions ?? this.config.ocrOptions;
      ocrResult = await this.config.ocrProvider.recognize(images, ocrOpts);
    } catch (err) {
      throw new GlyphError('OCR recognition failed', 'OCR_ERROR', err);
    }

    // ---- AFTER OCR ----
    await this.bus.emit(this.makeHookContext('afterOcr', ctx.id, { images, result: ocrResult }));

    // ---- BEFORE PARSE ----
    await this.bus.emit(this.makeHookContext('beforeParse', ctx.id, { ocrResult }));

    // ---- PARSE ----
    let document: GlyphDocument<T>;
    try {
      const parserOpts = options.parserOptions ?? this.config.parserOptions;
      document = await this.config.parser.parse(ocrResult, parserOpts);
    } catch (err) {
      throw new GlyphError('Document parsing failed', 'PARSE_ERROR', err);
    }

    // Stamp processing time
    document.metadata.processingMs = ctx.elapsedMs();

    // ---- AFTER PARSE ----
    await this.bus.emit(this.makeHookContext('afterParse', ctx.id, { ocrResult, document }));

    // ---- BEFORE VALIDATE ----
    await this.bus.emit(this.makeHookContext('beforeValidate', ctx.id, { document }));

    // ---- VALIDATE ----
    try {
      for (const validator of this.config.validators ?? []) {
        if (!validator.appliesTo(document.documentType)) continue;
        const result = await validator.validate(document);
        document.warnings.push(...result.warnings);
        if (result.normalizedFields) {
          Object.assign(document.fields, result.normalizedFields);
        }
      }
    } catch (err) {
      throw new GlyphError('Validation failed', 'VALIDATION_ERROR', err);
    }

    // ---- AFTER VALIDATE ----
    await this.bus.emit(this.makeHookContext('afterValidate', ctx.id, { document }));

    // ---- BEFORE OUTPUT ----
    await this.bus.emit(this.makeHookContext('beforeOutput', ctx.id, { document }));

    // ---- OUTPUT ----
    let output: TOutput;
    try {
      if (this.config.outputFormatter) {
        const outputOpts = options.outputOptions ?? this.config.outputOptions;
        output = await this.config.outputFormatter.format(document, outputOpts);
      } else {
        output = document as unknown as TOutput;
      }
    } catch (err) {
      throw new GlyphError('Output formatting failed', 'OUTPUT_ERROR', err);
    }

    // ---- AFTER OUTPUT ----
    await this.bus.emit(this.makeHookContext('afterOutput', ctx.id, { document, output }));

    return output;
  }

  async dispose(): Promise<void> {
    await this.config.ocrProvider.dispose();
    for (const plugin of this.config.plugins ?? []) {
      await plugin.uninstall?.();
    }
    this.bus.clear();
    this.initialized = false;
  }
}

/**
 * PipelineBuilder — fluent API for constructing a GlyphPipeline.
 *
 * @example
 * const pipeline = new PipelineBuilder()
 *   .usePreprocessor(myPreprocessor)
 *   .useOCR(rapidOcrProvider)
 *   .useParser(passportParser)
 *   .useValidator(mrzValidator)
 *   .build();
 *
 * const result = await pipeline.run('/path/to/passport.jpg');
 */
export class PipelineBuilder<T extends ParsedFields = ParsedFields, TOutput = GlyphDocument<T>> {
  private _input?: InputAdapter;
  private _preprocessor?: Preprocessor;
  private _preprocessorOptions?: PreprocessorOptions;
  private _ocrProvider?: OcrProvider;
  private _ocrOptions?: OcrProviderOptions;
  private _parser?: DocumentParser<T>;
  private _parserOptions?: ParserOptions;
  private _validators: DocumentValidator<T>[] = [];
  private _outputFormatter?: OutputFormatter<T, TOutput>;
  private _outputOptions?: OutputOptions;
  private _plugins: GlyphPlugin[] = [];
  private readonly _bus = new InternalHookBus();

  useInput(adapter: InputAdapter): this {
    this._input = adapter;
    return this;
  }

  usePreprocessor(preprocessor: Preprocessor, options?: PreprocessorOptions): this {
    this._preprocessor = preprocessor;
    this._preprocessorOptions = options;
    return this;
  }

  useOCR(provider: OcrProvider, options?: OcrProviderOptions): this {
    this._ocrProvider = provider;
    this._ocrOptions = options;
    return this;
  }

  useParser<U extends ParsedFields>(
    parser: DocumentParser<U>,
    options?: ParserOptions,
  ): PipelineBuilder<U, TOutput> {
    const builder = this as unknown as PipelineBuilder<U, TOutput>;
    builder._parser = parser;
    builder._parserOptions = options;
    return builder;
  }

  useValidator(validator: DocumentValidator<T>): this {
    this._validators.push(validator);
    return this;
  }

  useOutput<U>(
    formatter: OutputFormatter<T, U>,
    options?: OutputOptions,
  ): PipelineBuilder<T, U> {
    const builder = this as unknown as PipelineBuilder<T, U>;
    builder._outputFormatter = formatter;
    builder._outputOptions = options;
    return builder;
  }

  usePlugin(plugin: GlyphPlugin): this {
    this._plugins.push(plugin);
    return this;
  }

  on<K extends HookName>(
    hook: K,
    handler: HookHandler<HookPayloadMap[K]>,
  ): this {
    this._bus.on(hook, handler);
    return this;
  }

  build(): GlyphPipeline<T, TOutput> {
    if (!this._ocrProvider) {
      throw new GlyphError('An OCR provider is required. Call .useOCR() before .build().', 'INPUT_ERROR');
    }
    if (!this._parser) {
      throw new GlyphError('A parser is required. Call .useParser() before .build().', 'INPUT_ERROR');
    }

    // Install plugins
    for (const plugin of this._plugins) {
      plugin.install?.(this._bus);
    }

    return new GlyphPipeline<T, TOutput>(
      {
        input: this._input,
        preprocessor: this._preprocessor,
        preprocessorOptions: this._preprocessorOptions,
        ocrProvider: this._ocrProvider,
        ocrOptions: this._ocrOptions,
        parser: this._parser,
        parserOptions: this._parserOptions,
        validators: this._validators,
        outputFormatter: this._outputFormatter,
        outputOptions: this._outputOptions,
        plugins: this._plugins,
      },
      this._bus,
    );
  }
}

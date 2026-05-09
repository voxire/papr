/**
 * RapidOcrProvider — wraps the RapidOCR Python/ONNX engine.
 *
 * RapidOCR runs ONNX-based models locally for high-quality, CPU-first OCR.
 * This provider communicates via the @voxire/native Rust bindings when available,
 * falling back to a subprocess bridge.
 *
 * Models required: rapidocr detection + recognition ONNX files.
 */
import type { OcrBlock, OcrLine, OcrProviderInfo, OcrProviderOptions, ProcessedImage } from '@voxire/core';
import { GlyphError } from '@voxire/core';
import { BaseOcrProvider } from '../base.js';

export interface RapidOcrConfig {
  /** Path to the detection model (.onnx) */
  detModelPath?: string;
  /** Path to the recognition model (.onnx) */
  recModelPath?: string;
  /** Path to the classification model (.onnx) — optional */
  clsModelPath?: string;
  /** Use GPU inference if available */
  useGpu?: boolean;
  /** Number of threads for CPU inference */
  numThreads?: number;
  /** Minimum text box score threshold */
  boxThreshold?: number;
  /** Minimum text recognition score threshold */
  unclipRatio?: number;
}

export interface RapidOcrRawWord {
  text: string;
  score: number;
  box: [number, number, number, number, number, number, number, number];
}

export class RapidOcrProvider extends BaseOcrProvider {
  readonly info: OcrProviderInfo = {
    name: 'rapidocr',
    version: '0.1.0',
    supportsMultiPage: true,
    requiresNetwork: false,
    supportedLanguages: ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'ar'],
  };

  private nativeBinding: NativeRapidOcr | null = null;

  constructor(private readonly config: RapidOcrConfig = {}) {
    super();
  }

  protected async onInitialize(): Promise<void> {
    try {
      // Attempt to load native Rust bindings
      const native = (await import('@voxire/native').catch(() => null)) as NativeWithRapidOcr | null;
      if (native?.RapidOcr) {
        const binding = new native.RapidOcr({
          detModelPath: this.config.detModelPath,
          recModelPath: this.config.recModelPath,
          clsModelPath: this.config.clsModelPath,
          numThreads: this.config.numThreads ?? 4,
          boxThreshold: this.config.boxThreshold ?? 0.3,
        });
        await binding.initialize();
        this.nativeBinding = binding;
      }
    } catch (err) {
      throw new GlyphError(
        'RapidOCR native bindings failed to initialize. Ensure @voxire/native is installed.',
        'NATIVE_ERROR',
        err,
      );
    }
  }

  protected async recognizeImages(
    images: ProcessedImage[],
    options?: OcrProviderOptions,
  ): Promise<OcrBlock[]> {
    if (!this.nativeBinding) {
      throw new GlyphError(
        'RapidOCR is not initialized. Call initialize() first.',
        'PROVIDER_ERROR',
      );
    }

    const blocks: OcrBlock[] = [];

    for (let pageIndex = 0; pageIndex < images.length; pageIndex++) {
      const image = images[pageIndex]!;
      const rawResult = await this.nativeBinding.recognize(image.data, image.width, image.height);
      const pageBlocks = this.parseRawResult(rawResult, pageIndex, options);
      blocks.push(...pageBlocks);
    }

    return blocks;
  }

  protected override async onDispose(): Promise<void> {
    await this.nativeBinding?.dispose();
    this.nativeBinding = null;
  }

  private parseRawResult(
    rawWords: RapidOcrRawWord[],
    pageIndex: number,
    options?: OcrProviderOptions,
  ): OcrBlock[] {
    const minConf = options?.minWordConfidence ?? 0;

    return rawWords
      .filter((w) => w.score >= minConf)
      .map((w) => {
        const [x1, y1, x2, _y2, _x3, _y3, _x4, _y4] = w.box;
        const x = x1 ?? 0;
        const y = y1 ?? 0;
        const width = (x2 ?? 0) - x;
        const height = (_y4 ?? 0) - y;

        const line: OcrLine = {
          text: w.text,
          confidence: w.score,
          boundingBox: { x, y, width, height },
          words: [
            {
              text: w.text,
              confidence: w.score,
              boundingBox: { x, y, width, height },
            },
          ],
        };

        return this.makeBlock(w.text, w.score, pageIndex, [line], { x, y, width, height });
      });
  }
}

// Stub types for native binding (actual type comes from @voxire/native when available)
interface NativeRapidOcr {
  initialize(): Promise<void>;
  recognize(data: Uint8Array, width: number, height: number): Promise<RapidOcrRawWord[]>;
  dispose(): Promise<void>;
}

interface NativeWithRapidOcr {
  RapidOcr?: new (config: Record<string, unknown>) => NativeRapidOcr;
}

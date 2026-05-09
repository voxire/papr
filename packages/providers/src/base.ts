import type {
  OcrBlock,
  OcrLine,
  OcrProvider,
  OcrProviderInfo,
  OcrProviderOptions,
  OcrResult,
  ProcessedImage,
} from '@voxire/core';

/**
 * BaseOcrProvider — shared scaffolding for provider implementations.
 * Subclasses override `recognizeImages` to implement the actual OCR logic.
 */
export abstract class BaseOcrProvider implements OcrProvider {
  abstract readonly info: OcrProviderInfo;

  protected initialized = false;

  async initialize(): Promise<void> {
    if (this.initialized) return;
    await this.onInitialize();
    this.initialized = true;
  }

  async recognize(images: ProcessedImage[], options?: OcrProviderOptions): Promise<OcrResult> {
    if (!this.initialized) {
      await this.initialize();
    }
    const startMs = Date.now();
    const blocks = await this.recognizeImages(images, options);
    const ocrMs = Date.now() - startMs;

    const confidence =
      blocks.length > 0
        ? blocks.reduce((sum, b) => sum + b.confidence, 0) / blocks.length
        : 0;

    const fullText = blocks.map((b) => b.text).join('\n');

    return {
      blocks,
      fullText,
      confidence,
      pageCount: images.length,
      ocrMs,
      provider: this.info.name,
    };
  }

  async dispose(): Promise<void> {
    await this.onDispose();
    this.initialized = false;
  }

  protected abstract onInitialize(): Promise<void>;

  protected abstract recognizeImages(
    images: ProcessedImage[],
    options?: OcrProviderOptions,
  ): Promise<OcrBlock[]>;

  protected async onDispose(): Promise<void> {
    // Default: no-op
  }

  protected makeBlock(
    text: string,
    confidence: number,
    pageIndex: number,
    lines: OcrLine[] = [],
    boundingBox = { x: 0, y: 0, width: 0, height: 0 },
  ): OcrBlock {
    return {
      text,
      confidence,
      boundingBox,
      lines,
      pageIndex,
    };
  }
}

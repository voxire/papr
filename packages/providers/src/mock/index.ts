/**
 * MockOcrProvider — deterministic test provider.
 * Returns configurable fixed results without any actual OCR.
 * Use in unit tests and pipeline development.
 */
import type { OcrBlock, OcrProviderInfo, OcrProviderOptions, ProcessedImage } from '@voxire/core';
import { BaseOcrProvider } from '../base.js';

export interface MockOcrProviderConfig {
  /** Fixed text blocks to return on every call */
  blocks?: OcrBlock[];
  /** Fixed full text to return */
  fullText?: string;
  /** Simulated processing delay in ms */
  delayMs?: number;
  /** Error to throw (for testing error paths) */
  throwError?: Error;
}

export class MockOcrProvider extends BaseOcrProvider {
  readonly info: OcrProviderInfo = {
    name: 'mock',
    version: '0.1.0',
    supportsMultiPage: true,
    requiresNetwork: false,
    supportedLanguages: ['*'],
  };

  constructor(private readonly config: MockOcrProviderConfig = {}) {
    super();
  }

  protected async onInitialize(): Promise<void> {
    // No initialization needed
  }

  protected async recognizeImages(
    images: ProcessedImage[],
    _options?: OcrProviderOptions,
  ): Promise<OcrBlock[]> {
    if (this.config.delayMs) {
      await new Promise((r) => setTimeout(r, this.config.delayMs));
    }
    if (this.config.throwError) {
      throw this.config.throwError;
    }

    if (this.config.blocks) {
      return this.config.blocks;
    }

    // Default: return one block per page with generic text
    return images.map((_, i) =>
      this.makeBlock(this.config.fullText ?? `Mock OCR text for page ${i + 1}`, 0.99, i),
    );
  }
}

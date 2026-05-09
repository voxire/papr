/**
 * TesseractProvider — wraps Tesseract.js for browser-compatible OCR fallback.
 * Uses @tesseract/core via tesseract.js npm package.
 */
import type { OcrBlock, OcrLine, OcrProviderInfo, OcrProviderOptions, ProcessedImage } from '@voxire/core';
import { GlyphError } from '@voxire/core';
import { BaseOcrProvider } from '../base.js';

export interface TesseractConfig {
  /** Language codes (e.g. 'eng', 'fra') — must match available traineddata files */
  languages?: string[];
  /** Custom path to trained data files */
  langPath?: string;
  /** Log progress to stderr */
  logger?: boolean;
  /** Page segmentation mode (0-13) */
  psm?: number;
  /** OCR engine mode (0=legacy, 1=LSTM, 2=both, 3=default) */
  oem?: number;
}

export class TesseractProvider extends BaseOcrProvider {
  readonly info: OcrProviderInfo = {
    name: 'tesseract',
    version: '0.1.0',
    supportsMultiPage: true,
    requiresNetwork: false,
    supportedLanguages: ['eng', 'fra', 'deu', 'spa', 'ita', 'por', 'jpn', 'chi_sim', 'ara'],
  };

  private worker: TesseractWorker | null = null;

  constructor(private readonly config: TesseractConfig = {}) {
    super();
  }

  protected async onInitialize(): Promise<void> {
    try {
      const { createWorker } = await import('tesseract.js');
      const langs = (this.config.languages ?? ['eng']).join('+');
      this.worker = (await createWorker(langs, this.config.oem ?? 1, {
        langPath: this.config.langPath,
        logger: this.config.logger ? (m: unknown) => console.error(m) : undefined,
      })) as TesseractWorker;
    } catch (err) {
      throw new GlyphError(
        'Tesseract.js failed to initialize. Ensure tesseract.js is installed: pnpm add tesseract.js',
        'PROVIDER_ERROR',
        err,
      );
    }
  }

  protected async recognizeImages(
    images: ProcessedImage[],
    options?: OcrProviderOptions,
  ): Promise<OcrBlock[]> {
    if (!this.worker) {
      throw new GlyphError('Tesseract worker not initialized', 'PROVIDER_ERROR');
    }

    const blocks: OcrBlock[] = [];
    const minConf = (options?.minWordConfidence ?? 0) * 100; // tesseract uses 0-100

    for (let pageIndex = 0; pageIndex < images.length; pageIndex++) {
      const image = images[pageIndex]!;

      const { data } = await this.worker.recognize({
        data: image.data,
        width: image.width,
        height: image.height,
      });

      for (const block of data.blocks ?? []) {
        const lines: OcrLine[] = (block.paragraphs ?? []).flatMap((p: TesseractParagraph) =>
          (p.lines ?? []).map((l: TesseractLine) => ({
            text: l.text.trim(),
            confidence: l.confidence / 100,
            boundingBox: mapBox(l.bbox),
            words: (l.words ?? [])
              .filter((w: TesseractWord) => w.confidence >= minConf)
              .map((w: TesseractWord) => ({
                text: w.text,
                confidence: w.confidence / 100,
                boundingBox: mapBox(w.bbox),
              })),
          })),
        );

        blocks.push(
          this.makeBlock(
            block.text.trim(),
            block.confidence / 100,
            pageIndex,
            lines,
            mapBox(block.bbox),
          ),
        );
      }
    }

    return blocks;
  }

  protected override async onDispose(): Promise<void> {
    await this.worker?.terminate();
    this.worker = null;
  }
}

function mapBox(bbox: { x0: number; y0: number; x1: number; y1: number }) {
  return {
    x: bbox.x0,
    y: bbox.y0,
    width: bbox.x1 - bbox.x0,
    height: bbox.y1 - bbox.y0,
  };
}

// Minimal types for tesseract.js
interface TesseractWorker {
  recognize(image: unknown): Promise<{ data: TesseractData }>;
  terminate(): Promise<void>;
}
interface TesseractData {
  blocks?: TesseractBlock[];
  text: string;
  confidence: number;
}
interface TesseractBlock {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  paragraphs?: TesseractParagraph[];
}
interface TesseractParagraph {
  lines?: TesseractLine[];
}
interface TesseractLine {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
  words?: TesseractWord[];
}
interface TesseractWord {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
}

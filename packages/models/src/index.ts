/**
 * @voxire/models — ONNX model registry and management for Glyph.
 *
 * Provides a registry of available models with download URLs,
 * local caching, and integrity verification.
 */
import { createHash } from 'crypto';
import { existsSync, mkdirSync } from 'fs';
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';

export type ModelName =
  | 'rapidocr-det'
  | 'rapidocr-rec-en'
  | 'rapidocr-rec-zh'
  | 'rapidocr-cls'
  | 'layout-det';

export interface ModelInfo {
  name: ModelName;
  description: string;
  url: string;
  sha256: string;
  sizeBytes: number;
  version: string;
}

export const MODEL_REGISTRY: Record<ModelName, ModelInfo> = {
  'rapidocr-det': {
    name: 'rapidocr-det',
    description: 'RapidOCR text detection model (en/zh)',
    url: 'https://github.com/RapidAI/RapidOCR/releases/download/v1.0.0/ch_PP-OCRv4_det_infer.onnx',
    sha256: 'placeholder-sha256',
    sizeBytes: 4_700_000,
    version: '4.0.0',
  },
  'rapidocr-rec-en': {
    name: 'rapidocr-rec-en',
    description: 'RapidOCR English text recognition model',
    url: 'https://github.com/RapidAI/RapidOCR/releases/download/v1.0.0/en_PP-OCRv4_rec_infer.onnx',
    sha256: 'placeholder-sha256',
    sizeBytes: 10_200_000,
    version: '4.0.0',
  },
  'rapidocr-rec-zh': {
    name: 'rapidocr-rec-zh',
    description: 'RapidOCR Chinese+English text recognition model',
    url: 'https://github.com/RapidAI/RapidOCR/releases/download/v1.0.0/ch_PP-OCRv4_rec_infer.onnx',
    sha256: 'placeholder-sha256',
    sizeBytes: 45_000_000,
    version: '4.0.0',
  },
  'rapidocr-cls': {
    name: 'rapidocr-cls',
    description: 'RapidOCR text orientation classification model',
    url: 'https://github.com/RapidAI/RapidOCR/releases/download/v1.0.0/ch_ppocr_mobile_v2.0_cls_infer.onnx',
    sha256: 'placeholder-sha256',
    sizeBytes: 1_400_000,
    version: '2.0.0',
  },
  'layout-det': {
    name: 'layout-det',
    description: 'Document layout detection model (Phase 3)',
    url: 'https://placeholder.voxire.dev/models/layout-det.onnx',
    sha256: 'placeholder-sha256',
    sizeBytes: 20_000_000,
    version: '0.1.0',
  },
};

export class ModelManager {
  private readonly cacheDir: string;

  constructor(cacheDir?: string) {
    this.cacheDir = cacheDir ?? join(process.env['HOME'] ?? '/tmp', '.cache', 'voxire', 'models');
    mkdirSync(this.cacheDir, { recursive: true });
  }

  modelPath(name: ModelName): string {
    return join(this.cacheDir, `${name}.onnx`);
  }

  isCached(name: ModelName): boolean {
    return existsSync(this.modelPath(name));
  }

  async download(name: ModelName, onProgress?: (pct: number) => void): Promise<string> {
    const info = MODEL_REGISTRY[name];
    const dest = this.modelPath(name);

    if (this.isCached(name)) {
      return dest;
    }

    const response = await fetch(info.url);
    if (!response.ok) {
      throw new Error(`Failed to download ${name}: HTTP ${response.status}`);
    }

    const contentLength = Number(response.headers.get('content-length') ?? info.sizeBytes);
    const reader = response.body?.getReader();
    if (!reader) throw new Error('No response body');

    const chunks: Uint8Array[] = [];
    let received = 0;

    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.byteLength;
        onProgress?.(Math.round((received / contentLength) * 100));
      }
    }

    const buffer = Buffer.concat(chunks);

    // Verify checksum if not placeholder
    if (!info.sha256.startsWith('placeholder')) {
      const hash = createHash('sha256').update(buffer).digest('hex');
      if (hash !== info.sha256) {
        throw new Error(`Checksum mismatch for ${name}: expected ${info.sha256}, got ${hash}`);
      }
    }

    await writeFile(dest, buffer);
    return dest;
  }

  async ensure(name: ModelName, onProgress?: (pct: number) => void): Promise<string> {
    if (!this.isCached(name)) {
      await this.download(name, onProgress);
    }
    return this.modelPath(name);
  }

  listCached(): ModelName[] {
    return (Object.keys(MODEL_REGISTRY) as ModelName[]).filter((n) => this.isCached(n));
  }
}

export const defaultModelManager = new ModelManager();

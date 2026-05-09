/**
 * @voxire/native — TypeScript wrapper for the Glyph Rust native bindings.
 *
 * This module loads the platform-specific .node binary and exposes typed APIs.
 * If native bindings are not available, all functions throw with a helpful message.
 */

export interface NativePreprocessOptions {
  maxDimension?: number;
  targetWidth?: number;
  targetHeight?: number;
  grayscale?: boolean;
  denoiseSigma?: number;
  normalizeContrast?: boolean;
  binarize?: boolean;
  sharpenSigma?: number;
  sharpenThreshold?: number;
}

export interface NativePreprocessResult {
  data: Buffer;
  width: number;
  height: number;
  channels: number;
  stepsApplied: string[];
}

type NativeModule = {
  preprocessImage(data: Buffer, options?: NativePreprocessOptions): NativePreprocessResult;
  preprocessDocument(data: Buffer): NativePreprocessResult;
  preprocessMrz(data: Buffer): NativePreprocessResult;
  preprocessText(data: Buffer): NativePreprocessResult;
  nativeVersion(): string;
};

function loadNative(): NativeModule | null {
  // Try platform-specific package first, then local .node file
  const candidates = [
    () => require(`@voxire/native-${process.platform}-${process.arch}`),
    () => {
      const binding = require('bindings');
      return binding('glyph-native');
    },
  ];

  for (const load of candidates) {
    try {
      return load() as NativeModule;
    } catch {
      // Continue to next candidate
    }
  }

  return null;
}

const native = loadNative();

function assertNative(fn: string): NativeModule {
  if (!native) {
    throw new Error(
      `@voxire/native: Cannot call \`${fn}\` — native bindings are not available on this platform. ` +
        `Run \`pnpm build:rs\` to compile them, or install the pre-built package for your platform.`,
    );
  }
  return native;
}

export function preprocessImage(
  data: Buffer,
  options?: NativePreprocessOptions,
): NativePreprocessResult {
  return assertNative('preprocessImage').preprocessImage(data, options);
}

export function preprocessDocument(data: Buffer): NativePreprocessResult {
  return assertNative('preprocessDocument').preprocessDocument(data);
}

export function preprocessMrz(data: Buffer): NativePreprocessResult {
  return assertNative('preprocessMrz').preprocessMrz(data);
}

export function preprocessText(data: Buffer): NativePreprocessResult {
  return assertNative('preprocessText').preprocessText(data);
}

export function nativeVersion(): string {
  return assertNative('nativeVersion').nativeVersion();
}

export function isNativeAvailable(): boolean {
  return native !== null;
}

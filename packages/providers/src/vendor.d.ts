// Stub declarations for optional peer dependencies.
// These packages are dynamically imported at runtime and may not be installed.

declare module 'tesseract.js' {
  export function createWorker(
    langs: string,
    oem?: number,
    options?: Record<string, unknown>,
  ): Promise<unknown>;
}

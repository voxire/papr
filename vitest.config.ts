import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['packages/*/src/**/__tests__/**/*.test.ts'],
    coverage: {
      reporter: ['text', 'json', 'html'],
      include: ['packages/*/src/**/*.ts'],
      exclude: ['packages/*/src/**/__tests__/**'],
    },
  },
  resolve: {
    alias: {
      '@voxire/core': new URL('./packages/core/src/index.ts', import.meta.url).pathname,
      '@voxire/parsers': new URL('./packages/parsers/src/index.ts', import.meta.url).pathname,
      '@voxire/validators': new URL('./packages/validators/src/index.ts', import.meta.url).pathname,
      '@voxire/outputs': new URL('./packages/outputs/src/index.ts', import.meta.url).pathname,
      '@voxire/providers': new URL('./packages/providers/src/index.ts', import.meta.url).pathname,
      '@voxire/native': new URL('./packages/native/src/index.ts', import.meta.url).pathname,
      '@voxire/models': new URL('./packages/models/src/index.ts', import.meta.url).pathname,
    },
  },
});

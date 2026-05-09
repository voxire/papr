import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/__tests__/**/*.test.ts'],
  },
  resolve: {
    alias: {
      '@voxire/core': resolve(__dirname, '../core/src/index.ts'),
      '@voxire/parsers': resolve(__dirname, '../parsers/src/index.ts'),
      '@voxire/validators': resolve(__dirname, './src/index.ts'),
    },
  },
});

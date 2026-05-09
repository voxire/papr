import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'rapidocr/index': 'src/rapidocr/index.ts',
    'tesseract/index': 'src/tesseract/index.ts',
    'mock/index': 'src/mock/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  external: ['tesseract.js', '@voxire/native'],
});

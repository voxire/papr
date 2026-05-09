import { defineConfig } from 'tsup';

export default defineConfig({
  entry: {
    index: 'src/index.ts',
    'passport/index': 'src/passport/index.ts',
    'invoice/index': 'src/invoice/index.ts',
    'receipt/index': 'src/receipt/index.ts',
    'generic/index': 'src/generic/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
});

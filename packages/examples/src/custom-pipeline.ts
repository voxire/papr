/**
 * Example: Fully custom pipeline with hooks and plugins.
 */

import {
  createPipeline,
  MockOcrProvider,
  type GlyphPlugin,
  type HookRegistry,
  type PluginInfo,
} from '@voxire/glyph';
import { GenericParser } from '@voxire/parsers';
import { JsonFormatter } from '@voxire/outputs';

// Custom logging plugin
class TimingPlugin implements GlyphPlugin {
  readonly info: PluginInfo = {
    name: 'timing-plugin',
    version: '1.0.0',
    description: 'Logs timing for each pipeline stage',
  };

  private timings: Record<string, number> = {};

  install(hooks: HookRegistry): void {
    hooks.on('beforeOcr', (ctx) => {
      this.timings['ocr_start'] = Date.now();
      console.log(`[${ctx.pipelineId}] Starting OCR...`);
    });

    hooks.on('afterOcr', (ctx) => {
      const elapsed = Date.now() - (this.timings['ocr_start'] ?? Date.now());
      console.log(`[${ctx.pipelineId}] OCR complete in ${elapsed}ms`);
    });

    hooks.on('afterOutput', (ctx) => {
      console.log(`[${ctx.pipelineId}] Pipeline complete.`);
    });
  }
}

async function main() {
  const pipeline = createPipeline()
    .useOCR(new MockOcrProvider({ delayMs: 100 }))
    .useParser(new GenericParser({ patterns: { email: /([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/i } }))
    .usePlugin(new TimingPlugin())
    .useOutput(new JsonFormatter())
    // Inline hook (no plugin needed for simple cases)
    .on('beforePreprocess', (ctx) => {
      console.log(`[${ctx.pipelineId}] Processing input: ${ctx.data.input.mimeType}`);
    })
    .build();

  try {
    const result = await pipeline.run(Buffer.from('hello@example.com'), {
      metadata: { demo: true },
    });
    console.log('\nResult:', result.slice(0, 200) + '...');
  } finally {
    await pipeline.dispose();
  }
}

main().catch(console.error);

/**
 * Example: Passport scanning with the full pipeline.
 *
 * This demonstrates how to build a passport parsing pipeline with:
 * - RapidOCR provider (falls back to Mock in this example)
 * - PassportParser
 * - MrzValidator
 * - JSON output
 */

import {
  createPipeline,
  MockOcrProvider,
  JsonFormatter,
} from '@voxire/glyph';
import { PassportParser } from '@voxire/parsers';
import { MrzValidator } from '@voxire/validators';

async function main() {
  // Build a passport scanning pipeline
  const pipeline = createPipeline()
    .useOCR(
      new MockOcrProvider({
        // Simulate a passport MRZ OCR result
        fullText: [
          'REPUBLIC OF EXAMPLE',
          'PASSPORT',
          'Surname / Nom / Apellidos',
          'HOMSI',
          'Given names / Prénoms / Nombres',
          'MOHAMAD',
          'Nationality: EXAMPLE',
          'Date of birth / Date de naissance: 01 JAN 1990',
          'Sex / Sexe: M',
          'Place of birth: DAMASCUS',
          'Date of issue: 01 JAN 2020',
          'Date of expiry: 01 JAN 2030',
          'P<EXAHOMSI<<MOHAMAD<<<<<<<<<<<<<<<<<<<<<<<<<',
          'AB1234567<3EXA9001011M3001014<<<<<<<<<<<<<<<6',
        ].join('\n'),
      }),
    )
    .useParser(new PassportParser())
    .useValidator(new MrzValidator())
    .useOutput(new JsonFormatter())
    .build();

  try {
    // In a real scenario, pass a file path or Buffer
    const result = await pipeline.run(Buffer.from('fake-image-data'), {
      metadata: { source: 'example' },
    });

    console.log('=== Passport Parse Result ===');
    console.log(result);
  } catch (err) {
    console.error('Pipeline failed:', err);
  } finally {
    await pipeline.dispose();
  }
}

main().catch(console.error);

/**
 * Example: Invoice parsing with validation.
 */
import {
  createPipeline,
  MockOcrProvider,
  FlatJsonFormatter,
} from '@voxire/glyph';
import { InvoiceParser } from '@voxire/parsers';
import { IbanValidator, InvoiceTotalValidator } from '@voxire/validators';

async function main() {
  const pipeline = createPipeline()
    .useOCR(
      new MockOcrProvider({
        fullText: [
          'ACME Corp Ltd',
          '123 Business Street, London, UK',
          '',
          'INVOICE',
          'Invoice Number: INV-2024-001',
          'Invoice Date: 15/01/2024',
          'Due Date: 15/02/2024',
          '',
          'Bill To:',
          'Client Name',
          '456 Client Road',
          '',
          'Description                 Amount',
          'Software Development        8500.00',
          'Design Services              500.00',
          '',
          'Subtotal:               9000.00',
          'VAT (20%):              1800.00',
          'Total:                 10800.00',
          '',
          'Payment Details:',
          'IBAN: GB82WEST12345698765432',
          'Currency: GBP',
        ].join('\n'),
      }),
    )
    .useParser(new InvoiceParser())
    .useValidator(new IbanValidator())
    .useValidator(new InvoiceTotalValidator())
    .useOutput(new FlatJsonFormatter())
    .build();

  try {
    const result = await pipeline.run(Buffer.from('fake-invoice'), {
      metadata: { source: 'invoice-example' },
    });

    console.log('=== Invoice Parse Result ===');
    console.log(JSON.stringify(result, null, 2));
  } finally {
    await pipeline.dispose();
  }
}

main().catch(console.error);

---
"@voxire/glyph": minor
"@voxire/core": minor
"@voxire/providers": minor
"@voxire/parsers": minor
"@voxire/validators": minor
"@voxire/outputs": minor
"@voxire/native": minor
"@voxire/models": minor
---

Initial release of @voxire/glyph — production-grade OCR and document intelligence platform.

- `@voxire/core` — interfaces, types, pipeline builder, plugin/hook system
- `@voxire/providers` — MockOcr, RapidOCR, Tesseract providers
- `@voxire/parsers` — Passport (ICAO MRZ), Invoice, Receipt, Generic parsers
- `@voxire/validators` — MRZ, IBAN, InvoiceTotal validators
- `@voxire/outputs` — JSON, FlatJSON, CSV, Text formatters
- `@voxire/native` — Rust napi-rs preprocessing bindings
- `@voxire/models` — ONNX model registry + downloader

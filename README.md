# BEYOND-D

Turn a D&D adventure PDF into a navigable, auto-linked web experience inspired by D&D Beyond.

## Quick start

```bash
python3 src/cli.py import-pdf ./adventure.pdf --out data/adventure.json
python3 src/cli.py build-site data/adventure.json --out dist
python3 src/cli.py serve --dir dist --port 8000
```

Open http://localhost:8000

## What it does

- Extracts text from PDF and infers chapter/section headings.
- Builds stable slugs/anchors.
- Performs simple entity detection (Title Case spans) and cross-linking.
- Renders a static website with:
  - left navigation tree
  - deep links
  - previous/next chapter navigation
  - autolinked references

## Notes

- Best results on text PDFs. Scanned PDFs may require OCR pre-processing.
- This is a practical MVP you can iterate on with stricter D&D entity dictionaries.

# BEYOND-D

Turn a D&D adventure PDF into a navigable, auto-linked web experience inspired by D&D Beyond.

## Web app (GitHub Pages)

A fully client-side web app lives in `docs/` — open it, create a local profile, drop in an adventure PDF, and read it in a D&D-Beyond-style reader. Everything is stored in your browser (localStorage); nothing is uploaded.

Features: multiple adventures, export/import as JSON, auto-linked entities, chapter navigation.

Serve locally to try it:

```bash
python -m http.server 8000 --directory docs
# open http://localhost:8000
```

To publish: repo **Settings → Pages → Deploy from a branch → `main` / `/docs`**. The app uses relative paths, so it works under the project Pages URL (`https://<user>.github.io/BEYOND-D/`).

## CLI (original)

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

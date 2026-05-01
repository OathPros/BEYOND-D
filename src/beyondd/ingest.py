import re
from typing import List

from .models import Adventure, Chapter, Section
from .utils import slugify


def _extract_text_pages(pdf_path: str) -> List[str]:
    try:
        import fitz  # PyMuPDF
    except ImportError as exc:
        raise RuntimeError("PyMuPDF is required: pip install pymupdf") from exc

    doc = fitz.open(pdf_path)
    pages = [p.get_text("text") for p in doc]
    doc.close()
    return pages


def _is_heading(line: str) -> bool:
    line = line.strip()
    if not line or len(line) > 80:
        return False
    if re.match(r"^(chapter\s+\d+[:\-])", line, flags=re.I):
        return True
    words = line.split()
    if 1 < len(words) <= 8 and line == line.title():
        return True
    return False


def import_pdf(pdf_path: str, adventure_id: str = "adventure") -> Adventure:
    pages = _extract_text_pages(pdf_path)
    title = "Untitled Adventure"
    chapters: List[Chapter] = []

    current_chapter = Chapter(id="chapter-1", title="Chapter 1", order=1)
    chapters.append(current_chapter)
    section_count = 0

    for page in pages:
        lines = [l.strip() for l in page.splitlines() if l.strip()]
        if not lines:
            continue
        if title == "Untitled Adventure":
            title = lines[0]

        for line in lines:
            if re.match(r"^chapter\s+\d+", line, flags=re.I):
                cid = slugify(line)
                current_chapter = Chapter(id=cid, title=line, order=len(chapters) + 1)
                chapters.append(current_chapter)
                continue

            if _is_heading(line):
                section_count += 1
                sid = f"{current_chapter.id}-{slugify(line)}-{section_count}"
                current_chapter.sections.append(
                    Section(
                        id=sid,
                        title=line,
                        level=2,
                        order=section_count,
                        chapter_id=current_chapter.id,
                    )
                )
                continue

            if not current_chapter.sections:
                section_count += 1
                sid = f"{current_chapter.id}-overview-{section_count}"
                current_chapter.sections.append(
                    Section(
                        id=sid,
                        title="Overview",
                        level=2,
                        order=section_count,
                        chapter_id=current_chapter.id,
                    )
                )
            current_chapter.sections[-1].blocks.append(line)

    entities = {}
    for ch in chapters:
        for sec in ch.sections:
            for block in sec.blocks:
                for m in re.findall(r"\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\b", block):
                    entities.setdefault(slugify(m), m)

    return Adventure(id=adventure_id, title=title, chapters=chapters, entities=entities)

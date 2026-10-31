"use strict";

// Port of src/beyondd/ingest.py to the browser, using pdf.js.

const STOPWORDS = new Set([
  "The", "A", "An", "In", "On", "At", "To", "Of", "For", "And", "But", "Or",
  "If", "When", "While", "After", "Before", "Each", "This", "That", "These",
  "Those", "It", "As", "With", "From", "By", "Chapter", "Introduction",
]);

async function extractTextPages(arrayBuffer, onProgress) {
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    if (onProgress) onProgress(i, pdf.numPages);
    const page = await pdf.getPage(i);
    const tc = await page.getTextContent();
    // Group items into lines by their Y coordinate.
    const lines = new Map();
    for (const item of tc.items) {
      if (!item.str.trim()) continue;
      const y = Math.round(item.transform[5] / 2) * 2;
      if (!lines.has(y)) lines.set(y, []);
      lines.get(y).push({ x: item.transform[4], str: item.str });
    }
    const ordered = [...lines.entries()]
      .sort((a, b) => b[0] - a[0]) // top of page first
      .map(([, items]) =>
        items.sort((a, b) => a.x - b.x).map((it) => it.str).join(" ")
      );
    pages.push(ordered.join("\n"));
  }
  return pages;
}

function isHeading(line) {
  line = line.trim();
  if (!line || line.length > 80) return false;
  if (/^chapter\s+\d+[:\-]/i.test(line)) return true;
  const words = line.split(/\s+/);
  if (words.length > 1 && words.length <= 8) {
    const titled = words
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
      .join(" ");
    if (line === titled) return true;
  }
  return false;
}

function parseAdventure(pages, id) {
  let title = "Untitled Adventure";
  const chapters = [];
  let currentChapter = { id: "chapter-1", title: "Chapter 1", order: 1, sections: [] };
  chapters.push(currentChapter);
  let sectionCount = 0;

  const newSection = (t) => {
    sectionCount += 1;
    const sec = {
      id: `${currentChapter.id}-${slugify(t)}-${sectionCount}`,
      title: t,
      level: 2,
      order: sectionCount,
      chapter_id: currentChapter.id,
      blocks: [],
    };
    currentChapter.sections.push(sec);
    return sec;
  };

  for (const page of pages) {
    const lines = page.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) continue;
    if (title === "Untitled Adventure") title = lines[0];

    for (const line of lines) {
      if (/^chapter\s+\d+/i.test(line)) {
        currentChapter = {
          id: slugify(line),
          title: line,
          order: chapters.length + 1,
          sections: [],
        };
        chapters.push(currentChapter);
        continue;
      }
      if (isHeading(line)) {
        newSection(line);
        continue;
      }
      if (!currentChapter.sections.length) newSection("Overview");
      currentChapter.sections[currentChapter.sections.length - 1].blocks.push(line);
    }
  }

  // Entity detection: Title Case spans, minus stopwords.
  const entities = {};
  const re = /\b([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,3})\b/g;
  for (const ch of chapters) {
    for (const sec of ch.sections) {
      for (const block of sec.blocks) {
        for (const m of block.matchAll(re)) {
          const label = m[1];
          const parts = label.split(/\s+/);
          if (parts.every((p) => STOPWORDS.has(p))) continue;
          entities[slugify(label)] = label;
        }
      }
    }
  }

  return { id, title, created: new Date().toISOString(), chapters, entities };
}

async function importPdf(file, onProgress) {
  const buf = await file.arrayBuffer();
  const pages = await extractTextPages(buf, onProgress);
  const base = file.name.replace(/\.pdf$/i, "");
  const id = `${slugify(base)}-${Date.now().toString(36)}`;
  return parseAdventure(pages, id);
}

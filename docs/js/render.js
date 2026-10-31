"use strict";

// Renders an adventure into the reader view. Entity autolinking is done on
// text nodes (never on HTML strings) so markup can never be corrupted.

function linkifyTextNode(node, entities) {
  const text = node.nodeValue;
  // Longest labels first so multi-word entities win over single words.
  const labels = Object.entries(entities)
    .sort((a, b) => b[1].length - a[1].length)
    .map(([slug, label]) => ({ slug, label, re: new RegExp(`\\b${label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`) }));

  let earliest = null;
  for (const e of labels) {
    const m = e.re.exec(text);
    if (m && (!earliest || m.index < earliest.index)) {
      earliest = { index: m.index, slug: e.slug, label: e.label };
    }
  }
  if (!earliest) return;

  const after = node.splitText(earliest.index);
  after.splitText(earliest.label.length);
  const a = document.createElement("a");
  a.className = "xref";
  a.href = `#/adventure/${window.__currentAdventureId}/entity-${earliest.slug}`;
  a.textContent = earliest.label;
  after.parentNode.replaceChild(a, after);
  // Recurse on the remaining text after the link.
  if (a.nextSibling && a.nextSibling.nodeType === Node.TEXT_NODE) {
    linkifyTextNode(a.nextSibling, entities);
  }
}

function linkifyParagraph(p, entities) {
  const walker = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) linkifyTextNode(n, entities);
}

function renderReader(adv, navEl, mainEl) {
  window.__currentAdventureId = adv.id;
  navEl.textContent = "";
  mainEl.textContent = "";

  const navTitle = document.createElement("h2");
  navTitle.textContent = adv.title;
  navEl.appendChild(navTitle);

  adv.chapters.forEach((ch, ci) => {
    const navCh = document.createElement("div");
    navCh.className = "nav-chapter";
    const h3 = document.createElement("h3");
    const h3a = document.createElement("a");
    h3a.href = `#/adventure/${adv.id}/${ch.id}`;
    h3a.textContent = ch.title;
    h3.appendChild(h3a);
    navCh.appendChild(h3);
    const ul = document.createElement("ul");
    for (const sec of ch.sections) {
      const li = document.createElement("li");
      const a = document.createElement("a");
      a.href = `#/adventure/${adv.id}/${sec.id}`;
      a.textContent = sec.title;
      li.appendChild(a);
      ul.appendChild(li);
    }
    navCh.appendChild(ul);
    navEl.appendChild(navCh);

    const section = document.createElement("section");
    section.id = ch.id;
    const h1 = document.createElement("h1");
    h1.textContent = ch.title;
    section.appendChild(h1);

    const cnav = document.createElement("div");
    cnav.className = "chapter-nav";
    const prev = adv.chapters[ci - 1];
    const next = adv.chapters[ci + 1];
    const mk = (target, label) => {
      if (!target) return document.createElement("span");
      const a = document.createElement("a");
      a.href = `#/adventure/${adv.id}/${target.id}`;
      a.textContent = label;
      return a;
    };
    cnav.appendChild(mk(prev, "← Prev Chapter"));
    cnav.appendChild(mk(next, "Next Chapter →"));
    section.appendChild(cnav);

    for (const sec of ch.sections) {
      const article = document.createElement("article");
      article.id = sec.id;
      const h2 = document.createElement("h2");
      h2.textContent = sec.title;
      article.appendChild(h2);
      for (const block of sec.blocks) {
        const p = document.createElement("p");
        p.textContent = block;
        article.appendChild(p);
      }
      section.appendChild(article);
    }
    mainEl.appendChild(section);
  });

  // Entity glossary.
  const ent = document.createElement("section");
  ent.className = "entity-index";
  const eh = document.createElement("h2");
  eh.textContent = "Entities";
  ent.appendChild(eh);
  const eul = document.createElement("ul");
  for (const [slug, label] of Object.entries(adv.entities).sort((a, b) =>
    a[1].localeCompare(b[1])
  )) {
    const li = document.createElement("li");
    li.id = `entity-${slug}`;
    li.textContent = label;
    eul.appendChild(li);
  }
  ent.appendChild(eul);
  mainEl.appendChild(ent);

  // Autolink all paragraph text nodes.
  mainEl.querySelectorAll("article p").forEach((p) => linkifyParagraph(p, adv.entities));
}

"use strict";

// Router + view wiring. Hash routes:
//   #/library
//   #/adventure/:id            → reader top
//   #/adventure/:id/:anchor    → scroll to section/entity anchor

const views = {
  profile: document.getElementById("view-profile"),
  library: document.getElementById("view-library"),
  reader: document.getElementById("view-reader"),
};

function show(name) {
  for (const [k, el] of Object.entries(views)) el.classList.toggle("hidden", k !== name);
}

function setStatus(msg, isError = false) {
  const el = document.getElementById("import-status");
  el.textContent = msg;
  el.classList.toggle("error", isError);
  el.classList.remove("hidden");
}

function clearStatus() {
  document.getElementById("import-status").classList.add("hidden");
}

function renderProfileChip() {
  const p = Store.getProfile();
  const chip = document.getElementById("profile-chip");
  if (p) {
    chip.textContent = `⚔ ${p.name}`;
    chip.classList.remove("hidden");
  } else {
    chip.classList.add("hidden");
  }
}

function renderLibrary() {
  const profile = Store.getProfile();
  document.getElementById("library-greeting").textContent =
    `${profile.name}'s Adventures`;
  const list = document.getElementById("adventure-list");
  list.textContent = "";
  const adventures = Store.getAdventures();
  if (!adventures.length) {
    const p = document.createElement("p");
    p.className = "empty-note";
    p.textContent = "No adventures yet — drop a PDF above to create your first.";
    list.appendChild(p);
    return;
  }
  for (const adv of adventures) {
    const card = document.createElement("div");
    card.className = "adventure-card";

    const h3 = document.createElement("h3");
    h3.textContent = adv.title;
    card.appendChild(h3);

    const meta = document.createElement("div");
    meta.className = "meta";
    const chapters = adv.chapters.length;
    const sections = adv.chapters.reduce((n, c) => n + c.sections.length, 0);
    const date = adv.created ? new Date(adv.created).toLocaleDateString() : "";
    meta.textContent = `${chapters} chapters · ${sections} sections · ${Object.keys(adv.entities).length} entities${date ? " · " + date : ""}`;
    card.appendChild(meta);

    const actions = document.createElement("div");
    actions.className = "actions";

    const open = document.createElement("a");
    open.className = "btn small primary";
    open.href = `#/adventure/${adv.id}`;
    open.textContent = "Open";
    actions.appendChild(open);

    const exp = document.createElement("button");
    exp.className = "btn small";
    exp.textContent = "Export";
    exp.onclick = () => Store.exportAdventure(adv.id);
    actions.appendChild(exp);

    const del = document.createElement("button");
    del.className = "btn small danger";
    del.textContent = "Delete";
    del.onclick = () => {
      if (confirm(`Delete "${adv.title}"? This cannot be undone.`)) {
        Store.deleteAdventure(adv.id);
        renderLibrary();
      }
    };
    actions.appendChild(del);

    card.appendChild(actions);
    list.appendChild(card);
  }
}

async function handlePdfFile(file) {
  if (!file) return;
  try {
    setStatus(`Parsing "${file.name}"…`);
    const adv = await importPdf(file, (page, total) =>
      setStatus(`Parsing "${file.name}"… page ${page}/${total}`)
    );
    Store.addAdventure(adv);
    setStatus(`Imported "${adv.title}".`);
    renderLibrary();
    location.hash = `#/adventure/${adv.id}`;
  } catch (err) {
    console.error(err);
    setStatus(`Failed to parse PDF: ${err.message}`, true);
  }
}

function handleJsonFile(file) {
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const adv = JSON.parse(reader.result);
      if (!adv.id || !adv.chapters) throw new Error("Not a BEYOND-D adventure file");
      Store.addAdventure(adv);
      setStatus(`Imported "${adv.title}".`);
      renderLibrary();
    } catch (err) {
      setStatus(`Import failed: ${err.message}`, true);
    }
  };
  reader.readAsText(file);
}

function route() {
  const profile = Store.getProfile();
  const hash = location.hash || "#/library";
  const parts = hash.replace(/^#\//, "").split("/");

  if (!profile) {
    show("profile");
    return;
  }
  renderProfileChip();

  if (parts[0] === "adventure" && parts[1]) {
    const adv = Store.getAdventure(parts[1]);
    if (!adv) {
      location.hash = "#/library";
      return;
    }
    show("reader");
    renderReader(adv, document.getElementById("reader-nav"), document.getElementById("reader-main"));
    const anchor = parts.slice(2).join("/");
    if (anchor) {
      requestAnimationFrame(() => {
        const el = document.getElementById(anchor);
        if (el) el.scrollIntoView();
      });
    } else {
      window.scrollTo(0, 0);
    }
    return;
  }

  show("library");
  renderLibrary();
}

function wire() {
  document.getElementById("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("profile-name").value.trim();
    if (!name) return;
    Store.saveProfile({ name, created: new Date().toISOString() });
    location.hash = "#/library";
    route();
  });

  const dz = document.getElementById("dropzone");
  const pdfInput = document.getElementById("file-pdf");
  const jsonInput = document.getElementById("file-json");

  document.getElementById("btn-pick-pdf").onclick = () => pdfInput.click();
  document.getElementById("btn-import-json").onclick = () => jsonInput.click();
  pdfInput.addEventListener("change", () => handlePdfFile(pdfInput.files[0]));
  jsonInput.addEventListener("change", () => handleJsonFile(jsonInput.files[0]));

  dz.addEventListener("dragover", (e) => {
    e.preventDefault();
    dz.classList.add("dragover");
  });
  dz.addEventListener("dragleave", () => dz.classList.remove("dragover"));
  dz.addEventListener("drop", (e) => {
    e.preventDefault();
    dz.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file && /\.pdf$/i.test(file.name)) handlePdfFile(file);
    else if (file && /\.json$/i.test(file.name)) handleJsonFile(file);
    else setStatus("Please drop a .pdf or exported .json file.", true);
  });

  window.addEventListener("hashchange", route);
}

wire();
route();

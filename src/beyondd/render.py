import json
from pathlib import Path


def _link_entities(text: str, entities: dict) -> str:
    out = text
    for slug, label in sorted(entities.items(), key=lambda x: len(x[1]), reverse=True):
        out = out.replace(label, f'<a class="xref" href="#entity-{slug}">{label}</a>')
    return out


def build_site(adventure_json_path: str, out_dir: str):
    data = json.loads(Path(adventure_json_path).read_text(encoding="utf-8"))
    out = Path(out_dir)
    out.mkdir(parents=True, exist_ok=True)

    nav_html = []
    body_html = []

    for ci, ch in enumerate(data["chapters"]):
        nav_html.append(f'<div class="chapter"><h3><a href="#{ch["id"]}">{ch["title"]}</a></h3><ul>')
        body_html.append(f'<section id="{ch["id"]}"><h1>{ch["title"]}</h1>')

        prev_link = data["chapters"][ci - 1]["id"] if ci > 0 else None
        next_link = data["chapters"][ci + 1]["id"] if ci < len(data["chapters"]) - 1 else None
        body_html.append('<div class="chapter-nav">')
        body_html.append(f'<a href="#{prev_link}">← Prev Chapter</a>' if prev_link else '<span></span>')
        body_html.append(f'<a href="#{next_link}">Next Chapter →</a>' if next_link else '<span></span>')
        body_html.append('</div>')

        for sec in ch["sections"]:
            nav_html.append(f'<li><a href="#{sec["id"]}">{sec["title"]}</a></li>')
            body_html.append(f'<article id="{sec["id"]}"><h2>{sec["title"]}</h2>')
            for block in sec["blocks"]:
                body_html.append(f"<p>{_link_entities(block, data['entities'])}</p>")
            body_html.append("</article>")

        nav_html.append("</ul></div>")
        body_html.append("</section>")

    entities_html = ["<section><h2>Entities</h2><ul>"]
    for slug, label in sorted(data["entities"].items(), key=lambda x: x[1]):
        entities_html.append(f'<li id="entity-{slug}">{label}</li>')
    entities_html.append("</ul></section>")

    html = f"""
<!doctype html>
<html>
<head>
  <meta charset=\"utf-8\" />
  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />
  <title>{data['title']}</title>
  <style>
    body {{ font-family: Arial, sans-serif; margin: 0; display: grid; grid-template-columns: 320px 1fr; }}
    nav {{ height: 100vh; overflow: auto; border-right: 1px solid #ddd; padding: 1rem; position: sticky; top: 0; }}
    main {{ padding: 1.25rem 2rem; max-width: 900px; }}
    .chapter-nav {{ display: flex; justify-content: space-between; margin: .75rem 0 1.25rem; }}
    a {{ color: #2456d3; text-decoration: none; }}
    a:hover {{ text-decoration: underline; }}
    .xref {{ font-weight: 600; }}
  </style>
</head>
<body>
  <nav>
    <h2>{data['title']}</h2>
    {''.join(nav_html)}
  </nav>
  <main>
    {''.join(body_html)}
    {''.join(entities_html)}
  </main>
</body>
</html>
"""
    (out / "index.html").write_text(html, encoding="utf-8")

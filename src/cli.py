#!/usr/bin/env python3
import argparse
import json
from http.server import HTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import os

from beyondd.ingest import import_pdf
from beyondd.render import build_site


def cmd_import_pdf(args):
    adv = import_pdf(args.pdf, adventure_id=args.id)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(adv.to_dict(), indent=2), encoding="utf-8")
    print(f"Wrote {out}")


def cmd_build_site(args):
    build_site(args.input, args.out)
    print(f"Built site in {args.out}")


def cmd_serve(args):
    os.chdir(args.dir)
    httpd = HTTPServer(("0.0.0.0", args.port), SimpleHTTPRequestHandler)
    print(f"Serving http://localhost:{args.port} from {args.dir}")
    httpd.serve_forever()


def main():
    p = argparse.ArgumentParser(description="BEYOND-D CLI")
    sub = p.add_subparsers(required=True)

    sp = sub.add_parser("import-pdf", help="Parse PDF to adventure JSON")
    sp.add_argument("pdf")
    sp.add_argument("--id", default="adventure")
    sp.add_argument("--out", default="data/adventure.json")
    sp.set_defaults(func=cmd_import_pdf)

    sb = sub.add_parser("build-site", help="Build static site from adventure JSON")
    sb.add_argument("input")
    sb.add_argument("--out", default="dist")
    sb.set_defaults(func=cmd_build_site)

    ss = sub.add_parser("serve", help="Serve built site")
    ss.add_argument("--dir", default="dist")
    ss.add_argument("--port", type=int, default=8000)
    ss.set_defaults(func=cmd_serve)

    args = p.parse_args()
    args.func(args)


if __name__ == "__main__":
    main()

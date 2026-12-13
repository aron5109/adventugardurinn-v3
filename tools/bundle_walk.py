# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Build demo/gonguprofun.html from the park prototype for offline play."""

import argparse
import tempfile
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "prototype"


def source_text(match):
    path = SOURCE / match[1]
    tag = "style" if path.suffix == ".css" else "script"
    return f"<{tag}>\n{path.read_text(encoding='utf-8')}\n</{tag}>"


def embedded_asset(match):
    path = SOURCE / match[0]
    data = base64.b64encode(path.read_bytes()).decode("ascii")
    mime = {".png":"image/png", ".woff":"font/woff", ".webp": "image/webp", ".mp3": "audio/mpeg", ".wav": "audio/wav"}[path.suffix]
    return f"data:{mime};base64,{data}"


def build_html():
    html = (SOURCE / "gardur.html").read_text(encoding="utf-8")
    html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', source_text, html)
    html = re.sub(r'<script src="([^"]+)"></script>', source_text, html)
    html = re.sub(r"\.\./assets/[\w/-]+\.(?:png|webp|mp3|wav|woff)", embedded_asset, html)
    # Keep the licence available even when the HTML is separated from the repository.
    licence = (ROOT / "LICENSE").read_text(encoding="utf-8").strip()
    if "--" in licence:
        raise ValueError("Licence must not contain an HTML comment delimiter")
    return html.replace("<html lang=", f"<!--\n{licence}\n-->\n<html lang=", 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Check that the committed demo matches the source without writing it.")
    args = parser.parse_args()
    html = build_html()
    output = ROOT / "demo" / "gonguprofun.html"
    if args.check:
        if not output.exists() or output.read_bytes() != html.encode("utf-8"):
            parser.exit(1, "demo/gonguprofun.html is out of date. Run: python tools/bundle_walk.py\n")
        print("demo/gonguprofun.html matches the source.")
        return
    output.parent.mkdir(exist_ok=True)
    # A reader opening a build during a rebuild sees one complete version.
    with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as tmp:
        pending = Path(tmp.name)
        tmp.write(html.encode("utf-8"))
    try:
        pending.chmod(0o644)
        pending.replace(output)
    finally:
        pending.unlink(missing_ok=True)
    print("Built demo/gonguprofun.html")


if __name__ == "__main__":
    main()

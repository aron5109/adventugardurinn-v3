# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Build demo/gonguprofun.html from the park prototype for offline play."""

import argparse
import tempfile
import base64
import re
from io import BytesIO
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "prototype"


def source_text(match):
    path = SOURCE / match[1]
    tag = "style" if path.suffix == ".css" else "script"
    return f"<{tag}>\n{path.read_text(encoding='utf-8')}\n</{tag}>"


def pack_sprite(path, original):
    """Keep all four channels, including RGB under fully transparent pixels."""
    with Image.open(BytesIO(original)) as image:
        sprite = image.convert("RGBA")
    buffer = BytesIO()
    sprite.save(buffer, format="WEBP", lossless=True, method=3, exact=True)
    packed = buffer.getvalue()
    if len(packed) >= len(original):
        return original, "image/png"
    with Image.open(BytesIO(packed)) as result:
        if result.size != sprite.size or result.convert("RGBA").tobytes() != sprite.tobytes():
            raise ValueError(f"Lossless encoding changed pixels in {path}")
    return packed, "image/webp"


def embedded_asset(match):
    path = (SOURCE / match[0]).resolve()
    payload = path.read_bytes()
    mime = {".png":"image/png", ".woff":"font/woff", ".webp": "image/webp", ".mp3": "audio/mpeg", ".wav": "audio/wav"}[path.suffix]
    # The original walk atlas and its police sprite are embedded verbatim.
    park = ROOT / "assets" / "park"
    if path.suffix == ".png" and path.is_relative_to(park) and not path.is_relative_to(park / "walk"):
        payload, mime = pack_sprite(path, payload)
    data = base64.b64encode(payload).decode("ascii")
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

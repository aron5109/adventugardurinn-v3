# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Build the hotdog shop's game images from the preserved generated sources."""

import argparse
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
ART = ROOT / "assets/park/shop"


def build(name, width):
    with Image.open(ART / "source" / f"{name}.png") as source:
        height = round(source.height * width / source.width)
        # Match character reduction: retain shading, then enlarge in Canvas
        # without interpolation. Preserve the exterior's real alpha channel.
        return source.convert("RGBA").resize((width, height), Image.Resampling.LANCZOS)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    for name, width in (("exterior", 320), ("interior", 800)):
        image = build(name, width)
        target = ART / f"{name}.webp"
        if args.check:
            with Image.open(target) as saved:
                if saved.size != image.size or saved.convert("RGBA").tobytes() != image.tobytes():
                    parser.exit(1, f"Shop image {name} is out of date. Run python tools/build_shop_art.py\n")
        else:
            image.save(target, lossless=True, exact=True)
        print(f"{name}: {image.width} x {image.height}; {'verified' if args.check else 'built'}")


if __name__ == "__main__":
    main()

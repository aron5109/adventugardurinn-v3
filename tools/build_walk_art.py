# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Refresh the 40 character regions in the walking atlas, preserving its scenery."""

import argparse
import json
import re
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
IMAGE_PATH = ROOT / "assets/park/walk/sprites.webp"
MAPPING_PATH = ROOT / "prototype/park/atlas.js"
CHARACTERS = ("gully", "raven")
ANIMATIONS = ("walk_down", "walk_left", "walk_right", "walk_up", "idle")
FRAME_SIZE = (40, 60)


def visible_rgba(image):
    """Ignore RGB stored beneath zero alpha; it cannot affect the rendered sprite."""
    image = image.convert("RGBA")
    transparent = image.getchannel("A").point(lambda alpha: 255 if alpha == 0 else 0)
    image.paste((0, 0, 0, 0), mask=transparent)
    return image.tobytes()


def frames():
    source = MAPPING_PATH.read_text(encoding="utf-8")
    match = re.search(r"const SPRITES\s*=\s*(\{.*\});", source, re.DOTALL)
    if not match:
        raise ValueError("Cannot read the walking atlas coordinates.")
    mapping = json.loads(match.group(1))
    for character in CHARACTERS:
        for animation in ANIMATIONS:
            for column in range(4):
                key = f"{character}_{animation}{column}"
                x, y, width, height = mapping[key]
                if (width, height) != FRAME_SIZE:
                    raise ValueError(f"Unexpected walking frame size: {key}")
                path = ROOT / "assets/characters" / character / "frames" / animation
                path /= f"{character}_{animation}_{column + 1:02d}.png"
                with Image.open(path) as original:
                    if original.size != (256, 384):
                        raise ValueError(f"Unexpected source frame size: {path}")
                    # Average source detail during reduction; the game still enlarges
                    # these small sprites with nearest-neighbor pixel rendering.
                    frame = original.convert("RGBA").resize(FRAME_SIZE, Image.Resampling.LANCZOS)
                yield key, (x, y, x + width, y + height), frame


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    with Image.open(IMAGE_PATH) as saved:
        sheet = saved.convert("RGBA")
    for key, box, frame in frames():
        if min(box[:2]) < 0 or box[2] > sheet.width or box[3] > sheet.height:
            parser.exit(1, f"Walking frame lies outside its atlas: {key}\n")
        if args.check:
            if visible_rgba(sheet.crop(box)) != visible_rgba(frame):
                parser.exit(1, f"Walking frame {key} is out of date. Run python tools/build_walk_art.py\n")
        else:
            # Replace only this existing region. Scenery and coordinates stay intact.
            sheet.paste(frame, box[:2])
    if args.check:
        print("40 walking/idle frames match LANCZOS reductions of the original assets.")
    else:
        sheet.save(IMAGE_PATH, lossless=True, exact=True)
        print("Updated 40 walking/idle frames; scenery and atlas coordinates preserved.")


if __name__ == "__main__":
    main()

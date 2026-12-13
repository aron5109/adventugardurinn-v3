# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
"""Inventory the exact assets covered by the repository notices without re-encoding them."""
from pathlib import Path
import argparse
import hashlib

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "assets" / "MANIFEST.sha256"
HEADER = """# Aðventugarðurinn í háska
# Copyright © 2026 Aron Þór Guðmundsson. All rights reserved. See LICENSE.
# Original material only, subject to the rights of third parties.
# Run sha256sum -c assets/MANIFEST.sha256 from the repository root.
"""


def manifest():
    entries = []
    for path in sorted((ROOT / "assets").rglob("*")):
        if path.is_file() and path != OUTPUT and path.name != ".DS_Store":
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            entries.append(f"{digest}  {path.relative_to(ROOT).as_posix()}\n")
    return HEADER + "".join(entries), len(entries)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    text, count = manifest()
    if args.check:
        if not OUTPUT.is_file() or OUTPUT.read_bytes() != text.encode("utf-8"):
            parser.exit(1, "Asset checksums changed. Review the source, then regenerate the manifest.\n")
        print(f"Verified {count} assets.")
    else:
        OUTPUT.write_bytes(text.encode("utf-8"))
        print(f"Indexed {count} assets.")


if __name__ == "__main__":
    main()

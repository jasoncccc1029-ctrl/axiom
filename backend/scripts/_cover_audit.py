# -*- coding: utf-8 -*-
"""Audit Tongjie cover JPEGs: size, aspect, duplicates."""
from __future__ import annotations

import hashlib
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")


def main() -> None:
    hashes: dict[str, list[str]] = defaultdict(list)
    odd: list[str] = []
    for path in sorted(COVER.glob("*.jpg")):
        data = path.read_bytes()
        digest = hashlib.md5(data).hexdigest()[:12]
        hashes[digest].append(path.stem)
        im = Image.open(path)
        w, h = im.size
        ratio = w / h if h else 0
        if abs(ratio - 0.75) > 0.12:
            odd.append(f"{path.name}\t{w}x{h}\t{ratio:.3f}")
    print("=== non 3:4 ===")
    for line in odd:
        print(line)
    print("=== duplicate files ===")
    for digest, names in hashes.items():
        if len(names) > 1:
            print(f"{digest} x{len(names)} {', '.join(names)}")
    print(f"files={sum(len(v) for v in hashes.values())} unique={len(hashes)} odd={len(odd)}")


if __name__ == "__main__":
    main()

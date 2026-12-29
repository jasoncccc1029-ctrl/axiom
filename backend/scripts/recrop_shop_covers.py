# -*- coding: utf-8 -*-
"""Re-fetch shop posters, crop the original book face, else draw a title card."""
from __future__ import annotations

import io
import sys
import urllib.request
from pathlib import Path

from PIL import Image, ImageChops

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.community.catalog import SEED_BOOKS  # noqa: E402
from make_covers import draw_cover  # noqa: E402
from _dl_leftover_covers import IMG, KEYS, UA  # noqa: E402

COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
W, H = 600, 800

# Tighter boxes after inspecting the original shop posters.
ZHOUJI = {
    "國文": (0.19, 0.13, 0.47, 0.385),
    "英文": (0.49, 0.12, 0.77, 0.375),
    "數學A": (0.05, 0.38, 0.32, 0.655),
    "自然": (0.33, 0.40, 0.59, 0.68),
    "社會": (0.59, 0.40, 0.86, 0.68),
}
SHUABA = {
    "國文": (0.08, 0.145, 0.34, 0.42),
    "英文": (0.36, 0.145, 0.62, 0.42),
    "數學A": (0.60, 0.145, 0.86, 0.42),
    "數學B": (0.08, 0.44, 0.34, 0.72),
    "自然": (0.36, 0.44, 0.62, 0.72),
    "社會": (0.60, 0.44, 0.86, 0.72),
}
GSAT3800 = {
    "國文": (0.04, 0.40, 0.23, 0.76),
    "英文": (0.22, 0.38, 0.41, 0.75),
    "數學A": (0.40, 0.38, 0.58, 0.75),
    "自然": (0.56, 0.38, 0.75, 0.75),
    "社會": (0.74, 0.40, 0.95, 0.76),
}
YUEKAO = {
    "國文": (0.13, 0.12, 0.36, 0.40),
    "英文": (0.37, 0.10, 0.60, 0.38),
    "數學": (0.58, 0.10, 0.81, 0.38),
    "物理": (0.09, 0.40, 0.34, 0.67),
    "化學": (0.36, 0.42, 0.60, 0.69),
    "生物": (0.58, 0.40, 0.82, 0.67),
}
YOUSHI = {
    "數學": (0.00, 0.00, 0.333, 0.50),
    "物理": (0.666, 0.00, 1.00, 0.50),
    "生物": (0.00, 0.50, 0.50, 1.00),
    "地科": (0.50, 0.50, 1.00, 1.00),
    "地球": (0.50, 0.50, 1.00, 1.00),
}
LEFT_BOOK = (0.06, 0.125, 0.48, 0.66)

ALIAS_BOX = {
    "zhouji": ZHOUJI,
    "shuaba": SHUABA,
    "gsat3800": GSAT3800,
    "yuekaowang_g1": YUEKAO,
    "yuekaowang_g2": YUEKAO,
    "youshi": YOUSHI,
    "yinhang_gsat": {"*": LEFT_BOOK},
}


def save_jpeg(im: Image.Image, path: Path) -> None:
    im.convert("RGB").save(path, "JPEG", quality=90, optimize=True)


def fit_cover(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    w, h = im.size
    target = W / H
    ratio = w / max(h, 1)
    if ratio > target:
        nw = max(1, int(h * target))
        x = (w - nw) // 2
        im = im.crop((x, 0, x + nw, h))
    else:
        nh = max(1, int(w / target))
        y = max(0, (h - nh) // 2)
        im = im.crop((0, y, w, min(h, y + nh)))
    return im.resize((W, H), Image.Resampling.LANCZOS)


def crop_frac(im: Image.Image, box: tuple[float, float, float, float]) -> Image.Image:
    w, h = im.size
    l, t, r, b = box
    return im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))


def trim_borders(im: Image.Image, threshold: int = 22) -> Image.Image:
    rgb = im.convert("RGB")
    corners = [rgb.getpixel(p) for p in ((0, 0), (rgb.width - 1, 0), (0, rgb.height - 1), (rgb.width - 1, rgb.height - 1))]
    if all(c[0] < 28 and c[1] < 28 and c[2] < 28 for c in corners):
        bg = (0, 0, 0)
    elif all(c[0] > 230 and c[1] > 230 and c[2] > 230 for c in corners):
        bg = (255, 255, 255)
    else:
        return rgb
    diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, bg)).convert("L")
    mask = diff.point(lambda p: 255 if p > threshold else 0)
    bbox = mask.getbbox()
    if not bbox:
        return rgb
    l, t, r, b = bbox
    pad = 6
    return rgb.crop((max(0, l - pad), max(0, t - pad), min(rgb.width, r + pad), min(rgb.height, b + pad)))


def token_box(title: str, subject: str, table: dict) -> tuple[float, float, float, float] | None:
    if "*" in table:
        return table["*"]
    if "數學B" in title and "數學B" in table:
        return table["數學B"]
    if "數學A" in title and "數學A" in table:
        return table["數學A"]
    for token in ("國文", "英文", "數學", "物理", "化學", "生物", "地科", "地球", "自然", "社會"):
        if token in title and token in table:
            return table[token]
    return table.get(subject)


def fetch(url: str) -> Image.Image | None:
    req = urllib.request.Request(url, headers=UA)
    try:
        with urllib.request.urlopen(req, timeout=25) as resp:
            data = resp.read()
    except Exception:
        return None
    try:
        return Image.open(io.BytesIO(data)).convert("RGB")
    except Exception:
        return None


def designed(book: dict) -> Image.Image:
    return draw_cover(book).resize((W, H), Image.Resampling.LANCZOS)


def main() -> None:
    books = {str(item["seed_key"]): item for item in SEED_BOOKS}
    cache: dict[str, Image.Image] = {}
    ok = 0
    cards = 0

    # Wrong-subject originals: never keep the mismatched face.
    force_card = {"shp-906"}
    force_card.update(f"shp-{n}" for n in range(602, 609))

    for key, book in books.items():
        path = COVER / f"{key}.jpg"
        title = str(book.get("title") or "")
        subject = str(book.get("subject") or "")
        if key in force_card:
            save_jpeg(designed(book), path)
            cards += 1
            continue
        alias = KEYS.get(key)
        if not alias or alias not in ALIAS_BOX:
            continue
        table = ALIAS_BOX[alias]
        box = token_box(title, subject, table)
        if box is None:
            save_jpeg(designed(book), path)
            cards += 1
            continue
        if alias not in cache:
            poster = fetch(IMG[alias])
            if poster is None:
                save_jpeg(designed(book), path)
                cards += 1
                continue
            cache[alias] = poster
        face = trim_borders(crop_frac(cache[alias], box))
        save_jpeg(fit_cover(face), path)
        ok += 1
        print(f"crop {key} {alias} {title}")

    print(f"recropped={ok} cards={cards}")


if __name__ == "__main__":
    main()

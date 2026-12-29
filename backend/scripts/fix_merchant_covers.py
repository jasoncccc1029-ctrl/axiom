# -*- coding: utf-8 -*-
"""Replace shop collages with original book faces (cropped) or designed cards.

Does not download from shops. Works only on files already in public/covers.
"""
from __future__ import annotations

import hashlib
import sys
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageChops, ImageStat

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from app.community.catalog import SEED_BOOKS  # noqa: E402
from make_covers import draw_cover  # noqa: E402

COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
W, H = 600, 800

# fractions of width/height: left, top, right, bottom
ZHOUJI = {
    "國文": (0.16, 0.07, 0.49, 0.40),
    "英文": (0.47, 0.07, 0.80, 0.39),
    "數學A": (0.03, 0.36, 0.34, 0.68),
    "自然": (0.31, 0.38, 0.61, 0.70),
    "社會": (0.57, 0.38, 0.88, 0.70),
}
SHUABA = {
    "國文": (0.07, 0.11, 0.36, 0.43),
    "英文": (0.37, 0.11, 0.64, 0.43),
    "數學A": (0.65, 0.11, 0.93, 0.43),
    "數學B": (0.07, 0.43, 0.36, 0.74),
    "自然": (0.37, 0.43, 0.64, 0.74),
    "社會": (0.65, 0.43, 0.93, 0.74),
}
GSAT3800 = {
    "國文": (0.03, 0.38, 0.24, 0.78),
    "英文": (0.21, 0.36, 0.42, 0.76),
    "數學A": (0.39, 0.35, 0.59, 0.76),
    "自然": (0.55, 0.35, 0.76, 0.76),
    "社會": (0.72, 0.36, 0.94, 0.78),
}
YUEKAO = {
    "國文": (0.11, 0.10, 0.38, 0.42),
    "英文": (0.36, 0.08, 0.62, 0.40),
    "數學": (0.57, 0.08, 0.84, 0.41),
    "物理": (0.07, 0.38, 0.36, 0.70),
    "化學": (0.35, 0.40, 0.62, 0.72),
    "生物": (0.57, 0.38, 0.86, 0.70),
}
YOUSHI = {
    "數學1": (0.00, 0.00, 0.333, 0.50),
    "數學A": (0.00, 0.00, 0.333, 0.50),
    "物理": (0.666, 0.00, 1.00, 0.50),
    "生物": (0.00, 0.50, 0.50, 1.00),
    "地科": (0.50, 0.50, 1.00, 1.00),
    "地球": (0.50, 0.50, 1.00, 1.00),
}
# 引航-style: one original cover on the left of a shop poster
LEFT_BOOK = (0.05, 0.11, 0.50, 0.68)


def save_jpeg(im: Image.Image, path: Path) -> None:
    im.convert("RGB").save(path, "JPEG", quality=90, optimize=True)


def fit_cover(im: Image.Image) -> Image.Image:
    im = im.convert("RGB")
    w, h = im.size
    if w < 8 or h < 8:
        return im.resize((W, H), Image.Resampling.LANCZOS)
    target = W / H
    ratio = w / h
    if ratio > target + 0.01:
        nw = max(1, int(h * target))
        x = (w - nw) // 2
        im = im.crop((x, 0, x + nw, h))
    elif ratio < target - 0.01:
        nh = max(1, int(w / target))
        y = max(0, (h - nh) // 2)
        im = im.crop((0, y, w, y + nh))
    return im.resize((W, H), Image.Resampling.LANCZOS)


def crop_frac(im: Image.Image, box: tuple[float, float, float, float]) -> Image.Image:
    w, h = im.size
    l, t, r, b = box
    return im.crop((int(l * w), int(t * h), int(r * w), int(b * h)))


def trim_borders(im: Image.Image, threshold: int = 18) -> Image.Image:
    rgb = im.convert("RGB")
    bg = rgb.getpixel((0, 0))
    # If corners disagree, try black or white explicitly.
    corners = [rgb.getpixel(p) for p in ((0, 0), (rgb.width - 1, 0), (0, rgb.height - 1), (rgb.width - 1, rgb.height - 1))]
    if all(c[0] < 28 and c[1] < 28 and c[2] < 28 for c in corners):
        bg = (0, 0, 0)
    elif all(c[0] > 235 and c[1] > 235 and c[2] > 235 for c in corners):
        bg = (255, 255, 255)
    diff = ImageChops.difference(rgb, Image.new("RGB", rgb.size, bg)).convert("L")
    mask = diff.point(lambda p: 255 if p > threshold else 0)
    bbox = mask.getbbox()
    if not bbox:
        return rgb
    pad = 4
    l, t, r, b = bbox
    l = max(0, l - pad)
    t = max(0, t - pad)
    r = min(rgb.width, r + pad)
    b = min(rgb.height, b + pad)
    cropped = rgb.crop((l, t, r, b))
    if cropped.width * cropped.height < rgb.width * rgb.height * 0.35:
        return rgb
    return cropped


def yidu_poster(im: Image.Image) -> bool:
    w, h = im.size
    if w < 400 or h < 400:
        return False
    samples = [
        im.getpixel((min(w - 6, int(w * 0.96)), 8)),
        im.getpixel((min(w - 6, int(w * 0.93)), int(h * 0.05))),
    ]
    brown = 0
    for px in samples:
        r, g, b = px[:3]
        if r > 70 and g < 110 and b < 90 and r > g + 8:
            brown += 1
    square = abs(w / h - 1) < 0.12
    return brown >= 1 and square


def pick_spread_side(title: str) -> str:
    if any(token in title for token in ("數學B", "數B", "B本", "（下）", "(下)", "下冊")):
        return "right"
    return "left"


def split_spread(im: Image.Image, side: str) -> Image.Image:
    w, h = im.size
    mid = w // 2
    box = (mid, 0, w, h) if side == "right" else (0, 0, mid, h)
    return im.crop(box)


def box_for(title: str, subject: str) -> tuple[float, float, float, float] | None:
    if "複習週記" in title:
        if "數學B" in title:
            return None
        return ZHOUJI.get("數學A" if "數學" in title else subject)
    if "刷霸" in title:
        if "數學A" in title:
            return SHUABA["數學A"]
        if "數學B" in title:
            return SHUABA["數學B"]
        return SHUABA.get(subject)
    if "3800" in title:
        return GSAT3800.get(subject)
    if "月考王" in title:
        if "國文" in title:
            return YUEKAO["國文"]
        if "英文" in title:
            return YUEKAO["英文"]
        if "數學" in title:
            return YUEKAO["數學"]
        if "物理" in title:
            return YUEKAO["物理"]
        if "化學" in title:
            return YUEKAO["化學"]
        if "生物" in title:
            return YUEKAO["生物"]
        return None
    if "優勢" in title:
        if "數學" in title:
            return YOUSHI["數學A"]
        if "物理" in title:
            return YOUSHI["物理"]
        if "生物" in title:
            return YOUSHI["生物"]
        if "地科" in title or "地球" in title:
            return YOUSHI["地球"]
        return None
    if "引航" in title:
        return LEFT_BOOK
    return None


def looks_like_spread(im: Image.Image) -> bool:
    w, h = im.size
    return w / h >= 1.28


def designed(book: dict) -> Image.Image:
    return draw_cover(book).resize((W, H), Image.Resampling.LANCZOS)


def file_md5(path: Path) -> str:
    return hashlib.md5(path.read_bytes()).hexdigest()


def main() -> None:
    books = {str(item["seed_key"]): item for item in SEED_BOOKS}
    hashes: dict[str, list[str]] = defaultdict(list)
    for path in COVER.glob("shp-*.jpg"):
        hashes[file_md5(path)].append(path.stem)

    cropped = 0
    generated = 0
    trimmed = 0
    skipped = 0

    for key, book in books.items():
        path = COVER / f"{key}.jpg"
        if not path.exists() or path.stat().st_size < 2000:
            save_jpeg(designed(book), path)
            generated += 1
            continue
        title = str(book.get("title") or "")
        subject = str(book.get("subject") or "")
        im = Image.open(path).convert("RGB")
        digest = file_md5(path)
        shared = hashes.get(digest, [key])
        shop = yidu_poster(im)

        # Shared original used on the wrong subjects (e.g. 三民國文 on 數學)
        if len(shared) > 1 and not shop:
            # Keep cropped original only for the first key whose title's distinctive token matches.
            distinctive = None
            for token in ("國文", "英文", "數學A", "數學B", "數學", "物理", "化學", "生物", "地球", "地科", "歷史", "地理", "公民", "社會", "自然"):
                if token in title:
                    distinctive = token
                    break
            keepers = [k for k in shared if distinctive and distinctive in str(books.get(k, {}).get("title") or "")]
            if keepers and key != sorted(keepers)[0]:
                save_jpeg(designed(book), path)
                generated += 1
                continue
            if keepers and key == sorted(keepers)[0]:
                save_jpeg(fit_cover(trim_borders(im)), path)
                trimmed += 1
                continue
            if not keepers:
                save_jpeg(designed(book), path)
                generated += 1
                continue

        if shop:
            box = box_for(title, subject)
            if box:
                face = crop_frac(im, box)
                save_jpeg(fit_cover(trim_borders(face)), path)
                cropped += 1
                continue
            save_jpeg(designed(book), path)
            generated += 1
            continue

        if looks_like_spread(im):
            face = split_spread(im, pick_spread_side(title))
            save_jpeg(fit_cover(trim_borders(face)), path)
            cropped += 1
            continue

        before = im.size
        out = fit_cover(trim_borders(im))
        if out.size != (W, H) or ImageStat.Stat(ImageChops.difference(im.resize((W, H)), out)).sum[0] > 0:
            save_jpeg(out, path)
            trimmed += 1
        else:
            skipped += 1

    print(f"cropped={cropped} generated={generated} trimmed={trimmed} skipped={skipped}")


if __name__ == "__main__":
    main()

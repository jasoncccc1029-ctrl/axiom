# -*- coding: utf-8 -*-
"""Merge listing-page photos into the giantbooks cache and re-apply matches."""
from __future__ import annotations

import importlib.util
import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "backend"))

spec = importlib.util.spec_from_file_location("fgc", HERE / "fetch_giantbooks_covers.py")
fgc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fgc)

from app.community.catalog import SEED_BOOKS  # noqa: E402
from PIL import Image  # noqa: E402

LISTING_RE = re.compile(
    r'<a[^>]+title="([^"]+)"[^>]+href="(product-detail-\d+\.html)"[^>]*>'
    r'.*?<img[^>]+src="(https://static\.iyp\.tw/[^"]+)"',
    re.I | re.S,
)


def as_jpeg(data: bytes) -> bytes | None:
    if data[:2] == b"\xff\xd8":
        return data
    try:
        im = Image.open(io.BytesIO(data)).convert("RGB")
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=88)
        return buf.getvalue()
    except Exception:
        return None


def listing_products() -> list[dict]:
    out: dict[str, dict] = {}
    pages = list(fgc.CATEGORY_PAGES)
    for page in pages:
        try:
            html = fgc.fetch(page)
        except Exception as e:
            print("skip", page, e)
            continue
        n = 0
        for m in LISTING_RE.finditer(html):
            title = m.group(1).replace("\xa0", " ").strip()
            href = m.group(2)
            img = m.group(3).split("?")[0]
            out[title] = {
                "title": title,
                "img": img,
                "url": "https://www.giantbooks.com.tw/" + href,
            }
            n += 1
        print("listed", page.rsplit("/", 1)[-1], n, "running", len(out))
        time.sleep(0.08)
    return list(out.values())


def yidu_images() -> list[dict]:
    items = [
        ("晟景高中 淬鍊123學測複習講義", "https://www.yidubooks.com.tw/products/9109391681"),
        ("翰林高中 新大滿貫學測複習講義", "https://www.yidubooks.com.tw/products/3632977125"),
    ]
    img_re = re.compile(r"https://img\.shoplineapp\.com/media/image_clips/[^\"']+")
    found = []
    for title, url in items:
        try:
            req = urllib.request.Request(url, headers=fgc.UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                html = r.read().decode("utf-8", "ignore")
            imgs = [u.split("?")[0] for u in img_re.findall(html)]
            orig = [u for u in imgs if "original" in u]
            img = orig[0] if orig else (imgs[0] if imgs else None)
            if img:
                found.append({"title": title, "img": img, "url": url})
                print("yidu", title)
        except Exception as e:
            print("yidu fail", title, e)
        time.sleep(0.15)
    return found


def main() -> None:
    listed = listing_products() + yidu_images()
    cached = []
    if fgc.CACHE.exists():
        cached = json.loads(fgc.CACHE.read_text(encoding="utf-8"))
    have = {p["title"] for p in cached}
    added = 0
    for p in listed:
        if p["title"] not in have:
            cached.append(p)
            have.add(p["title"])
            added += 1
    fgc.CACHE.write_text(json.dumps(cached, ensure_ascii=False, indent=2), encoding="utf-8")
    print("added", added, "cache", len(cached))

    books = [b for b in SEED_BOOKS if str(b.get("seed_key", "")).startswith("shp-")]
    assigned: dict[str, tuple[str, str, int]] = {}
    for book in books:
        best = None
        for p in cached:
            sc = fgc.score_match(book, p["title"])
            if sc < 20:
                continue
            if best is None or sc > best[0]:
                best = (sc, p["img"], p["title"])
        # series stack photo for 淬鍊 if no per-subject hit
        if best is None and "淬鍊" in book["title"]:
            for p in cached:
                if "淬鍊" in p["title"] or "123日的淬鍊" in p["title"]:
                    best = (24, p["img"], p["title"])
                    break
        if best:
            assigned[book["seed_key"]] = best

    print("matched", len(assigned), "/", len(books))
    ok = 0
    for key, (sc, img, title) in sorted(assigned.items()):
        dest = fgc.COVER_DIR / f"{key}.jpg"
        try:
            data = as_jpeg(fgc.fetch_bytes(img))
            if not data or len(data) < 8000:
                print("skip", key, title)
                continue
            dest.write_bytes(data)
            ok += 1
            print(f"SAVE {key} score={sc} {len(data)} {title[:42]}")
        except Exception as e:
            print("FAIL", key, e)
        time.sleep(0.04)

    leftover = [b for b in books if b["seed_key"] not in assigned]
    print("saved", ok, "unmatched", len(leftover))
    (HERE / "_unmatched_covers.json").write_text(
        json.dumps(
            [{"seed_key": b["seed_key"], "title": b["title"], "publisher": b["publisher"]} for b in leftover],
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    sys.path.insert(0, str(HERE))
    import make_covers as mc  # noqa: E402

    restored = 0
    for b in leftover:
        path = fgc.COVER_DIR / f"{b['seed_key']}.jpg"
        img = mc.draw_cover(b)
        img.save(path, "JPEG", quality=90, optimize=True)
        restored += 1
    print("restored designed", restored)


if __name__ == "__main__":
    main()

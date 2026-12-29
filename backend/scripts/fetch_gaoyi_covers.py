# -*- coding: utf-8 -*-
"""Download bookstore covers for 高義大叔 list books (giantbooks / yidubooks only)."""
from __future__ import annotations

import io
import re
import sys
import time
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.community.catalog_gaoyi import GAOYI_BOOKS  # noqa: E402

import importlib.util

spec = importlib.util.spec_from_file_location("fgc", HERE / "fetch_giantbooks_covers.py")
fgc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(fgc)

from PIL import Image  # noqa: E402

YIDU_IMG = re.compile(r"https://img\.shoplineapp\.com/media/image_clips/[^\"']+")
LISTING_RE = re.compile(
    r'<a[^>]+title="([^"]+)"[^>]+href="(product-detail-\d+\.html)"[^>]*>'
    r'.*?<img[^>]+src="(https://static\.iyp\.tw/[^"]+)"',
    re.I | re.S,
)

DIRECT = {
    "shp-901": "https://www.giantbooks.com.tw/product-detail-4041735.html",
    "shp-911": "https://www.giantbooks.com.tw/product-detail-4036400.html",
    "shp-919": "https://www.giantbooks.com.tw/product-detail-4049076.html",
}

YIDU = {
    "shp-902": "https://www.yidubooks.com.tw/products/6152954063",
    "shp-903": "https://www.yidubooks.com.tw/products/ba-1201110-01",
    "shp-904": "https://www.yidubooks.com.tw/products/25026759257",
    "shp-908": "https://www.yidubooks.com.tw/products/25721708871",
    "shp-918": "https://www.yidubooks.com.tw/products/2110754827",
    "shp-922": "https://www.yidubooks.com.tw/products/25293237073",
    "shp-906": "https://www.yidubooks.com.tw/products/10319511247",
    "shp-907": "https://www.yidubooks.com.tw/products/ac-130100",
    "shp-909": "https://www.yidubooks.com.tw/products/29431180717",
    "shp-910": "https://www.yidubooks.com.tw/products/29431180717",
    "shp-912": "https://www.yidubooks.com.tw/products/29431180717",
    "shp-914": "https://www.yidubooks.com.tw/products/ac-130100",
    "shp-913": "https://www.yidubooks.com.tw/products/ac-130100",
    "shp-915": "https://www.yidubooks.com.tw/products/29431180717",
    "shp-916": "https://www.yidubooks.com.tw/products/9730062038",
    "shp-917": "https://www.yidubooks.com.tw/products/9730062038",
    "shp-924": "https://www.yidubooks.com.tw/products/29431180717",
}

PAGES = [
    "https://www.giantbooks.com.tw/sxdf.html",
    "https://www.giantbooks.com.tw/scfg.html",
    "https://www.giantbooks.com.tw/hdcx.html",
    "https://www.giantbooks.com.tw/gvcx.html",
    "https://www.giantbooks.com.tw/gsx.html",
    "https://www.giantbooks.com.tw/dcsa.html",
    "https://www.giantbooks.com.tw/high-school.html",
]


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


def yidu_img(url: str) -> str | None:
    req = urllib.request.Request(url, headers=fgc.UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        html = r.read().decode("utf-8", "ignore")
    imgs = [u.split("?")[0] for u in YIDU_IMG.findall(html)]
    orig = [u for u in imgs if "original" in u]
    return orig[0] if orig else (imgs[0] if imgs else None)


def save(key: str, img: str, note: str) -> bool:
    dest = fgc.COVER_DIR / f"{key}.jpg"
    data = as_jpeg(fgc.fetch_bytes(img))
    if not data or len(data) < 8000:
        print("skip small", key, note)
        return False
    dest.write_bytes(data)
    print(f"SAVE {key} {len(data)} {note[:50]}")
    return True


def main() -> None:
    fgc.COVER_DIR.mkdir(parents=True, exist_ok=True)
    books = {str(b["seed_key"]): b for b in GAOYI_BOOKS}
    got: set[str] = set()

    for key, url in DIRECT.items():
        try:
            title, img = fgc.product_info(url)
            if img:
                if save(key, img, title):
                    got.add(key)
        except Exception as e:
            print("direct fail", key, e)
        time.sleep(0.12)

    products: list[tuple[str, str]] = []
    for page in PAGES:
        try:
            html = fgc.fetch(page)
        except Exception as e:
            print("skip page", page, e)
            continue
        n = 0
        for m in LISTING_RE.finditer(html):
            title = m.group(1).replace("\xa0", " ").strip()
            img = m.group(3).split("?")[0]
            products.append((title, img))
            n += 1
        print("page", page.rsplit("/", 1)[-1], n)
        time.sleep(0.1)

    for key, book in books.items():
        if key in got:
            continue
        best = None
        for title, img in products:
            sc = fgc.score_match(book, title)
            if sc < 18:
                continue
            if best is None or sc > best[0]:
                best = (sc, img, title)
        if best:
            try:
                if save(key, best[1], f"{best[0]} {best[2]}"):
                    got.add(key)
            except Exception as e:
                print("list fail", key, e)
            time.sleep(0.08)

    for key, url in YIDU.items():
        if key in got:
            continue
        try:
            img = yidu_img(url)
            if img and save(key, img, url):
                got.add(key)
        except Exception as e:
            print("yidu fail", key, e)
        time.sleep(0.15)

    leftover = [k for k in books if k not in got]
    print("saved", len(got), "leftover", leftover)
    for k in leftover:
        print("  leftover", k, books[k]["publisher"], books[k]["title"])


if __name__ == "__main__":
    main()

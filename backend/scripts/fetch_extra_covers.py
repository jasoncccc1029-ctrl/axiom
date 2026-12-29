# -*- coding: utf-8 -*-
"""Fill remaining unmatched books from extra giantbooks shelves + yidubooks photos."""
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

UNMATCHED_PATH = HERE / "_unmatched_covers.json"

EXTRA_PAGES = [
    "https://www.giantbooks.com.tw/sfe.html",
    "https://www.giantbooks.com.tw/asqz.html",
    "https://www.giantbooks.com.tw/nn.html",
    "https://www.giantbooks.com.tw/hdcx.html",
    "https://www.giantbooks.com.tw/scfg.html",
    "https://www.giantbooks.com.tw/gvcx.html",
]

EXTRA_PRODUCTS = [
    "https://www.giantbooks.com.tw/product-detail-4047529.html",  # 刷霸數學A
    "https://www.giantbooks.com.tw/product-detail-4081331.html",  # 領航國文(1)
    "https://www.giantbooks.com.tw/product-detail-3962240.html",  # 對話式選修數甲
]

YIDU = [
    ("晟景高中 對話式學測複習講義數學", "https://www.yidubooks.com.tw/products/39396242"),
    ("三民高中 歷屆學測試題分類解密", "https://www.yidubooks.com.tw/products/16436395876"),
    ("常春藤 英文字彙王基礎核心進階", "https://www.yidubooks.com.tw/products/7320266806"),
    ("常春藤 基礎字彙核心字彙進階字彙", "https://www.yidubooks.com.tw/products/5620268582"),
    ("華逵高中 近十年學科能力試題解析", "https://www.yidubooks.com.tw/products/10119782152"),
]

LISTING_RE = re.compile(
    r'<a[^>]+title="([^"]+)"[^>]+href="(product-detail-\d+\.html)"[^>]*>'
    r'.*?<img[^>]+src="(https://static\.iyp\.tw/[^"]+)"',
    re.I | re.S,
)
IMG_RE = re.compile(r'https://static\.iyp\.tw/[^"\'>\s]+photooriginal[^"\'>\s]+', re.I)
H1_RE = re.compile(r"<h1[^>]*>([^<]+)</h1>", re.I)
TITLE_RE = re.compile(r"<title>([^<]+)</title>", re.I)
YIDU_IMG = re.compile(r"https://img\.shoplineapp\.com/media/image_clips/[^\"']+")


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


def product_row(url: str) -> dict | None:
    html = fgc.fetch(url)
    title = ""
    m = H1_RE.search(html) or TITLE_RE.search(html)
    if m:
        title = re.sub(r"\s*NT\$.*$", "", m.group(1)).replace(" - 大山書局", "").strip()
    imgs = IMG_RE.findall(html)
    img = imgs[0] if imgs else None
    if title and img:
        return {"title": title, "img": img.split("?")[0], "url": url}
    return None


def main() -> None:
    unmatched = {row["seed_key"] for row in json.loads(UNMATCHED_PATH.read_text(encoding="utf-8"))}
    books = [b for b in SEED_BOOKS if b["seed_key"] in unmatched]
    print("unmatched books", len(books))

    products: dict[str, dict] = {}
    if fgc.CACHE.exists():
        for p in json.loads(fgc.CACHE.read_text(encoding="utf-8")):
            products[p["title"]] = p

    for page in EXTRA_PAGES:
        try:
            html = fgc.fetch(page)
        except Exception as e:
            print("skip page", page, e)
            continue
        n = 0
        for m in LISTING_RE.finditer(html):
            title = m.group(1).replace("\xa0", " ").strip()
            img = m.group(3).split("?")[0]
            url = "https://www.giantbooks.com.tw/" + m.group(2)
            products[title] = {"title": title, "img": img, "url": url}
            n += 1
        print("page", page.rsplit("/", 1)[-1], n, "total", len(products))
        time.sleep(0.08)

    for url in EXTRA_PRODUCTS:
        try:
            row = product_row(url)
            if row:
                products[row["title"]] = row
                print("product", row["title"][:40])
        except Exception as e:
            print("product fail", url, e)
        time.sleep(0.1)

    for title, url in YIDU:
        try:
            req = urllib.request.Request(url, headers=fgc.UA)
            with urllib.request.urlopen(req, timeout=20) as r:
                html = r.read().decode("utf-8", "ignore")
            imgs = [u.split("?")[0] for u in YIDU_IMG.findall(html)]
            orig = [u for u in imgs if "original" in u]
            img = orig[0] if orig else (imgs[0] if imgs else None)
            if img:
                products[title] = {"title": title, "img": img, "url": url}
                print("yidu", title)
        except Exception as e:
            print("yidu fail", title, e)
        time.sleep(0.15)

    rows = list(products.values())
    fgc.CACHE.write_text(json.dumps(rows, ensure_ascii=False, indent=2), encoding="utf-8")
    print("catalog", len(rows))

    assigned: dict[str, tuple[int, str, str]] = {}
    for book in books:
        best = None
        for p in rows:
            sc = fgc.score_match(book, p["title"])
            # series stack photos for remaining unmatched series
            if sc < 20:
                continue
            if best is None or sc > best[0]:
                best = (sc, p["img"], p["title"])
        if best is None:
            for token, needle in (
                ("對話式", "對話式"),
                ("決戰學測", "分類解密"),
                ("近十年", "近十年"),
                ("字彙王", "字彙王"),
                ("基礎字彙", "基礎字彙"),
                ("核心字彙", "核心字彙"),
            ):
                if token not in book["title"] and token not in (book.get("publisher") or ""):
                    if token == "基礎字彙" and "Level 1" not in book["title"]:
                        continue
                if token in book["title"] or (
                    token == "決戰學測" and "分類解密" in book["title"]
                ) or (
                    token == "近十年" and "近十年" in book["title"]
                ) or (
                    token == "字彙王" and "字彙王" in book["title"]
                ) or (
                    token == "基礎字彙" and "Level 1" in book["title"]
                ) or (
                    token == "核心字彙" and "核心字彙" in book["title"]
                ):
                    for p in rows:
                        if needle in p["title"]:
                            best = (20, p["img"], p["title"])
                            break
                if best:
                    break
        if best:
            assigned[book["seed_key"]] = best

    print("matched extra", len(assigned), "/", len(books))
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
    print("saved", ok, "still unmatched", len(leftover))
    UNMATCHED_PATH.write_text(
        json.dumps(
            [{"seed_key": b["seed_key"], "title": b["title"], "publisher": b["publisher"]} for b in leftover],
            ensure_ascii=False,
            indent=2,
        ),
        encoding="utf-8",
    )
    for b in leftover:
        print("  leftover", b["seed_key"], b["publisher"], b["title"])


if __name__ == "__main__":
    main()

# -*- coding: utf-8 -*-
"""Download real bookstore cover photos from giantbooks.com.tw (大山書局)."""
from __future__ import annotations

import html as htmlmod
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[2]
COVER_DIR = ROOT / "frontend" / "public" / "covers"
CACHE = ROOT / "backend" / "scripts" / "_giantbooks_products.json"
sys.path.insert(0, str(ROOT / "backend"))

from app.community.catalog import SEED_BOOKS  # noqa: E402

UA = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
}

BASE = "https://www.giantbooks.com.tw"
# GSAT-ish subject shelves only (avoid 國小/國中 dumps).
CATEGORY_PAGES = [
    f"{BASE}/gsx.html",
    f"{BASE}/hdcx.html",
    f"{BASE}/gvcx.html",
    f"{BASE}/sxdf.html",
    f"{BASE}/high-school.html",
    # extra math / mixed high-school shelves seen in earlier crawl
    f"{BASE}/aa2.html",
    f"{BASE}/wefd.html",
    f"{BASE}/qasx.html",
    f"{BASE}/sdcxa.html",
    f"{BASE}/aqss.html",
    f"{BASE}/khb.html",
    f"{BASE}/nn.html",  # 高中單冊：月考王 / 挖挖哇 / 領航 / 自修
    f"{BASE}/scfg.html",  # 數學
    f"{BASE}/dcsa.html",  # 學測綜合
]

KNOWN_PRODUCTS = [
    f"{BASE}/product-detail-4036391.html",
    f"{BASE}/product-detail-4036389.html",
    f"{BASE}/product-detail-4036395.html",
    f"{BASE}/product-detail-4036388.html",
    f"{BASE}/product-detail-4036390.html",
    f"{BASE}/product-detail-4037662.html",
    f"{BASE}/product-detail-4040900.html",  # 週計畫數學A
    f"{BASE}/product-detail-4040891.html",  # 108-115 數學
    f"{BASE}/product-detail-4036384.html",
    f"{BASE}/product-detail-4036385.html",
    f"{BASE}/product-detail-4081329.html",  # 月考王數學(1)
    f"{BASE}/product-detail-4095147.html",  # 月考王國文(1)
    f"{BASE}/product-detail-4095138.html",  # 月考王化學(全)
    f"{BASE}/product-detail-4065326.html",  # 模模考數學A
    f"{BASE}/product-detail-4047530.html",
    f"{BASE}/product-detail-4047533.html",
    f"{BASE}/product-detail-4040888.html",  # 108-115 社會
]


def fetch(url: str, timeout: int = 20) -> str:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "ignore")


def fetch_bytes(url: str, timeout: int = 25) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read()


SUBJECT_ALIASES = {
    "數學A": ["數學A", "數學(A)", "數學Ａ", "數A", "數學A科", "數學A1", "數學科"],
    "數學B": ["數學B", "數學(B)", "數學Ｂ", "數B", "數學B科"],
    "數學": ["數學"],
    "國文": ["國文"],
    "英文": ["英文"],
    "物理": ["物理"],
    "化學": ["化學"],
    "生物": ["生物"],
    "地科": ["地科", "地球科學"],
    "歷史": ["歷史"],
    "地理": ["地理"],
    "公民": ["公民與社會", "公民"],
    "自然": ["自然科", "自然考科", "自然"],
    "社會": ["社會科", "社會考科", "社會"],
}

PUB_ALIASES = {
    "翰林": ["翰林"],
    "龍騰": ["龍騰"],
    "南一": ["南一"],
    "三民": ["三民"],
    "晟景": ["晟景"],
    "康軒": ["康軒"],
    "全華": ["全華"],
    "華逵": ["華逵"],
    "鶴立": ["鶴立"],
    "千華": ["千華"],
    "康寧泰順": ["康寧"],
}

SERIES_KEYS = [
    "新大滿貫",
    "超好學",
    "好好學",
    "週攻略",
    "週計畫",
    "滿級分",
    "新關鍵",
    "大模神",
    "模模考",
    "超模",
    "試試come",
    "刷霸666",
    "刷霸",
    "完勝",
    "開箱3.0",
    "開箱",
    "智慧型",
    "全方位",
    "好考點",
    "獵魔騎士",
    "獵模騎士",
    "獵魔",
    "獵模",
    "3800",
    "108-115",
    "字彙王",
    "ACE Reading",
    "學Ber",
    "淬鍊123",
    "淬鍊",
    "對話式",
    "逆轉勝",
    "月考王",
    "引航",
    "贏戰",
    "235模考",
    "學測週記",
    "複習週記",
    "主題百匯",
    "字彙王",
    "ACE Reading",
    "引導式閱讀",
    "開麥拉",
    "寫作力",
    "試題挖挖哇",
    "領航自修",
    "無敵自修",
    "月考好試多",
    "超群PLUS",
    "優勢自修",
    "互動式教學講義",
    "領航",
    "Read It Up",
    "Read It up",
    "大考必勝",
    "引導式閱讀理解",
    "分類解密",
    "決戰學測",
    "近十年",
    "超越顛峯",
    "新全勝",
    "超素養",
    "複習週記",
]


def detect_subject(text: str) -> str | None:
    for subj, aliases in SUBJECT_ALIASES.items():
        for a in aliases:
            if a in text:
                return subj
    return None


def detect_pub(text: str) -> str | None:
    for pub, aliases in PUB_ALIASES.items():
        for a in aliases:
            if a in text:
                return pub
    return None


def detect_series(text: str) -> str | None:
    hits = [s for s in SERIES_KEYS if s.lower() in text.lower()]
    if not hits:
        return None
    return max(hits, key=len)


def series_compatible(a: str | None, b: str | None) -> bool:
    if a and b:
        return a == b or a in b or b in a
    # A known series on only one side is a different product.
    if a or b:
        return False
    return True


def is_highschool_gsat(title: str) -> bool:
    if not title:
        return False
    if any(x in title for x in ("國小", "國中", "升私中", "會考", "先修")):
        return False
    return "高中" in title or "學測" in title


def collect_product_urls() -> dict[str, str]:
    found: dict[str, str] = {u: "" for u in KNOWN_PRODUCTS}
    href_re = re.compile(
        r'href=["\'](?:https?://www\.giantbooks\.com\.tw/)?(product-detail-\d+\.html)["\'][^>]*>(.*?)</a>',
        re.I | re.S,
    )
    href_re3 = re.compile(r'product-detail-(\d+)\.html')
    for page in CATEGORY_PAGES:
        try:
            html = fetch(page)
        except Exception as e:
            print("skip page", page, e)
            continue
        for m in href_re.finditer(html):
            url = f"{BASE}/{m.group(1)}"
            title = re.sub(r"<[^>]+>", "", m.group(2)).strip()
            title = htmlmod.unescape(re.sub(r"\s+", " ", title))
            found[url] = title or found.get(url, "")
        for m in href_re3.finditer(html):
            url = f"{BASE}/product-detail-{m.group(1)}.html"
            found.setdefault(url, "")
        print("page", page, "running total", len(found))
        time.sleep(0.12)
    return found


IMG_RE = re.compile(r'https://static\.iyp\.tw/[^"\'>\s]+photooriginal[^"\'>\s]+', re.I)
TITLE_RE = re.compile(r"<title>([^<]+)</title>", re.I)
H1_RE = re.compile(r"<h1[^>]*>([^<]+)</h1>", re.I)


def product_info(url: str) -> tuple[str, str | None]:
    html = fetch(url)
    title = ""
    m = H1_RE.search(html) or TITLE_RE.search(html)
    if m:
        title = htmlmod.unescape(m.group(1))
        title = re.sub(r"\s*NT\$.*$", "", title)
        title = title.replace(" - 大山書局", "").strip()
    imgs = IMG_RE.findall(html)
    img = imgs[0] if imgs else None
    if not img:
        alts = re.findall(r'https://static\.iyp\.tw/[^"\'>\s]+\.(?:jpg|jpeg|png)', html, re.I)
        img = alts[0] if alts else None
    return title, img


def subjects_compatible(a: str | None, b: str | None) -> bool:
    if not a or not b:
        return True
    if a == b:
        return True
    math = {"數學", "數學A", "數學B"}
    if a in math and b in math:
        # generic 數學 can match A or B; A vs B cannot
        return a == "數學" or b == "數學"
    return False


def score_match(book: dict, shop_title: str) -> int:
    bt = book["title"]
    bp = book.get("publisher") or ""
    st = shop_title
    score = 0
    pub = detect_pub(st)
    same_series_3800 = "3800" in bt and "3800" in st
    if pub and pub in bp:
        score += 8
    elif pub and pub not in bp and not same_series_3800:
        score -= 4
    ss = detect_subject(st)
    book_subj = detect_subject(bt) or detect_subject(str(book.get("subject") or ""))
    if ss and book_subj and not subjects_compatible(ss, book_subj):
        return -1
    if ss and book_subj and subjects_compatible(ss, book_subj):
        score += 8
    ser = detect_series(st)
    bser = detect_series(bt)
    if not series_compatible(ser, bser):
        return -1
    if ser and bser:
        score += 12
    core = re.sub(r"[\s()（）\-]", "", bt)
    shop_core = re.sub(r"[\s()（）\-]", "", st)
    if core and core in shop_core:
        score += 14
    # distinctive leftover overlap
    for word in ("週計畫", "週攻略", "超好學", "好好學", "新大滿貫", "新關鍵",
                 "模模考", "超模", "大模神", "試試come", "完勝", "開箱",
                 "智慧型", "淬鍊", "對話式", "逆轉勝", "滿級分", "3800",
                 "108-115", "月考王", "刷霸", "挖挖哇", "領航", "無敵自修",
                 "月考好試多", "超群", "優勢自修", "字彙王", "ACE Reading",
                 "引導式", "大考必勝", "Read It"):
        if word in bt and word in st:
            score += 4
    # Grade / volume: 高一≈(1), 高二≈(3), 高三≈(5)
    grade_pairs = [
        ("高一", ("(1)", "（1）", "(全)", "（全）")),
        ("高二", ("(3)", "（3）", "(2)", "（2）")),
        ("高三", ("(5)", "（5）", "(4)", "（4）", "選修")),
    ]
    for grade, vols in grade_pairs:
        if grade in bt:
            if any(v in st for v in vols):
                score += 5
            elif any(x in st for x in ("(1)", "(3)", "(5)", "（1）", "（3）", "（5）")):
                score -= 3
    return score


def main() -> None:
    COVER_DIR.mkdir(parents=True, exist_ok=True)
    books = [b for b in SEED_BOOKS if str(b.get("seed_key", "")).startswith("shp-")]
    print("shp books", len(books))

    products: list[tuple[str, str, str]]
    if CACHE.exists():
        cached = json.loads(CACHE.read_text(encoding="utf-8"))
        products = [(p["title"], p["img"], p["url"]) for p in cached]
        print("loaded cache", len(products))
    else:
        urls = collect_product_urls()
        print("product urls", len(urls))
        products = []
        for i, (url, listing_title) in enumerate(urls.items(), 1):
            try:
                title, img = product_info(url)
                title = title or listing_title
                if not is_highschool_gsat(title):
                    continue
                if title and img:
                    products.append((title, img, url))
                    print(f"[{i}/{len(urls)}] {title[:42]} -> {img.split('/')[-1][:36]}")
            except Exception as e:
                print(f"[{i}/{len(urls)}] ERR {url} {e}")
            time.sleep(0.08)
        CACHE.write_text(
            json.dumps(
                [{"title": t, "img": i, "url": u} for t, i, u in products],
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        print("cached", len(products))

    assigned: dict[str, tuple[str, str, int]] = {}
    for book in books:
        best: tuple[int, str, str] | None = None
        for title, img, url in products:
            sc = score_match(book, title)
            if sc < 20:
                continue
            if best is None or sc > best[0]:
                best = (sc, img, title)
        if best:
            assigned[book["seed_key"]] = (best[1], best[2], best[0])

    print("matched", len(assigned), "/", len(books))

    ok = 0
    fail = 0
    for key, (img, title, sc) in sorted(assigned.items()):
        dest = COVER_DIR / f"{key}.jpg"
        try:
            data = fetch_bytes(img)
            if data[:2] != b"\xff\xd8" and data[:8] != b"\x89PNG\r\n\x1a\n":
                print("skip not image", key, data[:8])
                fail += 1
                continue
            if len(data) < 8000:
                print("skip small", key, len(data), title)
                fail += 1
                continue
            dest.write_bytes(data)
            ok += 1
            print(f"SAVE {key} score={sc} {len(data)} {title[:40]}")
        except Exception as e:
            fail += 1
            print("FAIL", key, e)
        time.sleep(0.06)

    leftover = [f"{b['seed_key']} {b['publisher']} {b['title']}" for b in books if b["seed_key"] not in assigned]
    print("DONE saved", ok, "fail", fail, "unmatched", len(leftover))
    for line in leftover:
        print("  unmatched", line)


if __name__ == "__main__":
    main()

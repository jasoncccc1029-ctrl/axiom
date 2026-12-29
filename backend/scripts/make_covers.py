# -*- coding: utf-8 -*-
"""Fetch real Google Books covers when possible; otherwise draw textbook-style JPGs."""
from __future__ import annotations

import hashlib
import io
import json
import os
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from PIL import Image, ImageDraw, ImageFilter, ImageFont  # noqa: E402

from app.community.catalog import COVERS, SEED_BOOKS  # noqa: E402

OUT = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
MAP_PATH = Path(r"C:\Users\Jason\studyos\backend\app\community\catalog_covers_gen.py")
W, H = 600, 800
UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"

PUB_COLORS = {
    "翰林": ((11, 110, 79), (232, 197, 92), (244, 250, 247)),
    "龍騰": ((20, 68, 128), (232, 176, 72), (241, 247, 255)),
    "南一": ((180, 52, 28), (244, 214, 140), (255, 247, 241)),
    "晟景": ((84, 38, 128), (232, 196, 92), (248, 243, 255)),
    "三民": ((122, 28, 52), (232, 196, 120), (255, 246, 248)),
    "全華": ((14, 64, 132), (120, 184, 232), (242, 248, 255)),
    "千華": ((24, 88, 72), (196, 220, 168), (242, 250, 246)),
    "康寧泰順": ((96, 52, 36), (220, 184, 132), (252, 246, 238)),
    "華逵": ((56, 84, 52), (196, 212, 148), (244, 250, 240)),
    "薪橋": ((40, 56, 76), (168, 188, 212), (240, 245, 250)),
    "常春藤": ((36, 100, 52), (196, 220, 140), (242, 250, 242)),
    "遠流": ((120, 64, 28), (232, 196, 132), (252, 246, 236)),
    "遠見天下文化": ((68, 48, 36), (212, 180, 132), (250, 246, 240)),
    "國際學村": ((24, 48, 84), (140, 180, 220), (240, 246, 252)),
    "希伯崙": ((176, 64, 20), (244, 196, 120), (255, 248, 240)),
    "大碩": ((112, 40, 20), (232, 176, 96), (252, 244, 236)),
    "白象": ((88, 48, 28), (220, 176, 112), (250, 244, 232)),
}
SUBJ_ACCENT = {
    "國文": (164, 48, 64),
    "英文": (32, 92, 148),
    "數學A": (28, 52, 92),
    "數學B": (148, 108, 28),
    "社會": (156, 80, 36),
    "自然": (28, 108, 76),
}
STAGE_LABEL = {"總複習": "總複習講義", "題本": "模擬題本", "工具書": "工具書", "基礎": "基礎", "在校": "在校用書"}

FONT_REG = r"C:\Windows\Fonts\msjh.ttc"
FONT_BD = r"C:\Windows\Fonts\msjhbd.ttc"


def font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont:
    path = FONT_BD if bold else FONT_REG
    try:
        return ImageFont.truetype(path, size, index=0)
    except OSError:
        return ImageFont.truetype(FONT_REG, size)


_MEASURE = ImageDraw.Draw(Image.new("RGB", (8, 8)))


def text_w(text: str, fnt: ImageFont.FreeTypeFont) -> float:
    return float(_MEASURE.textlength(text, font=fnt))


def tokens(text: str) -> list[str]:
    text = text.replace("（", "(").replace("）", ")").strip()
    out: list[str] = []
    buf = ""
    for ch in text:
        latin = ch.isascii() and (ch.isalnum() or ch in "-–—.+&'")
        if latin:
            buf += ch
            continue
        if buf:
            out.append(buf)
            buf = ""
        out.append(ch)
    if buf:
        out.append(buf)
    return out


def wrap(text: str, fnt: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    parts = tokens(text)
    lines: list[str] = []
    buf = ""
    for part in parts:
        trial = buf + part
        if buf and text_w(trial, fnt) > max_w:
            lines.append(buf.strip() or buf)
            buf = part.lstrip() if part != " " else ""
            if buf and text_w(buf, fnt) > max_w:
                # oversized token: fall back to per-char
                chunk = ""
                for ch in buf:
                    if chunk and text_w(chunk + ch, fnt) > max_w:
                        lines.append(chunk)
                        chunk = ch
                    else:
                        chunk += ch
                buf = chunk
        else:
            buf = trial
    if buf.strip():
        lines.append(buf.strip())
    return lines[:6] or [text]


def noise(img: Image.Image, amount: int = 12) -> Image.Image:
    n = Image.effect_noise((img.width, img.height), amount).convert("L")
    overlay = Image.merge("RGB", (n, n, n))
    return Image.blend(img, overlay, 0.07)


def draw_cover(book: dict) -> Image.Image:
    pub = str(book.get("publisher") or "同學書單")
    title = str(book["title"])
    subject = str(book.get("subject") or "學測")
    stage = str(book.get("stage") or "")
    seed = str(book.get("seed_key") or title)
    h = int(hashlib.md5(seed.encode("utf-8")).hexdigest()[:8], 16)
    main, gold, _paper = PUB_COLORS.get(pub, ((36, 40, 48), (210, 186, 140), (246, 244, 240)))
    accent = SUBJ_ACCENT.get(subject, (80, 80, 80))
    layout = h % 3
    dark = tuple(max(0, c - 28) for c in main)
    lift = tuple(min(255, c + 22) for c in main)

    img = Image.new("RGB", (W, H), main)
    d = ImageDraw.Draw(img)
    if layout == 0:
        d.polygon([(80, 0), (W, 0), (W, 240), (80, 300)], fill=lift)
        d.rectangle((0, 620, W, H), fill=dark)
    elif layout == 1:
        d.rectangle((0, 0, W, 150), fill=dark)
        d.polygon([(0, 150), (W, 110), (W, 210), (0, 250)], fill=accent)
        d.rectangle((0, 640, W, H), fill=dark)
    else:
        d.pieslice((-240, -200, 460, 380), 0, 360, fill=lift)
        d.rectangle((0, 640, W, H), fill=dark)

    spine = Image.new("RGB", (32, H), dark)
    img.paste(spine, (0, 0))
    d = ImageDraw.Draw(img)
    d.line((32, 0, 32, H), fill=gold, width=4)
    d.rectangle((44, 0, 50, H), fill=gold)

    pad = 72
    d.text((pad, 40), pub, font=font(22, True), fill=gold)
    badge = STAGE_LABEL.get(stage, "學測")
    bw = d.textlength(badge, font=font(16, True)) + 28
    bx = W - 28 - int(bw)
    d.rounded_rectangle((bx, 36, bx + bw, 70), 16, fill=gold)
    d.text((bx + 14, 42), badge, font=font(16, True), fill=dark)

    y = 220 if layout != 1 else 270
    max_w = W - pad - 32
    head = font(40, True)
    rest = font(30, True)
    lines = wrap(title, head, max_w)
    for i, line in enumerate(lines):
        fnt = head if i == 0 else rest
        d.text((pad, y), line, font=fnt, fill=(255, 255, 255))
        y += 46 if i == 0 else 36

    chip = subject
    cw = d.textlength(chip, font=font(18, True)) + 32
    cy = min(y + 16, 560)
    d.rounded_rectangle((pad, cy, pad + cw, cy + 40), 8, fill=accent)
    d.text((pad + 16, cy + 8), chip, font=font(18, True), fill=(255, 255, 255))

    d.text((pad, H - 68), "116 學年度", font=font(18), fill=(255, 255, 255))
    d.text((pad, H - 40), pub, font=font(16), fill=gold)

    img = noise(img, 10)
    shade = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shade)
    for i in range(18):
        sd.rectangle((32, 0, 32 + i, H), fill=(0, 0, 0, 18 - i))
    return Image.alpha_composite(img.convert("RGBA"), shade).convert("RGB").filter(ImageFilter.SMOOTH)


def google_cover(query: str) -> bytes | None:
    q = urllib.parse.quote(query)
    url = f"https://www.google.com/books/feeds/volumes?max-results=8&q={q}"
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    try:
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw = resp.read()
    except Exception:
        return None
    try:
        root = ET.fromstring(raw)
    except ET.ParseError:
        return None
    ns = {"a": "http://www.w3.org/2005/Atom"}
    for entry in root.findall("a:entry", ns):
        ident = (entry.findtext("a:id", default="", namespaces=ns) or "").rsplit("/", 1)[-1]
        if not ident or ident.endswith("AJ"):
            continue
        img_url = f"https://books.google.com/books/content?id={ident}&printsec=frontcover&img=1&zoom=3"
        ireq = urllib.request.Request(img_url, headers={"User-Agent": UA})
        try:
            with urllib.request.urlopen(ireq, timeout=12) as resp:
                data = resp.read()
        except Exception:
            continue
        if len(data) < 6000:
            continue
        try:
            im = Image.open(io.BytesIO(data)).convert("RGB")
        except Exception:
            continue
        # skip Google's grey "image not available" card
        extrema = im.convert("L").getextrema()
        hist = im.convert("L").histogram()
        if extrema[0] > 200 or (sum(hist[230:]) / max(1, sum(hist))) > 0.82:
            continue
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=88)
        return buf.getvalue()
    return None


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    missing = [b for b in SEED_BOOKS if not (OUT / f"{b['seed_key']}.jpg").exists()]
    print(f"total={len(SEED_BOOKS)} have_file={len(SEED_BOOKS) - len(missing)} missing_file={len(missing)}")

    # Taiwan GSAT textbooks almost never have Google Books art (placeholders
    # are a grey "image not available" card). Skip the slow fetch.

    generated = 0
    mapping: dict[str, str] = {}
    for book in SEED_BOOKS:
        key = str(book["seed_key"])
        path = OUT / f"{key}.jpg"
        if path.exists() and path.stat().st_size > 3000:
            mapping[key] = f"/covers/{key}.jpg"
            continue
        img = draw_cover(book)
        img.save(path, "JPEG", quality=90, optimize=True)
        mapping[key] = f"/covers/{key}.jpg"
        generated += 1
    # keep GENERATED_COVERS to books that were missing a real catalog cover
    mapping = {k: v for k, v in mapping.items() if k.startswith("shp-") or k not in COVERS}
    print(f"generated={generated} mapped={len(mapping)}")

    lines = ["# -*- coding: utf-8 -*-", '"""Auto-generated cover paths for books without Google Books art."""', "", "GENERATED_COVERS: dict[str, str] = {"]
    for k, v in sorted(mapping.items()):
        lines.append(f'    "{k}": "{v}",')
    lines.append("}")
    lines.append("")
    MAP_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {MAP_PATH}")


if __name__ == "__main__":
    main()

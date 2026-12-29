# -*- coding: utf-8 -*-
"""Download leftover real store photos for unmatched Tongjie books."""
from __future__ import annotations

import io
import json
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")

COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
UNMATCHED = Path(r"C:\Users\Jason\studyos\backend\scripts\_unmatched_covers.json")

UA = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8",
    "Referer": "https://www.yidubooks.com.tw/",
}

# Series / title photos from yidubooks (Shopline CDN). Grade-matched only.
IMG = {
    "zhouji": "https://img.shoplineapp.com/media/image_clips/69d9f4f22682afaea32dc331/original.png",
    "yinhang_gsat": "https://img.shoplineapp.com/media/image_clips/6988173e295139420596d2e5/original.png",
    "shuaba": "https://img.shoplineapp.com/media/image_clips/69de0395bb363e843c9b6d02/original.png",
    "yingzhan": "https://img.shoplineapp.com/media/image_clips/68f869037c4365000c68042b/original.jpg",
    "chengjing_read": "https://img.shoplineapp.com/media/image_clips/69bb71e3c53c669c977c0038/original.png",
    "sanmin_4500": "https://img.shoplineapp.com/media/image_clips/69ba6b5b7d6b176b5c44b2a9/original.png",
    "yuekaowang_g1": "https://img.shoplineapp.com/media/image_clips/6a82d3bb014f3c122c30b90d/original.jpg",
    "super_g1": "https://img.shoplineapp.com/media/image_clips/6a86c11b2f3108b3dc729239/original.jpg",
    "gsat3800": "https://img.shoplineapp.com/media/image_clips/6ad23962cabb26002293cbc3/original.jpg",
    "linghang_g1": "https://img.shoplineapp.com/media/image_clips/6a82d2c581e47f810d72ea42/original.jpg",
    "youshi": "https://img.shoplineapp.com/media/image_clips/6902e39e9749930016a06296/original.png",
    "power_chem": "https://img.shoplineapp.com/media/image_clips/6a05656b9c54326ec835a491/original.png",
    "haoshiduo_g1": "https://img.shoplineapp.com/media/image_clips/6ab21c54e8fddb7ae5d33a8c/original.jpg",
    "yinhang_g1": "https://img.shoplineapp.com/media/image_clips/6a4f0ca08120d88a602ee9d7/original.jpg",
    "chaoqun_g1": "https://img.shoplineapp.com/media/image_clips/6ab21c8f6bcf998d39e69ece/original.jpg",
    "hudong_math": "https://img.shoplineapp.com/media/image_clips/6a82d75789b9da2785402d5e/original.jpg",
    "sanmin_pocket": "https://img.shoplineapp.com/media/image_clips/69b91c877542f180d73f0704/original.png",
    "wawa_g1": "https://img.shoplineapp.com/media/image_clips/6a82d71a9dd44f10130f197b/original.jpg",
    "yuekaowang_g2": "https://img.shoplineapp.com/media/image_clips/6a82d3aaacf40cfa3c9515a3/original.jpg",
    "linghang_g2": "https://img.shoplineapp.com/media/image_clips/6a82d3508407094facf33b57/original.jpg",
    "haoshiduo_g2": "https://img.shoplineapp.com/media/image_clips/6ab21c6e8732fe85f93a5cdf/original.jpg",
    "super_math": "https://img.shoplineapp.com/media/image_clips/6a86c11b001ec2b549ac1088/original.jpg",
    "yinhang_elective": "https://img.shoplineapp.com/media/image_clips/6a4f0c85bc6de69dc6e1dc84/original.jpg",
    "super_phy": "https://img.shoplineapp.com/media/image_clips/6a86c11bc0def9eed82bbacb/original.jpg",
    "super_chem": "https://img.shoplineapp.com/media/image_clips/6a86c11bc0def9dd522bbd2b/original.jpg",
    "super_bio": "https://img.shoplineapp.com/media/image_clips/6a86c11bb02c3ba49e6b58a6/original.jpg",
    "huakui_bio": "https://img.shoplineapp.com/media/image_clips/6a169c5aa3ed82d25506f15c/original.jpg",
}

KEYS = {
    "shp-268": "zhouji",
    "shp-269": "zhouji",
    "shp-270": "zhouji",
    "shp-271": "zhouji",
    "shp-272": "zhouji",
    "shp-273": "zhouji",
    "shp-246": "yinhang_gsat",
    "shp-413": "shuaba",
    "shp-247": "yingzhan",
    "shp-701": "chengjing_read",
    "shp-702": "chengjing_read",
    "shp-709": "sanmin_4500",
    "shp-756": "yuekaowang_g1",
    "shp-776": "super_g1",
    "shp-251": "gsat3800",
    "shp-759": "linghang_g1",
    "shp-760": "linghang_g1",
    "shp-761": "linghang_g1",
    "shp-788": "youshi",
    "shp-789": "youshi",
    "shp-790": "youshi",
    "shp-791": "youshi",
    "shp-794": "power_chem",
    "shp-768": "haoshiduo_g1",
    "shp-769": "haoshiduo_g1",
    "shp-773": "haoshiduo_g1",
    "shp-767": "yinhang_g1",
    "shp-782": "chaoqun_g1",
    "shp-826": "hudong_math",
    "shp-706": "sanmin_pocket",
    "shp-763": "wawa_g1",
    "shp-765": "wawa_g1",
    "shp-766": "wawa_g1",
    "shp-799": "yuekaowang_g2",
    "shp-800": "yuekaowang_g2",
    "shp-803": "linghang_g2",
    "shp-804": "linghang_g2",
    "shp-805": "haoshiduo_g2",
    "shp-806": "haoshiduo_g2",
    "shp-822": "super_math",
    "shp-818": "yinhang_elective",
    "shp-819": "super_phy",
    "shp-820": "super_chem",
    "shp-821": "super_bio",
    "shp-827": "huakui_bio",
}


def as_jpeg(data: bytes) -> bytes | None:
    if data[:2] == b"\xff\xd8" and len(data) >= 8000:
        return data
    try:
        im = Image.open(io.BytesIO(data)).convert("RGB")
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=88)
        out = buf.getvalue()
        if len(out) < 8000:
            return None
        return out
    except Exception:
        return None


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


def main() -> None:
    leftover = json.loads(UNMATCHED.read_text(encoding="utf-8"))
    leftover_keys = {row["seed_key"] for row in leftover}
    cache: dict[str, bytes] = {}
    saved: list[str] = []
    fail: list[str] = []
    for key, alias in KEYS.items():
        if key not in leftover_keys:
            print("skip not leftover", key)
            continue
        url = IMG[alias]
        if alias not in cache:
            try:
                raw = fetch_bytes(url)
            except Exception as e:
                print("FAIL fetch", alias, e)
                fail.append(key)
                time.sleep(0.12)
                continue
            jpeg = as_jpeg(raw)
            if not jpeg:
                print("FAIL jpeg", alias, len(raw), raw[:12])
                fail.append(key)
                time.sleep(0.12)
                continue
            cache[alias] = jpeg
            print("got", alias, len(jpeg))
            time.sleep(0.12)
        (COVER / f"{key}.jpg").write_bytes(cache[alias])
        saved.append(key)
        print("SAVE", key, alias, len(cache[alias]))

    remaining = [row for row in leftover if row["seed_key"] not in saved]
    UNMATCHED.write_text(json.dumps(remaining, ensure_ascii=False, indent=2), encoding="utf-8")
    print("DONE saved", len(saved), "fail", fail, "still unmatched", len(remaining))
    for row in remaining:
        print("  leftover", row["seed_key"], row["publisher"], row["title"])


if __name__ == "__main__":
    main()

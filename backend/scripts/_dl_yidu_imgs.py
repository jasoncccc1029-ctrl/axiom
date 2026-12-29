# -*- coding: utf-8 -*-
import io, json, sys, urllib.request
from pathlib import Path
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"}
leftover_path = Path(r"C:\Users\Jason\studyos\backend\scripts\_unmatched_covers.json")

MAP = {
    "https://img.shoplineapp.com/media/image_clips/69d9f3301bd83ff34722d7e9/original.png": [
        "shp-431", "shp-432", "shp-433", "shp-434", "shp-435",
    ],
    "https://img.shoplineapp.com/media/image_clips/698eeda7e1922820757d330a/original.png": ["shp-426"],
    "https://img.shoplineapp.com/media/image_clips/6a70010acbc63543c10ef7f7/original.jpg": [
        "shp-421", "shp-422", "shp-423", "shp-424", "shp-425",
    ],
    "https://img.shoplineapp.com/media/image_clips/69ba69c526da1f001641b517/original.png": [
        "shp-427", "shp-428", "shp-429", "shp-430",
    ],
}


def get(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


def jpeg(data: bytes) -> bytes:
    if data[:2] == b"\xff\xd8":
        return data
    im = Image.open(io.BytesIO(data)).convert("RGB")
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=88)
    return buf.getvalue()


saved = set()
for url, keys in MAP.items():
    data = jpeg(get(url))
    print(url.split("/")[-2], len(data))
    for key in keys:
        (COVER / f"{key}.jpg").write_bytes(data)
        saved.add(key)
        print(" SAVE", key)

# restore 晟景核心字彙 that wrongly got 常春藤 cover
sys.path.insert(0, r"C:\Users\Jason\studyos\backend")
from app.community.catalog import SEED_BOOKS
import importlib.util
spec = importlib.util.spec_from_file_location("mc", r"C:\Users\Jason\studyos\backend\scripts\make_covers.py")
mc = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mc)
book = next(b for b in SEED_BOOKS if b["seed_key"] == "shp-708")
mc.draw_cover(book).save(COVER / "shp-708.jpg", "JPEG", quality=90, optimize=True)
print("restored shp-708")
saved.discard("shp-708")

leftover = json.loads(leftover_path.read_text(encoding="utf-8"))
leftover = [x for x in leftover if x["seed_key"] not in saved]
leftover_path.write_text(json.dumps(leftover, ensure_ascii=False, indent=2), encoding="utf-8")
print("still", len(leftover))

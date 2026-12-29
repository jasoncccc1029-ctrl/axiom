# -*- coding: utf-8 -*-
import io, json, re, sys, time, urllib.request
from pathlib import Path
from PIL import Image

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(r"C:\Users\Jason\studyos\backend")))

COVER = Path(r"C:\Users\Jason\studyos\frontend\public\covers")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0"}
IMG = re.compile(r"https://img\.shoplineapp\.com/media/image_clips/[^\"']+")

# series product photo -> seed keys that may share the listing photo
SERIES = {
    "https://www.yidubooks.com.tw/products/295645667": [
        "shp-431", "shp-432", "shp-433", "shp-434", "shp-435",
    ],
    "https://www.yidubooks.com.tw/products/323616584": ["shp-426"],
    "https://www.yidubooks.com.tw/products/1208009971": [
        "shp-421", "shp-422", "shp-423", "shp-424", "shp-425",
    ],
    "https://www.yidubooks.com.tw/products/8639418011": [
        "shp-427", "shp-428", "shp-429", "shp-430",
    ],
}


def fetch(url: str) -> str:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=20) as r:
        return r.read().decode("utf-8", "ignore")


def fetch_bytes(url: str) -> bytes:
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=25) as r:
        return r.read()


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


def main() -> None:
    leftover_path = Path(r"C:\Users\Jason\studyos\backend\scripts\_unmatched_covers.json")
    leftover = json.loads(leftover_path.read_text(encoding="utf-8"))
    leftover_keys = {x["seed_key"] for x in leftover}

    saved = []
    for url, keys in SERIES.items():
        try:
            html = fetch(url)
        except Exception as e:
            print("fail page", url, e)
            continue
        imgs = [u.split("?")[0] for u in IMG.findall(html)]
        orig = [u for u in imgs if "original" in u]
        img = orig[0] if orig else (imgs[0] if imgs else None)
        print(url.rsplit("/", 1)[-1], "img", bool(img), "n", len(imgs))
        if not img:
            continue
        data = as_jpeg(fetch_bytes(img))
        if not data or len(data) < 8000:
            print("  small")
            continue
        for key in keys:
            if key not in leftover_keys:
                continue
            (COVER / f"{key}.jpg").write_bytes(data)
            saved.append(key)
            print("  SAVE", key, len(data))
        time.sleep(0.15)

    leftover2 = [x for x in leftover if x["seed_key"] not in saved]
    leftover_path.write_text(json.dumps(leftover2, ensure_ascii=False, indent=2), encoding="utf-8")
    print("saved", len(saved), "still", len(leftover2))


if __name__ == "__main__":
    main()

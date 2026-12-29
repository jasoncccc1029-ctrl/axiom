# -*- coding: utf-8 -*-
"""Dump Tongjie books/posts so the Vercel app can serve them without Railway."""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.community import service  # noqa: E402
from app.database import SessionLocal  # noqa: E402

OUT = Path(r"C:\Users\Jason\studyos\frontend\src\data")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    db = SessionLocal()
    try:
        service.seed_community(db)
        books = service.list_books(db, None, None)
        posts = service.list_posts(db, kind=None, board=None, viewer_id=None, limit=400)
        details = {}
        for post in posts:
            details[str(post["id"])] = service.get_post(db, post["id"], None)
        payload = {"books": books, "posts": posts, "details": details}
        path = OUT / "community-static.json"
        path.write_text(json.dumps(payload, ensure_ascii=False), encoding="utf-8")
        print(f"books={len(books)} posts={len(posts)} wrote={path} bytes={path.stat().st_size}")
    finally:
        db.close()


if __name__ == "__main__":
    main()

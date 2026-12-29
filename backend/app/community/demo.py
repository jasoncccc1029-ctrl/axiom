"""Scripted 同屆 classmates. They are not real students."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import User

SEED_EMAIL_LIKE = "tongjie-seed-%@tongjie.local"


def is_demo_email(email: str | None) -> bool:
    value = (email or "").strip().lower()
    return value.startswith("tongjie-seed-") and value.endswith("@tongjie.local")


def is_demo_user(user: User | None) -> bool:
    return bool(user is not None and is_demo_email(user.email))


def demo_user_ids(db: Session) -> set[int]:
    rows = db.query(User.id).filter(User.email.like(SEED_EMAIL_LIKE)).all()
    return {int(row[0]) for row in rows}

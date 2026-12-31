"""Short-lived cache for public community reads.

Production Postgres round-trips are expensive, so anonymous list endpoints
reuse a recent payload instead of repeating the same queries.
"""

from __future__ import annotations

import threading
import time
from typing import Any

from sqlalchemy import event
from sqlalchemy.orm import Session

_TTL_SECONDS = 20.0
_lock = threading.Lock()
_store: dict[str, tuple[float, Any]] = {}


def cache_get(key: str) -> Any | None:
    now = time.monotonic()
    with _lock:
        hit = _store.get(key)
        if hit is None:
            return None
        expires, value = hit
        if expires < now:
            _store.pop(key, None)
            return None
        return value


def cache_set(key: str, value: Any) -> None:
    with _lock:
        _store[key] = (time.monotonic() + _TTL_SECONDS, value)


def cache_clear() -> None:
    with _lock:
        _store.clear()


@event.listens_for(Session, "after_commit")
def _clear_on_commit(session: Session) -> None:
    session.info.pop("vote_map", None)
    session.info.pop("demo_user_ids", None)
    cache_clear()

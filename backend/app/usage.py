"""First-party visit tracking for product usage, not third-party ads."""

from __future__ import annotations

import re
from collections import Counter, defaultdict
from datetime import UTC, date, datetime, timedelta, timezone

from fastapi import HTTPException
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.ai_quota import is_guest_account
from app.config import settings
from app.models import FeedbackNote, UsageDay, UsageEvent, UsagePage, UsageVisit, User, utcnow

TAIPEI = timezone(timedelta(hours=8))
PAGE_GROUPS = ("exams", "tutor", "solver", "community", "books", "essays", "landing", "other")
DEVICES = {"phone", "computer"}
LOCALES = {"zh-Hant", "en"}
THEMES = {"light", "dark"}
EVENTS = {"enter", "heartbeat", "leave"}
EXAM_CATEGORIES = ("past", "mock", "practice")
MAX_EVENTS_PER_VISIT = 200
# In-app browsers often drop the referrer, so several hosts map to one name.
SOURCE_ALIASES = (
    ("threads", ("threads.net", "threads.com")),
    ("instagram", ("instagram.com",)),
    ("facebook", ("facebook.com", "fb.com", "fb.me", "messenger.com")),
    ("line", ("line.me", "line.naver.jp")),
    ("dcard", ("dcard.tw",)),
    ("youtube", ("youtube.com", "youtu.be")),
    ("chatgpt", ("chatgpt.com", "chat.openai.com")),
    ("bing", ("bing.com",)),
)


def taipei_today() -> date:
    return datetime.now(TAIPEI).date()


def require_analytics_key(provided: str | None) -> None:
    expected = (settings.analytics_key or "").strip()
    got = (provided or "").strip()
    if not expected or got != expected:
        raise HTTPException(status_code=404, detail="找不到這個頁面")


def clean_path(raw: str) -> str:
    path = (raw or "/").strip() or "/"
    if not path.startswith("/"):
        path = "/" + path
    path = path.split("?", 1)[0].split("#", 1)[0]
    return path[:160]


def clean_source(raw: str | None) -> str:
    source = (raw or "").strip().lower()[:80]
    source = re.sub(r"[^0-9a-z._\-\u4e00-\u9fff]", "", source)
    if source.startswith("www."):
        source = source[4:]
    if not source:
        return ""
    for name, hosts in SOURCE_ALIASES:
        if any(source == host or source.endswith("." + host) for host in hosts):
            return name
    if re.search(r"(^|\.)google(\.[a-z]{2,3}){1,2}$", source) or source == "com.google.android.googlequicksearchbox":
        return "google"
    if re.search(r"(^|\.)yahoo(\.[a-z]{2,3}){1,2}$", source):
        return "yahoo"
    return source


def page_group(path: str) -> str:
    if path == "/tongjie/exams" or path.startswith("/tongjie/exams/"):
        return "exams"
    if path.startswith("/tutor"):
        return "tutor"
    if path.startswith("/solver"):
        return "solver"
    if path.startswith("/tongjie/books") or path.startswith("/community/books"):
        return "books"
    if path.startswith("/tongjie/essays"):
        return "essays"
    if path.startswith("/tongjie") or path.startswith("/community"):
        return "community"
    if path == "/":
        return "landing"
    return "other"


def _account_kind(user: User | None) -> str:
    return "guest" if is_guest_account(user) else "login"


def _clamp_ms(value: int) -> int:
    return max(0, min(int(value or 0), 12 * 60 * 60 * 1000))


def record_ping(db: Session, user: User, **kwargs) -> dict:
    try:
        return _record_ping(db, user, **kwargs)
    except IntegrityError:
        # Two first pings for the same visit raced; the row exists now.
        db.rollback()
        return _record_ping(db, user, **kwargs)


def _record_ping(
    db: Session,
    user: User,
    *,
    visit_id: str,
    path: str,
    event: str,
    duration_ms: int = 0,
    visit_ms: int = 0,
    device: str = "computer",
    locale: str = "zh-Hant",
    theme: str = "dark",
    source: str = "",
    page_view_id: str = "",
) -> dict:
    visit_id = (visit_id or "").strip()[:64]
    if len(visit_id) < 8:
        raise HTTPException(status_code=400, detail="缺少來訪編號")
    event = event if event in EVENTS else "heartbeat"
    path = clean_path(path)
    if path.startswith("/internal"):
        return {"ok": True, "skipped": True}
    device = device if device in DEVICES else "computer"
    locale = locale if locale in LOCALES else "zh-Hant"
    theme = theme if theme in THEMES else "dark"
    duration_ms = _clamp_ms(duration_ms)
    visit_ms = _clamp_ms(visit_ms)
    now = utcnow()
    kind = _account_kind(user)
    group = page_group(path)
    source = clean_source(source)
    page_view_id = (page_view_id or "").strip()[:64]

    visit = db.query(UsageVisit).filter(UsageVisit.visit_id == visit_id).one_or_none()
    created = False
    if visit is None:
        visit = UsageVisit(
            visit_id=visit_id,
            user_id=user.id,
            account_kind=kind,
            entry_path=path,
            exit_path=path,
            device=device,
            locale=locale,
            theme=theme,
            source=source,
            duration_ms=visit_ms,
            started_at=now,
            last_seen_at=now,
        )
        db.add(visit)
        created = True
    else:
        visit.user_id = user.id
        visit.account_kind = kind
        if not page_view_id or event == "enter":
            visit.exit_path = path
        if source and not visit.source:
            visit.source = source
        visit.device = device
        visit.locale = locale
        visit.theme = theme
        visit.duration_ms = max(visit.duration_ms, visit_ms)
        visit.last_seen_at = now
        if event == "leave":
            visit.ended_at = now
        else:
            visit.ended_at = None

    page = None
    if page_view_id:
        page = (
            db.query(UsagePage)
            .filter(UsagePage.visit_id == visit_id, UsagePage.page_view_id == page_view_id)
            .order_by(UsagePage.id.desc())
            .first()
        )
        if page is None:
            page = UsagePage(
                visit_id=visit_id,
                user_id=user.id,
                path=path,
                page_group=group,
                page_view_id=page_view_id,
                duration_ms=duration_ms,
                started_at=now,
            )
            db.add(page)
            visit.exit_path = path
        else:
            page.duration_ms = max(page.duration_ms, duration_ms)
            page.user_id = user.id
        page.ended_at = now if event == "leave" else None
    else:
        page = (
            db.query(UsagePage)
            .filter(UsagePage.visit_id == visit_id, UsagePage.ended_at.is_(None))
            .order_by(UsagePage.id.desc())
            .first()
        )
    if not page_view_id and (event == "enter" or page is None or page.path != path):
        if page is not None and page.ended_at is None:
            page.ended_at = now
        page = UsagePage(
            visit_id=visit_id,
            user_id=user.id,
            path=path,
            page_group=group,
            duration_ms=duration_ms if event != "enter" else 0,
            started_at=now,
        )
        db.add(page)
    elif not page_view_id:
        page.duration_ms = max(page.duration_ms, duration_ms)
        page.user_id = user.id
        if event == "leave":
            page.ended_at = now

    day = taipei_today()
    day_row = (
        db.query(UsageDay)
        .filter(UsageDay.user_id == user.id, UsageDay.day == day)
        .one_or_none()
    )
    if day_row is None:
        db.add(UsageDay(user_id=user.id, day=day, account_kind=kind, visit_count=1))
    elif created:
        day_row.visit_count += 1
        day_row.account_kind = kind

    db.commit()
    return {"ok": True}


def record_exam_open(db: Session, user: User, *, visit_id: str, category: str, target: str) -> dict:
    visit_id = (visit_id or "").strip()[:64]
    target = " ".join((target or "").split())[:160]
    if len(visit_id) < 8 or not target or category not in EXAM_CATEGORIES:
        raise HTTPException(status_code=400, detail="紀錄格式不對")
    if db.query(UsageEvent).filter(UsageEvent.visit_id == visit_id).count() >= MAX_EVENTS_PER_VISIT:
        return {"ok": True, "skipped": True}
    db.add(UsageEvent(visit_id=visit_id, user_id=user.id, kind="exam_open", category=category, target=target))
    db.commit()
    return {"ok": True}


def _utc(value: datetime) -> datetime:
    return value.replace(tzinfo=UTC) if value.tzinfo is None else value


def _iso(value: datetime | None) -> str:
    if value is None:
        return ""
    return _utc(value).isoformat()


def _taipei_day(value: datetime) -> date:
    return _utc(value).astimezone(TAIPEI).date()


def usage_summary(db: Session, days: int = 14) -> dict:
    days = max(1, min(int(days or 14), 90))
    since = utcnow() - timedelta(days=days)
    visits = db.query(UsageVisit).filter(UsageVisit.last_seen_at >= since).all()
    pages = db.query(UsagePage).filter(UsagePage.started_at >= since).all()
    day_rows = db.query(UsageDay).filter(UsageDay.day >= (taipei_today() - timedelta(days=days - 1))).all()

    visitor_ids = {row.user_id for row in visits}
    users = {
        user.id: user
        for user in db.query(User).filter(User.id.in_(visitor_ids or {0})).all()
    }
    days_by_user: dict[int, set[date]] = defaultdict(set)
    kind_by_user: dict[int, str] = {}
    first_seen: dict[tuple[int, date], datetime] = {}
    for row in day_rows:
        days_by_user[row.user_id].add(row.day)
        kind_by_user[row.user_id] = row.account_kind
        if row.created_at is not None:
            first_seen[(row.user_id, row.day)] = row.created_at

    # A visit that crosses midnight in Taipei shows up on both days.
    spans: dict[tuple[int, date], list[tuple[datetime, datetime]]] = defaultdict(list)
    latest_by_user: dict[int, datetime] = {}
    for row in sorted(visits, key=lambda item: item.started_at):
        for day in {_taipei_day(row.started_at), _taipei_day(row.last_seen_at)}:
            spans[(row.user_id, day)].append((row.started_at, row.last_seen_at))
        latest = latest_by_user.get(row.user_id)
        if latest is None or row.last_seen_at > latest:
            latest_by_user[row.user_id] = row.last_seen_at

    def day_times(uid: int, day: date) -> list[dict]:
        found = spans.get((uid, day))
        if not found and (uid, day) in first_seen:
            found = [(first_seen[(uid, day)], first_seen[(uid, day)])]
        return [{"started_at": _iso(start), "last_seen_at": _iso(end)} for start, end in found or []]

    guest_visitors = {row.user_id for row in visits if row.account_kind == "guest"}
    login_visitors = {row.user_id for row in visits if row.account_kind == "login"}
    returning = {uid for uid, seen in days_by_user.items() if len(seen) >= 2}

    group_views = Counter()
    group_ms = Counter()
    for page in pages:
        # Regroup by path so older rows follow the current grouping.
        group = page_group(page.path)
        group_views[group] += 1
        group_ms[group] += page.duration_ms

    sources = Counter(row.source or "unknown" for row in visits)
    opens = db.query(UsageEvent).filter(UsageEvent.kind == "exam_open", UsageEvent.created_at >= since).all()
    open_counts = Counter((row.category, row.target) for row in opens)
    open_users: dict[tuple[str, str], set[int]] = defaultdict(set)
    for row in opens:
        open_users[(row.category, row.target)].add(row.user_id)

    exit_pages = Counter(row.exit_path or row.entry_path for row in visits)
    devices = Counter(row.device for row in visits)
    locales = Counter(row.locale for row in visits)
    themes = Counter(row.theme for row in visits)

    recent = []
    for row in sorted(visits, key=lambda item: item.last_seen_at, reverse=True)[:100]:
        user = users.get(row.user_id)
        recent.append(
            {
                "user_id": row.user_id,
                "name": user.name if user else "訪客",
                "account_kind": row.account_kind,
                "days": len(days_by_user.get(row.user_id, ())),
                "entry_path": row.entry_path,
                "exit_path": row.exit_path,
                "device": row.device,
                "locale": row.locale,
                "theme": row.theme,
                "source": row.source or "",
                "duration_ms": row.duration_ms,
                "started_at": _iso(row.started_at),
                "last_seen_at": _iso(row.last_seen_at),
            }
        )

    return {
        "days": days,
        "visitors": len(visitor_ids),
        "visits": len(visits),
        "guest_visitors": len(guest_visitors),
        "login_visitors": len(login_visitors),
        "returning_visitors": len(returning),
        "pages": [
            {
                "group": group,
                "views": int(group_views.get(group, 0)),
                "duration_ms": int(group_ms.get(group, 0)),
            }
            for group in PAGE_GROUPS
        ],
        "exit_pages": [{"path": path, "count": count} for path, count in exit_pages.most_common(12)],
        "sources": [{"source": name, "count": count} for name, count in sources.most_common(12)],
        "exam_opens": {
            "total": len(opens),
            "visitors": len({row.user_id for row in opens}),
            "categories": dict(Counter(row.category for row in opens)),
            "top": [
                {"category": category, "target": target, "count": count, "visitors": len(open_users[(category, target)])}
                for (category, target), count in open_counts.most_common(20)
            ],
        },
        "devices": dict(devices),
        "locales": dict(locales),
        "themes": dict(themes),
        "recent": recent,
        "return_days": [
            {
                "user_id": uid,
                "name": users[uid].name if uid in users else "訪客",
                "account_kind": kind_by_user.get(uid, "guest"),
                "days": sorted(day.isoformat() for day in seen),
                "day_times": {day.isoformat(): day_times(uid, day) for day in sorted(seen)},
            }
            for uid, seen in sorted(
                days_by_user.items(),
                key=lambda item: (len(item[1]), latest_by_user.get(item[0], datetime.min)),
                reverse=True,
            )[:100]
        ],
    }


def list_all_feedback(db: Session, limit: int = 80) -> list[dict]:
    rows = (
        db.query(FeedbackNote)
        .order_by(FeedbackNote.created_at.desc())
        .limit(max(1, min(limit, 200)))
        .all()
    )
    user_ids = {row.user_id for row in rows}
    users = {
        user.id: user
        for user in db.query(User).filter(User.id.in_(user_ids or {0})).all()
    }
    out = []
    for row in rows:
        user = users.get(row.user_id)
        out.append(
            {
                "id": row.id,
                "kind": row.kind,
                "body": row.body,
                "page": row.page,
                "contact": row.contact,
                "user_id": row.user_id,
                "name": user.name if user else "訪客",
                "account_kind": _account_kind(user),
                "created_at": _iso(row.created_at),
            }
        )
    return out

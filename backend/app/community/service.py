"""GSAT community reads and writes."""

from __future__ import annotations

from datetime import date, datetime, timedelta
from urllib.parse import quote
from zoneinfo import ZoneInfo

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.config import settings
from app.community.catalog import (
    BOARDS,
    COVERS,
    EXAM,
    SOLD,
    POST_KINDS,
    SEED_BOOKS,
    SEED_POSTS,
    SPRINT_TASKS,
    STAGES,
    SUBJECTS,
)
from app.community.catalog_recs import rec_for
from app.community.demo import demo_user_ids, is_demo_user
from app.community.read_cache import cache_get, cache_set
from app.models import (
    BookVote,
    CommunityComment,
    CommunityPost,
    CommunityProfile,
    PostLike,
    ReferenceBook,
    StudyTask,
    User,
    utcnow,
)

_TAIPEI = ZoneInfo("Asia/Taipei")


def taipei_today() -> date:
    return datetime.now(_TAIPEI).date()


def _plain(value: str, *, limit: int, empty: str) -> str:
    text = (value or "").replace("\r\n", "\n").replace("\r", "\n").strip()
    while "\n\n\n" in text:
        text = text.replace("\n\n\n", "\n\n")
    if not text:
        raise HTTPException(status_code=400, detail=empty)
    if len(text) > limit:
        raise HTTPException(status_code=400, detail=f"請縮短到 {limit} 字以內")
    return text


def _line(value: str, *, limit: int, empty: str) -> str:
    return _plain(" ".join((value or "").split()), limit=limit, empty=empty)


def _optional_line(value: str, *, limit: int) -> str:
    text = " ".join((value or "").split())
    if len(text) > limit:
        raise HTTPException(status_code=400, detail=f"請縮短到 {limit} 字以內")
    return text


def _iso(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def _require_choice(value: str, options: tuple[str, ...], label: str) -> str:
    if value not in options:
        raise HTTPException(status_code=400, detail=f"請選擇有效的{label}")
    return value


def exam_snapshot(today: date | None = None) -> dict:
    today = today or taipei_today()
    start = date.fromisoformat(EXAM["start"])
    end = date.fromisoformat(EXAM["end"])
    if today < start:
        phase = "before"
        days_left = (start - today).days
    elif today <= end:
        phase = "during"
        days_left = 0
    else:
        phase = "after"
        days_left = (start - today).days

    sessions = []
    for day in EXAM["sessions"]:
        day_date = date.fromisoformat(day["date"])
        sessions.append(
            {
                **day,
                "days_left": (day_date - today).days,
            }
        )
    milestones = []
    for item in EXAM["milestones"]:
        when = date.fromisoformat(item["date"])
        milestones.append({**item, "days_left": (when - today).days})
    return {
        "label": EXAM["label"],
        "source": EXAM["source"],
        "source_url": EXAM["source_url"],
        "start": EXAM["start"],
        "end": EXAM["end"],
        "today": today.isoformat(),
        "phase": phase,
        "days_left": days_left,
        "sessions": sessions,
        "milestones": milestones,
        "rules": list(EXAM["rules"]),
        "kit": list(EXAM["kit"]),
    }


def seed_community(db: Session) -> None:
    author_id = settings.default_user_id
    if db.get(User, author_id) is None:
        return
    existing_books = {
        row.seed_key: row
        for row in db.query(ReferenceBook).filter(ReferenceBook.seed_key.isnot(None))
    }
    for item in SEED_BOOKS:
        row = existing_books.get(str(item["seed_key"]))
        if row is not None:
            row.title = str(item["title"])
            row.publisher = str(item["publisher"])
            row.stage = str(item["stage"])
            row.blurb = str(item["blurb"])
            continue
        db.add(
            ReferenceBook(
                seed_key=str(item["seed_key"]),
                subject=str(item["subject"]),
                title=str(item["title"]),
                publisher=str(item["publisher"]),
                stage=str(item["stage"]),
                blurb=str(item["blurb"]),
                guide_order=int(item["guide_order"]),
                created_by=None,
            )
        )
    existing_posts = {
        row.seed_key: row
        for row in db.query(CommunityPost).filter(CommunityPost.seed_key.isnot(None))
    }
    for item in SEED_POSTS:
        old = existing_posts.get(str(item["seed_key"]))
        if old is not None:
            old.title = str(item["title"])
            old.body = str(item["body"])
            continue
        db.add(
            CommunityPost(
                seed_key=str(item["seed_key"]),
                author_id=author_id,
                kind=str(item["kind"]),
                board=str(item["board"]),
                title=str(item["title"]),
                body=str(item["body"]),
                cohort=str(item.get("cohort") or ""),
                highlight=str(item.get("highlight") or ""),
                editorial=True,
            )
        )
    db.commit()
    from app.community.threads_seed import seed_threads

    seed_threads(db)
    from app.community.cohort import seed_challenges

    seed_challenges(db)


def _vote_map(db: Session) -> dict[int, tuple[float, int]]:
    cached = db.info.get("vote_map")
    if cached is not None:
        return cached
    query = db.query(
        BookVote.book_id,
        func.avg(BookVote.score),
        func.count(BookVote.id),
    )
    seeded = demo_user_ids(db)
    if seeded:
        query = query.filter(~BookVote.user_id.in_(seeded))
    rows = query.group_by(BookVote.book_id)
    stats = {book_id: (float(avg or 0), int(count or 0)) for book_id, avg, count in rows}
    db.info["vote_map"] = stats
    return stats


def _shopee_url(book: ReferenceBook) -> str:
    keyword = " ".join(part for part in (book.title, book.publisher) if part)
    return f"https://shopee.tw/search?keyword={quote(keyword)}"


def _book_out(
    book: ReferenceBook,
    stats: tuple[float, int],
    my_score: int | None,
) -> dict:
    avg, count = stats
    rec = rec_for(book.seed_key)
    out = {
        "id": book.id,
        "subject": book.subject,
        "title": book.title,
        "publisher": book.publisher,
        "stage": book.stage,
        "blurb": book.blurb,
        "palette": book.palette or _palette_for(book.subject),
        "audience": book.audience or "",
        "cover": _cover_for(book),
        "sold": SOLD.get(book.seed_key or ""),
        "shop_url": _shopee_url(book),
        "average": round(avg, 2) if count else None,
        "votes": count,
        "my_score": my_score,
        "created_at": _iso(book.created_at),
        "rec_stars": rec.get("stars") if rec else None,
        "rec_avoid": bool(rec.get("avoid")) if rec else False,
        "rec_label": str(rec.get("label") or "") if rec else "",
        "rec_blurb": str(rec.get("blurb") or "") if rec else "",
        "rec_source": str(rec.get("source") or "") if rec else "",
        "rec_source_url": str(rec.get("source_url") or "") if rec else "",
        "rec_year": rec.get("year") if rec else None,
        "rec_order": int(rec.get("order") or 0) if rec else 0,
    }
    return out


def list_books(db: Session, subject: str | None, viewer_id: int | None) -> list[dict]:
    cache_key = f"books:{subject or ''}"
    if viewer_id is None:
        cached = cache_get(cache_key)
        if cached is not None:
            return cached
    query = db.query(ReferenceBook)
    if subject:
        _require_choice(subject, SUBJECTS, "科目")
        query = query.filter(ReferenceBook.subject == subject)
    books = query.all()
    stats = _vote_map(db)
    mine: dict[int, int] = {}
    if viewer_id is not None and books:
        rows = (
            db.query(BookVote.book_id, BookVote.score)
            .filter(
                BookVote.user_id == viewer_id,
                BookVote.book_id.in_([book.id for book in books]),
            )
            .all()
        )
        mine = {book_id: score for book_id, score in rows}
    subject_rank = {name: index for index, name in enumerate(SUBJECTS)}
    books.sort(key=lambda book: _expert_sort_key(book, stats, subject_rank))
    payload = [_book_out(book, stats.get(book.id, (0.0, 0)), mine.get(book.id)) for book in books]
    if viewer_id is None:
        cache_set(cache_key, payload)
    return payload


def get_book(db: Session, book_id: int, viewer_id: int | None) -> dict:
    book = db.get(ReferenceBook, book_id)
    if book is None:
        raise HTTPException(status_code=404, detail="找不到這本書")
    stats = _vote_map(db).get(book.id, (0.0, 0))
    mine = None
    if viewer_id is not None:
        vote = (
            db.query(BookVote)
            .filter(BookVote.book_id == book.id, BookVote.user_id == viewer_id)
            .one_or_none()
        )
        mine = vote.score if vote else None
    return _book_out(book, stats, mine)


def _expert_sort_key(
    book: ReferenceBook,
    stats: dict[int, tuple[float, int]],
    subject_rank: dict[str, int],
) -> tuple:
    rec = rec_for(book.seed_key)
    avoid = 1 if rec and rec.get("avoid") else 0
    stars = float(rec["stars"]) if rec and rec.get("stars") else 0.0
    order = int(rec.get("order") or 9999) if rec else 9999
    avg, votes = stats.get(book.id, (0.0, 0))
    sold = SOLD.get(book.seed_key or "") or 0
    return (
        avoid,
        -stars,
        subject_rank.get(book.subject, 99),
        order,
        -votes,
        -avg,
        -sold,
        book.guide_order,
        book.title,
    )


def create_book(
    db: Session,
    user: User,
    *,
    subject: str,
    title: str,
    publisher: str,
    stage: str,
    blurb: str,
) -> dict:
    subject = _require_choice(subject, SUBJECTS, "科目")
    stage = _require_choice(stage, STAGES, "類型")
    title = _line(title, limit=80, empty="請填書名")
    publisher = _optional_line(publisher, limit=40)
    blurb = _optional_line(blurb, limit=240)
    exists = (
        db.query(ReferenceBook)
        .filter(ReferenceBook.subject == subject, ReferenceBook.title == title)
        .one_or_none()
    )
    if exists is not None:
        raise HTTPException(status_code=409, detail="這個科目已經有同一本書")
    book = ReferenceBook(
        subject=subject,
        title=title,
        publisher=publisher,
        stage=stage,
        blurb=blurb,
        guide_order=500,
        created_by=user.id,
        created_at=utcnow(),
    )
    db.add(book)
    db.commit()
    db.refresh(book)
    return _book_out(book, (0.0, 0), None)


def vote_book(db: Session, user: User, book_id: int, score: int) -> dict:
    if score < 1 or score > 5:
        raise HTTPException(status_code=400, detail="請給 1 到 5 分")
    book = db.get(ReferenceBook, book_id)
    if book is None:
        raise HTTPException(status_code=404, detail="找不到這本書")
    vote = (
        db.query(BookVote)
        .filter(BookVote.book_id == book.id, BookVote.user_id == user.id)
        .one_or_none()
    )
    if vote is None:
        vote = BookVote(book_id=book.id, user_id=user.id, score=score, updated_at=utcnow())
        db.add(vote)
    else:
        vote.score = score
        vote.updated_at = utcnow()
    db.commit()
    stats = _vote_map(db).get(book.id, (float(score), 1))
    return _book_out(book, stats, score)


COVER_CACHE = "20261230a"

_COVER_BY_TITLE: dict[str, str] = {}
_COVER_PREFIXES: list[tuple[str, str]] = []


def _cover_index() -> None:
    if _COVER_BY_TITLE or _COVER_PREFIXES:
        return
    for item in SEED_BOOKS:
        seed = str(item["seed_key"])
        path = COVERS.get(seed)
        if not path:
            continue
        title = str(item["title"])
        _COVER_BY_TITLE[title] = path
        _COVER_PREFIXES.append((title, path))


def _cover_url(path: str) -> str:
    sep = "&" if "?" in path else "?"
    return f"{path}{sep}v={COVER_CACHE}"


def _cover_for(book: ReferenceBook) -> str | None:
    key = book.seed_key or ""
    if key in COVERS:
        return _cover_url(COVERS[key])
    _cover_index()
    title = book.title or ""
    exact = _COVER_BY_TITLE.get(title)
    if exact:
        return _cover_url(exact)
    prefix = title[:10]
    for known, path in _COVER_PREFIXES:
        if title.startswith(known) or known.startswith(prefix):
            return _cover_url(path)
    return None


def _palette_for(subject: str) -> str:
    return {
        "國文": "ink",
        "英文": "sea",
        "數學A": "night",
        "數學B": "gold",
        "社會": "clay",
        "自然": "pine",
    }.get(subject, "paper")


def _author_name(post: CommunityPost) -> str:
    if post.editorial:
        return "社群整理"
    if post.author is not None:
        return post.author.name
    return "同學"


def _counts(db: Session, post_ids: list[int]) -> tuple[dict[int, int], dict[int, int]]:
    if not post_ids:
        return {}, {}
    likes = {
        int(post_id): int(count)
        for post_id, count in db.query(PostLike.post_id, func.count(PostLike.id))
        .filter(PostLike.post_id.in_(post_ids))
        .group_by(PostLike.post_id)
        .all()
    }
    comments = {
        int(post_id): int(count)
        for post_id, count in db.query(CommunityComment.post_id, func.count(CommunityComment.id))
        .filter(CommunityComment.post_id.in_(post_ids), CommunityComment.hidden.is_(False))
        .group_by(CommunityComment.post_id)
        .all()
    }
    return likes, comments


def _liked_ids(db: Session, post_ids: list[int], viewer_id: int | None) -> set[int]:
    if viewer_id is None or not post_ids:
        return set()
    rows = (
        db.query(PostLike.post_id)
        .filter(PostLike.user_id == viewer_id, PostLike.post_id.in_(post_ids))
        .all()
    )
    return {row[0] for row in rows}


def _profiles(db: Session, user_ids: list[int]) -> dict[int, CommunityProfile]:
    if not user_ids:
        return {}
    rows = db.query(CommunityProfile).filter(CommunityProfile.user_id.in_(user_ids)).all()
    return {row.user_id: row for row in rows}


def _post_out(
    post: CommunityPost,
    *,
    like_count: int,
    comment_count: int,
    liked: bool,
    profile: CommunityProfile | None = None,
    book: dict | None = None,
) -> dict:
    return {
        "id": post.id,
        "kind": post.kind,
        "board": post.board,
        "title": post.title,
        "body": post.body,
        "cohort": post.cohort,
        "highlight": post.highlight,
        "editorial": post.editorial,
        "demo": bool(post.editorial),
        "author_name": _author_name(post),
        "author_id": post.author_id,
        "author_handle": profile.handle if profile is not None else "",
        "author_grade": profile.grade if profile is not None else "",
        "author_city": profile.city if profile is not None else "",
        "author_hue": profile.hue if profile is not None else 200,
        "book_id": post.book_id,
        "book": book,
        "like_count": like_count,
        "comment_count": comment_count,
        "liked": liked,
        "created_at": _iso(post.created_at),
        "anonymous": bool(getattr(post, "anonymous", False)),
        "hashtags": [item for item in (getattr(post, "hashtags", "") or "").split(",") if item],
        "topic": getattr(post, "topic", "") or "",
        "exam_year": getattr(post, "exam_year", "") or "",
        "question_no": getattr(post, "question_no", "") or "",
        "exam_type": getattr(post, "exam_type", "") or "",
        "score": {},
        "hidden": bool(getattr(post, "hidden", False)),
        "group_id": getattr(post, "group_id", None),
        "bookmarked": False,
        "mine": False,
    }


def _books_for(db: Session, posts: list[CommunityPost]) -> dict[int, dict]:
    found: dict[int, ReferenceBook] = {}
    missing: list[int] = []
    for post in posts:
        if not post.book_id:
            continue
        book = post.__dict__.get("book")
        if isinstance(book, ReferenceBook):
            found[book.id] = book
        elif post.book_id not in found:
            missing.append(post.book_id)
    if missing:
        for book in db.query(ReferenceBook).filter(ReferenceBook.id.in_(missing)).all():
            found[book.id] = book
    if not found:
        return {}
    stats = _vote_map(db)
    return {book.id: _book_out(book, stats.get(book.id, (0.0, 0)), None) for book in found.values()}


def _decorate_posts(
    db: Session,
    posts: list[CommunityPost],
    viewer_id: int | None,
    counts: tuple[dict[int, int], dict[int, int]] | None = None,
) -> list[dict]:
    from app.community.cohort import apply_anonymous, bookmarked_ids, parse_score_json

    ids = [post.id for post in posts]
    likes, comments = counts if counts is not None else _counts(db, ids)
    liked = _liked_ids(db, ids, viewer_id)
    saved = bookmarked_ids(db, ids, viewer_id)
    author_ids = list({post.author_id for post in posts})
    profiles = _profiles(db, author_ids)
    authors = {
        post.author_id: post.author
        for post in posts
        if post.__dict__.get("author") is not None
    }
    missing_authors = [author_id for author_id in author_ids if author_id not in authors]
    if missing_authors:
        for row in db.query(User).filter(User.id.in_(missing_authors)).all():
            authors[row.id] = row
    books = _books_for(db, posts)
    out = []
    for post in posts:
        data = _post_out(
            post,
            like_count=likes.get(post.id, 0),
            comment_count=comments.get(post.id, 0),
            liked=post.id in liked,
            profile=profiles.get(post.author_id),
            book=books.get(post.book_id) if post.book_id else None,
        )
        data["score"] = parse_score_json(getattr(post, "score_json", "{}"))
        data["bookmarked"] = post.id in saved
        data["mine"] = viewer_id is not None and post.author_id == viewer_id
        data["demo"] = bool(post.editorial) or is_demo_user(authors.get(post.author_id))
        out.append(apply_anonymous(data, post, viewer_id))
    return out


def _load_posts(query, *, limit: int) -> tuple[list[CommunityPost], dict[int, int], dict[int, int]]:
    like_count_col = (
        select(func.count(PostLike.id))
        .where(PostLike.post_id == CommunityPost.id)
        .correlate(CommunityPost)
        .scalar_subquery()
    )
    comment_count_col = (
        select(func.count(CommunityComment.id))
        .where(
            CommunityComment.post_id == CommunityPost.id,
            CommunityComment.hidden.is_(False),
        )
        .correlate(CommunityPost)
        .scalar_subquery()
    )
    rows = (
        query.options(
            joinedload(CommunityPost.author),
            joinedload(CommunityPost.book),
        )
        .add_columns(like_count_col, comment_count_col)
        .order_by(CommunityPost.created_at.desc(), CommunityPost.id.desc())
        .limit(limit)
        .all()
    )
    posts = [row[0] for row in rows]
    likes = {row[0].id: int(row[1] or 0) for row in rows}
    comments = {row[0].id: int(row[2] or 0) for row in rows}
    return posts, likes, comments


def list_posts(
    db: Session,
    *,
    kind: str | None,
    board: str | None,
    viewer_id: int | None,
    limit: int = 80,
    q: str | None = None,
    author: str | None = None,
    book_id: int | None = None,
    topic: str | None = None,
    hashtag: str | None = None,
    exam_year: str | None = None,
    question_no: str | None = None,
    exam_type: str | None = None,
    anonymous: bool | None = None,
    group_id: int | None = None,
    sort: str | None = None,
    ids: str | None = None,
) -> list[dict]:
    from app.community.catalog import POST_TOPICS

    query = db.query(CommunityPost).filter(CommunityPost.hidden.is_(False))
    if ids is not None:
        wanted = [int(part) for part in ids.split(",")[:limit] if part.strip().isascii() and part.strip().isdigit() and len(part.strip()) <= 9]
        if not wanted:
            return []
        query = query.filter(CommunityPost.id.in_(wanted))
    if kind:
        query = query.filter(CommunityPost.kind == _require_choice(kind, POST_KINDS, "類型"))
    if board:
        query = query.filter(CommunityPost.board == _require_choice(board, BOARDS, "看板"))
    if topic:
        query = query.filter(CommunityPost.topic == _require_choice(topic, POST_TOPICS, "主題"))
    if book_id:
        query = query.filter(CommunityPost.book_id == book_id)
    if exam_year:
        query = query.filter(CommunityPost.exam_year == exam_year.strip())
    if question_no:
        query = query.filter(CommunityPost.question_no == question_no.strip())
    if exam_type:
        query = query.filter(CommunityPost.exam_type == exam_type.strip())
    if anonymous is True:
        query = query.filter(CommunityPost.anonymous.is_(True))
    if group_id:
        query = query.filter(CommunityPost.group_id == group_id)
    if hashtag:
        tag = hashtag.strip().lstrip("#")
        query = query.filter(CommunityPost.hashtags.like(f"%{tag}%"))
    if author:
        profile = db.query(CommunityProfile).filter(CommunityProfile.handle == author).one_or_none()
        if profile is None:
            return []
        query = query.filter(CommunityPost.author_id == profile.user_id)
        query = query.filter(CommunityPost.anonymous.is_(False))
    text = (q or "").strip()
    if text:
        like = f"%{text}%"
        query = query.filter(or_(CommunityPost.title.like(like), CommunityPost.body.like(like), CommunityPost.hashtags.like(like)))
    cache_key = (
        f"posts:{kind or ''}:{board or ''}:{q or ''}:{author or ''}:{book_id or ''}:"
        f"{topic or ''}:{hashtag or ''}:{exam_year or ''}:{question_no or ''}:"
        f"{exam_type or ''}:{anonymous}:{group_id or ''}:{sort or ''}:{ids or ''}:{limit}"
    )
    if viewer_id is None:
        cached = cache_get(cache_key)
        if cached is not None:
            return cached
    posts, likes, comments = _load_posts(query, limit=limit)
    decorated = _decorate_posts(db, posts, viewer_id, counts=(likes, comments))
    if sort == "hot":
        decorated.sort(key=lambda item: (item["like_count"] + item["comment_count"], item["created_at"] or ""), reverse=True)
    if viewer_id is None:
        cache_set(cache_key, decorated)
    return decorated


def list_my_posts(db: Session, user: User, limit: int = 200) -> list[dict]:
    query = db.query(CommunityPost).filter(
        CommunityPost.author_id == user.id, CommunityPost.hidden.is_(False)
    )
    posts, likes, comments = _load_posts(query, limit=limit)
    return _decorate_posts(db, posts, user.id, counts=(likes, comments))


def get_profile(db: Session, handle: str) -> dict:
    profile = db.query(CommunityProfile).filter(CommunityProfile.handle == handle.strip()).one_or_none()
    if profile is None:
        raise HTTPException(status_code=404, detail="找不到這個人")
    user = db.query(User).filter(User.id == profile.user_id).one()
    post_count = (
        db.query(CommunityPost)
        .filter(
            CommunityPost.author_id == profile.user_id,
            CommunityPost.anonymous.is_(False),
            CommunityPost.hidden.is_(False),
        )
        .count()
    )
    return {
        "handle": profile.handle,
        "name": user.name,
        "grade": profile.grade,
        "city": profile.city,
        "bio": profile.bio,
        "hue": profile.hue,
        "post_count": post_count,
        "demo": is_demo_user(user),
    }


def create_post(
    db: Session,
    user: User,
    *,
    kind: str,
    board: str,
    title: str,
    body: str,
    cohort: str,
    highlight: str,
    book_id: int | None = None,
    anonymous: bool = False,
    hashtags: str = "",
    topic: str = "",
    exam_year: str = "",
    question_no: str = "",
    exam_type: str = "",
    score: dict | None = None,
    group_id: int | None = None,
) -> dict:
    from app.community.catalog import EXAM_TYPES, POST_TOPICS
    from app.community.cohort import ensure_profile, normalize_hashtags, parse_score_json
    import json

    kind = _require_choice(kind, POST_KINDS, "類型")
    board = _require_choice(board, BOARDS, "看板")
    topic = _require_choice(topic or "", POST_TOPICS, "主題")
    if exam_type:
        _require_choice(exam_type, EXAM_TYPES, "題型")
    attached = None
    if book_id is not None:
        attached = db.get(ReferenceBook, book_id)
        if attached is None:
            raise HTTPException(status_code=404, detail="找不到這本書")
    if group_id is not None:
        from app.models import StudyGroup, StudyGroupMember

        group = db.get(StudyGroup, group_id)
        if group is None:
            raise HTTPException(status_code=404, detail="找不到這個讀書會")
        member = (
            db.query(StudyGroupMember)
            .filter(StudyGroupMember.group_id == group_id, StudyGroupMember.user_id == user.id)
            .one_or_none()
        )
        if member is None:
            raise HTTPException(status_code=403, detail="加入讀書會後才能在裡面發文")
    profile = ensure_profile(db, user)
    body_text = _plain(body, limit=4000, empty="請填內文")
    score_data = parse_score_json(score or {})
    if topic == "成績" and not score_data:
        raise HTTPException(status_code=400, detail="分享成績時請至少填一科分數")
    post = CommunityPost(
        author_id=user.id,
        kind=kind,
        board=board,
        title=_line(title, limit=80, empty="請填標題"),
        body=body_text,
        cohort=_optional_line(cohort, limit=20),
        highlight=_optional_line(highlight, limit=40),
        book_id=attached.id if attached is not None else None,
        editorial=False,
        anonymous=bool(anonymous or topic in {"成績", "匿名"}),
        hashtags=normalize_hashtags(hashtags, body_text),
        topic=topic,
        exam_year=_optional_line(exam_year, limit=8),
        question_no=_optional_line(question_no, limit=20),
        exam_type=exam_type or "",
        score_json=json.dumps(score_data, ensure_ascii=False),
        hidden=False,
        group_id=group_id,
        created_at=utcnow(),
        updated_at=utcnow(),
    )
    db.add(post)
    db.commit()
    db.refresh(post)
    return _decorate_posts(db, [post], user.id)[0]


def get_post(db: Session, post_id: int, viewer_id: int | None) -> dict:
    post = db.get(CommunityPost, post_id)
    if post is None or (getattr(post, "hidden", False) and post.author_id != viewer_id):
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    decorated = _decorate_posts(db, [post], viewer_id)
    data = decorated[0]
    comment_rows = (
        db.query(CommunityComment)
        .filter(CommunityComment.post_id == post.id, CommunityComment.hidden.is_(False))
        .order_by(CommunityComment.created_at.asc(), CommunityComment.id.asc())
        .all()
    )
    from app.community.cohort import comment_out

    data["comments"] = [comment_out(db, row, viewer_id) for row in comment_rows]
    data["comment_count"] = len(comment_rows)
    return data


def _auto_title(body: str) -> str:
    return " ".join(body.strip().split("\n")[0][:40].split())


def update_post(db: Session, user: User, post_id: int, changes: dict) -> dict:
    import json

    from app.community.catalog import EXAM_TYPES
    from app.community.cohort import normalize_hashtags, parse_score_json

    post = db.get(CommunityPost, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    if post.editorial or post.author_id != user.id:
        raise HTTPException(status_code=403, detail="只能編輯自己的文章")
    if post.hidden:
        raise HTTPException(status_code=403, detail="這篇文章已被隱藏，無法編輯")

    given = {key: value for key, value in changes.items() if value is not None}
    updates: dict = {}
    if "kind" in given:
        updates["kind"] = _require_choice(given["kind"], POST_KINDS, "類型")
    if "board" in given:
        updates["board"] = _require_choice(given["board"], BOARDS, "看板")
    body_text = _plain(given["body"], limit=4000, empty="請填內文") if "body" in given else post.body
    updates["body"] = body_text
    if "title" in given:
        updates["title"] = _line(given["title"], limit=80, empty="請填標題")
    elif body_text != post.body and post.title == _auto_title(post.body):
        updates["title"] = _auto_title(body_text)
    if "hashtags" in given:
        updates["hashtags"] = normalize_hashtags(given["hashtags"], body_text)
    elif body_text != post.body:
        updates["hashtags"] = normalize_hashtags(post.hashtags or "", body_text)
    for key, limit in (("highlight", 40), ("exam_year", 8), ("question_no", 20)):
        if key in given:
            updates[key] = _optional_line(given[key], limit=limit)
    if "exam_type" in given:
        updates["exam_type"] = _require_choice(given["exam_type"], EXAM_TYPES, "題型")
    if "book_id" in changes:
        book_id = changes["book_id"]
        if book_id is not None and db.get(ReferenceBook, book_id) is None:
            raise HTTPException(status_code=404, detail="找不到這本書")
        updates["book_id"] = book_id
    if "score" in given:
        score_data = parse_score_json(given["score"])
        if post.topic == "成績" and not score_data:
            raise HTTPException(status_code=400, detail="分享成績時請至少填一科分數")
        if score_data != parse_score_json(post.score_json):
            updates["score_json"] = json.dumps(score_data, ensure_ascii=False)

    changed = {key: value for key, value in updates.items() if (getattr(post, key) or "") != (value or "")}
    if changed:
        for key, value in changed.items():
            setattr(post, key, value)
        post.edited_at = utcnow()
        db.commit()
        db.refresh(post)
    return _decorate_posts(db, [post], user.id)[0]


def _drop_reports(db: Session, target_type: str, target_ids: list[int]) -> None:
    # SQLite can reuse ids, so stale reports must not follow a new item.
    from app.models import CommunityReport

    if target_ids:
        db.query(CommunityReport).filter(
            CommunityReport.target_type == target_type, CommunityReport.target_id.in_(target_ids)
        ).delete(synchronize_session=False)


def delete_post(db: Session, user: User, post_id: int) -> None:
    from app.models import CommunityBookmark

    post = db.get(CommunityPost, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    if post.editorial or post.author_id != user.id:
        raise HTTPException(status_code=403, detail="只能刪除自己的文章")
    db.query(CommunityBookmark).filter(CommunityBookmark.post_id == post.id).delete(synchronize_session=False)
    _drop_reports(db, "post", [post.id])
    _drop_reports(db, "comment", [comment.id for comment in post.comments])
    db.delete(post)
    db.commit()


def add_comment(
    db: Session,
    user: User,
    post_id: int,
    body: str,
    *,
    parent_id: int | None = None,
    anonymous: bool = False,
) -> dict:
    from app.community.cohort import comment_out, ensure_profile

    post = db.get(CommunityPost, post_id)
    if post is None or getattr(post, "hidden", False):
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    if parent_id is not None:
        parent = db.get(CommunityComment, parent_id)
        if parent is None or parent.post_id != post.id:
            raise HTTPException(status_code=400, detail="找不到要回覆的留言")
    ensure_profile(db, user)
    comment = CommunityComment(
        post_id=post.id,
        author_id=user.id,
        body=_plain(body, limit=1000, empty="請填留言"),
        parent_id=parent_id,
        anonymous=bool(anonymous or getattr(post, "anonymous", False)),
        hidden=False,
        created_at=utcnow(),
    )
    db.add(comment)
    db.commit()
    db.refresh(comment)
    return comment_out(db, comment, user.id)


def delete_comment(db: Session, user: User, comment_id: int) -> None:
    comment = db.get(CommunityComment, comment_id)
    if comment is None:
        raise HTTPException(status_code=404, detail="找不到這則留言")
    if comment.author_id != user.id:
        raise HTTPException(status_code=403, detail="只能刪除自己的留言")
    # Keep other people's replies when the comment they answered is removed.
    db.query(CommunityComment).filter(CommunityComment.parent_id == comment.id).update(
        {CommunityComment.parent_id: comment.parent_id}, synchronize_session=False
    )
    _drop_reports(db, "comment", [comment.id])
    db.delete(comment)
    db.commit()


def toggle_like(db: Session, user: User, post_id: int) -> dict:
    post = db.get(CommunityPost, post_id)
    if post is None:
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    like = (
        db.query(PostLike)
        .filter(PostLike.post_id == post.id, PostLike.user_id == user.id)
        .one_or_none()
    )
    liked = like is None
    if like is None:
        db.add(PostLike(post_id=post.id, user_id=user.id, created_at=utcnow()))
    else:
        db.delete(like)
    db.commit()
    count = db.query(func.count(PostLike.id)).filter(PostLike.post_id == post.id).scalar()
    return {"liked": liked, "like_count": int(count)}


def _task_out(task: StudyTask) -> dict:
    return {
        "id": task.id,
        "subject": task.subject,
        "title": task.title,
        "due_on": task.due_on.isoformat() if task.due_on else None,
        "done": task.done,
        "created_at": _iso(task.created_at),
    }


def list_tasks(db: Session, user_id: int) -> list[dict]:
    tasks = (
        db.query(StudyTask)
        .filter(StudyTask.user_id == user_id)
        .order_by(StudyTask.done.asc(), StudyTask.due_on.asc(), StudyTask.id.asc())
        .all()
    )
    return [_task_out(task) for task in tasks]


def create_task(
    db: Session,
    user_id: int,
    *,
    subject: str,
    title: str,
    due_on: date | None,
) -> dict:
    if subject:
        _require_choice(subject, BOARDS, "科目")
    task = StudyTask(
        user_id=user_id,
        subject=subject,
        title=_line(title, limit=120, empty="請填計畫內容"),
        due_on=due_on,
        done=False,
        created_at=utcnow(),
    )
    db.add(task)
    db.commit()
    db.refresh(task)
    return _task_out(task)


def apply_sprint_template(db: Session, user_id: int, today: date | None = None) -> list[dict]:
    today = today or taipei_today()
    exam_start = date.fromisoformat(str(EXAM["start"]))
    existing = {
        row[0]
        for row in db.query(StudyTask.title).filter(StudyTask.user_id == user_id).all()
    }
    created = False
    for index, (subject, title) in enumerate(SPRINT_TASKS):
        if title in existing:
            continue
        due = today + timedelta(days=2 + index * 3)
        if due >= exam_start:
            due = exam_start - timedelta(days=1)
        db.add(
            StudyTask(
                user_id=user_id,
                subject=subject,
                title=title,
                due_on=due,
                done=False,
                created_at=utcnow(),
            )
        )
        created = True
    if created:
        db.commit()
    return list_tasks(db, user_id)


def update_task(
    db: Session,
    user_id: int,
    task_id: int,
    *,
    title: str | None,
    subject: str | None,
    due_on: date | None,
    due_set: bool,
    done: bool | None,
) -> dict:
    task = db.get(StudyTask, task_id)
    if task is None or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="找不到這項計畫")
    if title is not None:
        task.title = _line(title, limit=120, empty="請填計畫內容")
    if subject is not None:
        if subject:
            _require_choice(subject, BOARDS, "科目")
        task.subject = subject
    if due_set:
        task.due_on = due_on
    if done is not None:
        task.done = done
    db.commit()
    db.refresh(task)
    return _task_out(task)


def delete_task(db: Session, user_id: int, task_id: int) -> None:
    task = db.get(StudyTask, task_id)
    if task is None or task.user_id != user_id:
        raise HTTPException(status_code=404, detail="找不到這項計畫")
    db.delete(task)
    db.commit()


def _top_books(db: Session, viewer_id: int | None, limit: int = 5) -> list[dict]:
    books = db.query(ReferenceBook).all()
    stats = _vote_map(db)
    mine: dict[int, int] = {}
    if viewer_id is not None and books:
        rows = (
            db.query(BookVote.book_id, BookVote.score)
            .filter(
                BookVote.user_id == viewer_id,
                BookVote.book_id.in_([book.id for book in books]),
            )
            .all()
        )
        mine = {book_id: score for book_id, score in rows}
    subject_rank = {name: index for index, name in enumerate(SUBJECTS)}
    books.sort(key=lambda book: _expert_sort_key(book, stats, subject_rank))
    return [_book_out(book, stats.get(book.id, (0.0, 0)), mine.get(book.id)) for book in books[:limit]]


def home(db: Session, user_id: int, viewer_id: int | None) -> dict:
    cache_key = f"home:{user_id}:{viewer_id or 0}"
    if viewer_id is None:
        cached = cache_get(cache_key)
        if cached is not None:
            return cached
    books = _top_books(db, viewer_id, 5)
    posts = list_posts(db, kind="board", board=None, viewer_id=viewer_id, limit=4)
    advice = list_posts(db, kind="advice", board=None, viewer_id=viewer_id, limit=3)
    tasks = list_tasks(db, user_id)
    open_tasks = [task for task in tasks if not task["done"]]
    payload = {
        "exam": exam_snapshot(),
        "subjects": list(SUBJECTS),
        "boards": list(BOARDS),
        "stages": list(STAGES),
        "top_books": books,
        "latest_posts": posts,
        "latest_advice": advice,
        "plan_open_count": len(open_tasks),
        "plan_preview": open_tasks[:4],
    }
    if viewer_id is None:
        cache_set(cache_key, payload)
    return payload

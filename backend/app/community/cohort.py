"""Cohort platform features that sit beside the original community APIs."""

from __future__ import annotations

import asyncio
import json
import re
import time
from datetime import date, datetime, timedelta

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.community.catalog import (
    BOARDS,
    CHALLENGE_SUBJECTS,
    EXAM_TYPES,
    POST_TOPICS,
    RESOURCE_KINDS,
    STAGES,
    SUBJECTS,
)
from app.community.challenge_seed import CHALLENGE_ITEMS
from app.community.service import (
    _iso,
    _line,
    _optional_line,
    _plain,
    _profiles,
    _require_choice,
    exam_snapshot,
    list_posts,
    taipei_today,
)
from app.models import (
    ArenaProblem,
    ArenaSolution,
    BookReview,
    ChallengeAttempt,
    ChallengeItem,
    CommunityBookmark,
    CommunityComment,
    CommunityPoll,
    CommunityPollOption,
    CommunityPollVote,
    CommunityPost,
    CommunityProfile,
    CommunityReport,
    PostLike,
    ReferenceBook,
    ResourceItem,
    StudyGroup,
    StudyGroupMember,
    StudyTask,
    User,
    utcnow,
)

HASHTAG_RE = re.compile(r"#([^\s#]{1,20})")
REPORT_HIDE_AT = 3


def ensure_profile(db: Session, user: User) -> CommunityProfile:
    profile = db.query(CommunityProfile).filter(CommunityProfile.user_id == user.id).one_or_none()
    if profile is not None:
        return profile
    handle = f"u{user.id}"
    taken = db.query(CommunityProfile).filter(CommunityProfile.handle == handle).one_or_none()
    if taken is not None:
        handle = f"u{user.id}x"
    profile = CommunityProfile(
        user_id=user.id,
        handle=handle,
        grade="",
        city="",
        bio="",
        hue=180 + (user.id * 37) % 160,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return profile


def normalize_hashtags(raw: str, body: str = "") -> str:
    found = [item.strip() for item in (raw or "").replace("，", ",").split(",") if item.strip()]
    found.extend(HASHTAG_RE.findall(body or ""))
    clean: list[str] = []
    for item in found:
        tag = item.lstrip("#").strip()
        if tag and tag not in clean:
            clean.append(tag[:20])
        if len(clean) >= 8:
            break
    return ",".join(clean)


def parse_score_json(raw: str | dict | None) -> dict:
    if isinstance(raw, dict):
        data = raw
    else:
        try:
            data = json.loads(raw or "{}")
        except json.JSONDecodeError:
            data = {}
    if not isinstance(data, dict):
        return {}
    out: dict[str, float] = {}
    for key, value in data.items():
        if key not in SUBJECTS and key not in {"總級分"}:
            continue
        try:
            number = float(value)
        except (TypeError, ValueError):
            continue
        if 0 <= number <= 75:
            out[str(key)] = number
    return out


def countdown_stage(exam: dict | None = None) -> dict:
    exam = exam or exam_snapshot()
    days = int(exam["days_left"])
    phase = exam["phase"]
    if phase == "after":
        stage, label = "after", "考後整理"
    elif phase == "during":
        stage, label = "during", "考試進行中"
    elif days <= 3:
        stage, label = "d3", "考前三天"
    elif days <= 7:
        stage, label = "d7", "考前一週"
    elif days <= 14:
        stage, label = "d14", "考前兩週"
    elif days <= 30:
        stage, label = "d30", "考前一個月"
    else:
        stage, label = "early", "長期準備"
    return {
        "stage": stage,
        "label": label,
        "days_left": days,
        "phase": phase,
        "exam": exam,
    }


def seed_challenges(db: Session) -> None:
    existing = {row[0] for row in db.query(ChallengeItem.seed_key).all()}
    added = False
    for item in CHALLENGE_ITEMS:
        if item["seed_key"] in existing:
            continue
        db.add(
            ChallengeItem(
                seed_key=item["seed_key"],
                subject=item["subject"],
                prompt=item["prompt"],
                answer=item["answer"],
                explanation=item["explanation"],
                source="Axiom 自編練習",
            )
        )
        added = True
    if added:
        db.commit()


def _norm_answer(value: str) -> str:
    return "".join((value or "").strip().lower().split())


def _author_public(user: User | None, profile: CommunityProfile | None, anonymous: bool, viewer_id: int | None) -> dict:
    mine = bool(user is not None and viewer_id is not None and user.id == viewer_id)
    if anonymous and not mine:
        return {
            "author_name": "匿名同學",
            "author_id": 0,
            "author_handle": "",
            "author_grade": "",
            "author_city": "",
            "author_hue": 210,
            "mine": False,
            "demo": False,
        }
    from app.community.demo import is_demo_user

    return {
        "author_name": user.name if user is not None else "同學",
        "author_id": user.id if user is not None else 0,
        "author_handle": profile.handle if profile is not None else "",
        "author_grade": profile.grade if profile is not None else "",
        "author_city": profile.city if profile is not None else "",
        "author_hue": profile.hue if profile is not None else 200,
        "mine": mine,
        "demo": is_demo_user(user),
    }


def decorate_extra(post: CommunityPost, viewer_id: int | None, bookmarked: bool = False) -> dict:
    score = parse_score_json(getattr(post, "score_json", "{}"))
    tags = [item for item in (getattr(post, "hashtags", "") or "").split(",") if item]
    return {
        "anonymous": bool(getattr(post, "anonymous", False)),
        "hashtags": tags,
        "topic": getattr(post, "topic", "") or "",
        "exam_year": getattr(post, "exam_year", "") or "",
        "question_no": getattr(post, "question_no", "") or "",
        "exam_type": getattr(post, "exam_type", "") or "",
        "score": score,
        "edited_at": _iso(getattr(post, "edited_at", None)),
        "hidden": bool(getattr(post, "hidden", False)),
        "group_id": getattr(post, "group_id", None),
        "bookmarked": bookmarked,
        "mine": viewer_id is not None and post.author_id == viewer_id,
    }


def apply_anonymous(data: dict, post: CommunityPost, viewer_id: int | None) -> dict:
    extra = decorate_extra(post, viewer_id, bool(data.get("bookmarked")))
    data.update(extra)
    if extra["anonymous"] and not extra["mine"]:
        data.update(
            {
                "author_name": "匿名同學",
                "author_id": 0,
                "author_handle": "",
                "author_grade": "",
                "author_city": "",
                "author_hue": 210,
                "demo": False,
            }
        )
    return data


def bookmarked_ids(db: Session, post_ids: list[int], viewer_id: int | None) -> set[int]:
    if viewer_id is None or not post_ids:
        return set()
    rows = (
        db.query(CommunityBookmark.post_id)
        .filter(CommunityBookmark.user_id == viewer_id, CommunityBookmark.post_id.in_(post_ids))
        .all()
    )
    return {row[0] for row in rows}


def toggle_bookmark(db: Session, user: User, post_id: int) -> dict:
    post = db.get(CommunityPost, post_id)
    if post is None or getattr(post, "hidden", False):
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    row = (
        db.query(CommunityBookmark)
        .filter(CommunityBookmark.user_id == user.id, CommunityBookmark.post_id == post_id)
        .one_or_none()
    )
    saved = row is None
    if row is None:
        db.add(CommunityBookmark(user_id=user.id, post_id=post_id, created_at=utcnow()))
    else:
        db.delete(row)
    db.commit()
    return {"bookmarked": saved}


def list_bookmarks(db: Session, user: User) -> list[dict]:
    ids = [
        row[0]
        for row in db.query(CommunityBookmark.post_id)
        .filter(CommunityBookmark.user_id == user.id)
        .order_by(CommunityBookmark.created_at.desc())
        .all()
    ]
    if not ids:
        return []
    posts = db.query(CommunityPost).filter(CommunityPost.id.in_(ids)).all()
    by_id = {post.id: post for post in posts if not getattr(post, "hidden", False)}
    ordered = [by_id[item] for item in ids if item in by_id]
    from app.community.service import _decorate_posts

    return _decorate_posts(db, ordered, user.id)


def report_target(db: Session, user: User, *, target_type: str, target_id: int, reason: str) -> dict:
    if target_type not in {"post", "comment", "resource"}:
        raise HTTPException(status_code=400, detail="請選擇有效的檢舉對象")
    text = _line(reason, limit=120, empty="請填檢舉原因")
    if target_type == "post" and db.get(CommunityPost, target_id) is None:
        raise HTTPException(status_code=404, detail="找不到這篇文章")
    if target_type == "comment" and db.get(CommunityComment, target_id) is None:
        raise HTTPException(status_code=404, detail="找不到這則留言")
    if target_type == "resource" and db.get(ResourceItem, target_id) is None:
        raise HTTPException(status_code=404, detail="找不到這份資源")
    existing = (
        db.query(CommunityReport)
        .filter(
            CommunityReport.user_id == user.id,
            CommunityReport.target_type == target_type,
            CommunityReport.target_id == target_id,
        )
        .one_or_none()
    )
    if existing is None:
        db.add(
            CommunityReport(
                user_id=user.id,
                target_type=target_type,
                target_id=target_id,
                reason=text,
                status="open",
                created_at=utcnow(),
            )
        )
        db.commit()
    count = (
        db.query(func.count(CommunityReport.id))
        .filter(CommunityReport.target_type == target_type, CommunityReport.target_id == target_id)
        .scalar()
    )
    hidden = int(count or 0) >= REPORT_HIDE_AT
    if hidden:
        if target_type == "post":
            post = db.get(CommunityPost, target_id)
            if post is not None:
                post.hidden = True
        elif target_type == "comment":
            comment = db.get(CommunityComment, target_id)
            if comment is not None:
                comment.hidden = True
        elif target_type == "resource":
            item = db.get(ResourceItem, target_id)
            if item is not None:
                item.hidden = True
        db.commit()
    return {"reported": True, "hidden": hidden, "count": int(count or 0)}


def my_profile(db: Session, user: User) -> dict:
    profile = ensure_profile(db, user)
    return {
        "handle": profile.handle,
        "name": user.name,
        "grade": profile.grade,
        "city": profile.city,
        "bio": profile.bio,
        "hue": profile.hue,
        "match_opt_in": bool(profile.match_opt_in),
        "match_subjects": [item for item in (profile.match_subjects or "").split(",") if item],
        "match_slots": [item for item in (profile.match_slots or "").split(",") if item],
        "share_progress": bool(profile.share_progress),
    }


def update_my_profile(
    db: Session,
    user: User,
    *,
    name: str | None = None,
    grade: str | None = None,
    city: str | None = None,
    bio: str | None = None,
    match_opt_in: bool | None = None,
    match_subjects: list[str] | None = None,
    match_slots: list[str] | None = None,
    share_progress: bool | None = None,
) -> dict:
    profile = ensure_profile(db, user)
    if name is not None:
        clean_name = _line(name, limit=40, empty="請填名字")
        if clean_name.replace(" ", "") in {"匿名", "匿名同學"}:
            raise HTTPException(status_code=400, detail="這個名字不能使用，請換一個")
        user.name = clean_name
    if grade is not None:
        profile.grade = _optional_line(grade, limit=20)
    if city is not None:
        profile.city = _optional_line(city, limit=20)
    if bio is not None:
        profile.bio = _optional_line(bio, limit=160)
    if match_opt_in is not None:
        profile.match_opt_in = match_opt_in
    if match_subjects is not None:
        chosen = [_require_choice(item, SUBJECTS, "科目") for item in match_subjects]
        profile.match_subjects = ",".join(dict.fromkeys(chosen))
    if match_slots is not None:
        slots = [_optional_line(item, limit=20) for item in match_slots if item.strip()]
        profile.match_slots = ",".join(slots[:6])
    if share_progress is not None:
        profile.share_progress = share_progress
    db.commit()
    return my_profile(db, user)


def list_matches(db: Session, viewer: User | None) -> list[dict]:
    rows = (
        db.query(CommunityProfile, User)
        .join(User, User.id == CommunityProfile.user_id)
        .filter(CommunityProfile.match_opt_in.is_(True))
        .all()
    )
    out = []
    for profile, user in rows:
        if viewer is not None and user.id == viewer.id:
            continue
        out.append(
            {
                "handle": profile.handle,
                "name": user.name,
                "grade": profile.grade,
                "city": profile.city,
                "hue": profile.hue,
                "subjects": [item for item in (profile.match_subjects or "").split(",") if item],
                "slots": [item for item in (profile.match_slots or "").split(",") if item],
                "bio": profile.bio,
            }
        )
    return out


def list_reviews(db: Session, book_id: int) -> list[dict]:
    book = db.get(ReferenceBook, book_id)
    if book is None:
        raise HTTPException(status_code=404, detail="找不到這本書")
    rows = (
        db.query(BookReview)
        .filter(BookReview.book_id == book_id, BookReview.used.is_(True))
        .order_by(BookReview.updated_at.desc())
        .all()
    )
    profiles = _profiles(db, [row.user_id for row in rows])
    users = {row.id: row for row in db.query(User).filter(User.id.in_([item.user_id for item in rows] or [0])).all()}
    out = []
    for row in rows:
        user = users.get(row.user_id)
        profile = profiles.get(row.user_id)
        out.append(
            {
                "id": row.id,
                "book_id": row.book_id,
                "rating": row.rating,
                "stage": row.stage,
                "body": row.body,
                "used": True,
                "author_name": user.name if user is not None else "同學",
                "author_handle": profile.handle if profile is not None else "",
                "created_at": _iso(row.updated_at or row.created_at),
            }
        )
    return out


def upsert_review(
    db: Session,
    user: User,
    book_id: int,
    *,
    used: bool,
    stage: str,
    rating: int,
    body: str,
) -> dict:
    if not used:
        raise HTTPException(status_code=400, detail="只有實際用過這本書，才能留下使用心得")
    book = db.get(ReferenceBook, book_id)
    if book is None:
        raise HTTPException(status_code=404, detail="找不到這本書")
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="請給 1 到 5 分")
    if stage:
        _require_choice(stage, STAGES, "階段")
    text = _plain(body, limit=800, empty="請寫下你實際怎麼用這本書")
    ensure_profile(db, user)
    row = (
        db.query(BookReview)
        .filter(BookReview.book_id == book_id, BookReview.user_id == user.id)
        .one_or_none()
    )
    if row is None:
        row = BookReview(book_id=book_id, user_id=user.id, created_at=utcnow())
        db.add(row)
    row.used = True
    row.stage = stage
    row.rating = rating
    row.body = text
    row.updated_at = utcnow()
    db.commit()
    return {"saved": True, "reviews": list_reviews(db, book_id)}


def _poll_out(db: Session, poll: CommunityPoll, viewer_id: int | None) -> dict:
    options = (
        db.query(CommunityPollOption)
        .filter(CommunityPollOption.poll_id == poll.id)
        .order_by(CommunityPollOption.position.asc(), CommunityPollOption.id.asc())
        .all()
    )
    counts = {
        int(option_id): int(count)
        for option_id, count in db.query(CommunityPollVote.option_id, func.count(CommunityPollVote.id))
        .filter(CommunityPollVote.poll_id == poll.id)
        .group_by(CommunityPollVote.option_id)
        .all()
    }
    my_vote = None
    if viewer_id is not None:
        vote = (
            db.query(CommunityPollVote)
            .filter(CommunityPollVote.poll_id == poll.id, CommunityPollVote.user_id == viewer_id)
            .one_or_none()
        )
        if vote is not None:
            my_vote = vote.option_id
    total = sum(counts.values())
    return {
        "id": poll.id,
        "question": poll.question,
        "board": poll.board,
        "closed": poll.closed,
        "total": total,
        "my_vote": my_vote,
        "created_at": _iso(poll.created_at),
        "options": [
            {"id": option.id, "label": option.label, "votes": counts.get(option.id, 0)}
            for option in options
        ],
    }


def list_polls(db: Session, viewer_id: int | None) -> list[dict]:
    polls = db.query(CommunityPoll).order_by(CommunityPoll.created_at.desc(), CommunityPoll.id.desc()).limit(40).all()
    return [_poll_out(db, poll, viewer_id) for poll in polls]


def create_poll(db: Session, user: User, *, question: str, board: str, options: list[str]) -> dict:
    ensure_profile(db, user)
    text = _line(question, limit=80, empty="請填投票題目")
    if board:
        _require_choice(board, BOARDS, "看板")
    labels = [_line(item, limit=40, empty="選項不能空白") for item in options if item.strip()]
    if len(labels) < 2 or len(labels) > 4:
        raise HTTPException(status_code=400, detail="投票需要 2 到 4 個選項")
    poll = CommunityPoll(author_id=user.id, question=text, board=board, closed=False, created_at=utcnow())
    db.add(poll)
    db.flush()
    for index, label in enumerate(labels):
        db.add(CommunityPollOption(poll_id=poll.id, label=label, position=index))
    db.commit()
    db.refresh(poll)
    return _poll_out(db, poll, user.id)


def vote_poll(db: Session, user: User, poll_id: int, option_id: int) -> dict:
    poll = db.get(CommunityPoll, poll_id)
    if poll is None:
        raise HTTPException(status_code=404, detail="找不到這則投票")
    if poll.closed:
        raise HTTPException(status_code=400, detail="這則投票已結束")
    option = db.get(CommunityPollOption, option_id)
    if option is None or option.poll_id != poll.id:
        raise HTTPException(status_code=400, detail="請選擇有效選項")
    existing = (
        db.query(CommunityPollVote)
        .filter(CommunityPollVote.poll_id == poll.id, CommunityPollVote.user_id == user.id)
        .one_or_none()
    )
    if existing is None:
        db.add(CommunityPollVote(poll_id=poll.id, option_id=option.id, user_id=user.id, created_at=utcnow()))
    else:
        existing.option_id = option.id
    db.commit()
    return _poll_out(db, poll, user.id)


def _group_out(db: Session, group: StudyGroup, viewer_id: int | None) -> dict:
    members = db.query(func.count(StudyGroupMember.id)).filter(StudyGroupMember.group_id == group.id).scalar()
    joined = False
    if viewer_id is not None:
        joined = (
            db.query(StudyGroupMember)
            .filter(StudyGroupMember.group_id == group.id, StudyGroupMember.user_id == viewer_id)
            .one_or_none()
            is not None
        )
    return {
        "id": group.id,
        "name": group.name,
        "subject": group.subject,
        "blurb": group.blurb,
        "member_count": int(members or 0),
        "joined": joined,
        "owner_id": group.owner_id,
        "created_at": _iso(group.created_at),
    }


def list_groups(db: Session, viewer_id: int | None) -> list[dict]:
    groups = db.query(StudyGroup).order_by(StudyGroup.created_at.desc()).limit(50).all()
    return [_group_out(db, group, viewer_id) for group in groups]


def create_group(db: Session, user: User, *, name: str, subject: str, blurb: str) -> dict:
    ensure_profile(db, user)
    if subject:
        _require_choice(subject, BOARDS, "科目")
    group = StudyGroup(
        owner_id=user.id,
        name=_line(name, limit=40, empty="請填讀書會名稱"),
        subject=subject,
        blurb=_optional_line(blurb, limit=120),
        created_at=utcnow(),
    )
    db.add(group)
    db.flush()
    db.add(StudyGroupMember(group_id=group.id, user_id=user.id, created_at=utcnow()))
    db.commit()
    db.refresh(group)
    return _group_out(db, group, user.id)


def join_group(db: Session, user: User, group_id: int) -> dict:
    group = db.get(StudyGroup, group_id)
    if group is None:
        raise HTTPException(status_code=404, detail="找不到這個讀書會")
    existing = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group.id, StudyGroupMember.user_id == user.id)
        .one_or_none()
    )
    if existing is None:
        db.add(StudyGroupMember(group_id=group.id, user_id=user.id, created_at=utcnow()))
        db.commit()
    return _group_out(db, group, user.id)


def leave_group(db: Session, user: User, group_id: int) -> dict:
    group = db.get(StudyGroup, group_id)
    if group is None:
        raise HTTPException(status_code=404, detail="找不到這個讀書會")
    existing = (
        db.query(StudyGroupMember)
        .filter(StudyGroupMember.group_id == group.id, StudyGroupMember.user_id == user.id)
        .one_or_none()
    )
    if existing is not None:
        db.delete(existing)
        db.commit()
    return _group_out(db, group, user.id)


def _today_items(db: Session, today: date) -> list[ChallengeItem]:
    seed_challenges(db)
    picked: list[ChallengeItem] = []
    for subject in CHALLENGE_SUBJECTS:
        rows = (
            db.query(ChallengeItem)
            .filter(ChallengeItem.subject == subject)
            .order_by(ChallengeItem.id.asc())
            .all()
        )
        if not rows:
            continue
        picked.append(rows[today.toordinal() % len(rows)])
    return picked


def challenge_today(db: Session, user_id: int | None) -> dict:
    today = taipei_today()
    items = _today_items(db, today)
    attempts = {}
    if user_id is not None:
        rows = (
            db.query(ChallengeAttempt)
            .filter(ChallengeAttempt.user_id == user_id, ChallengeAttempt.day == today.isoformat())
            .all()
        )
        attempts = {row.item_id: row for row in rows}
    payload = []
    for item in items:
        attempt = attempts.get(item.id)
        payload.append(
            {
                "id": item.id,
                "subject": item.subject,
                "prompt": item.prompt,
                "source": item.source,
                "answered": attempt is not None,
                "is_correct": attempt.is_correct if attempt is not None else None,
                "explanation": item.explanation if attempt is not None else "",
                "your_answer": attempt.answer if attempt is not None else "",
            }
        )
    stats = challenge_stats(db, user_id) if user_id is not None else None
    return {"day": today.isoformat(), "items": payload, "stats": stats}


def submit_challenge(db: Session, user: User, item_id: int, answer: str) -> dict:
    today = taipei_today()
    item = db.get(ChallengeItem, item_id)
    if item is None:
        raise HTTPException(status_code=404, detail="找不到這題")
    today_ids = {row.id for row in _today_items(db, today)}
    if item.id not in today_ids:
        raise HTTPException(status_code=400, detail="這題不是今天的挑戰")
    existing = (
        db.query(ChallengeAttempt)
        .filter(
            ChallengeAttempt.user_id == user.id,
            ChallengeAttempt.item_id == item.id,
            ChallengeAttempt.day == today.isoformat(),
        )
        .one_or_none()
    )
    if existing is not None:
        raise HTTPException(status_code=400, detail="這題今天已經作答過")
    text = _line(answer, limit=40, empty="請填答案")
    correct = _norm_answer(text) == _norm_answer(item.answer)
    db.add(
        ChallengeAttempt(
            user_id=user.id,
            item_id=item.id,
            day=today.isoformat(),
            answer=text,
            is_correct=correct,
            created_at=utcnow(),
        )
    )
    db.commit()
    return {
        "id": item.id,
        "is_correct": correct,
        "explanation": item.explanation,
        "answer": item.answer,
        "stats": challenge_stats(db, user.id),
    }


def challenge_stats(db: Session, user_id: int) -> dict:
    rows = db.query(ChallengeAttempt).filter(ChallengeAttempt.user_id == user_id).all()
    attempted = len(rows)
    correct = sum(1 for row in rows if row.is_correct)
    days = sorted({row.day for row in rows})
    streak = 0
    cursor = taipei_today()
    dayset = set(days)
    while cursor.isoformat() in dayset:
        streak += 1
        cursor = cursor - timedelta(days=1)
    return {
        "attempted": attempted,
        "correct": correct,
        "accuracy": round(correct / attempted, 3) if attempted else None,
        "streak": streak,
    }


def week_start(today: date | None = None) -> date:
    today = today or taipei_today()
    return today - timedelta(days=today.weekday())


def leaderboard(db: Session) -> dict:
    start = week_start()
    start_dt = datetime(start.year, start.month, start.day)
    scores: dict[int, dict[str, int]] = {}

    def bump(user_id: int, key: str, amount: int) -> None:
        row = scores.setdefault(user_id, {"challenge": 0, "posts": 0, "comments": 0, "plan": 0})
        row[key] += amount

    for user_id, count in (
        db.query(ChallengeAttempt.user_id, func.count(ChallengeAttempt.id))
        .filter(ChallengeAttempt.created_at >= start_dt, ChallengeAttempt.is_correct.is_(True))
        .group_by(ChallengeAttempt.user_id)
        .all()
    ):
        bump(int(user_id), "challenge", int(count) * 3)
    for user_id, count in (
        db.query(CommunityPost.author_id, func.count(CommunityPost.id))
        .filter(CommunityPost.created_at >= start_dt, CommunityPost.editorial.is_(False), CommunityPost.hidden.is_(False))
        .group_by(CommunityPost.author_id)
        .all()
    ):
        bump(int(user_id), "posts", min(int(count), 8))
    for user_id, count in (
        db.query(CommunityComment.author_id, func.count(CommunityComment.id))
        .filter(CommunityComment.created_at >= start_dt, CommunityComment.hidden.is_(False))
        .group_by(CommunityComment.author_id)
        .all()
    ):
        bump(int(user_id), "comments", min(int(count), 12))
    for user_id, count in (
        db.query(StudyTask.user_id, func.count(StudyTask.id))
        .filter(StudyTask.done.is_(True), StudyTask.created_at >= start_dt)
        .group_by(StudyTask.user_id)
        .all()
    ):
        bump(int(user_id), "plan", min(int(count), 10))

    from app.community.demo import demo_user_ids

    seeded = demo_user_ids(db)
    profiles = _profiles(db, list(scores))
    users = {row.id: row for row in db.query(User).filter(User.id.in_(list(scores) or [0])).all()}
    ranked = []
    for user_id, parts in scores.items():
        if user_id in seeded:
            continue
        total = parts["challenge"] + parts["posts"] + parts["comments"] + parts["plan"]
        if total <= 0:
            continue
        user = users.get(user_id)
        profile = profiles.get(user_id)
        ranked.append(
            {
                "user_id": user_id,
                "name": user.name if user is not None else "同學",
                "handle": profile.handle if profile is not None else "",
                "hue": profile.hue if profile is not None else 200,
                "score": total,
                "parts": parts,
            }
        )
    ranked.sort(key=lambda item: (-item["score"], item["name"]))
    return {
        "week_start": start.isoformat(),
        "note": "分數來自真實同學本週答對挑戰、發文、回覆與完成計畫。示範帳號不列入，也不看模擬考或學測成績。",
        "rows": ranked[:20],
    }


def list_arena(db: Session, subject: str | None) -> list[dict]:
    query = db.query(ArenaProblem)
    if subject:
        query = query.filter(ArenaProblem.subject == _require_choice(subject, CHALLENGE_SUBJECTS + SUBJECTS, "科目"))
    rows = query.order_by(ArenaProblem.created_at.desc()).limit(40).all()
    counts = {
        int(problem_id): int(count)
        for problem_id, count in db.query(ArenaSolution.problem_id, func.count(ArenaSolution.id))
        .filter(ArenaSolution.verified.is_(True), ArenaSolution.problem_id.in_([row.id for row in rows] or [0]))
        .group_by(ArenaSolution.problem_id)
        .all()
    }
    return [
        {
            "id": row.id,
            "subject": row.subject,
            "title": row.title,
            "body": row.body,
            "verified_count": counts.get(row.id, 0),
            "created_at": _iso(row.created_at),
        }
        for row in rows
    ]


def create_arena(db: Session, user: User, *, subject: str, title: str, body: str, expected_answer: str) -> dict:
    ensure_profile(db, user)
    subject = _require_choice(subject, tuple(dict.fromkeys(CHALLENGE_SUBJECTS + SUBJECTS)), "科目")
    problem = ArenaProblem(
        author_id=user.id,
        subject=subject,
        title=_line(title, limit=80, empty="請填題目"),
        body=_plain(body, limit=2000, empty="請填題幹"),
        expected_answer=_optional_line(expected_answer, limit=80),
        created_at=utcnow(),
    )
    db.add(problem)
    db.commit()
    db.refresh(problem)
    return get_arena(db, problem.id, user.id)


def get_arena(db: Session, problem_id: int, viewer_id: int | None) -> dict:
    problem = db.get(ArenaProblem, problem_id)
    if problem is None:
        raise HTTPException(status_code=404, detail="找不到這題")
    solutions = (
        db.query(ArenaSolution)
        .filter(ArenaSolution.problem_id == problem.id)
        .order_by(ArenaSolution.created_at.asc())
        .all()
    )
    visible = []
    for row in solutions:
        mine = viewer_id is not None and row.author_id == viewer_id
        owner = viewer_id is not None and problem.author_id == viewer_id
        if not row.verified and not mine and not owner:
            continue
        visible.append(
            {
                "id": row.id,
                "body": row.body,
                "verified": row.verified,
                "mine": mine,
                "created_at": _iso(row.created_at),
            }
        )
    return {
        "id": problem.id,
        "subject": problem.subject,
        "title": problem.title,
        "body": problem.body,
        "author_id": problem.author_id,
        "mine": viewer_id is not None and problem.author_id == viewer_id,
        "created_at": _iso(problem.created_at),
        "solutions": visible,
    }


def add_solution(db: Session, user: User, problem_id: int, body: str) -> dict:
    problem = db.get(ArenaProblem, problem_id)
    if problem is None:
        raise HTTPException(status_code=404, detail="找不到這題")
    text = _plain(body, limit=2000, empty="請填解法")
    verified = False
    if problem.expected_answer and _norm_answer(problem.expected_answer) in _norm_answer(text):
        verified = True
    row = ArenaSolution(
        problem_id=problem.id,
        author_id=user.id,
        body=text,
        verified=verified,
        created_at=utcnow(),
    )
    db.add(row)
    db.commit()
    return get_arena(db, problem.id, user.id)


def verify_solution(db: Session, user: User, solution_id: int) -> dict:
    row = db.get(ArenaSolution, solution_id)
    if row is None:
        raise HTTPException(status_code=404, detail="找不到這則解法")
    problem = db.get(ArenaProblem, row.problem_id)
    if problem is None or problem.author_id != user.id:
        raise HTTPException(status_code=403, detail="只有出題的人可以確認解法")
    row.verified = True
    db.commit()
    return get_arena(db, problem.id, user.id)


def list_resources(db: Session, subject: str | None) -> list[dict]:
    query = db.query(ResourceItem).filter(ResourceItem.hidden.is_(False), ResourceItem.copyright_ok.is_(True))
    if subject:
        query = query.filter(ResourceItem.subject == subject)
    rows = query.order_by(ResourceItem.created_at.desc()).limit(50).all()
    profiles = _profiles(db, [row.author_id for row in rows])
    users = {item.id: item for item in db.query(User).filter(User.id.in_([row.author_id for row in rows] or [0])).all()}
    return [
        {
            "id": row.id,
            "title": row.title,
            "kind": row.kind,
            "subject": row.subject,
            "body": row.body,
            "link": row.link,
            "author_name": users[row.author_id].name if row.author_id in users else "同學",
            "author_handle": profiles[row.author_id].handle if row.author_id in profiles else "",
            "created_at": _iso(row.created_at),
        }
        for row in rows
    ]


def create_resource(
    db: Session,
    user: User,
    *,
    title: str,
    kind: str,
    subject: str,
    body: str,
    link: str,
    copyright_ok: bool,
) -> dict:
    if not copyright_ok:
        raise HTTPException(status_code=400, detail="請確認這份資源是你有權分享的內容")
    ensure_profile(db, user)
    kind = _require_choice(kind, RESOURCE_KINDS, "類型")
    if subject:
        _require_choice(subject, BOARDS, "科目")
    href = _optional_line(link, limit=300)
    if href and not (href.startswith("https://") or href.startswith("http://")):
        raise HTTPException(status_code=400, detail="連結需以 http 開頭")
    row = ResourceItem(
        author_id=user.id,
        title=_line(title, limit=80, empty="請填標題"),
        kind=kind,
        subject=subject,
        body=_plain(body, limit=2000, empty="請說明這份資源怎麼用"),
        link=href,
        copyright_ok=True,
        hidden=False,
        created_at=utcnow(),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return list_resources(db, None)[0]


def trending(db: Session, viewer_id: int | None) -> dict:
    posts = [
        post
        for post in list_posts(db, kind=None, board=None, viewer_id=viewer_id, limit=80)
        if not post.get("demo") and not post.get("editorial")
    ]
    hot = sorted(posts, key=lambda item: (item["like_count"] + item["comment_count"], item["created_at"] or ""), reverse=True)
    tags: dict[str, int] = {}
    for post in posts:
        for tag in post.get("hashtags") or []:
            tags[tag] = tags.get(tag, 0) + 1
    return {
        "posts": [item for item in hot if item["like_count"] + item["comment_count"] > 0][:12],
        "hashtags": [{"tag": tag, "count": count} for tag, count in sorted(tags.items(), key=lambda item: (-item[1], item[0]))[:12]],
        "empty": not posts,
    }


def intel_sources(db: Session, viewer_id: int | None) -> dict:
    posts = [
        post
        for post in list_posts(db, kind=None, board=None, viewer_id=viewer_id, limit=80)
        if not post.get("demo") and not post.get("editorial")
    ]
    sources = [
        {
            "id": post["id"],
            "title": post["title"],
            "board": post["board"],
            "topic": post.get("topic") or "",
            "href": f"/tongjie/p/{post['id']}",
            "excerpt": (post["body"] or "")[:80],
        }
        for post in posts[:12]
    ]
    boards: dict[str, int] = {}
    for post in posts:
        boards[post["board"]] = boards.get(post["board"], 0) + 1
    return {
        "post_count": len(posts),
        "boards": [{"board": name, "count": count} for name, count in sorted(boards.items(), key=lambda item: -item[1])],
        "sources": sources,
        "summary": "",
        "method": "extractive",
        "note": "只根據真實同學的貼文整理。示範討論不列入，沒有真實貼文時不會產生結論。",
    }


_INTEL_TTL_SECONDS = 600.0
_INTEL_TIMEOUT_SECONDS = 8.0
_INTEL_CACHE: dict[str, tuple[float, dict]] = {}
_INTEL_LOCK = asyncio.Lock()


def _intel_cache_key(payload: dict) -> str:
    return ",".join(str(item["id"]) for item in payload["sources"])


def _plain_intel_summary(text: str) -> str:
    cleaned = re.sub(r"\*\*(.+?)\*\*", r"\1", text or "")
    cleaned = re.sub(r"^\s*[\*\-]\s+", "", cleaned, flags=re.M)
    cleaned = cleaned.replace("**", "")
    return cleaned.strip()


def _intel_extractive(payload: dict) -> dict:
    lines = [f"{item['board']}有人提到「{item['title']}」（#{item['id']}）" for item in payload["sources"][:6]]
    payload["summary"] = "目前看得到的討論包括：\n" + "\n".join(lines)
    payload["method"] = "extractive"
    payload.pop("provider", None)
    return payload


def _intel_from_cache(payload: dict, cached: dict) -> dict:
    payload["summary"] = _plain_intel_summary(cached.get("summary") or "")
    payload["method"] = cached.get("method") or "extractive"
    if cached.get("provider"):
        payload["provider"] = cached["provider"]
    else:
        payload.pop("provider", None)
    payload["cached"] = True
    return payload


async def intel_with_ai(db: Session, viewer_id: int | None) -> dict:
    payload = intel_sources(db, viewer_id)
    if not payload["sources"]:
        payload["summary"] = ""
        return payload
    key = _intel_cache_key(payload)
    now = time.monotonic()
    hit = _INTEL_CACHE.get(key)
    if hit and now - hit[0] < _INTEL_TTL_SECONDS:
        return _intel_from_cache(payload, hit[1])

    excerpts = "\n".join(
        f"- [{item['id']}] {item['board']} {item['title']}：{item['excerpt']}" for item in payload["sources"]
    )
    async with _INTEL_LOCK:
        now = time.monotonic()
        hit = _INTEL_CACHE.get(key)
        if hit and now - hit[0] < _INTEL_TTL_SECONDS:
            return _intel_from_cache(payload, hit[1])
        try:
            from app.providers.factory import get_provider
            from app.providers.types import GenerateRequest

            provider = get_provider()
            result = await asyncio.wait_for(
                provider.generate(
                    GenerateRequest(
                        message="請根據下列真實社群貼文，用繁體中文整理同學最近在討論什麼。只能根據這些貼文，不要補充沒出現的升學資訊或分數。每點後面標上貼文編號。請用純文字，不要使用 Markdown 或星號。",
                        context=excerpts,
                        system="你只整理提供的貼文。沒有證據就說資料不足。",
                        purpose="chat",
                    )
                ),
                timeout=_INTEL_TIMEOUT_SECONDS,
            )
            payload["summary"] = _plain_intel_summary(result.content or "")
            payload["method"] = "ai"
            payload["provider"] = str(result.provider)
        except Exception:
            payload = _intel_extractive(payload)
        _INTEL_CACHE[key] = (
            time.monotonic(),
            {
                "summary": payload.get("summary") or "",
                "method": payload.get("method") or "extractive",
                "provider": payload.get("provider"),
            },
        )
        if len(_INTEL_CACHE) > 32:
            oldest = min(_INTEL_CACHE, key=lambda item: _INTEL_CACHE[item][0])
            _INTEL_CACHE.pop(oldest, None)
    return payload


def comment_out(db: Session, comment: CommunityComment, viewer_id: int | None) -> dict:
    profile = db.query(CommunityProfile).filter(CommunityProfile.user_id == comment.author_id).one_or_none()
    user = comment.author
    anonymous = bool(getattr(comment, "anonymous", False))
    public = _author_public(user, profile, anonymous, viewer_id)
    return {
        "id": comment.id,
        "body": comment.body,
        "parent_id": getattr(comment, "parent_id", None),
        "anonymous": anonymous,
        "created_at": _iso(comment.created_at),
        **public,
    }

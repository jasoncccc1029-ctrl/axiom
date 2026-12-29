"""GSAT quiz-battle records and community feedback."""

from __future__ import annotations

import json

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.community.service import _iso, _plain
from app.models import FeedbackNote, QuizMatch, User, utcnow

QUIZ_STAGES = ("國文", "英文", "數學A", "數學B", "社會", "自然", "混合")
FEEDBACK_KINDS = ("意見", "問題", "建議", "其他")


def lobby(db: Session, user_id: int | None) -> dict:
    recent = (
        db.query(QuizMatch)
        .order_by(QuizMatch.created_at.desc())
        .limit(8)
        .all()
    )
    mine = []
    stats = {"played": 0, "won": 0, "best": 0}
    if user_id is not None:
        rows = db.query(QuizMatch).filter(QuizMatch.user_id == user_id).order_by(QuizMatch.created_at.desc()).all()
        stats["played"] = len(rows)
        stats["won"] = sum(1 for row in rows if row.won)
        stats["best"] = max((row.player_score for row in rows), default=0)
        mine = [_match_out(row) for row in rows[:6]]
    return {
        "stages": list(QUIZ_STAGES),
        "note": "Axiom 自編學測練習對戰，不是大考中心試題，也不是知識王官方遊戲。",
        "stats": stats,
        "mine": mine,
        "recent": [_match_out(row) for row in recent],
    }


def save_match(
    db: Session,
    user: User,
    *,
    stage: str,
    player_score: int,
    opponent_score: int,
    opponent_name: str,
    answers: list[dict],
) -> dict:
    stage = _plain(stage, limit=20, empty="請選擇關卡")
    if stage not in QUIZ_STAGES:
        raise HTTPException(status_code=400, detail="沒有這個關卡")
    if player_score < 0 or opponent_score < 0 or player_score > 4000 or opponent_score > 4000:
        raise HTTPException(status_code=400, detail="分數超出範圍")
    name = _plain(opponent_name or "關主", limit=40, empty="對手")
    payload = json.dumps(answers[:12], ensure_ascii=False)
    row = QuizMatch(
        user_id=user.id,
        stage=stage,
        player_score=int(player_score),
        opponent_score=int(opponent_score),
        opponent_name=name,
        won=player_score > opponent_score,
        answers_json=payload,
        created_at=utcnow(),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _match_out(row)


def submit_feedback(
    db: Session,
    user: User,
    *,
    kind: str,
    body: str,
    page: str = "",
    contact: str = "",
) -> dict:
    kind = _plain(kind or "意見", limit=20, empty="請選擇意見類型")
    if kind not in FEEDBACK_KINDS:
        raise HTTPException(status_code=400, detail="請選擇意見類型")
    text = _plain(body, limit=2000, empty="請寫下意見")
    if len(text) < 4:
        raise HTTPException(status_code=400, detail="請寫至少幾個字，我們才知道要看什麼。")
    row = FeedbackNote(
        user_id=user.id,
        kind=kind,
        body=text,
        page=_plain(page, limit=160, empty="頁面") if page.strip() else "",
        contact=_plain(contact, limit=120, empty="聯絡方式") if contact.strip() else "",
        created_at=utcnow(),
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return _feedback_out(row)


def list_my_feedback(db: Session, user_id: int) -> list[dict]:
    rows = (
        db.query(FeedbackNote)
        .filter(FeedbackNote.user_id == user_id)
        .order_by(FeedbackNote.created_at.desc())
        .limit(12)
        .all()
    )
    return [_feedback_out(row) for row in rows]


def _match_out(row: QuizMatch) -> dict:
    user = row.user
    return {
        "id": row.id,
        "stage": row.stage,
        "player_score": row.player_score,
        "opponent_score": row.opponent_score,
        "opponent_name": row.opponent_name,
        "won": row.won,
        "player_name": user.name if user else "同學",
        "created_at": _iso(row.created_at),
    }


def _feedback_out(row: FeedbackNote) -> dict:
    return {
        "id": row.id,
        "kind": row.kind,
        "body": row.body,
        "page": row.page,
        "created_at": _iso(row.created_at),
    }

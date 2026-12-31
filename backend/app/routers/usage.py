"""Visit tracking and owner-only usage summary."""

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.database import get_db
from app.guest import provide_user_id
from app.models import User
from app.usage import list_all_feedback, record_exam_open, record_ping, require_analytics_key, usage_summary

router = APIRouter(prefix="/api/usage", tags=["usage"])


class UsagePingIn(BaseModel):
    visit_id: str = Field(min_length=8, max_length=64)
    path: str = "/"
    event: str = "heartbeat"
    duration_ms: int = 0
    visit_ms: int = 0
    device: str = "computer"
    locale: str = "zh-Hant"
    theme: str = "dark"
    source: str = Field(default="", max_length=200)
    page_view_id: str = Field(default="", max_length=64)


class ExamOpenIn(BaseModel):
    visit_id: str = Field(min_length=8, max_length=64)
    category: str = Field(max_length=24)
    target: str = Field(min_length=1, max_length=400)


@router.post("/ping")
def usage_ping(
    body: UsagePingIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="找不到使用者")
    return record_ping(
        db,
        user,
        visit_id=body.visit_id,
        path=body.path,
        event=body.event,
        duration_ms=body.duration_ms,
        visit_ms=body.visit_ms,
        device=body.device,
        locale=body.locale,
        theme=body.theme,
        source=body.source,
        page_view_id=body.page_view_id,
    )


@router.post("/exam-open")
def usage_exam_open(
    body: ExamOpenIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="找不到使用者")
    return record_exam_open(db, user, visit_id=body.visit_id, category=body.category, target=body.target)


@router.get("/summary")
def usage_owner_summary(
    days: int = 14,
    db: Session = Depends(get_db),
    x_axiom_analytics: str | None = Header(default=None, alias="X-Axiom-Analytics"),
) -> dict:
    require_analytics_key(x_axiom_analytics)
    return usage_summary(db, days=days)


@router.get("/feedback")
def usage_owner_feedback(
    db: Session = Depends(get_db),
    x_axiom_analytics: str | None = Header(default=None, alias="X-Axiom-Analytics"),
) -> list[dict]:
    require_analytics_key(x_axiom_analytics)
    return list_all_feedback(db)

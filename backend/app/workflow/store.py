"""Persistence helpers for workflow runs, artifacts, quota, and delivery."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    WorkflowArtifact,
    WorkflowDelivery,
    WorkflowEvent,
    WorkflowQuotaLedger,
    WorkflowRun,
    WorkflowStep,
    utcnow,
)
from app.workflow.hashing import canonical_json, delivery_key_for, sha256_text


def add_event(
    db: Session,
    run_id: str,
    event_type: str,
    *,
    step_key: str | None = None,
    payload: dict[str, Any] | None = None,
) -> None:
    db.add(
        WorkflowEvent(
            run_id=run_id,
            step_key=step_key,
            event_type=event_type,
            payload_json=canonical_json(payload or {}),
        )
    )


def get_run(db: Session, run_id: str) -> WorkflowRun | None:
    return db.query(WorkflowRun).filter(WorkflowRun.run_id == run_id).one_or_none()


def list_steps(db: Session, run_id: str) -> list[WorkflowStep]:
    return (
        db.query(WorkflowStep)
        .filter(WorkflowStep.run_id == run_id)
        .order_by(WorkflowStep.id.asc())
        .all()
    )


def get_step(db: Session, run_id: str, step_key: str) -> WorkflowStep | None:
    return (
        db.query(WorkflowStep)
        .filter(WorkflowStep.run_id == run_id, WorkflowStep.step_key == step_key)
        .one_or_none()
    )


def insert_artifact_idempotent(
    db: Session,
    *,
    run_id: str,
    step_key: str,
    artifact_key: str,
    kind: str,
    title: str,
    content: dict[str, Any],
    input_hash: str,
) -> WorkflowArtifact:
    existing = (
        db.query(WorkflowArtifact)
        .filter(WorkflowArtifact.artifact_key == artifact_key)
        .one_or_none()
    )
    if existing is not None:
        return existing
    previous = (
        db.query(WorkflowArtifact)
        .filter(
            WorkflowArtifact.run_id == run_id,
            WorkflowArtifact.step_key == step_key,
            WorkflowArtifact.is_current.is_(True),
        )
        .all()
    )
    for item in previous:
        item.is_current = False
    content_text = canonical_json(content)
    row = WorkflowArtifact(
        run_id=run_id,
        step_key=step_key,
        artifact_key=artifact_key,
        kind=kind,
        title=title,
        content_text=content_text,
        checksum=sha256_text(content_text),
        input_hash=input_hash,
        is_current=True,
    )
    try:
        with db.begin_nested():
            db.add(row)
            db.flush()
        return row
    except IntegrityError:
        existing = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.artifact_key == artifact_key)
            .one()
        )
        return existing


def record_quota_idempotent(
    db: Session,
    *,
    quota_key: str,
    user_id: int,
    run_id: str,
    purpose: str = "workflow",
) -> bool:
    """Return True if this call inserted a new ledger row."""
    existing = (
        db.query(WorkflowQuotaLedger)
        .filter(WorkflowQuotaLedger.quota_key == quota_key)
        .one_or_none()
    )
    if existing is not None:
        return False
    try:
        with db.begin_nested():
            db.add(
                WorkflowQuotaLedger(
                    quota_key=quota_key,
                    user_id=user_id,
                    run_id=run_id,
                    purpose=purpose,
                )
            )
            db.flush()
        return True
    except IntegrityError:
        return False


def record_delivery_idempotent(
    db: Session,
    *,
    run_id: str,
    material_id: int | None = None,
) -> WorkflowDelivery:
    delivery_key = delivery_key_for(run_id)
    existing = (
        db.query(WorkflowDelivery)
        .filter(WorkflowDelivery.delivery_key == delivery_key)
        .one_or_none()
    )
    if existing is not None:
        return existing
    row = WorkflowDelivery(
        delivery_key=delivery_key,
        run_id=run_id,
        material_id=material_id,
        status="delivered",
    )
    try:
        with db.begin_nested():
            db.add(row)
            db.flush()
        return row
    except IntegrityError:
        return (
            db.query(WorkflowDelivery)
            .filter(WorkflowDelivery.delivery_key == delivery_key)
            .one()
        )


def parse_json(raw: str | None) -> dict[str, Any]:
    if not raw:
        return {}
    try:
        value = json.loads(raw)
    except json.JSONDecodeError:
        return {}
    return value if isinstance(value, dict) else {}


def touch_run(run: WorkflowRun) -> None:
    run.updated_at = utcnow()

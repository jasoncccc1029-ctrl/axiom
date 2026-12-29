"""P0 workflow HTTP API. Does not change Tutor or Solver routes."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.guest import provide_user_id
from app.models import WorkflowArtifact, WorkflowEvent, WorkflowRun
from app.workflow.engine import WorkflowEngine
from app.workflow.queue import WorkflowQueue
from app.workflow.schemas import (
    WorkflowArtifactOut,
    WorkflowCreateRequest,
    WorkflowEventOut,
    WorkflowRunOut,
    WorkflowStepOut,
    WorkflowTemplateOut,
)
from app.workflow.store import get_run, list_steps
from app.workflow.templates import TEMPLATES, get_template
from app.config import settings
from app.database import SessionLocal, engine

router = APIRouter(prefix="/api/workflows", tags=["workflows"])


def _engine() -> WorkflowEngine:
    from app.workflow.worker import resolve_workflow_provider

    queue = WorkflowQueue(engine, lease_seconds=settings.workflow_lease_seconds)
    return WorkflowEngine(SessionLocal, queue, provider=resolve_workflow_provider())


def _serialize_run(db: Session, run: WorkflowRun) -> WorkflowRunOut:
    steps = [
        WorkflowStepOut(
            step_key=step.step_key,
            role_id=step.role_id,
            status=step.status,
            attempt=step.attempt,
            execution_count=step.execution_count,
            error_message=step.error_message,
        )
        for step in list_steps(db, run.run_id)
    ]
    artifacts = [
        WorkflowArtifactOut(
            id=row.id,
            artifact_key=row.artifact_key,
            step_key=row.step_key,
            kind=row.kind,
            title=row.title,
            checksum=row.checksum,
            content_text=row.content_text,
        )
        for row in (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run.run_id)
            .order_by(WorkflowArtifact.id.asc())
            .all()
        )
    ]
    return WorkflowRunOut(
        run_id=run.run_id,
        template_id=run.template_id,
        goal_text=run.goal_text,
        status=run.status,
        current_step_key=run.current_step_key,
        checkpoint_seq=run.checkpoint_seq,
        progress_done=run.progress_done,
        progress_total=run.progress_total,
        llm_calls_used=run.llm_calls_used,
        error_code=run.error_code,
        error_message=run.error_message,
        steps=steps,
        artifacts=artifacts,
    )


def _owned_run(db: Session, run_id: str, user_id: int) -> WorkflowRun:
    run = get_run(db, run_id)
    if run is None or run.user_id != user_id:
        raise HTTPException(status_code=404, detail="Workflow run not found")
    return run


@router.get("/templates", response_model=list[WorkflowTemplateOut])
def api_workflow_templates() -> list[WorkflowTemplateOut]:
    return [
        WorkflowTemplateOut(
            template_id=template.template_id,
            steps=[step.step_key for step in template.steps],
        )
        for template in TEMPLATES.values()
    ]


@router.post("/", response_model=WorkflowRunOut)
@router.post("", response_model=WorkflowRunOut, include_in_schema=False)
def api_create_workflow(
    payload: WorkflowCreateRequest,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    try:
        get_template(payload.template_id)
    except KeyError as exc:
        raise HTTPException(status_code=400, detail="不支援的 Workflow 模板") from exc
    run = _engine().create_run(
        db,
        user_id=user_id,
        goal=payload.goal,
        template_id=payload.template_id,
        options=payload.options,
    )
    return _serialize_run(db, run)


@router.get("", response_model=list[WorkflowRunOut])
def api_list_workflows(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[WorkflowRunOut]:
    rows = (
        db.query(WorkflowRun)
        .filter(WorkflowRun.user_id == user_id)
        .order_by(WorkflowRun.id.desc())
        .limit(50)
        .all()
    )
    return [_serialize_run(db, row) for row in rows]


@router.get("/{run_id}", response_model=WorkflowRunOut)
def api_get_workflow(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    return _serialize_run(db, _owned_run(db, run_id, user_id))


@router.get("/{run_id}/events", response_model=list[WorkflowEventOut])
def api_workflow_events(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[WorkflowEventOut]:
    _owned_run(db, run_id, user_id)
    rows = (
        db.query(WorkflowEvent)
        .filter(WorkflowEvent.run_id == run_id)
        .order_by(WorkflowEvent.id.asc())
        .all()
    )
    return [
        WorkflowEventOut(
            id=row.id,
            step_key=row.step_key,
            event_type=row.event_type,
            payload_json=row.payload_json,
            created_at=row.created_at.isoformat(),
        )
        for row in rows
    ]


@router.get("/{run_id}/artifacts", response_model=list[WorkflowArtifactOut])
def api_workflow_artifacts(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[WorkflowArtifactOut]:
    run = _owned_run(db, run_id, user_id)
    return _serialize_run(db, run).artifacts


@router.get("/{run_id}/artifacts/{artifact_id}", response_model=WorkflowArtifactOut)
def api_workflow_artifact(
    run_id: str,
    artifact_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowArtifactOut:
    _owned_run(db, run_id, user_id)
    row = db.get(WorkflowArtifact, artifact_id)
    if row is None or row.run_id != run_id:
        raise HTTPException(status_code=404, detail="Artifact not found")
    return WorkflowArtifactOut(
        id=row.id,
        artifact_key=row.artifact_key,
        step_key=row.step_key,
        kind=row.kind,
        title=row.title,
        checksum=row.checksum,
        content_text=row.content_text,
    )


@router.post("/{run_id}/pause", response_model=WorkflowRunOut)
def api_pause_workflow(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    run = _engine().pause(db, _owned_run(db, run_id, user_id))
    return _serialize_run(db, run)


@router.post("/{run_id}/resume", response_model=WorkflowRunOut)
def api_resume_workflow(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    run = _engine().resume(db, _owned_run(db, run_id, user_id))
    return _serialize_run(db, run)


@router.post("/{run_id}/cancel", response_model=WorkflowRunOut)
def api_cancel_workflow(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    run = _engine().cancel(db, _owned_run(db, run_id, user_id))
    return _serialize_run(db, run)


@router.post("/{run_id}/confirm-plan", response_model=WorkflowRunOut)
def api_confirm_plan(
    run_id: str,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> WorkflowRunOut:
    run = _owned_run(db, run_id, user_id)
    if run.status != "waiting_user":
        raise HTTPException(status_code=409, detail="目前沒有待確認的大綱")
    run = _engine().resume(db, run)
    return _serialize_run(db, run)

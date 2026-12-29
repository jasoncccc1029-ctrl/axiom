"""P0 workflow engine tests: queue, idempotency, heartbeat, pause/cancel."""

from __future__ import annotations

import asyncio
import sys
import time
from pathlib import Path

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import sessionmaker

BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_ROOT))

from app.database import Base  # noqa: E402
from app.models import (  # noqa: E402
    User,
    WorkflowArtifact,
    WorkflowDelivery,
    WorkflowQuotaLedger,
    WorkflowStep,
)
from app.workflow.engine import WorkflowEngine  # noqa: E402
from app.workflow.hashing import delivery_key_for  # noqa: E402
from app.workflow.queue import WorkflowQueue  # noqa: E402
from app.workflow.store import (  # noqa: E402
    insert_artifact_idempotent,
    record_delivery_idempotent,
    record_quota_idempotent,
)
from app.workflow.worker import WorkflowWorker  # noqa: E402


def _runtime(tmp_path: Path, *, lease_seconds: int = 8):
    db_path = tmp_path / "workflow.db"
    engine = create_engine(
        f"sqlite:///{db_path.as_posix()}",
        connect_args={"check_same_thread": False},
    )
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    db = Session()
    db.add(User(id=1, name="Student", email="student@axiom.local"))
    db.commit()
    db.close()
    queue = WorkflowQueue(engine, lease_seconds=lease_seconds)
    workflow_engine = WorkflowEngine(Session, queue)
    return engine, Session, queue, workflow_engine


async def _drain(worker: WorkflowWorker, Session, run_id: str, timeout: float = 8.0) -> str:
    deadline = time.time() + timeout
    while time.time() < deadline:
        db = Session()
        try:
            from app.workflow.store import get_run

            run = get_run(db, run_id)
            status = run.status if run is not None else "missing"
        finally:
            db.close()
        if status in {"succeeded", "failed", "cancelled"}:
            return status
        await asyncio.sleep(0.05)
    return "timeout"


@pytest.mark.asyncio
async def test_p0_probe_completes_without_llm(tmp_path):
    engine, Session, queue, workflow_engine = _runtime(tmp_path)
    db = Session()
    run = workflow_engine.create_run(
        db, user_id=1, goal="p0 probe", template_id="p0_probe", options={}
    )
    run_id = run.run_id
    db.close()
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    try:
        status = await _drain(worker, Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        steps = db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        artifacts = db.query(WorkflowArtifact).filter(WorkflowArtifact.run_id == run_id).all()
        deliveries = db.query(WorkflowDelivery).filter(WorkflowDelivery.run_id == run_id).all()
        assert status == "succeeded"
        assert all(step.status == "succeeded" for step in steps)
        assert all(step.execution_count == 1 for step in steps)
        assert len(artifacts) == 6
        assert len({row.artifact_key for row in artifacts}) == 6
        assert len(deliveries) == 1
        assert db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).count() == 6
    finally:
        db.close()
        engine.dispose()


def test_artifact_quota_delivery_unique_constraints(tmp_path):
    engine, Session, queue, workflow_engine = _runtime(tmp_path)
    db = Session()
    run = workflow_engine.create_run(
        db, user_id=1, goal="idempotent", template_id="p0_probe", options={}
    )
    first = insert_artifact_idempotent(
        db,
        run_id=run.run_id,
        step_key="understand",
        artifact_key="same-key",
        kind="understanding",
        title="understand",
        content={"ok": True},
        input_hash="abc",
    )
    second = insert_artifact_idempotent(
        db,
        run_id=run.run_id,
        step_key="understand",
        artifact_key="same-key",
        kind="understanding",
        title="understand",
        content={"ok": True, "again": True},
        input_hash="abc",
    )
    db.commit()
    assert first.id == second.id
    assert db.query(WorkflowArtifact).filter(WorkflowArtifact.artifact_key == "same-key").count() == 1

    assert record_quota_idempotent(db, quota_key="q1", user_id=1, run_id=run.run_id) is True
    assert record_quota_idempotent(db, quota_key="q1", user_id=1, run_id=run.run_id) is False
    db.commit()
    assert db.query(WorkflowQuotaLedger).filter(WorkflowQuotaLedger.quota_key == "q1").count() == 1

    record_delivery_idempotent(db, run_id=run.run_id)
    record_delivery_idempotent(db, run_id=run.run_id)
    db.commit()
    assert (
        db.query(WorkflowDelivery)
        .filter(WorkflowDelivery.delivery_key == delivery_key_for(run.run_id))
        .count()
        == 1
    )

    db.add(
        WorkflowArtifact(
            run_id=run.run_id,
            step_key="understand",
            artifact_key="same-key",
            kind="understanding",
            title="dup",
            content_text="{}",
            checksum="x",
            input_hash="abc",
        )
    )
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()

    db.add(WorkflowQuotaLedger(quota_key="q1", user_id=1, run_id=run.run_id, purpose="workflow"))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()

    db.add(WorkflowDelivery(delivery_key=delivery_key_for(run.run_id), run_id=run.run_id))
    with pytest.raises(IntegrityError):
        db.commit()
    db.rollback()
    db.close()
    engine.dispose()


@pytest.mark.asyncio
async def test_heartbeat_continues_during_threaded_block(tmp_path, monkeypatch):
    engine, Session, queue, workflow_engine = _runtime(tmp_path, lease_seconds=2)
    db = Session()
    run = workflow_engine.create_run(
        db,
        user_id=1,
        goal="heartbeat",
        template_id="p0_probe",
        options={"block_in_thread_ms": 2200, "delay_ms": 0},
    )
    run_id = run.run_id
    db.close()

    monkeypatch.setattr("app.workflow.worker.settings.workflow_heartbeat_seconds", 0.3)
    monkeypatch.setattr("app.workflow.worker.settings.workflow_poll_seconds", 0.1)
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    lease_values: list[str] = []
    try:
        deadline = time.time() + 2.0
        while time.time() < deadline:
            with engine.connect() as connection:
                row = connection.execute(
                    text(
                        "SELECT lease_until FROM workflow_jobs WHERE run_id = :run_id AND status = 'leased'"
                    ),
                    {"run_id": run_id},
                ).first()
            if row and row[0] is not None:
                lease_values.append(str(row[0]))
                if len(set(lease_values)) >= 2:
                    break
            await asyncio.sleep(0.2)
        status = await _drain(worker, Session, run_id, timeout=20)
    finally:
        await worker.stop()
        engine.dispose()
    assert len(set(lease_values)) >= 2
    assert status == "succeeded"


@pytest.mark.asyncio
async def test_pause_resume_and_cancel(tmp_path):
    engine, Session, queue, workflow_engine = _runtime(tmp_path)
    db = Session()
    run = workflow_engine.create_run(
        db,
        user_id=1,
        goal="pause",
        template_id="p0_probe",
        options={"delay_ms": 250},
    )
    run_id = run.run_id
    db.close()
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    try:
        await asyncio.sleep(0.4)
        db = Session()
        from app.workflow.store import get_run

        current = get_run(db, run_id)
        workflow_engine.pause(db, current)
        db.close()
        await asyncio.sleep(0.8)
        db = Session()
        paused = get_run(db, run_id)
        paused_done = paused.progress_done
        assert paused.status == "paused"
        workflow_engine.resume(db, paused)
        db.close()
        status = await _drain(worker, Session, run_id, timeout=12)
        db = Session()
        resumed = get_run(db, run_id)
        db.close()
        assert status == "succeeded"
        assert resumed.progress_done == 6
        assert paused_done < 6
    finally:
        await worker.stop()

    db = Session()
    cancel_run = workflow_engine.create_run(
        db,
        user_id=1,
        goal="cancel",
        template_id="p0_probe",
        options={"delay_ms": 400},
    )
    cancel_id = cancel_run.run_id
    db.close()
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    try:
        await asyncio.sleep(0.3)
        db = Session()
        from app.workflow.store import get_run

        workflow_engine.cancel(db, get_run(db, cancel_id))
        db.close()
        await asyncio.sleep(0.8)
        db = Session()
        cancelled = get_run(db, cancel_id)
        artifacts = db.query(WorkflowArtifact).filter(WorkflowArtifact.run_id == cancel_id).count()
        db.close()
        assert cancelled.status == "cancelled"
        assert artifacts < 6
    finally:
        await worker.stop()
        engine.dispose()

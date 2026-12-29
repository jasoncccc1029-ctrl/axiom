"""P1 tests: role interface, context budget, lesson_pack sections, local retry."""

from __future__ import annotations

import asyncio
import sys
import time
from pathlib import Path

import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_ROOT))

from app.database import Base  # noqa: E402
from app.models import User, WorkflowArtifact, WorkflowStep  # noqa: E402
from app.providers.ollama import OllamaProvider  # noqa: E402
from app.providers.types import GenerateRequest  # noqa: E402
from app.workflow.budget import ContextBudgetManager, estimate_tokens  # noqa: E402
from app.workflow.engine import WorkflowEngine  # noqa: E402
from app.workflow.fake_provider import FakeWorkflowProvider  # noqa: E402
from app.workflow.lesson_roles import ContentRole, UnderstandRole  # noqa: E402
from app.workflow.queue import WorkflowQueue  # noqa: E402
from app.workflow.roles import RoleContext, RoleResult, get_role, role_registry  # noqa: E402
from app.workflow.store import get_run  # noqa: E402
from app.workflow.worker import WorkflowWorker  # noqa: E402


def _runtime(tmp_path: Path, provider=None):
    db_path = tmp_path / "workflow_p1.db"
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
    queue = WorkflowQueue(engine, lease_seconds=8)
    workflow_engine = WorkflowEngine(Session, queue, provider=provider or FakeWorkflowProvider())
    return engine, Session, queue, workflow_engine


async def _drain(Session, run_id: str, timeout: float = 12.0) -> str:
    deadline = time.time() + timeout
    while time.time() < deadline:
        db = Session()
        try:
            run = get_run(db, run_id)
            status = run.status if run is not None else "missing"
        finally:
            db.close()
        if status in {"succeeded", "failed", "cancelled"}:
            return status
        await asyncio.sleep(0.05)
    return "timeout"


def test_role_interface_methods_exist():
    required = {"understand", "planner", "research", "content", "assemble", "deliver", "fake"}
    registry = role_registry()
    assert required.issubset(registry)
    for role_id in required:
        role = get_role(role_id)
        assert callable(role.get_context_requirements)
        assert callable(role.execute)
        assert callable(role.validate)
        assert callable(role.retry)
        requirements = role.get_context_requirements()
        assert hasattr(requirements, "artifact_kinds")


def test_role_validate_rejects_empty_section():
    role = ContentRole()
    report = role.validate(RoleResult(kind="section", title="x", content={"section_key": "graphs"}))
    assert report.ok is False


def test_context_budget_drops_secondary_chunks_and_blocks_overflow():
    manager = ContextBudgetManager()
    fitted = manager.fit(
        provider_id="ollama",
        system="系統指示",
        message="寫這一章",
        retrieved_chunks=["主要課綱" * 20, "次要資料" * 400, "更次要" * 400],
    )
    assert fitted.ok is True
    assert fitted.dropped_retrieved >= 1
    assert "更次要" not in fitted.retrieved

    blocked = manager.fit(
        provider_id="ollama",
        system="系統",
        message="漢" * 800,
        retrieved_chunks=[],
    )
    assert blocked.ok is False
    assert blocked.error_code == "budget_exceeded"


def test_ollama_tutor_chat_cap_unchanged_and_workflow_has_own_cap():
    provider = OllamaProvider(
        base_url="http://127.0.0.1:11434",
        model="llama3.2:latest",
        num_predict_chat=384,
        num_predict_workflow=640,
    )
    chat = provider._generation_options(purpose="chat")
    workflow = provider._generation_options(
        purpose="workflow",
        request=GenerateRequest(message="寫教材", purpose="workflow"),
    )
    assert chat["num_predict"] == 384
    assert workflow["num_predict"] == 640
    assert estimate_tokens("三角") == 2


@pytest.mark.asyncio
async def test_lesson_pack_generates_section_artifacts(tmp_path):
    provider = FakeWorkflowProvider()
    engine, Session, queue, workflow_engine = _runtime(tmp_path, provider)
    db = Session()
    run = workflow_engine.create_run(
        db,
        user_id=1,
        goal="幫我製作一份高中數學三角函數的完整教學教材。",
        template_id="lesson_pack",
        options={},
    )
    run_id = run.run_id
    db.close()
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    try:
        status = await _drain(Session, run_id, timeout=25)
    finally:
        await worker.stop()
    db = Session()
    try:
        sections = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.kind == "section")
            .all()
        )
        pack = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.kind == "markdown_pack")
            .one()
        )
        assert status == "succeeded"
        assert len(sections) == 6
        assert len({row.step_key for row in sections}) == 6
        assert "銳角三角比" in pack.content_text or "acute_ratios" in pack.content_text
        assert db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).count() == 30
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_failed_section_retries_without_regenerating_successful_sections(tmp_path):
    provider = FakeWorkflowProvider(fail_once_on="SECTION_KEY:unit_circle")
    engine, Session, queue, workflow_engine = _runtime(tmp_path, provider)
    db = Session()
    run = workflow_engine.create_run(
        db,
        user_id=1,
        goal="幫我製作一份高中數學三角函數的完整教學教材。",
        template_id="lesson_pack",
        options={},
    )
    run_id = run.run_id
    db.close()
    worker = WorkflowWorker(Session, queue, workflow_engine)
    await worker.start()
    try:
        status = await _drain(Session, run_id, timeout=25)
    finally:
        await worker.stop()
    db = Session()
    try:
        steps = {
            step.step_key: step
            for step in db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        }
        assert status == "succeeded"
        assert steps["content.acute_ratios"].execution_count == 1
        assert steps["content.unit_circle"].execution_count == 2
        assert steps["content.graphs"].execution_count == 1
        sections = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.kind == "section")
            .all()
        )
        assert len(sections) == 6
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_understand_role_execute_and_retry():
    role = UnderstandRole()
    context = RoleContext(
        run_id="r1",
        step_key="understand",
        role_id="understand",
        goal="幫我製作一份高中數學三角函數的完整教學教材。",
        options={},
        input_hash="abc",
        artifact_kind="understanding",
        provider=FakeWorkflowProvider(),
    )
    result = await role.execute(context)
    assert role.validate(result).ok
    retried = await role.retry(context, result, None)
    assert retried.content["topic"] == "三角函數"

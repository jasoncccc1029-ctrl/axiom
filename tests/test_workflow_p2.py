"""P2 tests: math/structural/critic verification, interception, local retry."""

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
from app.models import User, WorkflowArtifact, WorkflowDelivery, WorkflowEvent, WorkflowStep  # noqa: E402
from app.workflow.engine import WorkflowEngine  # noqa: E402
from app.workflow.fake_provider import FakeWorkflowProvider  # noqa: E402
from app.workflow.queue import WorkflowQueue  # noqa: E402
from app.workflow.roles import RoleContext, get_role  # noqa: E402
from app.workflow.store import get_run, parse_json  # noqa: E402
from app.workflow.verify.math_verify import verify_markdown_math  # noqa: E402
from app.workflow.verify.structural import verify_pack_structure, verify_section_structure  # noqa: E402
from app.workflow.verify_roles import CriticRole, FinalVerifyRole  # noqa: E402
from app.workflow.worker import WorkflowWorker  # noqa: E402


def _runtime(tmp_path: Path, provider=None):
    db_path = tmp_path / "workflow_p2.db"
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


async def _drain(Session, run_id: str, timeout: float = 25.0) -> str:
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


def _claim_status(report: dict, needle: str) -> str | None:
    for item in report["claims"]:
        source = str(item.get("source") or "")
        if needle in source:
            return str(item.get("status"))
    return None


def test_correct_sin_30_is_verified():
    report = verify_markdown_math("特殊角：sin(30°) = 1/2")
    assert _claim_status(report, "sin(30°)") == "VERIFIED"
    assert report["overall"] == "VERIFIED"
    assert report["math_fully_verified"] is True


def test_wrong_sin_30_is_failed_not_verified():
    report = verify_markdown_math("錯誤教材：sin(30°) = 0.24")
    assert _claim_status(report, "sin(30°)") == "FAILED"
    assert report["overall"] == "FAILED"
    assert report["math_fully_verified"] is False


def test_correct_cos_60_is_verified():
    report = verify_markdown_math("特殊角：cos(60°) = 1/2")
    assert _claim_status(report, "cos(60°)") == "VERIFIED"
    assert report["overall"] == "VERIFIED"


def test_wrong_cos_60_is_failed():
    report = verify_markdown_math("錯誤教材：cos(60°) = 0.42")
    assert _claim_status(report, "cos(60°)") == "FAILED"
    assert report["overall"] == "FAILED"


def test_comma_separated_special_angles_are_verified():
    report = verify_markdown_math("sin(45°) = √2/2, cos(45°) = √2/2, tan(45°) = 1")
    assert report["overall"] == "VERIFIED"
    assert report["failed_count"] == 0


def test_product_line_is_not_forced_into_special_angle_claim():
    report = verify_markdown_math("sin(30°) = √3/2 × √3/2 + 1/2 × 1/2")
    assert all("√3/2 ×" not in str(item.get("source") or "") or item["status"] != "FAILED" for item in report["claims"])
    assert not any(
        item.get("kind") == "equation" and item.get("expected") == "sqrt(3)/2" and item.get("status") == "FAILED"
        for item in report["claims"]
    )


def test_fraction_algebra_is_verified():
    report = verify_markdown_math("化簡：6/10 = 3/5")
    assert report["overall"] == "VERIFIED"


def test_mixed_script_adjacent_definition_is_verified():
    report = verify_markdown_math("cos(θ) = 邻邊 / 斜邊")
    assert report["overall"] == "VERIFIED"


def test_wrong_trig_definition_is_failed():
    report = verify_markdown_math("sin(θ) = 對邊 / 鄰邊")
    assert report["overall"] == "FAILED"
    assert any(item["kind"] == "definition" and item["status"] == "FAILED" for item in report["claims"])


def test_unsupported_expression_is_not_verifiable():
    report = verify_markdown_math("反三角：arcsin(1/2) = 30°")
    assert report["overall"] == "NOT_VERIFIABLE"
    assert report["math_fully_verified"] is False
    assert all(item["status"] != "VERIFIED" or item["kind"] != "unsupported" for item in report["claims"])
    assert any(item["status"] == "NOT_VERIFIABLE" for item in report["claims"])


def test_not_verifiable_is_never_treated_as_verified():
    report = verify_markdown_math("這一段只有教學比喻，沒有可抽取公式。")
    assert report["overall"] == "NOT_VERIFIABLE"
    assert report["overall"] != "VERIFIED"
    assert report["math_fully_verified"] is False


def test_p1_sample_wrong_formula_is_intercepted():
    sample = Path(__file__).resolve().parents[1] / "docs" / "samples" / "trig_lesson_pack_p1.md"
    markdown = sample.read_text(encoding="utf-8")
    report = verify_markdown_math(markdown)
    assert report["overall"] == "FAILED"
    assert report["failed_count"] >= 1
    sources = " ".join(str(item.get("source") or "") for item in report["claims"] if item["status"] == "FAILED")
    assert "0.24" in sources or "對邊" in sources or "直角邊" in sources


def test_missing_answer_fails_structural_check():
    section = {
        "section_key": "acute_ratios",
        "title": "銳角三角比",
        "markdown": (
            "# 銳角三角比\n\n## 學習目標\n- 理解定義\n\n"
            "## 例題\n題目：求 sin(30°)\n解題過程：特殊角。\n"
        ),
    }
    report = verify_section_structure(section)
    assert report["status"] == "fail"
    assert "missing_answer" in report["issues"]


def test_missing_required_section_fails_pack_structure():
    pack = {"markdown": "# 教材\n\n只有一章"}
    sections = [
        {
            "section_key": "acute_ratios",
            "title": "銳角三角比",
            "markdown": (
                "# 銳角三角比\n\n## 學習目標\n- 理解定義\n\n"
                "## 例題\n題目：求 sin(30°)\n解題過程：特殊角。\n答案：1/2\n"
            ),
        }
    ]
    report = verify_pack_structure(pack, sections)
    assert report["status"] == "fail"
    assert any(item.startswith("missing_section:") for item in report["issues"])


@pytest.mark.asyncio
async def test_critic_cannot_override_math_failed():
    role = CriticRole()
    context = RoleContext(
        run_id="r1",
        step_key="critic.acute_ratios",
        role_id="critic",
        goal="教材",
        options={},
        input_hash="abc",
        artifact_kind="critic_report",
        artifacts={
            "section": {
                "section_key": "acute_ratios",
                "title": "銳角三角比",
                "markdown": "# 銳角三角比\nsin(30°) = 0.24",
            },
            "math_report": {"overall": "FAILED", "failed_count": 1},
            "structural_report": {"status": "pass"},
        },
        provider=FakeWorkflowProvider(),
    )
    result = await role.execute(context)
    assert result.content["math_failed_locked"] is True
    final = FinalVerifyRole()
    final_context = RoleContext(
        run_id="r1",
        step_key="final_verify",
        role_id="final_verify",
        goal="教材",
        options={},
        input_hash="abc",
        artifact_kind="final_report",
        artifacts={
            "markdown_pack": {"markdown": "# 教材", "section_keys": ["acute_ratios"]},
            "sections": [
                {
                    "section_key": key,
                    "title": key,
                    "markdown": (
                        f"# {key}\n\n## 學習目標\n- x\n\n## 例題\n題目：1\n解題過程：2\n答案：3\n"
                    ),
                }
                for key in [
                    "acute_ratios",
                    "unit_circle",
                    "graphs",
                    "identities",
                    "sum_diff",
                    "applications",
                ]
            ],
            "math_reports": [{"overall": "FAILED", "failed_count": 1, "not_verifiable_count": 0}],
            "structural_reports": [{"status": "pass"}] * 6,
            "critic_reports": [{"verdict": "pass"}] * 6,
        },
    )
    with pytest.raises(Exception):
        await final.execute(final_context)


@pytest.mark.asyncio
async def test_wrong_math_retries_only_failed_section(tmp_path):
    provider = FakeWorkflowProvider(wrong_math_once_on="acute_ratios")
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
        status = await _drain(Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        steps = {
            step.step_key: step
            for step in db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        }
        assert status == "succeeded"
        assert steps["content.acute_ratios"].execution_count == 2
        assert steps["content.unit_circle"].execution_count == 1
        assert steps["math_verify.acute_ratios"].execution_count == 2
        current_sections = (
            db.query(WorkflowArtifact)
            .filter(
                WorkflowArtifact.run_id == run_id,
                WorkflowArtifact.kind == "section",
                WorkflowArtifact.is_current.is_(True),
            )
            .all()
        )
        assert len(current_sections) == 6
        reports = (
            db.query(WorkflowArtifact)
            .filter(
                WorkflowArtifact.run_id == run_id,
                WorkflowArtifact.kind == "math_report",
            )
            .all()
        )
        assert any(parse_json(row.content_text).get("overall") == "FAILED" for row in reports)
        events = [
            row.event_type
            for row in db.query(WorkflowEvent).filter(WorkflowEvent.run_id == run_id).all()
        ]
        assert "section_retry" in events
        delivery = (
            db.query(WorkflowArtifact)
            .filter(
                WorkflowArtifact.run_id == run_id,
                WorkflowArtifact.kind == "delivery",
                WorkflowArtifact.is_current.is_(True),
            )
            .one()
        )
        assert "0.24" not in delivery.content_text
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_persistent_wrong_math_is_blocked_from_delivery(tmp_path):
    provider = FakeWorkflowProvider(wrong_math_always_on="acute_ratios")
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
        status = await _drain(Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        assert status == "failed"
        assert db.query(WorkflowDelivery).filter(WorkflowDelivery.run_id == run_id).count() == 0
        step = (
            db.query(WorkflowStep)
            .filter(WorkflowStep.run_id == run_id, WorkflowStep.step_key == "content.acute_ratios")
            .one()
        )
        assert step.execution_count == 2
        later = (
            db.query(WorkflowStep)
            .filter(WorkflowStep.run_id == run_id, WorkflowStep.step_key == "content.unit_circle")
            .one()
        )
        assert later.execution_count == 0
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_missing_answer_retries_only_that_section(tmp_path):
    provider = FakeWorkflowProvider(missing_answer_on="graphs")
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
        status = await _drain(Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        steps = {
            step.step_key: step
            for step in db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        }
        assert status == "succeeded"
        assert steps["content.graphs"].execution_count == 2
        assert steps["content.identities"].execution_count == 1
        structural = (
            db.query(WorkflowArtifact)
            .filter(
                WorkflowArtifact.run_id == run_id,
                WorkflowArtifact.kind == "structural_report",
            )
            .all()
        )
        assert any(parse_json(row.content_text).get("status") == "fail" for row in structural)
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_critic_needs_revision_retries_only_that_section(tmp_path):
    provider = FakeWorkflowProvider(critic_needs_revision_once_on="graphs")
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
        status = await _drain(Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        steps = {
            step.step_key: step
            for step in db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        }
        assert status == "succeeded"
        assert steps["content.graphs"].execution_count == 2
        assert steps["critic.graphs"].execution_count == 2
        assert steps["content.identities"].execution_count == 1
        critic_reports = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.kind == "critic_report")
            .all()
        )
        assert any(parse_json(row.content_text).get("verdict") == "needs_revision" for row in critic_reports)
    finally:
        db.close()
        engine.dispose()


@pytest.mark.asyncio
async def test_verified_lesson_pack_delivers_with_reports(tmp_path):
    engine, Session, queue, workflow_engine = _runtime(tmp_path, FakeWorkflowProvider())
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
        status = await _drain(Session, run_id)
    finally:
        await worker.stop()
    db = Session()
    try:
        assert status == "succeeded"
        kinds = {
            row.kind
            for row in db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.is_current.is_(True))
            .all()
        }
        assert {"math_report", "structural_report", "critic_report", "final_report", "delivery"} <= kinds
        delivery = (
            db.query(WorkflowArtifact)
            .filter(
                WorkflowArtifact.run_id == run_id,
                WorkflowArtifact.kind == "delivery",
                WorkflowArtifact.is_current.is_(True),
            )
            .one()
        )
        payload = parse_json(delivery.content_text)
        assert payload["delivered"] is True
        assert "驗證說明" in payload["markdown"]
        assert get_role("math_verify").role_id == "math_verify"
    finally:
        db.close()
        engine.dispose()

"""Generate a real Ollama lesson_pack and save P2 verification artifacts."""

from __future__ import annotations

import asyncio
import json
import sys
import tempfile
import time
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

BACKEND = Path(__file__).resolve().parents[1]
ROOT = BACKEND.parent
sys.path.insert(0, str(BACKEND))

from app.database import Base  # noqa: E402
from app.models import User, WorkflowArtifact, WorkflowEvent, WorkflowStep  # noqa: E402
from app.providers.factory import get_provider  # noqa: E402
from app.workflow.engine import WorkflowEngine  # noqa: E402
from app.workflow.queue import WorkflowQueue  # noqa: E402
from app.workflow.store import get_run, parse_json  # noqa: E402
from app.workflow.worker import WorkflowWorker  # noqa: E402


async def main() -> None:
    tmp = Path(tempfile.mkdtemp()) / "p2_ollama.db"
    engine = create_engine(f"sqlite:///{tmp.as_posix()}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine, autocommit=False, autoflush=False)
    db = Session()
    db.add(User(id=1, name="Student", email="student@axiom.local"))
    db.commit()
    db.close()
    queue = WorkflowQueue(engine, lease_seconds=45)
    workflow = WorkflowEngine(Session, queue, provider=get_provider(provider_id="ollama"))
    db = Session()
    run = workflow.create_run(
        db,
        user_id=1,
        goal="幫我製作一份高中數學三角函數的完整教學教材。",
        template_id="lesson_pack",
        options={},
    )
    run_id = run.run_id
    db.close()
    print(f"RUN {run_id}", flush=True)
    worker = WorkflowWorker(Session, queue, workflow)
    await worker.start()
    deadline = time.time() + 1500
    status = "timeout"
    last = ""
    try:
        while time.time() < deadline:
            db = Session()
            current = get_run(db, run_id)
            status = current.status if current is not None else "missing"
            step = current.current_step_key if current is not None else ""
            done = current.progress_done if current is not None else 0
            db.close()
            marker = f"{status}:{step}:{done}"
            if marker != last:
                print(marker, flush=True)
                last = marker
            if status in {"succeeded", "failed", "cancelled"}:
                break
            await asyncio.sleep(2)
    finally:
        await worker.stop()

    db = Session()
    artifacts = (
        db.query(WorkflowArtifact)
        .filter(WorkflowArtifact.run_id == run_id)
        .order_by(WorkflowArtifact.id.asc())
        .all()
    )
    current = [row for row in artifacts if row.is_current]
    delivery = next((row for row in current if row.kind == "delivery"), None)
    payload = parse_json(delivery.content_text) if delivery is not None else {}
    if payload.get("markdown"):
        (ROOT / "docs" / "samples" / "trig_lesson_pack_p2_ollama.md").write_text(
            payload["markdown"], encoding="utf-8"
        )
    report = {
        "run_id": run_id,
        "status": status,
        "delivery": {
            "math_fully_verified": payload.get("math_fully_verified"),
            "has_not_verifiable": payload.get("has_not_verifiable"),
            "banner": payload.get("verification_banner"),
        },
        "steps": [
            {
                "step_key": step.step_key,
                "status": step.status,
                "execution_count": step.execution_count,
                "error_message": step.error_message,
            }
            for step in db.query(WorkflowStep).filter(WorkflowStep.run_id == run_id).all()
        ],
        "math_reports": [
            parse_json(row.content_text)
            for row in artifacts
            if row.kind == "math_report"
        ],
        "structural_reports": [
            parse_json(row.content_text)
            for row in current
            if row.kind == "structural_report"
        ],
        "critic_reports": [
            parse_json(row.content_text)
            for row in current
            if row.kind == "critic_report"
        ],
        "final_report": next(
            (parse_json(row.content_text) for row in current if row.kind == "final_report"),
            None,
        ),
        "events": [
            {"type": row.event_type, "step_key": row.step_key, "payload": row.payload_json}
            for row in db.query(WorkflowEvent).filter(WorkflowEvent.run_id == run_id).all()
            if row.event_type in {"verified", "section_retry", "failed", "delivered"}
        ],
    }
    out = ROOT / "docs" / "samples" / "trig_lesson_pack_p2_ollama_verify.json"
    out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print("STATUS", status, flush=True)
    print("WROTE", out, flush=True)
    db.close()
    engine.dispose()


if __name__ == "__main__":
    asyncio.run(main())

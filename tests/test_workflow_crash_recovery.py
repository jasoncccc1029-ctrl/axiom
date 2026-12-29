"""Process crash recovery: kill FastAPI mid-workflow and restart."""

from __future__ import annotations

import os
import sqlite3
import subprocess
import sys
import time
from pathlib import Path

import httpx
import pytest

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
PYTHON = BACKEND / ".venv" / "Scripts" / "python.exe"
PORT = 8011


def _python() -> str:
    if PYTHON.exists():
        return str(PYTHON)
    return sys.executable


def _start(db_path: Path, extra_env: dict[str, str] | None = None) -> subprocess.Popen:
    env = os.environ.copy()
    env["DATABASE_URL"] = f"sqlite:///{db_path.as_posix()}"
    env["WORKFLOW_WORKER_ENABLED"] = "true"
    env["WORKFLOW_POLL_SECONDS"] = "0.2"
    env["WORKFLOW_HEARTBEAT_SECONDS"] = "0.4"
    env["WORKFLOW_LEASE_SECONDS"] = "8"
    env["AI_QUOTA_ENABLED"] = "false"
    env["PYTHONPATH"] = str(BACKEND)
    if extra_env:
        env.update(extra_env)
    log_path = db_path.parent / "uvicorn.log"
    log = open(log_path, "ab")
    proc = subprocess.Popen(
        [
            _python(),
            "-m",
            "uvicorn",
            "app.main:app",
            "--host",
            "127.0.0.1",
            "--port",
            str(PORT),
        ],
        cwd=str(BACKEND),
        env=env,
        stdout=log,
        stderr=subprocess.STDOUT,
    )
    proc.log_path = log_path  # type: ignore[attr-defined]
    return proc


def _wait_health(proc: subprocess.Popen, log_path: Path, timeout: float = 20.0) -> None:
    deadline = time.time() + timeout
    last_error = None
    while time.time() < deadline:
        if proc.poll() is not None:
            log_text = log_path.read_text(encoding="utf-8", errors="replace")[-2000:]
            raise AssertionError(f"backend exited {proc.returncode}: {log_text}")
        try:
            response = httpx.get(f"http://127.0.0.1:{PORT}/health", timeout=1.0)
            if response.status_code == 200:
                return
        except Exception as exc:  # noqa: BLE001
            last_error = exc
        time.sleep(0.2)
    log_text = log_path.read_text(encoding="utf-8", errors="replace")[-2000:]
    raise AssertionError(f"backend did not become healthy: {last_error}\n{log_text}")


def _kill(proc: subprocess.Popen) -> None:
    proc.kill()
    try:
        proc.wait(timeout=10)
    except subprocess.TimeoutExpired:
        proc.terminate()
        proc.wait(timeout=5)


def test_process_crash_recovers_without_duplicate_steps(tmp_path):
    db_path = tmp_path / "crash.db"
    proc = _start(db_path)
    run_id = None
    completed_before: dict[str, int] = {}
    try:
        _wait_health(proc, proc.log_path)
        created = httpx.post(
            f"http://127.0.0.1:{PORT}/api/workflows",
            json={
                "goal": "crash recovery probe",
                "template_id": "p0_probe",
                "options": {"delay_ms": 700},
            },
            timeout=5.0,
        )
        assert created.status_code == 200, created.text
        run_id = created.json()["run_id"]
        deadline = time.time() + 15
        snapshot = None
        while time.time() < deadline:
            snapshot = httpx.get(
                f"http://127.0.0.1:{PORT}/api/workflows/{run_id}", timeout=5.0
            ).json()
            if snapshot["progress_done"] >= 2 and snapshot["status"] == "running":
                break
            time.sleep(0.15)
        assert snapshot is not None
        assert snapshot["progress_done"] >= 2
        completed_before = {
            step["step_key"]: step["execution_count"]
            for step in snapshot["steps"]
            if step["status"] == "succeeded"
        }
        assert completed_before
        assert all(count == 1 for count in completed_before.values())
    finally:
        _kill(proc)

    proc = _start(db_path)
    try:
        _wait_health(proc, proc.log_path)
        deadline = time.time() + 25
        final = None
        while time.time() < deadline:
            final = httpx.get(
                f"http://127.0.0.1:{PORT}/api/workflows/{run_id}", timeout=5.0
            ).json()
            if final["status"] in {"succeeded", "failed", "cancelled"}:
                break
            time.sleep(0.2)
        assert final is not None
        assert final["status"] == "succeeded", final
        assert final["progress_done"] == 6
        for step in final["steps"]:
            if step["step_key"] in completed_before:
                assert step["execution_count"] == 1
                assert step["status"] == "succeeded"
        keys = [item["artifact_key"] for item in final["artifacts"]]
        assert len(keys) == 6
        assert len(set(keys)) == 6
    finally:
        _kill(proc)

    connection = sqlite3.connect(db_path)
    try:
        artifact_count = connection.execute(
            "SELECT COUNT(*) FROM workflow_artifacts WHERE run_id = ?",
            (run_id,),
        ).fetchone()[0]
        delivery_count = connection.execute(
            "SELECT COUNT(*) FROM workflow_deliveries WHERE run_id = ?",
            (run_id,),
        ).fetchone()[0]
        unique_artifacts = connection.execute(
            "SELECT COUNT(DISTINCT artifact_key) FROM workflow_artifacts WHERE run_id = ?",
            (run_id,),
        ).fetchone()[0]
    finally:
        connection.close()
    assert artifact_count == 6
    assert unique_artifacts == 6
    assert delivery_count == 1


def test_lesson_pack_crash_recovers_without_rewriting_finished_sections(tmp_path):
    db_path = tmp_path / "crash_lesson.db"
    extra = {"WORKFLOW_USE_FAKE_PROVIDER": "true"}
    proc = _start(db_path, extra)
    run_id = None
    finished_sections: dict[str, int] = {}
    try:
        _wait_health(proc, proc.log_path)
        created = httpx.post(
            f"http://127.0.0.1:{PORT}/api/workflows",
            json={
                "goal": "幫我製作一份高中數學三角函數的完整教學教材。",
                "template_id": "lesson_pack",
                "options": {"delay_ms": 350},
            },
            timeout=5.0,
        )
        assert created.status_code == 200, created.text
        run_id = created.json()["run_id"]
        deadline = time.time() + 35
        snapshot = None
        while time.time() < deadline:
            snapshot = httpx.get(
                f"http://127.0.0.1:{PORT}/api/workflows/{run_id}", timeout=5.0
            ).json()
            finished_sections = {
                step["step_key"]: step["execution_count"]
                for step in snapshot["steps"]
                if step["status"] == "succeeded" and str(step["step_key"]).startswith("content.")
            }
            if len(finished_sections) >= 2 and snapshot["status"] == "running":
                break
            time.sleep(0.15)
        assert len(finished_sections) >= 2
        assert all(count == 1 for count in finished_sections.values())
    finally:
        _kill(proc)

    proc = _start(db_path, extra)
    try:
        _wait_health(proc, proc.log_path)
        deadline = time.time() + 55
        final = None
        while time.time() < deadline:
            final = httpx.get(
                f"http://127.0.0.1:{PORT}/api/workflows/{run_id}", timeout=5.0
            ).json()
            if final["status"] in {"succeeded", "failed", "cancelled"}:
                break
            time.sleep(0.2)
        assert final is not None
        assert final["status"] == "succeeded", final
        for step in final["steps"]:
            if step["step_key"] in finished_sections:
                assert step["execution_count"] == 1
        section_keys = [
            item["artifact_key"]
            for item in final["artifacts"]
            if item["kind"] == "section"
        ]
        assert len(section_keys) == 6
        assert len(set(section_keys)) == 6
    finally:
        _kill(proc)

"""P0 workflow HTTP API smoke tests. Tutor and Solver routes stay unchanged."""

from __future__ import annotations

import sys
import time
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_ROOT))

from app.main import app  # noqa: E402
from app.services.seed import init_db  # noqa: E402


def test_workflow_api_and_existing_routes_remain():
    init_db()
    with TestClient(app) as client:
        paths = client.get("/openapi.json").json()["paths"]
        assert "/api/agent/run" in paths
        assert "/api/problems/solve" in paths
        assert "/api/workflows" in paths or "/api/workflows/" in paths

        templates = client.get("/api/workflows/templates")
        assert templates.status_code == 200
        assert templates.json()[0]["template_id"] == "p0_probe"

        created = client.post(
            "/api/workflows",
            json={"goal": "api probe", "template_id": "p0_probe", "options": {}},
        )
        assert created.status_code == 200, created.text
        run_id = created.json()["run_id"]
        deadline = time.time() + 10
        body = created.json()
        while time.time() < deadline:
            body = client.get(f"/api/workflows/{run_id}").json()
            if body["status"] in {"succeeded", "failed", "cancelled"}:
                break
            time.sleep(0.1)
        assert body["status"] == "succeeded"
        assert body["progress_done"] == 6
        assert len(body["artifacts"]) == 6

        health = client.get("/health")
        assert health.status_code == 200
        solve_paths = client.get("/openapi.json").json()["paths"]
        assert "post" in solve_paths["/api/problems/solve"]
        assert "post" in solve_paths["/api/agent/run"]

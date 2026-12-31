"""First-party visit tracking and owner usage summary."""

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.config import settings
from app.database import Base, get_db
from app.main import app
from app.models import User


def _client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSession = sessionmaker(bind=engine)
    Base.metadata.create_all(engine)

    def _db():
        db = TestingSession()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _db
    with TestingSession() as db:
        if not db.get(User, 1):
            db.add(User(id=1, name="Student", email="student@axiom.local"))
            db.commit()
    return TestClient(app)


def test_usage_ping_and_owner_summary(monkeypatch):
    monkeypatch.setattr(settings, "analytics_key", "owner-test-key")
    client = _client()
    guest = "11111111-2222-4333-a444-555555555555"
    headers = {"X-Axiom-Guest": guest}

    enter = client.post(
        "/api/usage/ping",
        headers=headers,
        json={
            "visit_id": "visit-guest-1",
            "path": "/tutor",
            "event": "enter",
            "device": "phone",
            "locale": "zh-Hant",
            "theme": "dark",
        },
    )
    assert enter.status_code == 200

    leave = client.post(
        "/api/usage/ping",
        headers=headers,
        json={
            "visit_id": "visit-guest-1",
            "path": "/tutor",
            "event": "leave",
            "duration_ms": 12000,
            "visit_ms": 12000,
            "device": "phone",
            "locale": "zh-Hant",
            "theme": "dark",
        },
    )
    assert leave.status_code == 200

    hidden = client.get("/api/usage/summary")
    assert hidden.status_code == 404

    summary = client.get("/api/usage/summary", headers={"X-Axiom-Analytics": "owner-test-key"})
    assert summary.status_code == 200
    data = summary.json()
    assert data["visitors"] >= 1
    assert data["guest_visitors"] >= 1
    tutor = next(row for row in data["pages"] if row["group"] == "tutor")
    assert tutor["views"] >= 1
    assert data["devices"].get("phone", 0) >= 1
    assert data["recent"][0]["exit_path"] == "/tutor"
    assert data["recent"][0]["started_at"].endswith("+00:00")
    visitor = data["return_days"][0]
    spans = visitor["day_times"][visitor["days"][0]]
    assert spans and spans[0]["started_at"] == data["recent"][0]["started_at"]

    feedback = client.post(
        "/api/community/feedback",
        headers=headers,
        json={"kind": "意見", "body": "書榜滑過可以再明顯一點", "page": "/tongjie/books", "contact": "owner-check"},
    )
    assert feedback.status_code == 200
    notes = client.get("/api/usage/feedback", headers={"X-Axiom-Analytics": "owner-test-key"})
    assert notes.status_code == 200
    assert notes.json()[0]["contact"] == "owner-check"


def test_visit_day_uses_taipei_time():
    from datetime import date, datetime

    from app.usage import _taipei_day

    assert _taipei_day(datetime(2026, 12, 30, 15, 59)) == date(2026, 12, 30)
    assert _taipei_day(datetime(2026, 12, 30, 16, 0)) == date(2026, 12, 31)


def test_exam_grouping_sources_and_opens(monkeypatch):
    from app.models import UsagePage
    from app.usage import clean_source

    monkeypatch.setattr(settings, "analytics_key", "owner-test-key")
    client = _client()
    headers = {"X-Axiom-Guest": "11111111-2222-4333-a444-555555555555"}

    def ping(view, path, event, ms=0):
        res = client.post(
            "/api/usage/ping",
            headers=headers,
            json={
                "visit_id": "visit-exam-1",
                "page_view_id": view,
                "path": path,
                "event": event,
                "duration_ms": ms,
                "visit_ms": ms,
                "source": "l.threads.com",
            },
        )
        assert res.status_code == 200

    # Hiding and returning to the same view stays one view.
    ping("view-a", "/tongjie/exams", "enter")
    ping("view-a", "/tongjie/exams", "leave", 4000)
    ping("view-a", "/tongjie/exams", "heartbeat", 6000)
    # A late ping from the previous view must not move the exit page.
    ping("view-b", "/tongjie/essays", "enter")
    ping("view-a", "/tongjie/exams", "leave", 7000)

    db = next(app.dependency_overrides[get_db]())
    db.add(UsagePage(visit_id="visit-exam-1", user_id=1, path="/tongjie/exams", page_group="community", duration_ms=1000))
    db.commit()
    db.close()

    body = {"visit_id": "visit-exam-1", "category": "past", "target": "115 學測 英文 · 試題內容 (pdf)"}
    assert client.post("/api/usage/exam-open", headers=headers, json=body).status_code == 200
    assert client.post("/api/usage/exam-open", headers=headers, json=body).status_code == 200
    assert client.post("/api/usage/exam-open", headers=headers, json={**body, "category": "x"}).status_code == 400

    data = client.get("/api/usage/summary", headers={"X-Axiom-Analytics": "owner-test-key"}).json()
    pages = {row["group"]: row for row in data["pages"]}
    assert pages["exams"]["views"] == 2
    assert pages["exams"]["duration_ms"] == 8000
    assert pages["community"]["views"] == 0
    assert data["recent"][0]["exit_path"] == "/tongjie/essays"
    assert data["sources"] == [{"source": "threads", "count": 1}]
    assert data["exam_opens"]["total"] == 2
    assert data["exam_opens"]["top"][0]["visitors"] == 1
    assert data["exam_opens"]["categories"] == {"past": 2}

    assert clean_source("www.google.com.tw") == "google"
    assert clean_source("example.org") == "example.org"
    assert clean_source("") == ""


def test_exam_data_has_no_stray_or_folder_links():
    import json
    from pathlib import Path

    lib = Path(__file__).resolve().parents[1] / "frontend" / "src" / "lib"
    papers = json.loads((lib / "ceec-papers.json").read_text(encoding="utf-8"))
    labels = {f["label"] for year in papers for subject in year["subjects"] for f in subject["files"]}
    assert not labels & {"常見問題", "資通安全政策", "商標專區"}
    mocks = json.loads((lib / "mock-files.json").read_text(encoding="utf-8"))
    assert all(f["ext"].isascii() for files in mocks.values() for f in files)

"""GSAT community: countdown, books, posts, and study plan."""

from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.community import service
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
        service.seed_community(db)
    return TestClient(app), TestingSession


def _register(client: TestClient, email: str, name: str = "小安") -> str:
    response = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": "password12"},
    )
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def test_countdown_uses_taipei_date(monkeypatch):
    client, _ = _client()
    monkeypatch.setattr(service, "taipei_today", lambda: date(2026, 11, 21))
    try:
        response = client.get("/api/community/home")
        assert response.status_code == 200, response.text
        exam = response.json()["exam"]
        assert exam["start"] == "2027-01-22"
        assert exam["end"] == "2027-01-24"
        assert exam["phase"] == "before"
        assert exam["days_left"] == 62
        assert exam["sessions"][0]["items"][0]["name"] == "數學A"
        assert exam["sessions"][1]["items"][1]["name"] == "國綜"
        assert response.json()["latest_posts"]
        assert response.json()["latest_advice"]
    finally:
        app.dependency_overrides.clear()


def test_book_vote_and_ranking():
    client, _ = _client()
    try:
        guest = client.post(
            "/api/community/books/1/vote",
            json={"score": 5},
        )
        assert guest.status_code == 401

        token = _register(client, "books@example.com")
        headers = {"Authorization": f"Bearer {token}"}
        books = client.get("/api/community/books", headers=headers)
        assert books.status_code == 200
        first = books.json()[0]
        voted = client.post(
            f"/api/community/books/{first['id']}/vote",
            json={"score": 5},
            headers=headers,
        )
        assert voted.status_code == 200, voted.text
        assert voted.json()["my_score"] == 5
        assert voted.json()["votes"] == first["votes"] + 1

        again = client.post(
            f"/api/community/books/{first['id']}/vote",
            json={"score": 3},
            headers=headers,
        )
        assert again.json()["my_score"] == 3
        assert again.json()["votes"] == voted.json()["votes"]

        created = client.post(
            "/api/community/books",
            json={
                "subject": "英文",
                "title": "自己的單字本",
                "publisher": "手作",
                "stage": "工具書",
                "blurb": "只收閱讀裡真正不會的字",
            },
            headers=headers,
        )
        assert created.status_code == 200, created.text
        ranked = client.get("/api/community/books?subject=英文", headers=headers).json()
        assert ranked[0]["title"] != "自己的單字本"
        assert any(item["title"] == "自己的單字本" for item in ranked)
    finally:
        app.dependency_overrides.clear()


def test_gaoyi_expert_rank_puts_five_star_chinese_first():
    client, _ = _client()
    try:
        books = client.get("/api/community/books").json()
        gsat = [item for item in books if item["stage"] != "在校"]
        titles = [item["title"] for item in gsat[:3]]
        assert "搶分祕笈 圖像筆記A++" in titles
        assert "古今悅讀一百" in titles
        assert "學測模模考 國文科模考試題本" in titles
        assert titles[0] != "無痛學作文：最新學測國寫應考技巧實戰練習"
        assert "1 本就通" not in titles[0]
        assert gsat[0]["rec_stars"] == 5
        assert gsat[0]["rec_label"] == "★★★★★"
        avoid_titles = [item["title"] for item in gsat if item.get("rec_avoid")]
        assert any("刷霸666" in title and "數學A" in title for title in avoid_titles)
        assert any("引航" in title and "化學" in title for title in avoid_titles)
        last_avoid = [item for item in gsat if item.get("rec_avoid")]
        assert last_avoid
        assert gsat.index(last_avoid[0]) > 20
    finally:
        app.dependency_overrides.clear()


def test_get_book_by_id():
    client, _ = _client()
    try:
        missing = client.get("/api/community/books/999999")
        assert missing.status_code == 404
        books = client.get("/api/community/books").json()
        first = books[0]
        one = client.get(f"/api/community/books/{first['id']}")
        assert one.status_code == 200
        body = one.json()
        assert body["title"] == first["title"]
        assert body["rec_stars"] == first["rec_stars"]
        assert body["cover"]
    finally:
        app.dependency_overrides.clear()


def test_posts_comments_and_likes():
    client, _ = _client()
    try:
        denied = client.post(
            "/api/community/posts",
            json={"kind": "board", "board": "英文", "title": "單字", "body": "怎麼背"},
        )
        assert denied.status_code == 401

        token = _register(client, "posts@example.com", "林同學")
        other = _register(client, "other@example.com", "別人")
        headers = {"Authorization": f"Bearer {token}"}
        created = client.post(
            "/api/community/posts",
            json={
                "kind": "advice",
                "board": "國文",
                "title": "國寫最後兩個月",
                "body": "每週兩篇限時，不再收集新範文。",
                "cohort": "115學測",
                "highlight": "國文前標",
            },
            headers=headers,
        )
        assert created.status_code == 200, created.text
        post_id = created.json()["id"]
        assert created.json()["author_name"] == "林同學"
        assert created.json()["editorial"] is False
        assert created.json()["demo"] is False

        comment = client.post(
            f"/api/community/posts/{post_id}/comments",
            json={"body": "請問大綱寫在題本上嗎？"},
            headers=headers,
        )
        assert comment.status_code == 200, comment.text

        liked = client.post(f"/api/community/posts/{post_id}/like", headers=headers)
        assert liked.json() == {"liked": True, "like_count": 1}
        unliked = client.post(f"/api/community/posts/{post_id}/like", headers=headers)
        assert unliked.json() == {"liked": False, "like_count": 0}

        detail = client.get(f"/api/community/posts/{post_id}", headers=headers)
        assert detail.status_code == 200
        assert len(detail.json()["comments"]) == 1

        blocked = client.delete(
            f"/api/community/posts/{post_id}",
            headers={"Authorization": f"Bearer {other}"},
        )
        assert blocked.status_code == 403

        editorial = next(
            item for item in client.get("/api/community/posts?kind=board").json() if item["editorial"]
        )
        keep = client.delete(
            f"/api/community/posts/{editorial['id']}",
            headers=headers,
        )
        assert keep.status_code == 403

        removed = client.delete(f"/api/community/posts/{post_id}", headers=headers)
        assert removed.status_code == 204
    finally:
        app.dependency_overrides.clear()


def test_seed_profile_shows_bio():
    client, _ = _client()
    try:
        found = client.get("/api/community/profiles/an.reads")
        assert found.status_code == 200, found.text
        body = found.json()
        assert body["name"] == "安安"
        assert body["bio"]
        assert body["post_count"] >= 1
        assert body["demo"] is True
        missing = client.get("/api/community/profiles/nobody-here")
        assert missing.status_code == 404
        math = client.get("/api/community/posts?board=數學A")
        assert math.status_code == 200
        assert math.json()
        assert all(item["board"] == "數學A" for item in math.json())
    finally:
        app.dependency_overrides.clear()


def test_study_plan_template_and_toggle(monkeypatch):
    client, _ = _client()
    monkeypatch.setattr(service, "taipei_today", lambda: date(2026, 11, 21))
    try:
        created = client.post(
            "/api/community/plan",
            json={"subject": "英文", "title": "今晚做一篇閱讀", "due_on": "2026-11-22"},
        )
        assert created.status_code == 200, created.text
        task_id = created.json()["id"]
        updated = client.patch(f"/api/community/plan/{task_id}", json={"done": True})
        assert updated.status_code == 200
        assert updated.json()["done"] is True

        templated = client.post("/api/community/plan/template")
        assert templated.status_code == 200
        titles = [item["title"] for item in templated.json()]
        assert "用學測速度寫一份閱讀，把讀不懂的句子另抄" in titles
        again = client.post("/api/community/plan/template")
        assert len(again.json()) == len(templated.json())

        deleted = client.delete(f"/api/community/plan/{task_id}")
        assert deleted.status_code == 204
    finally:
        app.dependency_overrides.clear()

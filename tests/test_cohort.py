"""Cohort platform features beyond the original community skeleton."""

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
    return TestClient(app)


def _register(client: TestClient, email: str, name: str = "小安") -> str:
    response = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": "password12"},
    )
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def test_register_creates_community_profile():
    client = _client()
    try:
        token = _register(client, "profile@example.com", "林同學")
        me = client.get("/api/community/me", headers={"Authorization": f"Bearer {token}"})
        assert me.status_code == 200, me.text
        assert me.json()["handle"].startswith("u")
        assert me.json()["name"] == "林同學"
    finally:
        app.dependency_overrides.clear()


def test_anonymous_score_and_nested_reply():
    client = _client()
    try:
        token = _register(client, "score@example.com", "分數同學")
        other = _register(client, "reader@example.com", "路人")
        headers = {"Authorization": f"Bearer {token}"}
        created = client.post(
            "/api/community/posts",
            json={
                "kind": "board",
                "board": "數學A",
                "title": "模考分數",
                "body": "這次數學A比上次穩。",
                "topic": "成績",
                "anonymous": True,
                "score": {"數學A": 12},
                "hashtags": "模考,數學A",
            },
            headers=headers,
        )
        assert created.status_code == 200, created.text
        post = created.json()
        assert post["anonymous"] is True
        assert post["score"]["數學A"] == 12
        assert "模考" in post["hashtags"]

        public = client.get(f"/api/community/posts/{post['id']}")
        assert public.json()["author_name"] == "匿名同學"
        assert public.json()["author_id"] == 0

        mine = client.get(f"/api/community/posts/{post['id']}", headers=headers)
        assert mine.json()["author_name"] == "分數同學"
        assert mine.json()["mine"] is True

        comment = client.post(
            f"/api/community/posts/{post['id']}/comments",
            json={"body": "我也卡在選填。"},
            headers={"Authorization": f"Bearer {other}"},
        )
        assert comment.status_code == 200, comment.text
        nested = client.post(
            f"/api/community/posts/{post['id']}/comments",
            json={"body": "我後來改先寫過程。", "parent_id": comment.json()["id"]},
            headers=headers,
        )
        assert nested.status_code == 200, nested.text
        assert nested.json()["parent_id"] == comment.json()["id"]

        saved = client.post(f"/api/community/posts/{post['id']}/bookmark", headers=headers)
        assert saved.json()["bookmarked"] is True
        bookmarks = client.get("/api/community/bookmarks", headers=headers)
        assert any(item["id"] == post["id"] for item in bookmarks.json())
    finally:
        app.dependency_overrides.clear()


def test_review_requires_real_use():
    client = _client()
    try:
        token = _register(client, "review@example.com")
        headers = {"Authorization": f"Bearer {token}"}
        denied = client.post(
            "/api/community/books/1/reviews",
            json={"used": False, "stage": "總複習", "rating": 4, "body": "聽說不錯"},
            headers=headers,
        )
        assert denied.status_code == 400
        saved = client.post(
            "/api/community/books/1/reviews",
            json={"used": True, "stage": "總複習", "rating": 4, "body": "每天寫兩頁，錯題有重做。"},
            headers=headers,
        )
        assert saved.status_code == 200, saved.text
        reviews = client.get("/api/community/books/1/reviews")
        assert reviews.json()
        assert reviews.json()[0]["used"] is True
    finally:
        app.dependency_overrides.clear()


def test_challenge_poll_group_and_leaderboard():
    client = _client()
    try:
        token = _register(client, "play@example.com", "挑戰者")
        headers = {"Authorization": f"Bearer {token}"}
        today = client.get("/api/community/challenges/today", headers=headers)
        assert today.status_code == 200, today.text
        items = today.json()["items"]
        assert len(items) == 8
        first = items[0]
        answered = client.post(
            "/api/community/challenges/answer",
            json={"item_id": first["id"], "answer": "definitely-wrong"},
            headers=headers,
        )
        assert answered.status_code == 200, answered.text
        again = client.post(
            "/api/community/challenges/answer",
            json={"item_id": first["id"], "answer": "again"},
            headers=headers,
        )
        assert again.status_code == 400

        poll = client.post(
            "/api/community/polls",
            json={"question": "今晚先讀哪一科？", "board": "心情", "options": ["英文", "數學A"]},
            headers=headers,
        )
        assert poll.status_code == 200, poll.text
        voted = client.post(
            f"/api/community/polls/{poll.json()['id']}/vote",
            json={"option_id": poll.json()["options"][0]["id"]},
            headers=headers,
        )
        assert voted.json()["total"] == 1

        group = client.post(
            "/api/community/groups",
            json={"name": "夜間數學", "subject": "數學A", "blurb": "每天一題"},
            headers=headers,
        )
        assert group.status_code == 200, group.text
        assert group.json()["joined"] is True

        board = client.get("/api/community/leaderboard")
        assert board.status_code == 200
        assert "不看模擬考" in board.json()["note"]
    finally:
        app.dependency_overrides.clear()


def test_resource_copyright_and_empty_intel():
    client = _client()
    try:
        token = _register(client, "res@example.com")
        headers = {"Authorization": f"Bearer {token}"}
        denied = client.post(
            "/api/community/resources",
            json={
                "title": "別人的講義",
                "kind": "講義",
                "subject": "英文",
                "body": "整份掃描",
                "copyright_ok": False,
            },
            headers=headers,
        )
        assert denied.status_code == 400
        created = client.post(
            "/api/community/resources",
            json={
                "title": "自己的錯題整理法",
                "kind": "筆記",
                "subject": "英文",
                "body": "只寫我自己錯過的句子，沒有附原卷。",
                "copyright_ok": True,
            },
            headers=headers,
        )
        assert created.status_code == 200, created.text
        posted = client.post(
            "/api/community/posts",
            json={
                "kind": "board",
                "board": "英文",
                "title": "閱讀先抓轉折",
                "body": "我這週只練轉折後面那一句，速度有比較穩。",
            },
            headers=headers,
        )
        assert posted.status_code == 200, posted.text
        intel = client.get("/api/community/intel")
        assert intel.status_code == 200
        assert intel.json()["sources"]
        assert all(item["title"] != "讀不下去的晚上你們怎麼開始" for item in intel.json()["sources"])
        countdown = client.get("/api/community/countdown")
        assert countdown.status_code == 200
        assert countdown.json()["label"]
        matches = client.get("/api/community/matches")
        assert matches.json() == []
    finally:
        app.dependency_overrides.clear()


def test_demo_classmates_are_labeled_and_excluded():
    client = _client()
    try:
        posts = client.get("/api/community/posts").json()
        demo_posts = [item for item in posts if item.get("demo")]
        assert demo_posts
        assert all(item["author_name"] != "社群整理" or item["editorial"] for item in demo_posts)
        classmate = next(item for item in demo_posts if item["author_name"] == "安安")
        assert classmate["editorial"] is False
        detail = client.get(f"/api/community/posts/{classmate['id']}").json()
        assert detail["demo"] is True
        if detail["comments"]:
            assert any(comment.get("demo") for comment in detail["comments"])

        books = client.get("/api/community/books").json()
        chinese = next(item for item in books if item["title"].startswith("無痛學作文"))
        assert chinese["votes"] == 0
        assert chinese["average"] is None

        board = client.get("/api/community/leaderboard").json()
        names = {row["name"] for row in board["rows"]}
        assert "安安" not in names
        assert "慢慢" not in names

        intel = client.get("/api/community/intel").json()
        assert intel["sources"] == []
        trending = client.get("/api/community/trending").json()
        assert trending["posts"] == []
    finally:
        app.dependency_overrides.clear()

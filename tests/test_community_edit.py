"""Authors can edit their profile and posts, and delete posts and comments."""

from datetime import datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database import Base, get_db
from app.main import app
from app.models import CommunityBookmark, CommunityPost, CommunityReport, User


@pytest.fixture()
def env():
    engine = create_engine("sqlite://", connect_args={"check_same_thread": False}, poolclass=StaticPool)

    @event.listens_for(engine, "connect")
    def _fk(connection, _):
        connection.execute("PRAGMA foreign_keys=ON")

    Session = sessionmaker(bind=engine)
    Base.metadata.create_all(engine)

    def _db():
        db = Session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = _db
    with Session() as db:
        db.add(User(id=1, name="Student", email="student@axiom.local"))
        db.commit()
    client = TestClient(app)

    def register(name):
        res = client.post("/api/auth/register", json={"name": name, "email": f"{name}@example.com", "password": "password12"})
        assert res.status_code == 200, res.text
        return {"Authorization": f"Bearer {res.json()['access_token']}"}

    try:
        yield client, Session, register("alice"), register("bob")
    finally:
        app.dependency_overrides.clear()


def _post(client, headers, **extra):
    payload = {"kind": "question", "board": "數學A", "title": "原本內容", "body": "原本內容", **extra}
    res = client.post("/api/community/posts", headers=headers, json=payload)
    assert res.status_code == 200, res.text
    return res.json()


def test_edit_profile(env):
    client, _, alice, _ = env
    res = client.patch("/api/community/me", headers=alice, json={"name": " 小安 ", "grade": "高三", "city": "台中", "bio": "加油"})
    assert res.status_code == 200, res.text
    public = client.get(f"/api/community/profiles/{res.json()['handle']}").json()
    assert (public["name"], public["grade"], public["city"], public["bio"]) == ("小安", "高三", "台中", "加油")
    assert client.patch("/api/community/me", headers=alice, json={"name": "  "}).status_code == 400
    assert client.patch("/api/community/me", headers=alice, json={"name": "匿名同學"}).status_code == 400


def test_edit_post(env):
    client, _, alice, bob = env
    post = _post(client, alice, anonymous=True)
    url = f"/api/community/posts/{post['id']}"
    assert post["edited_at"] is None
    assert client.patch(url, headers=bob, json={"body": "改"}).status_code == 403
    assert client.patch(url, json={"body": "改"}).status_code == 401
    assert client.patch(url, headers=alice, json={"body": "原本內容"}).json()["edited_at"] is None
    assert client.patch(url, headers=alice, json={"body": " "}).status_code == 400

    res = client.patch(url, headers=alice, json={"body": "新內容", "board": "英文", "hashtags": "模考", "anonymous": False})
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["body"] == body["title"] == "新內容"
    assert body["board"] == "英文" and body["hashtags"] == ["模考"]
    assert body["edited_at"] and body["anonymous"] is True
    assert client.get(url, headers=bob).json()["author_name"] == "匿名同學"


def test_edit_score_post_keeps_score_required(env):
    client, _, alice, _ = env
    post = _post(client, alice, topic="成績", score={"數學A": 10})
    url = f"/api/community/posts/{post['id']}"
    assert client.patch(url, headers=alice, json={"score": {}}).status_code == 400
    assert client.patch(url, headers=alice, json={"score": {"數學A": 12}}).json()["score"] == {"數學A": 12}


def test_delete_post_and_comment(env):
    client, Session, alice, bob = env
    post = _post(client, alice)
    url = f"/api/community/posts/{post['id']}"
    first = client.post(f"{url}/comments", headers=alice, json={"body": "一"}).json()
    reply = client.post(f"{url}/comments", headers=bob, json={"body": "二", "parent_id": first["id"]}).json()
    client.post("/api/community/reports", headers=bob, json={"target_type": "post", "target_id": post["id"], "reason": "測試"})
    client.post(f"{url}/bookmark", headers=bob)
    client.post(f"{url}/like", headers=bob)

    assert client.delete(f"/api/community/comments/{first['id']}", headers=bob).status_code == 403
    assert client.delete(f"/api/community/comments/{first['id']}", headers=alice).status_code == 204
    comments = client.get(url).json()["comments"]
    assert [(c["id"], c["parent_id"]) for c in comments] == [(reply["id"], None)]

    assert client.delete(url, headers=alice).status_code == 204
    with Session() as db:
        assert db.query(CommunityBookmark).count() == 0
        assert db.query(CommunityReport).count() == 0


def test_old_posts_remain_reachable(env):
    client, Session, alice, bob = env
    old = _post(client, alice)
    secret = _post(client, alice, anonymous=True)
    with Session() as db:
        bob_id = db.query(User).filter(User.name == "bob").one().id
        later = datetime.utcnow() + timedelta(hours=1)
        db.add_all(
            CommunityPost(author_id=bob_id, kind="board", board="英文", title="t", body="b", created_at=later)
            for _ in range(85)
        )
        db.commit()
    assert old["id"] not in [p["id"] for p in client.get("/api/community/posts").json()]
    mine = client.get("/api/community/me/posts", headers=alice).json()
    assert {p["id"] for p in mine} == {old["id"], secret["id"]}
    assert [p["id"] for p in client.get(f"/api/community/posts?ids={old['id']},x").json()] == [old["id"]]
    assert client.get("/api/community/me/posts").status_code == 401
    assert client.get(f"/api/community/profiles/{old['author_handle']}").json()["post_count"] == 1

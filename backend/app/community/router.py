"""HTTP API for the GSAT community."""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, Header, HTTPException, Request, Response
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.auth import require_auth_user, user_from_authorization
from app.community import cohort, quiz, service
from app.database import get_db
from app.guest import provide_user_id
from app.models import User

router = APIRouter(prefix="/api/community", tags=["community"])


def optional_auth_user(
    request: Request,
    db: Session = Depends(get_db),
    authorization: str | None = Header(default=None),
) -> User | None:
    return user_from_authorization(db, authorization or request.headers.get("authorization"))


class BookCreate(BaseModel):
    subject: str
    title: str
    publisher: str = ""
    stage: str = "總複習"
    blurb: str = ""


class BookVoteIn(BaseModel):
    score: int = Field(ge=1, le=5)


class PostCreate(BaseModel):
    kind: str = "board"
    board: str
    title: str
    body: str
    cohort: str = ""
    highlight: str = ""
    book_id: int | None = None
    anonymous: bool = False
    hashtags: str = ""
    topic: str = ""
    exam_year: str = ""
    question_no: str = ""
    exam_type: str = ""
    score: dict | None = None
    group_id: int | None = None


class PostUpdate(BaseModel):
    """Topic, anonymity and group stay fixed after posting."""

    kind: str | None = None
    board: str | None = None
    title: str | None = None
    body: str | None = None
    highlight: str | None = None
    book_id: int | None = None
    hashtags: str | None = None
    exam_year: str | None = None
    question_no: str | None = None
    exam_type: str | None = None
    score: dict | None = None


class CommentCreate(BaseModel):
    body: str
    parent_id: int | None = None
    anonymous: bool = False


class ReportIn(BaseModel):
    target_type: str
    target_id: int
    reason: str


class ProfileUpdate(BaseModel):
    name: str | None = None
    grade: str | None = None
    city: str | None = None
    bio: str | None = None
    match_opt_in: bool | None = None
    match_subjects: list[str] | None = None
    match_slots: list[str] | None = None
    share_progress: bool | None = None


class ReviewIn(BaseModel):
    used: bool
    stage: str = ""
    rating: int = Field(ge=1, le=5)
    body: str


class PollCreate(BaseModel):
    question: str
    board: str = ""
    options: list[str]


class PollVoteIn(BaseModel):
    option_id: int


class GroupCreate(BaseModel):
    name: str
    subject: str = ""
    blurb: str = ""


class ChallengeAnswer(BaseModel):
    item_id: int
    answer: str


class ArenaCreate(BaseModel):
    subject: str
    title: str
    body: str
    expected_answer: str = ""


class ArenaSolutionIn(BaseModel):
    body: str


class QuizMatchIn(BaseModel):
    stage: str
    player_score: int = Field(ge=0, le=4000)
    opponent_score: int = Field(ge=0, le=4000)
    opponent_name: str = "關主"
    answers: list[dict] = Field(default_factory=list)


class FeedbackIn(BaseModel):
    kind: str = "意見"
    body: str
    page: str = ""
    contact: str = ""


class ResourceCreate(BaseModel):
    title: str
    kind: str = "筆記"
    subject: str = ""
    body: str
    link: str = ""
    copyright_ok: bool = False


class TaskCreate(BaseModel):
    subject: str = ""
    title: str
    due_on: date | None = None


class TaskUpdate(BaseModel):
    subject: str | None = None
    title: str | None = None
    due_on: date | None = None
    done: bool | None = None


@router.get("/home")
def community_home(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return service.home(db, user_id, viewer.id if viewer else None)


@router.get("/books")
def community_books(
    subject: str | None = None,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> list[dict]:
    return service.list_books(db, subject, viewer.id if viewer else None)


@router.get("/books/{book_id}")
def community_book(
    book_id: int,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return service.get_book(db, book_id, viewer.id if viewer else None)


@router.post("/books")
def community_create_book(
    body: BookCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.create_book(
        db,
        user,
        subject=body.subject,
        title=body.title,
        publisher=body.publisher,
        stage=body.stage,
        blurb=body.blurb,
    )


@router.post("/books/{book_id}/vote")
def community_vote_book(
    book_id: int,
    body: BookVoteIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.vote_book(db, user, book_id, body.score)


@router.get("/profiles/{handle}")
def community_profile(handle: str, db: Session = Depends(get_db)) -> dict:
    return service.get_profile(db, handle)


@router.get("/posts")
def community_posts(
    kind: str | None = None,
    board: str | None = None,
    q: str | None = None,
    author: str | None = None,
    book_id: int | None = None,
    topic: str | None = None,
    hashtag: str | None = None,
    exam_year: str | None = None,
    question_no: str | None = None,
    exam_type: str | None = None,
    anonymous: bool | None = None,
    group_id: int | None = None,
    sort: str | None = None,
    ids: str | None = None,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> list[dict]:
    return service.list_posts(
        db,
        kind=kind,
        board=board,
        viewer_id=viewer.id if viewer else None,
        q=q,
        author=author,
        book_id=book_id,
        topic=topic,
        hashtag=hashtag,
        exam_year=exam_year,
        question_no=question_no,
        exam_type=exam_type,
        anonymous=anonymous,
        group_id=group_id,
        sort=sort,
        ids=ids,
    )


@router.post("/posts")
def community_create_post(
    body: PostCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.create_post(
        db,
        user,
        kind=body.kind,
        board=body.board,
        title=body.title,
        body=body.body,
        cohort=body.cohort,
        highlight=body.highlight,
        book_id=body.book_id,
        anonymous=body.anonymous,
        hashtags=body.hashtags,
        topic=body.topic,
        exam_year=body.exam_year,
        question_no=body.question_no,
        exam_type=body.exam_type,
        score=body.score,
        group_id=body.group_id,
    )


@router.get("/posts/{post_id}")
def community_post(
    post_id: int,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return service.get_post(db, post_id, viewer.id if viewer else None)


@router.patch("/posts/{post_id}")
def community_update_post(
    post_id: int,
    body: PostUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.update_post(db, user, post_id, body.model_dump(exclude_unset=True))


@router.delete("/posts/{post_id}", status_code=204)
def community_delete_post(
    post_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> Response:
    service.delete_post(db, user, post_id)
    return Response(status_code=204)


@router.post("/posts/{post_id}/comments")
def community_comment(
    post_id: int,
    body: CommentCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.add_comment(
        db,
        user,
        post_id,
        body.body,
        parent_id=body.parent_id,
        anonymous=body.anonymous,
    )


@router.delete("/comments/{comment_id}", status_code=204)
def community_delete_comment(
    comment_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> Response:
    service.delete_comment(db, user, comment_id)
    return Response(status_code=204)


@router.post("/posts/{post_id}/like")
def community_like(
    post_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return service.toggle_like(db, user, post_id)


@router.get("/plan")
def community_plan(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[dict]:
    return service.list_tasks(db, user_id)


@router.post("/plan")
def community_create_task(
    body: TaskCreate,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    return service.create_task(
        db,
        user_id,
        subject=body.subject,
        title=body.title,
        due_on=body.due_on,
    )


@router.post("/plan/template")
def community_plan_template(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[dict]:
    return service.apply_sprint_template(db, user_id)


@router.patch("/plan/{task_id}")
def community_update_task(
    task_id: int,
    body: TaskUpdate,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    fields = body.model_fields_set
    return service.update_task(
        db,
        user_id,
        task_id,
        title=body.title,
        subject=body.subject,
        due_on=body.due_on,
        due_set="due_on" in fields,
        done=body.done,
    )


@router.delete("/plan/{task_id}", status_code=204)
def community_delete_task(
    task_id: int,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> Response:
    service.delete_task(db, user_id, task_id)
    return Response(status_code=204)


@router.post("/posts/{post_id}/bookmark")
def community_bookmark(
    post_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.toggle_bookmark(db, user, post_id)


@router.get("/bookmarks")
def community_bookmarks(
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> list[dict]:
    return cohort.list_bookmarks(db, user)


@router.post("/reports")
def community_report(
    body: ReportIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.report_target(
        db,
        user,
        target_type=body.target_type,
        target_id=body.target_id,
        reason=body.reason,
    )


@router.get("/me")
def community_me(
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.my_profile(db, user)


@router.get("/me/posts")
def community_my_posts(
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> list[dict]:
    return service.list_my_posts(db, user)


@router.patch("/me")
def community_update_me(
    body: ProfileUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.update_my_profile(
        db,
        user,
        name=body.name,
        grade=body.grade,
        city=body.city,
        bio=body.bio,
        match_opt_in=body.match_opt_in,
        match_subjects=body.match_subjects,
        match_slots=body.match_slots,
        share_progress=body.share_progress,
    )


@router.get("/matches")
def community_matches(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> list[dict]:
    return cohort.list_matches(db, viewer)


@router.get("/countdown")
def community_countdown() -> dict:
    return cohort.countdown_stage()


@router.get("/books/{book_id}/reviews")
def community_book_reviews(book_id: int, db: Session = Depends(get_db)) -> list[dict]:
    return cohort.list_reviews(db, book_id)


@router.post("/books/{book_id}/reviews")
def community_write_review(
    book_id: int,
    body: ReviewIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.upsert_review(
        db,
        user,
        book_id,
        used=body.used,
        stage=body.stage,
        rating=body.rating,
        body=body.body,
    )


@router.get("/polls")
def community_polls(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> list[dict]:
    return cohort.list_polls(db, viewer.id if viewer else None)


@router.post("/polls")
def community_create_poll(
    body: PollCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.create_poll(db, user, question=body.question, board=body.board, options=body.options)


@router.post("/polls/{poll_id}/vote")
def community_vote_poll(
    poll_id: int,
    body: PollVoteIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.vote_poll(db, user, poll_id, body.option_id)


@router.get("/groups")
def community_groups(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> list[dict]:
    return cohort.list_groups(db, viewer.id if viewer else None)


@router.post("/groups")
def community_create_group(
    body: GroupCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.create_group(db, user, name=body.name, subject=body.subject, blurb=body.blurb)


@router.post("/groups/{group_id}/join")
def community_join_group(
    group_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.join_group(db, user, group_id)


@router.post("/groups/{group_id}/leave")
def community_leave_group(
    group_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.leave_group(db, user, group_id)


@router.get("/challenges/today")
def community_challenge_today(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return cohort.challenge_today(db, viewer.id if viewer else None)


@router.post("/challenges/answer")
def community_challenge_answer(
    body: ChallengeAnswer,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.submit_challenge(db, user, body.item_id, body.answer)


@router.get("/leaderboard")
def community_leaderboard(db: Session = Depends(get_db)) -> dict:
    return cohort.leaderboard(db)


@router.get("/arena")
def community_arena(subject: str | None = None, db: Session = Depends(get_db)) -> list[dict]:
    return cohort.list_arena(db, subject)


@router.post("/arena")
def community_create_arena(
    body: ArenaCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.create_arena(
        db,
        user,
        subject=body.subject,
        title=body.title,
        body=body.body,
        expected_answer=body.expected_answer,
    )


@router.get("/arena/{problem_id}")
def community_arena_detail(
    problem_id: int,
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return cohort.get_arena(db, problem_id, viewer.id if viewer else None)


@router.post("/arena/{problem_id}/solutions")
def community_arena_solve(
    problem_id: int,
    body: ArenaSolutionIn,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.add_solution(db, user, problem_id, body.body)


@router.post("/arena-solutions/{solution_id}/verify")
def community_arena_verify(
    solution_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.verify_solution(db, user, solution_id)


@router.get("/resources")
def community_resources(subject: str | None = None, db: Session = Depends(get_db)) -> list[dict]:
    return cohort.list_resources(db, subject)


@router.post("/resources")
def community_create_resource(
    body: ResourceCreate,
    db: Session = Depends(get_db),
    user: User = Depends(require_auth_user),
) -> dict:
    return cohort.create_resource(
        db,
        user,
        title=body.title,
        kind=body.kind,
        subject=body.subject,
        body=body.body,
        link=body.link,
        copyright_ok=body.copyright_ok,
    )


@router.get("/trending")
def community_trending(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return cohort.trending(db, viewer.id if viewer else None)


@router.get("/intel")
async def community_intel(
    db: Session = Depends(get_db),
    viewer: User | None = Depends(optional_auth_user),
) -> dict:
    return await cohort.intel_with_ai(db, viewer.id if viewer else None)


@router.get("/quiz/lobby")
def community_quiz_lobby(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    return quiz.lobby(db, user_id)


@router.post("/quiz/matches")
def community_quiz_save(
    body: QuizMatchIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="請先登入")
    return quiz.save_match(
        db,
        user,
        stage=body.stage,
        player_score=body.player_score,
        opponent_score=body.opponent_score,
        opponent_name=body.opponent_name,
        answers=body.answers,
    )


@router.get("/feedback")
def community_feedback_mine(
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> list[dict]:
    return quiz.list_my_feedback(db, user_id)


@router.post("/feedback")
def community_feedback_create(
    body: FeedbackIn,
    db: Session = Depends(get_db),
    user_id: int = Depends(provide_user_id),
) -> dict:
    user = db.get(User, user_id)
    if user is None:
        raise HTTPException(status_code=401, detail="請先登入")
    return quiz.submit_feedback(
        db,
        user,
        kind=body.kind,
        body=body.body,
        page=body.page,
        contact=body.contact,
    )

"""Live verification: wrong x3 → mastery/Error DNA → next agent context contains state."""

from __future__ import annotations

import asyncio
import json
import sys
import uuid
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))
import os

os.chdir(BACKEND)

from sqlalchemy.orm import Session

from app.agent.schemas import AgentRunRequest, TeachingMode
from app.agent.service import AgentService
from app.application.error_dna import ErrorDNAService
from app.application.learning_loop import LearningLoopService, LearningOutcomeRequest
from app.application.student_learning_state import StudentLearningStateService
from app.database import SessionLocal
from app.guest import get_or_create_guest_user
from app.models import TopicMastery
from app.providers.base import ModelProvider
from app.providers.types import GenerateRequest, GenerateResponse, ProviderId
from app.tools.router import ToolRouter


class CapturingProvider(ModelProvider):
    """Records the context string the agent builds — no external API call."""

    provider_id = ProviderId.OLLAMA
    model = "verify-stub"

    def __init__(self) -> None:
        self.last_context: str | None = None
        self.last_message: str | None = None

    async def generate(self, request: GenerateRequest) -> GenerateResponse:
        self.last_context = request.context
        self.last_message = request.message
        return GenerateResponse(
            content="【驗證用假回覆】已收到學習狀態。",
            provider=self.provider_id,
            model=self.model,
        )


def mastery_row(db: Session, user_id: int, subject: str, topic: str) -> TopicMastery | None:
    return (
        db.query(TopicMastery)
        .filter(
            TopicMastery.user_id == user_id,
            TopicMastery.subject == subject,
            TopicMastery.topic == topic,
        )
        .one_or_none()
    )


async def main() -> None:
    subject = "高二數學"
    topic = "排列組合"
    guest = str(uuid.uuid4())
    db = SessionLocal()
    try:
        user = get_or_create_guest_user(db, guest)
        uid = user.id
        loop = LearningLoopService(db, uid)
        dna = ErrorDNAService(db, uid)
        state_svc = StudentLearningStateService(db, uid)

        before = mastery_row(db, uid, subject, topic)
        print("=== SETUP ===")
        print(f"user_id={uid} guest={guest[:8]}…")
        print(
            "mastery_before=",
            None
            if before is None
            else {
                "mastery": before.mastery_estimate,
                "attempts": before.attempts,
                "consecutive_errors": before.consecutive_errors,
            },
        )

        print("\n=== RECORD 3 INCORRECT OUTCOMES ===")
        for i in range(3):
            out = loop.record_outcome(
                LearningOutcomeRequest(
                    subject=subject,
                    topic=topic,
                    correct=False,
                    mistake_pattern="permutation_combination_confusion",
                    answer=f"wrong-answer-{i+1}",
                    ai_explanation="verify",
                    mode="tutor",
                    difficulty="easy",
                    error_type="CONCEPT_ERROR",
                    detected_misconception="混淆排列與組合",
                    concept="排列組合",
                    outcome_source="student_mark",
                    verified=True,
                    trace_id=uuid.uuid4().hex,
                )
            )
            print(
                f"  #{i+1} mastery={out.attempt.mastery} "
                f"consec={out.attempt.consecutive_errors} "
                f"delta={out.learning_trace.mastery_update}"
            )

        after = mastery_row(db, uid, subject, topic)
        profile = dna.profile(subject=subject, topic=topic)
        lean = state_svc.get(subject=subject, topic=topic)

        print("\n=== AFTER DB STATE ===")
        print(
            "mastery_after=",
            {
                "mastery": after.mastery_estimate if after else None,
                "attempts": after.attempts if after else None,
                "consecutive_errors": after.consecutive_errors if after else None,
                "last_mistake_pattern": after.last_mistake_pattern if after else None,
                "recommended_difficulty": after.recommended_difficulty if after else None,
            },
        )
        print(
            "error_dna=",
            {
                "evidence_count": profile.evidence_count,
                "top_types": [
                    (t.error_type, t.count) for t in profile.most_frequent_error_types[:3]
                ],
                "repeated": len(profile.repeated_errors),
                "notes": profile.notes[:80],
            },
        )
        print(
            "lean_state=",
            {
                "mastery": lean.mastery,
                "consecutive_in_recent": lean.recent_performance,
                "repeated_error_patterns": lean.repeated_error_patterns[:3],
                "recent_errors": lean.recent_errors[:3],
            },
        )

        db_ok = (
            after is not None
            and after.attempts >= 3
            and after.consecutive_errors >= 3
            and after.mastery_estimate is not None
            and profile.evidence_count >= 3
        )
        print("\nDB_WRITE_OK=", db_ok)

        print("\n=== NEXT AGENT TURN (does context include learner state?) ===")
        provider = CapturingProvider()
        agent = AgentService(
            db=db,
            model_provider=provider,
            tool_router=ToolRouter([]),
            user_id=uid,
        )
        res = await agent.run(
            AgentRunRequest(
                message="再給我一題排列組合練習",
                mode=TeachingMode.TUTOR,
                subject=subject,
                topic=topic,
                provider="ollama",
            )
        )
        ctx = provider.last_context or ""
        checks = {
            "has_TRUSTED_LEARNING_STATE": "[TRUSTED LEARNING STATE]" in ctx,
            "has_STUDENT_MODEL": "[TRUSTED STUDENT MODEL]" in ctx
            or "topic_state" in ctx,
            "mentions_topic": topic in ctx or "排列" in ctx,
            "mentions_consecutive_or_pattern": (
                "consecutive" in ctx
                or "permutation_combination" in ctx
                or "混淆" in ctx
                or "repeated_error" in ctx
                or "CONCEPT_ERROR" in ctx
            ),
            "has_adaptive_policy": "[TRUSTED ADAPTIVE POLICY]" in ctx,
        }
        print("context_checks=", json.dumps(checks, ensure_ascii=False, indent=2))
        print("session_id=", res.session_id, "conversation_id=", res.conversation_id)
        # Show a short excerpt around learning state
        idx = ctx.find("[TRUSTED LEARNING STATE]")
        if idx >= 0:
            print("\n--- context excerpt ---")
            print(ctx[idx : idx + 700])
        else:
            print("\n--- context head (no LEARNING STATE block) ---")
            print(ctx[:700])

        context_ok = checks["has_TRUSTED_LEARNING_STATE"] and checks[
            "mentions_consecutive_or_pattern"
        ]
        print("\nCONTEXT_INJECT_OK=", context_ok)
        print("\nOVERALL_CLOSED_LOOP_LIVE=", db_ok and context_ok)
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(main())

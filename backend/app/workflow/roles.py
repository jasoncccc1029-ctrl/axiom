"""Standard Agent Role interface and registry."""

from __future__ import annotations

import asyncio
import time
from dataclasses import dataclass, field
from typing import Any, Protocol

from sqlalchemy.orm import Session

from app.providers.base import ModelProvider
from app.workflow.budget import ContextBudgetManager, FittedContext
from app.workflow.hashing import canonical_json, sha256_text
from app.workflow.templates import TemplateStep


@dataclass
class ContextRequirements:
    artifact_kinds: list[str] = field(default_factory=list)
    tools: list[str] = field(default_factory=list)
    needs_provider: bool = False
    budget_profile: str = "workflow"


@dataclass
class ArtifactDraft:
    kind: str
    title: str
    content: dict[str, Any]


@dataclass
class RoleContext:
    run_id: str
    step_key: str
    role_id: str
    goal: str
    options: dict[str, Any]
    input_hash: str
    artifact_kind: str
    user_id: int = 1
    artifacts: dict[str, dict[str, Any]] = field(default_factory=dict)
    provider: ModelProvider | None = None
    budget: ContextBudgetManager | None = None
    db: Session | None = None
    fitted: FittedContext | None = None
    attempt: int = 1


@dataclass
class RoleResult:
    kind: str
    title: str
    content: dict[str, Any]
    status: str = "succeeded"
    llm_calls: int = 0
    error_code: str | None = None
    error_message: str | None = None


@dataclass
class ValidationReport:
    ok: bool
    issues: list[str] = field(default_factory=list)


class AgentRole(Protocol):
    role_id: str

    def get_context_requirements(self) -> ContextRequirements: ...

    async def execute(self, context: RoleContext) -> RoleResult: ...

    def validate(self, result: RoleResult) -> ValidationReport: ...

    async def retry(
        self,
        context: RoleContext,
        previous: RoleResult | None,
        report: ValidationReport | None,
    ) -> RoleResult: ...


class FakeRole:
    role_id = "fake"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements()

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.kind and result.content:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["empty_output"])

    async def execute(self, context: RoleContext) -> RoleResult:
        delay_ms = int(context.options.get("delay_ms") or 0)
        if delay_ms > 0:
            await asyncio.sleep(delay_ms / 1000)
        block_ms = int(context.options.get("block_in_thread_ms") or 0)
        if block_ms > 0:
            await asyncio.to_thread(time.sleep, block_ms / 1000)
        fail_once = str(context.options.get("fail_once_step") or "")
        if fail_once == context.step_key and int(context.attempt) <= 1:
            return RoleResult(
                kind=context.artifact_kind,
                title=context.step_key,
                content={},
                status="failed",
                error_code="invalid_output",
                error_message="simulated step failure",
            )
        content = {
            "run_id": context.run_id,
            "step_key": context.step_key,
            "goal": context.goal,
            "ok": True,
        }
        return RoleResult(kind=context.artifact_kind, title=context.step_key, content=content)

    async def retry(
        self,
        context: RoleContext,
        previous: RoleResult | None,
        report: ValidationReport | None,
    ) -> RoleResult:
        return await self.execute(context)


class FakeDeliverRole(FakeRole):
    role_id = "fake_deliver"

    async def execute(self, context: RoleContext) -> RoleResult:
        result = await super().execute(context)
        if result.status == "succeeded":
            result.content["delivered"] = True
        return result


def checksum_for(content: dict[str, Any]) -> str:
    return sha256_text(canonical_json(content))


def step_artifact_kind(step: TemplateStep) -> str:
    return step.artifact_kind


_REGISTRY: dict[str, AgentRole] | None = None


def get_role(role_id: str) -> AgentRole:
    registry = role_registry()
    role = registry.get(role_id)
    if role is None:
        raise KeyError(role_id)
    return role


def role_registry() -> dict[str, AgentRole]:
    global _REGISTRY
    if _REGISTRY is None:
        from app.workflow.lesson_roles import LESSON_ROLES
        from app.workflow.verify_roles import VERIFY_ROLES

        _REGISTRY = {
            FakeRole.role_id: FakeRole(),
            FakeDeliverRole.role_id: FakeDeliverRole(),
            **LESSON_ROLES,
            **VERIFY_ROLES,
        }
    return _REGISTRY

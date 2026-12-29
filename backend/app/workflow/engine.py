"""Workflow engine: create runs, resolve DAG readiness, execute roles."""

from __future__ import annotations

import json
import uuid
from datetime import timedelta
from typing import Any

from sqlalchemy.orm import Session, sessionmaker

from app.config import settings
from app.models import (
    WorkflowArtifact,
    WorkflowEdge,
    WorkflowJob,
    WorkflowLlmCall,
    WorkflowRun,
    WorkflowStep,
    utcnow,
)
from app.providers.base import ModelProvider
from app.workflow.budget import ContextBudgetManager
from app.workflow.errors import RoleError
from app.workflow.hashing import artifact_key_for, canonical_json, input_hash_for, quota_key_for
from app.workflow.queue import WorkflowQueue
from app.workflow.roles import RoleContext, checksum_for, get_role
from app.workflow.store import (
    add_event,
    get_run,
    get_step,
    insert_artifact_idempotent,
    list_steps,
    parse_json,
    record_delivery_idempotent,
    record_quota_idempotent,
    touch_run,
)
from app.workflow.templates import get_template


TERMINAL_RUN = {"succeeded", "succeeded_with_warnings", "failed", "cancelled"}


class WorkflowEngine:
    def __init__(
        self,
        session_factory: sessionmaker,
        queue: WorkflowQueue,
        provider: ModelProvider | None = None,
    ) -> None:
        self.session_factory = session_factory
        self.queue = queue
        self.provider = provider
        self.budget = ContextBudgetManager()

    def create_run(
        self,
        db: Session,
        *,
        user_id: int,
        goal: str,
        template_id: str,
        options: dict[str, Any] | None = None,
    ) -> WorkflowRun:
        template = get_template(template_id)
        options = dict(options or {})
        run_id = uuid.uuid4().hex
        payload = {"goal": goal, "options": options}
        run = WorkflowRun(
            run_id=run_id,
            user_id=user_id,
            template_id=template.template_id,
            goal_text=goal,
            status="queued",
            provider=getattr(self.provider, "name", None),
            model=getattr(self.provider, "model", None),
            input_json=canonical_json(payload),
            progress_total=len(template.steps),
        )
        db.add(run)
        db.flush()
        first_key = template.steps[0].step_key
        for spec in template.steps:
            step_payload = {"goal": goal, "options": options, "step_key": spec.step_key}
            db.add(
                WorkflowStep(
                    run_id=run_id,
                    step_key=spec.step_key,
                    role_id=spec.role_id,
                    status="ready" if spec.step_key == first_key else "pending",
                    input_hash=input_hash_for(goal, spec.step_key, step_payload),
                    input_json=canonical_json(step_payload),
                    max_attempts=2,
                )
            )
            for dep in spec.depends_on:
                db.add(
                    WorkflowEdge(
                        run_id=run_id,
                        from_step=dep,
                        to_step=spec.step_key,
                        edge_type="depends",
                    )
                )
        db.add(WorkflowJob(run_id=run_id, step_key=first_key, status="queued"))
        run.status = "running"
        run.started_at = utcnow()
        run.current_step_key = first_key
        add_event(db, run_id, "created", payload={"template_id": template_id})
        add_event(db, run_id, "queued", step_key=first_key)
        db.commit()
        db.refresh(run)
        return run

    def pause(self, db: Session, run: WorkflowRun) -> WorkflowRun:
        if run.status in TERMINAL_RUN:
            return run
        run.status = "paused"
        touch_run(run)
        add_event(db, run.run_id, "paused")
        db.commit()
        db.refresh(run)
        return run

    def resume(self, db: Session, run: WorkflowRun) -> WorkflowRun:
        if run.status not in {"paused", "waiting_user"}:
            return run
        run.status = "running"
        touch_run(run)
        add_event(db, run.run_id, "resumed")
        self._enqueue_ready_steps(db, run)
        db.commit()
        db.refresh(run)
        return run

    def cancel(self, db: Session, run: WorkflowRun) -> WorkflowRun:
        if run.status in TERMINAL_RUN:
            return run
        run.status = "cancelled"
        run.completed_at = utcnow()
        touch_run(run)
        jobs = db.query(WorkflowJob).filter(WorkflowJob.run_id == run.run_id).all()
        for job in jobs:
            if job.status in {"queued", "retry_wait", "leased"}:
                job.status = "cancelled"
                job.lease_owner = None
                job.lease_token = None
                job.lease_until = None
        for step in list_steps(db, run.run_id):
            if step.status in {"pending", "ready", "leased", "running", "retry_wait"}:
                step.status = "cancelled"
        add_event(db, run.run_id, "cancelled")
        db.commit()
        db.refresh(run)
        return run

    async def execute_claimed_job(self, claim: dict[str, Any]) -> None:
        db = self.session_factory()
        try:
            run = get_run(db, claim["run_id"])
            step = get_step(db, claim["run_id"], claim["step_key"])
            job = db.get(WorkflowJob, claim["id"])
            if run is None or step is None or job is None:
                return
            if not self.queue.owns_lease(job.id, claim["lease_token"]):
                return
            if run.status == "cancelled":
                job.status = "cancelled"
                db.commit()
                return
            if run.status == "paused":
                job.status = "queued"
                job.lease_owner = None
                job.lease_token = None
                job.lease_until = None
                db.commit()
                return

            artifact_kind = self._artifact_kind(run.template_id, step.step_key)
            artifact_key = artifact_key_for(
                run.run_id, step.step_key, artifact_kind, step.input_hash
            )
            existing = (
                db.query(WorkflowArtifact)
                .filter(
                    WorkflowArtifact.artifact_key == artifact_key,
                    WorkflowArtifact.is_current.is_(True),
                )
                .one_or_none()
            )
            if existing is not None:
                add_event(
                    db,
                    run.run_id,
                    "artifact_reused",
                    step_key=step.step_key,
                    payload={"artifact_key": artifact_key},
                )
                self._mark_step_succeeded(db, run, step, job, existing)
                db.commit()
                return

            step.status = "running"
            step.started_at = utcnow()
            step.attempt = int(step.attempt) + 1
            step.execution_count = int(step.execution_count) + 1
            run.current_step_key = step.step_key
            add_event(db, run.run_id, "step_started", step_key=step.step_key)
            db.commit()

            options = parse_json(run.input_json).get("options") or {}
            delay_ms = int((options or {}).get("delay_ms") or 0) if isinstance(options, dict) else 0
            if delay_ms > 0:
                import asyncio

                await asyncio.sleep(delay_ms / 1000)
            role = get_role(step.role_id)
            if (
                role.get_context_requirements().needs_provider
                and int(run.llm_calls_used) >= int(settings.workflow_max_llm_calls)
            ):
                self._handle_step_error(
                    claim, "budget_exceeded", "已達 Workflow LLM 呼叫上限", retryable=False
                )
                return
            context = self._build_context(db, run, step, artifact_kind, options)
            try:
                if step.attempt > 1:
                    result = await role.retry(context, None, None)
                else:
                    result = await role.execute(context)
                report = role.validate(result)
                if result.status != "succeeded" or not report.ok:
                    code = result.error_code or "invalid_output"
                    raise RoleError(code, result.error_message or ",".join(report.issues) or code)
            except RoleError as exc:
                db.rollback()
                self._handle_step_error(claim, exc.code, exc.message, retryable=exc.retryable)
                return

            db.refresh(run)
            db.refresh(job)
            db.refresh(step)
            if run.status == "cancelled" or not self.queue.owns_lease(job.id, claim["lease_token"]):
                db.rollback()
                return

            artifact = insert_artifact_idempotent(
                db,
                run_id=run.run_id,
                step_key=step.step_key,
                artifact_key=artifact_key,
                kind=result.kind,
                title=result.title,
                content=result.content,
                input_hash=step.input_hash,
            )
            if result.llm_calls:
                self._record_llm_success(db, run, step, result.llm_calls)
            if step.role_id in {"fake_deliver", "deliver"}:
                record_delivery_idempotent(db, run_id=run.run_id)
            step.output_json = canonical_json(
                {"artifact_key": artifact.artifact_key, "checksum": checksum_for(result.content)}
            )
            add_event(
                db,
                run.run_id,
                "step_executed",
                step_key=step.step_key,
                payload={"artifact_key": artifact.artifact_key},
            )
            if step.role_id in {"math_verify", "structural_verify", "critic"}:
                add_event(
                    db,
                    run.run_id,
                    "verified",
                    step_key=step.step_key,
                    payload=_verification_event_payload(step.role_id, result.content),
                )
                gate = self._verification_gate(db, run, step, result.content)
                if gate == "retry":
                    self._release_job(job)
                    db.commit()
                    return
                if gate == "fail":
                    self._release_job(job, status="failed")
                    db.commit()
                    return
            self._mark_step_succeeded(db, run, step, job, artifact)
            db.commit()
        except Exception as exc:
            db.rollback()
            self._handle_step_error(claim, "provider_unavailable", str(exc)[:500], retryable=True)
        finally:
            db.close()

    def recover_interrupted_runs(self, db: Session) -> None:
        runs = db.query(WorkflowRun).filter(WorkflowRun.status == "running").all()
        for run in runs:
            for step in list_steps(db, run.run_id):
                if step.status in {"running", "leased"}:
                    step.status = "ready"
            self._enqueue_ready_steps(db, run)
            add_event(db, run.run_id, "recovered")
        db.commit()

    def _build_context(
        self,
        db: Session,
        run: WorkflowRun,
        step: WorkflowStep,
        artifact_kind: str,
        options: dict[str, Any],
    ) -> RoleContext:
        role = get_role(step.role_id)
        requirements = role.get_context_requirements()
        artifacts = self._load_artifacts(db, run.run_id, requirements.artifact_kinds, step.step_key)
        merged_options = dict(options) if isinstance(options, dict) else {}
        step_payload = parse_json(step.input_json)
        if isinstance(step_payload, dict):
            merged_options.update(
                {key: value for key, value in step_payload.items() if key in {"revision", "retry_reason"}}
            )
        return RoleContext(
            run_id=run.run_id,
            step_key=step.step_key,
            role_id=step.role_id,
            goal=run.goal_text,
            options=merged_options,
            input_hash=step.input_hash,
            artifact_kind=artifact_kind,
            user_id=run.user_id,
            artifacts=artifacts,
            provider=self.provider,
            budget=self.budget,
            db=db,
            attempt=int(step.attempt),
        )

    def _load_artifacts(
        self,
        db: Session,
        run_id: str,
        kinds: list[str],
        step_key: str = "",
    ) -> dict[str, Any]:
        rows = (
            db.query(WorkflowArtifact)
            .filter(WorkflowArtifact.run_id == run_id, WorkflowArtifact.is_current.is_(True))
            .order_by(WorkflowArtifact.id.asc())
            .all()
        )
        loaded: dict[str, Any] = {}
        section_key = step_key.split(".", 1)[1] if "." in step_key else ""
        for kind in kinds:
            matched = [row for row in rows if row.kind == kind]
            parsed = [parse_json(row.content_text) for row in matched]
            if kind == "section":
                loaded["sections"] = parsed
                current = next(
                    (
                        parse_json(row.content_text)
                        for row in matched
                        if row.step_key == f"content.{section_key}"
                    ),
                    None,
                )
                if current:
                    loaded["section"] = current
            elif kind in {"math_report", "structural_report", "critic_report"}:
                loaded[f"{kind}s"] = parsed
                current_row = next(
                    (row for row in reversed(matched) if section_key and row.step_key.endswith(f".{section_key}")),
                    matched[-1] if matched else None,
                )
                if current_row is not None:
                    loaded[kind] = parse_json(current_row.content_text)
            elif matched:
                loaded[kind] = parsed[-1]
        return loaded

    def _record_llm_success(
        self,
        db: Session,
        run: WorkflowRun,
        step: WorkflowStep,
        llm_calls: int,
    ) -> None:
        call_key = f"{run.run_id}:{step.step_key}:{step.attempt}"
        existing = db.query(WorkflowLlmCall).filter(WorkflowLlmCall.call_key == call_key).one_or_none()
        if existing is None:
            call = WorkflowLlmCall(
                call_key=call_key,
                run_id=run.run_id,
                step_key=step.step_key,
                request_hash=step.input_hash,
                status="completed",
                completed_at=utcnow(),
            )
            db.add(call)
            db.flush()
            quota_key = quota_key_for(run.run_id, step.id, call.id)
            call.quota_key = quota_key
            if record_quota_idempotent(
                db, quota_key=quota_key, user_id=run.user_id, run_id=run.run_id
            ):
                run.llm_calls_used = int(run.llm_calls_used) + llm_calls

    def _handle_step_error(
        self,
        claim: dict[str, Any],
        code: str,
        message: str,
        *,
        retryable: bool,
    ) -> None:
        db = self.session_factory()
        try:
            run = get_run(db, claim["run_id"])
            step = get_step(db, claim["run_id"], claim["step_key"])
            job = db.get(WorkflowJob, claim["id"])
            if run is None or step is None or job is None:
                return
            if job.lease_token != claim["lease_token"]:
                return
            can_retry = retryable and int(step.attempt) < int(step.max_attempts) and code != "budget_exceeded"
            if can_retry and run.status == "running":
                step.status = "retry_wait"
                step.error_message = message[:500]
                job.status = "retry_wait"
                job.available_at = utcnow() + timedelta(seconds=0.2)
                job.lease_owner = None
                job.lease_token = None
                job.lease_until = None
                add_event(
                    db,
                    run.run_id,
                    "retried",
                    step_key=step.step_key,
                    payload={"code": code, "attempt": step.attempt},
                )
                db.commit()
                return
            step.status = "failed"
            step.error_message = message[:500]
            job.status = "failed"
            job.lease_owner = None
            job.lease_token = None
            job.lease_until = None
            run.status = "failed"
            run.error_code = code
            run.error_message = message[:500]
            run.completed_at = utcnow()
            add_event(db, run.run_id, "failed", step_key=step.step_key, payload={"error": message, "code": code})
            db.commit()
        finally:
            db.close()

    def _mark_step_succeeded(
        self,
        db: Session,
        run: WorkflowRun,
        step: WorkflowStep,
        job: WorkflowJob,
        artifact: WorkflowArtifact,
    ) -> None:
        already_succeeded = step.status == "succeeded"
        step.status = "succeeded"
        step.completed_at = step.completed_at or utcnow()
        step.error_message = None
        job.status = "succeeded"
        job.lease_owner = None
        job.lease_token = None
        job.lease_until = None
        db.flush()
        if not already_succeeded:
            run.checkpoint_seq = int(run.checkpoint_seq) + 1
        run.progress_done = (
            db.query(WorkflowStep)
            .filter(WorkflowStep.run_id == run.run_id, WorkflowStep.status == "succeeded")
            .count()
        )
        add_event(
            db,
            run.run_id,
            "checkpoint",
            step_key=step.step_key,
            payload={"checkpoint_seq": run.checkpoint_seq, "artifact_id": artifact.id},
        )
        self._enqueue_ready_steps(db, run)
        remaining = (
            db.query(WorkflowStep)
            .filter(
                WorkflowStep.run_id == run.run_id,
                WorkflowStep.status.notin_(["succeeded", "skipped", "cancelled"]),
            )
            .count()
        )
        if remaining == 0 and run.status == "running":
            run.status = "succeeded"
            run.completed_at = utcnow()
            run.current_step_key = step.step_key
            add_event(db, run.run_id, "delivered")
        touch_run(run)

    def _enqueue_ready_steps(self, db: Session, run: WorkflowRun) -> None:
        if run.status != "running":
            return
        steps = {step.step_key: step for step in list_steps(db, run.run_id)}
        edges = db.query(WorkflowEdge).filter(WorkflowEdge.run_id == run.run_id).all()
        deps: dict[str, list[str]] = {key: [] for key in steps}
        for edge in edges:
            if edge.edge_type == "depends":
                deps.setdefault(edge.to_step, []).append(edge.from_step)
        ready_keys = []
        template = get_template(run.template_id)
        order = {spec.step_key: index for index, spec in enumerate(template.steps)}
        for key, step in steps.items():
            if step.status not in {"pending", "ready", "retry_wait"}:
                continue
            upstream = deps.get(key) or []
            if all(steps[item].status in {"succeeded", "skipped"} for item in upstream):
                if step.status != "retry_wait":
                    step.status = "ready"
                ready_keys.append(key)
        ready_keys.sort(key=lambda item: order.get(item, 999))
        if not ready_keys:
            return
        next_key = ready_keys[0]
        existing = (
            db.query(WorkflowJob)
            .filter(WorkflowJob.run_id == run.run_id, WorkflowJob.step_key == next_key)
            .one_or_none()
        )
        if existing is None:
            db.add(WorkflowJob(run_id=run.run_id, step_key=next_key, status="queued"))
            add_event(db, run.run_id, "queued", step_key=next_key)
        elif existing.status in {"cancelled", "failed"}:
            return
        elif existing.status in {"leased", "retry_wait"}:
            return
        elif existing.status == "succeeded":
            existing.status = "queued"
            existing.available_at = utcnow()
            existing.lease_owner = None
            existing.lease_token = None
            existing.lease_until = None
            add_event(db, run.run_id, "queued", step_key=next_key)
        else:
            existing.status = "queued"
            existing.available_at = utcnow()

    def _release_job(self, job: WorkflowJob, status: str = "succeeded") -> None:
        job.status = status
        job.lease_owner = None
        job.lease_token = None
        job.lease_until = None

    def _verification_gate(
        self,
        db: Session,
        run: WorkflowRun,
        step: WorkflowStep,
        content: dict[str, Any],
    ) -> str:
        section_key = step.step_key.split(".", 1)[-1]
        failed = False
        reason = ""
        if step.role_id == "math_verify":
            failed = content.get("overall") == "FAILED" or int(content.get("failed_count") or 0) > 0
            reason = "math_failed"
        elif step.role_id == "structural_verify":
            failed = content.get("status") != "pass"
            reason = "structural_failed"
        elif step.role_id == "critic":
            failed = content.get("verdict") == "needs_revision"
            reason = "critic_needs_revision"
        if not failed:
            return "pass"
        if self._reopen_section(db, run, section_key, reason):
            return "retry"
        step.status = "failed"
        step.error_message = f"{reason}: 已達重試上限"
        run.status = "failed"
        run.error_code = reason
        run.error_message = f"{section_key} 驗證失敗且已達重試上限"
        run.completed_at = utcnow()
        add_event(
            db,
            run.run_id,
            "failed",
            step_key=step.step_key,
            payload={"code": reason, "section_key": section_key},
        )
        touch_run(run)
        return "fail"

    def _reopen_section(self, db: Session, run: WorkflowRun, section_key: str, reason: str) -> bool:
        pipeline = [
            f"content.{section_key}",
            f"math_verify.{section_key}",
            f"structural_verify.{section_key}",
            f"critic.{section_key}",
        ]
        steps = {item.step_key: item for item in list_steps(db, run.run_id)}
        content_step = steps.get(pipeline[0])
        if content_step is None:
            return False
        if int(content_step.execution_count) >= int(content_step.max_attempts):
            return False
        for key in pipeline:
            item = steps.get(key)
            if item is None:
                return False
            if key != pipeline[0] and int(item.execution_count) >= int(item.max_attempts):
                return False
        revision = int(parse_json(content_step.input_json).get("revision") or 1) + 1
        for key in pipeline:
            item = steps[key]
            payload = parse_json(item.input_json)
            payload["revision"] = revision
            payload["retry_reason"] = reason
            item.input_json = canonical_json(payload)
            item.input_hash = input_hash_for(run.goal_text, item.step_key, payload)
            item.status = "pending"
            item.error_message = None
            item.completed_at = None
            for artifact in (
                db.query(WorkflowArtifact)
                .filter(
                    WorkflowArtifact.run_id == run.run_id,
                    WorkflowArtifact.step_key == key,
                    WorkflowArtifact.is_current.is_(True),
                )
                .all()
            ):
                artifact.is_current = False
            job = (
                db.query(WorkflowJob)
                .filter(WorkflowJob.run_id == run.run_id, WorkflowJob.step_key == key)
                .one_or_none()
            )
            if job is not None and job.status not in {"leased"}:
                job.status = "queued" if key == pipeline[0] else "succeeded"
                job.lease_owner = None
                job.lease_token = None
                job.lease_until = None
                job.available_at = utcnow()
        content_step.status = "ready"
        run.progress_done = (
            db.query(WorkflowStep)
            .filter(WorkflowStep.run_id == run.run_id, WorkflowStep.status == "succeeded")
            .count()
        )
        add_event(
            db,
            run.run_id,
            "section_retry",
            step_key=pipeline[0],
            payload={"section_key": section_key, "reason": reason, "revision": revision},
        )
        self._enqueue_ready_steps(db, run)
        touch_run(run)
        return True

    def _artifact_kind(self, template_id: str, step_key: str) -> str:
        template = get_template(template_id)
        for spec in template.steps:
            if spec.step_key == step_key:
                return spec.artifact_kind
        return "probe"


def _verification_event_payload(role_id: str, content: dict[str, Any]) -> dict[str, Any]:
    if role_id == "math_verify":
        return {
            "overall": content.get("overall"),
            "failed_count": content.get("failed_count"),
            "not_verifiable_count": content.get("not_verifiable_count"),
        }
    if role_id == "structural_verify":
        return {"status": content.get("status"), "issues": content.get("issues")}
    return {"verdict": content.get("verdict"), "issues": content.get("issues")}

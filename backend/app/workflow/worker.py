"""Single in-process workflow worker. Heartbeat runs independently of step work."""

from __future__ import annotations

import asyncio
import uuid

from sqlalchemy.orm import sessionmaker

from app.config import settings
from app.providers.factory import get_provider
from app.workflow.engine import WorkflowEngine
from app.workflow.fake_provider import FakeWorkflowProvider
from app.workflow.queue import WorkflowQueue
from app.workflow.store import get_run


class WorkflowWorker:
    def __init__(
        self,
        session_factory: sessionmaker,
        queue: WorkflowQueue,
        engine: WorkflowEngine,
    ) -> None:
        self.session_factory = session_factory
        self.queue = queue
        self.engine = engine
        self.worker_id = f"worker-{uuid.uuid4().hex[:12]}"
        self._task: asyncio.Task | None = None
        self._stop = asyncio.Event()

    async def start(self) -> None:
        if not settings.workflow_worker_enabled:
            return
        self._stop.clear()
        await asyncio.to_thread(self.queue.expire_foreign_leases, self.worker_id)
        db = self.session_factory()
        try:
            await asyncio.to_thread(self.engine.recover_interrupted_runs, db)
        finally:
            db.close()
        self._task = asyncio.create_task(self._loop(), name="axiom-workflow-worker")

    async def stop(self) -> None:
        self._stop.set()
        if self._task is not None:
            self._task.cancel()
            try:
                await self._task
            except asyncio.CancelledError:
                pass
            self._task = None

    async def _loop(self) -> None:
        poll = max(0.1, float(settings.workflow_poll_seconds))
        while not self._stop.is_set():
            try:
                claim = await asyncio.to_thread(self.queue.claim, self.worker_id)
                if claim is None:
                    try:
                        await asyncio.wait_for(self._stop.wait(), timeout=poll)
                    except asyncio.TimeoutError:
                        continue
                    break
                await self._run_claim(claim)
            except asyncio.CancelledError:
                raise
            except Exception:
                try:
                    await asyncio.wait_for(self._stop.wait(), timeout=poll)
                except asyncio.TimeoutError:
                    continue

    async def _run_claim(self, claim: dict) -> None:
        stop_heartbeat = asyncio.Event()
        heartbeat = asyncio.create_task(
            self._heartbeat_loop(claim["id"], claim["lease_token"], stop_heartbeat),
            name=f"axiom-workflow-heartbeat-{claim['id']}",
        )
        try:
            await self.engine.execute_claimed_job(claim)
        finally:
            stop_heartbeat.set()
            heartbeat.cancel()
            try:
                await heartbeat
            except asyncio.CancelledError:
                pass

    async def _heartbeat_loop(
        self,
        job_id: int,
        lease_token: str,
        stop_heartbeat: asyncio.Event,
    ) -> None:
        interval = max(0.2, float(settings.workflow_heartbeat_seconds))
        while not stop_heartbeat.is_set():
            try:
                await asyncio.wait_for(stop_heartbeat.wait(), timeout=interval)
                break
            except asyncio.TimeoutError:
                alive = await asyncio.to_thread(self.queue.heartbeat, job_id, lease_token)
                if not alive:
                    break


def resolve_workflow_provider():
    if settings.workflow_use_fake_provider:
        return FakeWorkflowProvider()
    return get_provider()


def build_worker(session_factory: sessionmaker, engine_bind) -> WorkflowWorker:  # type: ignore[no-untyped-def]
    queue = WorkflowQueue(engine_bind, lease_seconds=settings.workflow_lease_seconds)
    workflow_engine = WorkflowEngine(session_factory, queue, provider=resolve_workflow_provider())
    return WorkflowWorker(session_factory, queue, workflow_engine)


def run_is_active(session_factory: sessionmaker, run_id: str) -> bool:
    db = session_factory()
    try:
        run = get_run(db, run_id)
        return run is not None and run.status == "running"
    finally:
        db.close()

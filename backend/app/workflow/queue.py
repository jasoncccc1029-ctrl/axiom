"""Job queue with dialect-safe lease claims for SQLite and Postgres."""

from __future__ import annotations

import uuid
from datetime import timedelta

from sqlalchemy import text
from sqlalchemy.engine import Engine

from app.models import utcnow


def _iso(value) -> str | None:  # type: ignore[no-untyped-def]
    if value is None:
        return None
    return value.isoformat(sep=" ")


class WorkflowQueue:
    def __init__(self, engine: Engine, *, lease_seconds: int) -> None:
        self.engine = engine
        self.lease_seconds = max(5, int(lease_seconds))

    def claim(self, worker_id: str) -> dict | None:
        if self.engine.dialect.name == "sqlite":
            return self._claim_sqlite(worker_id)
        return self._claim_postgres(worker_id)

    def _claim_sqlite(self, worker_id: str) -> dict | None:
        now = utcnow()
        lease_until = now + timedelta(seconds=self.lease_seconds)
        token = uuid.uuid4().hex
        raw = self.engine.raw_connection()
        try:
            raw.isolation_level = None
            cursor = raw.cursor()
            cursor.execute("BEGIN IMMEDIATE")
            cursor.execute(
                """
                SELECT jobs.id, jobs.run_id, jobs.step_key, jobs.attempt
                FROM workflow_jobs AS jobs
                JOIN workflow_runs AS runs ON runs.run_id = jobs.run_id
                WHERE runs.status = 'running'
                  AND (
                    (jobs.status IN ('queued', 'retry_wait') AND jobs.available_at <= ?)
                    OR (jobs.status = 'leased' AND jobs.lease_until IS NOT NULL AND jobs.lease_until < ?)
                  )
                ORDER BY jobs.priority DESC, jobs.created_at ASC, jobs.id ASC
                LIMIT 1
                """,
                (_iso(now), _iso(now)),
            )
            row = cursor.fetchone()
            if row is None:
                cursor.execute("COMMIT")
                return None
            job_id, run_id, step_key, attempt = row
            cursor.execute(
                """
                UPDATE workflow_jobs
                SET status = 'leased',
                    lease_owner = ?,
                    lease_token = ?,
                    lease_until = ?,
                    attempt = ?,
                    updated_at = ?
                WHERE id = ?
                """,
                (worker_id, token, _iso(lease_until), int(attempt) + 1, _iso(now), job_id),
            )
            cursor.execute("COMMIT")
            return {
                "id": job_id,
                "run_id": run_id,
                "step_key": step_key,
                "lease_token": token,
                "lease_owner": worker_id,
            }
        except Exception:
            try:
                raw.cursor().execute("ROLLBACK")
            except Exception:
                pass
            raise
        finally:
            raw.close()

    def _claim_postgres(self, worker_id: str) -> dict | None:
        now = utcnow()
        lease_until = now + timedelta(seconds=self.lease_seconds)
        token = uuid.uuid4().hex
        with self.engine.begin() as connection:
            row = connection.execute(
                text(
                    """
                    SELECT jobs.id, jobs.run_id, jobs.step_key, jobs.attempt
                    FROM workflow_jobs AS jobs
                    JOIN workflow_runs AS runs ON runs.run_id = jobs.run_id
                    WHERE runs.status = 'running'
                      AND (
                        (jobs.status IN ('queued', 'retry_wait') AND jobs.available_at <= :now)
                        OR (jobs.status = 'leased' AND jobs.lease_until IS NOT NULL AND jobs.lease_until < :now)
                      )
                    ORDER BY jobs.priority DESC, jobs.created_at ASC, jobs.id ASC
                    LIMIT 1
                    FOR UPDATE OF jobs SKIP LOCKED
                    """
                ),
                {"now": now},
            ).first()
            if row is None:
                return None
            job_id, run_id, step_key, attempt = row
            connection.execute(
                text(
                    """
                    UPDATE workflow_jobs
                    SET status = 'leased',
                        lease_owner = :worker_id,
                        lease_token = :token,
                        lease_until = :lease_until,
                        attempt = :attempt,
                        updated_at = :now
                    WHERE id = :job_id
                    """
                ),
                {
                    "worker_id": worker_id,
                    "token": token,
                    "lease_until": lease_until,
                    "attempt": int(attempt) + 1,
                    "now": now,
                    "job_id": job_id,
                },
            )
            return {
                "id": job_id,
                "run_id": run_id,
                "step_key": step_key,
                "lease_token": token,
                "lease_owner": worker_id,
            }

    def heartbeat(self, job_id: int, lease_token: str) -> bool:
        now = utcnow()
        lease_until = now + timedelta(seconds=self.lease_seconds)
        with self.engine.begin() as connection:
            result = connection.execute(
                text(
                    """
                    UPDATE workflow_jobs
                    SET lease_until = :lease_until, updated_at = :updated_at
                    WHERE id = :job_id
                      AND lease_token = :lease_token
                      AND status = 'leased'
                    """
                ),
                {
                    "lease_until": lease_until,
                    "updated_at": now,
                    "job_id": job_id,
                    "lease_token": lease_token,
                },
            )
            return bool(result.rowcount)

    def expire_foreign_leases(self, worker_id: str) -> int:
        """On process start, make leftover leases immediately reclaimable."""
        now = utcnow()
        expired = now - timedelta(seconds=1)
        with self.engine.begin() as connection:
            result = connection.execute(
                text(
                    """
                    UPDATE workflow_jobs
                    SET lease_until = :expired, updated_at = :updated_at
                    WHERE status = 'leased'
                      AND (lease_owner IS NULL OR lease_owner != :worker_id)
                    """
                ),
                {"expired": expired, "updated_at": now, "worker_id": worker_id},
            )
            return int(result.rowcount or 0)

    def owns_lease(self, job_id: int, lease_token: str) -> bool:
        with self.engine.connect() as connection:
            row = connection.execute(
                text(
                    """
                    SELECT 1 FROM workflow_jobs
                    WHERE id = :job_id AND lease_token = :lease_token AND status = 'leased'
                    """
                ),
                {"job_id": job_id, "lease_token": lease_token},
            ).first()
            return row is not None

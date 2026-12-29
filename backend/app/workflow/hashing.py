"""Stable hashes for workflow input and artifacts."""

from __future__ import annotations

import hashlib
import json
from typing import Any


def canonical_json(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def sha256_text(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def input_hash_for(goal: str, step_key: str, payload: dict[str, Any]) -> str:
    return sha256_text(canonical_json({"goal": goal, "step_key": step_key, "payload": payload}))


def artifact_key_for(run_id: str, step_key: str, kind: str, input_hash: str) -> str:
    return f"{run_id}:{step_key}:{kind}:{input_hash}"


def quota_key_for(run_id: str, step_id: int, llm_call_id: int) -> str:
    return f"{run_id}:{step_id}:{llm_call_id}"


def delivery_key_for(run_id: str) -> str:
    return f"{run_id}:material"

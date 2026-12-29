"""HTTP schemas for P0 workflow APIs."""

from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class WorkflowCreateRequest(BaseModel):
    goal: str = Field(..., min_length=1, max_length=4000)
    template_id: str = "p0_probe"
    options: dict[str, Any] = Field(default_factory=dict)


class WorkflowStepOut(BaseModel):
    step_key: str
    role_id: str
    status: str
    attempt: int
    execution_count: int
    error_message: str | None = None


class WorkflowArtifactOut(BaseModel):
    id: int
    artifact_key: str
    step_key: str
    kind: str
    title: str
    checksum: str
    content_text: str


class WorkflowRunOut(BaseModel):
    run_id: str
    template_id: str
    goal_text: str
    status: str
    current_step_key: str | None
    checkpoint_seq: int
    progress_done: int
    progress_total: int
    llm_calls_used: int
    error_code: str | None = None
    error_message: str | None = None
    steps: list[WorkflowStepOut] = Field(default_factory=list)
    artifacts: list[WorkflowArtifactOut] = Field(default_factory=list)


class WorkflowEventOut(BaseModel):
    id: int
    step_key: str | None
    event_type: str
    payload_json: str
    created_at: str


class WorkflowTemplateOut(BaseModel):
    template_id: str
    steps: list[str]

"""Deterministic provider for tests and local P1 dry-runs. No network."""

from __future__ import annotations

import json

from app.providers.base import ModelProvider
from app.providers.types import GenerateRequest, GenerateResponse, ProviderId


class FakeWorkflowProvider(ModelProvider):
    provider_id = ProviderId.OLLAMA
    model = "fake-workflow"

    def __init__(
        self,
        *,
        fail_once_on: str | None = None,
        wrong_math_once_on: str | None = None,
        wrong_math_always_on: str | None = None,
        missing_answer_on: str | None = None,
        critic_needs_revision_once_on: str | None = None,
    ) -> None:
        self.fail_once_on = fail_once_on
        self.wrong_math_once_on = wrong_math_once_on
        self.wrong_math_always_on = wrong_math_always_on
        self.missing_answer_on = missing_answer_on
        self.critic_needs_revision_once_on = critic_needs_revision_once_on
        self.calls: list[str] = []
        self._failed = False
        self._wrong_math_emitted = False
        self._critic_failed = False

    async def generate(self, request: GenerateRequest) -> GenerateResponse:
        marker = request.message
        self.calls.append(marker[:80])
        if self.fail_once_on and self.fail_once_on in marker and not self._failed:
            self._failed = True
            raise RuntimeError("provider_unavailable: simulated failure")
        content = _scripted_content(marker, self)
        return GenerateResponse(
            content=content,
            provider=self.provider_id,
            model=self.model,
        )


def _section_key(message: str) -> str:
    for line in message.splitlines():
        if line.startswith("SECTION_KEY:"):
            return line.split(":", 1)[1].strip()
    return ""


def _scripted_content(message: str, provider: FakeWorkflowProvider) -> str:
    if "TASK:understand" in message:
        return json.dumps(
            {
                "level": "高中",
                "subject": "數學",
                "topic": "三角函數",
                "language": "zh-Hant",
                "goal": "完整教學教材",
            },
            ensure_ascii=False,
        )
    if "TASK:plan" in message:
        return json.dumps(
            {
                "title": "高中數學三角函數完整教學教材",
                "sections": [
                    "acute_ratios",
                    "unit_circle",
                    "graphs",
                    "identities",
                    "sum_diff",
                    "applications",
                ],
            },
            ensure_ascii=False,
        )
    if "TASK:critic" in message:
        section_key = _section_key(message)
        if (
            provider.critic_needs_revision_once_on
            and provider.critic_needs_revision_once_on == section_key
            and not provider._critic_failed
        ):
            provider._critic_failed = True
            return json.dumps(
                {
                    "verdict": "needs_revision",
                    "issues": ["解釋不夠清楚，例題無法幫助理解"],
                },
                ensure_ascii=False,
            )
        return json.dumps(
            {"verdict": "pass", "issues": []},
            ensure_ascii=False,
        )
    if "TASK:content" in message:
        title = "本章"
        for line in message.splitlines():
            if line.startswith("SECTION_TITLE:"):
                title = line.split(":", 1)[1].strip()
        section_key = _section_key(message)
        wrong = False
        if provider.wrong_math_always_on == section_key:
            wrong = True
        elif provider.wrong_math_once_on == section_key and not provider._wrong_math_emitted:
            provider._wrong_math_emitted = True
            wrong = True
        missing_answer = provider.missing_answer_on == section_key and "上一版未通過驗證" not in message
        return _section_markdown(title, wrong_math=wrong, missing_answer=missing_answer)
    return "OK"


def _section_markdown(title: str, *, wrong_math: bool, missing_answer: bool) -> str:
    sin30 = "0.24" if wrong_math else "1/2"
    answer_block = "" if missing_answer else "答案：1/2\n"
    return (
        f"# {title}\n\n"
        "## 學習目標\n"
        "- 理解本章重點\n"
        "- 能核對特殊角三角函數值\n\n"
        "## 概念說明\n"
        "sin(θ) = 對邊 / 斜邊\n"
        "cos(θ) = 鄰邊 / 斜邊\n"
        "tan(θ) = 對邊 / 鄰邊\n"
        f"sin(30°) = {sin30}\n"
        "cos(60°) = 1/2\n"
        "sin^2(θ) + cos^2(θ) = 1\n\n"
        "## 例題\n"
        "題目：求 sin(30°)\n"
        "解題過程：特殊角，對邊是斜邊的一半。\n"
        f"{answer_block}"
        "## 常見錯誤\n"
        "- 把對邊與鄰邊對調\n"
    )

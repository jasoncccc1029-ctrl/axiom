"""P1 lesson_pack roles. Engine owns workflow state; roles only produce artifacts."""

from __future__ import annotations

import json
from typing import Any

from app.models import Material
from app.providers.exceptions import ProviderError, ProviderTimeoutError, ProviderUnavailableError
from app.providers.types import GenerateRequest
from app.workflow.budget import ContextBudgetManager
from app.workflow.curriculum import TRIGONOMETRY_SECTIONS, section_by_key
from app.workflow.errors import RoleError
from app.workflow.roles import (
    ContextRequirements,
    RoleContext,
    RoleResult,
    ValidationReport,
)


def _extract_json(text: str) -> dict[str, Any]:
    raw = (text or "").strip()
    if raw.startswith("```"):
        raw = raw.strip("`")
        if raw.startswith("json"):
            raw = raw[4:]
    start = raw.find("{")
    end = raw.rfind("}")
    if start < 0 or end <= start:
        raise RoleError("invalid_output", "模型沒有回傳 JSON 物件")
    try:
        value = json.loads(raw[start : end + 1])
    except json.JSONDecodeError as exc:
        raise RoleError("invalid_output", "JSON 解析失敗") from exc
    if not isinstance(value, dict):
        raise RoleError("invalid_output", "JSON 必須是物件")
    return value


async def _generate(context: RoleContext, *, system: str, message: str, retrieved: list[str]) -> str:
    if context.provider is None:
        raise RoleError("provider_unavailable", "Workflow 沒有可用的模型")
    manager = context.budget or ContextBudgetManager()
    fitted = manager.fit(
        provider_id=context.provider.name,
        system=system,
        message=message,
        retrieved_chunks=retrieved,
    )
    context.fitted = fitted
    if not fitted.ok:
        raise RoleError("budget_exceeded", "上下文超出預算，未呼叫模型")
    try:
        response = await context.provider.generate(
            GenerateRequest(
                message=fitted.message,
                system=fitted.system,
                context=fitted.retrieved or None,
                purpose="workflow",
                metadata={"num_predict": fitted.output_tokens, "num_ctx": fitted.num_ctx},
            )
        )
    except ProviderTimeoutError as exc:
        raise RoleError("provider_timeout", str(exc)) from exc
    except (ProviderUnavailableError, ProviderError) as exc:
        raise RoleError("provider_unavailable", str(exc)) from exc
    except Exception as exc:
        text = str(exc)
        if "provider_unavailable" in text:
            raise RoleError("provider_unavailable", text) from exc
        raise RoleError("provider_unavailable", text[:300]) from exc
    content = (response.content or "").strip()
    if not content:
        raise RoleError("invalid_output", "模型回傳空內容")
    return content


class UnderstandRole:
    role_id = "understand"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(needs_provider=True)

    def validate(self, result: RoleResult) -> ValidationReport:
        needed = {"level", "subject", "topic"}
        if needed.issubset(result.content):
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_understanding_fields"])

    async def execute(self, context: RoleContext) -> RoleResult:
        text = await _generate(
            context,
            system="你是課程需求分析助手。只輸出 JSON。",
            message=(
                "TASK:understand\n"
                f"使用者目標：{context.goal}\n"
                "請輸出 JSON：level, subject, topic, language, goal。"
            ),
            retrieved=[],
        )
        data = _extract_json(text)
        data.setdefault("language", "zh-Hant")
        return RoleResult(kind="understanding", title="需求理解", content=data, llm_calls=1)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class PlannerRole:
    role_id = "planner"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["understanding"], needs_provider=True)

    def validate(self, result: RoleResult) -> ValidationReport:
        sections = result.content.get("sections")
        if isinstance(sections, list) and sections:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_sections"])

    async def execute(self, context: RoleContext) -> RoleResult:
        understanding = context.artifacts.get("understanding") or {}
        text = await _generate(
            context,
            system="你是教材規劃助手。只輸出 JSON。",
            message=(
                "TASK:plan\n"
                f"需求：{json.dumps(understanding, ensure_ascii=False)}\n"
                "請輸出 JSON：title, sections。sections 使用內建章節 key。"
            ),
            retrieved=[json.dumps(list(TRIGONOMETRY_SECTIONS), ensure_ascii=False)],
        )
        data = _extract_json(text)
        allowed = {str(item["key"]) for item in TRIGONOMETRY_SECTIONS}
        sections = [key for key in data.get("sections") or [] if key in allowed]
        if not sections:
            sections = [str(item["key"]) for item in TRIGONOMETRY_SECTIONS]
        data["sections"] = sections
        data["outline"] = [
            {"key": item["key"], "title": item["title"]}
            for item in TRIGONOMETRY_SECTIONS
            if item["key"] in sections
        ]
        return RoleResult(kind="plan", title=str(data.get("title") or "教材大綱"), content=data, llm_calls=1)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class ResearchRole:
    role_id = "research"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["understanding", "plan"], tools=["local_materials"])

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("sections"):
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_research_sections"])

    async def execute(self, context: RoleContext) -> RoleResult:
        notes: list[dict[str, str]] = []
        if context.db is not None:
            rows = (
                context.db.query(Material)
                .filter(Material.user_id == context.user_id)
                .order_by(Material.id.asc())
                .all()
            )
            for row in rows:
                blob = " ".join(
                    part for part in [row.title, row.subject, row.description or "", row.content_text or ""] if part
                )
                if any(token in blob for token in ("三角", "數學", "sin", "cos")):
                    notes.append(
                        {
                            "title": row.title,
                            "excerpt": (row.content_text or row.description or "")[:240],
                        }
                    )
                if len(notes) >= 3:
                    break
        content = {
            "source": "curriculum+local_materials",
            "sections": [
                {
                    "key": item["key"],
                    "title": item["title"],
                    "points": item["points"],
                }
                for item in TRIGONOMETRY_SECTIONS
            ],
            "local_notes": notes,
        }
        return RoleResult(kind="research", title="知識點研究", content=content, llm_calls=0)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class ContentRole:
    role_id = "content"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["plan", "research"], needs_provider=True)

    def validate(self, result: RoleResult) -> ValidationReport:
        markdown = str(result.content.get("markdown") or "")
        if result.content.get("section_key") and len(markdown) >= 20:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["section_too_short"])

    async def execute(self, context: RoleContext) -> RoleResult:
        section_key = context.step_key.split(".", 1)[-1]
        section = section_by_key(section_key) or {"key": section_key, "title": section_key, "points": []}
        research = context.artifacts.get("research") or {}
        local_notes = research.get("local_notes") or []
        retrieved = [
            json.dumps(section, ensure_ascii=False),
            json.dumps(local_notes, ensure_ascii=False)[:400],
        ]
        retry_note = ""
        if int(context.options.get("revision") or 1) > 1:
            retry_note = (
                "上一版未通過驗證。請修正錯誤公式、特殊角數值、定義，"
                "並補齊學習目標與例題的題目、解題過程、答案。\n"
            )
        text = await _generate(
            context,
            system="你是高中數學教材作者。只寫這一章，用繁體中文 Markdown。",
            message=(
                "TASK:content\n"
                f"SECTION_KEY:{section_key}\n"
                f"SECTION_TITLE:{section['title']}\n"
                f"使用者目標：{context.goal}\n"
                f"{retry_note}"
                "請包含：學習目標、概念說明、例題（題目、解題過程、答案）、常見錯誤。\n"
                "公式請寫成可核對的形式，例如 sin(30°) = 1/2、cos(60°) = 1/2、"
                "sin(θ) = 對邊 / 斜邊。"
            ),
            retrieved=retrieved,
        )
        content = {
            "section_key": section_key,
            "title": section["title"],
            "markdown": text,
        }
        return RoleResult(kind="section", title=str(section["title"]), content=content, llm_calls=1)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class AssembleRole:
    role_id = "assemble"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["plan", "section"])

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("markdown") and result.content.get("section_keys"):
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["assemble_incomplete"])

    async def execute(self, context: RoleContext) -> RoleResult:
        plan = context.artifacts.get("plan") or {}
        sections = context.artifacts.get("sections") or []
        if not isinstance(sections, list) or not sections:
            raise RoleError("invalid_output", "沒有可整合的章節")
        parts = [f"# {plan.get('title') or '高中數學三角函數完整教學教材'}", ""]
        keys = []
        for item in sections:
            keys.append(item.get("section_key"))
            parts.append(str(item.get("markdown") or "").strip())
            parts.append("")
        content = {
            "title": plan.get("title") or "高中數學三角函數完整教學教材",
            "section_keys": keys,
            "markdown": "\n".join(parts).strip() + "\n",
        }
        return RoleResult(kind="markdown_pack", title=str(content["title"]), content=content)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class DeliverRole:
    role_id = "deliver"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["markdown_pack", "final_report"])

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("markdown") and result.content.get("delivered"):
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_delivery"])

    async def execute(self, context: RoleContext) -> RoleResult:
        pack = context.artifacts.get("markdown_pack") or {}
        final_report = context.artifacts.get("final_report") or {}
        if not final_report.get("deliverable"):
            raise RoleError("invalid_output", "最終驗證未通過，不能交付")
        banner = str(final_report.get("banner") or "").strip()
        markdown = str(pack.get("markdown") or "").rstrip()
        if banner:
            markdown = f"{markdown}\n\n---\n\n**驗證說明**\n\n{banner}\n"
        if not final_report.get("math_fully_verified"):
            markdown += "\n本教材不能宣稱整份已完成數學驗證。\n"
        content = {
            "title": pack.get("title"),
            "markdown": markdown,
            "delivered": True,
            "math_fully_verified": bool(final_report.get("math_fully_verified")),
            "has_not_verifiable": bool(final_report.get("has_not_verifiable")),
            "verification_banner": banner,
        }
        return RoleResult(kind="delivery", title="教材交付", content=content)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


LESSON_ROLES = {
    UnderstandRole.role_id: UnderstandRole(),
    PlannerRole.role_id: PlannerRole(),
    ResearchRole.role_id: ResearchRole(),
    ContentRole.role_id: ContentRole(),
    AssembleRole.role_id: AssembleRole(),
    DeliverRole.role_id: DeliverRole(),
}

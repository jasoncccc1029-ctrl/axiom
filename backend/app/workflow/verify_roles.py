"""Verifier roles. They write reports only; they do not rewrite lesson content."""

from __future__ import annotations

import json

from app.workflow.errors import RoleError
from app.workflow.lesson_roles import _extract_json, _generate
from app.workflow.roles import ContextRequirements, RoleContext, RoleResult, ValidationReport
from app.workflow.verify.math_verify import verify_markdown_math
from app.workflow.verify.structural import verify_pack_structure, verify_section_structure


def _section_from_context(context: RoleContext) -> dict:
    section = context.artifacts.get("section")
    if isinstance(section, dict) and section.get("markdown"):
        return section
    sections = context.artifacts.get("sections") or []
    key = context.step_key.split(".", 1)[-1]
    for item in sections:
        if item.get("section_key") == key:
            return item
    raise RoleError("invalid_output", "找不到待驗證章節")


class MathVerifyRole:
    role_id = "math_verify"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["section"])

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("overall") in {"VERIFIED", "FAILED", "NOT_VERIFIABLE"}:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_math_overall"])

    async def execute(self, context: RoleContext) -> RoleResult:
        section = _section_from_context(context)
        report = verify_markdown_math(str(section.get("markdown") or ""))
        report["section_key"] = section.get("section_key")
        return RoleResult(kind="math_report", title=f"數學驗證 {section.get('section_key')}", content=report)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class StructuralVerifyRole:
    role_id = "structural_verify"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(artifact_kinds=["section"])

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("status") in {"pass", "fail"}:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_structural_status"])

    async def execute(self, context: RoleContext) -> RoleResult:
        section = _section_from_context(context)
        report = verify_section_structure(section)
        return RoleResult(
            kind="structural_report",
            title=f"結構驗證 {section.get('section_key')}",
            content=report,
        )

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class CriticRole:
    role_id = "critic"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(
            artifact_kinds=["section", "math_report", "structural_report"],
            needs_provider=True,
        )

    def validate(self, result: RoleResult) -> ValidationReport:
        if result.content.get("verdict") in {"pass", "pass_with_warnings", "needs_revision"}:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_critic_verdict"])

    async def execute(self, context: RoleContext) -> RoleResult:
        section = _section_from_context(context)
        math_report = context.artifacts.get("math_report") or {}
        structural = context.artifacts.get("structural_report") or {}
        summary = str(section.get("markdown") or "")[:500]
        text = await _generate(
            context,
            system="你是教材教學品質評論者。只輸出 JSON。不可改判數學對錯。",
            message=(
                "TASK:critic\n"
                f"SECTION_KEY:{section.get('section_key')}\n"
                "請評估教學順序、解釋清楚度、高中難度、概念遺漏、例題效果。\n"
                '輸出 JSON：verdict 為 pass、pass_with_warnings 或 needs_revision，以及 issues 陣列。'
            ),
            retrieved=[
                summary,
                json.dumps({"math": math_report.get("overall"), "structural": structural.get("status")}, ensure_ascii=False),
            ],
        )
        data = _extract_json(text)
        verdict = str(data.get("verdict") or "needs_revision")
        if verdict not in {"pass", "pass_with_warnings", "needs_revision"}:
            verdict = "needs_revision"
        # Critic cannot override a mathematical FAILED result.
        if math_report.get("overall") == "FAILED" or math_report.get("failed_count"):
            data["math_failed_locked"] = True
        data["verdict"] = verdict
        data["section_key"] = section.get("section_key")
        data["issues"] = data.get("issues") if isinstance(data.get("issues"), list) else []
        return RoleResult(
            kind="critic_report",
            title=f"教學評論 {section.get('section_key')}",
            content=data,
            llm_calls=1,
        )

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


class FinalVerifyRole:
    role_id = "final_verify"

    def get_context_requirements(self) -> ContextRequirements:
        return ContextRequirements(
            artifact_kinds=["markdown_pack", "section", "math_report", "structural_report", "critic_report"]
        )

    def validate(self, result: RoleResult) -> ValidationReport:
        if "deliverable" in result.content:
            return ValidationReport(ok=True)
        return ValidationReport(ok=False, issues=["missing_final_gate"])

    async def execute(self, context: RoleContext) -> RoleResult:
        pack = context.artifacts.get("markdown_pack") or {}
        sections = context.artifacts.get("sections") or []
        math_reports = context.artifacts.get("math_reports") or []
        structural_reports = context.artifacts.get("structural_reports") or []
        critic_reports = context.artifacts.get("critic_reports") or []
        pack_structure = verify_pack_structure(pack, sections if isinstance(sections, list) else [])
        math_failed = any(
            item.get("overall") == "FAILED" or int(item.get("failed_count") or 0) > 0
            for item in math_reports
        )
        structural_failed = pack_structure["status"] != "pass" or any(
            item.get("status") != "pass" for item in structural_reports
        )
        critic_ok = all(
            item.get("verdict") in {"pass", "pass_with_warnings"} for item in critic_reports
        ) and len(critic_reports) >= 6
        not_verifiable = any(
            int(item.get("not_verifiable_count") or 0) > 0 or item.get("overall") == "NOT_VERIFIABLE"
            for item in math_reports
        )
        deliverable = (not structural_failed) and (not math_failed) and critic_ok
        content = {
            "deliverable": deliverable,
            "structural": pack_structure,
            "math_failed": math_failed,
            "critic_ok": critic_ok,
            "has_not_verifiable": not_verifiable,
            "math_fully_verified": (not math_failed) and (not not_verifiable) and bool(math_reports),
            "banner": (
                "本教材含有尚未完成數學驗證的內容，不能宣稱整份教材已完成數學驗證。"
                if not_verifiable or math_failed
                else "本教材已抽出的數學命題均通過驗證。"
            ),
        }
        if not deliverable:
            raise RoleError("invalid_output", "最終驗證未通過，不能交付")
        return RoleResult(kind="final_report", title="最終驗證", content=content)

    async def retry(self, context: RoleContext, previous: RoleResult | None, report: ValidationReport | None) -> RoleResult:
        return await self.execute(context)


VERIFY_ROLES = {
    MathVerifyRole.role_id: MathVerifyRole(),
    StructuralVerifyRole.role_id: StructuralVerifyRole(),
    CriticRole.role_id: CriticRole(),
    FinalVerifyRole.role_id: FinalVerifyRole(),
}

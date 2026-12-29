"""Deterministic structural checks for lesson sections and packs."""

from __future__ import annotations

import re
from typing import Any

from app.workflow.curriculum import section_keys


def verify_section_structure(section: dict[str, Any]) -> dict[str, Any]:
    markdown = str(section.get("markdown") or "")
    issues: list[str] = []
    if not section.get("section_key"):
        issues.append("missing_section_key")
    if not str(section.get("title") or "").strip():
        issues.append("missing_title")
    if not re.search(r"^#|\*\*.+\*\*", markdown, re.M):
        issues.append("missing_markdown_heading")
    if "學習目標" not in markdown and "学习目标" not in markdown:
        issues.append("missing_learning_objectives")
    if "例題" not in markdown and "例题" not in markdown:
        issues.append("missing_example")
    if "題目" not in markdown and "问题" not in markdown and "問題" not in markdown:
        issues.append("missing_problem_statement")
    if not any(token in markdown for token in ("解題過程", "解题过程", "解析", "步驟")):
        issues.append("missing_solution_process")
    if "答案" not in markdown:
        issues.append("missing_answer")
    if markdown.count("```") % 2 == 1:
        issues.append("unclosed_code_fence")
    if re.search(r"\$[^$\n]+$", markdown, re.M):
        issues.append("unclosed_inline_math")
    return {
        "status": "pass" if not issues else "fail",
        "issues": issues,
        "section_key": section.get("section_key"),
    }


def verify_pack_structure(pack: dict[str, Any], sections: list[dict[str, Any]]) -> dict[str, Any]:
    issues: list[str] = []
    markdown = str(pack.get("markdown") or "")
    keys = [str(item.get("section_key") or "") for item in sections]
    required = section_keys()
    for key in required:
        if key not in keys:
            issues.append(f"missing_section:{key}")
    if len(sections) < len(required):
        issues.append("incomplete_section_artifacts")
    if not markdown.strip():
        issues.append("empty_pack")
    for item in sections:
        report = verify_section_structure(item)
        if report["status"] != "pass":
            issues.append(f"section_structure:{item.get('section_key')}")
    return {"status": "pass" if not issues else "fail", "issues": issues}

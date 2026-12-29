"""Mathematical verifier using the existing safe SymPy parser. No eval."""

from __future__ import annotations

from typing import Any

import sympy as sp

from app.tools.math import SafeSympyParser
from app.workflow.verify.claims import extract_math_claims

_PARSER = SafeSympyParser()
_TOLERANCE = 1e-6

_OPPOSITE = ("對邊", "对边", "對边", "对邊")
_ADJACENT = ("鄰邊", "邻边", "鄰边", "邻邊", "直角邊")
_HYPOTENUSE = ("斜邊", "斜边")
_CORRECT_DEFINITIONS = {
    "sin": (_OPPOSITE, _HYPOTENUSE),
    "cos": (_ADJACENT, _HYPOTENUSE),
    "tan": (_OPPOSITE, _ADJACENT),
}


def verify_markdown_math(markdown: str) -> dict[str, Any]:
    claims = extract_math_claims(markdown)
    results = [verify_claim(claim) for claim in claims]
    failed = [item for item in results if item["status"] == "FAILED"]
    verified = [item for item in results if item["status"] == "VERIFIED"]
    unverifiable = [item for item in results if item["status"] == "NOT_VERIFIABLE"]
    if failed:
        overall = "FAILED"
    elif results and verified and not unverifiable:
        overall = "VERIFIED"
    else:
        overall = "NOT_VERIFIABLE"
    return {
        "overall": overall,
        "failed_count": len(failed),
        "verified_count": len(verified),
        "not_verifiable_count": len(unverifiable) + (1 if not results else 0),
        "claims": results,
        "math_fully_verified": overall == "VERIFIED",
    }


def verify_claim(claim: dict[str, Any]) -> dict[str, Any]:
    kind = claim.get("kind")
    source = str(claim.get("source") or "")
    if kind == "unsupported":
        return _result(claim, "NOT_VERIFIABLE", "parser_unsupported")
    if kind == "definition":
        return _verify_definition(claim)
    expression = str(claim.get("expression") or "")
    expected = str(claim.get("expected") or "")
    try:
        left = _PARSER.parse(expression)
        right = _PARSER.parse(expected)
    except Exception:
        return _result(claim, "NOT_VERIFIABLE", "parse_failed")
    try:
        delta = sp.simplify(left - right)
        if delta == 0:
            return _result(claim, "VERIFIED", "sympy_equal")
        if not delta.free_symbols:
            numeric = abs(float(sp.N(delta)))
            if numeric <= _TOLERANCE:
                return _result(claim, "VERIFIED", "sympy_numeric")
            return _result(claim, "FAILED", f"mismatch:{numeric}")
        if sp.trigsimp(delta) == 0:
            return _result(claim, "VERIFIED", "sympy_trigsimp")
        return _result(claim, "NOT_VERIFIABLE", "symbolic_unverified")
    except Exception:
        return _result(claim, "NOT_VERIFIABLE", "compute_failed")
    finally:
        _ = source


def _verify_definition(claim: dict[str, Any]) -> dict[str, Any]:
    fn = str(claim.get("expression") or "").lower()
    rhs = str(claim.get("expected") or "")
    expected = _CORRECT_DEFINITIONS.get(fn)
    if expected is None:
        return _result(claim, "NOT_VERIFIABLE", "unknown_definition")
    numerator_ok = any(token in rhs for token in expected[0])
    denominator_ok = any(token in rhs for token in expected[1])
    slash = "/" in rhs or "／" in rhs or "除" in rhs
    if numerator_ok and denominator_ok and slash:
        # Reject swapped sin/cos definitions even if both tokens appear in wrong order.
        first, second = _split_ratio(rhs)
        if first and second:
            if any(token in first for token in expected[0]) and any(token in second for token in expected[1]):
                return _result(claim, "VERIFIED", "definition_match")
            return _result(claim, "FAILED", "definition_swapped_or_wrong")
        return _result(claim, "VERIFIED", "definition_match")
    if any(token in rhs for token in _OPPOSITE + _ADJACENT + _HYPOTENUSE):
        return _result(claim, "FAILED", "definition_incorrect")
    return _result(claim, "NOT_VERIFIABLE", "definition_unparsed")


def _split_ratio(rhs: str) -> tuple[str, str]:
    for sep in ("/", "／"):
        if sep in rhs:
            left, right = rhs.split(sep, 1)
            return left, right
    return "", ""


def _result(claim: dict[str, Any], status: str, reason: str) -> dict[str, Any]:
    return {
        "kind": claim.get("kind"),
        "source": claim.get("source"),
        "expression": claim.get("expression"),
        "expected": claim.get("expected"),
        "status": status,
        "reason": reason,
    }

"""Extract structured math claims from lesson markdown. Never eval model text."""

from __future__ import annotations

import re
from typing import Any


_UNSUPPORTED = re.compile(r"\b(arcsin|arccos|arctan|asin|acos|atan)\b", re.I)
_IDENTITY = re.compile(
    r"sin\s*(?:\^2|²|\*\*2)\s*(?:\([^)]{0,12}\)|[A-Za-zθx])?\s*\+\s*"
    r"cos\s*(?:\^2|²|\*\*2)\s*(?:\([^)]{0,12}\)|[A-Za-zθx])?\s*=\s*1",
    re.I,
)
_VALUE = (
    r"[-+]?(?:\d+\s*/\s*\d+|√\s*[0-9]+(?:\s*/\s*\d+)?|"
    r"sqrt\([^)]+\)(?:\s*/\s*\d+)?|\d+(?:\.\d+)?)"
)
_SPECIAL_PAIR = re.compile(
    r"(?<![A-Za-z])(?P<fn>sin|cos|tan)\s*\(?\s*(?P<angle>0|30|45|60|90|120|135|150|180|270|360)"
    r"\s*(?:°|度)?\s*\)?\s*=\s*(?P<right>" + _VALUE + r")",
    re.I,
)
_SPECIAL_LINE = re.compile(
    r"(?<![A-Za-z])(?P<fn>sin|cos|tan)\s*\(?\s*(?P<angle>0|30|45|60|90|120|135|150|180|270|360)"
    r"\s*(?:°|度)?\s*\)?(?P<rest>[^\n]{0,160})",
    re.I,
)
_LAST_VALUE = re.compile(
    r"=\s*(?P<right>" + _VALUE + r")\s*[。.]?\s*$",
    re.I,
)
_TRIG_CALL = re.compile(r"(?<![A-Za-z])(?:sin|cos|tan)\b", re.I)
_EQUATION = re.compile(
    r"(?P<left>(?<![A-Za-z])(?:sin|cos|tan)\s*(?:\([^)\n]{1,40}\)|\s+[0-9]{1,3}\s*(?:°|度)?))"
    r"\s*=\s*(?P<right>[-+]?(?:\d+\s*/\s*\d+|√\s*\d+(?:\s*/\s*\d+)?|sqrt\([^)\n]{1,20}\)(?:\s*/\s*\d+)?|[0-9.πpi\s]{1,30}))"
    r"(?!\s*/\s*\d)",
    re.I,
)
_DEF_LINE = re.compile(
    r"(?<![A-Za-z])(?P<fn>sin|cos|tan)\s*(?:\([^)]*\))?\s*=\s*(?P<rhs>[^\n]{1,80})",
    re.I,
)
_ALGEBRA = re.compile(
    r"(?<![A-Za-z0-9_./])(?P<left>\d+(?:\.\d+)?(?:\s*[+\-*/]\s*\d+(?:\.\d+)?)+)"
    r"\s*=\s*(?P<right>-?\d+(?:\.\d+)?(?:\s*/\s*\d+(?:\.\d+)?)?)"
)
_SIDE_TOKENS = ("對邊", "对边", "對边", "对邊", "鄰邊", "邻边", "鄰边", "邻邊", "斜邊", "斜边", "直角邊")


def extract_math_claims(markdown: str) -> list[dict[str, Any]]:
    text = markdown or ""
    claims: list[dict[str, Any]] = []
    seen: set[str] = set()

    for match in _UNSUPPORTED.finditer(text):
        _add(
            claims,
            seen,
            {
                "kind": "unsupported",
                "expression": match.group(0),
                "expected": None,
                "source": match.group(0),
            },
        )

    for match in _IDENTITY.finditer(text):
        _add(
            claims,
            seen,
            {
                "kind": "identity",
                "expression": "sin(x)**2 + cos(x)**2",
                "expected": "1",
                "source": match.group(0),
            },
        )

    for match in _SPECIAL_PAIR.finditer(text):
        prefix = text[max(0, match.start() - 3) : match.start()].lower()
        if "arc" in prefix:
            continue
        tail = text[match.end() : match.end() + 8]
        if re.match(r"\s*[×*+]", tail):
            continue
        left = _degree_call(match.group("fn"), match.group("angle"))
        right = _normalize_value(match.group("right"))
        if not right:
            continue
        _add(
            claims,
            seen,
            {
                "kind": "equation",
                "expression": left,
                "expected": right,
                "source": match.group(0).strip(),
            },
        )

    for match in _SPECIAL_LINE.finditer(text):
        source = match.group(0)
        prefix = text[max(0, match.start() - 3) : match.start()].lower()
        line_start = text.rfind("\n", 0, match.start()) + 1
        line_end = text.find("\n", match.start())
        line = text[line_start : line_end if line_end >= 0 else len(text)]
        if _UNSUPPORTED.search(source) or "arc" in prefix:
            continue
        if len(_TRIG_CALL.findall(line)) != 1:
            continue
        rest = match.group("rest") or ""
        if re.search(r"[×*+]", rest):
            continue
        if _SPECIAL_PAIR.search(source):
            continue
        value_match = _LAST_VALUE.search(rest)
        if value_match is None:
            continue
        left = _degree_call(match.group("fn"), match.group("angle"))
        right = _normalize_value(value_match.group("right"))
        if not right:
            continue
        _add(
            claims,
            seen,
            {
                "kind": "equation",
                "expression": left,
                "expected": right,
                "source": source.strip(),
            },
        )

    for match in _EQUATION.finditer(text):
        prefix = text[max(0, match.start() - 3) : match.start()].lower()
        if "arc" in prefix:
            continue
        tail = text[match.end() : match.end() + 8]
        if re.match(r"\s*[×*+]", tail):
            continue
        left = _normalize_trig(match.group("left"))
        right = _normalize_value(match.group("right"))
        if not left or not right:
            continue
        _add(
            claims,
            seen,
            {
                "kind": "equation",
                "expression": left,
                "expected": right,
                "source": match.group(0).strip(),
            },
        )

    for match in _DEF_LINE.finditer(text):
        rhs = match.group("rhs")
        rhs = re.split(r"[，,。；;]", rhs, maxsplit=1)[0]
        if re.match(r"\s*[-+0-9√]", rhs):
            continue
        if not any(token in rhs for token in _SIDE_TOKENS):
            continue
        fn = match.group("fn").lower()
        _add(
            claims,
            seen,
            {
                "kind": "definition",
                "expression": fn,
                "expected": rhs.strip(),
                "source": match.group(0).strip(),
            },
        )

    for match in _ALGEBRA.finditer(text):
        left = _normalize_value(match.group("left"))
        right = _normalize_value(match.group("right"))
        if not left or not right:
            continue
        _add(
            claims,
            seen,
            {
                "kind": "algebra",
                "expression": left,
                "expected": right,
                "source": match.group(0).strip(),
            },
        )
    return claims


def _add(claims: list[dict[str, Any]], seen: set[str], claim: dict[str, Any]) -> None:
    key = f"{claim.get('kind')}:{claim.get('expression')}={claim.get('expected')}"
    if key in seen:
        return
    seen.add(key)
    claims.append(claim)


def _degree_call(fn: str, angle: str) -> str:
    return f"{fn.lower()}((({int(angle)})*pi/180))"


def _normalize_trig(raw: str) -> str:
    value = raw.strip().lower().replace(" ", "").replace("度", "°")
    has_degree = "°" in value
    value = value.replace("°", "")
    match = re.fullmatch(r"(sin|cos|tan)\(?([0-9]{1,3})\)?", value)
    if not match:
        return value
    angle = int(match.group(2))
    if has_degree or angle in {0, 30, 45, 60, 90, 120, 135, 150, 180, 270, 360}:
        return _degree_call(match.group(1), str(angle))
    return f"{match.group(1)}({angle})"


def _normalize_value(raw: str) -> str:
    value = raw.strip().replace(" ", "")
    value = value.replace("π", "pi").replace("½", "1/2")
    value = value.replace("√3", "sqrt(3)").replace("√2", "sqrt(2)")
    value = re.sub(r"[^0-9a-z+\-*/().]", "", value.lower())
    return value

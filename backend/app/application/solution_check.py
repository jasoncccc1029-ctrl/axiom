"""Conservative verification for free-text math problems.

Only questions with one unambiguous reading are checked. Everything else
returns None, so the caller reports NOT_VERIFIABLE instead of a false failure.
Expressions are limited to small polynomials and arithmetic to keep SymPy cheap.
"""

from __future__ import annotations

import ast
import re
from collections.abc import Callable
from dataclasses import dataclass

import sympy as sp

from app.tools.math import SafeSympyParser

_PARSER = SafeSympyParser()
_MAX_EXPR = 80
_MAX_POWER = 6
_EXPR = r"[0-9a-z.+\-*/^() ]+"
_TRANSLATE = str.maketrans({
    "（": "(", "）": ")", "＝": "=", "＋": "+", "－": "-", "−": "-", "–": "-",
    "×": "*", "✕": "*", "·": "*", "÷": "/", "，": ",", "：": ":", "？": "?",
    "．": ".", "²": "^2", "³": "^3", "`": " ",
})
_ANSWER_LABEL = re.compile(r"答案|^答\s*:|結論|answer\s*(?::|is)", re.IGNORECASE)
_CONCLUSION = re.compile(r"因此|所以|故|即|可得|求得|therefore|thus|hence|\bso\b", re.IGNORECASE)


@dataclass
class SolutionCheck:
    operation: str
    result: str
    display: str
    matches: bool


# ---------- presentation ----------

def tidy_solution(text: str) -> str:
    """Adapt model Markdown to what the solver page renders."""
    value = (text or "").strip()
    if "```" in value:
        return value
    value = re.sub(r"\\\[(.+?)\\\]", lambda m: f"$${m.group(1).strip()}$$", value, flags=re.S)
    value = re.sub(r"\\\((.+?)\\\)", lambda m: f"${m.group(1).strip()}$", value, flags=re.S)
    value = re.sub(
        r"^[ \t]*#{1,6}[ \t]+(.+?)[ \t]*#*[ \t]*$",
        lambda m: "**" + m.group(1).replace("**", "").strip() + "**",
        value,
        flags=re.M,
    )
    value = re.sub(r"^[ \t]*(?:-{3,}|\*{3,}|_{3,})[ \t]*$", "", value, flags=re.M)
    value = re.sub(r"^[ \t]*>[ \t]?", "", value, flags=re.M)
    value = re.sub(r"^([ \t]*)[*-][ \t]+", r"\1• ", value, flags=re.M)
    # The renderer applies bold only outside math, so unwrap bold spans that contain math.
    value = re.sub(r"\*\*([^*\n]*\$[^*\n]*)\*\*", r"\1", value)
    value = re.sub(r"(?<![*\w])\*([^*\s$][^*\n$]*?)\*(?![*\w])", r"\1", value)
    return re.sub(r"\n{3,}", "\n\n", value).strip()


_FINAL_LABEL = re.compile(
    r"^[ \t•]*(?:\*\*)?[ \t]*(?:最終答案|最後答案|正確答案|答案|解答|結論|答|final answer|answer)"
    r"[ \t]*(?:\*\*)?[ \t]*(?:為|是)?[ \t]*[:：][ \t]*(?:\*\*)?",
    re.IGNORECASE | re.M,
)
_FINAL_HEADING = re.compile(
    r"^[ \t]*(?:\*\*)[ \t]*(?:[0-9一二三四五六]+[.、:： \t]*)?(?:最終答案|最後答案|答案|結論|final answer|answer)[ \t]*(?:\*\*)[ \t]*$",
    re.IGNORECASE | re.M,
)


def extract_final_answer(text: str) -> str:
    """Return a short conclusion, or the whole solution when none stands out."""
    value = text.strip()
    if "\n" not in value:
        return value
    labels = sorted(
        [*_FINAL_LABEL.finditer(value), *_FINAL_HEADING.finditer(value)],
        key=lambda m: m.start(),
    )
    if labels:
        tail = value[labels[-1].end():].strip()
        first = tail.split("\n\n", 1)[0].strip()
        if first.count("$$") % 2:
            first = tail
        if first.count("**") % 2:
            first = first.replace("**", "")
        if first and len(first) <= 300 and first.count("$$") % 2 == 0:
            return first
    blocks = value.split("\n\n")
    last = blocks[-1].strip() if len(blocks) > 1 else value.splitlines()[-1].strip()
    if (
        len(last) <= 120
        and last.count("$$") % 2 == 0
        and _CONCLUSION.search(last)
        and not re.search(r"如果|若你|希望|歡迎|還有", last)
    ):
        return last
    return value


# ---------- parsing ----------

def _clean(text: str, *, markdown: bool) -> str:
    value = (text or "").translate(_TRANSLATE)
    if markdown:
        value = re.sub(r"\*\*(.+?)\*\*", r"\1", value)
        value = re.sub(r"^[ \t]*(?:[-*•]|\d{1,2}[.)、])[ \t]+", "", value, flags=re.M)
    value = value.replace("**", "^")
    value = re.sub(r"\\[\[\]()]", " ", value)
    value = re.sub(r"\\(?:left|right|displaystyle|quad|qquad)(?![a-zA-Z])", " ", value)
    value = re.sub(r"\\[,;! ]", " ", value)
    value = re.sub(r"\\(?:times|cdot)(?![a-zA-Z])", "*", value)
    value = re.sub(r"\\div(?![a-zA-Z])", "/", value)
    value = value.replace(r"\pm", "±").replace(r"\{", "(").replace(r"\}", ")")
    value = re.sub(r"\\(?:text|mathrm|mbox)\{([^{}]*)\}", r" \1 ", value)
    for _ in range(4):
        value = re.sub(r"\\[dt]?frac\{([^{}]*)\}\{([^{}]*)\}", r"((\1)/(\2))", value)
        value = re.sub(r"\\boxed\{([^{}]*)\}", r"\1", value)
    value = re.sub(r"\^\{([^{}]*)\}", r"^(\1)", value)
    value = re.sub(r"([a-z])_\{?\d\}?", r"\1", value)
    value = value.replace("\\\\", "\n").replace("&", " ")
    return value.replace("$", " ")


def _parse(raw: str) -> sp.Expr:
    expr = re.sub(r"\s+", "", raw)
    if not expr or len(expr) > _MAX_EXPR or not re.fullmatch(r"[0-9a-z.+\-*/^()]+", expr):
        raise ValueError("unsupported expression")
    if re.search(r"[a-z]{2,}|\d{7,}|//|[a-z]\d|\.\d*\.", expr):
        raise ValueError("unsupported expression")
    expr = re.sub(r"(?<=[0-9a-z)])(?=[a-z(])", "*", expr)
    expr = re.sub(r"(?<=\))(?=[0-9.])", "*", expr)
    tree = ast.parse(expr.replace("^", "**"), mode="eval")
    powers = 0
    for node in ast.walk(tree):
        if isinstance(node, ast.BinOp) and isinstance(node.op, ast.Pow):
            powers += 1
            exponent = node.right
            if not (
                isinstance(exponent, ast.Constant)
                and isinstance(exponent.value, int)
                and 0 <= exponent.value <= _MAX_POWER
            ):
                raise ValueError("unsupported power")
            if any(isinstance(inner, ast.Pow) for inner in ast.walk(node.left)):
                raise ValueError("nested power")
    if powers > 6:
        raise ValueError("too many powers")
    parsed = _PARSER.parse(expr)
    parsed = parsed.replace(lambda e: e.is_Float, lambda e: sp.Rational(str(e)))
    if parsed.has(sp.zoo, sp.nan, sp.oo, -sp.oo):
        raise ValueError("undefined value")
    return parsed


def _number(raw: str) -> sp.Expr | None:
    try:
        value = _parse(raw.strip().rstrip("."))
    except Exception:
        return None
    return None if value.free_symbols else value


def _same(got: sp.Expr, expected: sp.Expr) -> bool:
    if got == expected:
        return True
    if got.free_symbols or expected.free_symbols:
        return sp.expand(got - expected) == 0
    a, b = float(got), float(expected)
    return abs(a - b) <= 1e-9 * max(1.0, abs(b))


def _compare(got: sp.Expr, expected: sp.Expr) -> bool | None:
    """True/False, or None when the difference looks like rounding."""
    if _same(got, expected):
        return True
    if not got.free_symbols and not expected.free_symbols:
        a, b = float(got), float(expected)
        if abs(a - b) <= max(0.01, 0.005 * abs(b)):
            return None
    return False


def _leading_run(fragment: str) -> str:
    match = re.match(r"\s*([0-9a-z.+\-*/^() ]+)", fragment)
    if not match:
        return ""
    run = match.group(1).strip().rstrip(".")
    # Drop a closing parenthesis that belongs to surrounding prose.
    while run.endswith(")") and run.count(")") > run.count("("):
        run = run[:-1].rstrip()
    return run


def _values(fragment: str) -> list[sp.Expr] | None:
    """Numbers at the start of an answer, e.g. '2 或 3'. None if unreadable."""
    rest = fragment.strip()
    if rest.startswith("±"):
        value = _number(_leading_run(rest[1:]))
        return None if value is None else [-value, value]
    found: list[sp.Expr] = []
    while True:
        rest = rest.lstrip()
        run = _leading_run(rest)
        value = _number(run) if run else None
        if value is None:
            return None
        found.append(value)
        rest = rest[len(run):]
        if re.match(r"\s*[\\≈±%√]", rest):
            return None
        sep = re.match(r"\s*(?:,|、|或是|或者|或|和|與|及|and\b|or\b)\s*", rest)
        if not sep or not re.match(r"[-+(\d.]", rest[sep.end():]):
            return found
        rest = rest[sep.end():]


def _tail(answer: str) -> list[str]:
    """Lines most likely to hold the conclusion, latest first."""
    lines = [line.strip() for line in _clean(answer, markdown=True).splitlines()]
    lines = [line for line in lines if re.search(r"\w", line)]
    for index in range(len(lines) - 1, max(-1, len(lines) - 7), -1):
        if _ANSWER_LABEL.search(lines[index]):
            return lines[index:][::-1]
    return lines[-4:][::-1]


def _final_value(answer: str) -> sp.Expr | None:
    for line in _tail(answer):
        if not re.search(r"\d", line):
            continue
        if "=" in line:
            values = _values(line.rsplit("=", 1)[1])
            return values[0] if values and len(values) == 1 else None
        runs = [r.strip().rstrip(".") for r in re.findall(r"[-+(]?\(?[0-9][0-9.+\-*/^() ]*", line)]
        if len(runs) != 1 or re.search(r"[\\≈%√約]", line):
            return None
        return _number(runs[0])
    return None


def _result(operation: str, expected: sp.Expr, got: sp.Expr) -> SolutionCheck | None:
    matches = _compare(got, expected)
    if matches is None:
        return None
    return SolutionCheck(operation, str(expected), f"${sp.latex(expected)}$", matches)


def _strip(text: str, pattern: str) -> str:
    return re.sub(pattern, " ", text, flags=re.IGNORECASE).strip(" \n:,?.。")


# ---------- checks ----------

_SOLVE_WORDS = (
    r"請問|請|試|求出|求解|求|解出|解下列|解|下列|一元[一二]次方程式|[一二]次方程式|方程式|方程"
    r"|[的之](?:值|解)|為何|是多少|為多少|多少"
    r"|\b(?:please|solve|find|the|equation|value|of)\b"
)
_CALC_WORDS = r"請問|請|試|計算|算出|求出|求|等於多少|是多少|等於|多少|為何|[的之]值|\b(?:calculate|compute|evaluate|what is)\b"


def _check_equation(text: str, answer: str) -> SolutionCheck | None:
    body = re.sub(r"\bfor\s+[a-z]\s*[?.]*$", "", text.strip(), flags=re.IGNORECASE)
    body = _strip(body, _SOLVE_WORDS)
    body = re.sub(r"^[a-z]\s*[:,]\s*", "", body)
    body = re.sub(r"\s*[:,]\s*[a-z]$", "", body)
    match = re.fullmatch(rf"({_EXPR})=({_EXPR})", body)
    if not match:
        return None
    diff = sp.expand(_parse(match.group(1)) - _parse(match.group(2)))
    symbols = list(diff.free_symbols)
    if len(symbols) != 1 or not diff.is_polynomial(symbols[0]):
        return None
    var = symbols[0]
    if not 1 <= sp.degree(diff, var) <= 4:
        return None
    roots = sp.solve(diff, var)
    if not roots or any(not root.is_rational for root in roots):
        return None

    found: list[sp.Expr] = []
    for line in _tail(answer):
        current: list[sp.Expr] = []
        for m in re.finditer(rf"(?<![a-zA-Z0-9)*/^.]){var}\s*=", line):
            before = line[: m.start()].rstrip()
            if before and before[-1] in "+-*/^":
                continue
            after = line[m.end():]
            run = _leading_run(after)
            if after.lstrip()[len(run):].lstrip().startswith("="):
                continue
            values = _values(after)
            if values is None:
                if current:
                    return None
                continue
            current.extend(values)
        if current:
            found = current + found
            if len(found) >= len(roots):
                break
        elif found:
            break
    if not found and len(roots) == 1:
        lines = _tail(answer)
        if lines and "=" not in lines[0] and (
            _ANSWER_LABEL.search(lines[0]) or _number(lines[0]) is not None
        ):
            value = _final_value(lines[0])
            found = [] if value is None else [value]
    if not found:
        return None

    matches = all(any(_same(f, r) for f in found) for r in roots) and all(
        any(_same(f, r) for r in roots) for f in found
    )
    if not matches:
        if len(found) < len(roots):
            return None
        if any(_compare(f, r) is None for f in found for r in roots):
            return None
    return SolutionCheck(
        "solve",
        ", ".join(str(r) for r in roots),
        " 或 ".join(f"${var} = {sp.latex(r)}$" for r in roots),
        matches,
    )


def _check_arithmetic(text: str, answer: str) -> SolutionCheck | None:
    body = _strip(text, _CALC_WORDS).rstrip("= ?")
    if not re.fullmatch(r"[0-9.+\-*/^() ]+", body) or not re.search(r"[\d)]\s*[+\-*/^]", body):
        return None
    expected = _parse(body)
    value = _final_value(answer)
    return None if value is None else _result("evaluate", expected, value)


def _check_vertex(text: str, answer: str) -> SolutionCheck | None:
    match = re.fullmatch(
        rf"(?:已知|設|若)?\s*(?:二次函數|拋物線|函數)?\s*(?:[fg]\(x\)|y)\s*=\s*({_EXPR}?)\s*,?\s*"
        rf"(?:試|請)?求(?:出)?(?:其|此函數|該函數|函數)?(?:圖形)?的?頂點(?:坐標|座標)?(?:為何|是多少)?[?.。]*",
        text,
    )
    if not match:
        return None
    x = sp.Symbol("x")
    expr = _parse(match.group(1))
    if expr.free_symbols != {x} or not expr.is_polynomial(x) or sp.degree(expr, x) != 2:
        return None
    a, b, _ = sp.Poly(expr, x).all_coeffs()
    h = -b / (2 * a)
    k = expr.subs(x, h)
    part = r"((?:[^,()]|\(\([^()]*\)/\([^()]*\)\))+)"
    for line in _tail(answer):
        for left, right in reversed(re.findall(rf"\(\s*{part},\s*{part}\)", line)):
            px, py = _number(left), _number(right)
            if px is None or py is None:
                continue
            checks = (_compare(px, h), _compare(py, k))
            if None in checks:
                return None
            return SolutionCheck(
                "vertex", f"({h}, {k})", f"$({sp.latex(h)}, {sp.latex(k)})$", all(checks)
            )
    return None


_TRANSFORMS: dict[str, tuple[str, Callable[[sp.Expr, sp.Symbol], sp.Expr]]] = {
    "factor": (r"因式分解|\bfactori[sz]e\b|\bfactor\b", lambda e, v: sp.factor(e)),
    "expand": (r"展開|\bexpand\b", lambda e, v: sp.expand(e)),
    "derivative": (r"\bdifferentiate\b|\bderivative\b|導函數|導數|微分", lambda e, v: sp.diff(e, v)),
}


def _check_transform(text: str, answer: str) -> SolutionCheck | None:
    for operation, (words, apply) in _TRANSFORMS.items():
        if not re.search(words, text, flags=re.IGNORECASE):
            continue
        body = _strip(
            re.sub(words, " ", text, flags=re.IGNORECASE),
            r"請問|請|試|將|把|對|求出|求|下式|的|為何|\b(?:find|the|of|please)\b",
        )
        body = re.sub(r"^(?:[fg]\(x\)|y)\s*=\s*", "", body)
        if not re.fullmatch(_EXPR, body):
            return None
        expr = _parse(body)
        symbols = list(expr.free_symbols)
        if len(symbols) != 1 or not expr.is_polynomial(symbols[0]):
            return None
        var = symbols[0]
        if sp.degree(expr, var) > _MAX_POWER:
            return None
        expected = apply(expr, var)
        for line in _tail(answer):
            candidate = line.rsplit("=", 1)[-1]
            runs = [
                r.strip().rstrip(".")
                for r in re.findall(_EXPR, candidate)
                if re.search(r"\d", r) and not re.search(r"[a-z]{2}", r)
            ]
            if not runs:
                continue
            if len(runs) > 1:
                return None
            got = _parse(runs[0])
            if got.free_symbols - {var}:
                return None
            # An equivalent but unfactored form is not a confirmed factorization.
            if operation == "factor" and not expected.is_Add and "(" not in runs[0]:
                return None
            return _result(operation, expected, got)
        return None
    return None


def check_solution(problem: str, answer: str, subject: str | None = None) -> SolutionCheck | None:
    if subject and not re.search(r"數|math", subject, flags=re.IGNORECASE):
        return None
    if not answer.strip() or len(problem) > 160:
        return None
    text = _clean(problem, markdown=False).strip()
    for check in (_check_vertex, _check_transform, _check_equation, _check_arithmetic):
        try:
            result = check(text, answer)
        except Exception:
            continue
        if result is not None:
            return result
    return None

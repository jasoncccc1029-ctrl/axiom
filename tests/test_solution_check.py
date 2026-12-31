"""Free-text solver verification only judges problems it clearly understands."""

from __future__ import annotations

from unittest.mock import AsyncMock, MagicMock

import pytest

from app.agent.schemas import VerificationStatus
from app.application.problem_solver import ProblemSolveRequest, ProblemSolverService
from app.application.solution_check import check_solution, extract_final_answer, tidy_solution


@pytest.mark.parametrize(
    ("problem", "answer"),
    [
        ("解方程式 2x + 3 = 11", "移項得 $2x = 8$\n\n**答案：** $x = 4$"),
        ("2x + 3 = 11", "x=4"),
        ("已知 f(x)=x^2-4x+3，求頂點坐標", "配方得 $(x-2)^2-1$\n因此頂點坐標為 $(2, -1)$。"),
        ("x^2-5x+6=0", "答案：$x=2$ 或 $x=3$"),
        ("x^2=9", "$$x = \\pm 3$$"),
        ("3x=2", "所以 $x=\\frac{2}{3}$"),
        ("solve 2*x+4=10", "x=3"),
        ("計算 (3+5)*2", "答案是 16"),
        ("0.1+0.2", "0.3"),
        ("因式分解 x^2-9", "答案：$(x-3)(x+3)$"),
        ("求 f(x)=x^3+2x 的導函數", "$f'(x)=3x^2+2$"),
    ],
)
def test_correct_answers_are_confirmed(problem, answer):
    check = check_solution(problem, answer, "高二數學")
    assert check is not None and check.matches


def test_wrong_answer_is_flagged():
    check = check_solution("2x+3=11", "答案：x=5", "高二數學")
    assert check is not None and not check.matches and check.result == "4"


@pytest.mark.parametrize(
    ("problem", "answer"),
    [
        ("小明有 3 顆蘋果，又買了 5 顆，共有幾顆？", "8 顆"),
        ("已知 2x+3=11，求 4x 的值", "16"),
        ("9^9^9^9", "很大"),
        ("2^100000", "很大"),
        ("3x=1", "x=0.333"),
        ("x^2=2", "x=±√2"),
        ("2x+3=11", "請參考上面的步驟"),
    ],
)
def test_unclear_cases_are_not_judged(problem, answer):
    assert check_solution(problem, answer, "高二數學") is None


def test_other_subjects_are_not_judged():
    assert check_solution("2+2", "4", "物理") is None


def test_final_answer_extraction():
    text = tidy_solution("### 步驟\n先移項\n\n**答案：**\n$$\n8 顆\n$$")
    assert "**步驟**" in text
    assert extract_final_answer(text) == "$$\n8 顆\n$$"
    plain = "第一行說明\n第二行說明"
    assert extract_final_answer(plain) == plain


def _service(full_text: str) -> ProblemSolverService:
    provider = MagicMock()
    provider.name = "test"
    provider.model = "m"
    provider.solve = AsyncMock(return_value={"answer": "$$", "full_text": full_text})
    return ProblemSolverService(provider)


@pytest.mark.asyncio
async def test_solver_keeps_full_solution_and_verifies():
    text = "兩邊同減 3\n$$\nx=4\n$$"
    response = await _service(text).solve(ProblemSolveRequest(problem="2x + 3 = 11", subject="高二數學"))
    assert response.verification_status == VerificationStatus.VERIFIED
    assert response.proposed_solution == text
    assert response.final_answer == "$x = 4$"


@pytest.mark.asyncio
async def test_solver_reports_unverifiable_instead_of_failed():
    text = "這句話的意思是……\n用法如上。"
    response = await _service(text).solve(ProblemSolveRequest(problem="What does 'give up' mean?", subject="英文"))
    assert response.verification_status == VerificationStatus.NOT_VERIFIABLE
    assert response.final_answer == text

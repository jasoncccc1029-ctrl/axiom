"""Independent context budget manager for Workflow LLM calls."""

from __future__ import annotations

from dataclasses import dataclass, field


def estimate_tokens(text: str) -> int:
    """Conservative token estimate. CJK chars count as 1 token."""
    if not text:
        return 0
    cjk = 0
    other = 0
    for char in text:
        code = ord(char)
        if (
            0x4E00 <= code <= 0x9FFF
            or 0x3400 <= code <= 0x4DBF
            or 0x3040 <= code <= 0x30FF
            or 0xAC00 <= code <= 0xD7AF
        ):
            cjk += 1
        else:
            other += 1
    return cjk + (other + 3) // 4


def clip_to_tokens(text: str, limit: int) -> str:
    if limit <= 0 or not text:
        return ""
    if estimate_tokens(text) <= limit:
        return text
    out: list[str] = []
    used = 0
    for char in text:
        cost = 1 if estimate_tokens(char) >= 1 and ord(char) > 127 else 1
        # Keep the loop simple and conservative: 1 char ~= 1 token for clipping.
        if used + 1 > limit:
            break
        out.append(char)
        used += 1
        _ = cost
    clipped = "".join(out).rstrip()
    return clipped + ("…" if clipped != text else "")


@dataclass(frozen=True)
class TokenBudget:
    profile: str
    system: int
    input: int
    retrieved: int
    output: int
    margin: int
    num_ctx: int


OLLAMA_WORKFLOW = TokenBudget(
    profile="ollama_2048_workflow",
    system=280,
    input=360,
    retrieved=420,
    output=640,
    margin=348,
    num_ctx=2048,
)

OPENAI_WORKFLOW = TokenBudget(
    profile="openai_workflow",
    system=600,
    input=1200,
    retrieved=1800,
    output=1600,
    margin=400,
    num_ctx=8192,
)

CLOUD_WORKFLOW = TokenBudget(
    profile="cloud_workflow",
    system=500,
    input=1000,
    retrieved=1400,
    output=1200,
    margin=400,
    num_ctx=8192,
)


def budget_for_provider(provider_id: str) -> TokenBudget:
    pid = (provider_id or "").strip().lower()
    if pid == "ollama":
        return OLLAMA_WORKFLOW
    if pid == "openai":
        return OPENAI_WORKFLOW
    return CLOUD_WORKFLOW


@dataclass
class FittedContext:
    ok: bool
    system: str = ""
    message: str = ""
    retrieved: str = ""
    output_tokens: int = 0
    num_ctx: int = 2048
    dropped_retrieved: int = 0
    error_code: str | None = None
    usage: dict[str, int] = field(default_factory=dict)


class ContextBudgetManager:
    def fit(
        self,
        *,
        provider_id: str,
        system: str,
        message: str,
        retrieved_chunks: list[str] | None = None,
    ) -> FittedContext:
        budget = budget_for_provider(provider_id)
        system_text = clip_to_tokens(system.strip(), budget.system)
        message_text = clip_to_tokens(message.strip(), budget.input)
        chunks = [chunk.strip() for chunk in (retrieved_chunks or []) if chunk and chunk.strip()]
        dropped = 0

        def pack(items: list[str]) -> str:
            return "\n\n".join(items)

        retrieved_text = pack(chunks)
        while chunks and estimate_tokens(retrieved_text) > budget.retrieved:
            chunks.pop()  # drop secondary / later chunks first
            dropped += 1
            retrieved_text = pack(chunks)
        if estimate_tokens(retrieved_text) > budget.retrieved:
            retrieved_text = clip_to_tokens(retrieved_text, budget.retrieved)

        usage = {
            "system": estimate_tokens(system_text),
            "input": estimate_tokens(message_text),
            "retrieved": estimate_tokens(retrieved_text),
            "output": budget.output,
            "margin": budget.margin,
        }
        total = usage["system"] + usage["input"] + usage["retrieved"] + usage["output"] + usage["margin"]
        if usage["system"] > budget.system or usage["input"] > budget.input:
            return FittedContext(ok=False, error_code="budget_exceeded", usage=usage, num_ctx=budget.num_ctx)
        if total > budget.num_ctx:
            overflow = total - budget.num_ctx
            if usage["retrieved"] > 0:
                retrieved_text = clip_to_tokens(retrieved_text, max(0, usage["retrieved"] - overflow))
                usage["retrieved"] = estimate_tokens(retrieved_text)
                total = usage["system"] + usage["input"] + usage["retrieved"] + usage["output"] + usage["margin"]
            if total > budget.num_ctx:
                return FittedContext(
                    ok=False,
                    error_code="budget_exceeded",
                    usage=usage,
                    dropped_retrieved=dropped,
                    num_ctx=budget.num_ctx,
                )
        if not message_text:
            return FittedContext(ok=False, error_code="budget_exceeded", usage=usage, num_ctx=budget.num_ctx)
        return FittedContext(
            ok=True,
            system=system_text,
            message=message_text,
            retrieved=retrieved_text,
            output_tokens=budget.output,
            num_ctx=budget.num_ctx,
            dropped_retrieved=dropped,
            usage=usage,
        )

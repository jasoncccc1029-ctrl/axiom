"""Provider factory — process-default Brain selection.

Adapters load secrets / URLs from ``app.config.settings``.
Agent / Solver / Learning Loop must not read provider env vars themselves.
"""

from __future__ import annotations

import httpx
from pydantic import BaseModel

from app.providers.base import ModelProvider
from app.providers.cloud import CloudProvider
from app.providers.deepseek import DeepSeekProvider
from app.providers.exceptions import ProviderNotConfiguredError
from app.providers.gemini import GeminiProvider
from app.providers.groq import GroqProvider
from app.providers.ollama import OllamaProvider
from app.providers.openai import OpenAIProvider
from app.providers.types import ProviderId


class BrainOption(BaseModel):
    id: str
    label: str
    available: bool
    detail: str = ""


def normalize_provider_id(raw: str | None) -> str:
    provider = (raw or "").strip().lower()
    if provider in {"google", "google-gemini"}:
        return ProviderId.GEMINI.value
    if provider in {"auto", "best", ""}:
        return "auto"
    return provider


def provider_configured(provider_id: str) -> bool:
    from app.config import settings

    pid = normalize_provider_id(provider_id)
    if pid == ProviderId.GEMINI.value:
        return bool((settings.gemini_api_key or "").strip())
    if pid == ProviderId.OPENAI.value:
        return bool((settings.openai_api_key or "").strip())
    if pid == ProviderId.DEEPSEEK.value:
        return bool((settings.deepseek_api_key or "").strip())
    if pid == ProviderId.GROQ.value:
        return bool((settings.groq_api_key or "").strip())
    if pid == ProviderId.OLLAMA.value:
        return True
    return False


def list_brain_options() -> list[BrainOption]:
    from app.config import settings

    options = [
        BrainOption(
            id="auto",
            label="自動（優先最佳可用）",
            available=True,
            detail="Gemini 忙碌時自動改試 Groq／DeepSeek／OpenAI／本機",
        ),
        BrainOption(
            id=ProviderId.GEMINI.value,
            label="Gemini",
            available=provider_configured(ProviderId.GEMINI.value),
            detail=(
                (settings.gemini_model or "gemini")
                if provider_configured(ProviderId.GEMINI.value)
                else "未設定 GEMINI_API_KEY"
            ),
        ),
        BrainOption(
            id=ProviderId.GROQ.value,
            label="Groq",
            available=provider_configured(ProviderId.GROQ.value),
            detail=(
                (settings.groq_model or "llama")
                if provider_configured(ProviderId.GROQ.value)
                else "未設定 GROQ_API_KEY"
            ),
        ),
        BrainOption(
            id=ProviderId.DEEPSEEK.value,
            label="DeepSeek",
            available=provider_configured(ProviderId.DEEPSEEK.value),
            detail=(
                (settings.deepseek_model or "deepseek-chat")
                if provider_configured(ProviderId.DEEPSEEK.value)
                else "未設定 DEEPSEEK_API_KEY"
            ),
        ),
        BrainOption(
            id=ProviderId.OPENAI.value,
            label="OpenAI",
            available=provider_configured(ProviderId.OPENAI.value),
            detail=(
                (settings.openai_model or "gpt")
                if provider_configured(ProviderId.OPENAI.value)
                else "未設定 OPENAI_API_KEY"
            ),
        ),
        BrainOption(
            id=ProviderId.OLLAMA.value,
            label="Ollama（本機）",
            available=True,
            detail=settings.ollama_model or "llama",
        ),
    ]
    return options


def auto_provider_order() -> list[str]:
    """Prefer cloud brains that are configured, then Ollama."""
    from app.config import settings

    preferred = normalize_provider_id(settings.ai_provider)
    order: list[str] = []
    for pid in (
        preferred if preferred != "auto" else None,
        ProviderId.GEMINI.value,
        ProviderId.GROQ.value,
        ProviderId.DEEPSEEK.value,
        ProviderId.OPENAI.value,
        ProviderId.OLLAMA.value,
    ):
        if not pid or pid in order:
            continue
        if pid == ProviderId.OLLAMA.value or provider_configured(pid):
            order.append(pid)
    return order or [ProviderId.OLLAMA.value]


def get_provider(
    client: httpx.AsyncClient | None = None,
    *,
    provider_id: str | None = None,
) -> ModelProvider:
    from app.config import settings

    provider = normalize_provider_id(provider_id or settings.ai_provider)
    if provider == "auto":
        provider = normalize_provider_id(settings.ai_provider)
        if provider == "auto":
            provider = ProviderId.OLLAMA.value

    if provider == ProviderId.OPENAI.value:
        return OpenAIProvider.from_settings(client=client)

    if provider == ProviderId.GEMINI.value:
        return GeminiProvider.from_settings(client=client)

    if provider == ProviderId.DEEPSEEK.value:
        return DeepSeekProvider.from_settings(client=client)

    if provider == ProviderId.GROQ.value:
        return GroqProvider.from_settings(client=client)

    if provider == ProviderId.ANTHROPIC.value:
        raise ProviderNotConfiguredError(
            provider,
            message=(
                "anthropic adapter 尚未啟用（Phase 5）。"
                "目前請使用 AI_PROVIDER=ollama、openai、gemini、deepseek 或 groq。"
            ),
        )

    if provider == "cloud":
        return CloudProvider()

    return OllamaProvider.from_settings(client=client)

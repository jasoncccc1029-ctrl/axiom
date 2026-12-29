"""DeepSeek provider — OpenAI-compatible chat completions."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import httpx
import pytest

BACKEND_ROOT = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND_ROOT))

from app.providers.deepseek import DeepSeekProvider  # noqa: E402
from app.providers.exceptions import ProviderNotConfiguredError  # noqa: E402
from app.providers.factory import (  # noqa: E402
    auto_provider_order,
    list_brain_options,
    provider_configured,
)
from app.providers.types import GenerateRequest, ProviderId  # noqa: E402


def test_deepseek_identity():
    provider = DeepSeekProvider(api_key="sk-test", model="deepseek-chat")
    assert provider.name == "deepseek"
    assert provider.identity == "deepseek:deepseek-chat"


@pytest.mark.asyncio
async def test_deepseek_missing_key():
    provider = DeepSeekProvider(api_key="")
    with pytest.raises(ProviderNotConfiguredError):
        await provider.chat("hi")


@pytest.mark.asyncio
async def test_deepseek_chat_completions():
    seen: dict[str, object] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path.endswith("/chat/completions")
        body = json.loads(request.content.decode())
        seen["body"] = body
        return httpx.Response(
            200,
            json={
                "choices": [
                    {"message": {"role": "assistant", "content": "斜率是變化率。"}}
                ]
            },
        )

    transport = httpx.MockTransport(handler)
    async with httpx.AsyncClient(transport=transport) as client:
        provider = DeepSeekProvider(api_key="sk-test", client=client)
        result = await provider.generate(
            GenerateRequest(
                message="什麼是斜率？",
                purpose="chat",
                metadata={
                    "history": [{"role": "user", "content": "你好"}, {"role": "assistant", "content": "嗨"}]
                },
            )
        )
        assert "斜率" in result.content
        assert result.provider == ProviderId.DEEPSEEK
        body = seen["body"]
        assert isinstance(body, dict)
        roles = [m["role"] for m in body["messages"]]
        assert "system" in roles
        assert roles.count("user") >= 2


def test_deepseek_in_auto_order(monkeypatch):
    from app import config as config_mod

    monkeypatch.setattr(config_mod.settings, "gemini_api_key", "g")
    monkeypatch.setattr(config_mod.settings, "deepseek_api_key", "sk-d")
    monkeypatch.setattr(config_mod.settings, "openai_api_key", "")
    monkeypatch.setattr(config_mod.settings, "ai_provider", "gemini")
    assert provider_configured("deepseek") is True
    order = auto_provider_order()
    assert "gemini" in order
    assert "deepseek" in order
    assert order.index("deepseek") > order.index("gemini")
    labels = {o.id: o for o in list_brain_options()}
    assert labels["deepseek"].available is True

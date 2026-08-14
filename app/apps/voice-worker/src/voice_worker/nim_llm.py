"""NVIDIA NIM chat LLM for LiveKit Agents.

NIM exposes an OpenAI-compatible streaming endpoint, so this implementation is
a thin adapter: it serializes LiveKit's ChatContext/Tool objects to the OpenAI
wire format, streams from NIM, and re-emits the tokens as LiveKit ChatChunks.

Note: the LiveKit SDK evolves quickly. Verify API surface against the installed
package before upgrading (see docs at docs.livekit.io).
"""

from __future__ import annotations

import json
from typing import Any

import aiohttp
from livekit import agents

from . import config
from .nim_protocol import build_chat_request, parse_sse_line

from livekit.agents import llm
from livekit.agents.llm import _provider_format
from livekit.agents.llm._provider_format import openai as openai_fmt

_API_KEY = config.settings.nvidia_api_key
_BASE_URL = config.settings.nvidia_base_url.rstrip("/")


def build_tools(tools: list[llm.Tool]) -> list[dict[str, Any]]:
    if not tools:
        return []
    tool_ctx = llm.ToolContext(*tools)
    return openai_fmt.to_fnc_ctx(tool_ctx, strict=False)


class NIMLLM(llm.LLM):
    def __init__(
        self,
        *,
        model: str | None = None,
        base_url: str | None = None,
        api_key: str | None = None,
        temperature: float | None = None,
        max_tokens: int | None = None,
    ) -> None:
        super().__init__()
        self._model = model or config.settings.nvidia_model
        self._base_url = (base_url or _BASE_URL).rstrip("/")
        self._api_key = api_key or _API_KEY
        self._temperature = temperature
        self._max_tokens = max_tokens

    @property
    def model(self) -> str:
        return self._model

    @property
    def provider(self) -> str:
        return "nvidia-nim"

    def chat(
        self,
        *,
        chat_ctx: llm.ChatContext,
        tools: list[llm.Tool] | None = None,
        conn_options: agents.APIConnectOptions = agents.DEFAULT_API_CONNECT_OPTIONS,
        parallel_tool_calls: agents.NotGivenOr[bool] = agents.NOT_GIVEN,
        tool_choice: agents.NotGivenOr[llm.ToolChoice] = agents.NOT_GIVEN,
        extra_kwargs: agents.NotGivenOr[dict[str, Any]] = agents.NOT_GIVEN,
    ) -> llm.LLMStream:
        return NIMLLMStream(
            self,
            chat_ctx=chat_ctx,
            tools=tools or [],
            conn_options=conn_options,
        )


class NIMLLMStream(llm.LLMStream):
    async def _run(self) -> None:
        if not self._llm._api_key:
            raise agents.APIError(
                "NVIDIA_NIM_API_KEY is not configured", retryable=False
            )

        messages = openai_fmt.to_chat_ctx(self._chat_ctx)[0]
        body = build_chat_request(
            model=self._llm._model,
            messages=messages,
            tools=build_tools(self._tools),
            stream=True,
            temperature=self._llm._temperature,
            max_tokens=self._llm._max_tokens,
        )
        headers = {
            "Authorization": f"Bearer {self._llm._api_key}",
            "Content-Type": "application/json",
        }
        url = f"{self._llm._base_url}/v1/chat/completions"

        try:
            async with aiohttp.ClientSession() as session:
                async with session.post(url, headers=headers, json=body) as response:
                    if response.status >= 400:
                        text = await response.text()
                        raise agents.APIStatusError(
                            f"NIM request failed with HTTP {response.status}: {text[:500]}",
                            status_code=response.status,
                            retryable=response.status >= 500,
                        )
                    async for line in _iter_sse_lines(response):
                        parsed = parse_sse_line(line)
                        if parsed is None:
                            continue
                        tool_calls = [
                            llm.FunctionToolCall(
                                call_id=tc.get("id") or "",
                                name=tc.get("name") or "",
                                arguments=tc.get("arguments") or "",
                            )
                            for tc in parsed.tool_calls
                        ]
                        delta = llm.ChoiceDelta(
                            role=parsed.role,
                            content=parsed.content,
                            tool_calls=tool_calls,
                        )
                        usage = None
                        if parsed.usage:
                            usage = llm.CompletionUsage(
                                prompt_tokens=parsed.usage.get("prompt_tokens", 0),
                                completion_tokens=parsed.usage.get("completion_tokens", 0),
                                total_tokens=parsed.usage.get("total_tokens", 0),
                            )
                        await self._event_ch.send(
                            llm.ChatChunk(id=parsed.id, delta=delta, usage=usage)
                        )
        except agents.APIError:
            raise
        except Exception as error:
            raise agents.APIConnectionError(f"NIM connection failed: {error}") from error


async def _iter_sse_lines(response: aiohttp.ClientResponse):
    """Yield individual SSE lines from a streaming response body."""
    buffer = ""
    async for raw in response.content:
        buffer += raw.decode("utf-8", errors="replace")
        while "\n" in buffer:
            line, buffer = buffer.split("\n", 1)
            stripped = line.strip()
            if not stripped:
                continue
            if stripped.startswith("data:"):
                yield stripped

"""NVIDIA NIM / OpenAI-compatible request serialization and SSE parsing.

Kept free of livekit imports so it can be unit tested without the SDK.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class ParsedDelta:
    id: str
    role: str | None = None
    content: str | None = None
    tool_calls: list[dict[str, Any]] = field(default_factory=list)
    usage: dict[str, Any] | None = None


def build_chat_request(
    *,
    model: str,
    messages: list[dict[str, Any]],
    tools: list[dict[str, Any]] | None = None,
    stream: bool = True,
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> dict[str, Any]:
    body: dict[str, Any] = {
        "model": model,
        "messages": messages,
        "stream": stream,
    }
    if tools:
        body["tools"] = tools
        body["tool_choice"] = "auto"
    if temperature is not None:
        body["temperature"] = temperature
    if max_tokens is not None:
        body["max_tokens"] = max_tokens
    if stream:
        body["stream_options"] = {"include_usage": True}
    return body


def parse_sse_line(line: str) -> ParsedDelta | None:
    """Parse a single SSE line from a NIM chat completions stream.

    Returns None for keep-alives, data: [DONE] and non-data lines.
    """
    if not line.startswith("data:"):
        return None
    payload = line[len("data:") :].strip()
    if not payload or payload == "[DONE]":
        return None
    import json

    try:
        chunk = json.loads(payload)
    except json.JSONDecodeError:
        return None

    choice = (chunk.get("choices") or [None])[0]
    delta = (choice or {}).get("delta") or {}
    tool_calls = []
    for tc in delta.get("tool_calls") or []:
        fn = tc.get("function") or {}
        tool_calls.append(
            {
                "id": tc.get("id") or "",
                "type": tc.get("type") or "function",
                "name": fn.get("name") or "",
                "arguments": fn.get("arguments") or "",
            }
        )
    return ParsedDelta(
        id=chunk.get("id") or "",
        role=delta.get("role"),
        content=delta.get("content"),
        tool_calls=tool_calls,
        usage=chunk.get("usage"),
    )

"""Tests for the pure NIM protocol serialization/parsing."""

from voice_worker.nim_protocol import build_chat_request, parse_sse_line


def test_build_chat_request_streaming_defaults():
    body = build_chat_request(
        model="meta/llama-3.3-70b-instruct",
        messages=[{"role": "user", "content": "hi"}],
    )
    assert body["model"] == "meta/llama-3.3-70b-instruct"
    assert body["stream"] is True
    assert body["stream_options"] == {"include_usage": True}
    assert "tools" not in body


def test_build_chat_request_with_tools():
    tool = {"type": "function", "function": {"name": "capture_lead"}}
    body = build_chat_request(
        model="m", messages=[], tools=[tool], temperature=0.5
    )
    assert body["tools"] == [tool]
    assert body["tool_choice"] == "auto"
    assert body["temperature"] == 0.5


def test_parse_sse_content_delta():
    line = 'data: {"id":"chatcmpl-1","choices":[{"delta":{"role":"assistant","content":"Hello"}}]}'
    parsed = parse_sse_line(line)
    assert parsed is not None
    assert parsed.content == "Hello"
    assert parsed.role == "assistant"
    assert parsed.tool_calls == []


def test_parse_sse_tool_call_delta():
    line = (
        'data: {"id":"chatcmpl-2","choices":[{"delta":{"tool_calls":['
        '{"index":0,"id":"call_1","type":"function",'
        '"function":{"name":"capture_lead","arguments":"{\\"name\\":\\"Ann\\"}"}}]}}]}'
    )
    parsed = parse_sse_line(line)
    assert parsed is not None
    assert parsed.tool_calls[0]["name"] == "capture_lead"
    assert '"name":"Ann"' in parsed.tool_calls[0]["arguments"]


def test_parse_sse_ignores_keepalive_and_done():
    assert parse_sse_line(": keep-alive") is None
    assert parse_sse_line("data: [DONE]") is None
    assert parse_sse_line("") is None


def test_parse_sse_usage_chunk():
    line = 'data: {"id":"chatcmpl-3","choices":[],"usage":{"prompt_tokens":10,"completion_tokens":5,"total_tokens":15}}'
    parsed = parse_sse_line(line)
    assert parsed is not None
    assert parsed.usage == {"prompt_tokens": 10, "completion_tokens": 5, "total_tokens": 15}

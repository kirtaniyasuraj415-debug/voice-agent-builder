"""Tests for agent payload construction and prompt building."""

from voice_worker.agent_payload import (
    KnowledgeSource,
    config_from_dict,
    tool_from_dict,
)


def test_config_from_dict_with_voice():
    cfg = config_from_dict(
        {
            "name": "Receptionist",
            "purpose": "Answer calls",
            "language": "hi-IN",
            "model": "nvidia/llama-3.3-70b-instruct",
            "voice": {"provider": "neural", "name": "Aria", "speed": 1.2},
        }
    )
    assert cfg.name == "Receptionist"
    assert cfg.language == "hi-IN"
    assert cfg.voice.name == "Aria"
    assert cfg.voice.speed == 1.2


def test_tool_from_dict():
    tool = tool_from_dict({"id": "t1", "type": "http", "name": "Check inventory", "endpoint": "https://x"})
    assert tool.id == "t1"
    assert tool.endpoint == "https://x"
    assert tool.enabled is True


def test_build_system_prompt_includes_knowledge():
    from voice_worker.agent_payload import AgentConfig, AgentPayload

    payload = AgentPayload(
        agent_id="a1",
        version_id="v1",
        org_id="o1",
        config=AgentConfig(purpose="Help callers", instructions="Be polite."),
        knowledge=[KnowledgeSource(id="k1", type="text", title="Menu", text="We open at 9am.")],
    )
    prompt = payload.build_system_prompt()
    assert "Be polite." in prompt
    assert "We open at 9am." in prompt


def test_parse_room_name():
    from voice_worker.loader import parse_room_name

    assert parse_room_name("call-call-123") == "call-123"
    assert parse_room_name("plain-room") == "plain-room"
    assert parse_room_name("") is None

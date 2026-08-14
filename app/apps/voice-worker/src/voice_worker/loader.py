"""Resolve which published agent answers a given room/call."""

from __future__ import annotations

from typing import Any

from .agent_payload import (
    AgentPayload,
    KnowledgeSource,
    config_from_dict,
    tool_from_dict,
)


def parse_room_name(room_name: str) -> str | None:
    """Extract the call id from a room name.

    The web app creates rooms named ``call-{callId}``.
    """
    if room_name.startswith("call-"):
        return room_name[len("call-") :]
    return room_name or None


async def load_agent_payload(firestore: Any, room_name: str) -> AgentPayload | None:
    """Load the published agent configuration for a call room.

    Resolution chain: room -> calls/{callId} -> agents/{agentId} ->
    agent_versions/{publishedVersionId} -> config + knowledge + tools.
    """
    call_id = parse_room_name(room_name)
    if not call_id:
        return None

    call = await firestore.get_document(f"calls/{call_id}")
    agent_id = (call or {}).get("agentId")
    org_id = (call or {}).get("orgId")
    if not agent_id or not org_id:
        return None

    agent = await firestore.get_document(f"agents/{agent_id}")
    if not agent:
        return None
    version_id = agent.get("publishedVersionId")
    if not version_id:
        return None

    version = await firestore.get_document(f"agent_versions/{version_id}")
    if not version:
        return None

    config = config_from_dict(version.get("config") or {})
    payload = AgentPayload(
        agent_id=agent_id,
        version_id=version_id,
        org_id=org_id,
        config=config,
        phone_number_id=agent.get("phoneNumberId"),
    )

    knowledge_rows = await firestore.run_query("knowledge", "agentId", "EQUAL", agent_id)
    payload.knowledge = [
        KnowledgeSource(
            id=str(row.get("id", "")),
            type=str(row.get("type", "text")),
            title=str(row.get("title", "Untitled")),
            text=row.get("text"),
            url=row.get("url"),
        )
        for row in knowledge_rows
        if row.get("status") == "ready"
    ]

    tool_rows = await firestore.run_query("agent_tools", "agentId", "EQUAL", agent_id)
    payload.tools = [
        tool_from_dict({**row, "id": row.get("id") or f"tool-{index}"})
        for index, row in enumerate(tool_rows)
        if row.get("enabled", True)
    ]
    return payload

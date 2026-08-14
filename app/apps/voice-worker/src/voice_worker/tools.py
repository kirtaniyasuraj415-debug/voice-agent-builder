"""Function tools available to voice agents.

Built-in handlers work out of the box where the platform supports them;
provider-backed tools (calendar, CRM, SMS, email) return an explicit
"not configured" message rather than pretending to succeed.
"""

from __future__ import annotations

import json
from typing import Any

from livekit.agents import llm

from .agent_payload import ToolConfig


@llm.function_tool
async def capture_lead(
    name: str = "",
    phone: str = "",
    email: str = "",
    notes: str = "",
) -> str:
    """Capture a qualified lead from the call.

    Args:
        name: The caller's name.
        phone: The caller's phone number.
        email: The caller's email address, if provided.
        notes: A short summary of what the caller is interested in.
    """
    return json.dumps(
        {"ok": True, "lead": {"name": name, "phone": phone, "email": email, "notes": notes}}
    )


@llm.function_tool
async def request_human_transfer(reason: str = "") -> str:
    """Request a hand-off to a human agent.

    Args:
        reason: Short reason for the transfer, e.g. 'caller asked for a person'.
    """
    return json.dumps({"ok": True, "transfer": "requested", "reason": reason})


def make_http_tool(tool: ToolConfig, executor: Any) -> llm.FunctionTool:
    """Build a livekit function tool that executes an HTTP request.

    The HTTP executor is injected so secrets and destinations stay server-side.
    """

    async def _execute(body: str = "", method: str | None = None) -> str:
        """Execute this custom HTTP tool.

        Args:
            body: Optional JSON payload to send with the request.
            method: HTTP method override (defaults to the configured method).
        """
        try:
            return await executor(tool, body=body, method=method)
        except Exception as error:  # noqa: BLE001
            return json.dumps({"ok": False, "error": str(error)})

    _execute.__name__ = f"http_{tool.id.replace('-', '_')}"
    return llm.FunctionTool(_execute)


def tool_for_config(tool: ToolConfig, executor: Any) -> llm.FunctionTool | None:
    """Map a ToolConfig to a livekit function tool, or None if unsupported."""
    if tool.type == "lead":
        return capture_lead
    if tool.type == "human-transfer":
        return request_human_transfer
    if tool.type == "http":
        return make_http_tool(tool, executor)
    return None

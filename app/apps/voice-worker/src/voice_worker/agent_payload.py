"""Dataclasses for a published agent payload loaded from Firestore."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any


@dataclass
class VoiceConfig:
    provider: str = "neural"
    name: str = "Alloy"
    speed: float = 1.0
    voice_id: str | None = None


@dataclass
class AgentConfig:
    name: str = ""
    purpose: str = ""
    business_info: str = ""
    language: str = "en-US"
    personality: str = ""
    greeting: str = ""
    instructions: str = ""
    model: str = "nvidia/llama-3.3-70b-instruct"
    fallback_behavior: str = ""
    human_transfer_rules: str = ""
    timezone: str | None = None
    max_call_duration_minutes: int = 30
    voice: VoiceConfig = field(default_factory=VoiceConfig)


@dataclass
class ToolConfig:
    id: str
    type: str
    name: str
    enabled: bool = True
    endpoint: str | None = None
    method: str | None = None
    headers: dict[str, str] | None = None
    timeout_ms: int | None = None
    auth: dict[str, Any] | None = None
    description: str = ""


@dataclass
class KnowledgeSource:
    id: str
    type: str
    title: str
    text: str | None = None
    url: str | None = None


@dataclass
class AgentPayload:
    agent_id: str
    version_id: str
    org_id: str
    config: AgentConfig
    knowledge: list[KnowledgeSource] = field(default_factory=list)
    tools: list[ToolConfig] = field(default_factory=list)
    phone_number_id: str | None = None

    def build_system_prompt(self) -> str:
        sections = [self.config.instructions or self.config.purpose]
        if self.config.personality:
            sections.append(f"Personality: {self.config.personality}")
        if self.config.business_info:
            sections.append(f"Business information:\n{self.config.business_info}")
        if self.config.greeting:
            sections.append(f"Greeting: {self.config.greeting}")
        if self.config.fallback_behavior:
            sections.append(f"Fallback behavior: {self.config.fallback_behavior}")
        if self.config.human_transfer_rules:
            sections.append(f"Human transfer rules: {self.config.human_transfer_rules}")
        if self.knowledge:
            blocks = []
            for source in self.knowledge:
                block = source.title
                if source.text:
                    block += "\n" + source.text
                blocks.append(block)
            facts = "\n\n".join(blocks)
            sections.append(f"Knowledge base:\n{facts}")
        if self.config.max_call_duration_minutes:
            sections.append(
                f"The call should not exceed {self.config.max_call_duration_minutes} minutes."
            )
        return "\n\n".join(s for s in sections if s)


def config_from_dict(data: dict[str, Any]) -> AgentConfig:
    voice = data.get("voice") or {}
    return AgentConfig(
        name=str(data.get("name", "")),
        purpose=str(data.get("purpose", "")),
        business_info=str(data.get("businessInfo", "")),
        language=str(data.get("language", "en-US")),
        personality=str(data.get("personality", "")),
        greeting=str(data.get("greeting", "")),
        instructions=str(data.get("instructions", "")),
        model=str(data.get("model", "nvidia/llama-3.3-70b-instruct")),
        fallback_behavior=str(data.get("fallbackBehavior", "")),
        human_transfer_rules=str(data.get("humanTransferRules", "")),
        timezone=data.get("timezone"),
        max_call_duration_minutes=int(data.get("maxCallDurationMinutes", 30)),
        voice=VoiceConfig(
            provider=str(voice.get("provider", "neural")),
            name=str(voice.get("name", "Alloy")),
            speed=float(voice.get("speed", 1.0)),
            voice_id=voice.get("voiceId"),
        ),
    )


def tool_from_dict(data: dict[str, Any]) -> ToolConfig:
    return ToolConfig(
        id=str(data.get("id", "")),
        type=str(data.get("type", "http")),
        name=str(data.get("name", "Tool")),
        enabled=bool(data.get("enabled", True)),
        endpoint=data.get("endpoint"),
        method=data.get("method"),
        headers=data.get("headers"),
        timeout_ms=data.get("timeoutMs"),
        auth=data.get("auth"),
        description=str(data.get("description", "")),
    )

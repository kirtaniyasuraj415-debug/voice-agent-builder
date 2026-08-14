"""Voice worker entrypoint for Voice Agent Builder.

Runs a LiveKit Agents job: resolves the published agent for the room, builds a
realtime voice session (NVIDIA NIM LLM + OpenAI/Deepgram STT/TTS + Silero VAD),
and hosts the conversation until the room closes.
"""

from __future__ import annotations

import logging
from typing import Any

import aiohttp
from livekit import agents
from livekit.agents import AutoSubscribe, JobContext, WorkerOptions, cli, llm
from livekit.agents.voice import Agent, AgentSession
from livekit.plugins import openai, silero

from . import config, tools as worker_tools
from .firestore import FirestoreClient
from .loader import load_agent_payload
from .nim_llm import NIMLLM

logger = logging.getLogger("voice_worker")


def build_stt() -> Any:
    return openai.STT(model="gpt-4o-mini-transcribe")


def build_tts() -> Any:
    return openai.TTS(model="gpt-4o-mini-tts", voice="alloy")


async def entrypoint(job: JobContext) -> None:
    await job.connect(auto_subscribe=AutoSubscribe.AUDIO_ONLY)

    logger.info("room %s", job.room.name)

    async with aiohttp.ClientSession() as http:
        firestore = FirestoreClient(http)
        payload = await load_agent_payload(firestore, job.room.name)

        if payload is None:
            logger.error("no published agent found for room %s", job.room.name)
            await job.room.disconnect()
            return

        await _run_session(job, payload, http)


async def _run_session(
    job: JobContext,
    payload: Any,
    http: aiohttp.ClientSession,
) -> None:
    system_prompt = payload.build_system_prompt()
    chat_ctx = llm.ChatContext()
    chat_ctx.add_message(role="system", text=system_prompt)

    tool_objs: list[llm.Tool] = []
    executor = worker_tools.build_http_tool_executor(http)
    for tool_config in payload.tools:
        tool = worker_tools.tool_for_config(tool_config, executor)
        if tool is not None:
            tool_objs.append(tool)

    llm_instance = NIMLLM(model=payload.config.model)
    stt = build_stt()
    tts = build_tts()
    vad = silero.VAD.load(min_silence_duration=0.6)

    session = AgentSession(
        stt=stt,
        tts=tts,
        vad=vad,
        llm=llm_instance,
        tools=tool_objs,
        turn_handling={"interruptions": "resume"},
    )

    agent = Agent(
        instructions=system_prompt,
        chat_ctx=chat_ctx,
        tools=tool_objs,
    )

    logger.info(
        "starting agent %s (version %s) in room %s",
        payload.agent_id,
        payload.version_id,
        job.room.name,
    )
    await session.start(
        agent=agent,
        room=job.room,
        capture_run=False,
        record=False,
    )


def main() -> None:
    missing = config.settings.missing()
    if missing:
        raise SystemExit(f"Missing environment configuration: {', '.join(missing)}")
    logging.basicConfig(level=config.settings.log_level)

    cli.run_app(
        WorkerOptions(
            entrypoint_fnc=entrypoint,
            agent_name="voice-agent",
            load_trpc=True,
        )
    )


if __name__ == "__main__":
    main()

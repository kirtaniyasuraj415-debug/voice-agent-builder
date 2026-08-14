# Voice Agent Builder — Voice Worker

Realtime voice agent worker that answers phone calls for published agents. Built on
[LiveKit Agents](https://docs.livekit.io/agents/) and the NVIDIA NIM chat
completions API.

## How it works

1. A call arrives and the web app creates a LiveKit room named `call-{callId}` and a
   call document in Firestore.
2. This worker resolves the room name to the call, then to the agent and its
   **latest published version** (`agents/{id}.publishedVersionId` ->
   `agent_versions/{versionId}`), plus that agent's `knowledge` and `agent_tools`.
3. It builds a realtime voice session: NVIDIA NIM LLM (via `NIMLLM`, an SSE chat
   completions client), OpenAI STT/TTS (Deepgram is wired as an alternative),
   Silero VAD, and the agent's configured tools.
4. It hosts the conversation until the room closes.

Firestore is accessed through a small REST client (`firestore.py`) that authenticates
with a service-account JWT + OAuth2 token exchange, so the worker does not need the
Firebase Admin SDK.

## Requirements

- Python 3.11+
- A LiveKit Cloud project (`LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`)
- NVIDIA NIM API key (`NVIDIA_NIM_API_KEY`) with an OpenAI-compatible endpoint
- OpenAI API key for STT/TTS (`OPENAI_API_KEY`)
- Firebase Admin service account (see `FIREBASE_*` in `.env.example`)

## Setup

```bash
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env
```

## Run

```bash
voice-worker
```

## Test

```bash
pytest
```

## Layout

- `src/voice_worker/main.py` — LiveKit `run_app` entrypoint and session assembly
- `src/voice_worker/nim_llm.py` — `llm.LLM` subclass streaming from NIM chat completions
- `src/voice_worker/nim_protocol.py` — request/SSE serialization (pure functions)
- `src/voice_worker/firestore.py` — Firestore REST client (pure decode helpers)
- `src/voice_worker/loader.py` — room/call -> published agent resolution
- `src/voice_worker/agent_payload.py` — dataclasses + system prompt builder
- `src/voice_worker/tools.py` — built-in and custom HTTP function tools
- `src/voice_worker/config.py` — environment configuration

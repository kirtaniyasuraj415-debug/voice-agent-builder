# Voice Agent Builder

No-code voice agent builder: design AI phone agents from templates, give them
knowledge and tools, test them, publish, and answer real calls. Next.js web app
(`apps/web`) plus a realtime voice worker (`apps/voice-worker`) on LiveKit Agents
and NVIDIA NIM.

## Repo layout

- `apps/web` — Next.js 16 App Router web app (Firebase Auth + Firestore, LiveKit
  telephony, Twilio webhooks, publish/versioning API).
- `apps/voice-worker` — Python LiveKit Agents worker that answers calls for
  published agents.

## Quick start

```bash
npm install
cp apps/web/.env.example apps/web/.env.local   # fill real values
npm run dev                                     # http://localhost:3000
```

Voice worker:

```bash
cd apps/voice-worker
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
cp .env.example .env                            # fill real values
pytest                                          # 16 unit tests
voice-worker                                    # start worker
```

## Commands (repo root)

| Command        | Action                     |
| -------------- | -------------------------- |
| `npm run dev`  | Start the web app          |
| `npm run build`| Production build           |
| `npm run lint` | ESLint (apps/web)          |
| `npm run typecheck` | TypeScript no-emit check |
| `npm run start`| Serve production build     |

## Configuration

Every integration is optional and gated on its environment variables; unset
integrations report themselves as "unavailable" rather than failing at runtime.
See `apps/web/.env.example` and `apps/voice-worker/.env.example` for the full
list (Firebase, LiveKit, NVIDIA NIM, Twilio, OpenAI, Deepgram).

## How a call works

1. A caller dials a Twilio number; Twilio forwards to the web app's
   `/api/webhooks/telephony` endpoint (signature-verified).
2. The web app creates a LiveKit room named `call-{callId}`, stores a `calls`
   document in Firestore, and answers the call over SIP.
3. The voice worker sees the room, resolves `call-{callId}` -> the agent's
   **latest published version** (config, knowledge, tools) from Firestore, and
   starts a realtime session: NVIDIA NIM LLM, OpenAI/Deepgram STT/TTS, Silero VAD.
4. The agent holds the conversation; tool calls (lead capture, human transfer,
   custom HTTP tools) execute server-side. LiveKit webhooks (`/api/webhooks/livekit`)
   keep the call log in sync.

## Test call

From the builder's Publish tab: run a browser test call that joins the same room
as the (fake) caller, or wire a real phone number and dial it.

## License

Private / internal.

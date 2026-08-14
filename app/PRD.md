# Voice Agent Builder — Product Requirements Document

Status: MVP (Foundation) · Version: 0.1 · Updated: 2026-08-13

## 1. Product overview

A no-code SaaS where a small business owner or team can create a **voice agent**
that answers their phone line: pick a template, configure behavior and voice,
give it knowledge (company info, FAQs) and tools (lead capture, human transfer,
HTTP APIs), then **publish** — at which point real Twilio calls are answered by a
realtime voice agent built on LiveKit Agents and NVIDIA NIM.

### 1.1 Goals
- G1 Ship a usable, shippable MVP ("Foundation") end-to-end.
- G2 Monetize via per-org **minutes** billing in a later milestone.
- G3 Keep the loop tight: configure → test → publish → see call outcomes.

### 1.2 Non-goals (Foundation)
- No real NLP/NLG research; use hosted LLM (NVIDIA NIM / Llama) and hosted speech.
- No browser-based audio recording; telephony only.
- No self-hosted infra; Firestore + serverless + LiveKit Cloud.
- No voice cloning / finetuning of the TTS model yet.

## 2. Users & roles

- **Org owner** — creates the org, invites members, owns billing/phone number.
- **Org member** — builds/publishes agents, reads call logs.
- **Visitor (signed-out)** — sees landing page, sign up/login.
- Roles: `owner` and `member` (admin = owner for now). `requireAdmin`/`requireOrgMembership`
  guards exist in `apps/web/src/server/org.ts`.

## 3. Core workflows

### 3.1 Sign up / org
1. Visitor signs up with email/password (Firebase Auth, client-side actions in
   `src/lib/auth/actions.ts`).
2. Server verifies session, upserts a `users` doc, creates a default org
   (`api/organizations`, owner membership + audit log).
3. Active org is persisted client-side (`localStorage`, `org-context.tsx`) and
   drives all API calls.

### 3.2 Create an agent
1. Dashboard → "New agent" → pick a template (6 templates in `lib/templates.ts`).
2. Builder has four steps:
   - **Configure**: name, purpose, business info, language, personality, greeting,
     instructions, model, fallback behavior, human-transfer rules, timezone, max
     call duration, voice (provider/name/speed).
   - **Knowledge**: add text/URL/FAQ sources (PDF is accepted but marked
     `processing` until ingestion exists). Only `ready` sources ship to the worker.
   - **Tools**: built-ins (lead capture, human transfer, appointment, calendar,
     CRM, SMS, email) and custom HTTP tools (endpoint/method/headers/timeout/auth).
   - **Publish**: pre-flight validation, integration status, live test call, and
     **Publish** which snapshots config/knowledge/tools into an
     `agent_versions/{id}` document and sets `agents/{id}.publishedVersionId`.

### 3.3 Call lifecycle
1. Twilio → webhook `api/webhooks/telephony` (HMAC-SHA1 signature verified,
   idempotency via `webhook_events`).
2. App creates `calls/{id}` + LiveKit room `call-{id}`, answers over SIP.
3. Worker `apps/voice-worker`: resolves published agent, builds realtime session
   (NIM LLM, OpenAI/Deepgram STT/TTS, Silero VAD, tools).
4. LiveKit webhooks (`api/webhooks/livekit`, v1 signature + idempotency) update
   call state/outcome/duration; call log surfaces on Dashboard and Calls page.

## 4. Architecture

```
Browser (Next.js App Router)
  └── /api/* Route Handlers (server) ── Firebase Auth Admin + Firestore (admin)
        ├── /webhooks/telephony ── Twilio (inbound call)
        └── /webhooks/livekit ── LiveKit Cloud (call events)
LiveKit Cloud ── room call-{callId} ── apps/voice-worker (Python, LiveKit Agents)
        ├── NVIDIA NIM (llm.LLM subclass via SSE chat completions)
        ├── OpenAI / Deepgram STT/TTS, Silero VAD
        └── Firestore via REST client (service-account JWT → OAuth2 token)
```

- State: Firestore collections `users`, `organizations`, `memberships`,
  `agents`, `agent_versions`, `knowledge`, `agent_tools`, `phone_numbers`,
  `calls`, `webhook_events`, `audit_log`.
- Shared domain model: `apps/web/src/lib/types/index.ts`.
- Isomorphic publish validator: `apps/web/src/lib/publish.ts` (kept free of
  firebase-admin so the client can run the same checks).

## 5. Feature scope matrix

| Area          | In Foundation                                  | Deferred                |
| ------------- | ---------------------------------------------- | ----------------------- |
| Auth          | email/password, reset, org switch, members     | SSO, RBAC beyond owner/member |
| Agents        | templates, configure, knowledge, tools, publish, versioning | voice cloning, multi-language STT tuning |
| Calls         | webhooks, worker runtime, call log, test call  | live transcription UI, call recordings playback |
| Telephony     | Twilio, SIP via LiveKit                        | number porting, IVR menus, queues |
| Billing       | —                                              | minutes-based billing   |
| Analytics     | basic call outcome/duration                     | dashboards, exports     |

## 6. Security & data

- Server-side authorization on every API route (`requireOrgMembership`), session
  cookie managed in `proxy.ts` + `api/auth/session`.
- Webhook signature verification (Twilio HMAC-SHA1; LiveKit v1 `Webhook-Id`/
  `Webhook-Timestamp`/`Webhook-Signature`) + idempotent event processing.
- `FIREBASE_PRIVATE_KEY` used server-side only, never exposed to the client.
- Custom HTTP tools run server-side; secrets live in env config, not in docs.
- API responses use a strict envelope (`{ ok, data | error, requestId }`).

## 7. Integration config (env-driven, §32)

Every integration is optional and reports `MISSING_CONFIGURATION` (HTTP 503) or an
"unavailable" UI state when its env vars are absent. No credentials are invented
or stubbed to look real. List: Firebase (client+admin), LiveKit, NVIDIA NIM,
Twilio, OpenAI, Deepgram, ElevenLabs (optional). See `apps/web/.env.example` and
`apps/voice-worker/.env.example`.

## 8. Milestones

- **M0 Foundation** (current): everything in §3–§6 above.
- **M1** Minutes billing, per-org phone numbers, call recording, live transcription.
- **M2** Knowledge ingestion (PDF/chunking/RAG), analytics dashboard, deeper RBAC.

## 9. Test & quality

- Worker: `pytest` (16 unit tests) in `apps/voice-worker`; pure functions are
  separated (`nim_protocol.py`, `firestore.py` decode, `loader.py`) to test
  without network or SDKs.
- Web: `npm run typecheck`, `npm run lint`, `npm run build` must stay green.
- Every unconfigured integration path must produce an explicit "unavailable"
  state rather than a silent failure.

## 10. Appendix: rules that govern implementation

- §32 Do not invent real credentials/keys; unconfigured paths fail loudly.
- §44 Inspect before changing existing code.
- §47 Fix root causes of build failures with minimal diffs.
- §53 Confirm before destructive actions.

import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Integration, IntegrationState } from "@/lib/types";

const integrationDefinitions: Omit<Integration, "state">[] = [
  {
    key: "nvidia",
    name: "NVIDIA NIM",
    description:
      "Primary LLM provider for agent conversations. Key is stored server-side only.",
    envKeys: ["NVIDIA_NIM_API_KEY", "NVIDIA_NIM_BASE_URL"],
    maskedValues: {},
  },
  {
    key: "livekit",
    name: "LiveKit",
    description:
      "Realtime voice infrastructure: audio, STT/TTS, turn detection and the agent runtime.",
    envKeys: ["LIVEKIT_URL", "LIVEKIT_API_KEY", "LIVEKIT_API_SECRET"],
    maskedValues: {},
  },
  {
    key: "telephony",
    name: "Telephony",
    description:
      "Inbound and outbound phone numbers via a SIP/Twilio-compatible provider.",
    envKeys: ["TELEPHONY_PROVIDER", "TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN"],
    maskedValues: {},
  },
  {
    key: "openai",
    name: "OpenAI",
    description:
      "Optional STT/TTS provider for LiveKit voice pipelines.",
    envKeys: ["OPENAI_API_KEY"],
    maskedValues: {},
  },
  {
    key: "elevenlabs",
    name: "ElevenLabs",
    description:
      "Optional premium voices for the voice agent.",
    envKeys: ["ELEVENLABS_API_KEY"],
    maskedValues: {},
  },
];

function mask(value: string | undefined): string | undefined {
  if (!value) {
    return undefined;
  }
  if (value.length <= 8) {
    return "••••••••";
  }
  return `••••••••${value.slice(-4)}`;
}

function resolveState(key: string): IntegrationState {
  const def = integrationDefinitions.find((d) => d.key === key)!;
  const present = def.envKeys.filter((envKey) => Boolean(process.env[envKey]));
  if (present.length === 0) {
    return "missing";
  }
  if (present.length < def.envKeys.length) {
    return "error";
  }
  return "configured";
}

export async function GET(request: NextRequest) {
  try {
    const orgId = request.nextUrl.searchParams.get("orgId");
    if (!orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId query parameter is required.");
    }
    await requireOrgMembership(orgId);

    const integrations: Integration[] = integrationDefinitions.map((def) => {
      const state = resolveState(def.key);
      const masked: Record<string, string> = {};
      for (const envKey of def.envKeys) {
        const value = process.env[envKey];
        const maskedValue = mask(value);
        if (maskedValue) {
          masked[envKey] = maskedValue;
        }
      }
      return {
        ...def,
        state,
        maskedValues: masked,
        configuredAt: state === "configured" ? Date.now() : null,
      };
    });

    return jsonOk({ integrations });
  } catch (error) {
    return jsonError(error);
  }
}

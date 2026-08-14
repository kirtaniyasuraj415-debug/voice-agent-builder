import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Agent } from "@/lib/types";
import { validateAgentForPublish } from "@/lib/publish";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = (await request.json()) as { orgId: string };
    if (!body.orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId is required.");
    }
    const ctx = await requireOrgMembership(body.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const doc = await db.collection("agents").doc(id).get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const agent = doc.data() as Agent;
    if (agent.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    const issues = validateAgentForPublish(agent.config);
    if (issues.length > 0) {
      return jsonOk({ ok: false, issues });
    }

    const telephony = process.env.TELEPHONY_PROVIDER;
    const livekitConfigured =
      Boolean(process.env.LIVEKIT_URL) &&
      Boolean(process.env.LIVEKIT_API_KEY) &&
      Boolean(process.env.LIVEKIT_API_SECRET);

    if (!livekitConfigured) {
      throw new AppError(
        "MISSING_CONFIGURATION",
        "LiveKit is not configured. Add LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET before testing calls."
      );
    }
    if (!telephony) {
      throw new AppError(
        "MISSING_CONFIGURATION",
        "No telephony provider is configured. Set TELEPHONY_PROVIDER before testing calls."
      );
    }

    const now = Date.now();
    const callRef = db.collection("calls").doc();
    await callRef.set({
      id: callRef.id,
      orgId: ctx.org.id,
      agentId: id,
      phoneNumberId: null,
      direction: "inbound",
      status: "in_progress",
      outcome: "unknown",
      callerNumber: "test",
      calleeNumber: null,
      startedAt: now,
      endedAt: null,
      durationSec: null,
      transcriptPath: null,
      recordingUrl: null,
      transferTarget: null,
      toolActivity: [],
      webhookEventId: null,
      isTest: true,
      provider: "test",
      providerSid: null,
      roomName: `call-${callRef.id}`,
    });

    return jsonOk({ ok: true, testCallId: callRef.id, roomName: `call-${callRef.id}` });
  } catch (error) {
    return jsonError(error);
  }
}

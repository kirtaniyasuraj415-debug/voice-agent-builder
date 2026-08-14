import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Call, CallOutcome, CallStatus } from "@/lib/types";

function verifyLiveKitSignature(request: NextRequest, body: string): boolean {
  const webhookId = request.headers.get("webhook-id");
  const timestamp = request.headers.get("webhook-timestamp");
  const signature = request.headers.get("webhook-signature");
  const secret = process.env.LIVEKIT_WEBHOOK_SECRET ?? process.env.LIVEKIT_API_SECRET;
  if (!webhookId || !timestamp || !signature || !secret) {
    return false;
  }
  const hmac = createHmac("sha256", secret);
  hmac.update(`${webhookId}.${timestamp}.${body}`);
  const digest = hmac.digest("base64");
  // LiveKit sends "v1=<base64>[,v1=<base64>...]"
  const received = signature
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part.startsWith("v1="))
    .map((part) => part.slice(3));
  return received.some((sig) => {
    const a = Buffer.from(digest);
    const b = Buffer.from(sig);
    return a.length === b.length && timingSafeEqual(a, b);
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    if (!verifyLiveKitSignature(request, body)) {
      throw new AppError("UNAUTHORIZED", "Invalid webhook signature.");
    }

    let payload: {
      event?: string;
      room?: { name?: string; sid?: string };
      participant?: { identity?: string };
      participantInfo?: { identity?: string };
    };
    try {
      payload = JSON.parse(body);
    } catch {
      throw new AppError("VALIDATION_ERROR", "Invalid webhook payload.");
    }

    const eventId = `${payload.event ?? "unknown"}:${payload.room?.sid ?? ""}`;
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const processedRef = db.collection("webhook_events").doc(eventId);
    const processed = await processedRef.get();
    if (processed.exists) {
      return NextResponse.json({ data: { ok: true, deduplicated: true } });
    }
    await processedRef.set({ at: Date.now(), provider: "livekit" });

    const roomName = payload.room?.name ?? "";
    const participantIdentity = payload.participant?.identity ?? payload.participantInfo?.identity;

    const callSid = roomName.startsWith("call-") ? roomName.slice("call-".length) : roomName;

    const callRef = db.collection("calls").doc(callSid);
    const now = Date.now();

    if (payload.event === "participant_joined" && participantIdentity) {
      const doc = await callRef.get();
      if (doc.exists) {
        const current = doc.data() as Call;
        const updates: Partial<Call> = {
          metadata: {
            ...(current.metadata ?? {}),
            roomName,
            livekitParticipant: participantIdentity,
          },
          status: "in_progress",
        };
        if (!current.startedAt) {
          updates.startedAt = now;
        }
        await callRef.update(updates);
      }
    }

    if (payload.event === "room_finished") {
      const doc = await callRef.get();
      if (doc.exists) {
        const current = doc.data() as Call;
        const updates: Partial<Call> = {
          status: "completed",
          outcome: current.outcome === "unknown" ? "unknown" : current.outcome,
          endedAt: now,
        };
        if (current.startedAt) {
          updates.durationSec = Math.max(1, Math.round((now - current.startedAt) / 1000));
        }
        await callRef.update(updates);
      }
    }

    return NextResponse.json({ data: { ok: true } });
  } catch (error) {
    return jsonError(error);
  }
}

export type { CallStatus, CallOutcome };

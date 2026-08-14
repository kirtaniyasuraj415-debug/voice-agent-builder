import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Call, CallDirection, CallOutcome, CallStatus } from "@/lib/types";

const PROVIDER = process.env.TELEPHONY_PROVIDER ?? "twilio";

function verifyTwilioSignature(request: NextRequest, body: string): boolean {
  const signature = request.headers.get("x-twilio-signature");
  const url = request.headers.get("x-forwarded-proto") === "https"
    ? `https://${request.headers.get("host")}${request.nextUrl.pathname}`
    : `${request.nextUrl.origin}${request.nextUrl.pathname}`;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  if (!authToken) {
    return false;
  }
  // Twilio signs POST bodies with HMAC-SHA1 over "<url><urlencoded-body>".
  const signatureBase = `${url}${body}`;
  const expected = createHmac("sha1", authToken)
    .update(signatureBase, "utf8")
    .digest("base64");
  return timingSafeEqual(Buffer.from(expected), Buffer.from(signature ?? ""));
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();

    if (PROVIDER === "twilio") {
      if (!verifyTwilioSignature(request, body)) {
        throw new AppError("UNAUTHORIZED", "Invalid webhook signature.");
      }
    }

    let payload: Record<string, string>;
    try {
      payload = Object.fromEntries(new URLSearchParams(body));
    } catch {
      throw new AppError("VALIDATION_ERROR", "Invalid webhook payload.");
    }

    const eventId =
      payload.EventType && payload.AccountSid
        ? `${payload.EventType}:${payload.CallSid ?? ""}:${payload.Timestamp ?? ""}`
        : payload.CallSid ?? null;

    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    if (eventId) {
      const processedRef = db.collection("webhook_events").doc(eventId);
      const processed = await processedRef.get();
      if (processed.exists) {
        return NextResponse.json({ data: { ok: true, deduplicated: true } });
      }
      await processedRef.set({ at: Date.now(), provider: PROVIDER });
    }

    const callSid = payload.CallSid;
    if (!callSid) {
      return NextResponse.json({ data: { ok: true } });
    }

    const callStatus = payload.CallStatus ?? "";
    const callRef = db.collection("calls").doc(callSid);
    const existing = await callRef.get();

    const now = Date.now();
    const base = {
      provider: "twilio",
      providerSid: callSid,
      webhookEventId: eventId,
    } as const;

    if (existing.exists) {
      const current = existing.data() as Call;
      const updates: Partial<Call> = { ...base };
      if (callStatus === "in-progress" && !current.startedAt) {
        updates.startedAt = now;
      }
      if (["completed", "failed", "no-answer", "busy", "canceled"].includes(callStatus)) {
        updates.status = mapStatus(callStatus);
        updates.outcome = mapOutcome(callStatus);
        updates.endedAt = now;
        updates.durationSec = current.startedAt
          ? Math.max(1, Math.round((now - current.startedAt) / 1000))
          : null;
      }
      await callRef.update(updates);
      return NextResponse.json({ data: { ok: true } });
    }

    const direction: CallDirection = payload.Direction === "outbound-api" ? "outbound" : "inbound";
    const callData: Call = {
      id: callSid,
      orgId: "",
      agentId: null,
      phoneNumberId: null,
      direction,
      status: mapStatus(callStatus),
      outcome: mapOutcome(callStatus),
      callerNumber: payload.From ?? null,
      calleeNumber: payload.To ?? null,
      startedAt: callStatus === "ringing" ? now : now,
      endedAt: null,
      durationSec: null,
      transcriptPath: null,
      recordingUrl: null,
      transferTarget: null,
      toolActivity: [],
      webhookEventId: eventId,
      isTest: false,
      provider: "twilio",
      providerSid: callSid,
      metadata: payload,
    };
    await callRef.set(callData);

    return NextResponse.json({ data: { ok: true } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

function mapStatus(status: string): CallStatus {
  switch (status) {
    case "in-progress":
      return "in_progress";
    case "completed":
      return "completed";
    case "no-answer":
      return "no_answer";
    case "busy":
    case "failed":
    case "canceled":
      return "failed";
    default:
      return "ringing";
  }
}

function mapOutcome(status: string): CallOutcome {
  switch (status) {
    case "completed":
      return "unknown";
    case "no-answer":
      return "no_answer";
    case "failed":
    case "busy":
    case "canceled":
      return "failed";
    default:
      return "unknown";
  }
}

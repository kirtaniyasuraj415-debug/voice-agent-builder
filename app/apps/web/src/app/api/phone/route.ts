import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { createPhoneNumberSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";
import type { PhoneNumber } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const orgId = request.nextUrl.searchParams.get("orgId");
    if (!orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId query parameter is required.");
    }
    const ctx = await requireOrgMembership(orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const snapshot = await db
      .collection("phone_numbers")
      .where("orgId", "==", ctx.org.id)
      .limit(100)
      .get();

    const numbers: PhoneNumber[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<PhoneNumber, "id">),
    }));
    return jsonOk({ numbers });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson<{
      orgId: string;
      number: string;
      friendlyName?: string;
      provider: "twilio" | "sip";
    }>(request);
    const parsed = createPhoneNumberSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid phone number."
      );
    }
    const ctx = await requireOrgMembership(parsed.data.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const now = Date.now();
    const ref = db.collection("phone_numbers").doc();
    const data: Omit<PhoneNumber, "id"> = {
      orgId: ctx.org.id,
      number: parsed.data.number,
      friendlyName: parsed.data.friendlyName,
      status: "not_connected",
      provider: parsed.data.provider,
      providerSid: null,
      agentId: null,
      verifiedAt: null,
      errorMessage: null,
      createdAt: now,
      updatedAt: now,
    };
    await ref.set(data);

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "phone.created",
      actorId: ctx.session.uid,
      targetId: ref.id,
      targetType: "phone_number",
      details: { number: parsed.data.number },
      createdAt: now,
    });

    return jsonOk({ number: { id: ref.id, ...data } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

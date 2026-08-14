import { NextRequest } from "next/server";
import { requireServerSession } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { orgNameSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";

export async function POST(request: NextRequest) {
  try {
    const session = await requireServerSession();
    const body = await readJson<{ name?: string }>(request);
    const parsed = orgNameSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid organization name."
      );
    }

    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const now = Date.now();
    const orgRef = db.collection("organizations").doc();
    await db.runTransaction(async (tx) => {
      tx.set(orgRef, {
        name: parsed.data.name,
        createdAt: now,
        createdBy: session.uid,
        settings: {},
      });
      tx.set(db.collection("members").doc(`${orgRef.id}_${session.uid}`), {
        orgId: orgRef.id,
        userId: session.uid,
        role: "owner",
        createdAt: now,
      });
    });

    await db.collection("audit_logs").add({
      orgId: orgRef.id,
      action: "org.created",
      actorId: session.uid,
      targetId: orgRef.id,
      targetType: "organization",
      createdAt: now,
    });

    return jsonOk({ orgId: orgRef.id }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

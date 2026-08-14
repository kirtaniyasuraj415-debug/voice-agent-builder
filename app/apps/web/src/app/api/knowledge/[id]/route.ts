import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import type { KnowledgeSource } from "@/lib/types";

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const orgId = request.nextUrl.searchParams.get("orgId");
    if (!orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId query parameter is required.");
    }
    const ctx = await requireOrgMembership(orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const ref = db.collection("knowledge").doc(id);
    const doc = await ref.get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Knowledge source not found.");
    }
    const source = doc.data() as KnowledgeSource;
    if (source.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Knowledge source not found.");
    }

    await ref.delete();
    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "knowledge.deleted",
      actorId: ctx.session.uid,
      targetId: id,
      targetType: "knowledge",
      createdAt: Date.now(),
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

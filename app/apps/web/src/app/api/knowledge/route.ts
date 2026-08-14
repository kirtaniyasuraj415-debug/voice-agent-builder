import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { createKnowledgeSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";
import type { KnowledgeSource } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const orgId = request.nextUrl.searchParams.get("orgId");
    const agentId = request.nextUrl.searchParams.get("agentId");
    if (!orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId query parameter is required.");
    }
    const ctx = await requireOrgMembership(orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    let query: FirebaseFirestore.Query = db
      .collection("knowledge")
      .where("orgId", "==", ctx.org.id);
    if (agentId) {
      query = query.where("agentId", "==", agentId);
    }
    const snapshot = await query.limit(200).get();

    const sources: KnowledgeSource[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<KnowledgeSource, "id">),
    }));
    return jsonOk({ sources });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson<{
      orgId: string;
      agentId?: string;
      title: string;
      type: "pdf" | "text" | "url" | "faq";
      text?: string;
      url?: string;
    }>(request);

    const parsed = createKnowledgeSchema.safeParse({
      orgId: body.orgId,
      agentId: body.agentId,
      title: body.title,
      type: body.type,
      text: body.text,
      url: body.url,
    });
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid knowledge source."
      );
    }
    const ctx = await requireOrgMembership(parsed.data.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    if (parsed.data.agentId) {
      const agentDoc = await db.collection("agents").doc(parsed.data.agentId).get();
      if (!agentDoc.exists || agentDoc.data()!.orgId !== ctx.org.id) {
        throw new AppError("NOT_FOUND", "Agent not found.");
      }
    }

    const now = Date.now();
    const ref = db.collection("knowledge").doc();

    // Inline content (text, faq, url) is stored directly and is immediately
    // ready. PDFs require processing before they can be used, so they stay in
    // "processing" and are never shown as ready prematurely.
    const isPdf = parsed.data.type === "pdf";
    const data: Omit<KnowledgeSource, "id"> = {
      orgId: ctx.org.id,
      agentId: parsed.data.agentId ?? null,
      type: parsed.data.type,
      title: parsed.data.title,
      status: isPdf ? "processing" : "ready",
      filePath: null,
      fileSizeBytes: null,
      url: parsed.data.url ?? null,
      text: parsed.data.text ?? null,
      errorMessage: null,
      errorCode: null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.session.uid,
    };
    await ref.set(data);

    return jsonOk({ source: { id: ref.id, ...data } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

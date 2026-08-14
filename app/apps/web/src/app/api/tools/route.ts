import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { saveToolsSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";
import type { Agent, ToolConfig } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const agentId = request.nextUrl.searchParams.get("agentId");
    const orgId = request.nextUrl.searchParams.get("orgId");
    if (!agentId || !orgId) {
      throw new AppError(
        "VALIDATION_ERROR",
        "agentId and orgId query parameters are required."
      );
    }
    const ctx = await requireOrgMembership(orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const doc = await db.collection("agents").doc(agentId).get();
    if (!doc.exists || doc.data()!.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    const snapshot = await db
      .collection("agent_tools")
      .where("agentId", "==", agentId)
      .limit(50)
      .get();
    const tools: ToolConfig[] = snapshot.docs.map((toolDoc) => ({
      id: toolDoc.id,
      ...(toolDoc.data() as Omit<ToolConfig, "id">),
    }));
    return jsonOk({ tools });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await readJson<{
      orgId: string;
      agentId: string;
      tools: ToolConfig[];
    }>(request);
    const parsed = saveToolsSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid tools configuration."
      );
    }
    const ctx = await requireOrgMembership(parsed.data.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const agentRef = db.collection("agents").doc(parsed.data.agentId);
    const agentDoc = await agentRef.get();
    if (!agentDoc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const agent = agentDoc.data() as Agent;
    if (agent.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    const now = Date.now();
    await db.runTransaction(async (tx) => {
      const existing = await db
        .collection("agent_tools")
        .where("agentId", "==", parsed.data.agentId)
        .limit(100)
        .get();
      for (const doc of existing.docs) {
        tx.delete(doc.ref);
      }
      for (const tool of parsed.data.tools) {
        const ref = db.collection("agent_tools").doc(tool.id);
        tx.set(ref, {
          agentId: parsed.data.agentId,
          orgId: ctx.org.id,
          type: tool.type,
          name: tool.name,
          enabled: tool.enabled,
          endpoint: tool.endpoint ?? null,
          method: tool.method ?? null,
          headers: tool.headers ?? null,
          timeoutMs: tool.timeoutMs ?? null,
          auth: tool.auth ?? null,
          description: tool.description ?? "",
          updatedAt: now,
        });
      }
      tx.update(agentRef, { updatedAt: now });
    });

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "agent.tools_updated",
      actorId: ctx.session.uid,
      targetId: parsed.data.agentId,
      targetType: "agent",
      createdAt: now,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { updateAgentSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";
import type { Agent, AgentConfig, AgentVersion } from "@/lib/types";

export async function GET(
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

    const doc = await db.collection("agents").doc(id).get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const agent = doc.data() as Agent;
    if (agent.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    return jsonOk({ agent: { ...agent, id: doc.id } });
  } catch (error) {
    return jsonError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await readJson<{ orgId: string; config: AgentConfig }>(request);
    const parsed = updateAgentSchema.safeParse(body);
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid agent configuration."
      );
    }
    const ctx = await requireOrgMembership(body.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const docRef = db.collection("agents").doc(id);
    const doc = await docRef.get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const existing = doc.data() as Agent;
    if (existing.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    const now = Date.now();
    await docRef.update({
      config: parsed.data.config,
      updatedAt: now,
    });

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "agent.updated",
      actorId: ctx.session.uid,
      targetId: id,
      targetType: "agent",
      createdAt: now,
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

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

    const docRef = db.collection("agents").doc(id);
    const doc = await docRef.get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const existing = doc.data() as Agent;
    if (existing.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    await db.runTransaction(async (tx) => {
      tx.delete(docRef);
      const versions = await db
        .collection("agent_versions")
        .where("agentId", "==", id)
        .limit(200)
        .get();
      for (const v of versions.docs) {
        tx.delete(v.ref);
      }
    });

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "agent.deleted",
      actorId: ctx.session.uid,
      targetId: id,
      targetType: "agent",
      createdAt: Date.now(),
    });

    return jsonOk({ ok: true });
  } catch (error) {
    return jsonError(error);
  }
}

export type { AgentVersion };

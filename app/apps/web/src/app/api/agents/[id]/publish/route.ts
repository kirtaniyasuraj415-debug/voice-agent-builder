import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import { validateAgentForPublish } from "@/lib/publish";
import type { Agent, AgentVersion } from "@/lib/types";

export type { PublishIssue } from "@/lib/types";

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

    const docRef = db.collection("agents").doc(id);
    const doc = await docRef.get();
    if (!doc.exists) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }
    const agent = doc.data() as Agent;
    if (agent.orgId !== ctx.org.id) {
      throw new AppError("NOT_FOUND", "Agent not found.");
    }

    const issues = validateAgentForPublish(agent.config);
    if (issues.length > 0) {
      return jsonOk({ published: false, issues }, { status: 200 });
    }

    const now = Date.now();
    const versionNumber = await db.runTransaction(async (tx) => {
      const versionsSnapshot = await db
        .collection("agent_versions")
        .where("agentId", "==", id)
        .get();
      const nextVersion = versionsSnapshot.size + 1;
      const versionData: Omit<AgentVersion, "id"> = {
        agentId: id,
        orgId: ctx.org.id,
        version: nextVersion,
        config: agent.config,
        isPublished: true,
        publishedAt: now,
        createdBy: ctx.session.uid,
        createdAt: now,
      };
      const versionRef = db.collection("agent_versions").doc();
      tx.set(versionRef, versionData);
      tx.update(docRef, {
        status: "published",
        publishedVersionId: versionRef.id,
        lastPublishedAt: now,
        updatedAt: now,
      });
      return nextVersion;
    });

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "agent.published",
      actorId: ctx.session.uid,
      targetId: id,
      targetType: "agent",
      details: { version: versionNumber },
      createdAt: now,
    });

    return jsonOk({ published: true, version: versionNumber });
  } catch (error) {
    return jsonError(error);
  }
}

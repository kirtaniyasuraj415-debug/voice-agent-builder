import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk, readJson } from "@/server/api";
import { createAgentSchema } from "@/lib/validation";
import { AppError } from "@/lib/error";
import { templateConfig } from "@/lib/templates";
import type { Agent, AgentTemplateId } from "@/lib/types";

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
      .collection("agents")
      .where("orgId", "==", ctx.org.id)
      .orderBy("updatedAt", "desc")
      .limit(100)
      .get();

    const agents: Agent[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<Agent, "id">),
    }));
    return jsonOk({ agents });
  } catch (error) {
    return jsonError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await readJson<{
      orgId: string;
      template: AgentTemplateId;
      name?: string;
    }>(request);
    const parsed = createAgentSchema.safeParse({
      orgId: body.orgId,
      template: body.template,
      config: templateConfig(body.template, body.name ?? "New agent"),
    });
    if (!parsed.success) {
      throw new AppError(
        "VALIDATION_ERROR",
        parsed.error.issues[0]?.message ?? "Invalid agent configuration."
      );
    }
    const ctx = await requireOrgMembership(parsed.data.orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    const now = Date.now();
    const config = parsed.data.config;
    const agentRef = db.collection("agents").doc();
    const agentData: Omit<Agent, "id"> = {
      orgId: ctx.org.id,
      template: parsed.data.template,
      status: "draft",
      config,
      publishedVersionId: null,
      createdAt: now,
      updatedAt: now,
      createdBy: ctx.session.uid,
      lastPublishedAt: null,
      phoneNumberId: null,
    };
    await agentRef.set(agentData);

    await db.collection("audit_logs").add({
      orgId: ctx.org.id,
      action: "agent.created",
      actorId: ctx.session.uid,
      targetId: agentRef.id,
      targetType: "agent",
      createdAt: now,
    });

    return jsonOk({ agent: { id: agentRef.id, ...agentData } }, { status: 201 });
  } catch (error) {
    return jsonError(error);
  }
}

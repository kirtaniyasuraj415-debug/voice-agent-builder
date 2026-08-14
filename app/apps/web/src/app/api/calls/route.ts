import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Call } from "@/lib/types";

export async function GET(request: NextRequest) {
  try {
    const orgId = request.nextUrl.searchParams.get("orgId");
    const agentId = request.nextUrl.searchParams.get("agentId");
    const limit = Math.min(
      Number(request.nextUrl.searchParams.get("limit") ?? 50),
      200
    );
    if (!orgId) {
      throw new AppError("VALIDATION_ERROR", "orgId query parameter is required.");
    }
    const ctx = await requireOrgMembership(orgId);
    const db = getFirestoreAdmin();
    if (!db) {
      throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
    }

    let query: FirebaseFirestore.Query = db
      .collection("calls")
      .where("orgId", "==", ctx.org.id);
    if (agentId) {
      query = query.where("agentId", "==", agentId);
    }
    const snapshot = await query
      .orderBy("startedAt", "desc")
      .limit(limit)
      .get();

    const calls: Call[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Omit<Call, "id">),
    }));
    return jsonOk({ calls });
  } catch (error) {
    return jsonError(error);
  }
}

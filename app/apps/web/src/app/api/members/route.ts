import { NextRequest } from "next/server";
import { requireOrgMembership } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";
import { AppError } from "@/lib/error";
import type { Membership } from "@/lib/types";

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
      .collection("members")
      .where("orgId", "==", ctx.org.id)
      .limit(100)
      .get();

    const members = await Promise.all(
      snapshot.docs.map(async (doc) => {
        const membership = doc.data() as Membership;
        let user: { email: string | null; name: string | null } = {
          email: null,
          name: null,
        };
        const userDoc = await db.collection("users").doc(membership.userId).get();
        if (userDoc.exists) {
          const profile = userDoc.data() as { email?: string; name?: string };
          user = { email: profile.email ?? null, name: profile.name ?? null };
        }
        return { ...membership, user };
      })
    );

    return jsonOk({ members });
  } catch (error) {
    return jsonError(error);
  }
}

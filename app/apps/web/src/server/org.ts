import "server-only";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { AppError } from "@/lib/error";
import { getServerSession, type ServerSession } from "@/server/auth";
import type { Membership, Organization } from "@/lib/types";

export type OrgContext = {
  session: ServerSession;
  org: Organization;
  membership: Membership;
  isOwnerOrAdmin: boolean;
};

export async function requireServerSession(): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    throw new AppError("UNAUTHENTICATED", "You must be signed in to continue.");
  }
  return session;
}

export async function getMembershipsForUser(uid: string): Promise<
  { membership: Membership; org: Organization }[]
> {
  const db = getFirestoreAdmin();
  if (!db) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      "Firebase Admin is not configured. Add the server-side Firebase service account credentials."
    );
  }
  const snapshot = await db
    .collection("members")
    .where("userId", "==", uid)
    .limit(50)
    .get();

  const results: { membership: Membership; org: Organization }[] = [];
  for (const doc of snapshot.docs) {
    const membership = doc.data() as Membership;
    const orgDoc = await db.collection("organizations").doc(membership.orgId).get();
    if (orgDoc.exists) {
      results.push({
        membership: { ...membership, userId: uid },
        org: { id: orgDoc.id, ...(orgDoc.data() as Omit<Organization, "id">) },
      });
    }
  }
  return results;
}

export async function requireOrgMembership(orgId: string): Promise<OrgContext> {
  const session = await requireServerSession();
  const db = getFirestoreAdmin();
  if (!db) {
    throw new AppError("MISSING_CONFIGURATION", "Firebase Admin is not configured.");
  }

  const orgDoc = await db.collection("organizations").doc(orgId).get();
  if (!orgDoc.exists) {
    throw new AppError("NOT_FOUND", "Organization not found.");
  }
  const org = { id: orgDoc.id, ...(orgDoc.data() as Omit<Organization, "id">) };

  const memberSnapshot = await db
    .collection("members")
    .where("orgId", "==", orgId)
    .where("userId", "==", session.uid)
    .limit(1)
    .get();
  if (memberSnapshot.empty) {
    throw new AppError(
      "UNAUTHORIZED",
      "You do not have access to this organization."
    );
  }
  const membership = {
    orgId,
    userId: session.uid,
    ...(memberSnapshot.docs[0]!.data() as Omit<Membership, "orgId" | "userId">),
  };

  return {
    session,
    org,
    membership,
    isOwnerOrAdmin: membership.role === "owner" || membership.role === "admin",
  };
}

export function requireAdmin(ctx: OrgContext): void {
  if (!ctx.isOwnerOrAdmin) {
    throw new AppError(
      "UNAUTHORIZED",
      "Only organization owners and admins can perform this action."
    );
  }
}

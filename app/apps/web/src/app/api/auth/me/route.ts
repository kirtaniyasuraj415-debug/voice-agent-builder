import { requireServerSession, getMembershipsForUser } from "@/server/org";
import { getFirestoreAdmin } from "@/lib/firebase/admin";
import { jsonError, jsonOk } from "@/server/api";

export async function GET() {
  try {
    const session = await requireServerSession();
    const memberships = await getMembershipsForUser(session.uid);
    const db = getFirestoreAdmin();
    if (db) {
      const userDoc = await db.collection("users").doc(session.uid).get();
      if (!userDoc.exists) {
        await db.collection("users").doc(session.uid).set({
          uid: session.uid,
          email: session.email,
          name: session.name ?? session.email?.split("@")[0] ?? "User",
          createdAt: Date.now(),
          lastSeenAt: Date.now(),
        });
      }
    }
    return jsonOk({
      user: {
        uid: session.uid,
        email: session.email,
        name: session.name,
        picture: session.picture,
      },
      orgs: memberships.map(({ membership, org }) => ({
        org,
        role: membership.role,
      })),
    });
  } catch (error) {
    return jsonError(error);
  }
}

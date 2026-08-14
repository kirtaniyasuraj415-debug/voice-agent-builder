import "server-only";
import { cookies } from "next/headers";
import { getAuthAdmin, getFirestoreAdmin } from "@/lib/firebase/admin";

export const SESSION_COOKIE_NAME = "session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 days

export type ServerSession = {
  uid: string;
  email: string | null;
  name: string | null;
  picture: string | null;
};

export async function getServerSession(): Promise<ServerSession | null> {
  const auth = getAuthAdmin();
  if (!auth) {
    return null;
  }
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) {
    return null;
  }
  try {
    const decoded = await auth.verifySessionCookie(token, true);
    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      name: decoded.name ?? null,
      picture: decoded.picture ?? null,
    };
  } catch {
    return null;
  }
}

export async function createSessionCookie(idToken: string): Promise<string | null> {
  const auth = getAuthAdmin();
  if (!auth) {
    return null;
  }
  return auth.createSessionCookie(idToken, {
    expiresIn: SESSION_MAX_AGE_SECONDS * 1000,
  });
}

export async function getOrCreateUserProfile(uid: string, email: string | null, name: string | null) {
  const db = getFirestoreAdmin();
  if (!db) {
    return null;
  }
  const userRef = db.collection("users").doc(uid);
  const userDoc = await userRef.get();
  if (userDoc.exists) {
    return { exists: true, profile: userDoc.data() as never };
  }
  const profile = {
    uid,
    email,
    name: name ?? email?.split("@")[0] ?? "User",
    createdAt: Date.now(),
    lastSeenAt: Date.now(),
  };
  await userRef.set(profile);
  return { exists: false, profile };
}

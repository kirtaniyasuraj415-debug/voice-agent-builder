"use client";

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  type User,
} from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { AppError } from "@/lib/error";
import { apiErrorMessage } from "@/lib/api/client";

async function createSession(idToken: string): Promise<void> {
  const response = await fetch("/api/auth/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as
      | { error?: { message?: string; code?: string } }
      | null;
    throw new AppError(
      (body?.error?.code as AppError["code"]) ?? "SESSION_CREATION_FAILED",
      body?.error?.message ?? "Could not create your session. Please try again.",
      { status: response.status }
    );
  }
}

export async function signIn(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      "Firebase is not configured. Add your Firebase web config to continue."
    );
  }
  const credential = await signInWithEmailAndPassword(auth, email, password);
  const idToken = await credential.user.getIdToken();
  await createSession(idToken);
  return credential.user;
}

export async function signUp(email: string, password: string): Promise<User> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      "Firebase is not configured. Add your Firebase web config to continue."
    );
  }
  const credential = await createUserWithEmailAndPassword(auth, email, password);
  const idToken = await credential.user.getIdToken();
  await createSession(idToken);
  return credential.user;
}

export async function resetPassword(email: string): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      "Firebase is not configured. Add your Firebase web config to continue."
    );
  }
  await sendPasswordResetEmail(auth, email);
}

export async function signOut(): Promise<void> {
  const auth = getFirebaseAuth();
  if (!auth) {
    throw new AppError(
      "MISSING_CONFIGURATION",
      "Firebase is not configured. Add your Firebase web config to continue."
    );
  }
  await fetch("/api/auth/session", { method: "DELETE" });
  await firebaseSignOut(auth);
}

export function authErrorMessage(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  const message = apiErrorMessage(error);
  const map: Record<string, string> = {
    "auth/invalid-credential": "Incorrect email or password.",
    "auth/user-not-found": "No account found with this email.",
    "auth/wrong-password": "Incorrect password.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please try again later.",
    "auth/network-request-failed": "Network error. Check your connection and try again.",
  };
  if (error instanceof Error && "code" in error) {
    const code = (error as { code?: string }).code;
    if (code) return map[code] ?? message;
  }
  return message;
}

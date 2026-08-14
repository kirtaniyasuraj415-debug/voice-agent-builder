import "server-only";
import admin from "firebase-admin";

const requiredAdminEnvKeys = [
  "FIREBASE_PROJECT_ID",
  "FIREBASE_CLIENT_EMAIL",
  "FIREBASE_PRIVATE_KEY",
] as const;

export function isFirebaseAdminConfigured(): boolean {
  return requiredAdminEnvKeys.every((key) => Boolean(process.env[key]));
}

function getServiceAccount() {
  return {
    projectId: process.env.FIREBASE_PROJECT_ID,
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
  };
}

function getAdminApp(): admin.app.App {
  const apps = admin.apps;
  if (apps && apps.length > 0) {
    return apps[0]!;
  }
  if (!isFirebaseAdminConfigured()) {
    throw new AdminInitError("Firebase Admin configuration is missing");
  }
  return admin.initializeApp({
    credential: admin.credential.cert(getServiceAccount() as admin.ServiceAccount),
    databaseURL: undefined,
  });
}

export class AdminInitError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AdminInitError";
  }
}

export function getFirestoreAdmin(): admin.firestore.Firestore | null {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }
  return getAdminApp().firestore();
}

export function getAuthAdmin(): admin.auth.Auth | null {
  if (!isFirebaseAdminConfigured()) {
    return null;
  }
  return getAdminApp().auth();
}

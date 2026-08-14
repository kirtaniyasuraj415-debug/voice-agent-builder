import { initializeApp, getApps, type FirebaseApp } from "firebase/app";
import { getAuth, type Auth } from "firebase/auth";
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";
import { getStorage, type FirebaseStorage } from "firebase/storage";

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

const requiredKeys: (keyof FirebaseConfig)[] = [
  "apiKey",
  "authDomain",
  "projectId",
  "storageBucket",
  "messagingSenderId",
  "appId",
];

export function readFirebaseConfig(): FirebaseConfig | null {
  const cfg: Partial<FirebaseConfig> = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  };

  for (const key of requiredKeys) {
    if (!cfg[key]) {
      return null;
    }
  }
  return cfg as FirebaseConfig;
}

export function isFirebaseConfigured(): boolean {
  return readFirebaseConfig() !== null;
}

let firebaseApp: FirebaseApp | null = null;
let firebaseAuth: Auth | null = null;
let firebaseDb: Firestore | null = null;
let firebaseStorage: FirebaseStorage | null = null;

/**
 * Initializes Firebase client SDK lazily.
 * Returns null (never throws) when configuration is missing so the UI can
 * render a clear "configuration missing" state instead of crashing.
 */
export function initFirebase(): {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  storage: FirebaseStorage;
} | null {
  if (typeof window === "undefined") {
    return null;
  }
  if (!isFirebaseConfigured()) {
    return null;
  }

  const config = readFirebaseConfig()!;

  if (!firebaseApp) {
    firebaseApp = getApps().length ? getApps()[0]! : initializeApp(config);
  }
  if (!firebaseAuth) {
    firebaseAuth = getAuth(firebaseApp);
  }
  if (!firebaseDb) {
    firebaseDb = initializeFirestore(firebaseApp, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager(),
      }),
    });
  }
  if (!firebaseStorage) {
    firebaseStorage = getStorage(firebaseApp);
  }

  return { app: firebaseApp, auth: firebaseAuth, db: firebaseDb, storage: firebaseStorage };
}

export function getFirebaseAuth(): Auth | null {
  return initFirebase()?.auth ?? null;
}

export function getFirestore(): Firestore | null {
  return initFirebase()?.db ?? null;
}

export function getFirebaseStorage(): FirebaseStorage | null {
  return initFirebase()?.storage ?? null;
}

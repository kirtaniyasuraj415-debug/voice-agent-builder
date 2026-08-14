"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { authApi, type MeResult } from "@/lib/api/endpoints";
import { toast } from "sonner";

type AuthStatus = "loading" | "authenticated" | "unauthenticated" | "unavailable";

type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  me: MeResult | null;
  refresh: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [me, setMe] = useState<MeResult | null>(null);
  const [status, setStatus] = useState<AuthStatus>("loading");

  const refresh = useCallback(async () => {
    try {
      const result = await authApi.me();
      setMe(result);
      setStatus("authenticated");
    } catch (error) {
      if (error instanceof Error && "code" in error && (error as { code: string }).code === "UNAUTHENTICATED") {
        setMe(null);
        setStatus("unauthenticated");
      } else {
        setMe(null);
        setStatus("unauthenticated");
      }
    }
  }, []);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth) {
      setStatus("unavailable");
      return;
    }
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await refresh();
      } else {
        setMe(null);
        setStatus("unauthenticated");
      }
    });
    return unsubscribe;
  }, [refresh]);

  useEffect(() => {
    if (status === "unavailable") {
      toast.error("Firebase is not configured. Add your Firebase web config to sign in.");
    }
  }, [status]);

  const value = useMemo(
    () => ({ status, user: firebaseUser, me, refresh }),
    [status, firebaseUser, me, refresh]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}

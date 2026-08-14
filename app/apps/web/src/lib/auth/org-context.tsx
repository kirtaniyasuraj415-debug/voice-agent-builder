"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth/auth-context";
import type { MembershipRole, Organization } from "@/lib/types";

type OrgWithRole = { org: Organization; role: MembershipRole };

type OrgContextValue = {
  orgs: OrgWithRole[];
  activeOrgId: string | null;
  activeOrg: OrgWithRole | null;
  setActiveOrg: (orgId: string) => void;
  refreshOrgs: () => Promise<void>;
  loading: boolean;
};

const OrgContext = createContext<OrgContextValue | null>(null);
const STORAGE_KEY = "vab:active-org-id";

export function OrgProvider({ children }: { children: ReactNode }) {
  const { me, refresh } = useAuth();
  const router = useRouter();
  const [activeOrgId, setActiveOrgIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    setActiveOrgIdState(stored);
    setLoading(false);
  }, []);

  const orgs = useMemo(() => me?.orgs ?? [], [me]);

  const activeOrg =
    orgs.find(({ org }) => org.id === activeOrgId) ?? orgs[0] ?? null;

  useEffect(() => {
    if (activeOrg) {
      localStorage.setItem(STORAGE_KEY, activeOrg.org.id);
    }
  }, [activeOrg]);

  const setActiveOrg = useCallback((orgId: string) => {
    setActiveOrgIdState(orgId);
    router.refresh();
  }, [router]);

  const refreshOrgs = useCallback(async () => {
    await refresh();
  }, [refresh]);

  const value = useMemo(
    () => ({
      orgs,
      activeOrgId: activeOrg?.org.id ?? null,
      activeOrg,
      setActiveOrg,
      refreshOrgs,
      loading,
    }),
    [orgs, activeOrg, setActiveOrg, refreshOrgs, loading]
  );

  return <OrgContext.Provider value={value}>{children}</OrgContext.Provider>;
}

export function useOrg(): OrgContextValue {
  const context = useContext(OrgContext);
  if (!context) {
    throw new Error("useOrg must be used within an OrgProvider.");
  }
  return context;
}

"use client";

import type { ReactNode } from "react";
import { OrgProvider } from "@/lib/auth/org-context";
import { Sidebar } from "@/components/app/sidebar";
import { Topbar } from "@/components/app/topbar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <OrgProvider>
      <div className="flex min-h-full flex-1">
        <Sidebar />
        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main className="flex-1 overflow-y-auto px-4 py-6 md:px-6">{children}</main>
        </div>
      </div>
    </OrgProvider>
  );
}

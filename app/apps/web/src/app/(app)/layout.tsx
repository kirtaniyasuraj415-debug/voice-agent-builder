import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "@/server/auth";
import { AppShell } from "@/components/app/app-shell";

export default async function AppLayout({ children }: { children: ReactNode }) {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }
  return <AppShell>{children}</AppShell>;
}

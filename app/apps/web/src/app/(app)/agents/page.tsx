import type { Metadata } from "next";
import { AgentsPage } from "@/components/agents/agents-page";

export const metadata: Metadata = {
  title: "Agents",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const { new: newFlag } = await searchParams;
  return <AgentsPage openNewDialog={newFlag === "1"} />;
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, Headset, Phone, Plus, SquarePen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi, callsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { useAuth } from "@/lib/auth/auth-context";
import { toast } from "sonner";
import { authApi } from "@/lib/api/endpoints";
import type { Agent, Call } from "@/lib/types";
import { callStatusLabel, callOutcomeLabel } from "@/lib/format";

export default function DashboardPage() {
  const { activeOrg, loading: orgLoading } = useOrg();
  const { status } = useAuth();

  if (status === "unavailable") {
    return <UnavailableState />;
  }

  if (orgLoading) {
    return <DashboardSkeleton />;
  }

  if (!activeOrg) {
    return <NoOrganizationState />;
  }

  return <Dashboard activeOrgId={activeOrg.org.id} orgName={activeOrg.org.name} />;
}

function Dashboard({ activeOrgId, orgName }: { activeOrgId: string; orgName: string }) {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([agentsApi.list(activeOrgId), callsApi.list(activeOrgId, undefined)])
      .then(([{ agents }, { calls }]) => {
        if (cancelled) return;
        setAgents(agents);
        setCalls(calls);
      })
      .catch((error) => toast.error(apiErrorMessage(error)))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [activeOrgId]);

  const stats = useMemo(() => {
    const published = agents.filter((agent) => agent.status === "published").length;
    const inProgress = calls.filter((call) => call.status === "in_progress").length;
    const totalDuration = calls.reduce(
      (sum, call) => sum + (call.durationSec ?? 0),
      0
    );
    return { total: agents.length, published, inProgress, totalDuration };
  }, [agents, calls]);

  const recentCalls = calls.slice(0, 8);

  if (loading) {
    return <DashboardSkeleton />;
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Overview</h1>
          <p className="text-sm text-muted-foreground">{orgName}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" render={<Link href="/agents?new=1" />}>
            <SquarePen className="size-4" /> New agent
          </Button>
          <Button render={<Link href="/settings/phone" />}>
            <Phone className="size-4" /> Connect phone number
          </Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Bot} label="Agents" value={stats.total} />
        <StatCard icon={SquarePen} label="Published" value={stats.published} />
        <StatCard icon={Headset} label="Active calls" value={stats.inProgress} />
        <StatCard
          icon={Phone}
          label="Call time"
          value={formatDuration(stats.totalDuration)}
        />
      </div>

      {stats.total === 0 ? (
        <EmptyAgentsState />
      ) : (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Recent calls</CardTitle>
              <CardDescription>Latest activity across your agents</CardDescription>
            </div>
            <Button variant="ghost" size="sm" render={<Link href="/calls" />}>
              View all <ArrowUpRight className="size-4" />
            </Button>
          </CardHeader>
          <CardContent>
            {recentCalls.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No calls yet. Publish an agent and connect a phone number to get started.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="pb-2 pr-4 font-medium">From</th>
                      <th className="pb-2 pr-4 font-medium">Agent</th>
                      <th className="pb-2 pr-4 font-medium">Status</th>
                      <th className="pb-2 pr-4 font-medium">Duration</th>
                      <th className="pb-2 font-medium">Outcome</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentCalls.map((call) => (
                      <tr key={call.id} className="border-b border-border/60 last:border-0">
                        <td className="py-2.5 pr-4 font-medium">{call.callerNumber ?? "—"}</td>
                        <td className="py-2.5 pr-4 text-muted-foreground">
                          {agents.find((agent) => agent.id === call.agentId)?.config.name ??
                            "—"}
                        </td>
                        <td className="py-2.5 pr-4">
                          <Badge variant={call.status === "in_progress" ? "default" : "secondary"}>
                            {callStatusLabel(call.status)}
                          </Badge>
                        </td>
                        <td className="py-2.5 pr-4 text-muted-foreground">
                          {call.durationSec ? `${call.durationSec}s` : "—"}
                        </td>
                        <td className="py-2.5 text-muted-foreground">
                          {callOutcomeLabel(call.outcome)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Bot;
  label: string;
  value: string | number;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0">
          <p className="truncate text-xs text-muted-foreground">{label}</p>
          <p className="font-heading text-xl font-semibold">{value}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyAgentsState() {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
          <Bot className="size-6" />
        </span>
        <div className="space-y-1">
          <p className="font-medium">No agents yet</p>
          <p className="text-sm text-muted-foreground">
            Start with a template — a receptionist, sales or support agent is ready in minutes.
          </p>
        </div>
        <Button render={<Link href="/agents?new=1" />}>
          <Plus className="size-4" /> Create your first agent
        </Button>
      </CardContent>
    </Card>
  );
}

function NoOrganizationState() {
  const { refreshOrgs } = useOrg();
  const [creating, setCreating] = useState(false);

  const create = async () => {
    setCreating(true);
    try {
      const { orgId } = await authApi.createOrganization("My organization");
      await refreshOrgs();
      toast.success("Organization created.");
      void orgId;
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-20 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
        <Bot className="size-6" />
      </span>
      <div className="space-y-1">
        <h1 className="font-heading text-xl font-semibold">Welcome to Voice Agent Builder</h1>
        <p className="text-sm text-muted-foreground">
          Create an organization to start building and deploying voice agents.
        </p>
      </div>
      <Button onClick={create} disabled={creating}>
        Create organization
      </Button>
    </div>
  );
}

function UnavailableState() {
  return (
    <div className="mx-auto max-w-md py-20 text-center">
      <h1 className="font-heading text-xl font-semibold">Configuration required</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Set up Firebase (web + admin) and the deployment environment variables listed in
        <code className="mx-1 rounded bg-muted px-1.5 py-0.5 text-xs">.env.example</code>
        to use the dashboard.
      </p>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Skeleton className="h-8 w-40" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-64" />
    </div>
  );
}

function formatDuration(totalSeconds: number): string {
  if (totalSeconds === 0) return "0m";
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}

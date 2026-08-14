"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, MoreHorizontal, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NewAgentDialog } from "@/components/agents/new-agent-dialog";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { statusLabel, formatDate } from "@/lib/format";
import { agentTemplates } from "@/lib/templates";
import { toast } from "sonner";
import type { Agent } from "@/lib/types";

export function AgentsPage({ openNewDialog }: { openNewDialog: boolean }) {
  const router = useRouter();
  const { activeOrg, loading: orgLoading } = useOrg();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(openNewDialog);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async (orgId: string) => {
    setLoading(true);
    try {
      const { agents } = await agentsApi.list(orgId);
      setAgents(agents);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeOrg) {
      void load(activeOrg.org.id);
    } else {
      setLoading(false);
    }
  }, [activeOrg, load]);

  const handleDelete = async (agent: Agent) => {
    if (!activeOrg) return;
    setDeletingId(agent.id);
    try {
      await agentsApi.remove(agent.id, activeOrg.org.id);
      setAgents((current) => current.filter((item) => item.id !== agent.id));
      toast.success(`Deleted "${agent.config.name}".`);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  if (orgLoading || loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4">
        <Skeleton className="h-8 w-32" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-40" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-semibold">Agents</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage your voice agents.
          </p>
        </div>
        <Button onClick={() => setDialogOpen(true)}>
          <Plus className="size-4" /> New agent
        </Button>
      </div>

      {agents.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-4 py-16 text-center">
            <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
              <Bot className="size-6" />
            </span>
            <div className="space-y-1">
              <p className="font-medium">No agents yet</p>
              <p className="text-sm text-muted-foreground">
                Choose a template to get started. You can customize everything later.
              </p>
            </div>
            <Button onClick={() => setDialogOpen(true)}>
              <Plus className="size-4" /> Create agent
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {agents.map((agent) => {
            const template = agentTemplates.find((t) => t.id === agent.template);
            return (
              <Card key={agent.id} className="group relative">
                <CardHeader className="flex-row items-start justify-between space-y-0 pb-3">
                  <div className="flex items-center gap-3">
                    <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Bot className="size-5" />
                    </span>
                    <div>
                      <CardTitle className="text-sm">{agent.config.name}</CardTitle>
                      <p className="text-xs text-muted-foreground">
                        {template?.name ?? agent.template}
                      </p>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button variant="ghost" size="icon" className="size-8">
                          <MoreHorizontal className="size-4" />
                        </Button>
                      }
                    />
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        render={<a href={`/agents/${agent.id}`}>Open builder</a>}
                      />
                      <DropdownMenuItem disabled={deletingId === agent.id} onSelect={() => handleDelete(agent)}>
                        {deletingId === agent.id ? "Deleting…" : "Delete"}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </CardHeader>
                <CardContent className="space-y-3">
                  <p className="line-clamp-2 min-h-8 text-sm text-muted-foreground">
                    {agent.config.purpose || agent.config.instructions || template?.description}
                  </p>
                  <div className="flex items-center justify-between">
                    <Badge variant={agent.status === "published" ? "default" : "secondary"}>
                      {statusLabel(agent.status)}
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(agent.updatedAt)}
                    </span>
                  </div>
                </CardContent>
                <div className="pointer-events-none absolute inset-0 rounded-xl ring-1 ring-inset ring-transparent transition group-hover:ring-primary/30" />
              </Card>
            );
          })}
        </div>
      )}

      <NewAgentDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onCreated={(agent) => {
          setDialogOpen(false);
          void load(activeOrg!.org.id);
          router.push(`/agents/${agent.id}`);
        }}
      />
    </div>
  );
}

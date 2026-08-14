"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ArrowLeft, Bot } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { statusLabel } from "@/lib/format";
import { agentTemplates } from "@/lib/templates";
import { toast } from "sonner";
import type { Agent } from "@/lib/types";
import { BuilderConfigure } from "@/components/builder/builder-configure";
import { BuilderKnowledge } from "@/components/builder/builder-knowledge";
import { BuilderTools } from "@/components/builder/builder-tools";
import { BuilderPublish } from "@/components/builder/builder-publish";

export default function AgentBuilderPage() {
  const params = useParams<{ id: string }>();
  const { activeOrg } = useOrg();
  const [agent, setAgent] = useState<Agent | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!activeOrg) return;
    setLoading(true);
    try {
      const { agent } = await agentsApi.get(activeOrg.org.id, params.id);
      setAgent(agent);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeOrg, params.id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading || !agent) {
    return (
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-lg" />
          <div className="space-y-1">
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </div>
        </div>
        <Skeleton className="h-12" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  const template = agentTemplates.find((t) => t.id === agent.template);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            className="size-9"
            render={<Link href="/agents" />}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <span className="grid size-10 place-items-center rounded-lg bg-primary/10 text-primary">
            <Bot className="size-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-heading text-xl font-semibold">{agent.config.name}</h1>
              <Badge variant={agent.status === "published" ? "default" : "secondary"}>
                {statusLabel(agent.status)}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              {template?.name ?? agent.template} template
            </p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="configure">
        <TabsList>
          <TabsTrigger value="configure">Configure</TabsTrigger>
          <TabsTrigger value="knowledge">Knowledge</TabsTrigger>
          <TabsTrigger value="tools">Tools</TabsTrigger>
          <TabsTrigger value="publish">Test &amp; publish</TabsTrigger>
        </TabsList>
        <TabsContent value="configure">
          <BuilderConfigure
            agent={agent}
            onSaved={(updated) => setAgent(updated)}
          />
        </TabsContent>
        <TabsContent value="knowledge">
          <BuilderKnowledge agent={agent} />
        </TabsContent>
        <TabsContent value="tools">
          <BuilderTools agent={agent} />
        </TabsContent>
        <TabsContent value="publish">
          <BuilderPublish
            agent={agent}
            onPublished={() => void load()}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}

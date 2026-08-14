"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Circle, Loader2, PhoneCall, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi, integrationsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { integrationStateLabel } from "@/lib/format";
import { validateAgentForPublish } from "@/lib/publish";
import { toast } from "sonner";
import type { Agent, Integration, PublishIssue } from "@/lib/types";

export function BuilderPublish({
  agent,
  onPublished,
}: {
  agent: Agent;
  onPublished: () => void;
}) {
  const { activeOrg } = useOrg();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [integrationsLoading, setIntegrationsLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [testing, setTesting] = useState(false);
  const [issues, setIssues] = useState<PublishIssue[]>([]);

  useEffect(() => {
    if (!activeOrg) return;
    integrationsApi
      .list(activeOrg.org.id)
      .then(({ integrations }) => setIntegrations(integrations))
      .catch((error) => toast.error(apiErrorMessage(error)))
      .finally(() => setIntegrationsLoading(false));
  }, [activeOrg]);

  const runChecks = useCallback(() => {
    setIssues(validateAgentForPublish(agent.config));
  }, [agent.config]);

  useEffect(runChecks, [runChecks]);

  const publish = async () => {
    if (!activeOrg) return;
    setPublishing(true);
    try {
      const result = await agentsApi.publish(agent.id, activeOrg.org.id);
      if (result.published) {
        setIssues([]);
        toast.success(`Published as version ${result.version}.`);
        onPublished();
      } else {
        setIssues(result.issues ?? []);
        toast.error("A few things are missing before publishing.");
      }
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setPublishing(false);
    }
  };

  const test = async () => {
    if (!activeOrg) return;
    setTesting(true);
    try {
      const result = await agentsApi.test(agent.id, activeOrg.org.id);
      if (result.ok && result.testCallId) {
        toast.success("Test call dispatched. It will appear in the call log.");
      } else if (result.issues) {
        setIssues(result.issues);
        toast.error("Complete the missing fields before testing.");
      }
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setTesting(false);
    }
  };

  const requiredIntegrations = integrations.filter((integration) =>
    ["nvidia", "livekit", "telephony"].includes(integration.key)
  );
  const ready = integrations.every((integration) => integration.state === "configured");
  const configuredCount = integrations.filter((i) => i.state === "configured").length;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Pre-flight checks</CardTitle>
          <CardDescription>Everything needed before the agent can go live.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {issues.length === 0 ? (
            <p className="flex items-center gap-2 text-sm text-success">
              <CheckCircle2 className="size-4" /> Configuration is complete.
            </p>
          ) : (
            issues.map((issue) => (
              <p key={issue.field} className="flex items-start gap-2 text-sm">
                <Circle className="mt-0.5 size-4 shrink-0 text-warning" />
                <span>
                  <span className="font-medium">{issue.label}:</span> {issue.message}
                </span>
              </p>
            ))
          )}

          {integrationsLoading ? (
            <div className="space-y-2 py-2">
              <Skeleton className="h-8" />
              <Skeleton className="h-8" />
              <Skeleton className="h-8" />
            </div>
          ) : (
            <div className="space-y-2 pt-2">
              {requiredIntegrations.map((integration) => (
                <div
                  key={integration.key}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2.5"
                >
                  <div className="flex-1">
                    <p className="text-sm font-medium">{integration.name}</p>
                    <p className="text-xs text-muted-foreground">{integration.description}</p>
                  </div>
                  <Badge
                    variant={
                      integration.state === "configured"
                        ? "default"
                        : integration.state === "missing"
                          ? "secondary"
                          : "destructive"
                    }
                  >
                    {integrationStateLabel(integration.state)}
                  </Badge>
                </div>
              ))}
              <p className="pt-2 text-xs text-muted-foreground">
                {configuredCount} of {integrations.length} integrations configured.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Test call</CardTitle>
          <CardDescription>
            Dispatch a test call to exercise the agent without a phone number.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button onClick={test} disabled={testing || issues.length > 0 || !ready} variant="outline">
            {testing ? <Loader2 className="size-4 animate-spin" /> : <PhoneCall className="size-4" />}
            {testing ? "Dispatching…" : "Run test call"}
          </Button>
          {!ready && (
            <p className="mt-2 text-xs text-muted-foreground">
              Configure NVIDIA, LiveKit and telephony integrations to enable test calls.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Publish</CardTitle>
          <CardDescription>
            Publishing creates a new version and routes live calls to it. Edits after
            publishing stay as a draft until you publish again.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4">
          <div>
            <p className="text-sm">
              {agent.status === "published" ? (
                <>
                  Latest published: version{" "}
                  <span className="font-medium">{agent.publishedVersionId ? "v" : "—"}</span>
                </>
              ) : (
                "This agent has not been published yet."
              )}
            </p>
            <p className="text-xs text-muted-foreground">
              {agent.lastPublishedAt
                ? new Date(agent.lastPublishedAt).toLocaleString()
                : "Never published"}
            </p>
          </div>
          <Button onClick={publish} disabled={publishing || issues.length > 0}>
            {publishing ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Rocket className="size-4" />
            )}
            {publishing ? "Publishing…" : "Publish"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, PlugZap } from "lucide-react";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { integrationsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { integrationStateLabel } from "@/lib/format";
import { toast } from "sonner";
import type { Integration } from "@/lib/types";

export default function SettingsPage() {
  const { activeOrg } = useOrg();
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeOrg) return;
    integrationsApi
      .list(activeOrg.org.id)
      .then(({ integrations }) => setIntegrations(integrations))
      .catch((error) => toast.error(apiErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [activeOrg]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Integrations</h1>
        <p className="text-sm text-muted-foreground">
          Connect the services that power your voice agents. Values are stored as
          environment variables and never shown in full.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="space-y-3">
          {integrations.map((integration) => (
            <Card key={integration.key}>
              <CardContent className="flex items-start gap-4 p-4">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <PlugZap className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-medium">{integration.name}</p>
                    <Badge
                      variant={
                        integration.state === "configured"
                          ? "default"
                          : integration.state === "missing"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {integration.state === "configured" ? (
                        <CheckCircle2 className="mr-1 size-3" />
                      ) : (
                        <CircleAlert className="mr-1 size-3" />
                      )}
                      {integrationStateLabel(integration.state)}
                    </Badge>
                  </div>
                  <p className="text-sm text-muted-foreground">{integration.description}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {integration.envKeys.map((key) => (
                      <code
                        key={key}
                        className="rounded bg-muted px-1.5 py-0.5 text-[11px]"
                      >
                        {integration.maskedValues?.[key] ?? key}
                      </code>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

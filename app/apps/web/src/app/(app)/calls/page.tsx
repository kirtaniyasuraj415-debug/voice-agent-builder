"use client";

import { useEffect, useState } from "react";
import { Headset } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { callsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { callStatusLabel, callOutcomeLabel, formatDateTime } from "@/lib/format";
import { toast } from "sonner";
import type { Call } from "@/lib/types";

export default function CallsPage() {
  const { activeOrg } = useOrg();
  const [calls, setCalls] = useState<Call[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!activeOrg) return;
    callsApi
      .list(activeOrg.org.id)
      .then(({ calls }) => setCalls(calls))
      .catch((error) => toast.error(apiErrorMessage(error)))
      .finally(() => setLoading(false));
  }, [activeOrg]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-semibold">Call log</h1>
        <p className="text-sm text-muted-foreground">Every call handled by your agents.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent activity</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-2">
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
              <Skeleton className="h-10" />
            </div>
          ) : calls.length === 0 ? (
            <p className="flex flex-col items-center gap-3 py-12 text-center">
              <span className="grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary">
                <Headset className="size-6" />
              </span>
              <span className="text-sm text-muted-foreground">
                No calls yet. Publish an agent and connect a phone number to get started.
              </span>
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="pb-2 pr-4 font-medium">Time</th>
                    <th className="pb-2 pr-4 font-medium">From</th>
                    <th className="pb-2 pr-4 font-medium">To</th>
                    <th className="pb-2 pr-4 font-medium">Direction</th>
                    <th className="pb-2 pr-4 font-medium">Status</th>
                    <th className="pb-2 pr-4 font-medium">Duration</th>
                    <th className="pb-2 font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {calls.map((call) => (
                    <tr key={call.id} className="border-b border-border/60 last:border-0">
                      <td className="py-2.5 pr-4 whitespace-nowrap text-muted-foreground">
                        {formatDateTime(call.startedAt)}
                      </td>
                      <td className="py-2.5 pr-4 font-medium">{call.callerNumber ?? "—"}</td>
                      <td className="py-2.5 pr-4">{call.calleeNumber ?? "—"}</td>
                      <td className="py-2.5 pr-4 capitalize text-muted-foreground">
                        {call.direction}
                      </td>
                      <td className="py-2.5 pr-4">
                        <Badge
                          variant={call.status === "in_progress" ? "default" : "secondary"}
                        >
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
    </div>
  );
}

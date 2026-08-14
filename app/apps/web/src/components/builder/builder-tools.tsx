"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  Loader2,
  Mail,
  MessageSquare,
  PhoneCall,
  Plus,
  Save,
  Target,
  Trash2,
  Webhook,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { toolsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { toast } from "sonner";
import type { Agent, ToolConfig, ToolType } from "@/lib/types";

const builtInTools: {
  type: ToolType;
  name: string;
  description: string;
  icon: typeof Calendar;
}[] = [
  { type: "appointment", name: "Appointment booking", description: "Create and manage appointments.", icon: Calendar },
  { type: "calendar", name: "Calendar", description: "Check availability and schedule.", icon: Calendar },
  { type: "crm", name: "CRM", description: "Look up and update contact records.", icon: UserRound },
  { type: "lead", name: "Lead capture", description: "Save qualified leads from calls.", icon: Target },
  { type: "sms", name: "SMS", description: "Send text confirmations and follow-ups.", icon: MessageSquare },
  { type: "email", name: "Email", description: "Send email summaries and receipts.", icon: Mail },
  { type: "human-transfer", name: "Human transfer", description: "Warm-transfer callers to a human.", icon: PhoneCall },
];

function emptyHttpTool(): ToolConfig {
  return {
    id: `http-${crypto.randomUUID()}`,
    type: "http",
    name: "New HTTP tool",
    enabled: true,
    description: "",
    method: "GET",
    timeoutMs: 10000,
  };
}

export function BuilderTools({ agent }: { agent: Agent }) {
  const { activeOrg } = useOrg();
  const [tools, setTools] = useState<ToolConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!activeOrg) return;
    setLoading(true);
    try {
      const { tools } = await toolsApi.list(activeOrg.org.id, agent.id);
      setTools(tools);
      setDirty(false);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeOrg, agent.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const setTool = (id: string, patch: Partial<ToolConfig>) => {
    setTools((current) =>
      current.map((tool) => (tool.id === id ? { ...tool, ...patch } : tool))
    );
    setDirty(true);
  };

  const toggleBuiltIn = (type: ToolType, checked: boolean) => {
    setTools((current) => {
      if (checked) {
        const template = builtInTools.find((tool) => tool.type === type)!;
        return [
          ...current,
          {
            id: `builtin-${type}-${crypto.randomUUID()}`,
            type,
            name: template.name,
            description: template.description,
            enabled: true,
          },
        ];
      }
      return current.filter((tool) => tool.type !== type);
    });
    setDirty(true);
  };

  const addHttpTool = () => {
    setTools((current) => [...current, emptyHttpTool()]);
    setDirty(true);
  };

  const save = async () => {
    if (!activeOrg) return;
    setSaving(true);
    try {
      await toolsApi.save(activeOrg.org.id, agent.id, tools);
      setDirty(false);
      toast.success("Tools saved.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          <Skeleton className="h-10" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </CardContent>
      </Card>
    );
  }

  const httpTools = tools.filter((tool) => tool.type === "http");
  const builtInEnabled = tools.filter((tool) => tool.type !== "http");

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Built-in tools</CardTitle>
          <CardDescription>
            Enable capabilities the agent can use during calls. The voice worker provides
            the handlers.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-1">
          {builtInTools.map((template) => {
            const enabled = builtInEnabled.some((tool) => tool.type === template.type);
            const Icon = template.icon;
            return (
              <div
                key={template.type}
                className="flex items-center gap-3 rounded-lg px-2 py-3 hover:bg-accent/40"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                  <Icon className="size-4" />
                </span>
                <div className="flex-1">
                  <p className="text-sm font-medium">{template.name}</p>
                  <p className="text-xs text-muted-foreground">{template.description}</p>
                </div>
                <Switch
                  checked={enabled}
                  onCheckedChange={(checked) => toggleBuiltIn(template.type, checked)}
                />
              </div>
            );
          })}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Custom HTTP tools</CardTitle>
            <CardDescription>
              Call your own endpoints during calls (webhooks, APIs, CRMs).
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" onClick={addHttpTool}>
            <Plus className="size-4" /> Add tool
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {httpTools.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No custom tools yet. Add one to call your own APIs from the agent.
            </p>
          ) : (
            httpTools.map((tool) => (
              <div key={tool.id} className="space-y-3 rounded-xl border p-4">
                <div className="flex items-center gap-2">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary/10 text-primary">
                    <Webhook className="size-4" />
                  </span>
                  <Input
                    className="flex-1"
                    value={tool.name}
                    onChange={(event) => setTool(tool.id, { name: event.target.value })}
                  />
                  <Switch
                    checked={tool.enabled}
                    onCheckedChange={(checked) => setTool(tool.id, { enabled: checked })}
                  />
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground hover:text-destructive"
                    onClick={() => {
                      setTools((current) => current.filter((item) => item.id !== tool.id));
                      setDirty(true);
                    }}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                <div className="grid gap-3 sm:grid-cols-[110px_1fr]">
                  <div className="space-y-2">
                    <Label>Method</Label>
                    <select
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                      value={tool.method ?? "GET"}
                      onChange={(event) =>
                        setTool(tool.id, { method: event.target.value as ToolConfig["method"] })
                      }
                    >
                      {["GET", "POST", "PUT", "PATCH", "DELETE"].map((method) => (
                        <option key={method} value={method}>
                          {method}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label>Endpoint</Label>
                    <Input
                      type="url"
                      placeholder="https://your-api.example.com/endpoint"
                      value={tool.endpoint ?? ""}
                      onChange={(event) => setTool(tool.id, { endpoint: event.target.value || undefined })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Input
                    placeholder="What this tool does (the agent uses this to decide when to call it)"
                    value={tool.description ?? ""}
                    onChange={(event) => setTool(tool.id, { description: event.target.value })}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} disabled={!dirty || saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : dirty ? "Save tools" : "Saved"}
        </Button>
      </div>
    </div>
  );
}

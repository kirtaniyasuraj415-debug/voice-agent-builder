"use client";

import { useState } from "react";
import { Calendar, LifeBuoy, Loader2, PhoneIncoming, Rocket, Target, Wrench } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { agentTemplates } from "@/lib/templates";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { toast } from "sonner";
import type { Agent, AgentTemplateId } from "@/lib/types";

const templateIcons: Record<AgentTemplateId, typeof Rocket> = {
  receptionist: PhoneIncoming,
  sales: Rocket,
  "lead-qualification": Target,
  "appointment-booking": Calendar,
  "customer-support": LifeBuoy,
  custom: Wrench,
};

export function NewAgentDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: (agent: Agent) => void;
}) {
  const { activeOrg } = useOrg();
  const [templateId, setTemplateId] = useState<AgentTemplateId | null>(null);
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);

  const reset = () => {
    setTemplateId(null);
    setName("");
  };

  const handleOpenChange = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const handleCreate = async () => {
    if (!activeOrg || !templateId) return;
    setCreating(true);
    try {
      const { agent } = await agentsApi.create(
        activeOrg.org.id,
        templateId,
        name.trim() || undefined
      );
      toast.success("Agent created.");
      onCreated(agent);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setCreating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Create an agent</DialogTitle>
          <DialogDescription>
            Pick a starting point. You can customize everything in the builder.
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="max-h-80">
          <div className="grid gap-2 sm:grid-cols-2">
            {agentTemplates.map((template) => {
              const Icon = templateIcons[template.id];
              const selected = templateId === template.id;
              return (
                <button
                  key={template.id}
                  onClick={() => setTemplateId(template.id)}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border bg-card p-3 text-left transition",
                    selected
                      ? "border-primary/60 ring-1 ring-primary/40"
                      : "hover:border-border hover:bg-accent/50"
                  )}
                >
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                    <Icon className="size-4.5" />
                  </span>
                  <span>
                    <span className="flex items-center gap-2 text-sm font-medium">
                      {template.name}
                      {template.badge && (
                        <span className="rounded-full bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                          {template.badge}
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {template.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </ScrollArea>
        <div className="space-y-2">
          <Label htmlFor="agent-name">Agent name</Label>
          <Input
            id="agent-name"
            placeholder={templateId ? "e.g. Front desk assistant" : "Select a template first"}
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={!templateId}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!templateId || creating}>
            {creating && <Loader2 className="size-4 animate-spin" />}
            Create agent
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

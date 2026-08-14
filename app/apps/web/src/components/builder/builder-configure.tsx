"use client";

import { useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { useOrg } from "@/lib/auth/org-context";
import { agentsApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { toast } from "sonner";
import type { Agent, AgentConfig } from "@/lib/types";

const voiceProviders = [
  { value: "neural", label: "Neural (default)" },
  { value: "elevenlabs", label: "ElevenLabs" },
  { value: "openai", label: "OpenAI" },
  { value: "nvidia", label: "NVIDIA" },
];

const languages = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "en-IN", label: "English (India)" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
  { value: "de-DE", label: "German" },
  { value: "hi-IN", label: "Hindi" },
];

const voices = ["Alloy", "Ash", "Ballad", "Coral", "Echo", "Fable", "Onyx", "Nova", "Sage", "Shimmer"];

export function BuilderConfigure({
  agent,
  onSaved,
}: {
  agent: Agent;
  onSaved: (agent: Agent) => void;
}) {
  const { activeOrg } = useOrg();
  const [config, setConfig] = useState<AgentConfig>(agent.config);
  const [saving, setSaving] = useState(false);

  const dirty = useMemo(
    () => JSON.stringify(config) !== JSON.stringify(agent.config),
    [config, agent.config]
  );

  const set = <K extends keyof AgentConfig>(key: K, value: AgentConfig[K]) => {
    setConfig((current) => ({ ...current, [key]: value }));
  };

  const save = async () => {
    if (!activeOrg) return;
    setSaving(true);
    try {
      await agentsApi.update(agent.id, activeOrg.org.id, config);
      onSaved({ ...agent, config });
      toast.success("Changes saved.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Identity</CardTitle>
          <CardDescription>Who the agent is and how it introduces itself.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="name">Agent name</Label>
              <Input
                id="name"
                value={config.name}
                onChange={(event) => set("name", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="language">Language</Label>
              <Select
                value={config.language}
                onValueChange={(value) => set("language", value ?? config.language)}
              >
                <SelectTrigger id="language">
                  <SelectValue placeholder="Select language" />
                </SelectTrigger>
                <SelectContent>
                  {languages.map((language) => (
                    <SelectItem key={language.value} value={language.value}>
                      {language.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="purpose">Purpose</Label>
            <Input
              id="purpose"
              value={config.purpose}
              onChange={(event) => set("purpose", event.target.value)}
              placeholder="e.g. Front desk receptionist"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="businessInfo">Business information</Label>
            <Textarea
              id="businessInfo"
              value={config.businessInfo}
              onChange={(event) => set("businessInfo", event.target.value)}
              placeholder="Describe your business, services, hours and anything the agent should know."
              className="min-h-28"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="personality">Personality</Label>
            <Textarea
              id="personality"
              value={config.personality}
              onChange={(event) => set("personality", event.target.value)}
              placeholder="e.g. Warm, professional, concise…"
              className="min-h-20"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Call behavior</CardTitle>
          <CardDescription>How the agent behaves during a call.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="greeting">Greeting</Label>
            <Textarea
              id="greeting"
              value={config.greeting}
              onChange={(event) => set("greeting", event.target.value)}
              placeholder="Thank you for calling {business_name}. How can I help you today?"
            />
            <p className="text-xs text-muted-foreground">
              You can use {"{business_name}"} as a placeholder.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="instructions">Instructions</Label>
            <Textarea
              id="instructions"
              value={config.instructions}
              onChange={(event) => set("instructions", event.target.value)}
              placeholder="The system prompt the agent follows during calls."
              className="min-h-32"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="fallback">Fallback behavior</Label>
            <Textarea
              id="fallback"
              value={config.fallbackBehavior}
              onChange={(event) => set("fallbackBehavior", event.target.value)}
              placeholder="What the agent does when it cannot answer."
              className="min-h-20"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="transfer">Human transfer rules</Label>
            <Textarea
              id="transfer"
              value={config.humanTransferRules}
              onChange={(event) => set("humanTransferRules", event.target.value)}
              placeholder="When should the call be handed to a human?"
              className="min-h-20"
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="model">Model</Label>
              <Input
                id="model"
                value={config.model}
                onChange={(event) => set("model", event.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="timezone">Timezone</Label>
              <Input
                id="timezone"
                value={config.timezone ?? ""}
                onChange={(event) => set("timezone", event.target.value || undefined)}
                placeholder="America/New_York"
              />
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="maxDuration">Max call duration (minutes)</Label>
              <p className="text-xs text-muted-foreground">Automatically end longer calls.</p>
            </div>
            <Input
              id="maxDuration"
              type="number"
              min={1}
              max={240}
              className="w-24"
              value={config.maxCallDurationMinutes}
              onChange={(event) =>
                set("maxCallDurationMinutes", Math.max(1, Number(event.target.value) || 30))
              }
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Voice</CardTitle>
          <CardDescription>How the agent sounds.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="voice-provider">Provider</Label>
              <Select
                value={config.voice.provider}
                onValueChange={(value) =>
                  set("voice", {
                    ...config.voice,
                    provider: value as AgentConfig["voice"]["provider"],
                  })
                }
              >
                <SelectTrigger id="voice-provider">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {voiceProviders.map((provider) => (
                    <SelectItem key={provider.value} value={provider.value}>
                      {provider.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="voice-name">Voice</Label>
              <Select
                value={config.voice.name}
                onValueChange={(value) =>
                  set("voice", { ...config.voice, name: value ?? config.voice.name })
                }
              >
                <SelectTrigger id="voice-name">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {voices.map((voice) => (
                    <SelectItem key={voice} value={voice}>
                      {voice}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="voice-id">Custom voice ID</Label>
              <p className="text-xs text-muted-foreground">
                Optional provider-specific voice identifier.
              </p>
            </div>
            <Switch
              id="voice-id-toggle"
              checked={Boolean(config.voice.voiceId)}
              onCheckedChange={(checked) =>
                set("voice", {
                  ...config.voice,
                  voiceId: checked ? "custom-voice" : undefined,
                })
              }
            />
          </div>
          {config.voice.voiceId && (
            <div className="space-y-2">
              <Label htmlFor="voiceId">Voice ID</Label>
              <Input
                id="voiceId"
                value={config.voice.voiceId}
                onChange={(event) => set("voice", { ...config.voice, voiceId: event.target.value })}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <div className="sticky bottom-4 flex justify-end">
        <Button onClick={save} disabled={!dirty || saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Saving…" : dirty ? "Save changes" : "Saved"}
        </Button>
      </div>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { FileText, Globe, HelpCircle, Loader2, Plus, ScrollText, Trash2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useOrg } from "@/lib/auth/org-context";
import { knowledgeApi } from "@/lib/api/endpoints";
import { apiErrorMessage } from "@/lib/api/client";
import { formatDate } from "@/lib/format";
import { toast } from "sonner";
import type { Agent, KnowledgeSource } from "@/lib/types";

const typeMeta: Record<KnowledgeSource["type"], { label: string; icon: typeof FileText }> = {
  pdf: { label: "PDF", icon: FileText },
  text: { label: "Text", icon: ScrollText },
  url: { label: "URL", icon: Globe },
  faq: { label: "FAQ", icon: HelpCircle },
};

export function BuilderKnowledge({ agent }: { agent: Agent }) {
  const { activeOrg } = useOrg();
  const [sources, setSources] = useState<KnowledgeSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<KnowledgeSource["type"]>("text");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!activeOrg) return;
    setLoading(true);
    try {
      const { sources } = await knowledgeApi.list(activeOrg.org.id, agent.id);
      setSources(sources);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setLoading(false);
    }
  }, [activeOrg, agent.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const add = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!activeOrg) return;
    if (!title.trim()) return;
    if (type !== "text" && type !== "faq" && !url.trim()) {
      toast.error(`Enter a ${type === "url" ? "URL" : "URL or path"}.`);
      return;
    }
    setAdding(true);
    try {
      await knowledgeApi.create({
        orgId: activeOrg.org.id,
        agentId: agent.id,
        title: title.trim(),
        type,
        text: type === "text" || type === "faq" ? text.trim() : undefined,
        url: type === "url" ? url.trim() : undefined,
      });
      setTitle("");
      setText("");
      setUrl("");
      toast.success("Knowledge source added.");
      await load();
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setAdding(false);
    }
  };

  const remove = async (source: KnowledgeSource) => {
    if (!activeOrg) return;
    setDeletingId(source.id);
    try {
      await knowledgeApi.remove(source.id, activeOrg.org.id);
      setSources((current) => current.filter((item) => item.id !== source.id));
      toast.success("Knowledge source removed.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="space-y-3 py-6">
          <Skeleton className="h-10" />
          <Skeleton className="h-24" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Add knowledge</CardTitle>
          <CardDescription>
            Give the agent the facts it needs. Text and URLs are available immediately; PDFs
            require processing before use.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={add} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="knowledge-type">Type</Label>
                <Select
                  value={type}
                  onValueChange={(value) => setType(value as KnowledgeSource["type"])}
                >
                  <SelectTrigger id="knowledge-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="text">Paste text</SelectItem>
                    <SelectItem value="url">Web URL</SelectItem>
                    <SelectItem value="faq">FAQ</SelectItem>
                    <SelectItem value="pdf">PDF document</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="knowledge-title">Title</Label>
                <Input
                  id="knowledge-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Business hours"
                />
              </div>
            </div>
            {type === "url" ? (
              <div className="space-y-2">
                <Label htmlFor="knowledge-url">URL</Label>
                <Input
                  id="knowledge-url"
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://example.com/about"
                />
              </div>
            ) : type === "pdf" ? (
              <p className="text-sm text-muted-foreground">
                PDF uploads are supported through the Storage upload flow and appear as
                processing until they are ready.
              </p>
            ) : (
              <div className="space-y-2">
                <Label htmlFor="knowledge-text">
                  {type === "faq" ? "Q&A pairs (one per line, Q: / A:)" : "Content"}
                </Label>
                <Textarea
                  id="knowledge-text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder={
                    type === "faq"
                      ? "Q: What are your hours?\nA: We are open 9am to 5pm."
                      : "Paste the information the agent should know…"
                  }
                  className="min-h-32"
                />
              </div>
            )}
            <div className="flex justify-end">
              <Button type="submit" disabled={adding || !title.trim()}>
                {adding ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Add source
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Sources</CardTitle>
          <CardDescription>Knowledge available to this agent.</CardDescription>
        </CardHeader>
        <CardContent>
          {sources.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No knowledge sources yet. Add text, URLs, FAQs or PDFs above.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {sources.map((source) => {
                const meta = typeMeta[source.type];
                const Icon = meta.icon;
                return (
                  <li key={source.id} className="flex items-center gap-3 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                      <Icon className="size-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{source.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {meta.label} · added {formatDate(source.createdAt)}
                      </p>
                    </div>
                    <Badge variant={source.status === "ready" ? "secondary" : "outline"}>
                      {source.status === "ready" ? "Ready" : "Processing"}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-8 text-muted-foreground hover:text-destructive"
                      onClick={() => remove(source)}
                      disabled={deletingId === source.id}
                    >
                      {deletingId === source.id ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Trash2 className="size-4" />
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

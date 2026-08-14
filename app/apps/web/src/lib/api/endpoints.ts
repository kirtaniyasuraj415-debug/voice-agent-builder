import { api } from "@/lib/api/client";
import type {
  Agent,
  AgentTemplateId,
  Integration,
  KnowledgeSource,
  PhoneNumber,
  Call,
  MembershipRole,
  Organization,
  PublishIssue,
  ToolConfig,
} from "@/lib/types";

export type MeResult = {
  user: { uid: string; email: string | null; name: string | null; picture: string | null };
  orgs: { org: Organization; role: MembershipRole }[];
};

export const authApi = {
  me: () => api<MeResult>("/api/auth/me"),
  createOrganization: (name: string) =>
    api<{ orgId: string }>("/api/organizations", { method: "POST", json: { name } }),
};

export const agentsApi = {
  list: (orgId: string) =>
    api<{ agents: Agent[] }>(`/api/agents?orgId=${encodeURIComponent(orgId)}`),
  get: (orgId: string, id: string) =>
    api<{ agent: Agent }>(`/api/agents/${encodeURIComponent(id)}?orgId=${encodeURIComponent(orgId)}`),
  create: (orgId: string, template: AgentTemplateId, name?: string) =>
    api<{ agent: Agent }>("/api/agents", { method: "POST", json: { orgId, template, name } }),
  update: (id: string, orgId: string, config: Agent["config"]) =>
    api<{ ok: true }>(`/api/agents/${encodeURIComponent(id)}`, {
      method: "PATCH",
      json: { orgId, config },
    }),
  remove: (id: string, orgId: string) =>
    api<{ ok: true }>(`/api/agents/${encodeURIComponent(id)}?orgId=${encodeURIComponent(orgId)}`, {
      method: "DELETE",
    }),
  publish: (id: string, orgId: string) =>
    api<{ published: boolean; version?: number; issues?: PublishIssue[] }>(
      `/api/agents/${encodeURIComponent(id)}/publish`,
      { method: "POST", json: { orgId } }
    ),
  test: (id: string, orgId: string) =>
    api<{ ok: boolean; testCallId?: string; roomName?: string; issues?: PublishIssue[] }>(
      `/api/agents/${encodeURIComponent(id)}/test`,
      { method: "POST", json: { orgId } }
    ),
};

export const knowledgeApi = {
  list: (orgId: string, agentId?: string) =>
    api<{ sources: KnowledgeSource[] }>(
      `/api/knowledge?orgId=${encodeURIComponent(orgId)}${agentId ? `&agentId=${encodeURIComponent(agentId)}` : ""}`
    ),
  create: (input: {
    orgId: string;
    agentId?: string;
    title: string;
    type: "pdf" | "text" | "url" | "faq";
    text?: string;
    url?: string;
  }) => api<{ source: KnowledgeSource }>("/api/knowledge", { method: "POST", json: input }),
  remove: (id: string, orgId: string) =>
    api<{ ok: true }>(`/api/knowledge/${encodeURIComponent(id)}?orgId=${encodeURIComponent(orgId)}`, {
      method: "DELETE",
    }),
};

export const toolsApi = {
  list: (orgId: string, agentId: string) =>
    api<{ tools: ToolConfig[] }>(
      `/api/tools?orgId=${encodeURIComponent(orgId)}&agentId=${encodeURIComponent(agentId)}`
    ),
  save: (orgId: string, agentId: string, tools: ToolConfig[]) =>
    api<{ ok: true }>("/api/tools", { method: "PUT", json: { orgId, agentId, tools } }),
};

export const integrationsApi = {
  list: (orgId: string) =>
    api<{ integrations: Integration[] }>(`/api/integrations?orgId=${encodeURIComponent(orgId)}`),
};

export const phoneApi = {
  list: (orgId: string) =>
    api<{ numbers: PhoneNumber[] }>(`/api/phone?orgId=${encodeURIComponent(orgId)}`),
  create: (input: { orgId: string; number: string; friendlyName?: string; provider: "twilio" | "sip" }) =>
    api<{ number: PhoneNumber }>("/api/phone", { method: "POST", json: input }),
};

export const callsApi = {
  list: (orgId: string, agentId?: string) =>
    api<{ calls: Call[] }>(
      `/api/calls?orgId=${encodeURIComponent(orgId)}${agentId ? `&agentId=${encodeURIComponent(agentId)}` : ""}`
    ),
};


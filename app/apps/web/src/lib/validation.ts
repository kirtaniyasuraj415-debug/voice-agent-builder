import { z } from "zod";

export const agentTemplateSchema = z.enum([
  "receptionist",
  "sales",
  "lead-qualification",
  "appointment-booking",
  "customer-support",
  "custom",
]);

export const agentVoiceSchema = z.object({
  provider: z.enum(["elevenlabs", "openai", "nvidia", "neural"]),
  voiceId: z.string().max(128).optional(),
  name: z.string().min(1).max(128),
  speed: z.number().min(0.5).max(2).optional(),
  stability: z.number().min(0).max(1).optional(),
  similarity: z.number().min(0).max(1).optional(),
});

export const agentConfigSchema = z.object({
  name: z.string().min(1, "Agent name is required.").max(80),
  purpose: z.string().max(300).optional().default(""),
  businessInfo: z.string().max(3000).optional().default(""),
  language: z.string().min(1).max(64).default("en-US"),
  voice: agentVoiceSchema,
  personality: z.string().max(1000).optional().default(""),
  greeting: z.string().max(500).optional().default(""),
  instructions: z.string().max(10000).optional().default(""),
  model: z.string().min(1).max(128).default("nvidia/llama-3.3-70b-instruct"),
  fallbackBehavior: z.string().max(1000).optional().default(""),
  humanTransferRules: z.string().max(1000).optional().default(""),
  timezone: z.string().max(64).optional(),
  maxCallDurationMinutes: z.number().int().min(1).max(240).optional().default(30),
});

export const createAgentSchema = z.object({
  orgId: z.string().min(1),
  template: agentTemplateSchema,
  config: agentConfigSchema,
});

export const updateAgentSchema = z.object({
  config: agentConfigSchema,
});

export const publishAgentSchema = z.object({
  orgId: z.string().min(1),
});

export const toolConfigSchema = z.object({
  id: z.string().min(1),
  type: z.enum([
    "http",
    "calendar",
    "appointment",
    "crm",
    "lead",
    "sms",
    "email",
    "human-transfer",
  ]),
  name: z.string().min(1).max(80),
  enabled: z.boolean(),
  endpoint: z.string().url().optional().or(z.literal("").transform(() => undefined)),
  method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]).optional(),
  headers: z.record(z.string(), z.string()).optional(),
  timeoutMs: z.number().int().min(500).max(30000).optional(),
  auth: z
    .object({
      type: z.enum(["bearer", "basic", "none"]),
      tokenEnvVar: z.string().max(128).optional(),
    })
    .optional(),
  description: z.string().max(500).optional().default(""),
});

export const saveToolsSchema = z.object({
  orgId: z.string().min(1),
  agentId: z.string().min(1),
  tools: z.array(toolConfigSchema).max(20),
});

export const createKnowledgeSchema = z.object({
  orgId: z.string().min(1),
  agentId: z.string().optional(),
  title: z.string().min(1).max(200),
  type: z.enum(["pdf", "text", "url", "faq"]),
  text: z.string().max(50000).optional(),
  url: z.string().url().max(500).optional(),
});

export const createPhoneNumberSchema = z.object({
  orgId: z.string().min(1),
  number: z.string().min(3).max(32),
  friendlyName: z.string().max(100).optional(),
  provider: z.enum(["twilio", "sip"]),
});

export const createCallSchema = z.object({
  orgId: z.string().min(1),
  agentId: z.string().min(1),
  to: z.string().min(3).max(32),
});

export const orgNameSchema = z.object({
  name: z.string().min(1).max(80),
});

export const inviteMemberSchema = z.object({
  orgId: z.string().min(1),
  email: z.string().email(),
  role: z.enum(["admin", "member"]),
});

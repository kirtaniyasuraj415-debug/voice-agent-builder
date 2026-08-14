export type Role = "owner" | "admin" | "member";

export type MembershipRole = Role;

export type UserProfile = {
  uid: string;
  email: string;
  name: string;
  photoURL?: string | null;
  createdAt: number;
  lastSeenAt: number;
};

export type Organization = {
  id: string;
  name: string;
  createdAt: number;
  createdBy: string;
  billingEmail?: string;
  settings?: OrganizationSettings;
};

export type OrganizationSettings = {
  telephonyProvider?: "twilio" | "sip" | null;
  defaultTimezone?: string;
  llmProvider?: "nvidia-nim" | "openai" | null;
};

export type Membership = {
  orgId: string;
  userId: string;
  role: Role;
  createdAt: number;
  invitedBy?: string;
};

export type AgentStatus =
  | "draft"
  | "ready"
  | "testing"
  | "published"
  | "error"
  | "disabled";

export type AgentTemplateId =
  | "receptionist"
  | "sales"
  | "lead-qualification"
  | "appointment-booking"
  | "customer-support"
  | "custom";

export type AgentVoice = {
  provider: "elevenlabs" | "openai" | "nvidia" | "neural";
  voiceId?: string;
  name: string;
  speed?: number;
  stability?: number;
  similarity?: number;
};

export type AgentConfig = {
  name: string;
  purpose: string;
  businessInfo: string;
  language: string;
  voice: AgentVoice;
  personality: string;
  greeting: string;
  instructions: string;
  model: string;
  fallbackBehavior: string;
  humanTransferRules: string;
  timezone?: string;
  maxCallDurationMinutes?: number;
};

export type Agent = {
  id: string;
  orgId: string;
  template: AgentTemplateId;
  status: AgentStatus;
  config: AgentConfig;
  publishedVersionId?: string | null;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
  lastPublishedAt?: number | null;
  phoneNumberId?: string | null;
};

export type AgentVersion = {
  id: string;
  agentId: string;
  orgId: string;
  version: number;
  config: AgentConfig;
  isPublished: boolean;
  publishedAt?: number | null;
  createdBy: string;
  createdAt: number;
};

export type KnowledgeSourceType = "pdf" | "text" | "url" | "faq";

export type KnowledgeStatus = "processing" | "ready" | "failed";

export type KnowledgeSource = {
  id: string;
  orgId: string;
  agentId?: string | null;
  type: KnowledgeSourceType;
  title: string;
  status: KnowledgeStatus;
  filePath?: string | null;
  fileSizeBytes?: number | null;
  url?: string | null;
  text?: string | null;
  errorMessage?: string | null;
  errorCode?: string | null;
  createdAt: number;
  updatedAt: number;
  createdBy: string;
};

export type ToolType =
  | "http"
  | "calendar"
  | "appointment"
  | "crm"
  | "lead"
  | "sms"
  | "email"
  | "human-transfer";

export type ToolConfig = {
  id: string;
  type: ToolType;
  name: string;
  enabled: boolean;
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  headers?: Record<string, string>;
  timeoutMs?: number;
  auth?: {
    type: "bearer" | "basic" | "none";
    tokenEnvVar?: string;
  };
  description: string;
};

export type PhoneNumberStatus =
  | "not_connected"
  | "connecting"
  | "connected"
  | "error"
  | "attention_required";

export type PhoneNumber = {
  id: string;
  orgId: string;
  number: string;
  friendlyName?: string;
  status: PhoneNumberStatus;
  provider: "twilio" | "sip";
  providerSid?: string | null;
  agentId?: string | null;
  verifiedAt?: number | null;
  errorMessage?: string | null;
  createdAt: number;
  updatedAt: number;
};

export type CallOutcome =
  | "resolved"
  | "lead_created"
  | "appointment_booked"
  | "transferred"
  | "callback_requested"
  | "no_answer"
  | "failed"
  | "unknown";

export type CallDirection = "inbound" | "outbound";

export type CallStatus =
  | "ringing"
  | "in_progress"
  | "completed"
  | "failed"
  | "no_answer"
  | "missed";

export type ToolActivity = {
  toolId: string;
  toolName: string;
  startedAt: number;
  finishedAt?: number;
  success?: boolean;
  error?: string | null;
};

export type Call = {
  id: string;
  orgId: string;
  agentId?: string | null;
  phoneNumberId?: string | null;
  direction: CallDirection;
  status: CallStatus;
  outcome: CallOutcome;
  callerNumber?: string | null;
  calleeNumber?: string | null;
  startedAt: number;
  endedAt?: number | null;
  durationSec?: number | null;
  transcriptPath?: string | null;
  recordingUrl?: string | null;
  transferTarget?: string | null;
  toolActivity?: ToolActivity[];
  webhookEventId?: string | null;
  isTest: boolean;
  provider: "livekit" | "twilio" | "sip";
  providerSid?: string | null;
  metadata?: Record<string, unknown>;
};

export type IntegrationKey =
  | "nvidia"
  | "livekit"
  | "telephony"
  | "openai"
  | "elevenlabs";

export type IntegrationState = "configured" | "missing" | "error" | "checking";

export type Integration = {
  key: IntegrationKey;
  name: string;
  description: string;
  state: IntegrationState;
  configuredAt?: number | null;
  errorMessage?: string | null;
  envKeys: string[];
  maskedValues?: Record<string, string>;
};

export type NotificationType =
  | "agent_published"
  | "call_ended"
  | "knowledge_failed"
  | "phone_error"
  | "billing"
  | "system";

export type AppNotification = {
  id: string;
  orgId: string;
  type: NotificationType;
  title: string;
  body?: string;
  read: boolean;
  createdAt: number;
  link?: string;
};

export type AuditAction =
  | "agent.created"
  | "agent.updated"
  | "agent.published"
  | "agent.deleted"
  | "knowledge.created"
  | "knowledge.deleted"
  | "phone.created"
  | "phone.deleted"
  | "integration.updated"
  | "member.invited"
  | "member.role_changed"
  | "member.removed"
  | "org.created";

export type AuditLog = {
  id: string;
  orgId: string;
  action: AuditAction;
  actorId: string;
  targetId?: string | null;
  targetType?: string | null;
  details?: Record<string, unknown>;
  ip?: string;
  createdAt: number;
};

export type UsageRecord = {
  id: string;
  orgId: string;
  agentId?: string | null;
  period: string;
  callCount: number;
  minutes: number;
  updatedAt: number;
};

export type Campaign = {
  id: string;
  orgId: string;
  name: string;
  agentId?: string | null;
  status: "draft" | "scheduled" | "active" | "completed" | "paused" | "failed";
  schedule?: {
    timezone: string;
    startAt?: number | null;
    endAt?: number | null;
    workingHours?: { start: string; end: string };
  };
  targetContacts?: string[];
  createdAt: number;
  updatedAt: number;
  createdBy: string;
};

export type Contact = {
  id: string;
  orgId: string;
  name: string;
  phoneNumber: string;
  email?: string | null;
  notes?: string | null;
  createdAt: number;
  updatedAt: number;
};

export type TranscriptSegment = {
  speaker: "agent" | "caller";
  text: string;
  at: number;
};

export type Transcript = {
  id: string;
  callId: string;
  orgId: string;
  segments: TranscriptSegment[];
  createdAt: number;
};

export type PublishedAgentDocument = {
  agentId: string;
  versionId: string;
  orgId: string;
  config: AgentConfig;
  knowledgeSourceIds: string[];
  toolConfigs: ToolConfig[];
  phoneNumberId?: string | null;
  publishedAt: number;
};

export type PublishIssue = {
  field: string;
  label: string;
  message: string;
};

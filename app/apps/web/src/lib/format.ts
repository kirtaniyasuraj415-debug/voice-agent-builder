import type { AgentStatus, CallOutcome, CallStatus, IntegrationState } from "@/lib/types";

export function statusLabel(status: AgentStatus): string {
  switch (status) {
    case "draft":
      return "Draft";
    case "ready":
      return "Ready";
    case "testing":
      return "Testing";
    case "published":
      return "Published";
    case "error":
      return "Error";
    case "disabled":
      return "Disabled";
    default:
      return status;
  }
}

export function callStatusLabel(status: CallStatus): string {
  switch (status) {
    case "in_progress":
      return "In progress";
    case "completed":
      return "Completed";
    case "no_answer":
      return "No answer";
    case "failed":
      return "Failed";
    case "ringing":
      return "Ringing";
    default:
      return status;
  }
}

export function callOutcomeLabel(outcome: CallOutcome): string {
  switch (outcome) {
    case "resolved":
      return "Resolved";
    case "lead_created":
      return "Lead captured";
    case "appointment_booked":
      return "Appointment booked";
    case "transferred":
      return "Transferred";
    case "callback_requested":
      return "Call back";
    case "no_answer":
      return "No answer";
    case "failed":
      return "Failed";
    case "unknown":
      return "Unknown";
    default:
      return outcome;
  }
}

export function integrationStateLabel(state: IntegrationState): string {
  switch (state) {
    case "configured":
      return "Configured";
    case "missing":
      return "Not configured";
    case "error":
      return "Misconfigured";
    default:
      return state;
  }
}

export function formatDate(timestamp: number | null): string {
  if (!timestamp) return "—";
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatDateTime(timestamp: number | null): string {
  if (!timestamp) return "—";
  return new Date(timestamp).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

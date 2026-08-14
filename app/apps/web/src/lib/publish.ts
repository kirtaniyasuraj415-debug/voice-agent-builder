import type { AgentConfig, PublishIssue } from "@/lib/types";

export function validateAgentForPublish(config: AgentConfig): PublishIssue[] {
  const issues: PublishIssue[] = [];
  if (!config.name.trim()) {
    issues.push({ field: "name", label: "Name", message: "Give the agent a name." });
  }
  if (!config.businessInfo.trim()) {
    issues.push({
      field: "businessInfo",
      label: "Business information",
      message: "Add a short description of your business so the agent can answer accurately.",
    });
  }
  if (!config.instructions.trim()) {
    issues.push({
      field: "instructions",
      label: "Instructions",
      message: "Write the instructions the agent follows during calls.",
    });
  }
  if (!config.greeting.trim()) {
    issues.push({
      field: "greeting",
      label: "Greeting",
      message: "Add a greeting the agent uses to answer calls.",
    });
  }
  if (!config.personality.trim()) {
    issues.push({
      field: "personality",
      label: "Personality",
      message: "Describe the agent's personality so calls sound natural.",
    });
  }
  return issues;
}

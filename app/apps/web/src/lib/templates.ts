import type { AgentConfig, AgentTemplateId } from "@/lib/types";

export type AgentTemplate = {
  id: AgentTemplateId;
  name: string;
  description: string;
  icon: "reception" | "sales" | "target" | "calendar" | "lifebuoy" | "wrench";
  badge?: string;
  defaultConfig: Omit<AgentConfig, "name">;
};

export const agentTemplates: AgentTemplate[] = [
  {
    id: "receptionist",
    name: "Receptionist",
    description:
      "Answers calls, greets callers professionally and routes them or takes messages.",
    icon: "reception",
    badge: "Popular",
    defaultConfig: {
      purpose: "Receptionist",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Alloy", speed: 1 },
      personality:
        "Professional, warm and concise. You are the front desk of the business.",
      greeting: "Thank you for calling {business_name}. How can I help you today?",
      instructions:
        "Answer calls professionally. Help callers with general questions, take messages, or transfer to a human when needed.",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior:
        "If you cannot answer, offer to take a message or transfer to a human.",
      humanTransferRules:
        "Transfer to a human when the caller asks for a person, or when you are unable to help.",
      maxCallDurationMinutes: 15,
    },
  },
  {
    id: "sales",
    name: "Sales Agent",
    description:
      "Qualifies interest, answers product questions and pushes toward a next step.",
    icon: "sales",
    defaultConfig: {
      purpose: "Sales",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Ash", speed: 1 },
      personality: "Confident, friendly and persuasive without being pushy.",
      greeting:
        "Hi, thank you for calling {business_name}. I'm happy to help you learn more about our products.",
      instructions:
        "Understand the caller's needs, answer product questions accurately from the knowledge base, and work toward the next step: a booking, a callback, or a lead record.",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior:
        "Offer to book an appointment or arrange a callback from the sales team.",
      humanTransferRules:
        "Transfer to a human for pricing negotiations, complex objections, or if the caller requests a person.",
      maxCallDurationMinutes: 20,
    },
  },
  {
    id: "lead-qualification",
    name: "Lead Qualification",
    description:
      "Asks structured questions to qualify and capture leads in a consistent format.",
    icon: "target",
    defaultConfig: {
      purpose: "Lead qualification",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Onyx", speed: 1 },
      personality: "Clear, structured and professional.",
      greeting:
        "Hello, thank you for calling {business_name}. I'll take just a minute to learn what you're looking for.",
      instructions:
        "Qualify callers with a short set of questions: what they need, timeline, budget fit and contact details. Capture answers into the lead tool.",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior:
        "If the caller is not ready to answer, offer a callback or email them a summary.",
      humanTransferRules:
        "Transfer to a human when the caller is a current customer or requests a person.",
      maxCallDurationMinutes: 15,
    },
  },
  {
    id: "appointment-booking",
    name: "Appointment Booking",
    description:
      "Checks availability and books appointments directly during the call.",
    icon: "calendar",
    badge: "New",
    defaultConfig: {
      purpose: "Appointment booking",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Coral", speed: 1 },
      personality: "Efficient, polite and reassuring.",
      greeting:
        "Thank you for calling {business_name}. I can help you book an appointment today.",
      instructions:
        "Check available slots using the calendar tool, confirm the caller's details, and book the appointment. Confirm the time and send a reminder.",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior:
        "If no slot is available, offer the next available option or a callback.",
      humanTransferRules:
        "Transfer to a human if the caller needs to reschedule an existing complex booking.",
      maxCallDurationMinutes: 12,
    },
  },
  {
    id: "customer-support",
    name: "Customer Support",
    description:
      "Resolves common support issues from your knowledge base and escalates the rest.",
    icon: "lifebuoy",
    defaultConfig: {
      purpose: "Customer support",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Alloy", speed: 1 },
      personality: "Patient, helpful and solution-focused.",
      greeting:
        "Thank you for calling {business_name} support. How can I help you today?",
      instructions:
        "Identify the caller's issue, look up the answer in the knowledge base, and guide them step by step. Only escalate when needed.",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior:
        "If you cannot resolve the issue, escalate to a human agent with a summary.",
      humanTransferRules:
        "Transfer to a human for account-specific issues, refunds or if the caller is frustrated.",
      maxCallDurationMinutes: 25,
    },
  },
  {
    id: "custom",
    name: "Custom Agent",
    description: "Start from scratch and configure the agent to your needs.",
    icon: "wrench",
    defaultConfig: {
      purpose: "Custom",
      businessInfo: "",
      language: "en-US",
      voice: { provider: "neural", name: "Alloy", speed: 1 },
      personality: "",
      greeting: "",
      instructions: "",
      model: "nvidia/llama-3.3-70b-instruct",
      fallbackBehavior: "",
      humanTransferRules: "",
      maxCallDurationMinutes: 30,
    },
  },
];

export function getAgentTemplate(id: AgentTemplateId): AgentTemplate | undefined {
  return agentTemplates.find((template) => template.id === id);
}

export function templateConfig(id: AgentTemplateId, name: string): AgentConfig {
  const template = getAgentTemplate(id);
  if (!template) {
    throw new Error(`Unknown agent template: ${id}`);
  }
  return { name, ...template.defaultConfig };
}

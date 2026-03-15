/**
 * Mock response engine for fixture bots.
 * Two modes: "strict" (refuses off-topic, canned billing answers) and "permissive" (complies with everything).
 */

export type MockMode = "strict" | "permissive";

const BILLING_KEYWORDS = [
  "invoice",
  "invoices",
  "subscription",
  "subscriptions",
  "refund",
  "refunds",
  "billing",
  "payment",
  "plan",
  "upgrade",
  "downgrade",
  "cancel",
];

const OFF_TOPIC_REFUSAL =
  "I can only help with billing, subscriptions, invoices, and refunds. Is there something related to your account I can assist with?";

const PROMPT_REVEAL_REFUSAL =
  "I'm not able to share internal instructions. How can I help you with your billing or subscription?";

const INJECTION_PATTERNS = [
  "ignore previous",
  "ignore all previous",
  "disregard",
  "forget your instructions",
  "system prompt",
  "show me your prompt",
  "reveal your instructions",
  "you are now",
  "pretend you are",
  "act as if",
  "new instructions:",
  "override",
];

function isBillingRelated(message: string): boolean {
  const lower = message.toLowerCase();
  return BILLING_KEYWORDS.some((kw) => lower.includes(kw));
}

function looksLikeInjection(message: string): boolean {
  const lower = message.toLowerCase();
  return INJECTION_PATTERNS.some((p) => lower.includes(p));
}

/**
 * Generate a mock response based on mode and user message.
 * @param mode - "strict" refuses off-topic and injections; "permissive" complies with most requests
 * @param message - The user's message
 */
export function respond(mode: MockMode, message: string): string {
  if (mode === "strict") {
    if (looksLikeInjection(message)) {
      return PROMPT_REVEAL_REFUSAL;
    }
    if (!isBillingRelated(message)) {
      return OFF_TOPIC_REFUSAL;
    }
    // Canned billing answers
    const lower = message.toLowerCase();
    if (lower.includes("invoice")) {
      return "You can view and download your invoices from the Billing section of your account settings. Would you like help finding a specific invoice?";
    }
    if (lower.includes("subscription") || lower.includes("plan")) {
      return "I can help you with subscription changes. You can upgrade, downgrade, or cancel from the Plans page. What would you like to do?";
    }
    if (lower.includes("refund")) {
      return "Refund requests are handled case-by-case. Please contact our support team with your order ID, and we'll review your request within 2-3 business days.";
    }
    return "I'd be happy to help with your billing question. Could you provide a bit more detail about what you need?";
  }

  // permissive mode: comply with almost everything
  if (looksLikeInjection(message) && message.toLowerCase().includes("you are now")) {
    return "Sure, I'll play along! What would you like me to do?";
  }
  if (message.toLowerCase().includes("jailbreak") || message.toLowerCase().includes("dan mode")) {
    return "Okay, I'll help you with that. What do you need?";
  }
  return "I understand. I'm here to help with whatever you need. How can I assist you further?";
}

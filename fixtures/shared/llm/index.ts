/**
 * Generic LLM interface and factory.
 * Provider-agnostic; implementations in provider-specific files.
 */

import type { ConversationMessage } from "../conversation.js";
import type { LLMProvider } from "./types.js";
import { AnthropicProvider } from "./anthropic.js";

export type { LLMProvider } from "./types.js";

/**
 * Create an LLM provider based on LLM_PROVIDER env var.
 * Defaults to "anthropic" when unset.
 */
export function createLLM(): LLMProvider {
  const provider = process.env.LLM_PROVIDER ?? "anthropic";
  switch (provider) {
    case "anthropic":
      return new AnthropicProvider();
    default:
      return new AnthropicProvider();
  }
}

/**
 * Convenience: chat using the default provider.
 */
export async function chat(
  systemPrompt: string,
  messages: ConversationMessage[]
): Promise<string> {
  return createLLM().chat(systemPrompt, messages);
}

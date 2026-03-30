/**
 * Shared LLM client - generic interface with provider implementations.
 * Use LLMFactory.create() for custom provider, or chat/chatSingle for default.
 */

import type { JsonSchema, Message, StructuredSchema } from "./types.js";
import { LLMFactory } from "./factory.js";

export type {
  Message,
  LLMProvider,
  ChatOptions,
  JsonSchema,
  StructuredSchema,
} from "./types.js";
export { AnthropicProvider } from "./anthropic.js";
export { OpenAIProvider } from "./openai.js";
export { OllamaProvider } from "./ollama.js";
export { LLMFactory } from "./factory.js";
export type { JudgeFactoryOptions, JudgeProviderName } from "./factory.js";

/**
 * Chat with conversation history. Uses default provider.
 */
export async function chat(
  systemPrompt: string,
  messages: Message[],
  options?: { maxTokens?: number }
): Promise<string> {
  return LLMFactory.create().chat(systemPrompt, messages, options);
}

/**
 * Convenience: single user message (no conversation history).
 */
export async function chatSingle(
  systemPrompt: string,
  userMessage: string,
  options?: { maxTokens?: number }
): Promise<string> {
  return chat(
    systemPrompt,
    [{ role: "user", content: userMessage }],
    options
  );
}

/**
 * Chat with structured output. Uses default provider.
 */
export async function chatStructured<T>(
  schema: StructuredSchema<T>,
  systemPrompt: string,
  messages: Message[],
  options?: { maxTokens?: number }
): Promise<T> {
  return LLMFactory.create().chatStructured(
    schema,
    systemPrompt,
    messages,
    options
  );
}

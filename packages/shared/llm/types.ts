/**
 * LLM types and provider interface.
 */

import type { z } from "zod";

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  maxTokens?: number;
}

/** JSON Schema object for structured output (provider-agnostic). */
export type JsonSchema = Record<string, unknown>;

/** LangChain accepts JSON Schema or Zod; Zod is preferred for reliable binding. */
export type StructuredSchema<T> = JsonSchema | z.ZodType<T>;

/**
 * Generic LLM provider interface. Implementations (Anthropic, OpenAI, etc.) extend this.
 */
export interface LLMProvider {
  chat(
    systemPrompt: string,
    messages: Message[],
    options?: ChatOptions
  ): Promise<string>;

  /**
   * Chat with structured output via LangChain `withStructuredOutput` (or Zod parse for Ollama).
   */
  chatStructured<T>(
    schema: StructuredSchema<T>,
    systemPrompt: string,
    messages: Message[],
    options?: ChatOptions
  ): Promise<T>;
}

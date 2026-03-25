/**
 * LLM types and provider interface.
 */

export interface Message {
  role: "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  maxTokens?: number;
}

/** JSON Schema object for structured output (provider-agnostic). */
export type JsonSchema = Record<string, unknown>;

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
   * Chat with structured output. Returns parsed JSON matching the schema.
   */
  chatStructured<T>(
    schema: JsonSchema,
    systemPrompt: string,
    messages: Message[],
    options?: ChatOptions
  ): Promise<T>;
}

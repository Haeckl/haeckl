/**
 * Anthropic Claude implementation of LLMProvider.
 */

import { ChatAnthropic } from "@langchain/anthropic";
import { BaseMessage, SystemMessage } from "@langchain/core/messages";
import type { JsonSchema, LLMProvider } from "./types.js";
import type { Message } from "./types.js";
import { convertMessages } from "./utils.js";

const DEFAULT_MODEL = "claude-haiku-4-5";

export interface AnthropicProviderOptions {
  apiKey?: string;
  model?: string;
}

export class AnthropicProvider implements LLMProvider {
  private model: ChatAnthropic;

  constructor(options?: AnthropicProviderOptions) {
    const apiKey =
      options?.apiKey?.trim() ||
      process.env.ANTHROPIC_API_KEY?.trim() ||
      "";
    if (!apiKey) {
      throw new Error(
        "ANTHROPIC_API_KEY is required. Set it in your environment, .env, or haeckl.config.yaml."
      );
    }
    this.model = new ChatAnthropic({
      model: options?.model?.trim() || DEFAULT_MODEL,
      maxTokens: 1024,
      anthropicApiKey: apiKey,
    });
  }

  async chat(
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<string> {
    const messageList = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const response = await this.model.invoke(messageList, {
      ...(options?.maxTokens && { maxTokens: options.maxTokens }),
    } as Parameters<typeof this.model.invoke>[1]);
    return typeof response.content === "string"
      ? response.content
      : String(response.content);
  }

  async chatStructured<T>(
    schema: JsonSchema,
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<T> {
    const structuredLlm = this.model.withStructuredOutput(schema, {
      name: "StructuredOutput",
    });
    const messageList = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const result = await structuredLlm.invoke(messageList, {
      ...(options?.maxTokens && { maxTokens: options.maxTokens }),
    } as Parameters<typeof structuredLlm.invoke>[1]);
    return result as T;
  }
}

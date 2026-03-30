/**
 * Anthropic Claude implementation of LLMProvider.
 */

import { ChatAnthropic } from "@langchain/anthropic";
import { type BaseMessage, SystemMessage } from "@langchain/core/messages";
import type { LLMProvider, StructuredSchema } from "./types.js";
import type { Message } from "./types.js";
import { structuredParsedOrThrow } from "./structured-output.js";
import { convertMessages } from "./utils.js";

const DEFAULT_MODEL = "claude-haiku-4-5";

/** Default max output tokens for the client. Large test JSON needs headroom; 1024 truncates tool args. */
const DEFAULT_MAX_OUTPUT_TOKENS = 16_384;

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
      maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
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
    const maxTokens = options?.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const response = await this.model.invoke(messageList, {
      maxTokens,
    } as Parameters<typeof this.model.invoke>[1]);
    return typeof response.content === "string"
      ? response.content
      : String(response.content);
  }

  async chatStructured<T>(
    schema: StructuredSchema<T>,
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<T> {
    const structuredLlm = this.model.withStructuredOutput(
      schema as Parameters<
        InstanceType<typeof ChatAnthropic>["withStructuredOutput"]
      >[0],
      { name: "StructuredOutput", includeRaw: true }
    );
    const messageList = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const maxTokens = options?.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const out = (await structuredLlm.invoke(messageList, {
      maxTokens,
    } as Parameters<typeof structuredLlm.invoke>[1])) as {
      raw: BaseMessage;
      parsed: T | null;
    };
    return structuredParsedOrThrow("Anthropic", out);
  }
}

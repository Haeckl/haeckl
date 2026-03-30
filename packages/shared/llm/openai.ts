/**
 * OpenAI GPT implementation of LLMProvider using LangChain.
 */

import { ChatOpenAI } from "@langchain/openai";
import { type BaseMessage, SystemMessage } from "@langchain/core/messages";
import type { LLMProvider, StructuredSchema } from "./types.js";
import type { Message } from "./types.js";
import { structuredParsedOrThrow } from "./structured-output.js";
import { convertMessages } from "./utils.js";

const DEFAULT_MODEL = "gpt-4o-mini";

const DEFAULT_MAX_OUTPUT_TOKENS = 8192;

export interface OpenAIProviderOptions {
  apiKey?: string;
  model?: string;
}

export class OpenAIProvider implements LLMProvider {
  private model: ChatOpenAI;

  constructor(options?: OpenAIProviderOptions) {
    const apiKey =
      options?.apiKey?.trim() ||
      process.env.OPENAI_API_KEY?.trim() ||
      "";
    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is required. Set it in your environment, .env, or haeckl.config.yaml."
      );
    }
    this.model = new ChatOpenAI({
      model: options?.model?.trim() || DEFAULT_MODEL,
      maxTokens: DEFAULT_MAX_OUTPUT_TOKENS,
      openAIApiKey: apiKey,
    });
  }

  async chat(
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<string> {
    const langchainMessages = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const maxTokens = options?.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const response = await this.model.invoke(langchainMessages, {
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
        InstanceType<typeof ChatOpenAI>["withStructuredOutput"]
      >[0],
      { name: "StructuredOutput", includeRaw: true }
    );
    const langchainMessages = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const maxTokens = options?.maxTokens ?? DEFAULT_MAX_OUTPUT_TOKENS;
    const out = (await structuredLlm.invoke(langchainMessages, {
      maxTokens,
    } as Parameters<typeof structuredLlm.invoke>[1])) as {
      raw: BaseMessage;
      parsed: T | null;
    };
    return structuredParsedOrThrow("OpenAI", out);
  }
}

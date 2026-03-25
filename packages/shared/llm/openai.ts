/**
 * OpenAI GPT implementation of LLMProvider using LangChain.
 */

import { ChatOpenAI } from "@langchain/openai";
import { SystemMessage } from "@langchain/core/messages";
import type { JsonSchema, LLMProvider } from "./types.js";
import type { Message } from "./types.js";
import { convertMessages } from "./utils.js";

const DEFAULT_MODEL = "gpt-4o-mini";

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
      maxTokens: 1024,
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
    const response = await this.model.invoke(langchainMessages, {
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
    const langchainMessages = [
      new SystemMessage(systemPrompt),
      ...convertMessages(messages),
    ];
    const result = await structuredLlm.invoke(langchainMessages, {
      ...(options?.maxTokens && { maxTokens: options.maxTokens }),
    } as Parameters<typeof structuredLlm.invoke>[1]);
    return result as T;
  }
}

/**
 * Anthropic Claude implementation of LLMProvider.
 */

import Anthropic from "@anthropic-ai/sdk";
import type { LLMProvider } from "./types.js";
import type { ConversationMessage } from "../conversation.js";

const DEFAULT_MODEL = "claude-sonnet-4-20250514";

export class AnthropicProvider implements LLMProvider {
  private client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  async chat(
    systemPrompt: string,
    messages: ConversationMessage[]
  ): Promise<string> {
    const apiMessages = messages.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));

    const response = await this.client.messages.create({
      model: DEFAULT_MODEL,
      max_tokens: 1024,
      system: systemPrompt,
      messages: apiMessages,
    });

    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return "";
    }
    return textBlock.text;
  }
}

/**
 * Ollama local LLM provider (chat + JSON-shaped structured output).
 */

import type { z } from "zod";
import type { LLMProvider, Message, StructuredSchema } from "./types.js";

function isZodSchema<T>(schema: StructuredSchema<T>): schema is z.ZodType<T> {
  return (
    typeof schema === "object" &&
    schema != null &&
    "safeParse" in schema &&
    typeof (schema as z.ZodType<T>).safeParse === "function"
  );
}

export interface OllamaProviderOptions {
  baseUrl?: string;
  model: string;
}

function joinUrl(base: string, path: string): string {
  const b = base.replace(/\/$/, "");
  return `${b}${path.startsWith("/") ? path : `/${path}`}`;
}

export class OllamaProvider implements LLMProvider {
  private readonly baseUrl: string;
  private readonly model: string;

  constructor(options: OllamaProviderOptions) {
    this.baseUrl = (options.baseUrl || "http://localhost:11434").replace(
      /\/$/,
      ""
    );
    this.model = options.model;
  }

  async chat(
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<string> {
    const ollamaMessages = [
      { role: "system" as const, content: systemPrompt },
      ...messages.map((m) => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    ];
    const res = await fetch(joinUrl(this.baseUrl, "/api/chat"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: this.model,
        messages: ollamaMessages,
        stream: false,
        options: options?.maxTokens
          ? { num_predict: options.maxTokens }
          : undefined,
      }),
    });
    if (!res.ok) {
      throw new Error(`Ollama chat failed: ${res.status} ${res.statusText}`);
    }
    const data = (await res.json()) as { message?: { content?: string } };
    const text = data.message?.content;
    if (typeof text !== "string") {
      throw new Error("Ollama response missing message.content");
    }
    return text;
  }

  async chatStructured<T>(
    schema: StructuredSchema<T>,
    systemPrompt: string,
    messages: Message[],
    options?: { maxTokens?: number }
  ): Promise<T> {
    const jsonHint = `${systemPrompt}\n\nRespond with a single JSON object only, no markdown.`;
    const text = await this.chat(jsonHint, messages, options);
    const trimmed = text.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/,"");
    const parsed: unknown = JSON.parse(trimmed);
    if (isZodSchema(schema)) {
      const r = schema.safeParse(parsed);
      if (!r.success) {
        throw new Error(
          `Ollama JSON did not match schema: ${r.error.message}`
        );
      }
      return r.data;
    }
    return parsed as T;
  }
}

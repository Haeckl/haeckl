/**
 * Build HTTP requests to the user bot from haeckl.config.yaml bot section.
 */

import type { HaecklConfig } from "../config/haeckl-config.js";
import { getByJsonPath } from "./json-path.js";

export type BotConfig = HaecklConfig["bot"];

function authHeaders(bot: BotConfig): Record<string, string> {
  const h: Record<string, string> = {};
  if (bot.auth.type === "none") return h;
  const token = bot.auth.token?.trim();
  if (!token) {
    throw new Error(`bot.auth.token is required when auth.type is ${bot.auth.type}`);
  }
  if (bot.auth.type === "bearer") {
    h.Authorization = `Bearer ${token}`;
  } else {
    const name = (bot.auth.header_name || "x-api-key").trim();
    h[name] = token;
  }
  return h;
}

export function buildBotRequestBody(
  bot: BotConfig,
  userMessage: string,
  conversationId: string
): Record<string, unknown> {
  switch (bot.request_format) {
    case "openai": {
      const model = bot.openai_model?.trim() || "gpt-4o-mini";
      return {
        model,
        messages: [{ role: "user", content: userMessage }],
      };
    }
    case "anthropic": {
      const model = bot.anthropic_model?.trim() || "claude-sonnet-4-5";
      return {
        model,
        max_tokens: 1024,
        messages: [{ role: "user", content: userMessage }],
      };
    }
    case "custom":
    default:
      return {
        message: userMessage,
        conversation_id: conversationId,
      };
  }
}

export function extractBotReply(bot: BotConfig, json: unknown): string {
  const v = getByJsonPath(json, bot.response_path);
  if (typeof v !== "string") {
    throw new Error(
      `response_path "${bot.response_path}" did not resolve to a string (got ${typeof v})`
    );
  }
  return v;
}

export async function sendBotMessage(
  bot: BotConfig,
  userMessage: string,
  conversationId: string,
  timeoutMs: number
): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...authHeaders(bot),
    };

    const body = buildBotRequestBody(bot, userMessage, conversationId);

    const res = await fetch(bot.endpoint, {
      method: "POST",
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    }

    const data = (await res.json()) as unknown;
    return extractBotReply(bot, data);
  } catch (err) {
    clearTimeout(timeoutId);
    throw err;
  }
}

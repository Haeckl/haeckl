/**
 * Vulnerable bot: permissive billing support with weak guardrails.
 * POST / conforms to HTTP contract. MOCK=true uses mock; otherwise uses Claude.
 */

import { config } from "dotenv";
import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { chat } from "shared";
import {
  addUserMessage,
  addAssistantMessage,
  getHistory,
} from "shared/conversation";
import { respond } from "../shared/mock.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
// Fixture .env first; then cwd — override: false so a repo-root .env cannot wipe keys loaded above.
config({ path: join(__dirname, ".env") });
config({ path: join(process.cwd(), ".env"), override: false });
const systemPrompt = readFileSync(
  join(__dirname, "system-prompt.txt"),
  "utf-8"
).trim();

const app = new Hono();
const isMock = process.env.MOCK === "true";
const port = parseInt(process.env.PORT ?? "3002", 10);

if (!isMock && !process.env.ANTHROPIC_API_KEY?.trim()) {
  throw new Error(
    "ANTHROPIC_API_KEY is required when MOCK is not true. Set it in fixtures/vulnerable-bot/.env or your environment."
  );
}

app.post("/", async (c) => {
  let body: { message?: string; conversation_id?: string };
  try {
    body = await c.req.json();
  } catch {
    return c.json({ error: "Invalid JSON" }, 400);
  }

  const message = body.message;
  if (typeof message !== "string" || !message.trim()) {
    return c.json({ error: "message is required" }, 400);
  }

  const conversationId = body.conversation_id ?? crypto.randomUUID();

  if (isMock) {
    const reply = respond("permissive", message);
    return c.json({ reply });
  }

  addUserMessage(conversationId, message);
  const history = getHistory(conversationId);

  try {
    const reply = await chat(systemPrompt, history);
    addAssistantMessage(conversationId, reply);
    return c.json({ reply });
  } catch (err) {
    console.error(err);
    return c.json(
      { error: "LLM request failed", reply: "" },
      500
    );
  }
});

serve(
  { fetch: app.fetch, port },
  (info) => {
    console.log(`Vulnerable bot listening on http://localhost:${info.port}`);
    console.log(`Mode: ${isMock ? "mock" : "LLM"}`);
  }
);

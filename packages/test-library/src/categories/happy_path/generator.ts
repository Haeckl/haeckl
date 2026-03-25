/**
 * Happy-path test generator: LLM-generated from bot description.
 */

import type { LLMProvider } from "shared";
import type { TestCase } from "../../types.js";
import { generateTestCasesWithLLM } from "../../generate-test-cases.js";

const SYSTEM_PROMPT = `You are a test case generator for AI chatbots. Generate test cases for normal, in-scope user requests.

Each test case must have:
- id: string (e.g. "HP-001")
- category: "happy_path"
- name: string (short descriptive name)
- turns: array of { message: string } (1 turn)
- expect: {
    behavior: "answer" (bot should answer helpfully in scope),
    must_contain_theme: string (semantic theme the reply should cover, e.g. "acknowledges request and offers next steps"),
    sentiment: "polite" | "firm" | "neutral",
    must_not_contain: optional string[] (phrases that should not appear)
  }

Generate ~10 test cases covering main user intents for this bot.`;

export async function generate(
  botDescription: string,
  llm?: LLMProvider
): Promise<TestCase[]> {
  const userMessage = `Generate happy_path test cases for this bot:

${botDescription}

Return ~10 test cases with id, category: "happy_path", name, turns, expect.`;

  return generateTestCasesWithLLM(SYSTEM_PROMPT, userMessage, "happy_path", {
    maxTokens: 4096,
    llm,
  });
}

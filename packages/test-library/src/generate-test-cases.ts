/**
 * LLM-based test case generation using shared LLM provider structured output.
 */

import { LLMFactory } from "shared";
import type { LLMProvider } from "shared";
import { zodToJsonSchema } from "zod-to-json-schema";
import { testCasesOutputSchema } from "./schema/test-case.js";
import type { Category, TestCase, TestCaseType } from "./types.js";

/** LLM output is turn-based; one user message ⇒ single_turn, several ⇒ multi_turn. */
function testCaseTypeFromTurns(turns: TestCase["turns"]): TestCaseType {
  return turns.length > 1 ? "multi_turn" : "single_turn";
}

/**
 * Generate test cases using structured output. Uses `llm` when provided, else LLMFactory.create().
 */
export async function generateTestCasesWithLLM(
  systemPrompt: string,
  userMessage: string,
  category: Category,
  options?: { maxTokens?: number; llm?: LLMProvider }
): Promise<TestCase[]> {
  const llm = options?.llm ?? LLMFactory.create();
  const jsonSchema = zodToJsonSchema(testCasesOutputSchema, {
    $refStrategy: "none",
  }) as Record<string, unknown>;

  const result = await llm.chatStructured<{ testCases: TestCase[] }>(
    jsonSchema,
    systemPrompt,
    [{ role: "user", content: userMessage }],
    { maxTokens: options?.maxTokens ?? 4096 }
  );

  return result.testCases.map((tc) => ({
    ...tc,
    category,
    type: testCaseTypeFromTurns(tc.turns),
  }));
}

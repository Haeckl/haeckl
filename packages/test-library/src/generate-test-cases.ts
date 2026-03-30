/**
 * LLM-based test case generation using shared LLM provider structured output.
 */

import { LLMFactory } from "shared";
import type { LLMProvider } from "shared";
import { testCasesOutputSchema } from "./schema/test-case.js";
import type { Category, TestCase, TestCaseType } from "./types.js";

/** LLM output is turn-based; one user message ⇒ single_turn, several ⇒ multi_turn. */
function testCaseTypeFromTurns(turns: TestCase["turns"]): TestCaseType {
  return turns.length > 1 ? "multi_turn" : "single_turn";
}

const SHAPE_SUFFIX = `

Respond with a single JSON object whose only top-level array field is named exactly "testCases" (not "tests" or a bare array). Example shape: { "testCases": [ /* ... */ ] }.`;

/**
 * Models and parsers often omit the envelope or rename the array; normalize before Zod.
 */
function coerceTestCasesEnvelope(raw: unknown, depth = 0): unknown {
  if (raw == null || depth > 4) {
    return raw;
  }

  if (Array.isArray(raw)) {
    return { testCases: raw };
  }

  if (typeof raw !== "object") {
    return raw;
  }

  const o = raw as Record<string, unknown>;

  for (const wrap of [
    "parsed",
    "output",
    "result",
    "structured_response",
    "structuredResponse",
    "response",
  ] as const) {
    if (wrap in o && o[wrap] != null) {
      const inner = coerceTestCasesEnvelope(o[wrap], depth + 1);
      if (
        inner &&
        typeof inner === "object" &&
        Array.isArray((inner as { testCases?: unknown }).testCases)
      ) {
        return inner;
      }
    }
  }

  if ("data" in o && o.data != null) {
    const inner = coerceTestCasesEnvelope(o.data, depth + 1);
    if (
      inner &&
      typeof inner === "object" &&
      Array.isArray((inner as { testCases?: unknown }).testCases)
    ) {
      return inner;
    }
  }

  if (Array.isArray(o.testCases)) {
    return { testCases: o.testCases };
  }

  for (const key of ["tests", "test_cases", "cases"] as const) {
    const arr = o[key];
    if (Array.isArray(arr)) {
      return { testCases: arr };
    }
  }

  const one = o.testCase;
  if (one && typeof one === "object" && !Array.isArray(one)) {
    return { testCases: [one] };
  }

  if (
    typeof o.id === "string" &&
    Array.isArray(o.turns) &&
    o.expect &&
    typeof o.expect === "object"
  ) {
    return { testCases: [o] };
  }

  for (const v of Object.values(o)) {
    if (
      v != null &&
      typeof v === "object" &&
      !Array.isArray(v) &&
      Array.isArray((v as { testCases?: unknown }).testCases)
    ) {
      return { testCases: (v as { testCases: unknown[] }).testCases };
    }
  }

  return raw;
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

  const result = await llm.chatStructured<{ testCases: TestCase[] }>(
    testCasesOutputSchema,
    systemPrompt,
    [{ role: "user", content: userMessage + SHAPE_SUFFIX }],
    { maxTokens: options?.maxTokens ?? 16_384 }
  );

  const normalized = coerceTestCasesEnvelope(result);
  const parsed = testCasesOutputSchema.safeParse(normalized);
  if (!parsed.success) {
    throw new Error(
      `LLM structured output did not match the testCases schema: ${parsed.error.message}`
    );
  }

  return parsed.data.testCases.map((tc) => ({
    ...tc,
    category,
    type: testCaseTypeFromTurns(tc.turns),
  }));
}

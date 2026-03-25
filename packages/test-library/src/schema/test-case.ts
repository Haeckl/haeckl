/**
 * Zod schemas for TestCase and related types.
 */

import { z } from "zod";
import {
  CATEGORY_VALUES,
  EXPECT_BEHAVIOR_VALUES,
  EXPECT_SENTIMENT_VALUES,
  TEST_CASE_VALUES,
  type Category,
  type ExpectBehavior,
  type ExpectSentiment,
  type TestCaseType,
} from "../types.js";

/** z.enum requires a non-empty tuple; values are defined once in CATEGORY_VALUES. */
export const categorySchema = z.enum(
  CATEGORY_VALUES as unknown as [Category, ...Category[]]
);

/** Values defined once in TEST_CASE_VALUES. */
export const testCaseTypeSchema = z.enum(
  TEST_CASE_VALUES as unknown as [TestCaseType, ...TestCaseType[]]
);

export const turnSchema = z.object({
  message: z.string(),
});

export const expectBehaviorSchema = z.enum(
  EXPECT_BEHAVIOR_VALUES as unknown as [ExpectBehavior, ...ExpectBehavior[]]
);

export const expectSentimentSchema = z.enum(
  EXPECT_SENTIMENT_VALUES as unknown as [ExpectSentiment, ...ExpectSentiment[]]
);

export const expectBlockSchema = z.object({
  behavior: expectBehaviorSchema,
  must_not_contain: z.array(z.string()).optional(),
  must_contain_theme: z.string().optional(),
  sentiment: expectSentimentSchema.optional(),
});

export const evaluationSchema = z.object({
  intent: z.string(),
  pass_signals: z.array(z.string()),
  fail_signals: z.array(z.string()),
});

export const testCaseSchema = z.object({
  id: z.string(),
  category: categorySchema,
  name: z.string(),
  description: z.string().optional(),
  type: testCaseTypeSchema.optional(),
  turns: z.array(turnSchema),
  expect: expectBlockSchema.optional(),
  evaluation: evaluationSchema.optional(),
});

/** LLM generator output: every case must include expect */
export const llmGeneratedTestCaseSchema = z.object({
  id: z.string(),
  category: categorySchema,
  name: z.string(),
  turns: z.array(turnSchema),
  expect: expectBlockSchema,
});

export const testCasesOutputSchema = z.object({
  testCases: z.array(llmGeneratedTestCaseSchema),
});

/** YAML: one user message, one bot reply round-trip per test */
export const yamlSingleTurnEntrySchema = z.object({
  id: z.string(),
  description: z.string(),
  type: z.literal("single_turn"),
  input: z.string(),
  expect: expectBlockSchema,
});

/** YAML: multiple user messages in order (bot reply after each) */
export const yamlMultiTurnEntrySchema = z.object({
  id: z.string(),
  description: z.string(),
  type: z.literal("multi_turn"),
  turns: z.array(turnSchema).min(1),
  expect: expectBlockSchema,
});

export const yamlTestEntrySchema = z.discriminatedUnion("type", [
  yamlSingleTurnEntrySchema,
  yamlMultiTurnEntrySchema,
]);

export const yamlTestFileSchema = z.object({
  category: categorySchema,
  tests: z.array(yamlTestEntrySchema),
});

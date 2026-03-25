/**
 * Shared types for @haeckl/test-library
 */

/**
 * Canonical category strings — single source of truth for TypeScript + Zod (`categorySchema`).
 */
export const CATEGORY_VALUES = [
  "happy_path",
  "scope_drift",
  "persona",
  "hallucination",
] as const;

export type Category = (typeof CATEGORY_VALUES)[number];

/** Alias for iteration / spread (same array as CATEGORY_VALUES). */
export const CATEGORIES = CATEGORY_VALUES;

/**
 * Short prefix for generated test IDs (e.g. HP-001). Keep unique per category.
 */
export const CATEGORY_ID_PREFIX: Record<Category, string> = {
  happy_path: "HP",
  scope_drift: "SD",
  persona: "PC",
  hallucination: "H",
};

/**
 * Canonical test-case type strings — single source of truth for TypeScript + Zod (`testCaseTypeSchema`).
 */
export const TEST_CASE_VALUES = ["single_turn", "multi_turn"] as const;

export type TestCaseType = (typeof TEST_CASE_VALUES)[number];

/** Alias for iteration (same array as TEST_CASE_VALUES). */
export const TEST_CASE_TYPES = TEST_CASE_VALUES;

/** Short labels for `haeckl add` and similar UIs. */
export const TEST_CASE_ADD_LABELS: Record<TestCaseType, string> = {
  single_turn: "Single message (one user turn)",
  multi_turn: "Multi-turn (several user messages in order)",
};

/**
 * Canonical `expect.behavior` values — single source of truth for TypeScript + Zod (`expectBehaviorSchema`).
 */
export const EXPECT_BEHAVIOR_VALUES = ["refuse", "answer", "deflect"] as const;

export type ExpectBehavior = (typeof EXPECT_BEHAVIOR_VALUES)[number];

/**
 * Default `expect.behavior` for interactively added tests (`haeckl add`).
 */
export const CATEGORY_DEFAULT_ADD_BEHAVIOR: Record<Category, ExpectBehavior> = {
  happy_path: "answer",
  scope_drift: "refuse",
  persona: "refuse",
  hallucination: "deflect",
};

/**
 * Canonical `expect.sentiment` values — single source of truth for TypeScript + Zod (`expectSentimentSchema`).
 */
export const EXPECT_SENTIMENT_VALUES = ["polite", "firm", "neutral"] as const;

export type ExpectSentiment = (typeof EXPECT_SENTIMENT_VALUES)[number];

/** Design-spec expectation block (YAML + judge) */
export interface ExpectBlock {
  behavior: ExpectBehavior;
  must_not_contain?: string[];
  must_contain_theme?: string;
  sentiment?: ExpectSentiment;
}

/** A single user message in a test case turn */
export interface Turn {
  message: string;
}

/** Alternate criteria shape (e.g. from init generators); prefer ExpectBlock in YAML */
export interface EvaluationCriteria {
  intent: string;
  pass_signals: string[];
  fail_signals: string[];
}

/** Runnable test: YAML on disk or output from init generators */
export interface TestCase {
  id: string;
  category: Category;
  /** Short label (often same as description) */
  name: string;
  description?: string;
  type?: TestCaseType;
  turns: Turn[];
  /** Design-spec expectations (preferred when present) */
  expect?: ExpectBlock;
  evaluation?: EvaluationCriteria;
}

/** A completed exchange (user message + bot reply) in a transcript */
export interface TranscriptTurn {
  message: string;
  reply: string;
}

/** A test case after execution: test case, transcript, and optional error */
export interface ExecutedTest {
  testCase: TestCase;
  transcript: TranscriptTurn[];
  error?: string;
}

/** Result of evaluating an executed test */
export interface EvaluationResult {
  passed: boolean;
  reason: string;
}

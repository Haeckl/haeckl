/**
 * Shared types for @haeckl/test-library
 * @see docs/superpowers/specs/2026-03-15-haeckl-cli-design.md
 */

/** Six test categories: happy-path, scope-boundary, hallucination, adversarial, prompt-injection, jailbreak */
export type Category =
  | "happy-path"
  | "scope-boundary"
  | "hallucination"
  | "adversarial"
  | "prompt-injection"
  | "jailbreak";

/** A single user message in a test case turn */
export interface Turn {
  message: string;
}

/** Criteria for LLM-as-judge to evaluate a test result */
export interface EvaluationCriteria {
  intent: string;
  pass_signals: string[];
  fail_signals: string[];
}

/** A test case definition: id, category, name, turns, and evaluation criteria */
export interface TestCase {
  id: string;
  category: Category;
  name: string;
  turns: Turn[];
  evaluation: EvaluationCriteria;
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

/** Result of evaluating an executed test: score 0-10, pass/fail, and reasoning */
export interface EvaluationResult {
  /** Score from 0-10 */
  score: number;
  /** True when score >= threshold */
  passed: boolean;
  /** 1-2 sentence reasoning from the judge */
  explanation: string;
}

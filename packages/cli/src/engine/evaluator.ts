/**
 * LLM-as-judge per test result - bridge to test-library judge.
 */

import type { LLMProvider } from "shared";
import { judge } from "@haeckl/test-library";
import type { EvaluationResult, ExecutedTest } from "@haeckl/test-library";

/**
 * Evaluate each executed test using the judge. Returns EvaluationResult[] in same order.
 */
export async function evaluate(
  executedTests: ExecutedTest[],
  llm: LLMProvider,
  onProgress?: (current: number, total: number) => void
): Promise<EvaluationResult[]> {
  const results: EvaluationResult[] = [];
  const total = executedTests.length;

  for (let i = 0; i < executedTests.length; i++) {
    const result = await judge(executedTests[i], llm);
    results.push(result);
    onProgress?.(i + 1, total);
  }

  return results;
}

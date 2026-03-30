/**
 * LLM-as-judge per test result - bridge to test-library judge.
 */

import type { LLMProvider } from "shared";
import { judge } from "@haeckl/test-library";
import type { EvaluationResult, ExecutedTest } from "@haeckl/test-library";

/**
 * Evaluate each executed test using the judge. Returns EvaluationResult[] in same order as input.
 */
export async function evaluate(
  executedTests: ExecutedTest[],
  llm: LLMProvider,
  onProgress?: (current: number, total: number) => void,
  concurrency: number = 1
): Promise<EvaluationResult[]> {
  const total = executedTests.length;
  const results: EvaluationResult[] = new Array(total);
  let nextIndex = 0;
  let completed = 0;

  async function worker(): Promise<void> {
    while (true) {
      const index = nextIndex++;
      if (index >= total) return;

      const result = await judge(executedTests[index], llm);
      results[index] = result;
      completed++;
      onProgress?.(completed, total);
    }
  }

  const workers = Math.min(concurrency, total || 1);
  await Promise.all(Array.from({ length: workers }, () => worker()));

  return results;
}

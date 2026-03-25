/**
 * JSON output mode - writes structured results to stdout.
 */

import type { ExecutedTest, EvaluationResult } from "@haeckl/test-library";

export interface PipelineResult {
  metadata: {
    url: string;
    timestamp: string;
    /** Pass rate between 0 and 1 below which the run fails */
    failThreshold: number;
    categories: string[];
    version?: string;
  };
  results: Array<{
    testCase: ExecutedTest["testCase"];
    transcript: ExecutedTest["transcript"];
    error?: string;
    evaluation: EvaluationResult;
  }>;
  summary: {
    total: number;
    passed: number;
    failed: number;
    errors: number;
    /** passed / (passed + failed), 0 if none evaluated */
    passRate: number;
    perCategory: Record<
      string,
      { passed: number; failed: number; total: number }
    >;
    /** true if passRate >= failThreshold and at least one test evaluated */
    meetsThreshold: boolean;
  };
}

/**
 * Output pipeline result as JSON to stdout.
 */
export function outputJson(result: PipelineResult): void {
  console.log(JSON.stringify(result, null, 2));
}

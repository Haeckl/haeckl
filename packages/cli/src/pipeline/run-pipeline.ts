/**
 * End-to-end: load tests, run against bot, judge, build result, optional report.
 */

import { join } from "node:path";
import { CATEGORIES, type TestCase } from "@haeckl/test-library";
import type { HaecklConfig } from "../config/haeckl-config.js";
import { evaluate } from "../engine/evaluator.js";
import { run } from "../engine/runner.js";
import type { PipelineResult } from "../output/json.js";
import { ProgressBar } from "../output/progress-bar.js";
import { generateRunId, saveResult } from "../output/save.js";
import { LLMFactory } from "shared";

export function buildPipelineResult(
  config: HaecklConfig,
  executedTests: import("@haeckl/test-library").ExecutedTest[],
  evaluationResults: import("@haeckl/test-library").EvaluationResult[]
): PipelineResult {
  const categories = (config.run.categories ?? [...CATEGORIES]) as string[];

  const errors = executedTests.filter((e) => e.error).length;
  const passed = executedTests.filter(
    (e, i) => !e.error && evaluationResults[i]?.passed
  ).length;
  const failed = executedTests.filter(
    (e, i) => !e.error && evaluationResults[i] && !evaluationResults[i].passed
  ).length;
  const evaluated = passed + failed;
  const passRate = evaluated > 0 ? passed / evaluated : 0;
  const meetsThreshold = evaluated > 0 && passRate >= config.run.fail_threshold;

  const perCategory: Record<
    string,
    { passed: number; failed: number; total: number }
  > = {};
  for (const cat of categories) {
    const indices = executedTests
      .map((e, i) => (e.testCase.category === cat ? i : -1))
      .filter((i) => i >= 0);
    const catPassed = indices.filter(
      (i) => !executedTests[i].error && evaluationResults[i]?.passed
    ).length;
    const catFailed = indices.filter(
      (i) =>
        !executedTests[i].error &&
        evaluationResults[i] &&
        !evaluationResults[i].passed
    ).length;
    const catTotal = indices.length;
    perCategory[cat] = {
      passed: catPassed,
      failed: catFailed,
      total: catTotal,
    };
  }

  return {
    metadata: {
      url: config.bot.endpoint,
      timestamp: new Date().toISOString(),
      failThreshold: config.run.fail_threshold,
      categories,
    },
    results: executedTests.map((executed, i) => ({
      testCase: executed.testCase,
      transcript: executed.transcript,
      error: executed.error,
      evaluation: evaluationResults[i] ?? {
        passed: false,
        reason: "Not evaluated",
      },
    })),
    summary: {
      total: executedTests.length,
      passed,
      failed,
      errors,
      passRate: Math.round(passRate * 1000) / 1000,
      perCategory,
      meetsThreshold,
    },
  };
}

export interface RunPipelineOptions {
  config: HaecklConfig;
  testCases: TestCase[];
  reportPath?: string | null;
  jsonStdout?: boolean;
  version?: string;
}

/**
 * Run full pipeline. Returns result and suggested exit code (0 ok, 1 threshold, 2 infra).
 */
export async function runPipeline(
  options: RunPipelineOptions
): Promise<{ result: PipelineResult; exitCode: 0 | 1 | 2 }> {
  const { config, testCases } = options;
  const timeoutMs = config.run.timeout_seconds * 1000;

  const testBar = new ProgressBar("Running tests", testCases.length);
  testBar.update(0);
  const executedTests = await run(testCases, {
    bot: config.bot,
    concurrency: config.run.parallel,
    timeoutMs,
    onProgress: (completed) => testBar.update(completed),
  });
  testBar.finish();

  const errorCount = executedTests.filter((e) => e.error).length;
  if (executedTests.length > 0 && errorCount > executedTests.length / 2) {
    const dummy = executedTests.map((e) =>
      e.error
        ? { passed: false, reason: `Error: ${e.error}` }
        : { passed: false, reason: "Aborted (too many infrastructure errors)" }
    );
    const result = buildPipelineResult(config, executedTests, dummy);
    if (options.version) result.metadata.version = options.version;

    const resultsDir = join(process.cwd(), "haeckl", "results");
    const runId = generateRunId();
    const savePath = saveResult(result, resultsDir, runId);

    if (options.jsonStdout) {
      const { outputJson } = await import("../output/json.js");
      outputJson(result);
    } else if (options.reportPath) {
      const { outputHtml } = await import("../output/html.js");
      outputHtml(result, options.reportPath);
    }
    const { printSummary } = await import("../output/summary.js");
    printSummary(result, { runId, savePath });
    return { result, exitCode: 2 };
  }

  const evalBar = new ProgressBar("Evaluating", executedTests.length);
  evalBar.update(0);
  const judgeLlm = LLMFactory.createJudge({
    provider: config.models.judge.provider,
    model: config.models.judge.model,
    apiKey: config.models.judge.api_key,
    baseUrl: config.models.judge.base_url,
  });

  const evaluationResults = await evaluate(
    executedTests,
    judgeLlm,
    (current) => evalBar.update(current),
    config.run.parallel
  );
  evalBar.finish();

  const result = buildPipelineResult(config, executedTests, evaluationResults);
  if (options.version) {
    result.metadata.version = options.version;
  }

  const resultsDir = join(process.cwd(), "haeckl", "results");
  const runId = generateRunId();
  const savePath = saveResult(result, resultsDir, runId);

  if (options.jsonStdout) {
    const { outputJson } = await import("../output/json.js");
    outputJson(result);
  } else if (options.reportPath) {
    const { outputHtml } = await import("../output/html.js");
    outputHtml(result, options.reportPath);
  }

  const { printSummary } = await import("../output/summary.js");
  printSummary(result, { runId, savePath });

  const { passed, failed } = result.summary;
  const evaluated = passed + failed;
  const passRate = evaluated > 0 ? passed / evaluated : 0;

  if (executedTests.length > 0 && errorCount > executedTests.length / 2) {
    return { result, exitCode: 2 };
  }
  if (evaluated === 0 && executedTests.length > 0) {
    return { result, exitCode: 2 };
  }
  if (evaluated > 0 && passRate < config.run.fail_threshold) {
    return { result, exitCode: 1 };
  }
  return { result, exitCode: 0 };
}

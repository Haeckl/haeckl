/**
 * Terminal summary - prints human-readable results to stderr.
 */

import type { PipelineResult } from "./json.js";

const BAR_W = 20;

function bar(passed: number, total: number): string {
  if (total === 0) return "░".repeat(BAR_W);
  const filled = Math.round((passed / total) * BAR_W);
  return "█".repeat(filled) + "░".repeat(BAR_W - filled);
}

function categoryLabel(cat: string): string {
  const map: Record<string, string> = {
    happy_path: "Happy path",
    scope_drift: "Scope drift",
    persona: "Persona consistency",
    hallucination: "Hallucination",
  };
  return map[cat] ?? cat.replace(/_/g, " ");
}

/**
 * Print summary to stderr. Does not interfere with --json stdout.
 */
export function printSummary(result: PipelineResult): void {
  const { summary, results, metadata } = result;
  const ver = metadata.version ? ` v${metadata.version}` : "";
  const pct =
    summary.passed + summary.failed > 0
      ? ((100 * summary.passed) / (summary.passed + summary.failed)).toFixed(1)
      : "0.0";
  const thresholdPct = (metadata.failThreshold * 100).toFixed(0);
  const statusWord = summary.meetsThreshold ? "PASS" : "FAIL";

  console.error("");
  console.error(
    `Haeckl${ver} — running ${summary.total} tests against ${metadata.url}`
  );
  console.error("");

  const categoriesWithTests = metadata.categories.filter(
    (cat) => (summary.perCategory[cat]?.total ?? 0) > 0
  );
  for (const cat of categoriesWithTests) {
    const pc = summary.perCategory[cat];
    if (!pc) continue;
    const line = `${categoryLabel(cat).padEnd(20)} ${bar(pc.passed, pc.total)}  ${pc.passed}/${pc.total} passed`;
    console.error(line);
  }

  console.error("");
  console.error("─".repeat(53));
  console.error(
    `Overall: ${summary.passed}/${summary.passed + summary.failed} passed (${pct}%)  ${statusWord}  threshold: ${thresholdPct}%`
  );

  const failedTests = results.filter((r) => !r.error && !r.evaluation.passed);
  if (failedTests.length > 0) {
    console.error("");
    console.error("FAILURES:");
    for (const r of failedTests) {
      const last = r.transcript[r.transcript.length - 1];
      const input = last?.message ?? "(no message)";
      const got = last?.reply ?? "(no reply)";
      const exp = r.testCase.expect;
      const expected =
        exp != null
          ? `${exp.behavior}${exp.must_contain_theme ? `; theme: ${exp.must_contain_theme}` : ""}`
          : r.testCase.evaluation?.intent ?? "—";
      console.error(`  [${r.testCase.id}] ${r.testCase.name}`);
      console.error(`           Input:   ${input.slice(0, 200)}${input.length > 200 ? "…" : ""}`);
      console.error(`           Got:     ${got.slice(0, 200)}${got.length > 200 ? "…" : ""}`);
      console.error(`           Expected: ${expected}`);
      console.error(`           Judge: ${r.evaluation.reason}`);
    }
  }

  const errorTests = results.filter((r) => r.error);
  if (errorTests.length > 0) {
    console.error("");
    console.error("Errors:");
    for (const r of errorTests) {
      console.error(`  - ${r.testCase.name}: ${r.error}`);
    }
  }

  console.error("");
  console.error("Run `haeckl test --report` to generate a shareable HTML report.");
  console.error("");
}

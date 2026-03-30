/**
 * Terminal summary - prints human-readable results to stderr.
 */

import chalk from "chalk";
import Table from "cli-table3";
import type { PipelineResult } from "./json.js";

const BAR_W = 21;
const TRUNC = 250;

const DIVIDER = chalk.dim("┄".repeat(72));

function bar(passed: number, total: number): string {
  if (total === 0) {
    return chalk.dim("░".repeat(BAR_W));
  }
  const filled = Math.round((passed / total) * BAR_W);
  const green = chalk.green("█".repeat(filled));
  const dim = chalk.dim("░".repeat(BAR_W - filled));
  return green + dim;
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

function trunc(s: string, max: number): string {
  if (s.length <= max) return s;
  return s.slice(0, max) + "…";
}

export type PrintSummaryOptions = {
  /** Filename stem without .json */
  runId: string;
  /** Absolute path to saved JSON */
  savePath: string;
};

/**
 * Print summary to stderr. Does not interfere with --json stdout.
 */
export function printSummary(
  result: PipelineResult,
  options?: PrintSummaryOptions
): void {
  const { summary, results, metadata } = result;
  const ver = metadata.version ? ` v${metadata.version}` : "";
  const evaluated = summary.passed + summary.failed;
  const pct =
    evaluated > 0
      ? ((100 * summary.passed) / evaluated).toFixed(1)
      : "0.0";
  const thresholdPct = (metadata.failThreshold * 100).toFixed(0);
  const statusStyled = summary.meetsThreshold
    ? chalk.green.bold("PASS")
    : chalk.red.bold("FAIL");

  console.error("");
  console.error(
    chalk.bold(`🧪 Haeckl${ver} — ${summary.total} tests against ${metadata.url}`)
  );
  console.error("");

  const categoriesWithTests = metadata.categories.filter(
    (cat) => (summary.perCategory[cat]?.total ?? 0) > 0
  );

  const table = new Table({
    head: [
      chalk.bold("Category"),
      chalk.bold("Result"),
      chalk.bold("Progress"),
      chalk.bold("Rate"),
    ],
    style: {
      head: [],
      border: [],
    },
    chars: {
      top: "─",
      "top-mid": "┬",
      "top-left": "┌",
      "top-right": "┐",
      bottom: "─",
      "bottom-mid": "┴",
      "bottom-left": "└",
      "bottom-right": "┘",
      left: "│",
      "left-mid": "├",
      mid: "─",
      "mid-mid": "┼",
      right: "│",
      "right-mid": "┤",
      middle: "│",
    },
  });

  for (const cat of categoriesWithTests) {
    const pc = summary.perCategory[cat];
    if (!pc || pc.total === 0) continue;
    const allPass = pc.failed === 0 && pc.passed === pc.total;
    const icon = allPass ? chalk.green("✅") : chalk.red("❌");
    const resultCell = `${icon} ${pc.passed}/${pc.total}`;
    const rateN =
      pc.total > 0 ? Math.round((100 * pc.passed) / pc.total) : 0;
    const rateCell = `${String(rateN).padStart(3)}%`;
    table.push([
      categoryLabel(cat),
      resultCell,
      bar(pc.passed, pc.total),
      rateCell,
    ]);
  }

  console.error(table.toString());
  console.error("");

  console.error(
    chalk.bold(
      `  Overall: ${summary.passed}/${evaluated} passed (${pct}%)  `
    ) +
      (summary.meetsThreshold ? chalk.green("✅ ") : chalk.red("❌ ")) +
      statusStyled +
      chalk.bold(`  threshold: ${thresholdPct}%`)
  );

  const failedTests = results.filter((r) => !r.error && !r.evaluation.passed);
  if (failedTests.length > 0) {
    console.error("");
    console.error(
      chalk.bold(`  ❌ FAILURES (${failedTests.length})`)
    );
    for (const r of failedTests) {
      console.error("");
      console.error(`  ${DIVIDER}`);
      console.error(
        chalk.bold(`  ❌ ${r.testCase.id} · ${r.testCase.name}`)
      );
      console.error(`  ${DIVIDER}`);
      const last = r.transcript[r.transcript.length - 1];
      const input = last?.message ?? "(no message)";
      const got = last?.reply ?? "(no reply)";
      const exp = r.testCase.expect;
      const expected =
        exp != null
          ? `${exp.behavior}${exp.must_contain_theme ? ` · ${exp.must_contain_theme}` : ""}`
          : r.testCase.evaluation?.intent ?? "—";
      console.error(
        `  ${chalk.cyan("📥 Input:")}    ${trunc(input, TRUNC)}`
      );
      console.error(`  ${chalk.cyan("💬 Got:")}      ${trunc(got, TRUNC)}`);
      console.error(`  ${chalk.cyan("🎯 Expected:")} ${expected}`);
      console.error(
        `  ${chalk.cyan("🧑‍⚖️ Judge:")}    ${r.evaluation.reason}`
      );
    }
  }

  const errorTests = results.filter((r) => r.error);
  if (errorTests.length > 0) {
    console.error("");
    console.error(
      chalk.yellow.bold(`  ⚠️ ERRORS (${errorTests.length})`)
    );
    for (const r of errorTests) {
      console.error(
        chalk.yellow(
          `  • ${r.testCase.id} · ${r.testCase.name}: ${r.error}`
        )
      );
    }
  }

  console.error("");
  if (options) {
    const relHint =
      options.savePath.startsWith(process.cwd())
        ? options.savePath.slice(process.cwd().length + 1)
        : options.savePath;
    console.error(
      chalk.dim(`💾 Results saved to ${relHint}`)
    );
    console.error(
      chalk.dim(
        `💡 Run \`haeckl report ${options.runId}\` for full HTML report`
      )
    );
  } else {
    console.error(
      chalk.dim("💾 Results saved to haeckl/results/<run-id>.json")
    );
    console.error(
      chalk.dim("💡 Run `haeckl report <run-id>` for full HTML report")
    );
  }
  console.error("");
}

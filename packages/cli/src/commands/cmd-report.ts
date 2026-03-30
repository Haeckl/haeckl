/**
 * `haeckl report` — HTML from a saved pipeline JSON (no LLM).
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { PipelineResult } from "../output/json.js";
import { outputHtml } from "../output/html.js";

export async function runReportCommand(
  runIdArg: string | undefined,
  options: { output?: string }
): Promise<void> {
  const resultsDir = join(process.cwd(), "haeckl", "results");
  if (!existsSync(resultsDir)) {
    console.error("No saved results found. Run `haeckl test` first.");
    process.exit(1);
  }

  let runId = runIdArg?.trim() || undefined;
  if (!runId) {
    const files = readdirSync(resultsDir).filter((f) => f.endsWith(".json"));
    if (files.length === 0) {
      console.error(
        "No result JSON files in haeckl/results/. Run `haeckl test` first."
      );
      process.exit(1);
    }
    files.sort((a, b) => b.localeCompare(a));
    runId = files[0]!.replace(/\.json$/i, "");
  }

  const jsonPath = join(resultsDir, `${runId}.json`);
  if (!existsSync(jsonPath)) {
    console.error(`No saved result for run id "${runId}".`);
    process.exit(1);
  }

  const raw = readFileSync(jsonPath, "utf8");
  const result = JSON.parse(raw) as PipelineResult;

  const outputPath =
    options.output?.trim() ||
    join(process.cwd(), `haeckl-report-${runId}.html`);

  outputHtml(result, outputPath);
  console.error(`Wrote HTML report to ${outputPath}`);
}

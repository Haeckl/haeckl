/**
 * Persist pipeline results as JSON under haeckl/results/.
 */

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { PipelineResult } from "./json.js";

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Timestamp for filenames: YYYY-MM-DDThh-mm-ss (hyphens, no colons).
 */
export function generateRunId(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}-${pad2(d.getMinutes())}-${pad2(d.getSeconds())}`;
}

/**
 * Writes formatted JSON to `{resultsDir}/{runId}.json`. Creates `resultsDir` if needed.
 * @returns Absolute path to the written file.
 */
export function saveResult(
  result: PipelineResult,
  resultsDir: string,
  runId: string
): string {
  mkdirSync(resultsDir, { recursive: true });
  const filePath = join(resultsDir, `${runId}.json`);
  writeFileSync(filePath, JSON.stringify(result, null, 2), "utf8");
  return filePath;
}

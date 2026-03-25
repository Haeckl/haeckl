/**
 * HTML report generation - reads template, injects data, writes to file.
 */

import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import type { PipelineResult } from "./json.js";

const __dirname = dirname(fileURLToPath(import.meta.url));

/**
 * Write pipeline result as self-contained HTML to the given path.
 * Reads template from template.html, injects DATA, writes to outputPath.
 */
export function outputHtml(result: PipelineResult, outputPath: string): void {
  const templatePath = join(__dirname, "template.html");
  let template = readFileSync(templatePath, "utf-8");
  const dataJson = JSON.stringify(result);
  template = template.replace("__DATA_PLACEHOLDER__", dataJson);
  writeFileSync(outputPath, template, "utf-8");
}

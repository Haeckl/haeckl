/**
 * `haeckl test` — load config and YAML tests from haeckl/tests/
 */

import { join } from "node:path";
import {
  filterByCategories,
  loadYamlTestsFromDir,
} from "@haeckl/test-library";
import { loadHaecklConfig } from "../config/haeckl-config.js";
import { checkUrlReachable } from "../cli.js";
import { runPipeline } from "../pipeline/run-pipeline.js";
import { getCliVersion } from "../util/pkg-version.js";

export async function runTestCommand(options: {
  config?: string;
  report?: boolean;
  json?: boolean;
}): Promise<void> {
  const config = await loadHaecklConfig(options.config);
  await checkUrlReachable(config.bot.endpoint);

  const testsDir = join(process.cwd(), "haeckl", "tests");
  let tests = await loadYamlTestsFromDir(testsDir);
  tests = filterByCategories(tests, config.run.categories);

  if (tests.length === 0) {
    console.error(
      "No tests found. Run `haeckl init` or add YAML files under haeckl/tests/."
    );
    process.exit(2);
  }

  const reportPath =
    options.json
      ? null
      : options.report
        ? join(process.cwd(), "haeckl-report.html")
        : null;

  const { exitCode } = await runPipeline({
    config,
    testCases: tests,
    reportPath,
    jsonStdout: Boolean(options.json),
    version: getCliVersion(),
  });

  process.exit(exitCode);
}

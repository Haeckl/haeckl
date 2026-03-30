#!/usr/bin/env node

import { config } from "dotenv";
config();

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Command } from "commander";

const pkgPath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../package.json"
);
const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as { version: string };

const program = new Command();
program
  .name("haeckl")
  .description("Behavioral regression testing for AI chatbots")
  .version(pkg.version);

program
  .command("init")
  .description("Interactive setup: haeckl.config.yaml, .env, and YAML test suites")
  .action(async () => {
    const { runInitCommand } = await import("./commands/cmd-init.js");
    await runInitCommand();
  });

program
  .command("test")
  .description("Run tests from haeckl/tests/*.yaml using haeckl.config.yaml")
  .option("--report", "Write haeckl-report.html in the current directory")
  .option("--json", "Print JSON results to stdout")
  .option("-c, --config <path>", "Path to haeckl.config.yaml")
  .action(async (opts: { report?: boolean; json?: boolean; config?: string }) => {
    const { runTestCommand } = await import("./commands/cmd-test.js");
    await runTestCommand(opts);
  });

program
  .command("report")
  .description("Generate HTML report from a saved test run (no API calls)")
  .argument("[run_id]", "Saved run id (filename without .json); default: latest")
  .option("-o, --output <path>", "Output HTML file path")
  .action(
    async (
      runId: string | undefined,
      opts: { output?: string }
    ) => {
      const { runReportCommand } = await import("./commands/cmd-report.js");
      await runReportCommand(runId, opts);
    }
  );

program
  .command("add")
  .description("Append a custom test to a category YAML file")
  .action(async () => {
    const { runAddCommand } = await import("./commands/cmd-add.js");
    await runAddCommand();
  });

program.showHelpAfterError();

const argv = process.argv.slice(2);
if (argv.length === 0) {
  program.outputHelp();
  process.exit(0);
}

await program.parseAsync(process.argv).catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(msg);
  process.exit(msg.includes("API_KEY") || msg.includes("unreachable") ? 2 : 1);
});

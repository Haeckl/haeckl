/**
 * `haeckl add` — append one YAML test via interactive prompts.
 */

import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { input, select } from "@inquirer/prompts";
import { parse as parseYaml, stringify } from "yaml";
import {
  CATEGORIES,
  CATEGORY_DEFAULT_ADD_BEHAVIOR,
  CATEGORY_ID_PREFIX,
  type Category,
  TEST_CASE_TYPES,
  TEST_CASE_ADD_LABELS,
  type TestCaseType,
  yamlTestFileSchema,
} from "@haeckl/test-library";
import { loadHaecklConfig } from "../config/haeckl-config.js";
import { categoryToRelativePath } from "../init/write-yaml-suite.js";

export async function runAddCommand(): Promise<void> {
  await loadHaecklConfig();

  const scenario = await input({
    message: "Describe a scenario your bot should handle:",
    validate: (v) => (v.trim() ? true : "Required"),
  });

  const expectation = await input({
    message: "What should the bot do?",
    validate: (v) => (v.trim() ? true : "Required"),
  });

  const category = await select<Category>({
    message: "Which category does this belong to?",
    choices: CATEGORIES.map((c) => ({ value: c, name: c })),
  });

  const testType = await select<TestCaseType>({
    message: "Test shape?",
    choices: TEST_CASE_TYPES.map((t) => ({
      value: t,
      name: TEST_CASE_ADD_LABELS[t],
    })),
  });

  if (testType === "multi_turn") {
    console.error(
      "Multi-turn tests are not supported by `haeckl add` yet. Add them by editing the YAML file directly."
    );
    process.exit(2);
  }

  const idPrefix = CATEGORY_ID_PREFIX[category];

  const relPath = categoryToRelativePath(category);
  const absPath = join(process.cwd(), relPath);
  let file: unknown;
  try {
    const text = await readFile(absPath, "utf8");
    file = parseYaml(text);
  } catch {
    console.error(`Missing ${relPath}. Run \`haeckl init\` first.`);
    process.exit(2);
  }

  const parsed = yamlTestFileSchema.safeParse(file);
  if (!parsed.success) {
    console.error(`Invalid YAML in ${relPath}`);
    process.exit(2);
  }

  const tests = parsed.data.tests;
  const nextNum =
    tests.reduce((max, t) => {
      const m = t.id.match(/(\d+)/);
      const n = m ? parseInt(m[1], 10) : 0;
      return Math.max(max, n);
    }, 0) + 1;
  const id = `${idPrefix}-${String(nextNum).padStart(3, "0")}`;

  const behavior = CATEGORY_DEFAULT_ADD_BEHAVIOR[category];

  const userMessage = await input({
    message: "Exact user message to send (default: scenario text)",
    default: scenario.trim(),
  });

  tests.push({
    id,
    description: scenario.trim(),
    type: "single_turn",
    input: userMessage.trim(),
    expect: {
      behavior,
      must_contain_theme: expectation.trim(),
      sentiment: "polite",
    },
  });

  const out = stringify({ category, tests });
  await writeFile(absPath, out, "utf8");
  console.error(`✓ Generated test ${id} and appended to ${relPath}`);
  console.error("  Review and edit the test before committing.\n");
}

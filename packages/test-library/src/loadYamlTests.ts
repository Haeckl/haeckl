/**
 * Load behavioral test definitions from haeckl/tests/*.yaml
 */

import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import type { Category, TestCase } from "./types.js";
import { yamlTestFileSchema } from "./schema/test-case.js";

/** Map YAML file rows to internal TestCase (single_turn or multi_turn). */
export function yamlFileToTestCases(
  raw: unknown,
  sourcePath: string
): TestCase[] {
  const parsed = yamlTestFileSchema.safeParse(raw);
  if (!parsed.success) {
    const msg = parsed.error.issues.map((e) => e.message).join("; ");
    throw new Error(`Invalid test file ${sourcePath}: ${msg}`);
  }
  const { category, tests } = parsed.data;
  return tests.map((t) => {
    if (t.type === "single_turn") {
      return {
        id: t.id,
        category,
        name: t.description,
        description: t.description,
        type: "single_turn" as const,
        turns: [{ message: t.input }],
        expect: t.expect,
      };
    }
    return {
      id: t.id,
      category,
      name: t.description,
      description: t.description,
      type: "multi_turn" as const,
      turns: t.turns,
      expect: t.expect,
    };
  });
}

/**
 * Load all *.yaml from directory. Returns flat TestCase[] with category from each file.
 */
export async function loadYamlTestsFromDir(dir: string): Promise<TestCase[]> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch (e) {
    throw new Error(
      `Cannot read tests directory ${dir}: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  const yamlFiles = names.filter((n) => n.endsWith(".yaml") || n.endsWith(".yml"));
  const all: TestCase[] = [];
  for (const file of yamlFiles) {
    const path = join(dir, file);
    const text = await readFile(path, "utf8");
    let doc: unknown;
    try {
      doc = parseYaml(text);
    } catch (err) {
      throw new Error(
        `YAML parse error in ${path}: ${err instanceof Error ? err.message : String(err)}`
      );
    }
    all.push(...yamlFileToTestCases(doc, path));
  }
  return all;
}

/** Filter test cases by category list (if provided). */
export function filterByCategories(
  tests: TestCase[],
  categories: Category[] | undefined
): TestCase[] {
  if (!categories || categories.length === 0) return tests;
  const set = new Set(categories);
  return tests.filter((t) => set.has(t.category));
}

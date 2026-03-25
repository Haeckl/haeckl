/**
 * Serialize generated test cases to YAML file content.
 */

import { stringify } from "yaml";
import type { Category, TestCase } from "@haeckl/test-library";

const FILE_STEM: Record<Category, string> = {
  happy_path: "happy_path",
  scope_drift: "scope_drift",
  persona: "persona",
  hallucination: "hallucination",
};

export function categoryToRelativePath(category: Category): string {
  return `haeckl/tests/${FILE_STEM[category]}.yaml`;
}

export function serializeCategoryFile(
  category: Category,
  tests: TestCase[]
): string {
  const testsOut = tests.map((tc) => {
    const exp = tc.expect;
    if (!exp) {
      throw new Error(`Test ${tc.id} missing expect block`);
    }
    return {
      id: tc.id,
      description: tc.description ?? tc.name,
      type: "single_turn" as const,
      input: tc.turns[0]?.message ?? "",
      expect: exp,
    };
  });
  return stringify({ category, tests: testsOut });
}

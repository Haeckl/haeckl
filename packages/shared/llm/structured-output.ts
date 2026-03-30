/**
 * Helpers for LangChain `withStructuredOutput(..., { includeRaw: true })` results.
 */

import type { BaseMessage } from "@langchain/core/messages";

export function structuredParsedOrThrow<T>(
  providerLabel: string,
  out: { raw: BaseMessage; parsed: T | null }
): T {
  if (out.parsed !== null) {
    return out.parsed;
  }
  throw new Error(
    `${providerLabel}: structured output did not match the schema (parsed is null).`
  );
}

/**
 * Registry of LLM providers offered during `haeckl init`.
 * Add a new entry here to extend the wizard; credentials and defaults stay colocated.
 */

import type { JudgeProviderName } from "shared";

export type InitLlmRole = "judge" | "generator";

type ApiKeyCredential = {
  kind: "api_key";
  envVar: string;
  promptVendorLabel: string;
};

type BaseUrlCredential = {
  kind: "base_url";
  defaultBaseUrl: string;
};

export type InitLlmProviderEntry =
  | {
      readonly id: Extract<JudgeProviderName, "anthropic" | "openai">;
      readonly label: string;
      readonly credential: ApiKeyCredential;
      readonly defaultModels: Record<InitLlmRole, string>;
    }
  | {
      readonly id: "ollama";
      readonly label: string;
      readonly credential: BaseUrlCredential;
      readonly defaultModels: Record<InitLlmRole, string>;
    };

export const INIT_LLM_PROVIDERS: readonly InitLlmProviderEntry[] = [
  {
    id: "anthropic",
    label: "Anthropic (Claude)",
    credential: {
      kind: "api_key",
      envVar: "ANTHROPIC_API_KEY",
      promptVendorLabel: "Anthropic",
    },
    defaultModels: {
      judge: "claude-haiku-4-5",
      generator: "claude-sonnet-4-5",
    },
  },
  {
    id: "openai",
    label: "OpenAI",
    credential: {
      kind: "api_key",
      envVar: "OPENAI_API_KEY",
      promptVendorLabel: "OpenAI",
    },
    defaultModels: {
      judge: "gpt-4o-mini",
      generator: "gpt-4o-mini",
    },
  },
  {
    id: "ollama",
    label: "Ollama (local)",
    credential: { kind: "base_url", defaultBaseUrl: "http://localhost:11434" },
    defaultModels: {
      judge: "llama3.2",
      generator: "llama3.2",
    },
  },
];

export interface ResolvedInitLlmConfig {
  provider: JudgeProviderName;
  model: string;
  apiKey?: string;
  apiKeyEnvVar?: string;
  baseUrl?: string;
}

export function initLlmProviderById(id: JudgeProviderName): InitLlmProviderEntry {
  const entry = INIT_LLM_PROVIDERS.find((p) => p.id === id);
  if (!entry) {
    throw new Error(`Unknown init LLM provider: ${id}`);
  }
  return entry;
}

export function initLlmSelectChoices(): { value: JudgeProviderName; name: string }[] {
  return INIT_LLM_PROVIDERS.map((p) => ({ value: p.id, name: p.label }));
}

/** Env vars referenced by api_key providers — used for .env.example. */
export function initLlmApiKeyEnvVarNames(): string[] {
  const names = new Set<string>();
  for (const p of INIT_LLM_PROVIDERS) {
    if (p.credential.kind === "api_key") {
      names.add(p.credential.envVar);
    }
  }
  return [...names].sort();
}

export function envVarYamlPlaceholder(envVar: string): string {
  return `\${${envVar}}`;
}

/** `models.judge` / `models.generator` fragment for haeckl.config.yaml */
export function resolvedInitLlmToModelBlock(
  resolved: ResolvedInitLlmConfig
): Record<string, unknown> {
  const block: Record<string, unknown> = {
    provider: resolved.provider,
    model: resolved.model,
  };
  if (resolved.apiKeyEnvVar) {
    block.api_key = envVarYamlPlaceholder(resolved.apiKeyEnvVar);
  }
  if (resolved.baseUrl) {
    block.base_url = resolved.baseUrl;
  }
  return block;
}

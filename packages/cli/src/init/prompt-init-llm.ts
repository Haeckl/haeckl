/**
 * Interactive prompts for LLM provider + model during `haeckl init`.
 */

import { input, password, select } from "@inquirer/prompts";
import type { JudgeProviderName } from "shared";
import {
  initLlmProviderById,
  initLlmSelectChoices,
  type InitLlmRole,
  type ResolvedInitLlmConfig,
} from "./llm-provider-registry.js";

export async function promptInitLlmForRole(
  role: InitLlmRole
): Promise<ResolvedInitLlmConfig> {
  const provider = await select<JudgeProviderName>({
    message: `Which LLM provider for the ${role}?`,
    choices: initLlmSelectChoices(),
  });

  const def = initLlmProviderById(provider);

  let apiKey: string | undefined;
  let apiKeyEnvVar: string | undefined;
  let baseUrl: string | undefined;

  if (def.credential.kind === "api_key") {
    apiKeyEnvVar = def.credential.envVar;
    let key = process.env[apiKeyEnvVar]?.trim() ?? "";
    if (!key) {
      key = await password({
        message: `${def.credential.promptVendorLabel} API key (for ${role}; stored in .env)`,
        validate: (v) => (v?.trim() ? true : "Required for test generation"),
      });
    }
    process.env[apiKeyEnvVar] = key;
    apiKey = key;
  } else {
    baseUrl = await input({
      message: `Ollama base URL (for ${role})`,
      default: def.credential.defaultBaseUrl,
    });
  }

  const model = await input({
    message: `Model for ${role} (${def.label})`,
    default: def.defaultModels[role],
  });

  return {
    provider: def.id,
    model,
    apiKey,
    apiKeyEnvVar,
    baseUrl,
  };
}

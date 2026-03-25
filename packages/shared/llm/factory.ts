/**
 * Factory for creating LLM providers (env, or explicit judge config).
 */

import type { LLMProvider } from "./types.js";
import { AnthropicProvider } from "./anthropic.js";
import { OpenAIProvider } from "./openai.js";
import { OllamaProvider } from "./ollama.js";

export type JudgeProviderName = "anthropic" | "openai" | "ollama";

export interface JudgeFactoryOptions {
  provider: JudgeProviderName;
  model: string;
  apiKey?: string;
  baseUrl?: string;
}

export class LLMFactory {
  static create(options?: {
    provider?: string;
    model?: string;
    apiKey?: string;
    baseUrl?: string;
  }): LLMProvider {
    const provider =
      (options?.provider as JudgeProviderName | undefined) ??
      (process.env.LLM_PROVIDER as JudgeProviderName | undefined) ??
      "anthropic";
    const model = options?.model;
    const apiKey = options?.apiKey;
    const baseUrl = options?.baseUrl;

    switch (provider) {
      case "openai":
        return new OpenAIProvider({
          apiKey,
          model: model || undefined,
        });
      case "ollama":
        return new OllamaProvider({
          baseUrl: baseUrl || "http://localhost:11434",
          model: model || "llama3.2",
        });
      case "anthropic":
      default:
        return new AnthropicProvider({
          apiKey,
          model: model || undefined,
        });
    }
  }

  /** Create judge LLM from resolved config (not LLM_PROVIDER env). */
  static createJudge(opts: JudgeFactoryOptions): LLMProvider {
    return LLMFactory.create({
      provider: opts.provider,
      model: opts.model,
      apiKey: opts.apiKey,
      baseUrl: opts.baseUrl,
    });
  }
}

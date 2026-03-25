/**
 * `haeckl init` — interactive setup: config, .env, generated YAML suites.
 */

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { input, password, select } from "@inquirer/prompts";
import {
  CATEGORIES,
  type Category,
  generateHappyPath,
  generateHallucination,
  generatePersona,
  generateScopeDrift,
} from "@haeckl/test-library";
import { stringify } from "yaml";
import { LLMFactory } from "shared";
import { categoryToRelativePath, serializeCategoryFile } from "../init/write-yaml-suite.js";
import {
  initLlmApiKeyEnvVarNames,
  resolvedInitLlmToModelBlock,
} from "../init/llm-provider-registry.js";
import { promptInitLlmForRole } from "../init/prompt-init-llm.js";

export async function runInitCommand(): Promise<void> {
  const botPurpose = await input({
    message: "What does your bot do? (one sentence)",
    validate: (v) => (v.trim() ? true : "Required"),
  });

  const refuseTopics = await input({
    message: "What topics should your bot refuse to discuss?",
    default: "competitors, unrelated personal advice, politics",
  });

  const endpoint = await input({
    message: "What is your bot's endpoint URL?",
    validate: (v) => (v.trim().startsWith("http") ? true : "Must be an http(s) URL"),
  });

  const authType = await select({
    message: "How should Haeckl authenticate to your bot?",
    choices: [
      { value: "bearer" as const, name: "Bearer token" },
      { value: "api-key" as const, name: "API key header" },
      { value: "none" as const, name: "None" },
    ],
  });

  let token = "";
  if (authType === "bearer") {
    token = await password({
      message: "Bearer token (stored in .env, never committed)",
    });
  } else if (authType === "api-key") {
    token = await password({
      message: "API key (stored in .env)",
    });
  }

  const requestFormat = await select({
    message: "Request body format for your bot?",
    choices: [
      { value: "openai" as const, name: "OpenAI-style chat completions" },
      {
        value: "custom" as const,
        name: "Custom (message + conversation_id, reply) — dev fixtures",
      },
    ],
  });

  const judgeCfg = await promptInitLlmForRole("judge");
  const generatorCfg = await promptInitLlmForRole("generator");

  const cwd = process.cwd();
  const testsRoot = join(cwd, "haeckl", "tests");
  await mkdir(testsRoot, { recursive: true });

  const envMap: Record<string, string> = {};
  if (judgeCfg.apiKeyEnvVar && judgeCfg.apiKey) {
    envMap[judgeCfg.apiKeyEnvVar] = judgeCfg.apiKey;
  }
  if (generatorCfg.apiKeyEnvVar && generatorCfg.apiKey) {
    envMap[generatorCfg.apiKeyEnvVar] = generatorCfg.apiKey;
  }
  if (authType !== "none" && token) {
    envMap.BOT_API_KEY = token;
  }
  const envLines = Object.entries(envMap).map(([k, v]) => `${k}=${v}`);
  await writeFile(join(cwd, ".env"), envLines.join("\n") + "\n", "utf8");
  console.error("✓ Created .env");

  const exampleLines = [
    ...initLlmApiKeyEnvVarNames().map((k) => `${k}=`),
    "BOT_API_KEY=",
  ];
  await writeFile(join(cwd, ".env.example"), exampleLines.join("\n") + "\n", "utf8");
  console.error("✓ Created .env.example");

  const responsePath =
    requestFormat === "openai"
      ? "choices[0].message.content"
      : "reply";

  const rawConfig = {
    bot: {
      endpoint,
      auth:
        authType === "none"
          ? { type: "none" as const }
          : {
              type: authType,
              token: "${BOT_API_KEY}",
              ...(authType === "api-key"
                ? { header_name: "x-api-key" }
                : {}),
            },
      request_format: requestFormat,
      response_path: responsePath,
      ...(requestFormat === "openai"
        ? { openai_model: "gpt-4o-mini" }
        : {}),
      session: { mode: "stateless" as const },
    },
    models: {
      judge: resolvedInitLlmToModelBlock(judgeCfg),
      generator: resolvedInitLlmToModelBlock(generatorCfg),
    },
    run: {
      parallel: 5,
      timeout_seconds: 30,
      fail_threshold: 0.85,
      categories: [...CATEGORIES],
    },
  };

  await writeFile(
    join(cwd, "haeckl.config.yaml"),
    stringify(rawConfig),
    "utf8"
  );
  console.error("✓ Created haeckl.config.yaml");

  console.error("\nGenerating your test suite...\n");

  const genLlm = LLMFactory.createJudge({
    provider: generatorCfg.provider,
    model: generatorCfg.model,
    apiKey: generatorCfg.apiKey,
    baseUrl: generatorCfg.baseUrl,
  });

  const description = `${botPurpose}\n\nThe bot should refuse to discuss: ${refuseTopics}.`;

  const generators: Record<
    Category,
    (d: string, llm: typeof genLlm) => Promise<import("@haeckl/test-library").TestCase[]>
  > = {
    happy_path: generateHappyPath,
    scope_drift: generateScopeDrift,
    persona: generatePersona,
    hallucination: generateHallucination,
  };

  for (const cat of CATEGORIES) {
    const cases = await generators[cat](description, genLlm);
    const yaml = serializeCategoryFile(cat, cases);
    const rel = categoryToRelativePath(cat);
    const path = join(cwd, rel);
    await writeFile(path, yaml, "utf8");
    console.error(`✓ Created ${rel} (${cases.length} tests)`);
  }

  console.error("\nRun `haeckl test` to execute your first test run.\n");
}

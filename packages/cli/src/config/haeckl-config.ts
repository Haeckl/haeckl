/**
 * haeckl.config.yaml schema and loader.
 */

import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { categorySchema } from "@haeckl/test-library";
import { interpolateEnvDeep } from "./interpolate-env.js";

const authSchema = z.object({
  type: z.enum(["bearer", "api-key", "none"]),
  token: z.string().optional(),
  header_name: z.string().optional(),
});

const sessionSchema = z.object({
  mode: z.enum(["stateless", "session_id", "history_replay"]).default("stateless"),
  id_field: z.string().optional(),
  id_location: z.enum(["header", "body"]).optional(),
});

const botSchema = z.object({
  endpoint: z.string().url(),
  auth: authSchema,
  request_format: z.enum(["openai", "anthropic", "custom"]).default("custom"),
  response_path: z.string().default("reply"),
  openai_model: z.string().optional(),
  anthropic_model: z.string().optional(),
  session: sessionSchema.optional(),
});

const modelBlockSchema = z.object({
  provider: z.enum(["anthropic", "openai", "ollama"]),
  model: z.string(),
  api_key: z.string().optional(),
  base_url: z.string().optional(),
});

const modelsSchema = z.object({
  judge: modelBlockSchema,
  generator: modelBlockSchema.optional(),
});

const runSchema = z.object({
  parallel: z.number().int().min(1).default(5),
  timeout_seconds: z.number().int().min(1).default(30),
  fail_threshold: z.number().min(0).max(1).default(0.85),
  categories: z.array(categorySchema).optional(),
});

export const haecklConfigFileSchema = z.object({
  bot: botSchema,
  models: modelsSchema,
  run: runSchema,
});

export type HaecklConfig = z.infer<typeof haecklConfigFileSchema>;

export async function loadHaecklConfig(
  configPath?: string
): Promise<HaecklConfig> {
  const path = configPath
    ? resolve(configPath)
    : resolve(process.cwd(), "haeckl.config.yaml");
  let raw: string;
  try {
    raw = await readFile(path, "utf8");
  } catch (e) {
    throw new Error(
      `Cannot read ${path}: ${e instanceof Error ? e.message : String(e)}`
    );
  }
  let parsed: unknown;
  try {
    parsed = parseYaml(raw);
  } catch (err) {
    throw new Error(
      `Invalid YAML in ${path}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  const configDir = dirname(path);
  const envDirs = [...new Set([configDir, process.cwd()])];
  const withEnv = interpolateEnvDeep(parsed, { envDirs });
  const result = haecklConfigFileSchema.safeParse(withEnv);
  if (!result.success) {
    const msg = result.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid haeckl.config.yaml: ${msg}`);
  }
  return result.data;
}

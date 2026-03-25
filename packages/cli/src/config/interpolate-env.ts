/**
 * Replace ${VAR_NAME} using process.env and values from `.env` files on disk.
 * process.env wins when the key is set (including empty string).
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { parse as parseDotEnv } from "dotenv";

export interface InterpolateEnvOptions {
  /**
   * Directories to search for `.env`, in order. Later files override earlier for the same key.
   * Default: `[process.cwd()]`.
   */
  envDirs?: string[];
}

const fileEnvCache = new Map<string, Record<string, string>>();

function loadEnvFilesFromDirs(dirs: string[]): Record<string, string> {
  const key = dirs.join("\0");
  const hit = fileEnvCache.get(key);
  if (hit) return hit;

  const merged: Record<string, string> = {};
  for (const dir of dirs) {
    const envPath = resolve(dir, ".env");
    if (!existsSync(envPath)) continue;
    try {
      const raw = readFileSync(envPath, "utf8");
      Object.assign(merged, parseDotEnv(raw));
    } catch {
      // ignore unreadable .env
    }
  }
  fileEnvCache.set(key, merged);
  return merged;
}

function resolveEnvValue(key: string, fileEnv: Record<string, string>): string {
  if (Object.prototype.hasOwnProperty.call(process.env, key)) {
    return process.env[key] ?? "";
  }
  return fileEnv[key] ?? "";
}

export function interpolateEnvString(
  s: string,
  options?: InterpolateEnvOptions
): string {
  const dirs =
    options?.envDirs && options.envDirs.length > 0
      ? options.envDirs
      : [process.cwd()];
  const fileEnv = loadEnvFilesFromDirs(dirs);

  return s.replace(/\$\{([^}]+)\}/g, (_, name: string) => {
    const key = name.trim();
    return resolveEnvValue(key, fileEnv);
  });
}

export function interpolateEnvDeep(
  value: unknown,
  options?: InterpolateEnvOptions
): unknown {
  if (typeof value === "string") return interpolateEnvString(value, options);
  if (Array.isArray(value)) {
    return value.map((item) => interpolateEnvDeep(item, options));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = interpolateEnvDeep(v, options);
    }
    return out;
  }
  return value;
}

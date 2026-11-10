// The only path from the pipeline to the model. Calls go through the Claude Code CLI
// (`claude -p`) on your own login, not a paid API key. Every call is:
// - cached on disk by (model, prompt version, input), so reruns are free and resumable
// - one at a time, with a pause between calls, and capped per run by MAX_RUN_CALLS
// - stopped on the first error (including usage or rate limits), never retried
// - logged to pipeline/data/calls.jsonl with tokens
// - validated against a zod schema (structured output)

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "data");
const CACHE_DIR = join(DATA_DIR, "cache");
const LOG_FILE = join(DATA_DIR, "calls.jsonl");
// Run claude from an empty folder so no project CLAUDE.md is loaded into each call.
const NEUTRAL_CWD = join(tmpdir(), "derive-llm");

if (existsSync(".env")) process.loadEnvFile(".env");

export type Model = "claude-haiku-5-5" | "claude-sonnet-5-5" | "claude-opus-5-5";
export type Effort = "low" | "medium" | "high" | "xhigh" | "max";

export interface LlmRequest<T extends z.ZodType> {
  model: Model;
  promptVersion: string; // e.g. "profile.v1"; stored with every result. Bump it when the schema changes.
  system: string;
  user: string;
  schema: T;
  effort: Effort; // always explicit: defaults differ by model
  label?: string; // what this call is for, e.g. a work id or pair id
}

export interface LlmResult<T> {
  output: T;
  model: Model;
  promptVersion: string;
  cached: boolean;
}

export function cacheKey(req: LlmRequest<z.ZodType>): string {
  const { model, promptVersion, system, user, effort } = req;
  return createHash("sha256").update(JSON.stringify({ model, promptVersion, system, user, effort })).digest("hex");
}

export function cliArgs(req: LlmRequest<z.ZodType>): string[] {
  // The CLI's validator rejects the draft-2020-12 "$schema" header that zod adds.
  const { $schema, ...jsonSchema } = z.toJSONSchema(req.schema);
  return [
    "-p",
    "--model", req.model,
    "--effort", req.effort,
    "--system-prompt", req.system,
    "--json-schema", JSON.stringify(jsonSchema),
    "--output-format", "json",
    "--tools", "", // no tools: one prompt in, one JSON answer out
    "--strict-mcp-config", // no MCP servers
    "--disable-slash-commands", // no skills
    "--no-session-persistence",
    "--settings", JSON.stringify({ disableAllHooks: true }), // no plugin or user hooks
  ];
}

const maxRunCalls = Number(process.env.MAX_RUN_CALLS ?? 50);
const callDelayMs = Number(process.env.CALL_DELAY_MS ?? 2000);
let runCalls = 0;

export async function callLLM<T extends z.ZodType>(req: LlmRequest<T>): Promise<LlmResult<z.infer<T>>> {
  const key = cacheKey(req);
  const cacheFile = join(CACHE_DIR, `${key}.json`);
  if (existsSync(cacheFile)) {
    const hit = JSON.parse(readFileSync(cacheFile, "utf8"));
    return { output: req.schema.parse(hit.output), model: req.model, promptVersion: req.promptVersion, cached: true };
  }

  if (runCalls >= maxRunCalls) {
    throw new Error(`Run call cap reached (${maxRunCalls} calls). Run again to continue; finished calls are cached.`);
  }
  if (runCalls > 0) await sleep(callDelayMs);
  runCalls++;

  mkdirSync(NEUTRAL_CWD, { recursive: true });
  const proc = spawnSync("claude", cliArgs(req), {
    cwd: NEUTRAL_CWD,
    input: req.user,
    encoding: "utf8",
    maxBuffer: 16 * 1024 * 1024,
    timeout: 10 * 60 * 1000,
  });

  let result: any;
  try {
    result = JSON.parse(proc.stdout);
  } catch {
    throw new Error(`claude -p failed for ${req.label ?? key} (exit ${proc.status}): ${proc.stderr || proc.stdout || proc.error}`);
  }

  const usage = result.usage ?? {};
  mkdirSync(DATA_DIR, { recursive: true });
  appendFileSync(
    LOG_FILE,
    JSON.stringify({
      at: new Date().toISOString(),
      label: req.label,
      model: req.model,
      promptVersion: req.promptVersion,
      effort: req.effort,
      input_tokens: (usage.input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0),
      output_tokens: usage.output_tokens ?? 0,
      list_cost_usd: result.total_cost_usd, // what this would cost at API prices; a proxy for plan usage
      subtype: result.subtype,
      is_error: result.is_error,
      cache_key: key,
    }) + "\n",
  );

  if (result.is_error || result.subtype !== "success" || result.structured_output == null) {
    throw new Error(
      `claude -p did not produce valid output for ${req.label ?? key} ` +
        `(subtype: ${result.subtype}, api_error_status: ${result.api_error_status}). ` +
        `Stopping; if this is a usage or rate limit, wait and run again. Detail: ${String(result.result).slice(0, 500)}`,
    );
  }

  const output = req.schema.parse(result.structured_output);
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(cacheFile, JSON.stringify({ model: req.model, promptVersion: req.promptVersion, output }, null, 2));
  return { output, model: req.model, promptVersion: req.promptVersion, cached: false };
}

import assert from "node:assert/strict";
import { test } from "node:test";
import { z } from "zod";
import { cacheKey, cliArgs } from "./llm.ts";

const base = {
  model: "claude-haiku-5-5",
  promptVersion: "judge.v1",
  system: "s",
  user: "u",
  schema: z.object({ answer: z.string() }),
  effort: "low",
} as const;

test("cacheKey changes with model, prompt version and input, not with label", () => {
  assert.equal(cacheKey(base), cacheKey({ ...base, label: "pair-1" }));
  assert.notEqual(cacheKey(base), cacheKey({ ...base, promptVersion: "judge.v2" }));
  assert.notEqual(cacheKey(base), cacheKey({ ...base, user: "u2" }));
  assert.notEqual(cacheKey(base), cacheKey({ ...base, model: "claude-sonnet-5-5" }));
});

test("cliArgs keeps each call minimal: no tools, MCP, skills or hooks", () => {
  const args = cliArgs(base);
  const after = (flag: string) => args[args.indexOf(flag) + 1];
  assert.equal(after("--model"), "claude-haiku-5-5");
  assert.equal(after("--effort"), "low");
  assert.equal(after("--tools"), "");
  assert.ok(args.includes("--strict-mcp-config"));
  assert.ok(args.includes("--disable-slash-commands"));
  assert.deepEqual(JSON.parse(after("--settings")), { disableAllHooks: true });
  assert.deepEqual(JSON.parse(after("--json-schema")).required, ["answer"]);
});

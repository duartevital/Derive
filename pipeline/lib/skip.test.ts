import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { notDone, PER_CALL, quote } from "./skip.ts";

test("notDone skips items whose output file exists, unless forced", () => {
  const dir = mkdtempSync(join(tmpdir(), "skip-"));
  writeFileSync(join(dir, "a.json"), "{}");
  const file = (id: string) => join(dir, `${id}.json`);
  assert.deepEqual(notDone(["a", "b", "c"], file), { todo: ["b", "c"], skipped: 1 });
  assert.deepEqual(notDone(["a", "b"], file, true), { todo: ["a", "b"], skipped: 0 });
});

test("quote gives calls and expected tokens", () => {
  assert.equal(quote(91, PER_CALL.profile), "91 call(s), about 1.03M input and 164k output tokens");
  assert.equal(quote(0, PER_CALL.judge), "0 call(s), about 0k input and 0k output tokens");
});

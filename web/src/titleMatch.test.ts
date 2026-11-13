import { test } from "node:test";
import assert from "node:assert/strict";
import { matchTitles } from "./titleMatch.ts";

const items = ["Blade Runner", "Blade Runner 2049", "The Runner", "Amélie", "Gunrunner", "OK Computer", "Ōkami"].map((title) => ({ title }));
const titles = (q: string, max?: number) => matchTitles(items, q, max).map((i) => i.title);

test("start of title first, then start of a word, then anywhere", () => {
  assert.deepEqual(titles("run"), ["Blade Runner", "Blade Runner 2049", "The Runner", "Gunrunner"]);
  assert.deepEqual(titles("runner"), ["Blade Runner", "Blade Runner 2049", "The Runner", "Gunrunner"]);
  assert.deepEqual(titles("gun"), ["Gunrunner"]);
  assert.deepEqual(titles("the r"), ["The Runner"]);
});

test("case and accents do not matter", () => {
  assert.deepEqual(titles("AMELIE"), ["Amélie"]);
  assert.deepEqual(titles("ok"), ["OK Computer", "Ōkami"]);
});

test("empty query gives nothing; results are capped", () => {
  assert.deepEqual(titles("  "), []);
  assert.equal(titles("r", 2).length, 2);
});

test("regex characters in the query are literal", () => {
  assert.deepEqual(titles("2049)"), []);
  assert.deepEqual(titles("."), []);
});

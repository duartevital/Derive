import { test } from "node:test";
import assert from "node:assert/strict";
import { expand } from "./focus.ts";

// a - b - c - d chain, plus a star around b.
const adj: Record<string, string[]> = {
  a: ["b"],
  b: ["a", "c", "x1", "x2", "x3"],
  c: ["b", "d"],
  d: ["c"],
  x1: ["b"],
  x2: ["b"],
  x3: ["b"],
};
const neighbors = (id: string) => adj[id] ?? [];

test("start shows the work and its neighbours", () => {
  const f = expand(null, "a", neighbors);
  assert.deepEqual(f, { selected: "a", visited: ["a"], shown: ["a", "b"] });
});

test("expanding adds new neighbours after the old ones and records the trail", () => {
  const f = expand(expand(null, "a", neighbors), "b", neighbors);
  assert.equal(f.selected, "b");
  assert.deepEqual(f.visited, ["a", "b"]);
  assert.deepEqual(f.shown, ["a", "b", "c", "x1", "x2", "x3"]);
});

test("past the cap the oldest unvisited neighbours fade back", () => {
  let f = expand(null, "b", neighbors, 4); // b a c x1 x2 x3 → capped by b's own neighbourhood
  assert.equal(f.shown.length, 6, "the current neighbourhood is never dropped");
  f = expand(f, "c", neighbors, 4);
  // 7 shown, cap 4: drop the oldest unvisited ones not next to c (a, x1, x2).
  assert.deepEqual(f.shown, ["b", "c", "x3", "d"]);
});

test("visited works are kept even past the cap", () => {
  let f = expand(null, "a", neighbors, 2);
  f = expand(f, "b", neighbors, 2);
  f = expand(f, "c", neighbors, 2);
  for (const v of ["a", "b", "c"]) assert.ok(f.shown.includes(v), v);
});

test("re-selecting a visited work does not duplicate the trail", () => {
  let f = expand(null, "a", neighbors);
  f = expand(f, "b", neighbors);
  f = expand(f, "a", neighbors);
  assert.deepEqual(f.visited, ["a", "b"]);
  assert.equal(f.selected, "a");
});

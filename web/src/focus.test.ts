import { test } from "node:test";
import assert from "node:assert/strict";
import { expand, neighborsFrom, type Chip } from "./focus.ts";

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
  assert.deepEqual(f.shown, ["a", "b"]);
  assert.deepEqual(f.visited, ["a"]);
});

test("one move keeps the previous neighbourhood", () => {
  const f = expand(expand(null, "a", neighbors), "b", neighbors);
  assert.equal(f.selected, "b");
  assert.deepEqual(f.shown, ["a", "b", "c", "x1", "x2", "x3"]);
});

test("after two moves the oldest neighbourhood fades back", () => {
  let f = expand(null, "x1", neighbors); // x1, b
  f = expand(f, "b", neighbors); // + a, c, x2, x3
  f = expand(f, "d", neighbors); // window is b and d: x1's own neighbourhood is gone unless b or d brings it
  assert.deepEqual(f.recent, ["b", "d"]);
  assert.deepEqual(f.shown, ["b", "a", "c", "x1", "x2", "x3", "d"]);
  f = expand(f, "c", neighbors); // window d and c: the star around b fades back
  assert.deepEqual(f.shown, ["d", "c", "b"]);
  assert.deepEqual(f.visited, ["x1", "b", "d", "c"]);
});

test("the cap drops the oldest nodes that are not around the selection", () => {
  let f = expand(null, "b", neighbors, 4);
  assert.equal(f.shown.length, 6, "the current neighbourhood is never dropped");
  f = expand(f, "c", neighbors, 4);
  // window b and c: b a c x1 x2 x3 d; keep c, b, d; drop a, x1, x2
  assert.deepEqual(f.shown, ["b", "c", "x3", "d"]);
});

test("re-selecting a recent work does not duplicate it", () => {
  let f = expand(null, "a", neighbors);
  f = expand(f, "b", neighbors);
  f = expand(f, "a", neighbors);
  assert.deepEqual(f.recent, ["b", "a"]);
  assert.deepEqual(f.visited, ["a", "b"]);
});

test("a chip off leaves its dimension out of the neighbourhood", () => {
  const edges = [
    { source: "a", target: "b", dimension: "mood" },
    { source: "a", target: "c", dimension: "theme" },
    { source: "d", target: "a", dimension: "embodies" },
    { source: "a", target: "e", dimension: "adapted_from" },
    { source: "a", target: "b", dimension: "theme" }, // second edge to b
  ];
  const all = neighborsFrom(edges, new Set());
  assert.deepEqual(all("a"), ["b", "c", "d", "e"]);
  const off = (...chips: Chip[]) => neighborsFrom(edges, new Set(chips));
  assert.deepEqual(off("mood")("a"), ["c", "d", "e", "b"], "b stays: it is also a theme neighbour");
  assert.deepEqual(off("theme")("a"), ["b", "d", "e"]);
  assert.deepEqual(off("concepts", "facts")("a"), ["b", "c"]);
  assert.deepEqual(off("theme", "mood")("b"), []);
  assert.deepEqual(expand(null, "a", off("theme", "mood", "concepts")).shown, ["a", "e"]);
});

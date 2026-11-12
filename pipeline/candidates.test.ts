import assert from "node:assert/strict";
import { test } from "node:test";
import { distantPick, rankFor, roundRobin, similarities, topK } from "./candidates.ts";
import type { Vectors } from "./embed.ts";

// Four works; vectors are 2-d unit-ish so similarities are easy to read.
const v = (themes: number[], mood: number[], aesthetic: number[], narrative: number[]) => ({ themes, mood, aesthetic, narrative });
const vectors: Vectors = {
  a: v([1, 0], [1, 0], [1, 0], [1, 0]),
  b: v([0.9, 0.1], [0.9, 0.1], [0.1, 0.9], [0.1, 0.9]),
  c: v([0, 1], [0, 1], [1, 0], [0, 1]),
  d: v([0.5, 0.5], [0.2, 0.8], [0.2, 0.8], [0.8, 0.2]),
};
const sim = similarities(vectors);
const works = ["a", "b", "c", "d"];
const medium = { a: "film", b: "film", c: "album", d: "tv" };

test("topK orders other works by similarity on one facet", () => {
  assert.deepEqual(topK("a", works, "themes", 2, sim), ["b", "d"]);
});

test("distantPick finds another medium close on one facet and far on the rest", () => {
  // c is close to a only on aesthetic; b and d count as the same medium as a (tv is film).
  assert.deepEqual(distantPick("a", works, medium, sim), { other: "c", facet: "aesthetic", score: 1 });
});

test("rankFor keeps each work's best facet and orders by score", () => {
  // Top 1 per facet: themes and mood b (0.9), aesthetic c (1), narrative d (0.8).
  const ranked = rankFor("a", works, 1, new Map(), medium, sim);
  assert.deepEqual(ranked.map((r) => [r.other, r.trigger]), [["c", "aesthetic"], ["b", "themes"], ["d", "narrative"]]);
});

test("rankFor adds concept partners and the distant pick", () => {
  const conceptsOf = new Map([["a", new Set(["x"])], ["d", new Set(["x"])]]);
  const ranked = rankFor("a", works, 0, conceptsOf, medium, sim);
  assert.deepEqual(ranked.map((r) => [r.other, r.trigger]), [["d", "concept"], ["c", "distant:aesthetic"]]);
});

test("roundRobin takes every work's first candidate before any second, skips seen pairs and caps per work", () => {
  const lists = new Map([
    ["a", [{ other: "b", trigger: "themes" as const, score: 0.9 }, { other: "c", trigger: "mood" as const, score: 0.5 }]],
    ["b", [{ other: "a", trigger: "themes" as const, score: 0.9 }, { other: "d", trigger: "mood" as const, score: 0.4 }]],
    ["c", [{ other: "d", trigger: "aesthetic" as const, score: 0.3 }]],
  ]);
  const out = roundRobin(lists, new Set(["c__d"]), 1);
  assert.deepEqual(out.map((p) => `${p.a}__${p.b}`), ["a__b", "b__d"]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { addOnlyList, distantPick, nearestOld, newWorks, rankFor, roundRobin, similarities, topK, type Ranked } from "./candidates.ts";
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

test("distantPick counts its picks and passes over works picked maxUses times", () => {
  const used = new Map<string, number>();
  assert.equal(distantPick("a", works, medium, sim, used, 1)?.other, "c");
  assert.equal(used.get("c"), 1);
  assert.equal(distantPick("a", works, medium, sim, used, 1), null); // c is the only other medium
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

// Add-only candidates (more-works-1.md D5).
const r = (other: string, trigger: Ranked["trigger"] = "themes", score = 0.5): Ranked => ({ other, trigger, score });

test("newWorks finds works in no judged pair", () => {
  assert.deepEqual([...newWorks(["a", "b", "c", "d"], new Set(["a__b", "a__c"]))], ["d"]);
});

test("nearestOld ranks only old works, by their best facet", () => {
  const out = nearestOld("d", works, new Set(["d", "c"]), sim);
  assert.deepEqual(out.map((x) => [x.other, x.trigger]), [["a", "narrative"], ["b", "aesthetic"]]);
});

test("addOnlyList keeps only an old work's best new-work candidates, up to oldPicks", () => {
  const ranked = [r("b"), r("n1"), r("c"), r("n2")];
  assert.deepEqual(addOnlyList("a", ranked, new Set(["n1", "n2"]), [], 5, 8, 2).map((x) => x.other), ["n1", "n2"]);
  assert.deepEqual(addOnlyList("a", ranked, new Set(["n1", "n2"]), [], 5, 8).map((x) => x.other), ["n1"]);
});

test("addOnlyList leaves a new work alone when it already has enough old candidates", () => {
  const out = addOnlyList("n1", [r("a"), r("n2"), r("b")], new Set(["n1", "n2"]), [r("c")], 2, 8);
  assert.deepEqual(out.map((x) => x.other), ["a", "n2", "b"]);
});

test("addOnlyList appends nearest old works while there is room", () => {
  const out = addOnlyList("n1", [r("n2"), r("a")], new Set(["n1", "n2"]), [r("a"), r("b"), r("c")], 3, 8);
  assert.deepEqual(out.map((x) => x.other), ["n2", "a", "b", "c"]);
});

test("addOnlyList swaps the lowest new-to-new entries for old works at the cap, keeping the distant pick", () => {
  const isNew = new Set(["n1", "n2", "n3", "n4"]);
  const ranked = [r("n2"), r("a"), r("n3", "distant:mood"), r("n4")];
  const out = addOnlyList("n1", ranked, isNew, [r("b"), r("c")], 3, 4);
  assert.deepEqual(out.map((x) => x.other), ["a", "n3", "b", "c"]);
});

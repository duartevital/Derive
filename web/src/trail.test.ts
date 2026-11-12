import { test } from "node:test";
import assert from "node:assert/strict";
import { expand, type Focus } from "./focus.ts";
import { parseTrail, push, replay, TRAIL_CAP, trailSearch } from "./trail.ts";

const adj: Record<string, string[]> = {
  a: ["b"],
  b: ["a", "c", "x1"],
  c: ["b", "d"],
  d: ["c"],
  x1: ["b"],
};
const neighbors = (id: string) => adj[id] ?? [];
const has = (id: string) => id in adj;

test("round trip through the query string", () => {
  const search = trailSearch("", ["a", "b", "c"]);
  assert.equal(search, "?trail=a,b,c");
  assert.deepEqual(parseTrail(search, has), ["a", "b", "c"]);
});

test("other parameters are kept and ?focus is replaced", () => {
  assert.equal(trailSearch("?fixture&focus=a", ["a", "b"]), "?fixture=&trail=a,b");
  assert.deepEqual(parseTrail("?fixture=&trail=a,b", has), ["a", "b"]);
  assert.equal(trailSearch("?trail=a", []), "");
});

test("an encoded comma reads the same", () => {
  assert.deepEqual(parseTrail("?trail=a%2Cb", has), ["a", "b"]);
});

test("unknown ids are skipped", () => {
  assert.deepEqual(parseTrail("?trail=a,nope,,b", has), ["a", "b"]);
  assert.deepEqual(parseTrail("?trail=nope", has), []);
  assert.deepEqual(parseTrail("", has), []);
});

test("?focus is a trail of one, and ?trail wins over it", () => {
  assert.deepEqual(parseTrail("?focus=c", has), ["c"]);
  assert.deepEqual(parseTrail("?focus=c&trail=a,b", has), ["a", "b"]);
});

test("a revisit moves to the end instead of repeating", () => {
  assert.deepEqual(push(["a", "b", "c"], "a"), ["b", "c", "a"]);
  assert.deepEqual(parseTrail("?trail=a,b,a", has), ["b", "a"]);
});

test("the trail keeps only the last TRAIL_CAP nodes, in memory and from a URL", () => {
  let trail: string[] = [];
  for (let i = 0; i < TRAIL_CAP + 5; i++) trail = push(trail, `n${i}`);
  assert.equal(trail.length, TRAIL_CAP);
  assert.equal(trail[0], "n5");
  assert.equal(trail.at(-1), `n${TRAIL_CAP + 4}`);
  const long = `?trail=${Array.from({ length: TRAIL_CAP + 5 }, (_, i) => `n${i}`).join(",")}`;
  assert.deepEqual(parseTrail(long, () => true), trail);
});

test("replay gives the same focus as the live clicks, revisits included", () => {
  const clicks = ["a", "b", "c", "d", "b"];
  let live: Focus | null = null;
  let trail: string[] = [];
  for (const id of clicks) {
    live = expand(live, id, neighbors);
    trail = push(trail, id);
  }
  const replayed = replay(parseTrail(trailSearch("", trail), has), neighbors)!;
  assert.equal(replayed.selected, live!.selected);
  assert.deepEqual(replayed.recent, live!.recent);
  assert.deepEqual(replayed.shown, live!.shown);
  assert.equal(replay([], neighbors), null);
});

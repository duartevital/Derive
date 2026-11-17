// Milestone 2 step 12 (plan: AI_ARCHITECTURE.md "Step 4: Candidate pairs", milestone-2.md D10): which pairs of
// works the judge sees. Free: no model calls. Per work: the top K nearest works on each facet, works sharing a
// concept, and one distant pick (close on one facet, far on the rest, other medium). At most MAX_PER_WORK new
// candidates per work, ordered round-robin by work so a judge run stopped early still gives every work its
// strongest pairs.
// Add-only (more-works-1.md D5): every pair with a judgement in 03-judgements/ is skipped, and only pairs that
// touch a new work (one in no judged pair yet) are kept. Each new work gets at least MIN_OLD candidates among
// the old works, so a batch of new works cannot form a cloud of its own.
// Reads 06-embeddings.json, 05-concepts.json, 02-pairs.json, 03-judgements/, 00-raw/; writes 02-candidates.json.
//
//   npx tsx pipeline/candidates.ts --measure   recall of Milestone 0's accepts on the 29 works, for K = 2..5
//   npx tsx pipeline/candidates.ts --k 3       write 02-candidates.json (the run used: K = 3, cap 8)

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import type { Concept } from "./concepts.ts";
import { FACETS, type Facet, type Vectors } from "./embed.ts";
import { facts, pairId, type Pair } from "./pairs.ts";
import { PER_CALL, quote } from "./lib/skip.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
export const MAX_PER_WORK = 8; // D10 said 12; 8 at K = 3 measured best (step 12). `--cap` overrides
export const MIN_OLD = 5; // more-works-1.md D5: old-work candidates guaranteed to each new work
export const MAX_DISTANT_USES = 4; // more-works-7.md D5: one work is the distant pick of at most 4 others (Moon was 431)
export const OLD_PICKS = 1; // D5: new-work candidates an old work adds itself (8 gave 416 pairs for 30 new works, 1 gives 272)

export type Trigger = Facet | "concept" | `distant:${Facet}`;
export interface Candidate extends Pair {
  trigger: Trigger;
  score: number; // the facet similarity that triggered it (best facet for concept pairs)
}

const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);

export function similarities(vectors: Vectors): (a: string, b: string, f: Facet) => number {
  const memo = new Map<string, number>();
  return (a, b, f) => {
    const key = a < b ? `${a}|${b}|${f}` : `${b}|${a}|${f}`;
    let v = memo.get(key);
    if (v === undefined) memo.set(key, (v = dot(vectors[a][f], vectors[b][f])));
    return v;
  };
}

export function topK(work: string, others: string[], facet: Facet, k: number, sim: ReturnType<typeof similarities>): string[] {
  return others
    .filter((o) => o !== work)
    .sort((x, y) => sim(work, y, facet) - sim(work, x, facet))
    .slice(0, k);
}

// The work in another medium whose closeness on one facet most exceeds its closeness on the other three.
// With `used`, works already picked `maxUses` times are passed over, and the pick is counted (more-works-7.md D5).
export function distantPick(work: string, others: string[], medium: Record<string, string>, sim: ReturnType<typeof similarities>, used?: Map<string, number>, maxUses = MAX_DISTANT_USES): { other: string; facet: Facet; score: number } | null {
  let best: { other: string; facet: Facet; score: number; gap: number } | null = null;
  const sameMedium = (a: string, b: string) => (medium[a] === "tv" ? "film" : medium[a]) === (medium[b] === "tv" ? "film" : medium[b]);
  for (const o of others) {
    if (o === work || sameMedium(work, o) || (used?.get(o) ?? 0) >= maxUses) continue;
    for (const f of FACETS) {
      const rest = FACETS.filter((g) => g !== f).map((g) => sim(work, o, g));
      const gap = sim(work, o, f) - rest.reduce((s, x) => s + x, 0) / rest.length;
      if (!best || gap > best.gap) best = { other: o, facet: f, score: sim(work, o, f), gap };
    }
  }
  if (best && used) used.set(best.other, (used.get(best.other) ?? 0) + 1);
  return best && { other: best.other, facet: best.facet, score: best.score };
}

export interface Ranked {
  other: string;
  trigger: Trigger;
  score: number;
}

// One work's candidates, best first by triggering similarity, with the distant pick third: early enough to
// survive the cap, late enough that a judge run stopped early has judged each work's two closest pairs.
export function rankFor(work: string, works: string[], k: number, conceptsOf: Map<string, Set<string>>, medium: Record<string, string>, sim: ReturnType<typeof similarities>, used?: Map<string, number>): Ranked[] {
  const found = new Map<string, Ranked>();
  for (const f of FACETS)
    for (const o of topK(work, works, f, k, sim)) {
      const s = sim(work, o, f);
      if (!found.has(o) || found.get(o)!.score < s) found.set(o, { other: o, trigger: f, score: s });
    }
  const mine = conceptsOf.get(work) ?? new Set();
  for (const o of works) {
    if (o === work || found.has(o) || ![...(conceptsOf.get(o) ?? [])].some((c) => mine.has(c))) continue;
    found.set(o, { other: o, trigger: "concept", score: Math.max(...FACETS.map((f) => sim(work, o, f))) });
  }
  const ranked = [...found.values()].sort((x, y) => y.score - x.score);
  const far = distantPick(work, works.filter((o) => !found.has(o)), medium, sim, used);
  if (!far) return ranked;
  return [...ranked.slice(0, 2), { other: far.other, trigger: `distant:${far.facet}`, score: far.score }, ...ranked.slice(2)];
}

// Works never judged yet: in no pair of the judged set.
export function newWorks(works: string[], judged: Set<string>): Set<string> {
  const seen = new Set([...judged].flatMap((id) => id.split("__")));
  return new Set(works.filter((w) => !seen.has(w)));
}

// Old works ranked by their best facet, for topping up a new work's list.
export function nearestOld(work: string, works: string[], isNew: Set<string>, sim: ReturnType<typeof similarities>): Ranked[] {
  return works
    .filter((o) => o !== work && !isNew.has(o))
    .map((o) => {
      const f = FACETS.reduce((b, g) => (sim(work, o, g) > sim(work, o, b) ? g : b));
      return { other: o, trigger: f as Trigger, score: sim(work, o, f) };
    })
    .sort((x, y) => y.score - x.score);
}

// Add-only lists (D5). An old work keeps only its best `oldPicks` new-work candidates. A new work keeps its list, but if fewer
// than `min` of its first `cap` are old works, the lowest new-to-new entries (never the distant pick) give way
// to the nearest old works not already listed.
export function addOnlyList(work: string, ranked: Ranked[], isNew: Set<string>, older: Ranked[], min: number, cap: number, oldPicks = OLD_PICKS): Ranked[] {
  if (!isNew.has(work)) return ranked.filter((r) => isNew.has(r.other)).slice(0, oldPicks);
  const out = ranked.slice(0, cap);
  const extra = older.filter((r) => !ranked.some((x) => x.other === r.other));
  let old = out.filter((r) => !isNew.has(r.other)).length;
  while (old < min && extra.length) {
    if (out.length >= cap) {
      const i = out.findLastIndex((r) => isNew.has(r.other) && !r.trigger.startsWith("distant"));
      if (i < 0) break;
      out.splice(i, 1);
    }
    out.push(extra.shift()!);
    old++;
  }
  return out;
}

// Round-robin over works: every work's first candidate, then every work's second, and so on.
export function roundRobin(lists: Map<string, Ranked[]>, skip: Set<string>, maxPerWork: number): { a: string; b: string; trigger: Trigger; score: number }[] {
  const seen = new Set(skip);
  const taken = new Map<string, number>();
  const out: { a: string; b: string; trigger: Trigger; score: number }[] = [];
  const longest = Math.max(0, ...[...lists.values()].map((l) => l.length));
  for (let r = 0; r < longest; r++)
    for (const [work, list] of [...lists].sort(([x], [y]) => (x < y ? -1 : 1))) {
      const c = list[r];
      if (!c || (taken.get(work) ?? 0) >= maxPerWork) continue;
      const id = pairId(work, c.other);
      if (seen.has(id)) continue;
      seen.add(id);
      taken.set(work, (taken.get(work) ?? 0) + 1);
      out.push({ a: work < c.other ? work : c.other, b: work < c.other ? c.other : work, trigger: c.trigger, score: c.score });
    }
  return out;
}

function load() {
  const emb = JSON.parse(readFileSync(join(DATA_DIR, "06-embeddings.json"), "utf8"));
  const vectors: Vectors = emb.vectors;
  const raws = Object.fromEntries(readdirSync(join(DATA_DIR, "00-raw")).map((f) => {
    const r = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8"));
    return [r.id, r];
  }));
  const medium = Object.fromEntries(Object.values(raws).map((r: any) => [r.id, r.medium]));
  const concepts: Concept[] = JSON.parse(readFileSync(join(DATA_DIR, "05-concepts.json"), "utf8")).kept;
  const conceptsOf = new Map<string, Set<string>>();
  for (const c of concepts) for (const w of c.works) conceptsOf.set(w, (conceptsOf.get(w) ?? new Set()).add(c.id));
  const judged: Pair[] = JSON.parse(readFileSync(join(DATA_DIR, "02-pairs.json"), "utf8"));
  const judgedIds = new Set(readdirSync(join(DATA_DIR, "03-judgements"), { recursive: true, encoding: "utf8" }).filter((f) => f.endsWith(".json")).map((f) => basename(f, ".json")));
  return { vectors, raws, medium, conceptsOf, judged, judgedIds, sim: similarities(vectors) };
}

function measure() {
  const { medium, conceptsOf, judged, sim } = load();
  const m0 = [...new Set(judged.flatMap((p) => [p.a, p.b]))].sort();
  const dir = join(DATA_DIR, "03-judgements", "claude-sonnet-5-5");
  const accepted = new Set(readdirSync(dir).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8"))).filter((j) => j.judgement.verdict === "accept").map((j) => j.pair));
  console.log(`Milestone 0: ${m0.length} works, ${judged.length} pairs judged, ${accepted.size} accepted.\n`);
  console.log("K  facets only: pairs, accepts found  | + concepts and distant pick: pairs, accepts found");
  for (const k of [2, 3, 4, 5]) {
    const facetPairs = new Set(m0.flatMap((w) => FACETS.flatMap((f) => topK(w, m0, f, k, sim).map((o) => pairId(w, o)))));
    const full = new Set(m0.flatMap((w) => rankFor(w, m0, k, conceptsOf, medium, sim).map((c) => pairId(w, c.other))));
    const hit = (s: Set<string>) => [...accepted].filter((p) => s.has(p)).length;
    const pct = (s: Set<string>) => `${s.size} (${Math.round((100 * s.size) / judged.length)}%), ${hit(s)} (${Math.round((100 * hit(s)) / accepted.size)}%)`;
    console.log(`${k}  ${pct(facetPairs).padEnd(36)} | ${pct(full)}`);
  }
}

function write(k: number, cap = MAX_PER_WORK) {
  const { raws, medium, conceptsOf, judgedIds, sim } = load();
  const works = Object.keys(raws).sort();
  const isNew = newWorks(works, judgedIds);
  console.log(`${works.length} works, ${isNew.size} new; ${judgedIds.size} pairs already judged are skipped.`);
  if (!isNew.size) {
    console.log("No new works: nothing to judge. 02-candidates.json left as it is.");
    return;
  }
  const used = new Map<string, number>();
  const lists = new Map(works.map((w) => [w, addOnlyList(w, rankFor(w, works, k, conceptsOf, medium, sim, used), isNew, isNew.has(w) ? nearestOld(w, works, isNew, sim) : [], MIN_OLD, cap)]));
  const picked = roundRobin(lists, judgedIds, cap);
  const candidates: Candidate[] = picked.map((c) => ({ id: pairId(c.a, c.b), a: c.a, b: c.b, facts: facts(raws[c.a], raws[c.b]), trigger: c.trigger, score: Math.round(c.score * 1000) / 1000 }));
  writeFileSync(join(DATA_DIR, "02-candidates.json"), JSON.stringify(candidates, null, 2) + "\n");

  const by = (key: (c: Candidate) => string) => Object.entries(candidates.reduce<Record<string, number>>((m, c) => ((m[key(c)] = (m[key(c)] ?? 0) + 1), m), {})).sort((x, y) => y[1] - x[1]);
  const norm = (w: string) => (medium[w] === "tv" ? "film" : medium[w]);
  const per = new Map<string, number>();
  for (const c of candidates) for (const w of [c.a, c.b]) per.set(w, (per.get(w) ?? 0) + 1);
  const counts = works.map((w) => per.get(w) ?? 0).sort((x, y) => x - y);
  console.log(`K = ${k}, cap ${cap}: ${candidates.length} new candidate pairs.`);
  const oldOf = (w: string) => candidates.filter((c) => (c.a === w || c.b === w) && !isNew.has(c.a === w ? c.b : c.a)).length;
  console.log(`Old-work candidates per new work: ${[...isNew].map((w) => `${w} ${oldOf(w)}`).join(", ")}.`);
  console.log(`Old works with a new-work candidate: ${works.filter((w) => !isNew.has(w) && candidates.some((c) => c.a === w || c.b === w)).length}.`);
  console.log(`Triggers: ${by((c) => c.trigger.split(":")[0]).map(([t, n]) => `${t} ${n}`).join(", ")}`);
  console.log(`Across media: ${candidates.filter((c) => norm(c.a) !== norm(c.b)).length}. With an album: ${candidates.filter((c) => medium[c.a] === "album" || medium[c.b] === "album").length}.`);
  console.log(`Candidates per work, either side: min ${counts[0]}, median ${counts[counts.length >> 1]}, max ${counts.at(-1)}.`);
  console.log(`Judge run: ${quote(candidates.length, PER_CALL.judge)}.`);
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { measure: { type: "boolean", default: false }, k: { type: "string" }, cap: { type: "string" } } });
  if (values.measure) measure();
  else if (values.k) write(Number(values.k), values.cap ? Number(values.cap) : undefined);
  else throw new Error("Pass --measure or --k <n>");
}

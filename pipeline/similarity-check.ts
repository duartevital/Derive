// One-off analysis: could facet-embedding similarity stand in for the LLM judge? Free: no model calls.
// Compares similarity against the judge's verdicts on every judged pair, and prints the best-matching facet
// sentences for a few pairs as a stand-in "explanation".
// Reads 06-embeddings.json, 01-profiles/, 02-pairs.json, 03-judgements/claude-sonnet-5-5/.
//
//   npx tsx pipeline/similarity-check.ts

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";
import { EMBED_MODEL, FACETS, type Facet, type Vectors } from "./embed.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
const read = (p: string) => JSON.parse(readFileSync(join(DATA_DIR, p), "utf8"));
const dot = (a: number[], b: number[]) => a.reduce((s, x, i) => s + x * b[i], 0);
const pct = (x: number) => `${Math.round(100 * x)}%`;
const r2 = (x: number) => x.toFixed(2);

// Probability that a random accepted pair scores above a random rejected one (0.5 = no signal, 1 = perfect).
function auc(rows: { score: number; yes: boolean }[]): number {
  const pos = rows.filter((r) => r.yes).map((r) => r.score);
  const neg = rows.filter((r) => !r.yes).map((r) => r.score);
  let s = 0;
  for (const p of pos) for (const n of neg) s += p > n ? 1 : p === n ? 0.5 : 0;
  return s / (pos.length * neg.length);
}

function pearson(x: number[], y: number[]): number {
  const mx = x.reduce((s, v) => s + v, 0) / x.length, my = y.reduce((s, v) => s + v, 0) / y.length;
  let n = 0, dx = 0, dy = 0;
  for (let i = 0; i < x.length; i++) { n += (x[i] - mx) * (y[i] - my); dx += (x[i] - mx) ** 2; dy += (y[i] - my) ** 2; }
  return n / Math.sqrt(dx * dy);
}

function buckets(rows: { score: number; yes: boolean }[], n: number) {
  const sorted = [...rows].sort((a, b) => a.score - b.score);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    const part = sorted.slice(Math.floor((i * sorted.length) / n), Math.floor(((i + 1) * sorted.length) / n));
    out.push(`  ${r2(part[0].score)}–${r2(part.at(-1)!.score)}: ${pct(part.filter((r) => r.yes).length / part.length).padStart(4)} accepted (${part.length} pairs)`);
  }
  return out.join("\n");
}

// Sentences per facet, matching facetTexts() in embed.ts but kept apart.
function sentences(p: any): Record<Facet, string[]> {
  return {
    themes: [...p.themes.map((t: any) => `${t.label}: ${t.note}`), ...p.questions],
    mood: p.mood.map((m: any) => `${m.label}: ${m.note}`),
    aesthetic: [p.aesthetic, ...p.symbols],
    narrative: [p.narrative],
  };
}

async function main() {
  const vectors: Vectors = read("06-embeddings.json").vectors;
  const sim = (a: string, b: string, f: Facet) => dot(vectors[a][f], vectors[b][f]);
  const m0 = new Set((read("02-pairs.json") as { id: string }[]).map((p) => p.id));
  const dir = join(DATA_DIR, "03-judgements", "claude-sonnet-5-5");
  const judged = readdirSync(dir).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")))
    .filter((j) => vectors[j.a] && vectors[j.b])
    .map((j) => {
      const s = Object.fromEntries(FACETS.map((f) => [f, sim(j.a, j.b, f)])) as Record<Facet, number>;
      const vals = FACETS.map((f) => s[f]);
      return { j, yes: j.judgement.verdict === "accept", m0: m0.has(j.pair), s, max: Math.max(...vals), mean: vals.reduce((x, y) => x + y, 0) / vals.length };
    });

  // 1. Milestone 0: every pair of 29 works, judged with judge.v2. Unbiased: nothing was chosen by similarity.
  const all = judged.filter((r) => r.m0);
  console.log(`\n=== 1. Milestone 0: all ${all.length} pairs of 29 works (judge.v2), ${pct(all.filter((r) => r.yes).length / all.length)} accepted ===`);
  console.log(`AUC (0.5 = coin flip, 1 = perfect): max facet ${r2(auc(all.map((r) => ({ score: r.max, yes: r.yes }))))}, mean ${r2(auc(all.map((r) => ({ score: r.mean, yes: r.yes }))))}, ` +
    FACETS.map((f) => `${f} ${r2(auc(all.map((r) => ({ score: r.s[f], yes: r.yes }))))}`).join(", "));
  console.log("Acceptance by similarity (max facet), quintiles:\n" + buckets(all.map((r) => ({ score: r.max, yes: r.yes })), 5));

  // Precision at k: show each work its k most similar works. How many would the judge have accepted?
  const works = [...new Set(all.flatMap((r) => [r.j.a, r.j.b]))];
  for (const k of [1, 3, 5, 8]) {
    let hit = 0, tot = 0;
    for (const w of works) {
      const mine = all.filter((r) => r.j.a === w || r.j.b === w).sort((x, y) => y.max - x.max).slice(0, k);
      hit += mine.filter((r) => r.yes).length; tot += mine.length;
    }
    console.log(`Top ${k} per work by similarity: ${pct(hit / tot)} would be accepted`);
  }

  // 2. Milestone 2 candidates: already the closest pairs. Does similarity still rank within them?
  const cand = judged.filter((r) => !r.m0);
  const v5 = cand.filter((r) => r.j.prompt_version === "judge.v5");
  console.log(`\n=== 2. Milestone 2 candidates (already similarity-picked): ${cand.length} pairs, ${pct(cand.filter((r) => r.yes).length / cand.length)} accepted ===`);
  console.log(`judge.v5 only (${v5.length}): AUC max facet ${r2(auc(v5.map((r) => ({ score: r.max, yes: r.yes }))))}, mean ${r2(auc(v5.map((r) => ({ score: r.mean, yes: r.yes }))))}`);
  console.log("Acceptance by similarity (max facet), judge.v5, quintiles:\n" + buckets(v5.map((r) => ({ score: r.max, yes: r.yes })), 5));
  const byTrig = new Map<string, { n: number; y: number }>();
  for (const r of cand) { const t = String(r.j.trigger ?? "?").split(":")[0]; const e = byTrig.get(t) ?? { n: 0, y: 0 }; e.n++; if (r.yes) e.y++; byTrig.set(t, e); }
  console.log("Acceptance by what triggered the candidate: " + [...byTrig].map(([t, e]) => `${t} ${pct(e.y / e.n)} (${e.n})`).join(", "));

  // 3. Is similarity the same thing as interesting? Among accepts, similarity against the judge's surprise score.
  const acc = judged.filter((r) => r.yes);
  console.log(`\n=== 3. Accepted edges (${acc.length}): similarity vs the judge's scores ===`);
  console.log(`Correlation of max-facet similarity with surprise: ${r2(pearson(acc.map((r) => r.max), acc.map((r) => r.j.judgement.surprise)))}, with specificity: ${r2(pearson(acc.map((r) => r.max), acc.map((r) => r.j.judgement.specificity)))}`);
  for (const u of [1, 2, 3, 4, 5]) {
    const g = acc.filter((r) => r.j.judgement.surprise === u);
    if (g.length) console.log(`  surprise ${u}: ${String(g.length).padStart(3)} edges, mean similarity ${r2(g.reduce((s, r) => s + r.max, 0) / g.length)}`);
  }

  // 4. Sentence-level matches: the best pair of facet sentences, as a stand-in explanation.
  env.cacheDir = join(DATA_DIR, "models");
  const embed = await pipeline("feature-extraction", EMBED_MODEL, { dtype: "fp32" });
  const ids = [...new Set(judged.flatMap((r) => [r.j.a, r.j.b]))];
  const sent = new Map<string, Record<Facet, { text: string; v: number[] }[]>>();
  for (const id of ids) {
    const p = read(join("01-profiles", `${id}.json`)).profile;
    const s = sentences(p);
    const flat = FACETS.flatMap((f) => s[f].map((text) => ({ f, text })));
    const out = (await embed(flat.map((x) => x.text), { pooling: "cls", normalize: true })).tolist() as number[][];
    const rec = Object.fromEntries(FACETS.map((f) => [f, [] as { text: string; v: number[] }[]])) as Record<Facet, { text: string; v: number[] }[]>;
    flat.forEach((x, i) => rec[x.f].push({ text: x.text, v: out[i] }));
    sent.set(id, rec);
  }
  const best = (a: string, b: string) => {
    let top = { score: -1, f: "themes" as Facet, x: "", y: "" };
    for (const f of FACETS) for (const x of sent.get(a)![f]) for (const y of sent.get(b)![f]) {
      const s = dot(x.v, y.v);
      if (s > top.score) top = { score: s, f, x: x.text, y: y.text };
    }
    return top;
  };
  for (const r of judged) (r as any).sentence = best(r.j.a, r.j.b);
  console.log(`\n=== 4. Best matching sentence pair as the score ===`);
  console.log(`AUC on Milestone 0 (all pairs): ${r2(auc(all.map((r) => ({ score: (r as any).sentence.score, yes: r.yes }))))}; on judge.v5 candidates: ${r2(auc(v5.map((r) => ({ score: (r as any).sentence.score, yes: r.yes }))))}`);

  const short = (t: string) => (t.length > 150 ? t.slice(0, 147) + "..." : t);
  const show = (title: string, rows: typeof judged) => {
    console.log(`\n--- ${title} ---`);
    for (const r of rows) {
      const m = (r as any).sentence;
      console.log(`\n${r.j.a}  ↔  ${r.j.b}   [${r.j.judgement.verdict}, sim ${r2(r.max)}, best sentence ${r2(m.score)} on ${m.f}]`);
      console.log(`  A: ${short(m.x)}\n  B: ${short(m.y)}`);
      console.log(`  Judge: ${short(r.j.judgement.explanation)}`);
    }
  };
  const bySent = [...v5].sort((x, y) => (y as any).sentence.score - (x as any).sentence.score);
  show("Highest sentence matches the judge ACCEPTED", bySent.filter((r) => r.yes).slice(0, 4));
  show("Highest sentence matches the judge REJECTED", bySent.filter((r) => !r.yes).slice(0, 4));
  show("Accepted edges with surprise 5 (the judge's most interesting): what similarity sees", acc.filter((r) => r.j.judgement.surprise >= 5).sort((x, y) => x.max - y.max).slice(0, 3));
}

await main();

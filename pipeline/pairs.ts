// Step 5a: every unordered pair of works (D1: judge all pairs, no embedding candidates in M0).
// Free: no model calls. Writes pipeline/data/02-pairs.json with the documented links between the
// two works (based on, influenced by, shared creators), so the judge does not mistake a fact for an idea.
// Pairs are in a fixed shuffled order (by hash of the pair id), so judging the first N gives a mixed sample.
//
//   npx tsx pipeline/pairs.ts

import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadWorks } from "./lib/works.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");

interface Raw {
  id: string;
  qid: string;
  title: string;
  year: number;
  creators: { qid: string; role: string; label: string }[];
  based_on: { qid: string; label: string }[];
  influenced_by: { qid: string; label: string }[];
}

export interface Pair {
  id: string; // "<a>__<b>", a < b
  a: string;
  b: string;
  facts: string[]; // documented links, in plain words
}

export function pairId(a: string, b: string): string {
  return a < b ? `${a}__${b}` : `${b}__${a}`;
}

export function facts(x: Raw, y: Raw): string[] {
  const name = (r: Raw) => `${r.title} (${r.year})`;
  const out: string[] = [];
  for (const [from, to] of [[x, y], [y, x]]) {
    if (from.based_on.some((r) => r.qid === to.qid)) out.push(`${name(from)} is based on ${name(to)}`);
    if (from.influenced_by.some((r) => r.qid === to.qid)) out.push(`${name(from)} was influenced by ${name(to)}`);
  }
  const yCreators = new Set(y.creators.map((c) => c.qid));
  const shared = [...new Map(x.creators.filter((c) => yCreators.has(c.qid)).map((c) => [c.qid, c.label])).values()];
  for (const creator of shared) out.push(`both by ${creator}`);
  return out;
}

export function allPairs(raws: Raw[]): Pair[] {
  const sorted = [...raws].sort((p, q) => (p.id < q.id ? -1 : 1));
  const pairs: Pair[] = [];
  for (let i = 0; i < sorted.length; i++)
    for (let j = i + 1; j < sorted.length; j++)
      pairs.push({ id: pairId(sorted[i].id, sorted[j].id), a: sorted[i].id, b: sorted[j].id, facts: facts(sorted[i], sorted[j]) });
  const rank = (p: Pair) => createHash("sha256").update(p.id).digest("hex");
  return pairs.sort((p, q) => (rank(p) < rank(q) ? -1 : 1));
}

function main() {
  const raws: Raw[] = loadWorks().map((w) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${w.id}.json`), "utf8")));
  const pairs = allPairs(raws);
  writeFileSync(join(DATA_DIR, "02-pairs.json"), JSON.stringify(pairs, null, 2) + "\n");
  console.log(`Wrote ${pairs.length} pairs. With documented links:`);
  for (const p of pairs.filter((p) => p.facts.length)) console.log(`  ${p.id}: ${p.facts.join("; ")}`);
}

if (import.meta.main) main();

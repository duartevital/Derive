// Step 6a (plan: "Step 6: Automatic filters"): free, no model calls.
// Reads the accepted judgements and writes pipeline/data/04-filtered.json: every accepted edge with
// `dropped` (a reason, or null) and `flags` (shown to the rater, never a reason to drop on their own).
//
//   npx tsx pipeline/filter.ts

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { wordCount } from "./judge.ts";
import { mediumWordsIn } from "./profile.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
export const JUDGE_DIR = join(DATA_DIR, "03-judgements", "claude-sonnet-5-5");
const MIN_SPECIFICITY = 3;
const MAX_WORDS = 40;
const DUPLICATE_OVERLAP = 0.5; // share of content words two explanations have in common

export interface FilteredEdge {
  pair: string;
  a: string;
  b: string;
  model: string;
  prompt_version: string;
  judgement: any;
  dropped: string | null;
  flags: string[];
}

// Capitalised words that do not start a sentence: names of characters, places, things.
export function properNouns(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/[A-Z][\p{L}'’-]*/gu)) {
    const before = text.slice(0, m.index).trimEnd();
    if (before === "" || /[.!?]$/.test(before)) continue;
    out.add(m[0].replace(/['’]s$/, ""));
  }
  return [...out];
}

export function unknownNames(explanation: string, sourceText: string): string[] {
  return properNouns(explanation).filter((name) => !new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u").test(sourceText));
}

const STOP = new Set("about after also another before being both each from have into its more most only other over same such than that their them then there these they this those through what when where which while with without would".split(" "));

// Lower-case content words, leaving out names: two edges of the same work share its names, not boilerplate.
export function contentWords(text: string): Set<string> {
  const names = new Set(properNouns(text).map((n) => n.toLowerCase()));
  return new Set((text.toLowerCase().match(/\p{L}+/gu) ?? []).filter((w) => w.length >= 4 && !STOP.has(w) && !names.has(w)));
}

export function overlap(x: Set<string>, y: Set<string>): number {
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.max(1, Math.min(x.size, y.size));
}

function sourceText(id: string): string {
  const raw = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${id}.json`), "utf8"));
  const profile = readFileSync(join(DATA_DIR, "01-profiles", `${id}.json`), "utf8");
  return [raw.title, ...raw.creators.map((c: any) => c.label), ...raw.wikipedia.sections.map((s: any) => s.text), profile].join("\n");
}

export function loadAccepted(): any[] {
  return readdirSync(JUDGE_DIR)
    .map((f) => JSON.parse(readFileSync(join(JUDGE_DIR, f), "utf8")))
    .filter((r) => r.judgement.verdict === "accept");
}

function main() {
  const accepted = loadAccepted();
  const words = accepted.map((r) => contentWords(r.judgement.explanation));
  const edges: FilteredEdge[] = accepted.map((r, i) => {
    const j = r.judgement;
    const flags: string[] = [];
    if (wordCount(j.explanation) > MAX_WORDS) flags.push(`over ${MAX_WORDS} words`);
    const medium = mediumWordsIn(j.explanation);
    if (medium.length) flags.push(`names medium: ${medium.join(", ")}`);
    const unknown = unknownNames(j.explanation, sourceText(r.a) + "\n" + sourceText(r.b));
    if (unknown.length) flags.push(`name not in sources: ${unknown.join(", ")}`);
    const dupes = accepted.filter((_, k) => k !== i && overlap(words[i], words[k]) >= DUPLICATE_OVERLAP).map((o) => o.pair);
    if (dupes.length) flags.push(`similar to: ${dupes.join(", ")}`);
    return {
      pair: r.pair,
      a: r.a,
      b: r.b,
      model: r.model,
      prompt_version: r.prompt_version,
      judgement: j,
      dropped: j.specificity < MIN_SPECIFICITY ? `specificity ${j.specificity} < ${MIN_SPECIFICITY}` : null,
      flags,
    };
  });
  writeFileSync(join(DATA_DIR, "04-filtered.json"), JSON.stringify(edges, null, 2) + "\n");

  const count = (label: string) => edges.filter((e) => e.flags.some((f) => f.startsWith(label))).length;
  console.log(`${edges.length} accepted edges: ${edges.filter((e) => e.dropped).length} dropped, ${edges.filter((e) => e.flags.length).length} flagged.`);
  for (const label of ["over", "names medium", "name not in sources", "similar to"]) console.log(`  ${label}: ${count(label)}`);
}

if (import.meta.main) main();

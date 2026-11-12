// Step 5b (plan: "Step 5: Pair judge"): one model call per pair, given the two facet profiles and the
// documented links. Reads 02-pairs.json (Milestone 0) or, with --candidates, 02-candidates.json
// (Milestone 2 step 13), plus 01-profiles/; writes 03-judgements/<model>/<pair id>.json.
// Prints each verdict, then the acceptance rate by dimension.
//
//   npx tsx pipeline/judge.ts --model claude-sonnet-5-5 --candidates --limit 150  next 150 unjudged candidates
//   npx tsx pipeline/judge.ts --model claude-sonnet-5-5 soma-2015__stalker-1979    selected pairs
//   add --out 03-judgements-dryrun/v3 to try a new prompt version without touching the real judgements
//   add --shard 1/2 in one window and --shard 2/2 in another to run two batches in parallel
// Pairs that already have a judgement file are skipped (--force judges them again); --limit counts only
// pairs still to judge, so repeating a command continues where the last run stopped. Each run also stops
// at MAX_RUN_CALLS. --dry prints the calls and expected tokens without calling.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { notDone, PER_CALL, quote } from "./lib/skip.ts";
import type { Candidate } from "./candidates.ts";
import type { Pair } from "./pairs.ts";
import { mediumWordsIn } from "./profile.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
// v1: 10-pair dry run. v2: explanation at most 2 sentences and 40 words.
// v3 (Milestone 2, D13): no spoilers, character traits as concrete elements, question edges open with the
// question, and a `spoiler` field for links that only work through a twist.
// v4 (D14): name the anchor in each work (character and trait, place, object), plain style without the
// habits of machine-written prose, up to 3 sentences. v5: aim for about 30 words; a character turning
// against the others counts as a spoiler.
export const PROMPT_VERSION = "judge.v5";
const EFFORT: Effort = "medium";

export const Judgement = z.object({
  verdict: z.enum(["accept", "reject"]),
  dimension: z.enum(["theme", "question", "mood", "aesthetic", "narrative"]),
  explanation: z.string(),
  evidence_a: z.string(),
  evidence_b: z.string(),
  specificity: z.number().int().min(1).max(5),
  surprise: z.number().int().min(1).max(5),
  critic_objection: z.string().nullable(),
  spoiler: z.boolean(),
});
export type Judgement = z.infer<typeof Judgement>;

// The judge sees the facets only: not the confidence or the list of unsupported claims.
export function workBlock(label: "A" | "B", file: any): string {
  const { confidence, unsupported, ...facets } = file.profile;
  return `# Work ${label}: ${file.title} (${file.year}, ${file.medium})\n\n${JSON.stringify(facets, null, 1)}`;
}

export function userMessage(pair: Pair, a: any, b: any): string {
  const facts = pair.facts.length ? pair.facts.map((f) => `- ${f}`).join("\n") : "none";
  return `${workBlock("A", a)}\n\n${workBlock("B", b)}\n\n# Documented links\n\n${facts}`;
}

function loadProfile(id: string): any {
  const file = JSON.parse(readFileSync(join(DATA_DIR, "01-profiles", `${id}.json`), "utf8"));
  const raw = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${id}.json`), "utf8"));
  return { ...file, year: raw.year };
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

// D14: habits of machine-written prose the prompts forbid but cannot always prevent. Flagged, not fixed.
const STYLE_ISSUES: [string, RegExp][] = [
  ["semicolon", /;/],
  ["dash", /[\u2014\u2013]|\s-\s/],
  [", and", /, and\b/],
  ["opens with Both/Each", /^(Both|Each)\b/],
  // "One follows a note, the other a letter", but not "the other innies" or "each blaming the other".
  ["one … the other", /\bone\b[^.?!]*\bthe other\b|\bthe former\b|\bthe latter\b/i],
];

export function styleIssuesIn(text: string): string[] {
  return STYLE_ISSUES.filter(([, re]) => re.test(text)).map(([name]) => name);
}

export function sentenceCount(text: string): number {
  // A stop after a title or an initial ("Mr. Chow", "Josef K. is") does not end a sentence.
  return (text.replace(/\b(Mr|Mrs|Ms|Dr|St|Sgt|Jr|Sr|vs|[A-Z])\./g, "$1").match(/[.?!](?=\s|$)/g) ?? []).length;
}

export function explanationFlags(text: string): string[] {
  const medium = mediumWordsIn(text);
  return [wordCount(text) > 40 ? "OVER-40-WORDS" : "", sentenceCount(text) > 3 ? "OVER-3-SENTENCES" : "", medium.length ? `medium words: ${medium.join(",")}` : "", ...styleIssuesIn(text).map((s) => `style: ${s}`)].filter(Boolean);
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { model: { type: "string" }, limit: { type: "string" }, candidates: { type: "boolean", default: false }, out: { type: "string" }, shard: { type: "string" }, force: { type: "boolean", default: false }, dry: { type: "boolean", default: false } } });
  const model = values.model as Model | undefined;
  if (!model) throw new Error("Pass --model (claude-haiku-5-5 or claude-sonnet-5-5)");
  const source = values.candidates ? "02-candidates.json" : "02-pairs.json";
  const all: (Pair & Partial<Pick<Candidate, "trigger" | "score">>)[] = JSON.parse(readFileSync(join(DATA_DIR, source), "utf8"));
  const selected = positionals.length
    ? positionals.map((id) => {
        const p = all.find((p) => p.id === id);
        if (!p) throw new Error(`No pair ${id} in ${source}`);
        return p;
      })
    : all;
  // --shard 1/2 and --shard 2/2 split the pairs by position in the source file, so two runs in parallel
  // never take the same pair, whenever each starts.
  const [part, parts] = (values.shard ?? "1/1").split("/").map(Number);
  if (!(parts >= 1 && part >= 1 && part <= parts)) throw new Error(`--shard must look like 1/2, got ${values.shard}`);
  const sharded = selected.filter((p) => all.indexOf(p) % parts === part - 1);
  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  // --out writes elsewhere (a dry run of a new prompt); the default folder holds the judgements export uses.
  const outDir = join(DATA_DIR, values.out ?? join("03-judgements", model));
  const { todo, skipped } = notDone(sharded,(p) => join(outDir, `${p.id}.json`), values.force);
  const pairs = todo.slice(0, values.limit ? Number(values.limit) : todo.length);
  console.log(`${source}: ${skipped} pair(s) already judged, ${todo.length} left. This run: ${quote(pairs.length, PER_CALL.judge)}.`);
  if (values.dry) return;
  mkdirSync(outDir, { recursive: true });

  const done: Judgement[] = [];
  for (const pair of pairs) {
    const a = loadProfile(pair.a);
    const b = loadProfile(pair.b);
    const res = await callLLM({ model, promptVersion: PROMPT_VERSION, system, user: userMessage(pair, a, b), schema: Judgement, effort: EFFORT, label: `judge:${pair.id}` });
    const j = res.output;
    writeFileSync(
      join(outDir, `${pair.id}.json`),
      JSON.stringify({ pair: pair.id, a: pair.a, b: pair.b, model: res.model, prompt_version: res.promptVersion, effort: EFFORT, profile_versions: [a.prompt_version, b.prompt_version], ...(pair.trigger && { trigger: pair.trigger, trigger_score: pair.score }), judgement: j }, null, 2) + "\n",
    );
    done.push(j);
    const flags = j.verdict === "accept" ? explanationFlags(j.explanation) : [];
    console.log(`${j.verdict.padEnd(6)} ${j.dimension.padEnd(9)} s${j.specificity} u${j.surprise}  ${pair.id}  ${res.cached ? "(cached) " : ""}${flags.join("  ")}`);
    if (j.verdict === "accept") console.log(`       ${j.explanation}`);
  }

  const accepted = done.filter((j) => j.verdict === "accept");
  console.log(`\nAccepted ${accepted.length} of ${done.length} (${Math.round((100 * accepted.length) / Math.max(done.length, 1))}%).`);
  for (const d of Judgement.shape.dimension.options) {
    const n = accepted.filter((j) => j.dimension === d).length;
    if (n) console.log(`  ${d}: ${n}`);
  }
}

if (import.meta.main) await main();

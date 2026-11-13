// Milestone 3 step 6, after influences.ts: one small call per article with candidate sentences, asking which
// sentences state a real influence and in which direction. Only the sentences, their context and the titles go in.
// Reads 07-influence-candidates.json, writes 07-influences.json (the confirmed ones, for export.ts).
// Add-only (more-works-1.md D8): 07-influences.json keeps a `checked` list of the sentences already sent. A run
// sends only unchecked sentences (a new work's article, or an old article's sentence that now links to a new
// work) and adds what it confirms to the influences already there.
//
//   npx tsx pipeline/extract-influences.ts --dry     calls and expected tokens
//   npx tsx pipeline/extract-influences.ts           all unchecked sentences

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { Candidate } from "./influences.ts";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { quote } from "./lib/skip.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
export const PROMPT_VERSION = "influence.v1";
const MODEL: Model = "claude-haiku-5-5";
const EFFORT: Effort = "low";
// The CLI adds about 2.5k input tokens per call; the sentences are a few hundred.
const PER_CALL = { input: 3_500, output: 300 };

export const Verdicts = z.object({
  items: z.array(z.object({ n: z.number().int(), target: z.string(), influence: z.boolean(), influenced: z.string() })),
});

export interface ArticleCandidates {
  work: string;
  title: string; // the Wikipedia article title
  revid: number;
  candidates: Candidate[];
}

// A confirmed influence: `source` was influenced by `target`, as the quoted sentence states.
export interface Influence {
  source: string;
  target: string;
  sentence: string;
  section: string;
  article: string;
  revid: number;
}

// A sentence is checked once for its exact set of linked works; a new link in it sends it again.
export const candidateKey = (work: string, c: Candidate): string => `${work}|${c.sentence}|${[...c.targets].sort().join(",")}`;

export function unchecked(articles: ArticleCandidates[], checked: Set<string>): ArticleCandidates[] {
  return articles
    .map((a) => ({ ...a, candidates: a.candidates.filter((c) => !checked.has(candidateKey(a.work, c))) }))
    .filter((a) => a.candidates.length);
}

// Earlier influences first; a pair found again is not added twice.
export function mergeInfluences(before: Influence[], found: Influence[]): Influence[] {
  const out = [...before];
  for (const f of found) if (!out.some((o) => o.source === f.source && o.target === f.target)) out.push(f);
  return out;
}

export function userMessage(a: ArticleCandidates, title: (id: string) => string): string {
  const lines = [`Article's work: ${a.work} = ${title(a.work)}`, ""];
  a.candidates.forEach((c, i) => {
    lines.push(`Sentence ${i + 1}${c.context ? ` (sentence before: ${c.context})` : ""}`, `  ${c.sentence}`);
    lines.push(`  Mentioned works: ${c.targets.map((t) => `${t} = ${title(t)}`).join("; ")}`, "");
  });
  return lines.join("\n").trim();
}

// Keeps only verdicts that name a listed sentence and target, with a direction that is one of the two works.
export function confirmed(a: ArticleCandidates, items: z.infer<typeof Verdicts>["items"]): Influence[] {
  const out: Influence[] = [];
  for (const v of items) {
    const c = a.candidates[v.n - 1];
    if (!v.influence || !c?.targets.includes(v.target) || ![a.work, v.target].includes(v.influenced)) continue;
    const [source, target] = v.influenced === a.work ? [a.work, v.target] : [v.target, a.work];
    if (!out.some((o) => o.source === source && o.target === target))
      out.push({ source, target, sentence: c.sentence, section: c.section, article: a.title, revid: a.revid });
  }
  return out;
}

async function main() {
  const { values } = parseArgs({ options: { dry: { type: "boolean", default: false } } });
  const every: ArticleCandidates[] = JSON.parse(readFileSync(join(DATA_DIR, "07-influence-candidates.json"), "utf8"));
  const outFile = join(DATA_DIR, "07-influences.json");
  const before: { influences: Influence[]; checked?: string[] } = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : { influences: [] };
  const checked = new Set(before.checked ?? []);
  const articles = unchecked(every, checked);
  const sentences = articles.reduce((n, a) => n + a.candidates.length, 0);
  console.log(`${every.length} articles with candidates; ${articles.length} with ${sentences} unchecked sentence(s). This run: ${quote(articles.length, PER_CALL)} (cached calls are free).`);
  for (const a of articles) console.log(`  ${a.work}: ${a.candidates.length}`);
  if (values.dry || !articles.length) return;

  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  const title = (id: string) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${id}.json`), "utf8")).title;
  const found: Influence[] = [];
  for (const a of articles) {
    const res = await callLLM({ model: MODEL, promptVersion: PROMPT_VERSION, system, user: userMessage(a, title), schema: Verdicts, effort: EFFORT, label: `influence:${a.work}` });
    const got = confirmed(a, res.output.items);
    found.push(...got);
    for (const c of a.candidates) checked.add(candidateKey(a.work, c));
    console.log(`${a.work}: ${got.length} influence(s) from ${a.candidates.length} sentence(s)${res.cached ? " (cached)" : ""}`);
    for (const f of got) console.log(`   ${f.source} influenced by ${f.target}`);
    // Written after every call, so a stopped run keeps what it has done.
    const influences = mergeInfluences(before.influences, found);
    writeFileSync(outFile, JSON.stringify({ model: MODEL, prompt_version: PROMPT_VERSION, influences, checked: [...checked].sort() }, null, 2) + "\n");
  }
  console.log(`\n${found.length} influence(s) confirmed in this run, ${mergeInfluences(before.influences, found).length} in all.`);
}

if (import.meta.main) await main();

// Milestone 3: the spoiler pass for `embodies` edges, which the judged-edge pass (Milestone 2 D13) never covered.
// Their explanations are profile notes, and some give endings away. Small calls, 10 edges each: the work's
// title, the concept's name and definition, and the current line. Writes 05-embodies-despoiled.json, keyed by
// edge id with the line it rewrote; export.ts (`applyRewrites`) uses a rewrite only while that line is unchanged.
//
//   npx tsx pipeline/despoil-embodies.ts --dry        calls and expected tokens
//   npx tsx pipeline/despoil-embodies.ts --limit 1    the next batch only
//   npx tsx pipeline/despoil-embodies.ts              all that are left

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import type { Concept } from "./concepts.ts";
import { embodiesEdges } from "./export.ts";
import { explanationFlags } from "./judge.ts";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { quote } from "./lib/skip.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
const OUT = join(DATA_DIR, "05-embodies-despoiled.json");
export const PROMPT_VERSION = "despoil-embodies.v1";
const MODEL: Model = "claude-sonnet-5-5"; // spotting a twist needs knowledge of the work, as in D13
const EFFORT: Effort = "medium";
const BATCH = 10;
const PER_CALL = { input: 4_000, output: 1_200 };

export const Rewrites = z.object({
  items: z.array(z.object({ n: z.number().int(), explanation: z.string(), spoiler: z.boolean(), changed: z.string().nullable() })),
});

export interface Rewrite {
  before: string; // the line this rewrites; a changed source line makes the rewrite stale
  explanation: string;
  spoiler: boolean;
  changed: string | null;
}

export interface RewriteFile {
  model: Model;
  prompt_version: string;
  rewrites: Record<string, Rewrite>;
}

export function userMessage(items: { title: string; concept: Concept; explanation: string }[]): string {
  return items
    .map((it, i) => [`Item ${i + 1}`, `Work: ${it.title}`, `Concept: ${it.concept.name}: ${it.concept.definition}`, `Line: ${it.explanation}`].join("\n"))
    .join("\n\n");
}

async function main() {
  const { values } = parseArgs({ options: { limit: { type: "string" }, dry: { type: "boolean", default: false } } });
  const concepts: Concept[] = JSON.parse(readFileSync(join(DATA_DIR, "05-concepts.json"), "utf8")).kept;
  const titles = new Map(readdirSync(join(DATA_DIR, "00-raw")).map((f) => { const r = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8")); return [r.id as string, r.title as string]; }));
  const file: RewriteFile = existsSync(OUT) ? JSON.parse(readFileSync(OUT, "utf8")) : { model: MODEL, prompt_version: PROMPT_VERSION, rewrites: {} };
  const all = concepts.flatMap((c) => embodiesEdges(c, "").map((e) => ({ edge: e, concept: c, title: titles.get(e.source) ?? e.source })));
  const todo = all.filter(({ edge }) => file.rewrites[edge.id]?.before !== edge.explanation);
  const batches: (typeof todo)[] = [];
  for (let i = 0; i < todo.length; i += BATCH) batches.push(todo.slice(i, i + BATCH));
  const run = batches.slice(0, values.limit ? Number(values.limit) : batches.length);
  console.log(`${all.length} embodies edges; ${all.length - todo.length} already rewritten, ${todo.length} left in ${batches.length} batches. This run: ${quote(run.length, PER_CALL)}.`);
  if (values.dry) return;

  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  for (const [b, batch] of run.entries()) {
    const res = await callLLM({
      model: MODEL, promptVersion: PROMPT_VERSION, system, schema: Rewrites, effort: EFFORT, label: `despoil-embodies:${b}:${batch[0].edge.id}`,
      user: userMessage(batch.map(({ title, concept, edge }) => ({ title, concept, explanation: edge.explanation }))),
    });
    for (const out of res.output.items) {
      const it = batch[out.n - 1];
      if (!it) continue;
      file.rewrites[it.edge.id] = { before: it.edge.explanation, explanation: out.explanation, spoiler: out.spoiler, changed: out.changed };
      const flags = [...explanationFlags(out.explanation), out.spoiler ? "SPOILER" : ""].filter(Boolean).join("  ");
      console.log(`${it.edge.id}  ${out.changed ? "changed" : "same"}  ${flags}\n   before: ${it.edge.explanation}\n   after:  ${out.explanation}`);
    }
    writeFileSync(OUT, JSON.stringify(file, null, 2) + "\n"); // after every batch, so a stop loses nothing
  }
}

if (import.meta.main) await main();

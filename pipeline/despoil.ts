// Milestone 2 step 13 (milestone-2.md D13): one small call per edge accepted with judge.v2, rewriting its
// explanation without spoilers, with question edges opening on the question, and marking links that only
// work through a twist. Cheaper than judging again: the call sees two titles, the dimension, the explanation
// and the evidence, not the profiles. The original judgement file is kept.
// Reads 03-judgements/<model>/, writes 03-despoiled/<pair id>.json. Finished pairs are skipped.
//
//   npx tsx pipeline/despoil.ts --dry               calls and expected tokens
//   npx tsx pipeline/despoil.ts --limit 5           the next 5
//   npx tsx pipeline/despoil.ts <pair id> ...       selected pairs
//   npx tsx pipeline/despoil.ts --fix               once more for rewrites the code check flags
//   npx tsx pipeline/despoil.ts                     all that are left

import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { quote } from "./lib/skip.ts";
import { explanationFlags } from "./judge.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
// v2 (D14): also names the anchor in each work and follows the plain style; up to 3 sentences.
// v3: aim for about 30 words; a character turning against the others counts as a spoiler.
export const PROMPT_VERSION = "despoil.v3";
const MODEL: Model = "claude-sonnet-5-5";
const EFFORT: Effort = "medium";
const JUDGE_DIR = join(DATA_DIR, "03-judgements", MODEL);
const OUT_DIR = join(DATA_DIR, "03-despoiled");
// Measured on the first 5 calls: the CLI adds most of the input; the prompt and edge are under 1k tokens.
const PER_CALL = { input: 3_250, output: 800 };

export const Rewrite = z.object({ explanation: z.string(), spoiler: z.boolean(), changed: z.string().nullable() });

export function userMessage(titleA: string, titleB: string, j: { dimension: string; explanation: string; evidence_a: string; evidence_b: string }): string {
  return [
    `Work A: ${titleA}`,
    `Work B: ${titleB}`,
    `Dimension: ${j.dimension}`,
    `Explanation: ${j.explanation}`,
    `Evidence in A: ${j.evidence_a}`,
    `Evidence in B: ${j.evidence_b}`,
  ].join("\n");
}

async function main() {
  const { values, positionals } = parseArgs({ allowPositionals: true, options: { limit: { type: "string" }, dry: { type: "boolean", default: false }, fix: { type: "boolean", default: false } } });
  const accepted = readdirSync(JUDGE_DIR)
    .map((f) => JSON.parse(readFileSync(join(JUDGE_DIR, f), "utf8")))
    .filter((j) => j.judgement.verdict === "accept" && (j.prompt_version === "judge.v2" || (values.fix && j.prompt_version === "judge.v5")))
    .filter((j) => !positionals.length || positionals.includes(j.pair))
    .sort((x, y) => (x.pair < y.pair ? -1 : 1));
  // A rewrite from an older prompt version (the despoil.v1 trial) counts as not done.
  const current = (j: any) => {
    try {
      return JSON.parse(readFileSync(join(OUT_DIR, `${j.pair}.json`), "utf8")).prompt_version === PROMPT_VERSION;
    } catch {
      return false;
    }
  };
  // --fix: one more call for each line the code check flags, told what to fix: a current rewrite, or a
  // judge.v5 explanation (already written to the rules, so never rewritten in full). "the other" is left
  // out here: in the first run it only flagged correct uses ("the other innies").
  const latest = (j: any): string => (current(j) ? JSON.parse(readFileSync(join(OUT_DIR, `${j.pair}.json`), "utf8")).explanation : j.judgement.explanation);
  const issues = (j: any): string[] => explanationFlags(latest(j)).filter((f) => !f.includes("the other"));
  const todo = values.fix
    ? accepted.filter((j) => (current(j) || j.prompt_version === "judge.v5") && issues(j).length)
    : accepted.filter((j) => !current(j));
  const skipped = accepted.length - todo.length;
  const run = todo.slice(0, values.limit ? Number(values.limit) : todo.length);
  console.log(`${accepted.length} accepts; ${skipped} ${values.fix ? "pass the check" : "already rewritten"}, ${todo.length} left. This run: ${quote(run.length, PER_CALL)}.`);
  if (values.dry) return;

  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  const title = (id: string) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${id}.json`), "utf8")).title;
  mkdirSync(OUT_DIR, { recursive: true });
  for (const j of run) {
    const fixing = values.fix ? issues(j) : [];
    const input = values.fix ? { ...j.judgement, explanation: latest(j) } : j.judgement;
    const note = fixing.length ? `\n\nThis line breaks the rules: ${fixing.join(", ")}. Fix that and keep the rest.` : "";
    const res = await callLLM({ model: MODEL, promptVersion: PROMPT_VERSION, system, user: userMessage(title(j.a), title(j.b), input) + note, schema: Rewrite, effort: EFFORT, label: `despoil:${j.pair}` });
    // A judge.v5 spoiler mark stays: the rewrite sees less of the works than the judge did.
    const r = { ...res.output, spoiler: res.output.spoiler || j.judgement.spoiler === true };
    writeFileSync(join(OUT_DIR, `${j.pair}.json`), JSON.stringify({ pair: j.pair, model: res.model, prompt_version: res.promptVersion, before: j.judgement.explanation, ...(fixing.length ? { fixed: fixing } : {}), ...r }, null, 2) + "\n");
    const flags = [...explanationFlags(r.explanation), r.spoiler ? "SPOILER" : ""].filter(Boolean).join("  ");
    console.log(`${j.pair}  ${r.changed ? "changed" : "same"}  ${flags}\n   ${r.explanation}`);
  }
}

if (import.meta.main) await main();

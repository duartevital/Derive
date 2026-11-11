// Step 4 (plan: "Step 1: Facet profile"): one model call per work, grounded in the ingested source text.
// Reads pipeline/data/00-raw/<id>.json, writes pipeline/data/01-profiles/<id>.json.
// Prints confidence, unsupported-claim count and medium words found, per work.
//
//   npx tsx pipeline/profile.ts --model claude-sonnet-5-5                  all works
//   npx tsx pipeline/profile.ts --model claude-haiku-5-5 --out 01-profiles-dryrun/haiku blade-runner-2049-2017
//   add --dry to print the calls and expected tokens without calling
// Works that already have a profile file are skipped; --force profiles them again.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { notDone, PER_CALL, quote } from "./lib/skip.ts";
import { loadWorks } from "./lib/works.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
// v1: dry run only (pipeline/data/01-profiles-dryrun). v2: plain-string prose fields, no critics or reviewers.
export const PROMPT_VERSION = "profile.v2";
const EFFORT: Effort = "medium";

const Labelled = z.object({ label: z.string(), note: z.string() });
export const Profile = z.object({
  themes: z.array(Labelled),
  questions: z.array(z.string()),
  mood: z.array(Labelled),
  aesthetic: z.string(),
  narrative: z.string(),
  world: z.string().nullable(),
  symbols: z.array(z.string()),
  confidence: z.enum(["high", "medium", "low"]),
  unsupported: z.array(z.string()),
});
export type Profile = z.infer<typeof Profile>;

// Words that give away the medium. The prompt forbids them; this reports any that slip through.
const MEDIUM_WORDS = /\b(films?|movies?|cinema\w*|novels?|novellas?|books?|albums?|songs?|tracks?|lyrics?|games?|gameplay|players?|readers?|viewers?|listeners?|audiences?|chapters?|scenes?|shots?|prose|episodes?|critics?|reviewers?)\b/gi;

export function mediumWordsIn(text: string): string[] {
  return [...new Set((text.match(MEDIUM_WORDS) ?? []).map((w) => w.toLowerCase()))];
}

export function mediumWords(profile: Profile): string[] {
  const { confidence, unsupported, ...facets } = profile;
  return mediumWordsIn(JSON.stringify(facets));
}

// The model sometimes JSON-encodes a prose field inside the string: "\"text\"" or "[\"a\", \"b\"]".
// The prompt cannot stop it, so unwrap it here.
export function unwrapProse(s: string): string {
  try {
    const v = JSON.parse(s);
    if (typeof v === "string") return unwrapProse(v);
    if (Array.isArray(v) && v.every((x) => typeof x === "string")) return v.join(" ");
  } catch {}
  return s;
}

export function cleanProfile(p: Profile): Profile {
  return { ...p, aesthetic: unwrapProse(p.aesthetic), narrative: unwrapProse(p.narrative), world: p.world === null ? null : unwrapProse(p.world) };
}

export function userMessage(raw: any): string {
  const creators = raw.creators.map((c: any) => `${c.label} (${c.role})`).join(", ");
  const sections = raw.wikipedia.sections.map((s: any) => `## ${s.heading || "Lead"}\n\n${s.text}`).join("\n\n");
  return [
    `Title: ${raw.title}`,
    `Year: ${raw.year}`,
    `Medium: ${raw.medium} (for your understanding only; do not name it in the profile)`,
    `Creators: ${creators || "unknown"}`,
    "",
    `# Source text: English Wikipedia, "${raw.wikipedia.title}"`,
    "",
    sections,
  ].join("\n");
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { model: { type: "string" }, out: { type: "string", default: "01-profiles" }, force: { type: "boolean", default: false }, dry: { type: "boolean", default: false } },
  });
  const model = values.model as Model | undefined;
  if (!model) throw new Error("Pass --model (claude-haiku-5-5 or claude-sonnet-5-5)");
  const outDir = join(DATA_DIR, values.out!);
  const { todo: ids, skipped } = notDone(positionals.length ? positionals : loadWorks().map((w) => w.id), (id) => join(outDir, `${id}.json`), values.force);
  console.log(`${skipped} work(s) already profiled, skipped. To do: ${quote(ids.length, PER_CALL.profile)}.`);
  if (values.dry) return;
  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");

  for (const id of ids) {
    const raw = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", `${id}.json`), "utf8"));
    const res = await callLLM({ model, promptVersion: PROMPT_VERSION, system, user: userMessage(raw), schema: Profile, effort: EFFORT, label: `profile:${id}` });
    const profile = cleanProfile(res.output);
    const out = {
      id,
      qid: raw.qid,
      title: raw.title,
      medium: raw.medium,
      model: res.model,
      prompt_version: res.promptVersion,
      effort: EFFORT,
      source: { url: raw.wikipedia.url, revision_id: raw.wikipedia.revision_id },
      profile,
    };
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, `${id}.json`), JSON.stringify(out, null, 2) + "\n");

    const leaks = mediumWords(profile);
    const listInString = [profile.aesthetic, profile.narrative, profile.world ?? ""].some((s) => /^\s*["[]/.test(s));
    const flags = [res.output.confidence === "low" && "LOW", leaks.length && `medium words: ${leaks.join(",")}`, listInString && "LIST-IN-STRING"].filter(Boolean);
    console.log(`${res.output.confidence.padEnd(7)} ${id.padEnd(42)} ${String(res.output.unsupported.length).padStart(2)} unsupported  ${res.cached ? "(cached) " : ""}${flags.join("  ")}`);
  }
  console.log(`\nWrote ${ids.length} profile(s) to ${outDir}. Tokens per call are in pipeline/data/calls.jsonl.`);
}

if (import.meta.main) await main();

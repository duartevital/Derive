// Milestone 2 step 1 (plan: AI_ARCHITECTURE.md "Step 2: Concepts", per milestone-2.md D1 to D3):
// one model call groups the profile labels of all works into concepts. No embeddings.
// Reads pipeline/data/01-profiles/, writes pipeline/data/05-concepts.json.
// Free checks after the call: unknown or reused label ids, works per concept (drops concepts on
// fewer than 2 works, flags those above the cap), unused labels, works with no concept.
//
//   npx tsx pipeline/concepts.ts --dry      print the input size, no model call
//   npx tsx pipeline/concepts.ts            one call (cached after the first run)

import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { callLLM, type Effort, type Model } from "./lib/llm.ts";
import { mediumWordsIn } from "./profile.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
// v1: concepts hugged adaptation pairs and skipped most albums. v2: adaptations and media given, every work covered.
export const PROMPT_VERSION = "concepts.v2";
const MODEL: Model = "claude-sonnet-5-5";
const EFFORT: Effort = "medium";
export const MIN_WORKS = 2;
export const MAX_WORKS = 5; // D3: 15% of 29 works is about 4, too tight at this size

export type LabelKind = "theme" | "mood" | "question" | "symbol";

export interface Label {
  id: string; // "L001"
  work: string; // work id
  kind: LabelKind;
  text: string;
  note?: string; // themes and moods carry a per-work note from the profile
}

export interface ProfileFile {
  id: string;
  title: string;
  medium: string;
  profile: {
    themes: { label: string; note: string }[];
    mood: { label: string; note: string }[];
    questions: string[];
    symbols: string[];
  };
}

// Stable order: works by id, then themes, moods, questions, symbols as in the profile.
export function buildLabels(profiles: ProfileFile[]): Label[] {
  const out: Omit<Label, "id">[] = [];
  for (const p of [...profiles].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    for (const t of p.profile.themes) out.push({ work: p.id, kind: "theme", text: t.label, note: t.note });
    for (const m of p.profile.mood) out.push({ work: p.id, kind: "mood", text: m.label, note: m.note });
    for (const q of p.profile.questions) out.push({ work: p.id, kind: "question", text: q });
    for (const s of p.profile.symbols) out.push({ work: p.id, kind: "symbol", text: s });
  }
  return out.map((l, i) => ({ id: `L${String(i + 1).padStart(3, "0")}`, ...l }));
}

// Adaptation links among the works, as [adaptation, source] id pairs.
export type Adaptation = [string, string];

export function userMessage(profiles: ProfileFile[], labels: Label[], adaptations: Adaptation[]): string {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const lines: string[] = [`${labels.length} labels from ${profiles.length} works.`, "", "Documented adaptations:"];
  for (const [a, src] of adaptations) lines.push(`- ${a} is based on ${src}`);
  if (!adaptations.length) lines.push("- none");
  let work = "";
  for (const l of labels) {
    if (l.work !== work) {
      work = l.work;
      const p = byId.get(work)!;
      lines.push("", `## ${p.title} (${work}, ${p.medium})`);
    }
    lines.push(`${l.id} [${l.kind}] ${l.text}`);
  }
  return lines.join("\n");
}

export const ConceptsOutput = z.object({
  concepts: z.array(
    z.object({
      name: z.string(),
      concept_type: z.enum(["theme", "mood", "aesthetic", "question"]),
      definition: z.string(),
      label_ids: z.array(z.string()),
    }),
  ),
});
export type ConceptsOutput = z.infer<typeof ConceptsOutput>;

export interface Concept {
  id: string; // "concept-<slug>"
  name: string;
  concept_type: "theme" | "mood" | "aesthetic" | "question";
  definition: string;
  works: string[];
  labels: Label[];
}

export interface Checked {
  kept: Concept[];
  dropped: { name: string; reason: string }[];
  over_cap: string[]; // concept ids above MAX_WORKS (kept, reported)
  unknown_ids: string[];
  reused_ids: string[]; // label ids claimed by more than one concept; the first concept keeps them
  medium_words: { concept: string; words: string[] }[];
  unused_labels: number;
  works_without_concept: string[];
}

export const slug = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Works joined by adaptation links, as one family id per work.
export function families(workIds: string[], adaptations: Adaptation[]): Map<string, string> {
  const parent = new Map(workIds.map((w) => [w, w]));
  const find = (w: string): string => (parent.get(w) === w ? w : find(parent.get(w)!));
  for (const [a, b] of adaptations) parent.set(find(a), find(b));
  return new Map(workIds.map((w) => [w, find(w)]));
}

export function checkConcepts(out: ConceptsOutput, labels: Label[], workIds: string[], adaptations: Adaptation[] = []): Checked {
  const family = families(workIds, adaptations);
  const byId = new Map(labels.map((l) => [l.id, l]));
  const claimed = new Set<string>();
  const res: Checked = { kept: [], dropped: [], over_cap: [], unknown_ids: [], reused_ids: [], medium_words: [], unused_labels: 0, works_without_concept: [] };
  const ids = new Set<string>();

  for (const c of out.concepts) {
    const members: Label[] = [];
    for (const lid of c.label_ids) {
      const l = byId.get(lid);
      if (!l) res.unknown_ids.push(lid);
      else if (claimed.has(lid)) res.reused_ids.push(lid);
      else members.push(l);
    }
    const works = [...new Set(members.map((l) => l.work))].sort();
    if (works.length < MIN_WORKS) {
      res.dropped.push({ name: c.name, reason: `${works.length} work(s)` });
      continue;
    }
    if (new Set(works.map((w) => family.get(w) ?? w)).size < 2) {
      res.dropped.push({ name: c.name, reason: "only a work and its adaptation" });
      continue;
    }
    let id = `concept-${slug(c.name)}`;
    for (let n = 2; ids.has(id); n++) id = `concept-${slug(c.name)}-${n}`;
    ids.add(id);
    for (const l of members) claimed.add(l.id);
    res.kept.push({ id, name: c.name, concept_type: c.concept_type, definition: c.definition, works, labels: members });
    if (works.length > MAX_WORKS) res.over_cap.push(id);
    const words = mediumWordsIn(`${c.name} ${c.definition}`);
    if (words.length) res.medium_words.push({ concept: id, words });
  }

  res.unused_labels = labels.length - claimed.size;
  const covered = new Set(res.kept.flatMap((c) => c.works));
  res.works_without_concept = workIds.filter((w) => !covered.has(w)).sort();
  return res;
}

// Milestone 0's filter flagged near-duplicate explanations ("similar to: <pair>"): recurring ideas.
// For each flagged edge and its look-alike, report whether one concept holds at least 3 of their works.
export function recurringIdeas(filtered: any[], kept: Concept[]): { works: string[]; concept?: string }[] {
  const seen = new Set<string>();
  const out: { works: string[]; concept?: string }[] = [];
  for (const e of filtered) {
    const flag = (e.flags as string[]).find((f) => f.startsWith("similar to: "));
    if (!flag) continue;
    for (const other of flag.slice("similar to: ".length).split(", ")) {
      const works = [...new Set([e.a, e.b, ...other.split("__")])].sort();
      const key = works.join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      const hit = kept.find((c) => works.filter((w) => c.works.includes(w)).length >= Math.min(3, works.length));
      out.push({ works, concept: hit?.id });
    }
  }
  return out;
}

export function loadAdaptations(): Adaptation[] {
  const dir = join(DATA_DIR, "00-raw");
  const raws = readdirSync(dir).map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
  const byQid = new Map(raws.map((r) => [r.qid, r.id]));
  return raws.flatMap((r) => r.based_on.filter((b: any) => byQid.has(b.qid)).map((b: any): Adaptation => [r.id, byQid.get(b.qid)]));
}

function loadProfiles(): ProfileFile[] {
  const dir = join(DATA_DIR, "01-profiles");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

async function main() {
  const { values } = parseArgs({ options: { dry: { type: "boolean", default: false } } });
  const profiles = loadProfiles();
  const labels = buildLabels(profiles);
  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  const adaptations = loadAdaptations();
  const user = userMessage(profiles, labels, adaptations);

  if (values.dry) {
    const kinds = (["theme", "mood", "question", "symbol"] as const).map((k) => `${labels.filter((l) => l.kind === k).length} ${k}`);
    console.log(`${labels.length} labels from ${profiles.length} works: ${kinds.join(", ")}`);
    console.log(`Input: about ${Math.round((system.length + user.length) / 4 / 100) / 10}k tokens (system ${system.length} + user ${user.length} chars). No call made.`);
    return;
  }

  const res = await callLLM({ model: MODEL, promptVersion: PROMPT_VERSION, system, user, schema: ConceptsOutput, effort: EFFORT, label: "concepts" });
  const checked = checkConcepts(res.output, labels, profiles.map((p) => p.id), adaptations);
  const filtered = JSON.parse(readFileSync(join(DATA_DIR, "04-filtered.json"), "utf8"));
  const recurring = recurringIdeas(filtered, checked.kept);

  writeFileSync(
    join(DATA_DIR, "05-concepts.json"),
    JSON.stringify({ model: res.model, prompt_version: res.promptVersion, effort: EFFORT, ...checked, recurring_ideas: recurring }, null, 2) + "\n",
  );

  console.log(`${res.output.concepts.length} proposed, ${checked.kept.length} kept${res.cached ? " (cached)" : ""}\n`);
  const medium = new Map(profiles.map((p) => [p.id, p.medium]));
  for (const c of checked.kept) {
    const flag = checked.over_cap.includes(c.id) ? `  OVER CAP (${MAX_WORKS})` : "";
    console.log(`${c.concept_type.padEnd(9)} ${c.name}  [${c.works.length} works, ${c.labels.length} labels, ${[...new Set(c.works.map((w) => medium.get(w)))].join("+")}]${flag}\n          ${c.definition}\n          ${c.works.join(", ")}`);
  }
  if (checked.dropped.length) console.log(`\nDropped: ${checked.dropped.map((d) => `${d.name} (${d.reason})`).join("; ")}`);
  if (checked.unknown_ids.length) console.log(`Unknown label ids: ${checked.unknown_ids.join(", ")}`);
  if (checked.reused_ids.length) console.log(`Label ids used twice (kept in the first concept): ${checked.reused_ids.join(", ")}`);
  for (const m of checked.medium_words) console.log(`Medium words in ${m.concept}: ${m.words.join(", ")}`);
  console.log(`\nUnused labels: ${checked.unused_labels} of ${labels.length}`);
  console.log(`Works with no concept (${checked.works_without_concept.length}): ${checked.works_without_concept.join(", ") || "none"}`);
  const hits = recurring.filter((r) => r.concept).length;
  console.log(`Recurring ideas from Milestone 0 near-duplicates covered by a concept: ${hits} of ${recurring.length}`);
  for (const r of recurring.filter((r) => !r.concept)) console.log(`  not covered: ${r.works.join(", ")}`);
}

if (import.meta.main) await main();

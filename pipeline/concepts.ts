// Milestone 2 steps 1 and 11 (plan: AI_ARCHITECTURE.md "Step 2: Concepts", milestone-2.md D1 to D3, D11):
// one model call groups the profile labels of all works into concepts. No embeddings.
// Step 11 (concepts.v3): the 16 concepts from step 1, in 05-concepts-seeds.json, are kept with their ids and
// works; the model may add labels from other works to them, and adds new concepts.
// Reads pipeline/data/01-profiles/, writes pipeline/data/05-concepts.json.
// Free checks after the call: unknown or reused label ids, works per concept (drops new concepts on
// fewer than MIN_WORKS, reports those above the target and the cap), unused labels, works with no concept.
//
//   npx tsx pipeline/concepts.ts --dry            print the input size, no model call
//   npx tsx pipeline/concepts.ts                  one call (cached after the first run)
//   npx tsx pipeline/concepts.ts --cover [--dry]  one call that places the works without a concept
//                                                 (concepts-cover.v1): step 11's second pass, and new
//                                                 works in each More works batch (more-works-1.md D6)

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
// v3: 121 works; the v2 concepts are fixed seeds that may grow, new concepts are added (D11).
export const PROMPT_VERSION = "concepts.v3";
const MODEL: Model = "claude-sonnet-5-5";
const EFFORT: Effort = "medium";
// D11: new concepts on 3 to 12 works. Hard cap 15% of the works: 18 at 120, 22 at about 150 (more-works-1.md D6), 31 at about 210 (more-works-2.md D3), 46 at about 310 (more-works-3.md D3), 61 at about 410 (more-works-4.md D3), 76 at about 510 (more-works-5.md D3), 106 at about 710 (more-works-6.md D3), 121 at about 810 (more-works-7.md D3).
export const MIN_WORKS = 3;
export const TARGET_MAX_WORKS = 12;
export const MAX_WORKS = 121;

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

export function userMessage(profiles: ProfileFile[], labels: Label[], adaptations: Adaptation[], seeds: Concept[] = []): string {
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const lines: string[] = [`${labels.length} labels from ${profiles.length} works.`];
  if (seeds.length) {
    lines.push("", "Existing concepts (keep every one; you may add labels from other works to them):");
    for (const c of seeds) lines.push(`- ${c.id} [${c.concept_type}] ${c.name}: ${c.definition} Works now: ${c.works.map((w) => byId.get(w)?.title ?? w).join(", ")}`);
  }
  lines.push("", "Documented adaptations:");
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

export const ConceptsOutputV3 = ConceptsOutput.extend({
  extended: z.array(z.object({ id: z.string(), label_ids: z.array(z.string()) })),
});
export type ConceptsOutputV3 = z.infer<typeof ConceptsOutputV3>;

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
  over_target: string[]; // concept ids above TARGET_MAX_WORKS (kept, reported)
  over_cap: string[]; // concept ids above MAX_WORKS (kept, reported; the export check fails on them)
  unknown_ids: string[];
  reused_ids: string[]; // label ids claimed by more than one concept; the first concept keeps them
  medium_words: { concept: string; words: string[] }[];
  unused_labels: number;
  works_without_concept: string[];
}

// The model sometimes drops leading zeros ("L96" for "L096").
export const normId = (id: string) => (/^L\d+$/.test(id) ? `L${String(Number(id.slice(1))).padStart(3, "0")}` : id);

export const slug = (s: string) =>
  s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// Works joined by adaptation links, as one family id per work.
export function families(workIds: string[], adaptations: Adaptation[]): Map<string, string> {
  const parent = new Map(workIds.map((w) => [w, w]));
  const find = (w: string): string => (parent.get(w) === w ? w : find(parent.get(w)!));
  for (const [a, b] of adaptations) parent.set(find(a), find(b));
  return new Map(workIds.map((w) => [w, find(w)]));
}

export interface CheckOptions {
  min?: number;
  target?: number;
  max?: number;
  seeds?: Concept[]; // kept whatever their size; their labels are already claimed
}

export function checkConcepts(out: ConceptsOutput, labels: Label[], workIds: string[], adaptations: Adaptation[] = [], opts: CheckOptions = {}): Checked {
  const { min = MIN_WORKS, target = TARGET_MAX_WORKS, max = MAX_WORKS, seeds = [] } = opts;
  const family = families(workIds, adaptations);
  const byId = new Map(labels.map((l) => [l.id, l]));
  const claimed = new Set(seeds.flatMap((s) => s.labels.map((l) => l.id)));
  const res: Checked = { kept: [...seeds], dropped: [], over_target: [], over_cap: [], unknown_ids: [], reused_ids: [], medium_words: [], unused_labels: 0, works_without_concept: [] };
  const ids = new Set(seeds.map((s) => s.id));
  const sized = (c: Concept) => {
    if (c.works.length > target) res.over_target.push(c.id);
    if (c.works.length > max) res.over_cap.push(c.id);
  };
  seeds.forEach(sized);

  for (const c of out.concepts) {
    const members: Label[] = [];
    for (const raw of c.label_ids) {
      const lid = normId(raw);
      const l = byId.get(lid);
      if (!l) res.unknown_ids.push(raw);
      else if (claimed.has(lid) || members.includes(l)) res.reused_ids.push(lid);
      else members.push(l);
    }
    const works = [...new Set(members.map((l) => l.work))].sort();
    if (works.length < min) {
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
    const concept: Concept = { id, name: c.name, concept_type: c.concept_type, definition: c.definition, works, labels: members };
    res.kept.push(concept);
    sized(concept);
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

// Step 11: the step 1 concepts keep their ids and works. Their labels are matched to the new label ids by
// work, kind and text (label ids are renumbered when works are added); the model's additions are appended.
export function growSeeds(seeds: Concept[], labels: Label[], extended: ConceptsOutputV3["extended"]): { seeds: Concept[]; unknown: string[]; lost: string[] } {
  const key = (l: Pick<Label, "work" | "kind" | "text">) => `${l.work}|${l.kind}|${l.text}`;
  const byKey = new Map(labels.map((l) => [key(l), l]));
  const byId = new Map(labels.map((l) => [l.id, l]));
  const taken = new Set<string>();
  const unknown: string[] = [];
  const lost: string[] = [];
  const grown = seeds.map((s) => {
    const own = s.labels.flatMap((l) => {
      const now = byKey.get(key(l));
      if (!now) lost.push(`${s.id}: ${l.text}`);
      return now ? [now] : [];
    });
    own.forEach((l) => taken.add(l.id));
    return { ...s, labels: own };
  });
  for (const e of extended) {
    const s = grown.find((g) => g.id === e.id);
    if (!s) {
      unknown.push(e.id);
      continue;
    }
    for (const raw of e.label_ids) {
      const lid = normId(raw);
      const l = byId.get(lid);
      if (!l) unknown.push(raw);
      else if (!taken.has(lid)) {
        taken.add(lid);
        s.labels.push(l);
      }
    }
  }
  return { seeds: grown.map((s) => ({ ...s, works: [...new Set(s.labels.map((l) => l.work))].sort() })), unknown, lost };
}

function loadProfiles(): ProfileFile[] {
  const dir = join(DATA_DIR, "01-profiles");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .map((f) => JSON.parse(readFileSync(join(dir, f), "utf8")));
}

export const COVER_VERSION = "concepts-cover.v1";

// Cover pass: the works without a concept (after concepts.v3 in step 11, or new in a More works batch). All
// current concepts are kept as seeds with their ids; the model may add the uncovered works' labels to them,
// or group them into new concepts. Runs again whenever there are works without a concept.
async function cover(dry: boolean) {
  const file = JSON.parse(readFileSync(join(DATA_DIR, "05-concepts.json"), "utf8"));
  const profiles = loadProfiles();
  const labels = buildLabels(profiles);
  const adaptations = loadAdaptations();
  const current: Concept[] = growSeeds(file.kept, labels, []).seeds;
  const uncovered = new Set(profiles.map((p) => p.id).filter((w) => !current.some((c) => c.works.includes(w))));
  if (!uncovered.size) {
    console.log("Every work is in a concept: nothing to cover, no call.");
    return;
  }
  const offered = labels.filter((l) => uncovered.has(l.work));
  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${COVER_VERSION}.md`), "utf8");
  const user = userMessage(profiles.filter((p) => uncovered.has(p.id) || current.some((c) => c.works.includes(p.id))), offered, adaptations, current);
  console.log(`${uncovered.size} works without a concept, ${offered.length} of their labels offered, ${current.length} concepts.`);
  if (dry) {
    console.log(`Input: about ${Math.round((system.length + user.length) / 4 / 100) / 10}k tokens by characters (the CLI adds overhead; recent calls came in at about 1.8x). No call made.`);
    return;
  }
  const res = await callLLM({ model: MODEL, promptVersion: COVER_VERSION, system, user, schema: ConceptsOutputV3, effort: EFFORT, label: "concepts-cover" });
  const grown = growSeeds(current, labels, res.output.extended);
  const checked = checkConcepts(res.output, labels, profiles.map((p) => p.id), adaptations, { seeds: grown.seeds });
  const passes = [...(file.passes ?? [file.prompt_version]), COVER_VERSION];
  writeFileSync(
    join(DATA_DIR, "05-concepts.json"),
    JSON.stringify({ model: res.model, prompt_version: passes.join("+"), passes, effort: EFFORT, ...checked, recurring_ideas: file.recurring_ideas }, null, 2) + "\n",
  );
  console.log(`${res.output.extended.length} concepts extended, ${res.output.concepts.length} new proposed, ${checked.kept.length - current.length} kept${res.cached ? " (cached)" : ""}`);
  for (const c of checked.kept.slice(current.length)) console.log(`  new ${c.concept_type.padEnd(9)} ${c.name} [${c.works.length}]: ${c.works.join(", ")}`);
  for (const c of grown.seeds) {
    const was = current.find((x) => x.id === c.id)!;
    const added = c.works.filter((w) => !was.works.includes(w));
    if (added.length) console.log(`  + ${c.name}: ${added.join(", ")}`);
  }
  if (grown.unknown.length || checked.unknown_ids.length) console.log(`Unknown ids: ${[...grown.unknown, ...checked.unknown_ids].join(", ")}`);
  if (checked.dropped.length) console.log(`Dropped: ${checked.dropped.map((d) => `${d.name} (${d.reason})`).join("; ")}`);
  if (checked.over_target.length) console.log(`Over ${TARGET_MAX_WORKS} works: ${checked.over_target.join(", ")}`);
  if (checked.over_cap.length) console.log(`OVER CAP ${MAX_WORKS}: ${checked.over_cap.join(", ")}`);
  for (const m of checked.medium_words) console.log(`Medium words in ${m.concept}: ${m.words.join(", ")}`);
  console.log(`Concepts: ${checked.kept.length}. Works with no concept (${checked.works_without_concept.length}): ${checked.works_without_concept.join(", ") || "none"}`);
}

async function main() {
  const { values } = parseArgs({ options: { dry: { type: "boolean", default: false }, cover: { type: "boolean", default: false } } });
  if (values.cover) return cover(values.dry!);
  const profiles = loadProfiles();
  const labels = buildLabels(profiles);
  const system = readFileSync(join(PIPELINE_DIR, "prompts", `${PROMPT_VERSION}.md`), "utf8");
  const adaptations = loadAdaptations();
  const seedFile: Concept[] = JSON.parse(readFileSync(join(DATA_DIR, "05-concepts-seeds.json"), "utf8")).kept;
  // Labels already in a seed concept are not offered again.
  const before = growSeeds(seedFile, labels, []).seeds;
  const inSeeds = new Set(before.flatMap((s) => s.labels.map((l) => l.id)));
  const offered = labels.filter((l) => !inSeeds.has(l.id));
  const user = userMessage(profiles, offered, adaptations, before);

  if (values.dry) {
    const kinds = (["theme", "mood", "question", "symbol"] as const).map((k) => `${labels.filter((l) => l.kind === k).length} ${k}`);
    console.log(`${labels.length} labels from ${profiles.length} works: ${kinds.join(", ")}; ${offered.length} offered (the rest are in the ${before.length} seed concepts)`);
    console.log(`Input: about ${Math.round((system.length + user.length) / 4 / 100) / 10}k tokens (system ${system.length} + user ${user.length} chars). No call made.`);
    return;
  }

  const res = await callLLM({ model: MODEL, promptVersion: PROMPT_VERSION, system, user, schema: ConceptsOutputV3, effort: EFFORT, label: "concepts" });
  const grown = growSeeds(seedFile, labels, res.output.extended);
  const checked = checkConcepts(res.output, labels, profiles.map((p) => p.id), adaptations, { seeds: grown.seeds });
  const filtered = JSON.parse(readFileSync(join(DATA_DIR, "04-filtered.json"), "utf8"));
  const recurring = recurringIdeas(filtered, checked.kept);

  writeFileSync(
    join(DATA_DIR, "05-concepts.json"),
    JSON.stringify({ model: res.model, prompt_version: res.promptVersion, effort: EFFORT, ...checked, recurring_ideas: recurring }, null, 2) + "\n",
  );

  console.log(`${seedFile.length} seed concepts kept, ${res.output.extended.length} of them extended; ${res.output.concepts.length} new proposed, ${checked.kept.length - seedFile.length} kept${res.cached ? " (cached)" : ""}\n`);
  if (grown.unknown.length) console.log(`Unknown seed or label ids in extended: ${grown.unknown.join(", ")}`);
  if (grown.lost.length) console.log(`Seed labels no longer found: ${grown.lost.join("; ")}`);
  const medium = new Map(profiles.map((p) => [p.id, p.medium]));
  for (const c of checked.kept) {
    const flag = checked.over_cap.includes(c.id) ? `  OVER CAP (${MAX_WORKS})` : checked.over_target.includes(c.id) ? `  over target (${TARGET_MAX_WORKS})` : "";
    const seed = seedFile.some((s) => s.id === c.id) ? "seed " : "";
    console.log(`${seed}${c.concept_type.padEnd(9)} ${c.name}  [${c.works.length} works, ${c.labels.length} labels, ${[...new Set(c.works.map((w) => medium.get(w)))].join("+")}]${flag}\n          ${c.definition}\n          ${c.works.join(", ")}`);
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

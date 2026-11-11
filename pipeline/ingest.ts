// Step 3 (plan: "Step 0: Ingest"): fetch facts from Wikidata and source text from English Wikipedia
// for every work in works.yaml. Free: no model calls.
// Writes pipeline/data/00-raw/<id>.json and prints a word count per work, flagging thin articles.
//
//   npx tsx pipeline/ingest.ts            all works without a raw file yet (--force: all works)
//   npx tsx pipeline/ingest.ts soma-2015 stalker-1979  named works (fetched again)

import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WIKIDATA_API, WIKIPEDIA_API, wikimediaGet } from "./lib/wikimedia.ts";
import { loadWorks, type Work } from "./lib/works.ts";

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), "data", "00-raw");

// Below this many words of kept text, a work is flagged as thin.
const THIN_WORDS = 1500;

// Wikidata properties holding the creators that matter per medium. P170 (creator) is the fallback.
const CREATOR_PROPS: Record<Work["medium"], Record<string, string>> = {
  film: { P57: "director", P58: "screenwriter" },
  tv: { P170: "creator", P57: "director" },
  book: { P50: "author" },
  album: { P175: "performer" },
  game: { P178: "developer", P57: "director", P287: "designer" },
};
const FACT_PROPS = { based_on: "P144", influenced_by: "P737", movement: "P135" } as const;

// Wikipedia sections worth reading, matched against the heading (and its parent heading).
// Lead is always kept. Cast, track listings, release, sales, accolades and references are not.
// Milestone 2 added description, structure, background, characters and details: several new works keep
// their substance there (Invisible Cities had 25 words without them). The 29 Milestone 0 works were not re-fetched.
const KEEP_SECTION = /plot|synopsis|summary|premise|story|storyline|theme|style|composition|music|lyric|concept|gameplay|reception|critical|analysis|interpretation|legacy|influence|description|structure|background|characters|details/i;

export interface Section {
  heading: string; // "" for the lead; "Parent / Child" for subsections
  text: string;
}

// Splits a plain-text extract (exsectionformat=wiki) into sections.
export function splitSections(extract: string): Section[] {
  const sections: Section[] = [];
  const parents: string[] = [];
  let current: Section = { heading: "", text: "" };
  for (const line of extract.split("\n")) {
    const m = line.match(/^(={2,})\s*(.+?)\s*\1\s*$/);
    if (m) {
      sections.push(current);
      const level = m[1].length - 2; // "==" is level 0
      parents.length = level;
      parents[level] = m[2];
      current = { heading: parents.join(" / "), text: "" };
    } else {
      current.text += line + "\n";
    }
  }
  sections.push(current);
  return sections.map((s) => ({ heading: s.heading, text: s.text.trim() })).filter((s) => s.text.length > 0);
}

// Subsections dropped by their own heading even when the parent is kept ("Reception / Box office").
const DROP_SUBSECTION = /box office|award|accolade|nomination|sales|commercial|chart|viewership|ratings|top ten|lists|bootleg|release|track listing|personnel|home media|merchandise|sequel/i;

export function keepSection(s: Section): boolean {
  if (s.heading === "") return true;
  const leaf = s.heading.split(" / ").pop()!;
  return KEEP_SECTION.test(s.heading) && !DROP_SUBSECTION.test(leaf);
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function claimIds(entity: any, prop: string): string[] {
  return (entity.claims?.[prop] ?? [])
    .filter((c: any) => c.rank !== "deprecated")
    .map((c: any) => c.mainsnak?.datavalue?.value?.id)
    .filter(Boolean);
}

function earliestYear(entity: any): number | null {
  for (const prop of ["P577", "P580", "P571"]) {
    const years = (entity.claims?.[prop] ?? [])
      .map((c: any) => c.mainsnak?.datavalue?.value?.time?.match(/^[+-](\d+)-/)?.[1])
      .filter(Boolean)
      .map(Number);
    if (years.length) return Math.min(...years);
  }
  return null;
}

async function labels(ids: string[]): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (let i = 0; i < ids.length; i += 50) {
    const res = await wikimediaGet(WIKIDATA_API, { action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props: "labels", languages: "en|mul" });
    for (const [id, e] of Object.entries<any>(res.entities)) out[id] = e.labels?.en?.value ?? e.labels?.mul?.value ?? id;
  }
  return out;
}

async function ingest(work: Work) {
  const retrieved = new Date().toISOString();
  const entity = (await wikimediaGet(WIKIDATA_API, { action: "wbgetentities", ids: work.qid, props: "labels|claims|sitelinks", languages: "en|mul", sitefilter: "enwiki" })).entities[work.qid];

  const creatorProps = { ...CREATOR_PROPS[work.medium] };
  if (!Object.keys(creatorProps).some((p) => claimIds(entity, p).length)) creatorProps.P170 = "creator";
  const creatorClaims = Object.entries(creatorProps).flatMap(([prop, role]) => claimIds(entity, prop).map((qid) => ({ qid, role })));
  const factClaims = Object.fromEntries(Object.entries(FACT_PROPS).map(([key, prop]) => [key, claimIds(entity, prop)]));
  const types = claimIds(entity, "P31");

  const names = await labels([...new Set([...creatorClaims.map((c) => c.qid), ...Object.values(factClaims).flat(), ...types])]);
  const named = (ids: string[]) => ids.map((qid) => ({ qid, label: names[qid] }));

  const articleTitle: string | undefined = entity.sitelinks?.enwiki?.title;
  if (!articleTitle) throw new Error(`${work.id} (${work.qid}) has no English Wikipedia article`);
  const page = Object.values<any>(
    (await wikimediaGet(WIKIPEDIA_API, {
      action: "query",
      prop: "extracts|info|revisions",
      titles: articleTitle,
      explaintext: "1",
      exsectionformat: "wiki",
      inprop: "url",
      rvprop: "ids",
      redirects: "1",
    })).query.pages,
  )[0];

  const all = splitSections(page.extract ?? "");
  const kept = all.filter(keepSection);
  const words = wordCount(kept.map((s) => s.text).join(" "));

  const raw = {
    id: work.id,
    qid: work.qid,
    medium: work.medium,
    title: entity.labels?.en?.value ?? entity.labels?.mul?.value ?? work.title,
    year: earliestYear(entity),
    types: named(types),
    creators: creatorClaims.map((c) => ({ ...c, label: names[c.qid] })),
    based_on: named(factClaims.based_on),
    influenced_by: named(factClaims.influenced_by),
    movement: named(factClaims.movement),
    wikidata_url: `https://www.wikidata.org/wiki/${work.qid}`,
    wikipedia: {
      title: page.title,
      url: page.fullurl,
      revision_id: page.revisions?.[0]?.revid,
      license: "CC BY-SA 4.0",
      sections_skipped: all.filter((s) => !keepSection(s)).map((s) => s.heading),
      sections: kept,
      words,
    },
    retrieved,
  };
  mkdirSync(OUT_DIR, { recursive: true });
  writeFileSync(join(OUT_DIR, `${work.id}.json`), JSON.stringify(raw, null, 2) + "\n");
  return raw;
}

async function main() {
  // Works that already have a raw file are skipped, so their source text never changes under an
  // existing profile. Name works, or pass --force, to fetch them again.
  const args = process.argv.slice(2);
  const force = args.includes("--force");
  const only = args.filter((a) => !a.startsWith("--"));
  const all = loadWorks();
  const unknown = only.filter((id) => !all.some((w) => w.id === id));
  if (unknown.length) throw new Error(`No work with id ${unknown.join(", ")}`);
  const works = all.filter((w) => (only.length ? only.includes(w.id) : force || !existsSync(join(OUT_DIR, `${w.id}.json`))));
  const missingQid = works.filter((w) => !w.qid);
  if (missingQid.length) throw new Error(`Confirm QIDs first: ${missingQid.map((w) => w.id).join(", ")}`);

  let thin = 0;
  for (const work of works) {
    const raw = await ingest(work);
    const headings = raw.wikipedia.sections.map((s) => s.heading || "lead");
    const hasThemes = raw.wikipedia.sections.some((s) => /theme|style|analysis|interpretation|concept|composition|lyric/i.test(s.heading));
    const flags = [raw.wikipedia.words < THIN_WORDS && "THIN", !hasThemes && "no-themes-section", raw.year !== work.year && `year ${raw.year}≠${work.year}`].filter(Boolean);
    if (raw.wikipedia.words < THIN_WORDS) thin++;
    console.log(`${(flags.join(",") || "ok").padEnd(28)} ${work.id.padEnd(42)} ${String(raw.wikipedia.words).padStart(6)} words  ${headings.length} sections: ${headings.join(" | ").slice(0, 110)}`);
  }
  console.log(`\nWrote ${works.length} file(s) to ${OUT_DIR}. ${thin} thin (< ${THIN_WORDS} words).`);
}

if (import.meta.main) await main();

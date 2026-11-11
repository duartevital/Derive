// Step 2: find candidate Wikidata QIDs for each work in works.yaml. Free: Wikidata only, no model calls.
// Writes pipeline/data/00-resolve.json and prints a table. It never edits works.yaml.
// Only works without a QID are looked up; results for other works already in 00-resolve.json are kept.
// A QID is accepted when the top candidate is confident (OK): right medium, year and an English Wikipedia
// article, and no other candidate matches as well (milestone-2.md D8). CHECK rows need a closer look.
//
//   npx tsx pipeline/resolve.ts

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { loadWorks, type Work } from "./lib/works.ts";
import { WIKIDATA_API, wikimediaGet } from "./lib/wikimedia.ts";

const OUT_FILE = join(dirname(fileURLToPath(import.meta.url)), "data", "00-resolve.json");

const MEDIUM_WORDS: Record<Work["medium"], string[]> = {
  film: ["film"],
  tv: ["television series", "tv series", "anime"],
  book: ["novel", "novella", "book", "short story"],
  album: ["album"],
  game: ["video game"],
};

export interface Candidate {
  qid: string;
  label: string;
  description: string;
  years: number[]; // from publication date (P577), inception (P571) and start time (P580, TV)
  enwiki: string | null; // English Wikipedia article title
  score: number;
}

// Higher is better. Medium word in the description and a matching year each count 2,
// an English Wikipedia article counts 1 (ingest needs one).
export function scoreCandidate(work: Work, c: Omit<Candidate, "score">): number {
  const desc = c.description.toLowerCase();
  let score = 0;
  if (MEDIUM_WORDS[work.medium].some((w) => desc.includes(w))) score += 2;
  if (c.years.includes(work.year)) score += 2;
  if (c.enwiki) score += 1;
  return score;
}

function yearsFrom(claims: any): number[] {
  const years = new Set<number>();
  for (const prop of ["P577", "P571", "P580"]) {
    for (const claim of claims?.[prop] ?? []) {
      const time: string | undefined = claim.mainsnak?.datavalue?.value?.time; // "+1982-06-25T00:00:00Z"
      const m = time?.match(/^[+-](\d+)-/);
      if (m) years.add(Number(m[1]));
    }
  }
  return [...years].sort();
}

// Wikidata classes for the fallback search ("instance of" = P31).
const MEDIUM_CLASS: Record<Work["medium"], string> = {
  film: "Q11424", // film
  tv: "Q5398426", // television series
  book: "Q7725634", // literary work
  album: "Q482994", // album
  game: "Q7889", // video game
};

async function searchIds(work: Work, fallback: boolean): Promise<string[]> {
  if (!fallback) {
    const res = await wikimediaGet(WIKIDATA_API, { action: "wbsearchentities", search: work.title, language: "en", type: "item", limit: "10" });
    return res.search.map((s: any) => s.id);
  }
  // Full-text search limited to the medium's class, for generic titles like "Low".
  const res = await wikimediaGet(WIKIDATA_API, {
    action: "query",
    list: "search",
    srsearch: `${work.title} haswbstatement:P31=${MEDIUM_CLASS[work.medium]}`,
    srlimit: "10",
  });
  return res.query.search.map((s: any) => s.title);
}

async function candidatesFor(work: Work, fallback = false): Promise<Candidate[]> {
  const ids = await searchIds(work, fallback);
  if (ids.length === 0) return [];

  const entities = await wikimediaGet(WIKIDATA_API, {
    action: "wbgetentities",
    ids: ids.join("|"),
    props: "labels|descriptions|claims|sitelinks",
    languages: "en|mul", // Wikidata keeps many labels only under "mul" (language-neutral)
    sitefilter: "enwiki",
  });

  return ids
    .map((qid) => {
      const e = entities.entities[qid];
      const c = {
        qid,
        label: e.labels?.en?.value ?? e.labels?.mul?.value ?? "",
        description: e.descriptions?.en?.value ?? "",
        years: yearsFrom(e.claims),
        enwiki: e.sitelinks?.enwiki?.title ?? null,
      };
      return { ...c, score: scoreCandidate(work, c) };
    })
    .sort((a, b) => b.score - a.score);
}

async function main() {
  const works = loadWorks().filter((w) => !w.qid);
  const kept = existsSync(OUT_FILE) ? JSON.parse(readFileSync(OUT_FILE, "utf8")).results.filter((r: any) => !works.some((w) => w.id === r.id)) : [];
  const results: any[] = [];
  for (const work of works) {
    // Confident only when the top candidate matches medium, year and has an article, and is the only one that does.
    const isConfident = (cs: Candidate[]) => cs[0]?.score === 5 && cs[1]?.score !== 5;
    let candidates = await candidatesFor(work);
    if (!isConfident(candidates)) {
      const extra = await candidatesFor(work, true);
      const seen = new Set(candidates.map((c) => c.qid));
      candidates = [...candidates, ...extra.filter((c) => !seen.has(c.qid))].sort((a, b) => b.score - a.score);
    }
    const [top] = candidates;
    const confident = isConfident(candidates);
    results.push({ id: work.id, title: work.title, medium: work.medium, year: work.year, current_qid: work.qid, confident, candidates: candidates.slice(0, 3) });

    const mark = work.qid ? (work.qid === top?.qid ? "set " : "SET≠") : confident ? "ok  " : "CHECK";
    const line = top ? `${top.qid.padEnd(10)} ${top.label} (${top.description}) [enwiki: ${top.enwiki ?? "none"}]` : "no candidates";
    console.log(`${mark}  ${work.id.padEnd(42)} ${line}`);
  }

  mkdirSync(dirname(OUT_FILE), { recursive: true });
  writeFileSync(OUT_FILE, JSON.stringify({ retrieved: new Date().toISOString(), results: [...kept, ...results] }, null, 2));
  const check = results.filter((r) => !r.confident).length;
  console.log(`\nLooked up ${works.length} work(s) without a QID; wrote ${OUT_FILE}. ${check} need a closer look (CHECK).`);
}

if (import.meta.main) await main();

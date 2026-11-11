// Step 6b: writes the rating sheets to pipeline/review/. Free, no model calls.
// m0-rating.csv: a random sample of 40 accepted edges (at least 8 with an album) plus 10 rejections, mixed.
// m0-blind.csv: 15 of those accepted edges for a second rater, without the judge's notes.
// Samples are fixed (by hash of the pair id), so rerunning gives the same rows.
// Refuses to overwrite a sheet that already has ratings.
//
//   npx tsx pipeline/sheet.ts

import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseCsv, toCsv } from "./lib/csv.ts";
import { type FilteredEdge, JUDGE_DIR } from "./filter.ts";

const PIPELINE_DIR = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(PIPELINE_DIR, "data");
export const REVIEW_DIR = join(PIPELINE_DIR, "review");
const SAMPLE_ACCEPTED = 40;
const MIN_ALBUM = 8;
const SAMPLE_REJECTED = 10;
const SAMPLE_BLIND = 15;

export const RATING_COLUMNS = ["row", "kind", "pair", "work_a", "work_b", "dimension", "explanation", "evidence_a", "evidence_b", "critic_objection", "flags", "wiki_a", "wiki_b", "rating", "note", "minutes"];
export const BLIND_COLUMNS = ["row", "pair", "work_a", "work_b", "explanation", "wiki_a", "wiki_b", "rating", "note", "minutes"];

const rank = (id: string, salt: string) => createHash("sha256").update(salt + id).digest("hex");
export const byRank = <T extends { pair: string }>(xs: T[], salt: string) => [...xs].sort((p, q) => (rank(p.pair, salt) < rank(q.pair, salt) ? -1 : 1));

// Random sample of n, with at least `min` items that pass `must` (if that many exist).
export function sample<T extends { pair: string }>(xs: T[], n: number, salt: string, must: (x: T) => boolean, min: number): T[] {
  const forced = byRank(xs.filter(must), salt).slice(0, min);
  const rest = byRank(xs.filter((x) => !forced.includes(x)), salt).slice(0, n - forced.length);
  return byRank([...forced, ...rest], salt);
}

function hasRatings(file: string): boolean {
  return existsSync(file) && parseCsv(readFileSync(file, "utf8")).some((r) => r.rating);
}

function main() {
  const raw = Object.fromEntries(
    readdirSync(join(DATA_DIR, "00-raw")).map((f) => {
      const r = JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8"));
      return [r.id, r];
    }),
  );
  const isAlbum = (e: { a: string; b: string }) => raw[e.a].medium === "album" || raw[e.b].medium === "album";
  const work = (id: string) => `${raw[id].title} (${raw[id].year}, ${raw[id].medium})`;

  const filtered: FilteredEdge[] = JSON.parse(readFileSync(join(DATA_DIR, "04-filtered.json"), "utf8"));
  const accepted = sample(filtered.filter((e) => !e.dropped), SAMPLE_ACCEPTED, "rate", isAlbum, MIN_ALBUM);
  const rejected = byRank(
    readdirSync(JUDGE_DIR)
      .map((f) => JSON.parse(readFileSync(join(JUDGE_DIR, f), "utf8")))
      .filter((r) => r.judgement.verdict === "reject"),
    "reject",
  ).slice(0, SAMPLE_REJECTED);

  const rows = byRank(
    [...accepted.map((e) => ({ kind: "accepted", ...e })), ...rejected.map((r) => ({ kind: "rejected", ...r, flags: [] as string[] }))],
    "order",
  ).map((e, i) => ({
    row: i + 1,
    kind: e.kind,
    pair: e.pair,
    work_a: work(e.a),
    work_b: work(e.b),
    dimension: e.judgement.dimension,
    explanation: e.judgement.explanation,
    evidence_a: e.judgement.evidence_a,
    evidence_b: e.judgement.evidence_b,
    critic_objection: e.judgement.critic_objection ?? "",
    flags: e.flags.join("; "),
    wiki_a: raw[e.a].wikipedia.url,
    wiki_b: raw[e.b].wikipedia.url,
  }));

  const blind = byRank(accepted, "blind")
    .slice(0, SAMPLE_BLIND)
    .map((e, i) => ({ row: i + 1, pair: e.pair, work_a: work(e.a), work_b: work(e.b), explanation: e.judgement.explanation, wiki_a: raw[e.a].wikipedia.url, wiki_b: raw[e.b].wikipedia.url }));

  mkdirSync(REVIEW_DIR, { recursive: true });
  for (const [name, header, data] of [["m0-rating.csv", RATING_COLUMNS, rows], ["m0-blind.csv", BLIND_COLUMNS, blind]] as const) {
    const file = join(REVIEW_DIR, name);
    if (hasRatings(file)) {
      console.log(`Skipped ${name}: it already has ratings.`);
      continue;
    }
    writeFileSync(file, toCsv([...header], data as any));
    console.log(`Wrote ${name}: ${data.length} rows.`);
  }
  console.log(`Rating sheet: ${accepted.length} accepted (${accepted.filter(isAlbum).length} with an album), ${rejected.length} rejected.`);
}

if (import.meta.main) main();

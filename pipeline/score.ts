// Step 6c: scores the rated sheets in pipeline/review/. Free, no model calls.
// Pass rate = keep / (keep + drop) on accepted edges; "?" (can't judge) and empty rows don't count.
//
//   npx tsx pipeline/score.ts                  scores pipeline/review/m0-rating.csv
//   npx tsx pipeline/score.ts other-sheet.csv  scores another copy

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parseCsv } from "./lib/csv.ts";
import { REVIEW_DIR } from "./sheet.ts";

export type Rating = "keep" | "drop" | "unsure" | null;

export function normalise(cell: string): Rating {
  const v = cell.trim().toLowerCase();
  if (["keep", "k", "yes", "y"].includes(v)) return "keep";
  if (["drop", "d", "no", "n"].includes(v)) return "drop";
  if (["?", "unsure", "can't judge", "cant judge"].includes(v)) return "unsure";
  return null;
}

export interface Rate {
  keep: number;
  drop: number;
  rate: number | null; // keep / (keep + drop)
  low: number | null; // 95% Wilson interval
  high: number | null;
}

export function passRate(ratings: Rating[]): Rate {
  const keep = ratings.filter((r) => r === "keep").length;
  const drop = ratings.filter((r) => r === "drop").length;
  const n = keep + drop;
  if (n === 0) return { keep, drop, rate: null, low: null, high: null };
  const p = keep / n;
  const z = 1.96;
  const centre = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
  const half = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  return { keep, drop, rate: p, low: centre - half, high: centre + half };
}

export function decision(rate: number): string {
  if (rate >= 0.6) return "continue (60% or more)";
  if (rate >= 0.4) return "one more round of prompt fixes (40 to 60%)";
  return "under 40%: a second round, then the roadmap's fallback if it stays there";
}

const pct = (x: number | null) => (x === null ? "  -" : `${Math.round(100 * x)}%`.padStart(4));
const line = (label: string, r: Rate) =>
  `  ${label.padEnd(26)} ${pct(r.rate)}  (${r.keep} keep / ${r.drop} drop${r.rate === null ? "" : `, 95% range ${pct(r.low).trim()} to ${pct(r.high).trim()}`})`;

function main() {
  const file = process.argv[2] ?? join(REVIEW_DIR, "m0-rating.csv");
  const rows = parseCsv(readFileSync(file, "utf8")).map((row) => Object.assign(row, { r: normalise(row.rating ?? "") }));
  const accepted = rows.filter((r) => r.kind === "accepted");
  const rejected = rows.filter((r) => r.kind === "rejected");
  const rated = rows.filter((r) => r.r);
  const album = (r: (typeof rows)[number]) => /, album\)/.test(r.work_a) || /, album\)/.test(r.work_b);

  console.log(`Rated ${rated.length} of ${rows.length} rows (${rows.filter((r) => r.r === "unsure").length} can't judge).\n`);
  const all = passRate(accepted.map((r) => r.r));
  console.log("Accepted edges");
  console.log(line("all (before filters)", all));
  console.log(line("unflagged (after filters)", passRate(accepted.filter((r) => !r.flags).map((r) => r.r))));
  console.log(line("with an album", passRate(accepted.filter(album).map((r) => r.r))));
  console.log(line("without an album", passRate(accepted.filter((r) => !album(r)).map((r) => r.r))));
  for (const d of [...new Set(accepted.map((r) => r.dimension))].sort()) console.log(line(`dimension: ${d}`, passRate(accepted.filter((r) => r.dimension === d).map((r) => r.r))));
  const wrong = rejected.filter((r) => r.r === "keep").length;
  console.log(`\nRejections you would keep: ${wrong} of ${rejected.filter((r) => r.r && r.r !== "unsure").length} rated.`);

  const minutes = rows.reduce((sum, r) => sum + (Number(String(r.minutes).replace(",", ".")) || 0), 0);
  if (minutes && rated.length) console.log(`Time: ${minutes} minutes for ${rated.length} rows, ${((60 * minutes) / rated.length).toFixed(0)} seconds per row.`);

  const blindFile = join(REVIEW_DIR, "m0-blind.csv");
  if (existsSync(blindFile)) {
    const blind = parseCsv(readFileSync(blindFile, "utf8")).map((r) => ({ pair: r.pair, r: normalise(r.rating ?? "") }));
    if (blind.some((b) => b.r)) {
      console.log("\nSecond rater (blind sheet)");
      console.log(line("all", passRate(blind.map((b) => b.r))));
      const both = blind.filter((b) => b.r && b.r !== "unsure").map((b) => [b.r, accepted.find((a) => a.pair === b.pair)?.r]).filter(([, mine]) => mine && mine !== "unsure");
      if (both.length) console.log(`  agrees with you on ${both.filter(([x, y]) => x === y).length} of ${both.length} edges you both rated`);
    }
  }

  if (all.rate !== null) console.log(`\nDecision band (roadmap): ${decision(all.rate)}.`);
}

if (import.meta.main) main();

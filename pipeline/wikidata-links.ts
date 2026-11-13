// One-off analysis: how much connection can Wikidata supply without an LLM? Free: no model calls; a few
// read-only Wikidata requests (works, their creators, then labels).
// Direct links between our works, links through a shared influence outside the set, creator-level influence,
// and shared movements, subjects and genres that could become factual concept nodes.
// Reads 00-raw/ and 03-judgements/; prints only.
//
//   npx tsx pipeline/wikidata-links.ts

import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WIKIDATA_API, wikimediaGet } from "./lib/wikimedia.ts";
import { pairId } from "./pairs.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");

// Work-to-work link properties, then grouping properties (shared value = a possible concept).
const LINKS = { P737: "influenced by", P941: "inspired by", P144: "based on", P4969: "derivative work", P8371: "references work" } as const;
const GROUPS = { P135: "movement", P921: "main subject", P136: "genre" } as const;

function claimIds(entity: any, prop: string): string[] {
  return (entity?.claims?.[prop] ?? []).filter((c: any) => c.rank !== "deprecated").map((c: any) => c.mainsnak?.datavalue?.value?.id).filter(Boolean);
}

async function entities(ids: string[], props: string): Promise<Record<string, any>> {
  const out: Record<string, any> = {};
  for (let i = 0; i < ids.length; i += 50)
    Object.assign(out, (await wikimediaGet(WIKIDATA_API, { action: "wbgetentities", ids: ids.slice(i, i + 50).join("|"), props, languages: "en|mul" })).entities);
  return out;
}
const label = (e: any) => e?.labels?.en?.value ?? e?.labels?.mul?.value ?? "?";

async function main() {
  const raws = readdirSync(join(DATA_DIR, "00-raw")).map((f) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8")));
  const byQid = new Map(raws.map((r) => [r.qid, r.id as string]));
  const dir = join(DATA_DIR, "03-judgements", "claude-sonnet-5-5");
  const verdict = new Map(readdirSync(dir).map((f) => { const j = JSON.parse(readFileSync(join(dir, f), "utf8")); return [j.pair as string, j.judgement.verdict as string]; }));
  const n = raws.length;
  const allPairs = (n * (n - 1)) / 2;

  const works = await entities(raws.map((r) => r.qid), "claims");
  const creatorOf = new Map(raws.map((r) => [r.id as string, [...new Set<string>(r.creators.map((c: any) => c.qid))]]));
  const people = await entities([...new Set([...creatorOf.values()].flat())], "claims");

  console.log(`\n=== Coverage: of ${n} works, how many have each property ===`);
  for (const [p, name] of Object.entries({ ...LINKS, ...GROUPS })) {
    const has = raws.filter((r) => claimIds(works[r.qid], p).length).length;
    console.log(`  ${name.padEnd(16)} ${p.padEnd(6)} ${String(has).padStart(3)} works (${Math.round((100 * has) / n)}%)`);
  }

  // 1. Direct: one of our works points at another of our works.
  const direct = new Map<string, string[]>();
  for (const r of raws) for (const [p, name] of Object.entries(LINKS)) for (const q of claimIds(works[r.qid], p)) {
    const other = byQid.get(q);
    if (other && other !== r.id) direct.set(pairId(r.id, other), [...(direct.get(pairId(r.id, other)) ?? []), `${r.id} ${name} ${other}`]);
  }
  // 2. Creator level: a creator of A is influenced by a creator of B, or by B itself.
  const creatorLinks = new Map<string, string[]>();
  for (const a of raws) for (const pq of creatorOf.get(a.id)!) for (const q of claimIds(people[pq], "P737")) for (const b of raws) {
    if (b.id === a.id) continue;
    const via = b.qid === q ? `${b.id} itself` : creatorOf.get(b.id)!.includes(q) ? `${b.creators.find((c: any) => c.qid === q)?.label} (${b.id})` : null;
    if (via) creatorLinks.set(pairId(a.id, b.id), [...(creatorLinks.get(pairId(a.id, b.id)) ?? []), `${a.creators.find((c: any) => c.qid === pq)?.label} (${a.id}) influenced by ${via}`]);
  }
  // 3. Shared outside influence: both works (or their creators) name the same influence outside the set.
  const influences = new Map<string, Set<string>>();
  for (const r of raws) {
    const qs = [...Object.keys(LINKS).flatMap((p) => claimIds(works[r.qid], p)), ...creatorOf.get(r.id)!.flatMap((pq) => claimIds(people[pq], "P737"))];
    for (const q of qs) if (!byQid.has(q)) influences.set(q, (influences.get(q) ?? new Set()).add(r.id));
  }
  const sharedInf = [...influences].filter(([, s]) => s.size >= 2);
  // 4. Shared groups: movement, main subject, genre.
  const groups = new Map<string, { prop: string; works: Set<string> }>();
  for (const r of raws) for (const p of Object.keys(GROUPS)) for (const q of claimIds(works[r.qid], p))
    groups.set(`${p}:${q}`, { prop: p, works: (groups.get(`${p}:${q}`)?.works ?? new Set()).add(r.id) });

  const labels = await entities([...new Set([...sharedInf.map(([q]) => q), ...[...groups.keys()].map((k) => k.split(":")[1])])], "labels");

  const judgedAs = (ids: string[]) => {
    const c = { accept: 0, reject: 0, unjudged: 0 };
    for (const id of ids) { const v = verdict.get(id); if (v === "accept") c.accept++; else if (v === "reject") c.reject++; else c.unjudged++; }
    return `judge: ${c.accept} accepted, ${c.reject} rejected, ${c.unjudged} never judged`;
  };
  console.log(`\n=== 1. Direct links between our works: ${direct.size} pairs of ${allPairs} possible ===  (${judgedAs([...direct.keys()])})`);
  for (const v of direct.values()) console.log(`  ${v.join("; ")}`);
  const newCreator = [...creatorLinks.keys()].filter((k) => !direct.has(k));
  console.log(`\n=== 2. Creator-level influence: ${newCreator.length} more pairs ===  (${judgedAs(newCreator)})`);
  for (const k of newCreator) console.log(`  ${creatorLinks.get(k)!.join("; ")}`);
  const pairsViaInf = new Set(sharedInf.flatMap(([, s]) => { const w = [...s]; return w.flatMap((a, i) => w.slice(i + 1).map((b) => pairId(a, b))); }));
  console.log(`\n=== 3. Shared outside influence: ${sharedInf.length} influences named by 2+ works, linking ${pairsViaInf.size} pairs ===  (${judgedAs([...pairsViaInf])})`);
  for (const [q, s] of sharedInf.sort((x, y) => y[1].size - x[1].size).slice(0, 15)) console.log(`  ${label(labels[q]).padEnd(28)} ${s.size} works: ${[...s].join(", ")}`);

  for (const [p, name] of Object.entries(GROUPS)) {
    const shared = [...groups].filter(([k, g]) => g.prop === p && g.works.size >= 2).sort((x, y) => y[1].works.size - x[1].works.size);
    const covered = new Set(shared.flatMap(([, g]) => [...g.works]));
    console.log(`\n=== 4. ${name}: ${shared.length} values shared by 2+ works, covering ${covered.size} works ===`);
    for (const [k, g] of shared.slice(0, 12)) console.log(`  ${label(labels[k.split(":")[1]]).padEnd(32)} ${g.works.size} works`);
  }
}

await main();

// Writes web/public/fixture-graph.json: a placeholder graph for the Milestone 1 part A
// renderer spike. Real works from pipeline/data/00-raw/, made-up concepts, real
// `based_on` links, and seeded random placeholder edges. No model calls.
// Placeholder edges never go into graph.json.
//
// Run: npx tsx pipeline/fixture.ts

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ConceptType, Dimension, Edge, Graph, Medium, Node } from "../shared/types.ts";

const RAW_DIR = "pipeline/data/00-raw";
const OUT = "web/public/fixture-graph.json";
const RANDOM_EDGES = 80;
const SEED = 20261111;

interface RawWork {
  id: string;
  qid: string;
  medium: Medium;
  title: string;
  year?: number;
  creators: { label: string }[];
  based_on: { qid: string }[];
  wikipedia?: { url: string; sections: { text: string }[] };
}

// mulberry32: tiny seeded PRNG so the file is identical on every run.
function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CONCEPTS: { id: string; title: string; concept_type: ConceptType }[] = [
  { id: "concept-placeholder-theme-a", title: "Placeholder theme A", concept_type: "theme" },
  { id: "concept-placeholder-theme-b", title: "Placeholder theme B", concept_type: "theme" },
  { id: "concept-placeholder-mood-a", title: "Placeholder mood A", concept_type: "mood" },
  { id: "concept-placeholder-mood-b", title: "Placeholder mood B", concept_type: "mood" },
  { id: "concept-placeholder-aesthetic", title: "Placeholder aesthetic", concept_type: "aesthetic" },
  { id: "concept-placeholder-question-a", title: "Placeholder question A", concept_type: "question" },
  { id: "concept-placeholder-question-b", title: "Placeholder question B", concept_type: "question" },
  { id: "concept-placeholder-movement", title: "Placeholder movement", concept_type: "movement" },
];

// Dimensions the random edges may use, by endpoint kinds.
const WORK_WORK: Dimension[] = ["theme", "question", "mood", "aesthetic", "narrative", "influenced_by"];
const WORK_CONCEPT: Dimension[] = ["embodies"];
const CONCEPT_CONCEPT: Dimension[] = ["related_concept"];

function firstSentence(raw: RawWork): string {
  const text = raw.wikipedia?.sections[0]?.text ?? "";
  const end = text.indexOf(". ");
  return end > 0 ? text.slice(0, end + 1) : text;
}

function buildFixture(raws: RawWork[], seed = SEED): Graph {
  const rand = prng(seed);
  const pick = <T>(xs: T[]): T => xs[Math.floor(rand() * xs.length)];

  const works: Node[] = raws.map((r) => ({
    id: r.id,
    kind: "work",
    medium: r.medium,
    title: r.title,
    year: r.year,
    creators: r.creators.map((c) => c.label),
    description: firstSentence(r),
    wikidata_qid: r.qid,
    links: { wikipedia: r.wikipedia?.url },
  }));
  const concepts: Node[] = CONCEPTS.map((c) => ({
    ...c,
    kind: "concept",
    creators: [],
    description: "Placeholder concept for the renderer spike.",
    links: {},
  }));
  const nodes = [...works, ...concepts];

  const edges: Edge[] = [];
  const seen = new Set<string>();
  const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

  // Real adaptation links, only where both ends are in the set.
  const byQid = new Map(raws.map((r) => [r.qid, r.id]));
  for (const r of raws) {
    for (const b of r.based_on) {
      const target = byQid.get(b.qid);
      if (!target || target === r.id || seen.has(pairKey(r.id, target))) continue;
      seen.add(pairKey(r.id, target));
      edges.push({
        id: `edge-${r.id}--adapted_from--${target}`,
        source: r.id,
        target,
        dimension: "adapted_from",
        explanation: "Based on (Wikidata P144).",
        strength: 1,
        surprise: 1,
        provenance: "factual",
        source_ref: `https://www.wikidata.org/wiki/${r.qid}#P144`,
        reviewed: true,
      });
    }
  }

  // Seeded random placeholder edges, no self-loops, no duplicate pairs.
  let placed = 0;
  while (placed < RANDOM_EDGES) {
    const a = pick(nodes);
    const b = pick(nodes);
    if (a.id === b.id || seen.has(pairKey(a.id, b.id))) continue;
    seen.add(pairKey(a.id, b.id));
    const kinds = a.kind + b.kind;
    const dims = kinds === "workwork" ? WORK_WORK : kinds === "conceptconcept" ? CONCEPT_CONCEPT : WORK_CONCEPT;
    // embodies runs work -> concept.
    const [source, target] = a.kind === "concept" && b.kind === "work" ? [b, a] : [a, b];
    placed++;
    edges.push({
      id: `edge-placeholder-${String(placed).padStart(3, "0")}`,
      source: source.id,
      target: target.id,
      dimension: pick(dims),
      explanation: "Placeholder edge",
      strength: Math.round((0.2 + rand() * 0.8) * 100) / 100,
      surprise: 1 + Math.floor(rand() * 5),
      provenance: "ai_inferred",
      source_ref: "placeholder (fixture.ts)",
      reviewed: false,
    });
  }

  return { nodes, edges };
}

function main(): void {
  const raws: RawWork[] = readdirSync(RAW_DIR)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => JSON.parse(readFileSync(join(RAW_DIR, f), "utf8")));
  const graph = buildFixture(raws);
  mkdirSync("web/public", { recursive: true });
  writeFileSync(OUT, JSON.stringify(graph, null, 2) + "\n");
  console.log(`Wrote ${OUT}: ${graph.nodes.length} nodes, ${graph.edges.length} edges`);
}

if (import.meta.main) main();

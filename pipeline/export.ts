// Step 9: writes web/public/m0-graph.json for Milestone 1, in the shared `Graph` shape. Free, no model calls.
// Nodes: the works (no concepts in M0, per D2). Edges: every accepted edge not dropped by filter.ts,
// as `ai_inferred` and `reviewed: false` (human rating skipped, see the roadmap), plus the Wikidata
// `based on` links between works as `factual` `adapted_from` edges.
//
//   npx tsx pipeline/export.ts

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Dimension, Edge, Graph, Node } from "../shared/types.ts";
import type { FilteredEdge } from "./filter.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "pipeline", "data");
const OUT = join(ROOT, "web", "public", "m0-graph.json");

export const edgeId = (source: string, dimension: Dimension, target: string) => `edge-${source}--${dimension}--${target}`;

// First sentence of the Wikipedia lead. Skips stops after initials and short abbreviations ("Arthur C. Clarke").
export function firstSentence(text: string): string {
  const m = text.match(/^.*?[\p{Ll}\d)"”’]{2}[.!?](?=\s+["“]?\p{Lu}|\s*$)/su);
  return (m ? m[0] : text).replace(/\s*\(\s*\)/g, "").replace(/\s{2,}/g, " ").trim();
}

// Without facet embeddings or reviewer marks yet, strength is the judge's specificity scaled to 0..1.
export function judgedEdge(e: FilteredEdge): Edge {
  const j = e.judgement;
  return {
    id: edgeId(e.a, j.dimension, e.b),
    source: e.a,
    target: e.b,
    dimension: j.dimension,
    explanation: j.explanation,
    strength: j.specificity / 5,
    surprise: j.surprise,
    provenance: "ai_inferred",
    source_ref: `${e.model} ${e.prompt_version}`,
    reviewed: false,
  };
}

export function workNode(raw: any, profile: any): Node {
  const { confidence, unsupported, ...facets } = profile.profile;
  const lead = raw.wikipedia.sections.find((s: any) => s.heading === "")?.text ?? "";
  return {
    id: raw.id,
    kind: "work",
    medium: raw.medium,
    title: raw.title,
    year: raw.year ?? undefined,
    creators: [...new Set<string>(raw.creators.map((c: any) => c.label))],
    description: firstSentence(lead),
    facets,
    wikidata_qid: raw.qid,
    links: { wikipedia: raw.wikipedia.url, wikidata: raw.wikidata_url },
  };
}

export function adaptationEdges(raws: any[]): Edge[] {
  const byQid = new Map(raws.map((r) => [r.qid, r]));
  return raws.flatMap((r) =>
    r.based_on
      .filter((b: any) => byQid.has(b.qid))
      .map((b: any): Edge => ({
        id: edgeId(r.id, "adapted_from", byQid.get(b.qid).id),
        source: r.id,
        target: byQid.get(b.qid).id,
        dimension: "adapted_from",
        explanation: `${r.title} is based on ${byQid.get(b.qid).title} (Wikidata).`,
        strength: 1,
        surprise: 1,
        provenance: "factual",
        source_ref: `${r.wikidata_url}#P144`,
        reviewed: true,
      })),
  );
}

function main() {
  const raws = readdirSync(join(DATA_DIR, "00-raw")).map((f) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8")));
  const nodes = raws.map((r) => workNode(r, JSON.parse(readFileSync(join(DATA_DIR, "01-profiles", `${r.id}.json`), "utf8"))));
  const filtered: FilteredEdge[] = JSON.parse(readFileSync(join(DATA_DIR, "04-filtered.json"), "utf8"));
  const judged = filtered.filter((e) => !e.dropped).map(judgedEdge);
  const factual = adaptationEdges(raws);
  const graph: Graph = { nodes, edges: [...factual, ...judged] };

  const ids = new Set(nodes.map((n) => n.id));
  const bad = graph.edges.filter((e) => !ids.has(e.source) || !ids.has(e.target));
  if (bad.length) throw new Error(`Edges point at missing nodes: ${bad.map((e) => e.id).join(", ")}`);
  if (new Set(graph.edges.map((e) => e.id)).size !== graph.edges.length) throw new Error("Duplicate edge ids");

  writeFileSync(OUT, JSON.stringify(graph, null, 2) + "\n");
  console.log(`Wrote ${OUT}: ${nodes.length} nodes, ${judged.length} ai_inferred edges (unreviewed), ${factual.length} factual edges.`);
}

if (import.meta.main) main();

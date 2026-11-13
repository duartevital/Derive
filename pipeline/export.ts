// Writes web/public/graph.json in the shared `Graph` shape. Free, no model calls.
// Nodes: the works, plus the concepts from 05-concepts.json (Milestone 2 step 2).
// Edges: the accepted judge edges not dropped by filter.ts, capped per work (D12, `capEdges`), one `embodies` edge per work and concept,
// all `ai_inferred` and `reviewed: false` (AI verdicts accepted as they are, see the roadmap), plus the
// Wikidata `based on` links between works as `factual` `adapted_from` edges, and the Wikidata "influenced by" and
// "inspired by" links from influences.ts and the Wikipedia sentences confirmed by extract-influences.ts as
// `factual` `influenced_by` edges (Milestone 3 D11). Factual edges sit outside the cap (D10).
// Prints graph checks: connected, no orphan nodes, no concept above the size cap.
//
//   npx tsx pipeline/export.ts

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Dimension, Edge, Graph, Node } from "../shared/types.ts";
import { MAX_WORKS, type Concept } from "./concepts.ts";
import type { RewriteFile } from "./despoil-embodies.ts";
import type { Influence } from "./extract-influences.ts";
import type { FilteredEdge } from "./filter.ts";
import { INFLUENCE_PROPS, type WikidataLink } from "./influences.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = join(ROOT, "pipeline", "data");
const OUT = join(ROOT, "web", "public", "graph.json");

export const edgeId = (source: string, dimension: Dimension, target: string) => `edge-${source}--${dimension}--${target}`;

// First sentence of the Wikipedia lead. Skips stops after initials and short abbreviations ("Arthur C. Clarke").
export function firstSentence(text: string): string {
  const m = text.match(/^.*?[\p{Ll}\d)"”’]{2}[.!?](?=\s+["“]?\p{Lu}|\s*$)/su);
  return (m ? m[0] : text).replace(/\s*\(\s*\)/g, "").replace(/\s{2,}/g, " ").trim();
}

// Without facet embeddings or reviewer marks yet, strength is the judge's specificity scaled to 0..1.
// The explanation is the final text from filter.ts (the rewrite where one exists); the source names both
// prompt versions then.
export function judgedEdge(e: FilteredEdge): Edge {
  const j = e.judgement;
  return {
    id: edgeId(e.a, j.dimension, e.b),
    source: e.a,
    target: e.b,
    dimension: j.dimension,
    explanation: e.explanation,
    strength: j.specificity / 5,
    surprise: j.surprise,
    provenance: "ai_inferred",
    source_ref: `${e.model} ${e.prompt_version}${e.rewrite ? ` + ${e.rewrite}` : ""}`,
    reviewed: false,
    spoiler: e.spoiler,
  };
}

// D12: judged edges per work, to choose a cap from.
export function degreeReport(works: string[], edges: { source: string; target: string }[]): string {
  const deg = new Map(works.map((w) => [w, 0]));
  for (const e of edges) for (const id of [e.source, e.target]) deg.set(id, (deg.get(id) ?? 0) + 1);
  const d = [...deg.values()].sort((x, y) => x - y);
  const at = (q: number) => d[Math.min(d.length - 1, Math.floor(q * d.length))];
  const top = [...deg.entries()].sort((x, y) => y[1] - x[1]).slice(0, 5).map(([w, n]) => `${w} ${n}`);
  return `Judged edges per work: min ${d[0]}, median ${at(0.5)}, 90th percentile ${at(0.9)}, max ${d.at(-1)}; ` +
    `${d.filter((n) => n === 0).length} with none, ${d.filter((n) => n > 8).length} above 8, ${d.filter((n) => n > 12).length} above 12. Most: ${top.join(", ")}.`;
}

// D12: at most `cap` judged edges per work. Strongest first (strength, then surprise). The first pass keeps up
// to `crossSlots` edges per work that cross medium, so the cap does not leave only same-medium links (vision
// principle 6); the second fills the rest. An edge stays only while both its works are under the cap.
export const EDGE_CAP = 10;
export const CROSS_SLOTS = 2;
export function capEdges(edges: Edge[], medium: Map<string, string | undefined>, cap = EDGE_CAP, crossSlots = CROSS_SLOTS): Edge[] {
  const ranked = [...edges].sort((x, y) => y.strength - x.strength || y.surprise - x.surprise || x.id.localeCompare(y.id));
  const deg = new Map<string, number>();
  const cross = new Map<string, number>();
  const n = (m: Map<string, number>, id: string) => m.get(id) ?? 0;
  const kept = new Set<Edge>();
  const keep = (e: Edge) => {
    kept.add(e);
    for (const id of [e.source, e.target]) deg.set(id, n(deg, id) + 1);
  };
  for (const e of ranked) {
    if (medium.get(e.source) === medium.get(e.target)) continue;
    if ([e.source, e.target].every((id) => n(cross, id) < crossSlots && n(deg, id) < cap)) {
      keep(e);
      for (const id of [e.source, e.target]) cross.set(id, n(cross, id) + 1);
    }
  }
  for (const e of ranked) if (!kept.has(e) && [e.source, e.target].every((id) => n(deg, id) < cap)) keep(e);
  return ranked.filter((e) => kept.has(e));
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

// D11: a Wikidata-only influence gets a short template with the Wikidata link, from the influenced work to its influence.
export function wikidataInfluenceEdges(links: WikidataLink[], raws: any[]): Edge[] {
  const byId = new Map(raws.map((r) => [r.id, r]));
  return links.filter((l) => byId.has(l.source) && byId.has(l.target)).map((l): Edge => {
    const [from, to] = [byId.get(l.source), byId.get(l.target)];
    return {
      id: edgeId(l.source, "influenced_by", l.target),
      source: l.source,
      target: l.target,
      dimension: "influenced_by",
      explanation: `Wikidata: ${from.title} was ${INFLUENCE_PROPS[l.property]} ${to.title}.`,
      strength: 1,
      surprise: 1,
      provenance: "factual",
      source_ref: `${from.wikidata_url}#${l.property}`,
      reviewed: true,
    };
  });
}

// D11: the Wikipedia sentence that states the influence, quoted, with a link to the article section at the
// revision read. One edge per direction: the first sentence found wins.
export function wikipediaInfluenceEdges(influences: Influence[]): Edge[] {
  const out = new Map<string, Edge>();
  for (const f of influences) {
    const id = edgeId(f.source, "influenced_by", f.target);
    const anchor = f.section ? `#${encodeURIComponent(f.section.replace(/ /g, "_"))}` : "";
    if (!out.has(id))
      out.set(id, {
        id,
        source: f.source,
        target: f.target,
        dimension: "influenced_by",
        explanation: `“${f.sentence}”`,
        strength: 1,
        surprise: 1,
        provenance: "factual",
        source_ref: `https://en.wikipedia.org/w/index.php?title=${encodeURIComponent(f.article.replace(/ /g, "_"))}&oldid=${f.revid}${anchor}`,
        reviewed: true,
      });
  }
  return [...out.values()];
}

// A Wikipedia quote replaces the Wikidata template for the same pair and direction.
export function influenceEdges(wikidata: Edge[], wikipedia: Edge[]): Edge[] {
  const quoted = new Set(wikipedia.map((e) => e.id));
  return [...wikipedia, ...wikidata.filter((e) => !quoted.has(e.id))];
}

export function conceptNode(c: Concept): Node {
  return { id: c.id, kind: "concept", concept_type: c.concept_type, title: c.name, creators: [], description: c.definition, links: {} };
}

// One edge per work in the concept. The explanation is the profile's own words for that work:
// a theme or mood note if the work has one in this concept, else its question, else its symbol.
export function embodiesEdges(c: Concept, sourceRef: string): Edge[] {
  const rank = { theme: 0, mood: 1, question: 2, symbol: 3 } as const;
  return c.works.map((work) => {
    const mine = c.labels.filter((l) => l.work === work).sort((x, y) => rank[x.kind] - rank[y.kind]);
    const best = mine[0];
    const explanation = best.note ?? (best.kind === "symbol" ? `Recurring motif: ${best.text}.` : best.text);
    return {
      id: edgeId(work, "embodies", c.id),
      source: work,
      target: c.id,
      dimension: "embodies",
      explanation,
      strength: mine.length >= 2 ? 0.8 : 0.6,
      surprise: 1,
      provenance: "ai_inferred",
      source_ref: sourceRef,
      reviewed: false,
    };
  });
}

// The spoiler pass for embodies edges (despoil-embodies.ts): a rewrite applies while the line it rewrote is
// still the edge's line, so a changed concept label falls back to its own words until it is rewritten again.
export function applyRewrites(edges: Edge[], file: RewriteFile | null): Edge[] {
  return edges.map((e) => {
    const r = file?.rewrites[e.id];
    if (!r || r.before !== e.explanation) return e;
    return { ...e, explanation: r.explanation, ...(r.spoiler ? { spoiler: true } : {}), source_ref: `${e.source_ref} + ${file!.prompt_version}` };
  });
}

export function graphChecks(graph: Graph): string[] {
  const neighbours = new Map(graph.nodes.map((n) => [n.id, new Set<string>()]));
  for (const e of graph.edges) {
    neighbours.get(e.source)!.add(e.target);
    neighbours.get(e.target)!.add(e.source);
  }
  const problems: string[] = [];
  const orphans = graph.nodes.filter((n) => neighbours.get(n.id)!.size === 0).map((n) => n.id);
  if (orphans.length) problems.push(`orphan nodes: ${orphans.join(", ")}`);
  const seen = new Set<string>();
  const queue = graph.nodes.length ? [graph.nodes[0].id] : [];
  for (const id of queue) {
    if (seen.has(id)) continue;
    seen.add(id);
    queue.push(...neighbours.get(id)!);
  }
  if (seen.size < graph.nodes.length) problems.push(`not connected: ${graph.nodes.length - seen.size} node(s) unreachable from ${graph.nodes[0].id}`);
  const big = graph.nodes.filter((n) => n.kind === "concept" && neighbours.get(n.id)!.size > MAX_WORKS).map((n) => n.id);
  if (big.length) problems.push(`concepts above ${MAX_WORKS} works: ${big.join(", ")}`);
  return problems;
}

function main() {
  // A work enters the graph once it has a profile (more-works-1.md: new works are ingested before they are profiled).
  const ingested = readdirSync(join(DATA_DIR, "00-raw")).map((f) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8")));
  const raws = ingested.filter((r) => existsSync(join(DATA_DIR, "01-profiles", `${r.id}.json`)));
  if (raws.length < ingested.length) console.log(`${ingested.length - raws.length} ingested works not profiled yet, left out with their edges.`);
  const inGraph = new Set(raws.map((r) => r.id));
  const nodes =raws.map((r) => workNode(r, JSON.parse(readFileSync(join(DATA_DIR, "01-profiles", `${r.id}.json`), "utf8"))));
  const filtered: FilteredEdge[] = JSON.parse(readFileSync(join(DATA_DIR, "04-filtered.json"), "utf8"));
  const all = filtered.filter((e) => !e.dropped).map(judgedEdge);
  console.log(`Before the cap: ${degreeReport(raws.map((r) => r.id), all)}`);
  const judged = capEdges(all, new Map(raws.map((r) => [r.id, r.medium])));
  console.log(`Cap of ${EDGE_CAP} per work (${CROSS_SLOTS} slots kept for cross-medium edges): ${judged.length} of ${all.length} judged edges kept.`);
  const confirmedFile = join(DATA_DIR, "07-influences.json");
  const influences = influenceEdges(
    wikidataInfluenceEdges(JSON.parse(readFileSync(join(DATA_DIR, "00-wikidata-links.json"), "utf8")), raws),
    existsSync(confirmedFile) ? wikipediaInfluenceEdges(JSON.parse(readFileSync(confirmedFile, "utf8")).influences) : [],
  );
  const factual = [...adaptationEdges(raws), ...influences].filter((e) => inGraph.has(e.source) && inGraph.has(e.target));
  const conceptsFile = JSON.parse(readFileSync(join(DATA_DIR, "05-concepts.json"), "utf8"));
  const concepts: Concept[] = conceptsFile.kept;
  const rewritesFile = join(DATA_DIR, "05-embodies-despoiled.json");
  const rewrites: RewriteFile | null = existsSync(rewritesFile) ? JSON.parse(readFileSync(rewritesFile, "utf8")) : null;
  const embodies = applyRewrites(concepts.flatMap((c) => embodiesEdges(c, `${conceptsFile.model} ${conceptsFile.prompt_version}`)), rewrites);
  nodes.push(...concepts.map(conceptNode));
  const graph: Graph = { nodes, edges: [...factual, ...judged, ...embodies] };

  const ids = new Set(nodes.map((n) => n.id));
  const bad = graph.edges.filter((e) => !ids.has(e.source) || !ids.has(e.target));
  if (bad.length) throw new Error(`Edges point at missing nodes: ${bad.map((e) => e.id).join(", ")}`);
  if (new Set(graph.edges.map((e) => e.id)).size !== graph.edges.length) throw new Error("Duplicate edge ids");

  writeFileSync(OUT, JSON.stringify(graph, null, 2) + "\n");
  console.log(
    `Wrote ${OUT}: ${raws.length} works, ${concepts.length} concepts; ${judged.length} judged and ${embodies.length} embodies edges ` +
      `(ai_inferred, unreviewed), ${factual.length} factual edges.`,
  );
  console.log(degreeReport(raws.map((r) => r.id), judged));
  const byMedium = (m: string) => nodes.filter((n) => n.medium === m).length;
  console.log(`Works per medium: ${["film", "tv", "book", "game", "album"].map((m) => `${m} ${byMedium(m)}`).join(", ")}. Spoiler edges: ${judged.filter((e) => e.spoiler).length}.`);
  const problems = graphChecks(graph);
  console.log(problems.length ? `Graph checks failed:\n  ${problems.join("\n  ")}` : "Graph checks: connected, no orphans, no concept above the cap.");
}

if (import.meta.main) main();

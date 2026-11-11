import Graphology from "graphology";
import forceAtlas2 from "graphology-layout-forceatlas2";
import type { Edge, Graph, Node } from "../../shared/types.ts";
import { CONCEPT_COLOR, CONCEPT_SHAPE, DIMENSION_COLOR, MEDIUM_STYLE } from "./style.ts";

// Seeded PRNG so the stress graph and layout are the same on every load.
function prng(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Renderer stress test (milestone 1 step 3): `copies` copies of the graph plus
// random cross edges until there are `totalEdges` edges.
export function stress(data: Graph, copies: number, totalEdges: number): Graph {
  const rand = prng(7);
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  for (let c = 0; c < copies; c++) {
    const id = (s: string) => (c === 0 ? s : `${s}~${c}`);
    for (const n of data.nodes) nodes.push({ ...n, id: id(n.id) });
    for (const e of data.edges) edges.push({ ...e, id: id(e.id), source: id(e.source), target: id(e.target) });
  }
  for (let i = 0; edges.length < totalEdges; i++) {
    const a = nodes[Math.floor(rand() * nodes.length)];
    const b = nodes[Math.floor(rand() * nodes.length)];
    if (a.id === b.id) continue;
    const base = data.edges[i % data.edges.length];
    edges.push({ ...base, id: `edge-stress-${i}`, source: a.id, target: b.id });
  }
  return { nodes, edges };
}

// Graphology graph with the attributes the custom programs read.
// Note: never set `type` from the dimension, Sigma reads `type` as the program name.
export function toGraphology(data: Graph): Graphology {
  const rand = prng(42);
  const g = new Graphology({ multi: true });
  for (const n of data.nodes) {
    const style = n.kind === "work" && n.medium ? MEDIUM_STYLE[n.medium] : { shape: CONCEPT_SHAPE, color: CONCEPT_COLOR };
    g.addNode(n.id, {
      label: n.title,
      kind: n.kind,
      x: rand(),
      y: rand(),
      size: n.kind === "work" ? 7 : 5,
      color: style.color,
      shape: style.shape,
      forceLabel: n.kind === "concept",
    });
  }
  for (const e of data.edges) {
    g.addEdgeWithKey(e.id, e.source, e.target, {
      dimension: e.dimension,
      provenance: e.provenance,
      explanation: e.explanation,
      color: DIMENSION_COLOR[e.dimension],
      size: 0.5 + e.strength * 4,
      dashed: e.provenance === "ai_inferred",
    });
  }
  // Spike only: the plan precomputes ForceAtlas2 offline (ARCHITECTURE.md → Layout).
  forceAtlas2.assign(g, { iterations: 400, settings: { ...forceAtlas2.inferSettings(g), scalingRatio: 8 } });
  return g;
}

// Focus neighbourhood for the two-layer look: the node, its neighbours, then
// neighbours of neighbours, capped at `cap` nodes.
export function focusSet(g: Graphology, start: string, cap = 40): Set<string> {
  const out = new Set([start]);
  let frontier = [start];
  while (frontier.length && out.size < cap) {
    const next: string[] = [];
    for (const n of frontier) {
      for (const m of g.neighbors(n)) {
        if (out.size >= cap) break;
        if (!out.has(m)) {
          out.add(m);
          next.push(m);
        }
      }
    }
    frontier = next;
  }
  return out;
}

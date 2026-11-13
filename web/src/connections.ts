// The node panel's connection list (MVP_SPEC.md → "Node panel", Milestone 3 step 3):
// a node's edges grouped by dimension, plus a "more distant" section per D3.
// Directed facts split by direction: "Influenced by" and "Influence on" are different groups.

import type { Dimension, Edge, Node } from "../../shared/types.ts";

export interface Row {
  edge: Edge;
  other: Node;
  // The next row carries the same explanation (one quote naming several works):
  // the panel prints it once, under the last row of the run.
  sameAsNext?: boolean;
}

export interface Connections {
  distant: Row[];
  // `reverse`: the node is the edge's target (the influence, the original), for directed facts only.
  groups: { dimension: Dimension; reverse: boolean; rows: Row[] }[];
}

// Judged dimensions first, then concepts and facts.
export const DIMENSION_ORDER: Dimension[] = [
  "theme",
  "question",
  "mood",
  "aesthetic",
  "narrative",
  "embodies",
  "adapted_from",
  "influenced_by",
  "related_concept",
];

const DIRECTED = new Set<Dimension>(["adapted_from", "influenced_by"]);
const JUDGED = new Set<Dimension>(["theme", "question", "mood", "aesthetic", "narrative"]);
export const DISTANT_MAX = 2;
export const DISTANT_SURPRISE = 4;

const byStrength = (a: Row, b: Row) => b.edge.strength - a.edge.strength || b.edge.surprise - a.edge.surprise;

/**
 * D3: up to 2 judged edges of a work with surprise 4 or 5 to a work in another
 * medium, strongest first. They leave the grouped list so nothing shows twice.
 * Concepts get no "more distant" section.
 */
export function connectionsOf(node: Node, edges: Edge[], nodesById: Map<string, Node>): Connections {
  const rows: Row[] = [];
  for (const edge of edges) {
    const otherId = edge.source === node.id ? edge.target : edge.target === node.id ? edge.source : null;
    const other = otherId ? nodesById.get(otherId) : undefined;
    if (other) rows.push({ edge, other });
  }
  rows.sort(byStrength);

  const distant =
    node.kind === "work"
      ? rows
          .filter(
            (r) =>
              JUDGED.has(r.edge.dimension) &&
              r.edge.surprise >= DISTANT_SURPRISE &&
              r.other.kind === "work" &&
              r.other.medium !== node.medium,
          )
          .slice(0, DISTANT_MAX)
      : [];
  const inDistant = new Set(distant.map((r) => r.edge.id));

  const groups = DIMENSION_ORDER.flatMap((dimension) => {
    const all = rows.filter((r) => r.edge.dimension === dimension && !inDistant.has(r.edge.id));
    if (!DIRECTED.has(dimension)) return [{ dimension, reverse: false, rows: runs(all) }];
    return [false, true].map((reverse) => ({ dimension, reverse, rows: runs(all.filter((r) => (r.edge.target === node.id) === reverse)) }));
  }).filter((g) => g.rows.length > 0);
  return { distant, groups };
}

// Rows with the same explanation move next to the first of them, keeping order otherwise,
// and all but the last of each run are marked `sameAsNext`.
export function runs(rows: Row[]): Row[] {
  const order: Row[][] = [];
  const byText = new Map<string, Row[]>();
  for (const r of rows) {
    const run = byText.get(r.edge.explanation);
    if (run) run.push({ ...r });
    else {
      const fresh = [{ ...r }];
      byText.set(r.edge.explanation, fresh);
      order.push(fresh);
    }
  }
  return order.flatMap((run) => run.map((r, i) => (i < run.length - 1 ? { ...r, sameAsNext: true } : r)));
}

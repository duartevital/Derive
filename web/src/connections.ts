// The node panel's connection list (MVP_SPEC.md → "Node panel", Milestone 3 step 3):
// a node's edges grouped by dimension, plus a "more distant" section per D3.

import type { Dimension, Edge, Node } from "../../shared/types.ts";

export interface Row {
  edge: Edge;
  other: Node;
}

export interface Connections {
  distant: Row[];
  groups: { dimension: Dimension; rows: Row[] }[];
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

  const groups = DIMENSION_ORDER.map((dimension) => ({
    dimension,
    rows: rows.filter((r) => r.edge.dimension === dimension && !inDistant.has(r.edge.id)),
  })).filter((g) => g.rows.length > 0);
  return { distant, groups };
}

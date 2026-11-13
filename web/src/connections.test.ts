import { test } from "node:test";
import assert from "node:assert/strict";
import type { Edge, Node } from "../../shared/types.ts";
import { connectionsOf } from "./connections.ts";

const work = (id: string, medium: Node["medium"]): Node => ({ id, kind: "work", medium, title: id, creators: [], description: "", links: {} });
const concept = (id: string): Node => ({ id, kind: "concept", concept_type: "theme", title: id, creators: [], description: "", links: {} });
let n = 0;
const edge = (source: string, target: string, dimension: Edge["dimension"], strength: number, surprise: number): Edge => ({
  id: `e${n++}`,
  source,
  target,
  dimension,
  strength,
  surprise,
  explanation: "",
  provenance: "ai_inferred",
  source_ref: "",
  reviewed: false,
});

const nodes = [work("film", "film"), work("film2", "film"), work("album", "album"), work("game", "game"), work("book", "book"), concept("c")];
const byId = new Map(nodes.map((x) => [x.id, x]));

test("groups follow the dimension order and sort by strength", () => {
  const edges = [
    edge("film", "film2", "mood", 0.5, 1),
    edge("film", "c", "embodies", 0.8, 1),
    edge("film2", "film", "theme", 0.4, 1), // either direction counts
    edge("film", "film2", "theme", 0.9, 1),
    edge("album", "game", "theme", 0.9, 1), // not this node's edge
  ];
  const { groups, distant } = connectionsOf(byId.get("film")!, edges, byId);
  assert.deepEqual(distant, []);
  assert.deepEqual(
    groups.map((g) => [g.dimension, g.rows.map((r) => r.edge.strength)]),
    [
      ["theme", [0.9, 0.4]],
      ["mood", [0.5]],
      ["embodies", [0.8]],
    ],
  );
  assert.equal(groups[0].rows[1].other.id, "film2");
});

test("more distant: at most 2, surprise 4+, other medium, judged only, strongest first, not repeated", () => {
  const edges = [
    edge("film", "album", "mood", 0.6, 4),
    edge("film", "game", "theme", 0.8, 5),
    edge("film", "book", "question", 0.7, 4),
    edge("film", "film2", "theme", 0.9, 5), // same medium
    edge("film", "c", "embodies", 0.9, 5), // concept
    edge("film", "album", "theme", 0.9, 3), // surprise too low
  ];
  const { distant, groups } = connectionsOf(byId.get("film")!, edges, byId);
  assert.deepEqual(
    distant.map((r) => r.other.id),
    ["game", "book"],
  );
  const listed = groups.flatMap((g) => g.rows.map((r) => r.edge.id));
  for (const r of distant) assert.ok(!listed.includes(r.edge.id));
  assert.equal(listed.length, edges.length - 2);
});

test("concepts get no more distant section", () => {
  const edges = [edge("game", "c", "embodies", 0.8, 5), edge("album", "c", "embodies", 0.6, 5)];
  const { distant, groups } = connectionsOf(byId.get("c")!, edges, byId);
  assert.deepEqual(distant, []);
  assert.deepEqual(
    groups[0].rows.map((r) => r.other.id),
    ["game", "album"],
  );
});

test("directed facts split by direction: the node's influences apart from what it influenced", () => {
  const edges = [
    edge("film", "film2", "influenced_by", 1, 1), // film was influenced by film2
    edge("game", "film", "influenced_by", 1, 1), // game was influenced by film
    edge("album", "film", "adapted_from", 1, 1), // album adapts film
  ];
  const { groups } = connectionsOf(byId.get("film")!, edges, byId);
  assert.deepEqual(
    groups.map((g) => [g.dimension, g.reverse, g.rows.map((r) => r.other.id)]),
    [
      ["adapted_from", true, ["album"]],
      ["influenced_by", false, ["film2"]],
      ["influenced_by", true, ["game"]],
    ],
  );
});

test("rows sharing one quote sit together and print it once, under the last", () => {
  const quoted = (target: string, text: string) => ({ ...edge("film", target, "influenced_by", 1, 1), explanation: text });
  const edges = [quoted("film2", "Q1"), quoted("album", "Q2"), quoted("game", "Q1"), quoted("book", "Q1")];
  const [g] = connectionsOf(byId.get("film")!, edges, byId).groups;
  assert.deepEqual(
    g.rows.map((r) => [r.other.id, !!r.sameAsNext]),
    [["film2", true], ["game", true], ["book", false], ["album", false]],
  );
});

import assert from "node:assert/strict";
import { test } from "node:test";
import type { Concept } from "./concepts.ts";
import { adaptationEdges, capEdges, degreeReport, embodiesEdges, firstSentence, graphChecks, judgedEdge } from "./export.ts";

test("firstSentence keeps initials inside the sentence", () => {
  assert.equal(
    firstSentence("2001 is a film by Stanley Kubrick, who co-wrote it with Arthur C. Clarke. It follows a voyage."),
    "2001 is a film by Stanley Kubrick, who co-wrote it with Arthur C. Clarke.",
  );
  assert.equal(firstSentence("One sentence only."), "One sentence only.");
  assert.equal(firstSentence("Solaris () is a  1961 novel."), "Solaris is a 1961 novel.");
});

test("judgedEdge is ai_inferred, unreviewed, with strength from specificity and the model as source", () => {
  const e = judgedEdge({
    pair: "a__b", a: "a", b: "b", model: "claude-sonnet-5-5", prompt_version: "judge.v2", dropped: null, flags: [],
    judgement: { verdict: "accept", dimension: "mood", explanation: "old", specificity: 4, surprise: 3 },
    explanation: "x", spoiler: true, rewrite: "despoil.v3",
  });
  assert.deepEqual(e, {
    id: "edge-a--mood--b", source: "a", target: "b", dimension: "mood", explanation: "x",
    strength: 0.8, surprise: 3, provenance: "ai_inferred", source_ref: "claude-sonnet-5-5 judge.v2 + despoil.v3", reviewed: false, spoiler: true,
  });
});

test("degreeReport counts judged edges per work, including works with none", () => {
  const r = degreeReport(["a", "b", "c", "d"], [{ source: "a", target: "b" }, { source: "a", target: "c" }]);
  assert.match(r, /min 0, median 1, .*max 2; 1 with none/);
});

test("adaptationEdges links only works inside the set, from adaptation to source", () => {
  const raws = [
    { id: "film", qid: "Q2", title: "Film", wikidata_url: "https://www.wikidata.org/wiki/Q2", based_on: [{ qid: "Q1" }, { qid: "Q9" }] },
    { id: "novel", qid: "Q1", title: "Novel", wikidata_url: "https://www.wikidata.org/wiki/Q1", based_on: [] },
  ];
  const edges = adaptationEdges(raws);
  assert.equal(edges.length, 1);
  assert.equal(edges[0].id, "edge-film--adapted_from--novel");
  assert.equal(edges[0].provenance, "factual");
});

const concept: Concept = {
  id: "concept-borrowed-memory", name: "borrowed memory", concept_type: "theme", definition: "d", works: ["a", "b"],
  labels: [
    { id: "L1", work: "a", kind: "symbol", text: "Photographs" },
    { id: "L2", work: "a", kind: "theme", text: "Implanted past", note: "Her childhood belongs to someone else." },
    { id: "L3", work: "b", kind: "symbol", text: "Photographs" },
  ],
};

test("embodiesEdges uses the work's best label as explanation and counts labels for strength", () => {
  const [a, b] = embodiesEdges(concept, "m concepts.v2");
  assert.deepEqual(a, {
    id: "edge-a--embodies--concept-borrowed-memory", source: "a", target: "concept-borrowed-memory", dimension: "embodies",
    explanation: "Her childhood belongs to someone else.", strength: 0.8, surprise: 1, provenance: "ai_inferred",
    source_ref: "m concepts.v2", reviewed: false,
  });
  assert.equal(b.explanation, "Recurring motif: Photographs.");
  assert.equal(b.strength, 0.6);
});

test("graphChecks reports orphans and unconnected parts", () => {
  const node = (id: string) => ({ id, kind: "work" as const, title: id, creators: [], description: "", links: {} });
  const edge = (source: string, target: string) => ({ ...embodiesEdges(concept, "x")[0], id: `${source}-${target}`, source, target });
  assert.deepEqual(graphChecks({ nodes: [node("a"), node("b")], edges: [edge("a", "b")] }), []);
  assert.deepEqual(graphChecks({ nodes: [node("a"), node("b"), node("c"), node("d"), node("e")], edges: [edge("a", "b"), edge("c", "d")] }), [
    "orphan nodes: e",
    "not connected: 3 node(s) unreachable from a",
  ]);
});

test("capEdges keeps the strongest edges per work and saves slots for edges across medium", () => {
  const e = (id: string, source: string, target: string, strength: number) =>
    ({ id, source, target, dimension: "theme", explanation: "", strength, surprise: 3, provenance: "ai_inferred", source_ref: "", reviewed: false }) as const;
  const medium = new Map([["h", "film"], ["f1", "film"], ["f2", "film"], ["f3", "film"], ["b1", "book"]]);
  const kept = capEdges([e("1", "h", "f1", 1), e("2", "h", "f2", 0.9), e("3", "h", "f3", 0.8), e("4", "h", "b1", 0.2)], medium, 3, 1);
  assert.deepEqual(kept.map((x) => x.id).sort(), ["1", "2", "4"]);
});

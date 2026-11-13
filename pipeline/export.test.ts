import assert from "node:assert/strict";
import { test } from "node:test";
import type { Concept } from "./concepts.ts";
import { adaptationEdges, applyRewrites, capEdges, degreeReport, embodiesEdges, firstSentence, graphChecks, judgedEdge, influenceEdges, wikidataInfluenceEdges, wikipediaInfluenceEdges } from "./export.ts";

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

test("wikidataInfluenceEdges are factual, from the influenced work to its influence, with the Wikidata claim as source", () => {
  const raws = [
    { id: "game", title: "Game", wikidata_url: "https://www.wikidata.org/wiki/Q1" },
    { id: "show", title: "Show", wikidata_url: "https://www.wikidata.org/wiki/Q2" },
  ];
  assert.deepEqual(wikidataInfluenceEdges([{ source: "game", target: "show", property: "P737" }], raws), [
    {
      id: "edge-game--influenced_by--show", source: "game", target: "show", dimension: "influenced_by",
      explanation: "Wikidata: Game was influenced by Show.", strength: 1, surprise: 1, provenance: "factual",
      source_ref: "https://www.wikidata.org/wiki/Q1#P737", reviewed: true,
    },
  ]);
});

test("wikipediaInfluenceEdges quote the sentence, link the section at the revision, and replace the Wikidata template", () => {
  const f = { source: "game", target: "show", sentence: "Game drew on Show.", section: "Video games", article: "Show (TV series)", revid: 42 };
  const [e, ...rest] = wikipediaInfluenceEdges([f, { ...f, sentence: "Again." }]);
  assert.equal(rest.length, 0); // one edge per direction
  assert.equal(e.id, "edge-game--influenced_by--show");
  assert.equal(e.explanation, "“Game drew on Show.”");
  assert.equal(e.source_ref, "https://en.wikipedia.org/w/index.php?title=Show_(TV_series)&oldid=42#Video_games");
  const raws = [{ id: "game", title: "Game", wikidata_url: "u1" }, { id: "show", title: "Show", wikidata_url: "u2" }, { id: "book", title: "Book", wikidata_url: "u3" }];
  const wikidata = wikidataInfluenceEdges([{ source: "game", target: "show", property: "P737" }, { source: "book", target: "show", property: "P941" }], raws);
  assert.deepEqual(influenceEdges(wikidata, [e]).map((x) => x.explanation), ["“Game drew on Show.”", "Wikidata: Book was inspired by Show."]);
});

test("applyRewrites uses a rewrite only while its source line is unchanged, and marks spoilers", () => {
  const e = (id: string, explanation: string) => ({ id, source: "w", target: "c", dimension: "embodies" as const, explanation, strength: 0.6, surprise: 1, provenance: "ai_inferred" as const, source_ref: "m c.v3", reviewed: false });
  const file = {
    model: "claude-sonnet-5-5" as const,
    prompt_version: "despoil-embodies.v1",
    rewrites: {
      a: { before: "old a", explanation: "new a", spoiler: true, changed: "x" },
      b: { before: "stale", explanation: "new b", spoiler: false, changed: "x" },
    },
  };
  const [a, b, c] = applyRewrites([e("a", "old a"), e("b", "old b"), e("c", "old c")], file);
  assert.deepEqual([a.explanation, a.spoiler, a.source_ref], ["new a", true, "m c.v3 + despoil-embodies.v1"]);
  assert.deepEqual([b.explanation, b.spoiler, c.explanation], ["old b", undefined, "old c"]);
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

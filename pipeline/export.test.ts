import assert from "node:assert/strict";
import { test } from "node:test";
import { adaptationEdges, firstSentence, judgedEdge } from "./export.ts";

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
    judgement: { verdict: "accept", dimension: "mood", explanation: "x", specificity: 4, surprise: 3 },
  });
  assert.deepEqual(e, {
    id: "edge-a--mood--b", source: "a", target: "b", dimension: "mood", explanation: "x",
    strength: 0.8, surprise: 3, provenance: "ai_inferred", source_ref: "claude-sonnet-5-5 judge.v2", reviewed: false,
  });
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

import assert from "node:assert/strict";
import { test } from "node:test";
import { allPairs, facts } from "./pairs.ts";
import { explanationFlags, sentenceCount, styleIssuesIn, userMessage } from "./judge.ts";

const raw = (id: string, qid: string, extra: object = {}) => ({ id, qid, title: id.toUpperCase(), year: 2000, creators: [], based_on: [], influenced_by: [], ...extra });

test("allPairs makes every unordered pair once, with sorted ids", () => {
  const pairs = allPairs([raw("c", "Q3"), raw("a", "Q1"), raw("b", "Q2")]);
  assert.deepEqual(pairs.map((p) => p.id).sort(), ["a__b", "a__c", "b__c"]);
  assert.deepEqual(allPairs([raw("b", "Q2"), raw("c", "Q3"), raw("a", "Q1")]), pairs, "order is fixed whatever the input order");
});

test("facts lists based-on links in either direction and shared creators once", () => {
  const novel = raw("novel", "Q1", { creators: [{ qid: "Q9", role: "author", label: "Ann" }] });
  const film = raw("film", "Q2", {
    based_on: [{ qid: "Q1", label: "NOVEL" }],
    creators: [{ qid: "Q9", role: "director", label: "Ann" }, { qid: "Q9", role: "screenwriter", label: "Ann" }],
  });
  assert.deepEqual(facts(novel, film), ["FILM (2000) is based on NOVEL (2000)", "both by Ann"]);
});

test("judge input drops confidence and unsupported, and says when there are no documented links", () => {
  const file = (t: string) => ({ title: t, year: 2000, medium: "book", profile: { themes: [], confidence: "high", unsupported: ["x"] } });
  const msg = userMessage({ id: "a__b", a: "a", b: "b", facts: [] }, file("A"), file("B"));
  assert.match(msg, /# Work A: A \(2000, book\)/);
  assert.doesNotMatch(msg, /confidence|unsupported/);
  assert.match(msg, /# Documented links\n\nnone$/);
});

test("styleIssuesIn flags the habits the prompts forbid", () => {
  assert.deepEqual(styleIssuesIn("Leonard follows notes tattooed on his body. James follows a letter from his dead wife."), []);
  assert.deepEqual(styleIssuesIn("Both share a town; one is foggy."), ["semicolon", "opens with Both/Each"]);
  assert.deepEqual(styleIssuesIn("A town — foggy, and quiet - waits."), ["dash", ", and"]);
  assert.deepEqual(styleIssuesIn("One follows a note, the other a letter."), ["one … the other"]);
  assert.deepEqual(styleIssuesIn("A well-made, half-remembered town."), []);
});

test("explanationFlags adds length and medium words", () => {
  const long = Array(41).fill("word").join(" ");
  assert.deepEqual(explanationFlags(long), ["OVER-40-WORDS"]);
  assert.deepEqual(explanationFlags("The film shows a town."), ["medium words: film"]);
  assert.deepEqual(explanationFlags("One. Two? Three! Four."), ["OVER-3-SENTENCES"]);
  assert.deepEqual(explanationFlags("Arthur C. Clarke wrote it in 1968."), []);
  assert.equal(sentenceCount("Is it true? Mrs. Chan and Mr. Chow act it out. Josef K. is arrested."), 3);
  assert.deepEqual(styleIssuesIn("Mark and the other innies sort numbers. Each brother blames the other."), []);
});

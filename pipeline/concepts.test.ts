import assert from "node:assert/strict";
import { test } from "node:test";
import { buildLabels, checkConcepts, recurringIdeas, slug, userMessage, type ProfileFile } from "./concepts.ts";

const profile = (id: string, themes: string[], symbols: string[] = []): ProfileFile => ({
  id,
  title: id.toUpperCase(),
  medium: "film",
  profile: { themes: themes.map((label) => ({ label, note: `${label} note` })), mood: [], questions: [], symbols },
});

const profiles = [profile("b", ["Borrowed memory"], ["Rain"]), profile("a", ["Copied self"]), profile("c", ["Borrowed memory too"])];
const labels = buildLabels(profiles);

test("buildLabels numbers labels in a stable order, works sorted by id", () => {
  assert.deepEqual(
    labels.map((l) => [l.id, l.work, l.kind, l.text]),
    [
      ["L001", "a", "theme", "Copied self"],
      ["L002", "b", "theme", "Borrowed memory"],
      ["L003", "b", "symbol", "Rain"],
      ["L004", "c", "theme", "Borrowed memory too"],
    ],
  );
  assert.equal(labels[0].note, "Copied self note");
  assert.equal(labels[2].note, undefined);
});

test("userMessage lists adaptations and groups labels under each work", () => {
  const msg = userMessage(profiles, labels, [["c", "b"]]);
  assert.match(msg, /- c is based on b/);
  assert.match(msg, /## B \(b, film\)\nL002 \[theme\] Borrowed memory\nL003 \[symbol\] Rain/);
});

test("checkConcepts drops a concept made only of a work and its adaptation", () => {
  const concept = { name: "Borrowed memory", concept_type: "theme" as const, definition: "d", label_ids: ["L002", "L004"] };
  const res = checkConcepts({ concepts: [concept] }, labels, ["a", "b", "c"], [["c", "b"]]);
  assert.deepEqual(res.dropped, [{ name: "Borrowed memory", reason: "only a work and its adaptation" }]);
  const wider = checkConcepts({ concepts: [{ ...concept, label_ids: ["L001", "L002", "L004"] }] }, labels, ["a", "b", "c"], [["c", "b"]]);
  assert.equal(wider.kept.length, 1);
});

test("checkConcepts drops single-work concepts and reports unknown and reused ids", () => {
  const res = checkConcepts(
    {
      concepts: [
        { name: "Borrowed memory", concept_type: "theme", definition: "d", label_ids: ["L002", "L004", "L999"] },
        { name: "Lonely copy", concept_type: "theme", definition: "d", label_ids: ["L001", "L002"] },
      ],
    },
    labels,
    ["a", "b", "c", "d"],
  );
  assert.deepEqual(res.kept.map((c) => [c.id, c.works]), [["concept-borrowed-memory", ["b", "c"]]]);
  assert.deepEqual(res.dropped, [{ name: "Lonely copy", reason: "1 work(s)" }]);
  assert.deepEqual(res.unknown_ids, ["L999"]);
  assert.deepEqual(res.reused_ids, ["L002"]);
  assert.equal(res.unused_labels, 2);
  assert.deepEqual(res.works_without_concept, ["a", "d"]);
});

test("checkConcepts flags concepts above the cap and medium words", () => {
  const many = Array.from({ length: 6 }, (_, i) => profile(`w${i}`, ["Shared idea"]));
  const ls = buildLabels(many);
  const res = checkConcepts(
    { concepts: [{ name: "Shared idea", concept_type: "mood", definition: "Felt by every viewer", label_ids: ls.map((l) => l.id) }] },
    ls,
    many.map((p) => p.id),
  );
  assert.deepEqual(res.over_cap, ["concept-shared-idea"]);
  assert.deepEqual(res.medium_words, [{ concept: "concept-shared-idea", words: ["viewer"] }]);
});

test("slug is lower case ascii with dashes", () => {
  assert.equal(slug("Grief that won't end — Solaris"), "grief-that-won-t-end-solaris");
});

test("recurringIdeas checks near-duplicate edges against concepts", () => {
  const filtered = [{ a: "b", b: "x", flags: ["names medium: film", "similar to: c__y, b__z"] }];
  const kept = [{ id: "concept-m", name: "m", concept_type: "theme" as const, definition: "", works: ["b", "c", "x"], labels: [] }];
  assert.deepEqual(recurringIdeas(filtered, kept), [
    { works: ["b", "c", "x", "y"], concept: "concept-m" },
    { works: ["b", "x", "z"], concept: undefined },
  ]);
});

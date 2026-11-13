import assert from "node:assert/strict";
import { test } from "node:test";
import { candidateKey, confirmed, mergeInfluences, unchecked, type ArticleCandidates } from "./extract-influences.ts";

const article: ArticleCandidates = {
  work: "twin-peaks",
  title: "Twin Peaks",
  revid: 7,
  candidates: [
    { section: "Video games", context: "", sentence: "Twin Peaks inspired Alan Wake and Control.", targets: ["alan-wake", "control"] },
    { section: "Reception", context: "", sentence: "Critics found it reminiscent of Vertigo.", targets: ["vertigo"] },
  ],
};

test("confirmed keeps stated influences, points them from the influenced work, and drops bad verdicts", () => {
  const got = confirmed(article, [
    { n: 1, target: "alan-wake", influence: true, influenced: "alan-wake" },
    { n: 1, target: "alan-wake", influence: true, influenced: "alan-wake" }, // duplicate
    { n: 1, target: "control", influence: true, influenced: "somewhere-else" }, // direction names neither work
    { n: 2, target: "vertigo", influence: false, influenced: "twin-peaks" },
    { n: 3, target: "alan-wake", influence: true, influenced: "alan-wake" }, // no such sentence
    { n: 2, target: "control", influence: true, influenced: "twin-peaks" }, // target not in that sentence
  ]);
  assert.deepEqual(got, [
    { source: "alan-wake", target: "twin-peaks", sentence: "Twin Peaks inspired Alan Wake and Control.", section: "Video games", article: "Twin Peaks", revid: 7 },
  ]);
});

test("unchecked sends only sentences not checked with the same linked works, and drops empty articles", () => {
  const [one, two] = article.candidates;
  const checked = new Set([candidateKey("twin-peaks", one), candidateKey("twin-peaks", { ...two, targets: [] })]);
  assert.deepEqual(unchecked([article], checked), [{ ...article, candidates: [two] }]);
  assert.deepEqual(unchecked([article], new Set([candidateKey("twin-peaks", one), candidateKey("twin-peaks", two)])), []);
});

test("mergeInfluences keeps earlier influences and adds only new pairs", () => {
  const i = (source: string, target: string, sentence = "s") => ({ source, target, sentence, section: "", article: "", revid: 1 });
  assert.deepEqual(mergeInfluences([i("a", "b", "old")], [i("a", "b", "new"), i("c", "b")]), [i("a", "b", "old"), i("c", "b")]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { confirmed, type ArticleCandidates } from "./extract-influences.ts";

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

import assert from "node:assert/strict";
import { test } from "node:test";
import { mediumWords, type Profile, unwrapProse, userMessage } from "./profile.ts";

const profile: Profile = {
  themes: [{ label: "Made, not born", note: "The protagonist learns the Film's memories were implanted." }],
  questions: ["Does a borrowed memory still count?"],
  mood: [{ label: "Vast loneliness", note: "Long stillness, like a slow track." }],
  aesthetic: "Fog and sodium orange.",
  narrative: "A detective story that turns inward.",
  world: null,
  symbols: ["a wooden horse"],
  confidence: "high",
  unsupported: ["The film's score is mostly synthesisers."],
};

test("mediumWords reports medium words in facets, case-insensitive, deduplicated", () => {
  assert.deepEqual(mediumWords(profile), ["film", "track"]);
});

test("mediumWords ignores the unsupported list and partial words", () => {
  assert.deepEqual(mediumWords({ ...profile, themes: [], mood: [{ label: "Gamely", note: "Filmy light." }] }), []);
});

test("userMessage includes facts and every section with its heading", () => {
  const msg = userMessage({
    title: "X",
    year: 2000,
    medium: "album",
    creators: [{ label: "A", role: "performer" }],
    wikipedia: { title: "X (album)", sections: [{ heading: "", text: "Lead." }, { heading: "Music", text: "Cold." }] },
  });
  assert.match(msg, /Medium: album/);
  assert.match(msg, /Creators: A \(performer\)/);
  assert.match(msg, /## Lead\n\nLead\.\n\n## Music\n\nCold\./);
});

test("unwrapProse unwraps JSON-encoded strings and lists, leaves plain prose alone", () => {
  assert.equal(unwrapProse('"Fog and orange."'), "Fog and orange.");
  assert.equal(unwrapProse('["One.", "Two."]'), "One. Two.");
  assert.equal(unwrapProse('"[\\"One.\\"]"'), "One.");
  assert.equal(unwrapProse("Plain [bracketed] prose."), "Plain [bracketed] prose.");
});

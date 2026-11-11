import assert from "node:assert/strict";
import { test } from "node:test";
import { keepSection, splitSections, wordCount } from "./ingest.ts";

const extract = `Lead paragraph one.
Lead paragraph two.

== Plot ==
Something happens.

== Cast ==
Someone.

== Themes ==
Intro to themes.

=== Memory ===
Memory talk.

== Reception ==

=== Critical response ===
Critics liked it.

=== Box office ===
Money.

== References ==
`;

test("splitSections keeps the lead and nests subsection headings", () => {
  const s = splitSections(extract);
  assert.deepEqual(
    s.map((x) => x.heading),
    ["", "Plot", "Cast", "Themes", "Themes / Memory", "Reception / Critical response", "Reception / Box office"],
  );
  assert.equal(s[0].text, "Lead paragraph one.\nLead paragraph two.");
});

test("keepSection keeps lead, plot, themes and reception, drops cast and box office", () => {
  const kept = splitSections(extract).filter(keepSection).map((x) => x.heading);
  assert.deepEqual(kept, ["", "Plot", "Themes", "Themes / Memory", "Reception / Critical response"]);
});

test("wordCount counts whitespace-separated words", () => {
  assert.equal(wordCount("  one two\nthree  "), 3);
});

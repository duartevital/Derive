import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreCandidate } from "./resolve.ts";
import type { Work } from "./lib/works.ts";

const solarisBook: Work = { id: "solaris-1961", title: "Solaris", medium: "book", year: 1961, hoods: ["sf"], qid: "", why: "" };

test("scoreCandidate prefers the right medium and year", () => {
  const novel = { qid: "Q1", label: "Solaris", description: "1961 novel by Stanisław Lem", years: [1961], enwiki: "Solaris (novel)" };
  const film = { qid: "Q2", label: "Solaris", description: "1972 film by Andrei Tarkovsky", years: [1972], enwiki: "Solaris (1972 film)" };
  assert.equal(scoreCandidate(solarisBook, novel), 5);
  assert.equal(scoreCandidate(solarisBook, film), 1);
});

test("scoreCandidate does not reward a missing Wikipedia article", () => {
  const noArticle = { qid: "Q3", label: "Solaris", description: "novel", years: [1961], enwiki: null };
  assert.equal(scoreCandidate(solarisBook, noArticle), 4);
});

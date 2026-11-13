import assert from "node:assert/strict";
import { test } from "node:test";
import { candidates, wikidataLinks, wikitextToSentences } from "./influences.ts";

const WIKITEXT = `{{Infobox video game
| title = X {{nowrap|nested}}
}}
'''Link's Awakening''' is a [[action-adventure game|game]].<ref name="a">{{cite web|url=x}}</ref>

== Development ==
[[File:Twin.jpg|thumb|A still from [[Twin Peaks]]]]
The team worked for a year. Director Takashi Tezuka said the story was influenced by ''[[Twin Peaks]]''.<ref>Iwata Asks</ref> It also cites [[Some Other Show]] as a model.
<!-- a comment about [[Twin Peaks]] -->
Tezuka watched [[twin_Peaks#Season 1|the show]] every week.
`;

test("wikitextToSentences drops templates, refs, files and comments, and keeps each sentence's links", () => {
  const paragraphs = wikitextToSentences(WIKITEXT);
  const all = paragraphs.flat();
  assert.deepEqual(all[0], { section: "", text: "Link's Awakening is a game.", links: ["Action-adventure game"] });
  const dev = paragraphs[1];
  assert.equal(dev.length, 3);
  assert.deepEqual(dev[1], { section: "Development", text: "Director Takashi Tezuka said the story was influenced by Twin Peaks.", links: ["Twin Peaks"] });
  assert.deepEqual(all.at(-1)!.links, ["Twin Peaks"]); // fragment dropped, first letter and underscores normalised
  assert.ok(!all.some((s) => /comment|thumb|Infobox|Iwata/.test(s.text)));
});

test("candidates need a cue word and a link to another of our works, with the sentence before as context", () => {
  const ours = new Map([["Twin Peaks", "twin-peaks-1990"], ["Link's Awakening", "links-awakening"]]);
  const got = candidates(wikitextToSentences(WIKITEXT), "links-awakening", (t) => ours.get(t));
  // "cites Some Other Show": cue, but the link is outside the set. "watched Twin Peaks": link, no cue.
  assert.deepEqual(got, [
    { section: "Development", context: "The team worked for a year.", sentence: "Director Takashi Tezuka said the story was influenced by Twin Peaks.", targets: ["twin-peaks-1990"] },
  ]);
  // A cue sentence that links only to the work itself is no candidate.
  const self = wikitextToSentences("[[Twin Peaks]] was influenced by [[Twin Peaks]] fans.");
  assert.deepEqual(candidates(self, "twin-peaks-1990", (t) => ours.get(t)), []);
});

test("wikidataLinks keeps P737 and P941 claims between our works, once per pair and direction", () => {
  const claim = (id: string, rank = "normal") => ({ rank, mainsnak: { datavalue: { value: { id } } } });
  const raws = [{ id: "game", qid: "Q1" }, { id: "show", qid: "Q2" }];
  const entities = {
    Q1: { claims: { P737: [claim("Q2"), claim("Q99")], P941: [claim("Q2")] } },
    Q2: { claims: { P941: [claim("Q1", "deprecated")] } },
  };
  assert.deepEqual(wikidataLinks(raws, entities), [{ source: "game", target: "show", property: "P737" }]);
});

# More works, batch 7

_Last updated: 2026-11-17. Status: **active**. D1 to D6 decided; exported and deployed, your check next_

The seventh batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). Same add-only pipeline as batches 3 to 6 (`more-works-6.md`). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 100 works (your call: "another batch of 100"), 811 works after it. Two commits as before | decided 2026-11-17 |
| D2 | Which works | As batches 4 to 6: deepen all eight neighbourhoods, 25 per medium group (film and TV, books, games, albums), most works in two neighbourhoods | decided 2026-11-17 |
| D3 | Concept cap | 15% of about 810 works is 121; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 121 | decided 2026-11-17 |
| D4 | Usage and parallelism | About 1,200 calls, about 9M input and 1M output tokens, as batch 5. At most 5 parallel `claude -p` processes, 3 for the fix pass. Distant picks left as they are (no decision yet) | decided 2026-11-17 |
| D5 | One work as everyone's distant pick | Moon (2009) became the distant pick of 431 works (374 on mood): its moods are generic and its themes specific, so it wins the "close on one facet, far on the rest" gap against almost everything. Your call: cap it. `candidates.ts` now lets one work be the distant pick of at most 4 others (`MAX_DISTANT_USES`); the next-best partner takes over. Judge run 1,339 → 1,199 pairs (the old works that had Moon get a real new-work candidate instead), about 1,450 calls and 9.3M input for the batch; given the go-ahead on 2026-11-17 | decided 2026-11-17 |
| D6 | A backwards influence | "Dracula ← Nosferatu" rested on a 1926 book cover; your call: deleted from `07-influences.json` (its sentence stays checked, so it is not extracted again). The other 7 links that run against the years stay | decided 2026-11-17 |

## Steps

- [x] Draft 100 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [x] Profiles: 100 calls in 5 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 121
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [x] Judge in shards, then the fix pass on this batch's flagged accepts
- [x] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved to the right work on the first match. 19 articles under 1,000 words were replaced with the same medium and neighbourhood, 8 of them albums: The Conversation → The Dark Knight, Red Harvest → Native Son, The Talented Mr. Ripley → And Then There Were None, The Once and Future King → Treasure Island, In Cold Blood → A Study in Scarlet, Invisible Cities → Gravity's Rainbow, Rendezvous with Rama → Starship Troopers, The NeverEnding Story → The Wind in the Willows, The Magus → The Tin Drum, Brothers: A Tale of Two Sons → Pokémon Gold and Silver, Led Zeppelin IV → Bad, Sticky Fingers → Superunknown, Goodbye Yellow Brick Road → A Moon Shaped Pool, Rage Against the Machine → It Takes a Nation of Millions to Hold Us Back, Parklife → The Eminem Show, Different Class → Enema of the State, Funeral → The Suburbs → The Colour and the Shape, Damn → The Life of Pablo. 811 works in all.

Notes from influences: 553 sentences in 325 of 811 articles; 112 unchecked in 84 articles; 84 Haiku calls (two runs: the default cap of 50 stopped the first), 507 influences in all (42 new: Dark City ← Metropolis, Nosferatu and The Maltese Falcon, Cyberpunk 2077 ← System Shock, Moonlight ← Chungking Express, Children of Men and Control ← A Clockwork Orange, The Dark Knight ← Akira, Coraline ← Alice's Adventures in Wonderland). Wikidata: 24 links between our works. 8 of the 507 run against the years; most are long-running series (Doctor Who, The Simpsons, The X-Files) or a later edition (Persona 3), but Dracula ← Nosferatu rested on a 1926 book cover (deleted, D6).

Notes up to the judge: profiles: 100 calls in 5 processes, 68 high and 32 medium confidence, none low. Concepts: two cover calls (100 works without a concept, then 3, then 0); 59 extended, 5 added ("a second world beneath the first", "effort that resets without finishing", "unpunished crime coming back to claim its doer", "public image as both shield and trap", "crime's glamour once its costs are counted"); 110 concepts, every work in one. Candidates: the first build gave 1,339 pairs with Moon in 431 (D5); after the cap, 1,199 pairs (about 7.43M input tokens), 666 of 711 old works with a new-work candidate, at most 28 per work. Triggers: mood 342, themes 204, concept 195, narrative 183, distant 154, aesthetic 121; 532 across media, 342 with an album. Judge in 5 parallel shards.

Notes from the judge: 5 shards, no failed calls. 363 of 1,199 accepted (30%; batch 6: 28%). By trigger: themes 87/204, concept 78/195, aesthetic 37/121, narrative 51/183, mood 103/342, distant 7/154. Pairs of two new works 24/89 (27%), new with old 339/1,110 (31%). Fix pass: 86 calls (82, then 4 over two more rounds); all 363 pass. Export: 811 works (film 166, TV 46, book 203, game 199, album 197), 110 concepts, 1,940 judged edges after the cap (2,469 accepted), 1,112 `embodies` and 522 factual edges, 209 `spoiler`; checks pass; `graph.json` 6.3 MB. 43 earlier edges pushed out by the cap, over 77 works. New works keep a median of 3 judged edges to older works (batch 6: 2); 3 link only to other new works by judged edges, 7 have no judged edge (A Game of Thrones, And Then There Were None, Nosferatu, Slay the Spire, Spider-Man: Into the Spider-Verse, The Departed, Treasure Island); 23 works in all have none, every one in a concept. Moon keeps 6 judged edges.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-17 | Influence extraction, `influence.v1`, Haiku | 84 | 271k | 30k |
| 2026-11-17 | Profiles, `profile.v2`, Sonnet (5 processes) | 100 | 1.10M | 166k |
| 2026-11-17 | Concepts, `concepts-cover.v1`, Sonnet | 2 | 86k | 14k |
| 2026-11-17 | Judge, `judge.v5`, Sonnet (5 shards) | 1,199 | 8.47M | 857k |
| 2026-11-17 | Fix pass, `despoil.v3 --fix`, Sonnet (3 rounds) | 86 | 309k | 56k |
| 2026-11-17 | **Total** | 1,471 | 10.24M | 1.12M |

## Outcome

_Filled in at the end of the batch._

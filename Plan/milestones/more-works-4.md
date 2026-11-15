# More works, batch 4

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; exported and deployed, your check next_

The fourth batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). Same add-only pipeline and parallel processes as batch 3 (`more-works-3.md`). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 100 works, run end to end without stopping (your call: "another batch of 100"). Two commits as in batch 3 | decided 2026-11-15 |
| D2 | Which works | Deepen all eight neighbourhoods: every work sits in two, old with old as well as old with new, so no neighbourhood grows apart. A quarter per medium | decided 2026-11-15 |
| D3 | Concept cap | 15% of about 410 works is 61; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 61 | decided 2026-11-15 |
| D4 | Usage | About 1,100 calls, about 8M input and 0.9M output tokens, the same as batch 3; given the go-ahead on 2026-11-15 | decided 2026-11-15 |

## Steps

- [x] Draft 100 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [x] Profiles: 100 calls in 4 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 61
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [x] Judge in 6 shards, then the fix pass on this batch's flagged accepts
- [x] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; three first matches were wrong and were set by hand: Akira (the 1988 game → the film, Q1905968), Atlanta (Little Women: Atlanta → the series, Q23016639), The Bloody Chamber (the short story → the collection, Q882388). 5 articles under 1,000 words were replaced with the same medium and neighbourhood: Invisible Cities → The Unbearable Lightness of Being, The NeverEnding Story → The Wonderful Wizard of Oz, Gris → Ori and the Blind Forest, Since I Left You → Random Access Memories, Damn → The Chronic. 411 works in all.

Notes from influences: 239 sentences in 149 of 411 articles; 95 unchecked in 72 articles; 72 Haiku calls, 214 influences in all (72 new: Apocalypse Now ← Heart of Darkness, Until Dawn ← Heavy Rain, Atlanta ← Twin Peaks, BioShock ← Nineteen Eighty-Four, Black Mirror ← BioShock, Braid ← Mulholland Drive). Wikidata: 6 links between our works.

Notes up to the judge: profiles: 100 calls, 80 high, 19 medium and 1 low confidence (Violator: five unsupported labels; kept). Concepts: two calls (the second placed the 6 works the first left out); 37 and 6 extended, 12 added ("institutions sanctioning the violence they disown", "trust corroding in a sealed group", "claustrophobic isolation with no way out", "invented persona as artistic freedom", "can assembled fragments carry real feeling", "reviving an exhausted form through its past", "pattern or coincidence, message or noise", "testimony that cannot settle the truth", "identities bleeding into one another", "entertainment that numbs or kills", "regimes policing bodies and outsiders", "comfort funded by harm kept out of sight"); 76 concepts, every work in one. Candidates: 930 pairs (about 5.77M input tokens); 310 of 311 old works have a new-work candidate. Triggers: mood 363, distant 136, themes 132, narrative 114, concept 105, aesthetic 80; 503 across media, 287 with an album. Judge in 6 parallel shards.

Notes from the judge: 309 of 930 accepted (33%; batch 3: 29%). By trigger: themes 74/132, concept 45/105, aesthetic 30/80, narrative 38/114, mood 116/363, distant 6/136. Pairs of two new works 61/160 (38%), new with old 248/770 (32%). Fix pass: two rounds, 80 calls; 307 of 309 pass, 2 left (filtered out as style). Export: 411 works (film 90, TV 22, book 103, game 99, album 97), 76 concepts, 999 judged edges after the cap (1,318 accepted), 613 `embodies` and 216 factual edges, 118 `spoiler`; checks pass; `graph.json` 3.1 MB. 32 earlier edges pushed out by the cap, over 53 works. New works keep a median of 2 judged edges to older works; 11 link only to other new works by judged edges, 5 have no judged edge (Horses, Mass Effect, The Wonderful Wizard of Oz, Skyrim, Kind of Blue); 13 works in all have none. Distant picks are close to useless now (6 of 136): worth reconsidering before the next batch

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 72 | 233k | 24k |
| 2026-11-15 | Profiles, `profile.v2`, Sonnet (4 processes) | 100 | 1.46M | 189k |
| 2026-11-15 | Concepts, `concepts-cover.v1`, Sonnet | 2 | 72k | 18k |
| 2026-11-15 | Judge, `judge.v5`, Sonnet (6 shards) | 930 | 6.58M | 681k |
| 2026-11-15 | Fix pass, `despoil.v3 --fix`, Sonnet (2 rounds) | 80 | 288k | 49k |
| 2026-11-15 | **Total** | 1,184 | 8.63M | 961k |

## Outcome

_Filled in at the end of the batch._

# More works, batch 5

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; exported and deployed, your check next_

The fifth batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). Same add-only pipeline and parallel processes as batches 3 and 4 (`more-works-4.md`). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 100 works, run end to end (your call: "start another batch of 100"). Two commits as in batches 3 and 4 | decided 2026-11-15 |
| D2 | Which works | As batch 4: deepen all eight neighbourhoods, every work in two, a quarter per medium; more canonical anchors (classic novels, landmark films and albums) that many later works point back to | decided 2026-11-15 |
| D3 | Concept cap | 15% of about 510 works is 76; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 76 | decided 2026-11-15 |
| D4 | Usage | About 1,200 calls, about 9M input and 1M output tokens, as batch 4; given the go-ahead on 2026-11-15. Distant picks are left as they are (batch 4 flagged them; no decision yet) | decided 2026-11-15 |

## Steps

- [x] Draft 100 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [x] Profiles: 100 calls in 4 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 76
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [x] Judge in 6 shards, then the fix pass on this batch's flagged accepts
- [x] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; two first matches were the game series and were set to the game by hand: Fatal Frame (Q2323933), Dead Space (Q729074). 5 articles under 1,000 words were replaced with the same medium and neighbourhood: The Holy Mountain → Crouching Tiger, Hidden Dragon, The Prisoner → The Twilight Zone → Doctor Who (The Twilight Zone was thin too), Pentiment → The Last of Us Part II, Electric Ladyland → Hotel California, Punisher → Folklore. 511 works in all.

Notes from influences: 312 sentences in 194 of 511 articles; 77 unchecked in 58 articles; 58 Haiku calls, 281 influences in all (67 new: Mulholland Drive ← Sunset Boulevard, Mad Max: Fury Road ← Lawrence of Arabia, Se7en ← The Silence of the Lambs, Ōkami ← Ocarina of Time, Psychonauts ← Super Mario 64, Screamadelica ← Pet Sounds). Wikidata: 10 links between our works.

Notes up to the judge: profiles: 100 calls, 79 high and 21 medium confidence, none low. Concepts: three calls (the second and third placed the works the first left out); 33, 3 and 2 extended, 11 added ("revenge that consumes the avenger", "fame that hollows out the person", "damage handed down by parents", "a love picked over after it fails", "women boxed in by what society allows", "altered perception as transcendence", "America's myth against its underside", "addiction as being puppeteered", "rebuilding civilisation and repeating its mistakes", "compulsive absorbed repetition", "gallows humour at the end of everything"); 87 concepts. Thief: The Dark Project and Ulysses are still in no concept after three calls; left so, they are reached through judged and factual edges. Candidates: 987 pairs (about 6.12M input tokens); 404 of 411 old works have a new-work candidate. Triggers: mood 326, narrative 163, themes 153, distant 140, aesthetic 109, concept 96; 521 across media, 310 with an album. Judge in 6 parallel shards.

Notes from the judge: one shard stopped after about 95 calls when parallel `claude -p` processes briefly corrupted `~/.claude.json` (the CLI restored it itself); its last 70 pairs ran in one process, and the fix pass ran at most 3 processes at a time. Six parallel processes is the most to use. 282 of 987 accepted (29%; batch 4: 33%). By trigger: themes 70/153, aesthetic 39/109, concept 30/96, narrative 44/163, mood 93/326, distant 6/140. Pairs of two new works 35/131 (27%), new with old 247/856 (29%). Fix pass: two rounds, 79 calls; 280 of 282 pass, 2 left (filtered out as style). Export: 511 works (film 110, TV 27, book 128, game 124, album 122), 87 concepts, 1,222 judged edges after the cap (1,599 accepted), 742 `embodies` and 285 factual edges, 131 `spoiler`; checks pass; `graph.json` 3.8 MB. 26 earlier edges pushed out by the cap, over 47 works. New works keep a median of 2 judged edges to older works; 6 link only to other new works by judged edges, 10 have no judged edge (The Tree of Life, Thief: The Dark Project, The Simpsons, Baldur's Gate 3, Seven Samurai, Super Mario 64, Tetris, Kindred, Lawrence of Arabia, The Hound of the Baskervilles); 17 works in all have none. Thief has no concept either and hangs on one factual edge (← The Name of the Rose). Distant picks again 6 of 140

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 58 | 188k | 20k |
| 2026-11-15 | Profiles, `profile.v2`, Sonnet (4 processes) | 100 | 1.27M | 180k |
| 2026-11-15 | Concepts, `concepts-cover.v1`, Sonnet | 3 | 153k | 18k |
| 2026-11-15 | Judge, `judge.v5`, Sonnet (6 shards, then 1) | 987 | 6.98M | 690k |
| 2026-11-15 | Fix pass, `despoil.v3 --fix`, Sonnet (2 rounds) | 79 | 284k | 48k |
| 2026-11-15 | **Total** | 1,227 | 8.87M | 956k |

## Outcome

_Filled in at the end of the batch._

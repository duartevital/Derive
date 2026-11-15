# More works, batch 5

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; running_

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
- [ ] Profiles: 100 calls in parallel processes
- [ ] Concepts: cover pass (`concepts-cover.v1`), cap 76
- [ ] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; two first matches were the game series and were set to the game by hand: Fatal Frame (Q2323933), Dead Space (Q729074). 5 articles under 1,000 words were replaced with the same medium and neighbourhood: The Holy Mountain → Crouching Tiger, Hidden Dragon, The Prisoner → The Twilight Zone → Doctor Who (The Twilight Zone was thin too), Pentiment → The Last of Us Part II, Electric Ladyland → Hotel California, Punisher → Folklore. 511 works in all.

Notes from influences: 312 sentences in 194 of 511 articles; 77 unchecked in 58 articles; 58 Haiku calls, 281 influences in all (67 new: Mulholland Drive ← Sunset Boulevard, Mad Max: Fury Road ← Lawrence of Arabia, Se7en ← The Silence of the Lambs, Ōkami ← Ocarina of Time, Psychonauts ← Super Mario 64, Screamadelica ← Pet Sounds). Wikidata: 10 links between our works.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 58 | 188k | 20k |

## Outcome

_Filled in at the end of the batch._

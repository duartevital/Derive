# More works, batch 4

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; running_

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
- [ ] Profiles: 100 calls in parallel processes
- [ ] Concepts: cover pass (`concepts-cover.v1`), cap 61
- [ ] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; three first matches were wrong and were set by hand: Akira (the 1988 game → the film, Q1905968), Atlanta (Little Women: Atlanta → the series, Q23016639), The Bloody Chamber (the short story → the collection, Q882388). 5 articles under 1,000 words were replaced with the same medium and neighbourhood: Invisible Cities → The Unbearable Lightness of Being, The NeverEnding Story → The Wonderful Wizard of Oz, Gris → Ori and the Blind Forest, Since I Left You → Random Access Memories, Damn → The Chronic. 411 works in all.

Notes from influences: 239 sentences in 149 of 411 articles; 95 unchecked in 72 articles; 72 Haiku calls, 214 influences in all (72 new: Apocalypse Now ← Heart of Darkness, Until Dawn ← Heavy Rain, Atlanta ← Twin Peaks, BioShock ← Nineteen Eighty-Four, Black Mirror ← BioShock, Braid ← Mulholland Drive). Wikidata: 6 links between our works.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 72 | 233k | 24k |

## Outcome

_Filled in at the end of the batch._

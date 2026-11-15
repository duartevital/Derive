# More works, batch 3

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; running overnight_

The third batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). It runs the add-only pipeline from batch 1 (`more-works-1.md`) unchanged: same prompts, same candidate rules (D5), concept cover pass (D6), thin-article rule (D7) and factual edges (D8), with the parallel processes of batch 2 (`more-works-2.md` D1). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 100 works in one batch (your call), run end to end overnight without stopping. Two commits: drafts and the Haiku influence run, then everything after | decided 2026-11-15 |
| D2 | Which works | Bridge works: each sits in one batch 2 neighbourhood (`noir`, `myth`, `youth`) and one older one, so the new genres join the old graph (batch 2 left 15 new works linked only to each other). About a third per new neighbourhood, a quarter per medium | decided 2026-11-15 |
| D3 | Concept cap | 15% of about 310 works is 46; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 46 | decided 2026-11-15 |
| D4 | Usage | About 1,000 calls, about 7.5M input and 0.8M output tokens, given the go-ahead on 2026-11-15 ("I got plenty of tokens left") | decided 2026-11-15 |

## Steps

- [x] Draft 100 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [ ] Profiles: 100 calls in parallel processes
- [ ] Concepts: cover pass (`concepts-cover.v1`), cap 46
- [ ] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; Labyrinth first matched the Bowie soundtrack and was set to the film (Q278053), The Silmarillion first matched "Quenta Silmarillion" and was set to the book (Q79762). 8 articles under 1,000 words were replaced with the same medium and neighbourhood: The Conversation → Blue Velvet, The Maltese Falcon → The Girl with the Dragon Tattoo, The City & the City → Strange Case of Dr Jekyll and Mr Hyde, Murder Ballads → Straight Outta Compton, American Recordings → Blood on the Tracks, Circe → The Silmarillion, Funeral → The Suburbs → The College Dropout (The Suburbs was thin too), Carrie & Lowell → Siamese Dream. 311 works in all.

Notes from influences: 159 sentences in 100 of 311 articles; 76 unchecked in 54 articles; 54 Haiku calls, 142 influences in all (60 new: American Idiot ← Quadrophenia, Avatar: The Last Airbender ← Cowboy Bebop, Blood on the Tracks ← Blue, Brazil ← The Third Man, Control ← Stalker, Cyberpunk 2077 ← Blade Runner). Wikidata: 5 links between our works.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 54 | 175k | 21k |

## Outcome

_Filled in at the end of the batch._

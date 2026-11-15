# More works, batch 3

_Last updated: 2026-11-15. Status: **active**. D1 to D4 decided; exported and deployed, your check next_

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
- [x] Profiles: 100 calls in 4 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 46
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [x] Judge in 6 shards, then the fix pass on this batch's flagged accepts
- [x] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved; Labyrinth first matched the Bowie soundtrack and was set to the film (Q278053), The Silmarillion first matched "Quenta Silmarillion" and was set to the book (Q79762). 8 articles under 1,000 words were replaced with the same medium and neighbourhood: The Conversation → Blue Velvet, The Maltese Falcon → The Girl with the Dragon Tattoo, The City & the City → Strange Case of Dr Jekyll and Mr Hyde, Murder Ballads → Straight Outta Compton, American Recordings → Blood on the Tracks, Circe → The Silmarillion, Funeral → The Suburbs → The College Dropout (The Suburbs was thin too), Carrie & Lowell → Siamese Dream. 311 works in all.

Notes from influences: 159 sentences in 100 of 311 articles; 76 unchecked in 54 articles; 54 Haiku calls, 142 influences in all (60 new: American Idiot ← Quadrophenia, Avatar: The Last Airbender ← Cowboy Bebop, Blood on the Tracks ← Blue, Brazil ← The Third Man, Control ← Stalker, Cyberpunk 2077 ← Blade Runner). Wikidata: 5 links between our works.

Notes up to the judge: profiles: 100 calls, 79 high and 21 medium confidence, none low. Concepts: one call; 43 extended and 8 added ("goodness imposed by conditioning", "makeshift family of the abandoned", "outsiders acting where institutions fail", "achievement that leaves you steering nothing", "a following that makes a savior", "violence no motive can answer", "self-directed purpose in an open world", "living with nature rather than conquering it"); 64 concepts, every work in one. Candidates: 863 pairs (about 5.35M input tokens); all 211 old works have a new-work candidate. Triggers: mood 330, themes 142, distant 118, narrative 108, concept 94, aesthetic 71; 494 across media, 273 with an album. Judge in 6 parallel shards.

Notes from the judge: 254 of 863 accepted (29%; batch 2: 25%). By trigger: themes 57/142, concept 39/94, mood 106/330, aesthetic 18/71, narrative 24/108, distant 10/118. Pairs of two new works 60/177 (34%), new with old 194/686 (28%; batch 2: 23%), of which new with a batch 2 work 60/224. Fix pass: 64 calls, then 7 more on what was still flagged; 251 of 254 pass, 3 left (filtered out as style). Export: 311 works (film 71, TV 16, book 78, game 74, album 72), 64 concepts, 751 judged edges after the cap (1,010 accepted), 470 `embodies` and 142 factual edges, 98 `spoiler`; checks pass; `graph.json` 2.3 MB. 30 earlier edges pushed out by the cap, over 51 works. New works keep a median of 2 judged edges to older works (batch 2: 1); 13 link only to other new works by judged edges, 6 have no judged edge (Phoenix Wright: Ace Attorney, The Dark Tower: The Gunslinger, Kingdom Hearts, Mad Max: Fury Road, Labyrinth, Minecraft). The bridges did their job: 37 batch 2 works now have a judged edge to a batch 3 work, and of the 21 batch 2 works with no judged edge outside batch 2, 14 are now tied in; 7 still are not (The Hobbit, Stand by Me, Ōkami, Selling England by the Pound, Rain Dogs, Double Indemnity, Celeste)

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-15 | Influence extraction, `influence.v1`, Haiku | 54 | 175k | 21k |
| 2026-11-15 | Profiles, `profile.v2`, Sonnet (4 processes) | 100 | 1.20M | 169k |
| 2026-11-15 | Concepts, `concepts-cover.v1`, Sonnet | 1 | 54k | 18k |
| 2026-11-15 | Judge, `judge.v5`, Sonnet (6 shards) | 863 | 6.11M | 622k |
| 2026-11-15 | Fix pass, `despoil.v3 --fix`, Sonnet (2 rounds) | 71 | 255k | 47k |
| 2026-11-15 | **Total** | 1,089 | 7.79M | 876k |

## Outcome

_Filled in at the end of the batch._

# More works, batch 2

_Last updated: 2026-11-14. Status: **active**. D1 to D4 decided; judge running_

The second batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). It runs the add-only pipeline from batch 1 (`more-works-1.md`) unchanged: same prompts, same candidate rules (D5), concept cover pass (D6), thin-article rule (D7) and factual edges (D8). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 60 works in one batch instead of two batches of 30 run at the same time: parallel batches would overwrite each other's shared files, and new works from one would never be paired with the other's. Model calls run in parallel processes instead (profiles in 2, judge in 4 shards of at most 150) | decided 2026-11-14 (your call: "two batches in parallel") |
| D2 | Which works | Different genres (your call): three new neighbourhoods of 20 works, each with 5 film or TV, 5 books, 5 games and 5 albums, most bridging into an existing neighbourhood. `noir` (crime, noir and moral rot), `myth` (myth, fantasy and the quest), `youth` (coming of age and first love). `pipeline/lib/works.ts` accepts the three new values | decided 2026-11-14 |
| D3 | Concept cap | 15% of about 210 works is 31; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 31 | decided 2026-11-14 |
| D4 | Usage | About 720 calls, about 5M input and 0.6M output tokens, given the go-ahead on 2026-11-14 (a Saturday) | decided 2026-11-14 |

## Steps

- [x] Draft 60 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [x] Profiles: 60 calls in 2 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 31
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in 4 shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy. **You:** click around and record it in **Outcome**

Notes from the first step: all 60 resolved; EarthBound first matched the Mother series and was set to the game (Q2529000). 8 articles under 1,000 words were replaced with the same medium and neighbourhood: In Cold Blood → Gone Girl, The Talented Mr. Ripley → The Secret History, The Once and Future King → The Lion, the Witch and the Wardrobe, Led Zeppelin IV → In the Court of the Crimson King, Ágætis byrjun → Ys → Selling England by the Pound (Ys was thin too), 2112 → Bat Out of Hell, The 400 Blows → The Breakfast Club. 211 works in all.

Notes up to the judge: influences: 93 sentences in 61 of 211 articles; 23 unchecked in 21 articles; 21 Haiku calls confirmed 19, 82 in all (Silent Hill 2 ← Crime and Punishment, Kid A ← Homogenic, Breaking Bad ← The Shining, Disco Elysium ← True Detective, Undertale ← EarthBound, Black Sabbath ← The Hobbit). Profiles: 60 calls, 50 high and 10 medium confidence, none low. Concepts: one call; 23 extended and 8 added ("honest investigator in a compromised city", "adolescence as an unrepeatable passage", "escape from a hemmed-in life", "perseverance through repeated failure and death", "violence that implicates its doer", "the reluctant chosen one accepts the call", "power or treasure that corrupts its seeker", "rebellion and authenticity bought by commerce"); 56 concepts, every work in one. Candidates: 518 pairs (about 3.2M input tokens), fewer than the 580 estimated; every new work has at least 5 old-work candidates and 147 of 151 old works have one. Triggers: mood 221, distant 84, themes 64, narrative 61, concept 56, aesthetic 32

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|

## Outcome

_Filled in at the end of the batch._

# More works, batch 1

_Last updated: 2026-11-13. Status: **planned**. D1 to D8 decided; steps 1 to 8 done, step 9 waiting for your check_

A separate track next to Milestone 3. It adds about 30 works to the five neighbourhoods we already have. It starts after Milestone 3 step 6 (factual edges, done), because the new works should go through its influence filter and extraction too. Nothing else in polish depends on it, so it gets its own file early (the same exception as Milestone 1 part A). Milestone 3 keeps its own model rule. The track as a whole stops at 1,000 works: past that, the app needs the database and backend from `SCALING.md`. The goal and what was decided are in `IMPLEMENTATION_ROADMAP.md` → "More works". This file holds the steps. Tick a box in the same PR as the work it describes.

Rules (carried over from Milestone 2 part B):
- AI verdicts are accepted as they are. No review step.
- Profiles and judgements are never re-run. This batch only adds to them.
- Prompts stay as they are (`profile.v2`, `judge.v5`, `despoil.v3`), so old and new edges are comparable.
- Every model run gets its own go-ahead. Quote the calls and expected tokens from `--dry` first. Runs of at most 150 calls, outside working hours.
- QIDs come from `resolve.ts`, never from memory.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Where this work lives | Its own track and file, alongside Milestone 3 | — | decided 2026-11-13 |
| D2 | Batch size | About 30 new works per batch, which takes the graph to about 150 works. You click around before any next batch | — | decided 2026-11-13 |
| D3 | Which works | Deepen the five existing neighbourhoods rather than adding a sixth. About 6 per neighbourhood, at least 8 of them bridges. Media aim: 7 film or TV, 7 books, 8 games, 8 albums, keeping close to `MVP_SPEC.md`'s ratio. Claude drafts, you edit | Step 2 | decided 2026-11-13 |
| D4 | Edge cap with new works | Keep Milestone 2 D12 as it is: the best 10 judged edges per work, old or new. Strong new edges may push out edges an existing work shows today | Step 9 | decided 2026-11-13 |
| D5 | Which candidate pairs to judge | Every work, old and new, is ranked against all works. A pair is kept when it touches at least one new work and is not already in `03-judgements/`; skipped pairs do not count toward a work's cap of 8. So new works get candidates among old ones. Each old work adds its single best new-work match too (`OLD_PICKS` = 1): with no limit an old work added up to 8, which in a test of 30 works gave 416 pairs instead of 272. Old-to-old pairs are dropped: those worth judging were judged in Milestone 2. Today `candidates.ts` skips only the Milestone 0 pairs in `02-pairs.json`, so a re-run would spend the caps on pairs already judged. K = 3 and cap 8 stay. Guard against a separate cloud of new works: if fewer than 5 of a new work's candidates are old works, its remaining slots go to the nearest old works first. How many pairs are finally judged is checked against the factual edges before the judge run (step 8) | Step 7 | decided 2026-11-13; one pick per old work decided after the step 1 test |
| D6 | Concepts for the new works | Reuse the cover pass (`concepts-cover.v1`): all 44 concepts stay as seeds with stable ids, only the new works' labels are offered, and the model extends concepts or adds a few new ones. Concepts with 3 to 12 works. The hard cap goes from 18 to 22, which is 15% of about 150 works | Step 6 | decided 2026-11-13 |
| D7 | Thin articles | As in Milestone 2 step 9: replace any work under 1,000 words before any profile call, and keep works from 1,000 to 1,500 words | Step 3 | decided 2026-11-13 |
| D8 | Factual edges with new works | After ingest, the Milestone 3 step 6 sentence filter runs on all works, but only sentences that link to a new work or come from a new work's article are new. One extraction call per article with new sentences (`influence.v1`, Haiku). In Milestone 3 only 35 of 121 articles had any, so expect 10 to 20 calls: new works' articles plus old ones that mention a new work. Same rules as Milestone 3 D10 and D11: not counted towards the cap, the sentence quoted with its source link | Step 4 | decided 2026-11-13 |

## Steps

### 1. Make the pipeline add-only (free) — PR 1
- [x] `candidates.ts` per D5: skip every pair id with a judgement in `03-judgements/`, and emit only pairs with a new work, with the old-works guard and one pick per old work. A work counts as new when no judged pair has it yet. Tests with a small fixture
- [x] `concepts.ts` per D6: the cover pass covers whatever works have no concept, each time it runs, and makes no call when there are none. `MAX_WORKS` becomes 22
- [x] `--dry` on the current data prints 0 calls for profiles, judge and candidates

Notes from step 1: with no new works, `candidates.ts` writes nothing and leaves Milestone 2's `02-candidates.json` as it is. Tested on real data by treating 30 existing works (6 per neighbourhood) as new: 272 pairs, 43 of them new-to-new; every new work has 5 to 13 old-work candidates (median 7) and all 91 old works get one. A separate cloud is not a risk at this spread: the guard did not fire. Without the one-pick limit the same test gave 416 pairs

### 2. Choose the works (free, your time) — PR 2
- [x] Draft about 30 works in `pipeline/works.yaml` per D3, each with `hoods` and a `why` line. Prefer works with a substantial article (themes or reception section)
- [x] **You:** edit and approve the list. Approved 2026-11-13 as drafted
- [x] `resolve.ts` on the new works. The top candidate is accepted when the year and medium match (Milestone 2 D8). Flagged ones are checked

Notes from step 2: 30 works, 6 per neighbourhood; 7 film or TV (6 films, 1 series: The Twilight Zone), 7 books, 8 games, 8 albums; 17 have a second neighbourhood. 27 resolved confidently. Of the 3 flagged, The Twilight Zone (Q742103, the 1959 series) and Inception (Q25188, the film) were right. Flowers for Algernon: the novel's item has no English article, so the work uses the short story's item (Q837934), whose article covers both; its id is `flowers-for-algernon-1959`. Thin articles are found at ingest (step 3)

### 3. Ingest (free) — PR 2
- [x] `ingest.ts` on the new works. Replace thin ones per D7, then record the counts per medium and per neighbourhood here

Notes from step 3: 3 articles under 1,000 words were replaced with the same medium and neighbourhood: The Twilight Zone (863 words) by The X-Files (Q2744, uncanny and sf), Funeral (844) by Joni Mitchell's Blue (Q804554), Rage Against the Machine (618) by Marvin Gaye's What's Going On (Q901648). 8 works between 1,000 and 1,500 words are kept (Gattaca, At the Mountains of Madness, Little Nightmares, Closer, Wild Strawberries, The Sense of an Ending, Spiritfarer, Universal Paperclips). 151 works: film 39, TV 7, book 38, game 34, album 33. New works by first neighbourhood: 6 each; 18 have a second

### 4. Factual edges (model, about 10 to 20 small calls) — PR 3
- [x] `influences.ts` per D8; print the new candidate sentences for you to read. `extract-influences.ts` skips works it has finished, so an old work whose article now links to a new work needs its new sentences offered anyway (and only those)
- [x] **Your go-ahead**, then `extract-influences.ts` with `influence.v1`, unchanged. Expect about 3.5k input tokens each (Milestone 3 measured, CLI share included)

Notes from step 4: `extract-influences.ts` is add-only now: `07-influences.json` keeps a `checked` list (the 52 sentences of Milestone 3 step 6 were recorded as checked first), and a run sends only unchecked sentences, writing after every call. The filter found 71 sentences in 44 of 151 articles; 21 were new, in 14 articles (Inception 6, The X-Files 3, and old articles that now link to a new work). Wikidata adds 1 link. 14 calls confirmed 21 influences, 64 in all (58 distinct pairs; export merges a pair found in both articles). New ones include Inception ← Memento, Paprika, Solaris, Blade Runner and 2001; The X-Files ← Twin Peaks; Deus Ex ← The X-Files; Outer Wilds ← Majora's Mask; Prey ← Gone Home; Nineteen Eighty-Four ← Brave New World; The ArchAndroid ← Ziggy Stardust. Export waits for step 9, when the new works have profiles and concepts. Until then `export.ts` leaves out works without a profile, and their edges, so it keeps working on `main` (the graph is unchanged)

### 5. Profiles (model, about 30 calls) — PR 3
- [x] `profile.ts --dry`, then one run. Expect about 340k input and 55k output tokens. Flag `low` confidence works and replace or drop them

Notes from step 5: 30 calls, all successful; 27 high, 3 medium, 0 low, so nothing replaced. A few profiles name the medium ("songs", "episodes"), left as in Milestone 2

### 6. Concepts (model, 1 call) — PR 3
- [x] Cover pass per D6. Checks: all 44 concept ids still present, every new work in at least one concept, none above 22

Notes from step 6: one call (`concepts-cover.v1`, 569 labels of the 30 works offered). All 44 ids kept; 22 concepts extended and 4 added: "old age as late reckoning" (Wild Strawberries, The Sense of an Ending, Synecdoche), "borrowed identity worn to get by" (Gattaca, Majora's Mask, Sorry to Bother You, Synecdoche), "knowledge pursued past any safe limit" (At the Mountains of Madness, Flowers for Algernon, Prey, Universal Paperclips) and the mood "beauty laid over private or public ruin" (Blue, Heaven or Las Vegas, Pet Sounds, What's Going On). 48 concepts, 3 to 11 works each (median 5), every work in at least one. A trial export with all 151 works passes the graph checks (250 `embodies`, 63 factual edges); `graph.json` is left as it is until step 9

### 7. Embeddings and candidates (free) — PR 4
- [x] `embed.ts` on all works (about 30 s), then `candidates.ts` per D5. Report per new work how many candidates are old works, and old works that gained a new-work candidate. Quote the judge run. Expect about 270 pairs, about 1.9M input and 190k output tokens

Notes from step 7: the 121 old works' vectors are unchanged (max difference 0). `candidates.ts --k 3`: 291 pairs, about 1.80M input and 215k output tokens, a little above the step 1 test (272) because the new works now share concepts. 35 are new-to-new; every new work has 5 to 14 old-work candidates and all 121 old works have one, so the guard did not fire. Triggers: mood 112, concept 47, distant 36, themes 34, aesthetic 34, narrative 28; 184 across media, 97 with an album. Checkpoint numbers for step 8: only 7 of the 30 new works have a factual link (13 links, 6 of them Inception), and 1 of the 291 candidates is already a factual pair

### 8. Judge and fix pass (model, about 290 + 30 calls) — PR 4
- [x] **Checkpoint:** compare step 4's factual edges per new work with its judge candidates. If the new works got many factual links, cut their candidates before the run, but always keep the distant picks (`SCALING.md` → "Factual edges reduce the judge budget"). Record the counts and the rule used here: this batch is the small test batch that sets the judge minimum. Expect few cuts: Milestone 3 found 46 influences across 121 works, most works none
- [x] `judge.ts` with `judge.v5`, in two runs of at most 150 (or two shards in parallel, your call). Log each run below
- [x] `despoil.ts --fix` on the flagged accepts (about a quarter of them)

Notes from step 8: checkpoint: only 7 of the 30 new works have a factual link and 1 candidate is already a factual pair, so nothing was cut. At this size factual edges do not lower the judge budget: the answer for `SCALING.md`'s open "judge minimum" is the full budget until a work has several documented links. Judge: two shards in parallel (146 and 145 calls), no errors. 110 of 291 accepted (38%, Milestone 2: 39%); 58 across media, 30 of 97 with an album, 9 between two new works, 7 marked `spoiler`. Dimensions: question 43, theme 31, mood 17, narrative 15, aesthetic 4. By trigger: themes 24/34, concept 19/47, mood 43/112, narrative 12/28, aesthetic 8/34, distant 4/36. Every new work has an accepted edge except The Left Hand of Darkness (it is reached through concepts). Fix pass on this batch's accepts only (old ones the model left unchanged in Milestone 2 are not sent again): 23 calls, 22 now pass the check, 1 left as is

### 9. Filter, export and check (free) — PR 5
- [x] `filter.ts` and `export.ts` with the cap per D4. Includes the `influenced_by` edges from step 4. Checks: connected, no orphans, no concept above 22. Report works per medium, edges per work, acceptance rate, how many edges that ship today were pushed out by the cap, and for each new work how many kept judged edges reach old works. Name any new work linked only to other new works
- [x] Update the counts that Milestone 3 quotes (works, edges, landing node) if they changed

Notes from step 9: 625 accepted judged edges, 440 kept after the cap of 10 (371 before the batch); 250 `embodies` and 63 factual edges; 67 marked `spoiler`. Checks pass: connected, no orphans, no concept above 22. 151 works: film 39, TV 7, book 38, game 34, album 33. 25 of the 371 judged edges that shipped before were pushed out by the cap, spread over 44 works (at most 2 each: Mirror, The Metamorphosis, Blade Runner 2049, OK Computer, Memento, Low). Every new work reaches old works through judged edges, except The Left Hand of Darkness, which has none and is reached through its concepts; no new work links only to other new works. New works keep 1 to 8 judged edges to old works (median 2): busy old works are full, so many accepted edges to them were capped. Works with no judged edge: Hounds of Love, Psychonauts, The Left Hand of Darkness (4 before the batch). `graph.json` is 1.16 MB; the app builds
- [ ] **You:** click around and record it in **Outcome**. Decide whether to run another batch

## Usage log

Calls and tokens from `calls.jsonl` after each run.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-13 | Influence extraction, `influence.v1`, Haiku × 14 articles | 14 | 45.7k | 4.4k |
| 2026-11-13 | Profiles, `profile.v2`, Sonnet × 30 new works | 30 | 315k | 46k |
| 2026-11-13 | Concepts, `concepts-cover.v1`, Sonnet | 1 | 21.2k | 4.9k |
| 2026-11-13 | Judge, `judge.v5`, Sonnet × 291 candidates (two shards in parallel) | 291 | 2.05M | 223k |
| 2026-11-13 | Fix pass, `despoil.v3 --fix`, Sonnet × 23 flagged accepts | 23 | 82.7k | 15.1k |

## Outcome

_Filled in at the end of the batch._

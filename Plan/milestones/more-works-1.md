# More works, batch 1

_Last updated: 2026-11-13. Status: **planned**. D1 to D8 decided_

A separate track next to Milestone 3. It adds about 30 works to the five neighbourhoods we already have. It starts after Milestone 3 step 6 (factual edges), because that step changes ingest and adds the influence extraction, and the new works should go through the new pipeline once. Nothing else in polish depends on it, so it gets its own file early (the same exception as Milestone 1 part A). Milestone 3 keeps its own model rule. The track as a whole stops at 1,000 works: past that, the app needs the database and backend from `SCALING.md`. The goal and what was decided are in `IMPLEMENTATION_ROADMAP.md` → "More works". This file holds the steps. Tick a box in the same PR as the work it describes.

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
| D5 | Which candidate pairs to judge | Every work, old and new, is ranked against all works. A pair is kept when it touches at least one new work and is not already in `03-judgements/`; skipped pairs do not count toward a work's cap of 8. So new works get candidates among old ones, and old works get new works that land in their top K. Old-to-old pairs are dropped: those worth judging were judged in Milestone 2. Today `candidates.ts` skips only the Milestone 0 pairs in `02-pairs.json`, so a re-run would spend the caps on pairs already judged. K = 3 and cap 8 stay. Guard against a separate cloud of new works: if fewer than 5 of a new work's candidates are old works, its remaining slots go to the nearest old works first | Step 7 | decided 2026-11-13 |
| D6 | Concepts for the new works | Reuse the cover pass (`concepts-cover.v1`): all 44 concepts stay as seeds with stable ids, only the new works' labels are offered, and the model extends concepts or adds a few new ones. Concepts with 3 to 12 works. The hard cap goes from 18 to 22, which is 15% of about 150 works | Step 6 | decided 2026-11-13 |
| D7 | Thin articles | As in Milestone 2 step 9: replace any work under 1,000 words before any profile call, and keep works from 1,000 to 1,500 words | Step 3 | decided 2026-11-13 |
| D8 | Factual edges with new works | After ingest, the Milestone 3 step 6 sentence filter runs on all works, but only sentences that link to a new work or come from a new work's article are new. One extraction call per work with new sentences: about 30 for the new works plus the old works whose articles mention one. Same rules as Milestone 3 D10 and D11: not counted towards the cap, the sentence quoted with its source link | Step 4 | decided 2026-11-13 |

## Steps

### 1. Make the pipeline add-only (free) — PR 1
- [ ] `candidates.ts` per D5: skip every pair id with a judgement in `03-judgements/`, and emit only pairs with a new work, with the old-works guard. A work counts as new when no judged pair has it yet. Test with a small fixture
- [ ] `concepts.ts` per D6: the cover pass runs on "works without a concept" again. The guard against running it twice becomes a guard against offering the same works twice. `MAX_WORKS` becomes 22
- [ ] `--dry` on the current data prints 0 calls for profiles, judge and candidates

### 2. Choose the works (free, your time) — PR 2
- [ ] Draft about 30 works in `pipeline/works.yaml` per D3, each with `hoods` and a `why` line. Prefer works with a substantial article (themes or reception section)
- [ ] **You:** edit and approve the list
- [ ] `resolve.ts` on the new works. The top candidate is accepted when the year and medium match (Milestone 2 D8). Flagged ones are checked

### 3. Ingest (free) — PR 2
- [ ] `ingest.ts` on the new works. Replace thin ones per D7, then record the counts per medium and per neighbourhood here

### 4. Factual edges (model, about 30 to 50 small calls) — PR 3
- [ ] Sentence filter per D8; print the new candidate sentences for you to read
- [ ] **Your go-ahead**, then the extraction calls with Milestone 3 step 6's prompt, unchanged. Expect about 1k input tokens each

### 5. Profiles (model, about 30 calls) — PR 3
- [ ] `profile.ts --dry`, then one run. Expect about 340k input and 55k output tokens. Flag `low` confidence works and replace or drop them

### 6. Concepts (model, 1 call) — PR 3
- [ ] Cover pass per D6. Checks: all 44 concept ids still present, every new work in at least one concept, none above 22

### 7. Embeddings and candidates (free) — PR 4
- [ ] `embed.ts` on all works (about 30 s), then `candidates.ts` per D5. Report per new work how many candidates are old works, and old works that gained a new-work candidate. Quote the judge run. Expect up to 240 pairs, about 1.7M input and 170k output tokens

### 8. Judge and fix pass (model, about 240 + 30 calls) — PR 4
- [ ] `judge.ts` with `judge.v5`, in two runs of at most 150 (or two shards in parallel, your call). Log each run below
- [ ] `despoil.ts --fix` on the flagged accepts (about a quarter of them)

### 9. Filter, export and check (free) — PR 5
- [ ] `filter.ts` and `export.ts` with the cap per D4. Includes the `influenced_by` edges from step 4. Checks: connected, no orphans, no concept above 22. Report works per medium, edges per work, acceptance rate, how many edges that ship today were pushed out by the cap, and for each new work how many kept judged edges reach old works. Name any new work linked only to other new works
- [ ] Update the counts that Milestone 3 quotes (works, edges, landing node) if they changed
- [ ] **You:** click around and record it in **Outcome**. Decide whether to run another batch

## Usage log

Calls and tokens from `calls.jsonl` after each run.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|

## Outcome

_Filled in at the end of the batch._

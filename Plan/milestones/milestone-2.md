# Milestone 2: Concepts, then more data

_Last updated: 2026-11-12. Status: **done**. Part A and part B done; D7 to D14 decided_

Goal and criteria are in `IMPLEMENTATION_ROADMAP.md`. This file holds the steps. Tick a box in the same PR as the work it describes.

Part A adds concept nodes and `embodies` edges to the 29 works we already have. Concepts are the main missing piece of the product, and they change the shape of the graph (hub nodes, cross-media jumps), so polish waits until they exist. Part B grows the dataset towards 120 works (D6, decided after part A).

Rules:
- AI verdicts are accepted as they are (decided 2026-11-11). Concepts and `embodies` edges ship as `ai_inferred`, `reviewed: false`, like the Milestone 0 edges. No review step.
- Profiles and judgements are never re-run. The 29 `profile.v2` files and the 406 judged pairs are kept as they are; part B only adds to them.
- Every model run gets its own go-ahead, with the call count and expected tokens quoted from the measured averages. Long runs happen outside working hours.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | How to cluster labels into concepts | One model call, no embeddings. Every label gets a numbered id and its work id (no notes, to keep the input small); the model returns concepts as lists of label ids, each with a name, a type and a one-line definition. Mapping back to works is exact and free. `AI_ARCHITECTURE.md` Step 2 says embed and cluster first: at about 550 labels a single call is simpler and groups by meaning better than a small embedding model. Embeddings are needed later for candidate pairs at 120 works (part B), not here | Step 1 | decided 2026-11-11: as proposed |
| D2 | Which labels go in | `themes`, `mood`, `questions` and `symbols` (550 labels across 29 works). Symbols become `aesthetic` concepts, since `ConceptType` has no `symbol` and there are no aesthetic labels otherwise. No `movement` concepts: Wikidata gives only 2 movements across the 29 works, none shared | Step 1 | decided 2026-11-11: as proposed |
| D3 | Concept size and count | Each concept touches 2 to 5 works; aim for 10 to 14 concepts. 15% of 29 works is about 4, which is too tight to be useful at this size, so the cap is 5 (17%) until the dataset grows. A concept on 1 work is an orphan and is dropped | Step 1 | decided 2026-11-11: as proposed |
| D4 | Human pass on the concept list | None. The list is accepted as the model writes it, in line with the decision above. It lives in a committed file, so renaming or deleting a concept later is a hand edit | Step 2 | decided 2026-11-11: as proposed |
| D5 | `related_concept` edges (concept to concept) | Skip in part A. They are `curated` by definition, so they need you | — | decided 2026-11-11: as proposed |
| D6 | Part B: grow to about 120 works? | Decide after part A, once concepts are visible in the app. If yes: new works in batches by neighbourhood (`MVP_SPEC.md` → "Dataset"), a local CPU embedding model for candidate pairs (new dependency), and a judge budget agreed before the run. Rough size: 91 profile calls (about 1M input tokens) and 10 to 15 judge calls per new work (about 900 to 1,400 calls, 6 to 9M input tokens). That is far more than Milestone 0 and has to be spread over several weekends | After step 6 | decided 2026-11-11: yes. Concepts help a lot and the connections make sense (step 5); steps in part B below |

| D7 | Which works, and who picks them | Four new neighbourhoods from `MVP_SPEC.md` → "Dataset", about 22 works each: the uncanny and folk horror; memory, nostalgia and melancholy; dream logic and surrealism; systems, bureaucracy and absurdity. The existing set stays as the existential science fiction neighbourhood. About 12 bridge works that belong to two neighbourhoods. Media totals aim for 40 film and TV, 30 books, 25 games, 25 albums; albums may fall short if there are not enough with substantial articles, and that is fine. Claude drafts, you edit | Step 8 | decided 2026-11-11: as proposed |
| D8 | QID confirmation for about 91 works | The resolver's top candidate is accepted when it has an English Wikipedia article and the year and medium match; you check only the ones it flags. Recorded as such, not as "all confirmed by you" | Step 8 | decided 2026-11-11: as proposed |
| D9 | Embedding model | `@huggingface/transformers` (transformers.js) in Node with a small English model (`bge-small-en-v1.5`, 384 dimensions) on CPU. New dependency; the model downloads once (about 35 MB) into a git-ignored folder. Four vectors per work: themes and questions, mood, aesthetic, narrative | Step 12 | decided 2026-11-11: as proposed; cap 8 and K = 3 set 2026-11-12 in step 12 |
| D10 | Candidate pairs per work | Per facet, the top k nearest works, plus works sharing a concept, plus one distant pick (close on one facet, far on the rest, other medium); pairs already judged are skipped; at most 8 new candidates per work (12 in the first draft; changed in step 12, where 8 at K = 3 gave every work at least 5 candidates for fewer calls than K = 2 with 12). k is chosen in step 12 from how many of Milestone 0's 149 accepts fall inside the top k on the 29 works. That recall is an upper bound: top 3 of 28 works is a far bigger share than top 3 of 119, and bridges across neighbourhoods cannot be measured on the 29 | Step 12 | decided 2026-11-11: as proposed; cap 8 and K = 3 set 2026-11-12 in step 12 |
| D11 | Concepts at 120 works | `concepts.v3` receives the 16 existing concepts (id, name, definition) and must keep them, so their ids stay stable for `?focus` and later trails; it may add works to them and adds new ones, to about 40 in total. 3 to 12 works per concept, hard cap 18 (15% of 120). Runs before candidates, because shared concepts are a candidate source | Step 11 | decided 2026-11-11: as proposed |
| D13 | Spoilers in explanations | Decided 2026-11-12, after the first 150 judgements: 82 of the 220 accepts so far gave away endings or twists (Silent Hill 2's twist, Laura Palmer's killer), because the rubric asks for a concrete element from each work. `judge.v3` draws concrete elements from premise, setup, character traits, imagery, sound and structure; links that only work through a twist may still be accepted, worded vaguely and marked with a new `spoiler` field (shown behind a click in Milestone 3). `question` edges open with the question itself. The 220 accepts judged with `judge.v2` (149 from Milestone 0, 71 from step 13's first run) get one cheap rewrite call each with the same rules instead of being judged again | Step 13 | decided 2026-11-12 |
| D14 | Named anchors and plain style | Decided 2026-11-12, before the rewrite pass: explanations hid the element behind "one … the other" or a role, and 173 of the 220 accepts had a habit of machine-written prose (102 ", and", 85 opening with "Both"/"Each", 32 semicolons, 26 "the other"). `judge.v4`/`v5` and `despoil.v2`/`v3` name the anchor in each work (a character's name and trait, a place's name, the object or sound itself), state the link without qualifying it, and forbid semicolons, dashes, ", and" between clauses, lists of three and "Both"/"Each" openings; up to 3 sentences, still 40 words. Profiles avoid proper names, so names may come from the model's own knowledge of the work's setup when it is certain; the idea itself still comes from the profiles. `judge.ts` and `despoil.ts` flag these habits in code (`styleIssuesIn`). Replaces `judge.v3` and `despoil.v1` | Step 13 | decided 2026-11-12 |
| D12 | Cap on judged edges per work | Decided 2026-11-12, after clicking around the uncapped graph: up to 27 edges lighting up at once felt overwhelming. Cap of 10 judged edges per work in `export.ts` (`capEdges`): strongest first (strength, then surprise), with the first 2 slots per work kept for edges across medium; an edge stays only while both its works are under the cap. Concept edges are not capped; dropped edges stay in `04-filtered.json`. 371 of 517 judged edges kept | Step 15 | decided 2026-11-12 |

## Part A: concepts on the 29 works

### 1. Propose concepts (model, 2 calls) — PR 1
- [x] `pipeline/prompts/concepts.v1.md`: group labels into concepts per D1 to D3. Medium-neutral names, specific enough to be wrong ("manufactured memory as selfhood", not "identity"); a one-line definition; one `concept_type` from `theme | mood | aesthetic | question`. Leave labels that fit nothing unused rather than forcing them in
- [x] `pipeline/concepts.ts`: builds the numbered label list from `01-profiles/`, makes one call through `pipeline/lib/llm.ts` (Sonnet 5.5, effort medium, zod-validated), writes `pipeline/data/05-concepts.json`
- [x] Free checks in the same script, with tests: label ids exist; each concept's works counted per D3 (drops orphans, reports any above the cap); reports unused labels, and works with no concept at all. Also drops a concept made only of a work and its adaptation
- [x] Sanity check against the 14 near-duplicate explanations `filter.ts` flagged in Milestone 0 ("borrowed memory", "choosing a known ending"): those ideas should turn up as concepts. "Choosing a known ending" did; "borrowed memory" (Blade Runner, Blade Runner 2049, SOMA) did not
- [x] Log the run in the usage log below

Notes from step 1: `concepts.v1` gave 14 specific concepts, but 4 only restated an adaptation (Arrival and Story of Your Life, both Solaris, Roadside Picnic and Stalker), 5 works had none (3 of the 5 albums) and there was 1 mood concept and no aesthetic one. `concepts.v2` gives the model the adaptations and each work's medium and asks it to cover every work, cross media and include at least 2 mood and 2 aesthetic concepts. Result: 16 concepts, all kept, every work in at least one, 3 to 5 works each, 12 of 16 across two or more media, 86 of 550 labels used. Single-medium: one album-only aesthetic concept ("machine voices and factory sound") and one film-only mood. The result is in `pipeline/data/05-concepts.json`.

### 2. Concept nodes and `embodies` edges (free) — PR 1
- [x] `export.ts` adds one `concept` node per surviving concept: id `concept-<slug>`, `concept_type`, title, the definition as `description`, no creators or links
- [x] One `embodies` edge per work and concept, work to concept. Explanation: the Step 1 note of that work's best-matching label (themes and moods have notes; a question uses its own text; a symbol uses "Recurring motif: …"). Strength 0.6 for one matching label, 0.8 for two or more. `source_ref` is the model and `concepts.v1`
- [x] Export also adds `influenced_by` edges between works from Wikidata, if any exist among the 29 (`adapted_from` is already there). None exist among the 29, so nothing added
- [x] Graph checks printed by `export.ts`: connected, no orphan nodes, no concept above the D3 cap

Notes from step 2: 16 concept nodes and 57 `embodies` edges (explanations 4 to 34 words, median 18; 9 fall back to "Recurring motif: …" because the work's only label in that concept is a symbol). The graph is connected, with no orphans and no concept above 5 works.

### 3. One graph file (free) — PR 1
- [x] `export.ts` writes `web/public/graph.json` (the name the architecture uses); `m0-graph.json` is removed and the app loads `graph.json`. `?fixture` stays

### 4. Concepts in the app (no model calls) — PR 2
- [x] Concepts render as the small neutral rings from Milestone 1 part A, label always shown
- [x] Clicking a concept selects it: its works come into the sharp layer, as with a work. Random start and `?focus` accept concept ids; random start picks works only
- [x] The edge panel shows an `embodies` edge as work and concept, with the concept's definition in place of a second Wikipedia link
- [x] Re-measure the sharp layer over a 10-click walk that passes through concepts (it was 10 to 23 nodes without them) and confirm the cap of 40 holds

Notes from step 4: most of it already worked from Milestone 1 (rings, labels, any sharp node is clickable, `?focus` takes any id, random start picks works). Added: the header shows a selected concept's definition; the edge panel shows a concept endpoint as name, "Concept · type" and definition instead of a Wikipedia link; the legend says rings are concepts; the camera keeps nodes clear of the taller header. Sharp layer over 200 simulated 10-click walks alternating works and concepts: median 16 nodes, 90th percentile 23, max 30, under the cap of 40. One headless walk in the browser (Low → machine voices → OK Computer → paranoid dread → Blade Runner → … → Eternal Sunshine) went 9 to 25 nodes. Concepts make the graph denser: the median work now has 13 neighbours (2 to 22).

### 5. Check the result (your time) — PR 2
- [x] **You:** click around for ten minutes. Do concepts make jumps across media feel natural, or are they noise? Note it in **Outcome**. Done 2026-11-11: the connections make sense, and concepts are very important and help a lot

### 6. Close part A — PR 2
- [x] Fill in **Outcome**, record D6 in `IMPLEMENTATION_ROADMAP.md`, and if part B goes ahead, write its steps here

## Part B: towards 120 works

Order follows `AI_ARCHITECTURE.md`: works, ingest, profiles, concepts, embeddings and candidates, judge, filters, export. Each model step runs over all new works at once, in capped runs; stopping between runs is always safe because finished outputs are kept. Expected usage, from the measured averages (profile 11.3k input and 1.8k output tokens per call, judge 6.2k and 0.7k): about 6 to 8M input tokens in total, two to three times Milestone 0.

### 7. Never redo finished work (free) — PR 3
- [x] `profile.ts` and `judge.ts` skip any work or pair whose output file already exists, unless `--force` is given. Today they skip only through the response cache, which is per worktree and was empty here, so a plain run would re-profile the 29 works (about 330k tokens) and re-judge the 406 pairs
- [x] `--dry` on both prints how many calls a run would make and the expected tokens, without calling. Tests for the skip. Shared in `pipeline/lib/skip.ts`; checked with `--dry`: 29 works and 406 pairs skipped, 0 calls to do

### 8. Choose the works (free, your time) — PR 4
- [x] Draft about 91 new works in `pipeline/works.yaml` per D7, grouped by neighbourhood, each with a `why` line; bridges marked. 92 new works; a `hoods` field on every work names its neighbourhoods (`sf`, `uncanny`, `memory`, `dream`, `systems`). Second hoods were tagged generously: 46 works have one, against the "about 12" bridges in D7
- [x] **You:** edit and approve the list. Waived 2026-11-11: you asked only for a spread of genres and themes
- [x] `resolve.ts` on the new works; accept or flag per D8. **You:** check the flagged ones. `resolve.ts` now looks up only works without a QID and keeps earlier results. 84 of 92 came back confident, 8 flagged. Claude checked all of them by description (you waived it): 6 flagged ones were right; Brazil had matched The Boys from Brazil (fixed to Q25057); and one confident match was wrong, Tilt matching a Greg Howe album instead of Scott Walker's (Q3528550, later replaced anyway)

### 9. Ingest (free) — PR 4
- [x] `ingest.ts` on the new works. Replace any work under 1,500 words, or without a themes, style or reception section, before any profile call. Albums need the most replacing. Changed on the way: `ingest.ts` skips works that already have a raw file (the 29 were not re-fetched) and takes several ids in one run; it now also keeps description, structure, background, characters and details sections, which took Invisible Cities from 25 to 673 words and the thin count from 36 to 27. The 9 works still under 1,000 words were replaced (6 albums: Murder Ballads, Tilt, Third, Untrue, Carrie & Lowell, Devo; Ficciones, Invisible Cities, The Prisoner) by Unknown Pleasures, The Downward Spiral, Pornography, Disintegration, Blackstar, Lemonade, Slaughterhouse-Five, The Little Prince and Yes Minister. The 18 new works between 1,000 and 1,500 words are kept, as Milestone 0 kept its 8 thin works and profiled them without a `low` confidence. Every new work has at least a reception section
- [x] Record the final count per medium and neighbourhood here. 121 works: 33 film, 6 TV, 31 books, 26 games, 25 albums. By first neighbourhood: sf 29; uncanny, memory, dream and systems 23 each (7 film or TV, 6 books, 5 games, 5 albums). Under 1,000 words: only two Milestone 0 albums (The Man-Machine, Music Has the Right to Children)

### 10. Profiles (model, about 91 calls) — PR 5
- [x] Unchanged `profile.v2`, Sonnet 5.5, effort medium, so old and new profiles are comparable
- [x] Runs of up to 50 calls (about 565k input and 90k output tokens each); 2 runs. Flag `low` confidence works; replace or drop them. Done 2026-11-11: 92 calls, all successful; 73 high, 19 medium, 0 low, so nothing replaced. 52 of the 92 profiles name the medium somewhere (mostly "episodes", "audience", "song", "scenes"), against 4 of 29 in Milestone 0; left as is, the judge's filter already flags medium words in explanations. One stray `">` at the start of Trout Mask Replica's `aesthetic` was removed by hand

### 11. Concepts at 120 works (model, 1 or 2 calls) — PR 5
- [x] `pipeline/prompts/concepts.v3.md` and `concepts.ts` per D11: existing concepts as fixed seeds, new ones added. About 2,300 labels: expect about 60k input and 10 to 15k output tokens; if the output is cut off, split the call by label kind
- [x] Free checks as in step 1, plus: all 16 existing concept ids still present, no concept above 18 works

Notes from step 11: the step 1 concepts moved to `pipeline/data/05-concepts-seeds.json` and are fixed seeds: their labels are matched to the renumbered label ids by work and text, and only labels outside them are offered (2,218 of 2,304). `concepts.v3` (55k input, 5.8k output tokens) kept all 16 seeds, extended 2 and added 24 new concepts, but used one label per work per concept and left 29 works without a concept; the model also wrote 7 label ids without leading zeros (`L96`), which `concepts.ts` now reads correctly, bringing it to 24. A second, smaller call (`concepts-cover.v1`, 18k input, 3.7k output) offered only those 24 works' labels: it extended 9 concepts and added 4. Result in `05-concepts.json`: 44 concepts (21 theme, 9 aesthetic, 7 mood, 7 question), 3 to 11 works each (median 4), 40 across two or more media, every work in at least one (median 1, max 5), 204 `embodies` edges. Weakest new concept: "one maker's total control over the work" (four albums), which is about how the records were made rather than what they say; kept per D4.

### 12. Embeddings and candidates (free, new dependency) — PR 6
- [x] `pipeline/embed.ts` per D9 writes `pipeline/data/06-embeddings.json` (four vectors per work). `@huggingface/transformers` 4.3.1 runs `Xenova/bge-small-en-v1.5` on CPU without npm's blocked install scripts; 121 works in 26 s. The model (128 MB) is git-ignored; the vectors are committed (1.5 MB)
- [x] Measure on the 29 works: share of Milestone 0's 149 accepts inside the top k per facet for k = 2, 3, 4, 5. Pick k per D10 and record it here

  | K | Facets only: pairs, accepts | + concepts and distant pick: pairs, accepts |
  |---|---|---|
  | 2 | 142 (35%), 68 (46%) | 193 (48%), 90 (60%) |
  | 3 | 197 (49%), 89 (60%) | 234 (58%), 105 (70%) |
  | 4 | 240 (59%), 110 (74%) | 269 (66%), 120 (81%) |
  | 5 | 268 (66%), 119 (80%) | 293 (72%), 126 (85%) |

  The embeddings are a weak filter on 29 works: at K = 3 the candidates hold 58% of pairs and 70% of accepts. Upper bound as D10 says, and concepts were built from these same labels. At 121 works: K = 2 and cap 12 gave 951 pairs but some works only 3; K = 3 and cap 12 gave 1,150; **K = 3 and cap 8 gives 909, at least 5 per work (median 14)**. Chosen
- [x] `pipeline/candidates.ts` writes `02-candidates.json` per D10, ordered round-robin by work (each work's best candidate first), so a run stopped early still gives every work its strongest pairs. Each work's distant pick is third in its list, so the first two rounds are close pairs. Every candidate stores its trigger (facet, `concept` or `distant:<facet>`) and score
- [x] Quote the judge run: number of candidate pairs and expected tokens. **909 pairs: about 5.64M input and 673k output tokens.** Triggers: mood 252, narrative 153, concept 147, themes 146, aesthetic 110, distant 101; 570 across media, 279 with an album

### 13. Judge (model, 909 calls plus about 230 small ones) — PR 7
- [x] `judge.ts` reads `02-candidates.json` (`--candidates`), Sonnet 5.5, effort medium. Each judgement also stores the facet that triggered the candidate. `--limit` counts only pairs still to judge
- [x] First run with `judge.v2`: 150 pairs. Then paused for spoilers (D13). 71 accepted (47%): across media 44/85, same medium 27/65, with an album 15/40. Dimensions: theme 34, question 21, narrative 9, mood 4, aesthetic 3. Specificity 3 on 64 of 71. 4 accepts over 40 words, 6 name a medium. Higher than Milestone 0's 37%: this run holds every work's two closest candidates
- [x] `judge.v3` per D13, with a `spoiler` field; tested on about 10 pairs (including Amnesia ↔ Silent Hill 2, Kafka on the Shore ↔ Twin Peaks, 2001 ↔ Picnic at Hanging Rock) into a dry-run folder before any full run. Results in `03-judgements-dryrun/v3/`: the twists are gone or vague, Amnesia ↔ Silent Hill 2 and Kafka on the Shore ↔ Twin Peaks are marked `spoiler`, question edges open with the question; 3 of the 5 new pairs accepted. `judge.ts --out` writes a trial run elsewhere
- [x] `judge.v4` and `despoil.v2` per D14, with a style check in code (`styleIssuesIn`, tested)
- [x] Trial per D14: the same 10 pairs as the `judge.v3` trial into a dry-run folder, plus 5 rewrites (15 calls). Results in `03-judgements-dryrun/v4/` and `03-despoiled/`: names now appear and are right (Sophie and Calum, Chihiro and Yubaba, Daniel in Brennenburg, Kafka Tamura, Holy Wayne, Roy Batty, Kusanagi); no semicolons, dashes or "the other"; 8 of 10 accepted. Misses: 3 over 40 words, one at 4 sentences, one rewrite says HAL "grows hostile to the crew" without `spoiler`. `judge.v5` and `despoil.v3` aim for about 30 words and count a character turning against the others as a spoiler; the code also flags more than 3 sentences. Re-checked on the 4 that missed (`03-judgements-dryrun/v5/`): 33 to 35 words, 3 sentences, HAL's turn gone
- [x] `pipeline/despoil.ts` (`despoil.v3`): one call per `judge.v2` accept (220), given the two titles, dimension, explanation and evidence; returns a rewritten explanation and `spoiler`. Writes `pipeline/data/03-despoiled/<pair id>.json`; the original judgement is kept. Written and tried on 5 (one over 40 words, one still hinting at an ending but marked `spoiler`); a call measures about 3.2k input and 0.8k output tokens, so the remaining 215 are about 0.7M input. With `despoil.v2` (D14) all 220 are redone: the 5 `despoil.v1` trials count as not done. Run with `despoil.v3`: all 220 rewritten, 63 marked `spoiler`, median 36 words, none over 40. The code flags 16: 7 at 4 sentences, 5 with ", and", 2 naming a medium, 2 false alarms ("the other innies"). `despoil.ts --fix` sent the 13 flagged ones back once with the rule they broke; all 13 now pass. The sentence counter had counted "Mr." and "Josef K." as sentence ends and "the other" flagged correct uses; both checks are fixed and tested. 60 of 220 end up marked `spoiler`
- [x] The remaining 759 candidate pairs with `judge.v5`, in runs of a size you choose each time (150 calls is about 0.9M input tokens), outside working hours. Log every run below. Two runs may go in parallel (your call, 2026-11-12): `judge.ts --shard 1/2` and `--shard 2/2` split the pairs by position, so they never overlap; each run is still capped by `MAX_RUN_CALLS`. First two runs (300 pairs): 107 accepted (36%), 13 marked `spoiler`; theme 39, question 38, mood 19, narrative 6, aesthetic 5. The code check flags 25 of the 107 (12 style, 8 medium words, 6 over 3 sentences, 1 over 40 words), to be sent back once after the last run. Last two runs (459 pairs, shards of 230 and 229 in parallel) finished it. All 759: 299 accepted (39%), 28 marked `spoiler`; question 108, theme 99, mood 56, aesthetic 18, narrative 18. The code check flags 70 of the 299 (28 style, 24 over 3 sentences, 19 medium words, 3 over 40 words)
- [x] Fix pass: the 70 flagged `judge.v5` accepts sent back once with the rule they broke (`despoil.ts --fix` extended to them). The model sometimes returns a line unchanged (a few still have 4 sentences); not looped on

### 14. Filters, export and checks (free) — PR 8
- [x] `filter.ts` on all accepted edges. 519 accepted, 2 dropped (specificity below 3); 290 take a rewrite, 88 marked `spoiler`. Flags: 36 name not in sources (expected now that names come from the model's knowledge, D14), 36 similar to another edge, 1 names a medium
- [x] Decide D12 from the degree distribution: judged edges per work min 0, median 7, 90th percentile 16, max 27 (Eternal Sunshine 27, Ghost in the Shell 23, Solaris 23); 48 works above 8, 30 above 12, 3 with none (reached through concepts). Decided in step 15: cap of 10. After the cap: 371 judged edges, median 6, max 10, 4 works with none (all reached through concepts), 63 marked `spoiler`
- [x] `export.ts` uses the rewritten explanation where one exists and carries `spoiler` onto each edge (`spoiler?` on `Edge` in `shared/types.ts`; the source names both prompt versions)
- [x] `export.ts` builds the full graph; checks: connected, no orphans, no concept above 18 works. Report works per medium, edges per work, acceptance rate overall, across media and for albums. 121 works (film 33, TV 6, book 31, game 26, album 25), 44 concepts; 517 judged, 204 embodies and 4 factual edges; all checks pass. `graph.json` is 1 MB

### 15. The app at full size (no model calls) — PR 8
- [x] Load time, frame rate, layout legibility and sharp-layer size over 10-click walks (cap 40) at about 160 nodes. Checked by eye on derivemap.pages.dev, not measured: loads and moves fine; too many edges lit up on busy works, hence D12
- [x] **You:** click around again. Record in **Outcome**, and record the end of Milestone 2 in `IMPLEMENTATION_ROADMAP.md`. Done 2026-11-12: looks good, but busy works lit up too many edges, so D12 caps them at 10

## Usage log

Calls and tokens from `calls.jsonl` after each run.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-11 | Concepts, `concepts.v1`, Sonnet | 1 | 15.3k | 2.8k |
| 2026-11-11 | Concepts, `concepts.v2`, Sonnet | 1 | 15.7k | 5.3k |
| 2026-11-11 | Profiles, `profile.v2`, Sonnet × 92 new works (2 runs) | 92 | 1.11M | 159k |
| 2026-11-11 | Concepts, `concepts.v3` + `concepts-cover.v1`, Sonnet | 2 | 73k | 9.5k |
| 2026-11-12 | Judge, `judge.v2`, Sonnet × first 150 candidates | 150 | 934k | 118k |
| 2026-11-12 | Judge trial, `judge.v3`, Sonnet × 10 pairs (dry-run folder) | 10 | 66k | 9.4k |
| 2026-11-12 | Spoiler rewrite trial, `despoil.v1`, Sonnet × 5 edges | 5 | 16k | 3.9k |
| 2026-11-12 | Judge trial, `judge.v4`, Sonnet × 10 pairs (dry-run folder) | 10 | 71k | 11.5k |
| 2026-11-12 | Rewrite trial, `despoil.v2`, Sonnet × 5 edges | 5 | 18k | 4.7k |
| 2026-11-12 | Re-check, `judge.v5` × 3 pairs + `despoil.v3` × 1 edge, Sonnet | 4 | 25k | 4.4k |
| 2026-11-12 | Rewrite pass, `despoil.v3`, Sonnet × 219 edges | 219 | 776k | 182k |
| 2026-11-12 | Rewrite fixes, `despoil.v3 --fix`, Sonnet × 13 flagged edges | 13 | 47k | 10k |
| 2026-11-12 | Judge, `judge.v5`, Sonnet × 300 candidates (two shards of 150 in parallel) | 300 | 2.11M | 228k |
| 2026-11-12 | Judge, `judge.v5`, Sonnet × last 459 candidates (two shards in parallel) | 459 | 3.24M | 373k |
| 2026-11-12 | Fix pass, `despoil.v3 --fix`, Sonnet × 70 flagged `judge.v5` accepts | 70 | 251k | 45k |

## Outcome

| Measure | Value |
|---|---|
| Concepts proposed / kept | 16 / 16 (`concepts.v2`) |
| Works per concept (min, median, max) | 3, 3.5, 5 |
| Works with no concept | 0 |
| `embodies` edges | 57 |
| Sharp layer size over a 10-click walk | median 16, max 30 (200 simulated walks) |
| Do concepts help? (step 5) | Yes: connections make sense, concepts help a lot |
| D6: grow to 120 works? | Yes (2026-11-11) |
| Part B: works per medium | 39 film and TV, 31 books, 26 games, 25 albums (121) |
| Part B: accepted / judged | 370 / 909 (41%); with Milestone 0's 149, 519 accepted, 517 kept by the filters |
| Part B: concepts | 44 (16 kept from part A), 3 to 11 works each, all 121 works covered |
| Part B: edges per work (min, median, max) | 0, 7, 27 uncapped; 0, 6, 10 after the D12 cap (371 judged edges) |
| Part B: app at full size (step 15) | Looks good; too many lit edges on busy works until the cap |

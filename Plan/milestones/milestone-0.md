# Milestone 0: Edge quality spike

_Last updated: 2026-11-11. Status: **in progress** (steps 1 to 5 done)_

Goal and go/no-go criteria are in `IMPLEMENTATION_ROADMAP.md`. This file holds the steps. Tick a box in the same PR as the work it describes.

## Open decisions

Decide before the step that needs it. Mark each one decided, with the date and the choice.

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Judge all pairs (406 with 29 works), or only embedding candidates? | All pairs. Cheap at 30 works, no embedding model in M0, and the result is a fully judged set for tuning candidate selection in M2. Trade-off: no "distant picks" tested; the judge picks the dimension itself instead of receiving the triggering facet | Step 5 | decided 2026-11-10: all pairs |
| D2 | Concepts and `embodies` edges in M0, or in M2? | Defer to M2. M0 tests edge quality only | Step 9 | decided 2026-11-10: defer to M2 |
| D3 | Models | Profiles: Sonnet 5.5. Judge: Haiku 5.5 on all pairs, plus Sonnet 5.5 on the same 100 random pairs for comparison | Step 4 | decided 2026-11-11: Sonnet 5.5 for profiles and judge, effort medium. In the dry run Haiku mixed reception into profiles ("critics dispute"), wrote generic moods and misused `unsupported`; Sonnet was specific and honest about general-knowledge claims, at about 10× Haiku's usage per call. Haiku dropped for the judge too: it would likely be redone with Sonnet. Each judge call is a fresh context that sees only finished profiles |
| D4 | Who drafts the 30-work list? | Claude drafts, you edit | Step 2 | decided 2026-11-10: as proposed |
| D5 | Contact in the Wikimedia User-Agent | Repo URL, no personal email | Step 3 | decided 2026-11-10: as proposed |

## Steps

### 1. Scaffold (no API calls) — PR 1
- [x] Root `package.json`: `typescript`, `tsx`, `zod`, `yaml`
- [x] `.gitignore`, `.env.example` (local settings in git-ignored `.env`; no API key needed)
- [x] `shared/types.ts`: `Node` and `Edge` from `MVP_SPEC.md`, shared with the frontend later
- [x] `pipeline/lib/llm.ts`, the only path to the model, via `claude -p` on your Claude plan:
  - [x] log every call (model, tokens, API-price equivalent) to `pipeline/data/calls.jsonl`
  - [x] minimal calls: no tools, MCP, skills or hooks; runs from an empty folder so no CLAUDE.md is loaded
  - [x] one call at a time with a pause (`CALL_DELAY_MS`), per-run cap (`MAX_RUN_CALLS`, default 50), stops on the first error or usage limit
  - [x] on-disk response cache keyed by prompt version and input: reruns are free and repeatable (cache is git-ignored; a schema change needs a new prompt version)
  - [x] `effort` always set explicitly; structured outputs validated with zod

### 2. Choose the 30 works — PR 2
- [x] Draft list in `pipeline/works.yaml`: one neighbourhood (existential science fiction and neighbours), all four media, 6 albums, only works with a substantial Wikipedia article. After ingest: 29 works, 5 albums (Blade Runner soundtrack removed 2026-11-11: thin article about bootlegs, redundant with the film)
- [x] **You:** edit and approve the list
- [x] `resolve.ts`: search Wikidata by title, write candidate QIDs to `pipeline/data/00-resolve.json` (falls back to a class-filtered search for generic titles)
- [x] **You:** confirm each QID in `pipeline/works.yaml` (no QIDs from memory). Reviewed in `00-resolve.json`; candidates without an English Wikipedia article removed

### 3. Ingest (free) — PR 2
- [x] `ingest.ts`: Wikidata label, type, year, creators, `based on` / `influenced by` / `movement`
- [x] Wikipedia plain-text extract: lead plus plot/synopsis, themes, style, composition, gameplay, reception sections, with URL and retrieval date (also revision id; box office, awards, sales and similar subsections dropped)
- [x] Write `pipeline/data/00-raw/<id>.json`; print word count per work and flag thin articles. Result: about 70,000 words in total; 8 works under 1,500 words (Severance, Solaris novel, Never Let Me Go, Story of Your Life, and 4 of the 6 albums). Blade Runner soundtrack removed; the other thin works are kept because none repeats another work and the album pass rate is measured separately anyway

### 4. Facet profiles (model, 29 calls) — PR 3
- [x] `pipeline/prompts/profile.v1.md` from `AI_ARCHITECTURE.md` Step 1
- [x] `profile.ts` writes `01-profiles/<id>.json`; reports confidence, unsupported count and medium words per work
- [x] Dry run on the same 2 works with Haiku and with Sonnet (4 calls), measure tokens, re-quote the full run. Blade Runner 2049 and The Man-Machine, written to `01-profiles-dryrun/<model>/`
- [x] **You:** review the 2 profiles; adjust the prompt. `profile.v2`: prose fields as one plain string (both models had returned lists inside the string), no mention of critics or reviewers
- [x] Run the remaining 27; flag `low` confidence works for review. All 29 run with `profile.v2` (the 2 dry-run works again): 22 high, 7 medium, 0 low. `profile.ts` unwraps prose fields the model JSON-encodes inside the string, which the prompt rule did not stop. Medium still named in 4 profiles (Stalker, Severance, Low, The ArchAndroid); left as is

### 5. Pairs and judge (model, 406 calls, the main usage) — PR 4
- [x] `pairs.ts` writes `02-pairs.json` (per D1), with documented links (based on, influenced by, shared creators) per pair
- [x] `pipeline/prompts/judge.v1.md`: rubric from `AI_ARCHITECTURE.md` Step 5, prefers rejecting
- [x] `judge.ts` writes `03-judgements/<model>/`; each result stores model, prompt version, evidence
- [x] Dry run on 10 hand-picked pairs, measure tokens, re-quote. 5 of 10 accepted (sample loaded with likely matches); both adaptations rejected as restating the documented link; 3 explanations over 40 words; every accept scored specificity 3
- [x] Full run (per D3) in phases, capped at 50 calls per script run. Phase 1: the first 150 pairs of a fixed shuffled order, with `judge.v2` (explanation at most 2 sentences, 40 words); v1 dry-run results moved to `03-judgements-dryrun/`
  - [x] Phase 1 (150 pairs): 57 accepted (38%, above the 20 to 35% target). Cross-media 45/124, same-media 12/26, album pairs 7/41. Both adaptations rejected again. Specificity 3 on 48 of 57 accepts, so the specificity filter will barely bite. 5 accepts over 40 words (max 42); 4 name the medium ("film", "viewer", "player", "song")
  - [x] Phase 2 (the other 256 pairs; all 406 now judged). All 406: 149 accepted (37%). Cross-media 104/323, same-media 45/83, album pairs 23/130 (18%). Dimensions: theme 59, question 55, narrative 18, mood 13, aesthetic 4. Specificity 3 on 125 of 149. 13 accepts over 40 words (max 44), 9 name the medium. Of the 7 pairs with a documented link, the 4 adaptations were rejected; 3 were accepted for an idea beyond the link (Blade Runner ↔ Blade Runner 2049, Arrival ↔ Blade Runner 2049, Solaris 1972 ↔ Stalker). Thinnest works: Roadside Picnic 2 edges, Deus Ex 2, The Man-Machine 3

### 6. Filters, sheets, scoring (free) — PR 5
- [ ] `filter.ts`: drop specificity < 3, flag proper nouns not found in profiles or source, flag near-duplicate explanations (text overlap)
- [ ] `sheet.ts` writes `pipeline/review/m0-rating.csv`: all accepted edges plus about 20 sampled rejections; columns for true, specific and interesting, note, minutes
- [ ] `sheet.ts` writes `pipeline/review/m0-blind.csv`: 25 random accepted edges, no model scores
- [ ] `score.ts`: pass rate before and after filters, by medium (albums separately), by dimension, by model; median minutes per edge

### 7. Rate (your time) — PR 6
- [ ] **You:** rate every row, logging minutes
- [ ] **You:** send the blind sheet to a friend; record their ratings
- [ ] Commit the rated sheet: it is the regression set for later prompt changes

### 8. Go/no-go — PR 6
- [ ] Record pass rates in **Outcome** below and the decision in `IMPLEMENTATION_ROADMAP.md`
- [ ] If 40 to 60%: round 2 with `judge.v2` (and `profile.v2` if needed), rejected edges as counter-examples, re-rate only new or changed edges
- [ ] If under 40% after two rounds: stop and rethink with the roadmap's fallback

### 9. Export for Milestone 1 (free) — PR 5
- [ ] `export.ts` writes `m0-graph.json`: `nodes` and `edges`, stable IDs, QIDs, provenance and prompt version on each edge, only edges rated as passing

## Usage log

Calls and tokens from `calls.jsonl` after each run. Check `/usage` in Claude Code before and after the first dry run to see the real dent in your plan. Rough first estimate: a full judge round is about 1M tokens.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-11 | Profile dry run, `profile.v1`, Haiku and Sonnet × 2 works | 4 | 42.6k | 11.5k |
| 2026-11-11 | Profiles, `profile.v2`, Sonnet × 29 works | 29 | 327k | 51k |
| 2026-11-11 | Judge dry run, `judge.v1`: 1 Haiku call (run stopped), then Sonnet × 10 pairs | 11 | 68k | 9.2k |
| 2026-11-11 | Judge phase 1, `judge.v2`, Sonnet × 150 pairs | 150 | 939k | 113k |
| 2026-11-11 | Judge phase 2, `judge.v2`, Sonnet × 256 pairs | 256 | 1.59M | 188k |

## Outcome

_Filled in at step 8._

| Measure | Value |
|---|---|
| Accepted / judged | |
| Pass rate before filters | |
| Pass rate after filters | |
| Album pass rate | |
| Friend's pass rate (blind sample) | |
| Median minutes per edge | |
| Decision | |

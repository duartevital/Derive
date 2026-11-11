# Milestone 2: Concepts, then more data

_Last updated: 2026-11-11. Status: **active**. Part A planned (D1 to D5 decided); part B not yet decided (D6)_

Goal and criteria are in `IMPLEMENTATION_ROADMAP.md`. This file holds the steps. Tick a box in the same PR as the work it describes.

Part A adds concept nodes and `embodies` edges to the 29 works we already have. Concepts are the main missing piece of the product, and they change the shape of the graph (hub nodes, cross-media jumps), so polish waits until they exist. Part B grows the dataset towards 120 works. Whether and how is decided after part A (D6).

Rules:
- AI verdicts are accepted as they are (decided 2026-11-11). Concepts and `embodies` edges ship as `ai_inferred`, `reviewed: false`, like the Milestone 0 edges. No review step.
- Profiles are not re-run. Part A uses the 29 `profile.v2` files in `pipeline/data/01-profiles/` as they are.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | How to cluster labels into concepts | One model call, no embeddings. Every label gets a numbered id and its work id (no notes, to keep the input small); the model returns concepts as lists of label ids, each with a name, a type and a one-line definition. Mapping back to works is exact and free. `AI_ARCHITECTURE.md` Step 2 says embed and cluster first: at about 550 labels a single call is simpler and groups by meaning better than a small embedding model. Embeddings are needed later for candidate pairs at 120 works (part B), not here | Step 1 | decided 2026-11-11: as proposed |
| D2 | Which labels go in | `themes`, `mood`, `questions` and `symbols` (550 labels across 29 works). Symbols become `aesthetic` concepts, since `ConceptType` has no `symbol` and there are no aesthetic labels otherwise. No `movement` concepts: Wikidata gives only 2 movements across the 29 works, none shared | Step 1 | decided 2026-11-11: as proposed |
| D3 | Concept size and count | Each concept touches 2 to 5 works; aim for 10 to 14 concepts. 15% of 29 works is about 4, which is too tight to be useful at this size, so the cap is 5 (17%) until the dataset grows. A concept on 1 work is an orphan and is dropped | Step 1 | decided 2026-11-11: as proposed |
| D4 | Human pass on the concept list | None. The list is accepted as the model writes it, in line with the decision above. It lives in a committed file, so renaming or deleting a concept later is a hand edit | Step 2 | decided 2026-11-11: as proposed |
| D5 | `related_concept` edges (concept to concept) | Skip in part A. They are `curated` by definition, so they need you | — | decided 2026-11-11: as proposed |
| D6 | Part B: grow to about 120 works? | Decide after part A, once concepts are visible in the app. If yes: new works in batches by neighbourhood (`MVP_SPEC.md` → "Dataset"), a local CPU embedding model for candidate pairs (new dependency), and a judge budget agreed before the run. Rough size: 91 profile calls (about 1M input tokens) and 10 to 15 judge calls per new work (about 900 to 1,400 calls, 6 to 9M input tokens). That is far more than Milestone 0 and has to be spread over several weekends | After step 6 | open |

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
- [ ] **You:** click around for ten minutes. Do concepts make jumps across media feel natural, or are they noise? Note it in **Outcome**

### 6. Close part A — PR 2
- [ ] Fill in **Outcome**, record D6 in `IMPLEMENTATION_ROADMAP.md`, and if part B goes ahead, write its steps here

## Part B: towards 120 works

Not planned yet; depends on D6.

## Usage log

Calls and tokens from `calls.jsonl` after each run. Expect part A to be about 1 call of 8 to 10k input tokens and 2 to 4k output tokens, less than two Milestone 0 judge calls.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-11 | Concepts, `concepts.v1`, Sonnet | 1 | 15.3k | 2.8k |
| 2026-11-11 | Concepts, `concepts.v2`, Sonnet | 1 | 15.7k | 5.3k |

## Outcome

| Measure | Value |
|---|---|
| Concepts proposed / kept | 16 / 16 (`concepts.v2`) |
| Works per concept (min, median, max) | 3, 3.5, 5 |
| Works with no concept | 0 |
| `embodies` edges | 57 |
| Sharp layer size over a 10-click walk | median 16, max 30 (200 simulated walks) |
| Do concepts help? (step 5) | |
| D6: grow to 120 works? | |

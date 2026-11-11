# Milestone 1: Graph interaction spike

_Last updated: 2026-11-11. Status: **part A allowed now** (runs alongside Milestone 0); part B waits for the Milestone 0 go/no-go_

Goal and criteria are in `IMPLEMENTATION_ROADMAP.md`. This file holds the steps. Tick a box in the same PR as the work it describes.

Part A tests risk 3 (custom looks in Sigma take too long). That risk does not depend on edge quality, so it runs on placeholder data while Milestone 0 is open. Part B tests risk 2 (graph usability). It needs real, rated edges, so its steps are written after the Milestone 0 go/no-go.

Rules for part A:
- No model calls. Placeholder data comes from the existing ingest files only.
- Placeholder edges never reach `graph.json` and are labelled as placeholders on screen.
- Milestone 0 stays first: part A uses spare evenings, not the time set aside for rating.

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Frontend folder and packaging | `web/` in the same repo and the same root `package.json`; its own `web/tsconfig.json` (DOM, bundler resolution) that includes `shared/` | Step 1 | decided as proposed |
| D2 | React bindings for Sigma (`@react-sigma/core`) or plain Sigma in one component | Plain Sigma in one component (`useEffect` creates and kills the renderer). One less dependency; revisit if part B needs more | Step 1 | decided as proposed |

## Part A: before the Milestone 0 go/no-go

### 1. Frontend scaffold (no model calls) — PR 1
- [x] Vite + React + TypeScript in `web/` (per D1); `sigma` v3 and `graphology` as the only graph dependencies
- [x] Root scripts: `npm run dev`, `npm run build`; `npm run typecheck` also covers `web/`
- [x] One full-window dark canvas that loads a graph file from `web/public/` into Graphology and draws it with Sigma's default programs
- [x] Imports `Graph`, `Node`, `Edge` from `shared/types.ts`; no frontend copy of the types

### 2. Placeholder graph (free) — PR 1
- [x] `pipeline/fixture.ts` writes `web/public/fixture-graph.json` in the `Graph` shape from the 29 files in `pipeline/data/00-raw/`
- [x] Nodes: the 29 real works (title, year, medium, creators, QID), plus about 8 made-up concept nodes, one per concept type
- [x] Edges: the real `based_on` links as `factual` `adapted_from` edges; about 80 seeded random `ai_inferred` edges spread over all dimensions and strengths, each with explanation "Placeholder edge"
- [x] Seeded so the file is the same on every run; committed so the frontend runs without the pipeline

### 3. Renderer timebox (one day, log the hours) — PR 2
The look from `MVP_SPEC.md` → "Graph canvas", on the placeholder graph. Stop when the day is used up, whatever state it is in.
- [ ] Custom node program: soft glow around each node
- [ ] Works: one glyph shape and one hue per medium (5 media). Concepts: smaller rings, neutral colour, label always shown
- [ ] Edges: hue by dimension; solid for `factual`, fine dashed for `ai_inferred`; width by strength
- [ ] Edge clicks work with a hit area of at least 10 px whatever the drawn width
- [ ] Dim background: the whole graph drawn faint behind a sharp highlighted subset (any 15 to 40 nodes), to check the two-layer look is possible
- [ ] Usable smoothness on your laptop with about 150 nodes and 600 edges (duplicate the placeholder graph to test)

### 4. Renderer decision — PR 2
- [ ] Record in `IMPLEMENTATION_ROADMAP.md`: Sigma kept, or switch to D3-force on Canvas (the fallback in `TECH_RESEARCH.md`), with the hours spent and what fought back
- [ ] If switching: update `ARCHITECTURE.md` and `CLAUDE.md` in the same PR

## Part B: after the Milestone 0 go/no-go

Written when Milestone 0 passes, from what it produced. It covers the roadmap's remaining Milestone 1 scope: load `m0-graph.json`, focus neighbourhood, click a node to expand, click an edge to open the panel, pinned layout on expansion, and the one-person test.

## Outcome

_Part A filled in at step 4._

| Measure | Value |
|---|---|
| Hours on the renderer timebox | |
| Renderer decision | |

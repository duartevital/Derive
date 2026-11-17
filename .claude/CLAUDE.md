# Derive

An explorable map of creative works (films, series, books, albums, games) and the concepts they share, where every edge carries a short, specific explanation of why it exists. Personal side project: evenings and weekends, hosted on Cloudflare Pages for now, self-hosted later. LLM calls run through the Claude Code CLI on the user's company-paid plan, which they also need for their day job, so usage is kept small.

The full vision is imported below and is always in context. Read it before proposing anything.

@../Plan/PROJECT_VISION.md

## The plan is the source of truth

All plan documents live in `Plan/`. They are **living documents**: they must describe what we are actually building, at all times.

| File | Read it when |
|---|---|
| `Plan/PROJECT_VISION.md` | Always (imported above). Principles, audience, out of scope |
| `Plan/MVP_SPEC.md` | Touching the data model, edge dimensions, UI, dataset, success criteria |
| `Plan/ARCHITECTURE.md` | Choosing or changing any tech, folder layout, hosting, or adding infrastructure |
| `Plan/AI_ARCHITECTURE.md` | Working on the pipeline: prompts, facets, concepts, candidates, judge, filters, review, cost |
| `Plan/IMPLEMENTATION_ROADMAP.md` | Starting any work. Says which milestone we are in, its go/no-go criteria, and what was decided |
| `Plan/milestones/milestone-N.md` | Working on the active milestone. Step-by-step checklist, open decisions, usage log, outcome |
| `Plan/TECH_RESEARCH.md` | Questioning a library, data source or licence decision |
| `Plan/COMPETITOR_ANALYSIS.md` | Questioning positioning or borrowing an idea |
| `Plan/SCALING.md` | Discussing the phase after the personal project: many more works, other edge sources, backend, database |

Rules:

- This file is enough for most tasks. Open a plan file only when the task depends on detail that is not here (exact schema fields, prompt rubric, thresholds, UI behaviour), and only the relevant file. Once read in a session, do not re-read it unless it changed.
- If implementation shows the plan is wrong, incomplete, or we decide something different, **stop and raise it**. Once agreed, update the plan in the same change as the code. Use the `update-plan` skill.
- Never let code and plan disagree silently. Code that deviates from the plan without a plan update is a bug.
- If a plan change alters the vision, scope, stack or milestones summarised in this file, update this file too.
- Record progress in two places, without repeating facts between them. `Plan/IMPLEMENTATION_ROADMAP.md` holds which milestone is active and what was decided at each decision point. `Plan/milestones/milestone-N.md` holds the steps as checkboxes. Tick boxes in the same PR as the work they describe.
- Only the active milestone gets a milestone file. Write the next one when the current one finishes, because its steps depend on what the current one produced. Exception: a part that does not depend on that result can be written early (Milestone 1 part A).

## What we are building, in short

Detail lives in the plan files; this is the orientation.

- **MVP:** a read-only static site with one pre-built graph of about 120 works and 40 concepts. Node and edge panels, dimension filter, random start, title filter, shareable trail in the URL. No backend, no database, no accounts, no images, no LLM calls at request time.
- **Two parts:** an offline pipeline (TypeScript scripts run with Node, JSON files per step) that produces `graph.json`, and a static frontend (Vite + React + TypeScript, Sigma.js v3 + Graphology) that reads it. Node and edge types are shared between the two.
- **Pipeline:** ingest (Wikidata + Wikipedia only) → facet profile per work (LLM) → concepts (embeddings + LLM + human merge) → per-facet embeddings (local, CPU) → candidate pairs → pair judge (LLM, prefers rejecting) → automatic filters → human review → publish.
- **Non-negotiables from the vision:** the edge explanation is the product; concepts are nodes, not tags; provenance (factual / ai_inferred / curated / community) is always stored and shown; small and dense beats large and thin; only reviewed edges ship.
- **Day-one data rules:** stable IDs on every node and edge, Wikidata QID on works, `graph.json` shaped as `nodes` + `edges` lists, prompts versioned with the version stored on each edge.
- **Order of work:** Milestone 0 (edge quality spike, 30 works, no UI) → 1 (graph interaction spike) → 2 (concepts, then more data) → 3 (polish, unlisted demo link) → 4 (publish and show people, much later). Every milestone is a valid stopping point. Milestone 0 had a go/no-go decision; it was passed on the model's verdicts alone. AI verdicts are accepted as they are; human rating and "only reviewed edges ship" apply only to publishing (Milestone 4).

## Current state

Milestone 2 done (2026-11-12): the app loads the full graph (811 works after More works batches 1 to 7, 110 concepts, 1,940 judged edges, capped at 10 per work by D12), live on derivemap.pages.dev. Active: Milestone 3 (polish), see `Plan/milestones/milestone-3.md`: steps 1 to 9 done; step 10 (your check and close) left. Alongside it: the More works track (the static app stops at 1,000 works): batch 1 (30 works) in `Plan/milestones/more-works-1.md`, batch 2 (60 works, new neighbourhoods `noir`, `myth`, `youth`) in `Plan/milestones/more-works-2.md`, batch 3 (100 bridge works) in `Plan/milestones/more-works-3.md`, batch 4 (100 works across all eight) in `Plan/milestones/more-works-4.md`, batch 5 (100 more) in `Plan/milestones/more-works-5.md`, batch 6 (200 more) in `Plan/milestones/more-works-6.md`, batch 7 (100 more; distant picks capped at 4 per work) in `Plan/milestones/more-works-7.md`, exported and deployed; your check next.

Commands: `npm install`, `npm run typecheck`, `npm test`. Pipeline scripts run with `npx tsx pipeline/<script>.ts`. Frontend: `npm run dev`, `npm run build`, `npm run deploy` (build + upload to Cloudflare Pages; needs `npx wrangler login` once) (app in `web/`; placeholder graph from `npx tsx pipeline/fixture.ts`).

Keep this section current: one or two lines on where we are. When build, test or run commands exist, list them here.

## Working rules

### 1. Never commit without approval

- Do not run `git commit`, `git push`, or open a PR on your own initiative.
- When work is ready, show a summary of what changed and wait for explicit approval.
- Approval covers that change only. The next change needs its own.

### 2. Everything reaches `main` through a pull request

- Never commit to `main` and never push to `main`. (The default branch is `main`; "master" means `main`.)
- Work on a branch: `feat/…`, `fix/…`, `chore/…`, `plan/…`.
- After approval: commit on the branch, push the branch, open a PR against `main`. The user reviews and merges. Do not merge PRs yourself.
- Use the `ship-change` skill for this flow.

### 3. Pragmatic, always

This is a complex idea built by one person in spare time. The simplest thing that works wins.

- Build only what the current milestone needs. No speculative abstractions, config options, plugin points or "for later" hooks.
- Plain scripts and plain files over frameworks. A function before a class, a file before a database, a spreadsheet before an admin UI.
- No new dependency without a clear need. Check `Plan/ARCHITECTURE.md` → "Deliberately absent" before adding infrastructure: no backend, vector database, graph database, agent framework, auth, queue.
- Small changes: one PR does one thing. Prefer a short diff the user can review in a few minutes.
- Tests where they pay for themselves (pipeline logic, filters, URL trail encoding). No test scaffolding for its own sake.
- If something seems to need a complex solution, say so and propose the simpler alternative first.

### 4. Usage and data safety

- LLM calls go through `pipeline/lib/llm.ts`, which runs `claude -p` on the user's Claude plan. The same plan covers their day job, so hitting its usage limits blocks their real work. Never run a pipeline step that calls the model without saying roughly how many calls it will make and getting a go-ahead. Keep calls small (no tools, short inputs, the cheapest model that holds quality), sequential and capped per run (`MAX_RUN_CALLS`). Every call is logged.
- Never put secrets in the repo. Local settings go in a git-ignored `.env`.
- Only Wikidata and Wikipedia feed the AI path. No TMDB text in prompts or embeddings (see `Plan/TECH_RESEARCH.md`).

## Skills

- `update-plan`: how to change the living plan documents and keep them consistent.
- `ship-change`: branch → approval → commit → PR.

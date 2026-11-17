# Implementation Roadmap

_Updated 2026-11-13 for a personal side project: evenings and weekends, no budget beyond a domain, hosted on Cloudflare Pages for now, self-hosted later._

**Active milestone: 3.** Steps and checkboxes: [`milestones/milestone-3.md`](milestones/milestone-3.md). Alongside it: the **More works** track, [`milestones/more-works-1.md`](milestones/more-works-1.md) (done), [`milestones/more-works-2.md`](milestones/more-works-2.md) , [`milestones/more-works-3.md`](milestones/more-works-3.md) , [`milestones/more-works-4.md`](milestones/more-works-4.md) , [`milestones/more-works-5.md`](milestones/more-works-5.md) , [`milestones/more-works-6.md`](milestones/more-works-6.md) and [`milestones/more-works-7.md`](milestones/more-works-7.md). Milestones 0 to 2 are done: [`milestones/milestone-0.md`](milestones/milestone-0.md), [`milestones/milestone-1.md`](milestones/milestone-1.md), [`milestones/milestone-2.md`](milestones/milestone-2.md).

Each milestone gets its own step-by-step file in `milestones/` when it becomes active, or earlier for a part that does not depend on the previous milestone's result. This file keeps the goals, go/no-go criteria and decisions taken; the milestone file keeps the steps.

## Ground rules

- **Protect your Claude usage.** Model calls run through the Claude Code CLI on your company-paid plan, the same plan you need for your day job. Calls are small, sequential, capped per run and cached; big runs happen outside working hours. A buggy loop in the judge step is the one way this eats your usage.
- **Every milestone is a valid stopping point.** Stopping after any of them, with something you're happy with, counts as finishing.
- No backend, no database, no accounts until something forces it (see ARCHITECTURE.md).

## Risks, ranked

| # | Risk | How to test early |
|---|---|---|
| 1 | **Edge quality.** Connections come out generic, wrong or obvious. The edges are the product. | Milestone 0, before any UI |
| 2 | **Graph usability.** Fun for three clicks, then a tangle. | Milestone 1, with real data |
| 3 | **Custom glow and shapes in Sigma take too long.** | Timebox one day in milestone 1; fall back to D3 on Canvas |
| 4 | **Music is weaker than other media.** Albums are described in metaphor. | Measure album pass rate separately in milestone 0 |
| 5 | **Review time.** You are the only reviewer. | Log minutes per edge from the start |
| 6 | **Licensing.** TMDB's AI clause, image rights. | Mitigated: Wikidata and Wikipedia only, no images |

## Milestone 0: Edge quality spike (one weekend, no UI)

_Done 2026-11-11. Steps: [`milestones/milestone-0.md`](milestones/milestone-0.md)._

- Pick **about 30 works** in one neighbourhood (existential science fiction and its neighbours), all four media, including 5 or 6 albums. (Chosen: 29 works, 5 albums.)
- Write the profile and judge prompts (see AI_ARCHITECTURE.md). Run them. Plain scripts, JSON files.
- Dump a random sample of accepted edges (40, plus 10 rejections) to a spreadsheet. Rate each one keep or drop: *is it true? is it specific and interesting?* Ask a friend who knows the works to rate a smaller sample blind.

**Decision.** 60% or more of the sampled edges kept: continue. 40 to 60%: one more round of prompt fixes, using rejections as counter-examples. Under 40% after two rounds: the AI can only assist a human-written core, and the graph will be smaller. Still buildable, but a different project.

Keep the rated spreadsheet. It's your regression set for every later prompt change.

**Decided 2026-11-11: proceed without human rating.** 149 of 406 pairs accepted by the Sonnet judge (37%). You chose to use the model's verdicts as they are for now, to get something working, so risk 1 (edge quality) and risk 5 (review time) are not yet tested. Edges ship as `reviewed: false`.

**Decided 2026-11-11: AI verdicts accepted as they are.** No review step in Milestones 2 and 3. The 40-edge rating and the "only reviewed edges ship" rule apply only to publishing (Milestone 4).

## Milestone 1: Graph interaction spike (a few evenings)

_Done 2026-11-11. Part A (renderer timebox on placeholder data) ran before the Milestone 0 go/no-go, because risk 3 does not depend on edge quality. Part B ran on `m0-graph.json`. Steps: [`milestones/milestone-1.md`](milestones/milestone-1.md)._

- Vite + React + TypeScript + Sigma.js. Load the 30-work JSON.
- Build only: focus neighbourhood, click node to expand, click edge to open the panel, pinned layout on expansion.
- Timebox one day on the glowing node program. If it doesn't work, switch renderer.
  - **Decided 2026-11-11: Sigma v3 kept.** Part A done in about 0.25 h of agent time. Every look item from `MVP_SPEC.md` → "Graph canvas" worked on placeholder data: glow, glyph per medium, dashed AI-inferred edges, 10 px edge hit area, dim background. The stress graph (148 nodes, 600 edges) never dropped below 117 fps on the laptop. What fought back was minor: custom shaders must premultiply alpha, and edge `size` is the full width.
- Show it to one person without explaining it. Do they click an edge on their own? Do they get past five nodes?

## Milestone 2: Concepts, then more data

_Done 2026-11-12. Steps and outcome: [`milestones/milestone-2.md`](milestones/milestone-2.md)._

- **Part A: concepts on the 29 works.** Concept nodes and `embodies` edges, shown in the app. Comes before polish because concepts change the shape of the graph.
- **Part B: towards 120 works and neighbourhoods** (see MVP_SPEC.md). Editorial work plus the biggest model usage of the project.
  - **Decided 2026-11-11: go ahead with part B.** Part A gave 16 concepts covering all 29 works; in the app the connections make sense and concepts help a lot.
  - **Done 2026-11-12.** 121 works, 44 concepts, 371 judged edges after a cap of 10 per work (D12), all spoiler-safe and in plain style (D13, D14). The full graph looks good in the app; the uncapped one lit up too many edges on busy works. Next: Milestone 3.
- Add factual edges from Wikidata.
- Check: connected graph, no orphans, no concept touching more than about 15% of works.

## Milestone 3: Polish (about two weeks)

_Active. Steps: [`milestones/milestone-3.md`](milestones/milestone-3.md). Decided 2026-11-11: polish only, not publish. Going public is a long way off, so it moved to Milestone 4._

- Dimension filter, random start, title filter, trail in the URL.
- Dim background field of the full graph, visual identity per medium, transitions.
- Provenance styling, source links, attribution page.
- Documented influences as factual edges, from Wikidata and Wikipedia sentences (added 2026-11-13; the first small version of the factual layer in `SCALING.md`).
- A chosen landing neighbourhood. Never open on an empty canvas.
- Runs locally and on an unlisted Cloudflare Pages link for showing people in person. No review gate: AI verdicts as they are, labelled AI-inferred.

## More works (alongside Milestone 3)

_Planned 2026-11-13. Steps: [`milestones/more-works-1.md`](milestones/more-works-1.md)._

- Starts after Milestone 3 step 6, so new works get factual influence edges too.
- Grow the graph in curated batches. Batch 1 (30 works) deepened the five existing neighbourhoods; batch 2 (60 works, judged in parallel processes) added three new ones: `noir`, `myth`, `youth`. New genres link to the old graph more loosely (batch 2: median one judged edge to an old work, 15 of 60 linked only to other new works) and are reached through concepts and factual edges; accepted as neighbourhoods on 2026-11-15. Batch 3 (100 works) is bridge works, each in one new and one older neighbourhood, to tie them in. Batches 4 and 5 (100 works each) deepen all eight, every work in two. Batch 6 (200 works) does the same, to 711 works; batch 7 (100 works), to 811.
- Same pipeline and prompts as Milestone 2 part B, made add-only: only new works are profiled, only pairs touching a new work are judged.
- A batch of 30 is about 30 profile calls and about 270 judge calls plus a fix pass, roughly 2M input tokens; a batch of 60 about 620 calls and 4.5M. Each batch gets its own go-ahead.
- The cap of 10 judged edges per work stays: strongest edges win, old or new.
- **Ceiling: 1,000 works.** Up to there the app keeps loading one `graph.json` with no backend. Going past it needs the database and backend in [`SCALING.md`](SCALING.md), which belong to a later phase.
- After each batch: click around, then decide whether to run another. Small and dense still wins: stop when new works stop adding good edges.

## Milestone 4: Publish and show people (optional, much later)

- Rate the 40-edge sample (Milestone 0 steps 7 and 8) and review the edges: only reviewed edges go public.
- Move hosting from Cloudflare Pages to your home server behind your existing reverse proxy, on your domain, and share the link openly.
- Send the link to 3 to 5 friends. Ask what they found interesting and whether they'd open it again. This replaces the formal ten-stranger test.

Beyond Milestone 4, growing towards a public product with a backend, a database and many more works: direction in [`SCALING.md`](SCALING.md).

## Where you can stop

- **After 0:** the edges were weak. You learned that for a few euros and a weekend.
- **After 3:** a finished, polished personal project you enjoy using.
- **After 4:** it is public, and you know whether anyone else cares.

## If you ever want more

Only if you're still enjoying it:

1. Saved and shared trails with titles. Cheapest way to give people a reason to come back.
2. A daily starting node.
3. A small Postgres + pgvector backend and incremental pipeline, if the dataset passes about 1,000 works or users should be able to write.
4. Community-suggested edges with public moderation.
5. Cover art, once you've checked the image terms.

## What to build first

Milestone 0. Thirty works, two prompts, one spreadsheet.

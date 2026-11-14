# Milestone 3: Polish

_Last updated: 2026-11-13. Status: **active**. Steps 1 to 9 done; all decisions taken_

Goal and criteria are in `IMPLEMENTATION_ROADMAP.md`. This file holds the steps. Tick a box in the same PR as the work it describes.

Milestone 3 turns the spike into the interface `MVP_SPEC.md` → "Interface" describes: node panel, controls, trail bar, spoiler reveal, attribution, a chosen landing view. It also adds documented influences as factual edges (step 6, added 2026-11-13), the first small version of the factual layer in `SCALING.md`, so provenance styling and source links have real facts to show. The data is the Milestone 2 graph as it is: 121 works, 44 concepts, 371 judged edges (capped at 10 per work, D12 of Milestone 2), 204 `embodies` and 4 factual edges, 63 marked `spoiler`. More works batch 1 (2026-11-14) grew it to 151 works, 48 concepts, 440 judged, 250 `embodies` and 63 factual edges, 67 marked `spoiler`.

Rules:
- **No model calls, except step 6's extraction** (about 121 small calls, run only after your go-ahead). Anything else that would need the model (new descriptions, more judged edges) is a decision for you first, with the call count quoted.
- AI verdicts stay as they are, labelled AI-inferred and not reviewed (decided 2026-11-11). No review gate.
- Positions stay pinned (Milestone 1 D3): no control moves a node that is already on screen.
- No new dependency unless a step below names it. Plain React state, no router, no state library, no fuzzy-search library.
- Pure logic (trail encoding, filtering, the "more distant" pick, title matching) lives in small modules in `web/src/` with tests, like `focus.ts`.

## Already done in earlier milestones

Not re-planned here: dim background field, one glyph and hue per medium, concept rings, solid factual and dashed AI-inferred edges, width by strength, 10 px edge hit area (Milestone 1 part A); focus neighbourhood with a cap of 40, nodes animating out from the clicked node, camera fit, edge panel with "also connected by" and Wikipedia links, `?focus=<id>`, random start (Milestone 1 part B, Milestone 2 step 4); the live link on derivemap.pages.dev (Milestone 2).

## Open decisions

| # | Question | Proposal | Needed by | Status |
|---|---|---|---|---|
| D1 | Trail format in the URL | `?trail=<id>,<id>,…` with the stable node ids, oldest first; the last one is selected. Opening the link replays the clicks through `expand()`, so the recipient sees the same focus. `?focus=<id>` keeps working as a trail of one. Each click updates the URL with `history.pushState`, so the browser's back button steps back along the trail. Unknown ids are skipped, not an error. Revisiting a node moves it to the end instead of repeating it. The trail keeps only the last 20 nodes (`TRAIL_CAP`), so the URL stays under about 1 KB; the focus only uses the last 2 selections, so a capped link still opens on the same view | Step 1 | decided 2026-11-12: as proposed, plus the cap of 20 (your call) |
| D2 | What the dimension chips do | One chip per dimension: theme, question, mood, aesthetic, narrative, plus "concepts" (`embodies`) and "facts" (`adapted_from`, `influenced_by`). All on by default. A chip off hides those edges and leaves them out of `neighbors()`, so the sharp layer changes but nothing moves (positions are pinned). If the selected node loses every edge, the canvas says so instead of going empty. Chip state stays out of the URL: a shared trail opens with everything on | Step 5 | decided 2026-11-13: as proposed |
| D3 | The "more distant" section in the node panel | Up to 2 edges per work, surprise 4 or 5, across medium, highest strength first; they leave the grouped list so nothing shows twice. On the capped graph 139 edges have surprise 4 or more; 92 works have at least one (median 2, max 9), so "surprise ≥ 4" alone is not a budget (vision principle 6). Concepts get no "more distant" section | Step 3 | decided 2026-11-13: as proposed |
| D4 | How a spoiler is hidden | In the edge panel and in node panel rows, a `spoiler` edge shows "Spoiler: reveal" in place of the explanation; one click reveals that edge for the rest of the visit (kept in memory, not the URL). The dimension, endpoints and strength stay visible. The canvas draws spoiler edges like any other | Step 4 | decided 2026-11-13: as proposed |
| D5 | Landing view with no URL parameters | A random work, with its neighbourhood and node panel open; the trail it starts is written to the URL. Each visit without a shared link starts somewhere else. (Proposed first: always Blade Runner 2049) | Step 7 | decided 2026-11-13: random (your call) |
| D6 | Work descriptions | `MVP_SPEC.md` asks for a one-paragraph description written for this project; the graph has the Wikipedia lead sentence. Keep the lead sentence in Milestone 3, attributed to Wikipedia, with no model calls. Writing new ones would be about 121 calls and needs its own go-ahead, so it stays out unless you ask | Step 3 | decided 2026-11-13: as proposed (needed for step 3) |
| D7 | Attribution and "about" | An in-app About overlay (a link in the corner, no second page): what Derive is in two sentences; the legend (medium glyphs, concept rings, line styles, dimension colours); edges are AI-inferred by Claude Sonnet from Wikipedia and Wikidata and not reviewed; work text and descriptions from Wikipedia under CC BY-SA 4.0, with each work's article linked from its node panel; Wikidata under CC0; no images | Step 8 | decided 2026-11-13: as proposed, text agreed |
| D8 | Keeping the link unlisted | derivemap.pages.dev is unlisted already (no one links to it). Add `<meta name="robots" content="noindex">` and a `robots.txt` that disallows everything, so it stays out of search engines until Milestone 4 | Step 8 | decided 2026-11-13: as proposed |
| D9 | Title filter | Case- and accent-insensitive substring match on titles of works and concepts, at most 8 results with medium or "concept" next to each, arrow keys and Enter to pick. Picking a result travels there and adds it to the trail. No fuzzy matching | Step 5 | decided 2026-11-13: as proposed |
| D10 | Factual edges and the edge cap | `adapted_from` and `influenced_by` edges do not count towards the cap of 10 judged edges per work (Milestone 2 D12). They are a separate kind of edge and there are few of them | Step 6 | decided 2026-11-13: as proposed |
| D11 | Explanation on an `influenced_by` edge | The Wikipedia sentence that states the influence, quoted as it is, with a link to the article section (`source_ref`). Wikidata-only links get a short template ("Wikidata: X was influenced by Y") with the Wikidata link. Quotes are CC BY-SA, covered by the attribution in step 8 | Step 6 | decided 2026-11-13: as proposed |

## Steps

### 1. Trail in the URL (no model calls) — PR 1
- [x] `web/src/trail.ts` per D1: encode a list of ids to `?trail=`, decode it (skipping unknown ids), and replay it into a `Focus` with `expand()`. Tests for round trip, unknown ids, revisits, `?focus` as a trail of one, the cap
- [x] `GraphCanvas.tsx` starts from the decoded trail when there is one, and pushes the URL on every click; back and forward replay the trail

Notes from step 1: a random start also writes its trail to the URL (`replaceState`), so the link can be copied straight away. A test checks that replaying a trail gives the same focus as the live clicks, revisits included. Checked headless on the built site: a trail link, a click, back, forward, `?focus` and a plain URL all give the expected focus, with no page errors. Other parameters survive, though `?fixture` comes back as `?fixture=`

### 2. Trail bar — PR 1
- [x] Bottom bar: breadcrumb of the trail (title per node, "›" between), current node last and highlighted. Long trails collapse the oldest into "…"
- [x] Clicking a crumb travels to that node (added to the end of the trail, per D1)
- [x] "Copy link" copies the current URL and says "Copied" for a moment. The legend line moves into the About overlay (step 8) to free the bottom edge

Notes from step 2: `web/src/TrailBar.tsx`. The last 7 crumbs show; older ones fold into "…", with their titles on hover. The bar spans the full width, the edge panel now stops above it, and the camera fit keeps nodes clear of it. Until step 8 the legend line sits just above the bar. Checked headless after an 11-click walk: the bar folds, a crumb click travels and updates the URL, and the copied link equals the page address

### 3. Node panel — PR 2
- [x] Clicking a node opens the side panel on it (same slot as the edge panel; opening an edge replaces it, closing the edge brings the node back). Shows title, year, medium, creators, description (D6, marked "From Wikipedia"), Wikipedia and Wikidata links. A concept shows its type and definition
- [x] Connections grouped by dimension, in the order theme, question, mood, aesthetic, narrative, then concepts and facts. Each row: the other node (glyph and title), explanation, provenance mark
- [x] Hovering a row highlights that edge on the canvas; clicking the row travels to the other node; a small "why" opens the edge panel instead
- [x] "More distant" section per D3, from `web/src/connections.ts` with tests (grouping and the D3 pick in one module)
- [x] The header loses the concept definition and hint it shows now (both move into the panel); the camera fit keeps the panel side clear as it does for the edge panel

Notes from step 3: `web/src/NodePanel.tsx`. The panel is always open on the selected node; the edge panel takes its place while an edge is open. On a work the `embodies` group is headed "Concepts", on a concept "Works". The top-left header is gone (its title, definition and hint are in the panel); the room for it stays for the step 5 controls. Long labels on the right of the focus can still run under the panel, left for the step 9 polish pass. Checked headless on Silent Hill 2, Blade Runner 2049 and a concept: groups and "More distant" as expected, hovering a row thickens its edge, "why" opens the edge panel and closing it brings the node back, a row click travels and updates the trail

### 4. Spoiler reveal — PR 2
- [x] Per D4 in the edge panel and in node panel rows (and in the edge panel's "also connected by"). Check on a few of the 63 `spoiler` edges (Amnesia ↔ Silent Hill 2, Kafka on the Shore ↔ Twin Peaks)
- [x] Spoiler pass on `embodies` edges, which D13 never covered (found in step 5): their lines are profile notes and some gave endings away. `pipeline/despoil-embodies.ts` (`despoil-embodies.v1`, Sonnet, 10 edges per call, after your go-ahead) rewrites them without spoilers and with names for "the protagonist", and marks the ones that rest on a twist. Writes `05-embodies-despoiled.json`; `export.ts` applies a rewrite only while its source line is unchanged

Notes on the embodies pass: 25 calls covered all 250 `embodies` edges, including the 30 works of More works batch 1; 204 lines changed, 37 marked spoiler. Blade Runner 2049's line no longer says the memory was someone else's, and it sits behind "Spoiler: reveal". The 204 edges already in `graph.json` were patched with the same `applyRewrites` (31 spoiler), so the More works export gets the same lines without adding its 30 works early. 31 rewrites still join two clauses with ", and" and 16 name a medium word; left as they are

### 5. Controls — PR 3
- [x] Top bar per the `MVP_SPEC.md` sketch: title filter, dimension chips, Random
- [x] Title filter per D9, from `web/src/titleMatch.ts` with tests
- [x] Dimension chips per D2: the filter goes into the `neighbors()` that `expand()` uses, and into which edges are drawn. Test in `focus.test.ts` that a filtered neighbourhood leaves out the hidden dimensions. Chip colours match the edge hues
- [x] Random jumps to a random work (not the current one) and adds it to the trail

Notes from step 5: `web/src/TopBar.tsx`; the filtered neighbours (`neighborsFrom`, `isShown`) are in `focus.ts`, the matching in `titleMatch.ts`. A hidden dimension's edges join the dim field and leave the node panel too, so "More distant" can disappear when its dimensions are off. Checked headless: "blade" lists both Blade Runners and Enter travels; with theme and question off Blade Runner 2049's focus goes from 25 to 10 nodes and only narrative and concept edges stay bright, with every node position unchanged; all chips off shows the "no connections" line; Random adds a new work to the trail. Found on the way: `embodies` explanations come from profile notes, which the spoiler pass (D13) never covered, and some give endings away (Blade Runner 2049's memory reveal). Not fixed here

### 6. Factual edges from Wikidata and Wikipedia — PR 4
Documented influences between our works as `factual` `influenced_by` edges (`MVP_SPEC.md` edge dimensions), per D10 and D11. Bounded: no judge changes, no re-judging, no backend.
- [x] Export adds Wikidata "influenced by" (P737) and "inspired by" (P941) links between works as `influenced_by` edges. Adds at least Link's Awakening → Twin Peaks
- [x] The full Wikipedia article (wikitext at the revision ingest read), with each sentence's link targets resolved to Wikidata IDs. Wikipedia only, no model calls
- [x] Local sentence filter in the pipeline, with tests: an influence cue word and a link to another of our works, plus the sentence before it for context. Prints the candidates per work for you to read before any model call
- [x] **Your go-ahead**, then one small extraction call per article that has candidates (35, about 3.5k tokens in each with the CLI's share, Haiku; logged below): which sentences state a real influence, and in which direction
- [x] Export the confirmed ones; the edge and node panels show the quote with its source link. Record the count and a few examples in the notes

Notes from step 6: `pipeline/influences.ts` fetches the Wikidata claims (`00-wikidata-links.json`) and the articles, and writes the filtered sentences (`07-influence-candidates.json`); `pipeline/extract-influences.ts` is the extraction call (`influence.v1`). The articles are not added to `00-raw/` by ingest as first planned: re-fetching would change the text under existing profiles, and the full articles are several MB. They sit in the git-ignored `data/cache/articles/`, reproducible from the revision id. Wikidata gives only 1 link (Link's Awakening → Twin Peaks, now in `graph.json`). The filter finds 52 sentences in 35 of 121 articles, most of them plain influence statements (Disco Elysium ← The Wire, Kid A ← Remain in Light, Severance ← Brazil and Playtime) and a few comparisons for the call to drop (Yes Minister and Nineteen Eighty-Four, Firewatch and Gone Home). A Wikipedia quote replaces the Wikidata template for the same pair. The call confirmed 52 influences and dropped the comparisons; after merging the same pair found in both articles, `graph.json` has 46 `influenced_by` edges (50 factual in all), the Link's Awakening one now quoted. Twin Peaks and Severance have 7 each; Disco Elysium ← The Wire, Kid A ← Remain in Light, The Leftovers ← Picnic at Hanging Rock, Midsommar ← The Wicker Man. Quotes run 13 to 69 words (median 31). One sentence that names several of our works appears on each of those edges (Severance shows it four times), left for the step 9 polish pass

### 7. Landing view — PR 5
- [x] With no `?trail` or `?focus`, open on the D5 work with its neighbourhood and node panel open. Never an empty canvas, never the whole graph
- [x] A one-line hint the first time only ("Click a line to see why it exists"), gone after the first click

Notes from step 7: the random start was already there from step 1, so D5 needed no code. The hint sits in the bottom-left line where the legend was; "first time" means per browser (a `localStorage` flag; with storage blocked it shows on every visit)

### 8. About, attribution, unlisted — PR 5
- [x] About overlay per D7, opened from a corner link and closed with Esc or a click outside
- [x] Provenance styling checked against the legend: factual solid, AI-inferred dashed with the "not reviewed" mark in both panels
- [x] D8: `noindex` meta tag in `web/index.html`, `web/public/robots.txt`

Notes from step 8: `web/src/About.tsx`, opened from an "About" button at the right end of the trail bar (in the top bar it made the chips wrap). The legend line on the canvas is gone; the overlay draws the five glyphs, the concept ring, both line styles and the chip colours. Checked headless: Esc, a click outside and × close it, a click inside does not; `robots.txt` is served and the built page carries the `noindex` tag

### 9. Polish pass (timebox: two evenings) — PR 6
Stop when the time is used up; whatever is left is fine.
- [x] Transitions: nodes leaving the sharp layer fade into the dim field instead of snapping; the panel slides rather than appearing
- [x] Type and spacing: one font scale for panels and bars, explanations in large type as the spec asks, readable contrast on the dark background. The scale, surface colours, radii and now the faint text colours are tokens (`FONT`, `UI`, `RADIUS` in `style.ts`, shared pieces in `ui.tsx`), so later tuning means changing values, not editing components
- [x] Visual identity per medium: check the five hues and glyphs read apart at small sizes and in the panel rows; adjust colours in `style.ts` only
- [x] The fps readout moves behind `?debug`
- [x] Usable at laptop widths down to about 1,100 px. Mobile stays out of scope

Notes from step 9:
- **Fixed first, a step 6 bug:** directed facts were grouped by dimension only, so Twin Peaks listed the games it influenced under "Influenced by". `connections.ts` now splits them by direction: "Influenced by" / "Influence on", "Adapted from" / "Adapted as", with a test.
- **Repeated quote:** rows that share one quote sit together and print it once, under the last of them (Severance shows its "Media that influenced Severance…" line once). The quote stays word for word (D11).
- **Transitions:** nodes and edges leaving the focus fade into the dim field over the existing 450 ms animation; positions never change (checked: 0 of 165 nodes moved over two travels, two chip toggles and a back step). The panel itself never moves; its content fades and slides in by a few pixels on every open, switch and travel (sliding the whole panel let the canvas show through on a node-to-edge switch). `prefers-reduced-motion` turns it off.
- **Type and contrast:** faint text used inline `opacity`, so the 11 px provenance line came out at about 3.6:1. It now uses `UI.textFaint` (about 5.5:1) and `UI.textMuted`, which meant editing the components once. The spec's large type is the edge panel explanation, already 21 px.
- **Visual identity:** the five hues read apart, so no colour change. Panel rows, crumbs and the title filter now show each medium's glyph (`Glyph` in `ui.tsx`, shared with the About legend) instead of the same square for all.
- **fps:** shown only with `?debug`, which survives clicks.
- **Laptop widths:** at 1,100 px the chips wrap to two rows; the camera fit measures the real bar height, and it now leaves room for label widths, so labels no longer run under the panel.

### 10. Check and close (your time) — PR 6
- [ ] Walk the five user journeys in `MVP_SPEC.md` on the deployed site (`npm run deploy`), including a shared trail link opened in a private window
- [ ] **You:** click around for ten minutes. Optional: show it to one person in person, as Milestone 1 step 8 meant to. Record both in **Outcome**, and the end of Milestone 3 in `IMPLEMENTATION_ROADMAP.md`

## Usage log

Model calls only after your go-ahead: step 6's extraction and the embodies spoiler pass.

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-13 | Step 6 extraction, `influence.v1`, Haiku, 35 articles, no errors | 35 | 113,792 | 10,194 |
| 2026-11-13 | Embodies spoiler pass, `despoil-embodies.v1`, Sonnet, 250 edges in batches of 10, no errors | 25 | 106,196 | 59,152 |

## Outcome

| Measure | Value |
|---|---|
| Journeys 1 to 5 work on the deployed site | |
| Your verdict after ten minutes (step 10) | |
| One-person test, if done: nodes reached, edges clicked, what they said | |
| Decision | |

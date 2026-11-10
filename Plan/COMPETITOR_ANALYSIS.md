# Competitor Analysis

_Research date: 2026-11-10. All sites accessed that day unless noted._

**How to read this.** I could only read each site's server-rendered HTML and public pages. I could not click through the interactive graphs, create accounts or test result quality. Each claim is tagged:

- **[V]** verified on the page I read
- **[M]** marketing claim on their own site, not independently tested
- **[P]** from my prior knowledge, not re-checked today
- **[?]** could not verify

Before committing, spend an hour using each of the top four by hand. That is the one thing this document cannot replace.

## Short answer

No product I found delivers the full experience in the brief. But the gap is narrower than the brief assumes, and two of its three pillars are already crowded:

| Pillar | State of the field |
|---|---|
| Cross-media matching "by feel, not genre" | **Crowded.** Tangent, TasteGraph, Mimir8, CrossBinge, Motiflow, TasteDive all do it, most with one-line reasons. |
| Graph-first exploration | **Exists per silo.** Movie Grapher (film), Media Influence Map (cross-media, influence only). |
| Mood/feel as the organising principle | **Exists for film.** Cinnamon DB. |
| All three together, with concepts as nodes and typed, explained, provenance-labelled edges | **Not found.** |

So the opening is real but it is a combination, not a new capability. Anyone listed below could close it in a few months if they wanted to.

## The six named products

### Media Influence Map — mediainfluencemap.com
The closest in **structure**.
- [V] Live. Interactive graph is the homepage. Accounts, hubs, contribute flow, compare, statistics, public API, release notes.
- [V] Cross-media: books, film, television, games, tabletop, music, comics, stage.
- [V] Edges are **influence and lineage**: what inspired a work, what it inspired. Users propose connections and support or challenge them. Moderation is logged publicly.
- [V] Path finding between any two works, creators or real-world influences. Influence and impact timelines.
- [V] No sign of AI-generated edges; the model is community plus moderation.
- [?] Graph size. The statistics page renders client-side and I could not read the numbers.
- **Limits:** only one relationship type (influence). No mood, atmosphere or thematic kinship. No concept nodes that I could see. Depends on contributor volume.
- **Takeaway:** it already owns "documented influence between works across media". Do not rebuild that. If its API terms allow, influence edges could be a factual layer you link out to.

### Tangent — tangent.fyi
The closest in **semantics**.
- [V] Live, free, no account needed. "Pick three, we'll find the fourth."
- [V] 33,127 titles: 13,197 books, 10,230 films, 5,304 series, 4,396 podcasts. No games, no music.
- [V] Method stated on their About page: every title embedded in one 768-dimension space (Google Gemini embeddings), nearest matches re-ranked by thematic overlap and acclaim, LLM enrichment with themes. Sources: TMDB, Google Books, Apple Books, Apple Podcasts.
- [V] Each pick comes with a one-line reason that references the inputs.
- [V] A "canonical-works graph" exists but it links a work to its adaptations (2,623 works, 3,982 versions). It is an identity graph, not an explorable one.
- [M] The homepage mentions "every dot on the map above", so there is some map visual. I could not see it.
- **Limits:** it is a recommender. Input three, output one, then a daily deck. No wandering, no edges to inspect, no concept nodes.
- **Takeaway:** proof that a single shared embedding space across media produces plausible results at 33k scale, built by one person. Also proof that this alone is no longer novel.

### Cinnamon DB — cinnamondb.com/map
- [V] Live. A zoomable 2D "mood map" of thousands of films, coloured by mood cluster, filterable by genre, decade, service and rating. TV section exists.
- [V] Each film has an emotional "fingerprint" and five kinds of recommendation (closest, same feeling from another angle, darker, gentler, hidden gem). "Like it, but scarier/funnier/stranger" steering.
- [V] TMDB data, JustWatch availability.
- [?] How fingerprints are produced. The About page says "algorithm" and nothing more.
- **Limits:** film and TV only. It is a scatter plot (position means similarity), not a graph. No edges, so nothing explains why two films sit together.
- **Takeaway:** the best execution of "placed by how it feels" I found. The "like it, but…" control is a good idea worth borrowing as a way to steer exploration along one dimension.

### Movie Grapher — moviegrapher.com.au
- [V] Live. 3D graph of movies, shows, people, genres, themes and franchises. Headline feature is shortest path between any two entities, shown hop by hop as a glowing trail.
- [V] Lists "theme and trope mapping" as a feature and TMDb, OMDb and Wikidata as sources.
- [?] How rich the theme layer is in practice.
- **Limits:** cinema only. Edges are mostly objective metadata, as the brief says. The 3D view is the pitch; whether it helps or hinders after five minutes is something to judge by hand.
- **Takeaway:** shows that typed nodes including themes, plus path-as-trail, work as a concept. Also a free usability study of 3D for this purpose.

### Motiflow — motiflow.ai
- [M] A personal canvas: you add things you like, describe why in "motifs" (treasure hunt, ancient mystery, heroic duo), and get AI suggestions across shows, books, movies and board games.
- [V] The page's metadata lists Lovable as author and still uses Lovable's default social image, which suggests an early build made with an AI app builder.
- [?] Whether the canvas and suggestions work well. Only the landing page was readable.
- **Limits:** it maps one person's taste from motifs they type in. It is not a shared, pre-built universe.
- **Takeaway:** it overlaps with the brief's later "personal taste graph" idea, not the core.

### DopamineBoard — dopamineboard.com
- [?] **Could not assess.** The site blocked automated access, and three differently worded searches returned nothing about it: no press, no Product Hunt page, no discussion.
- The absence of any footprint suggests it is small or early, but that is inference. Check it by hand and note whether there is a working product behind the landing page.

## Others found

| Product | What it is | Tag |
|---|---|---|
| TasteGraph (tastegraph.app) | Rate ten things across movies, TV, books, games; get a "Taste DNA" and picks with a quoted reason. Despite the name, no explorable graph on the landing page. | [M] |
| Mimir8 (mimir8.com) | Cross-media taste profile and archetype across games, movies, TV, books, with per-pick reasons. | [M] |
| CrossBinge (crossbinge.com) | Catalogue and recommender across films, series, games, books and music. | [M] |
| Titlefindr | Books, movies, TV with cross-media and multi-title recommendations. | [M] |
| TasteDive | Long-running cross-media "if you like X" engine (films, TV, music, games, books). Now owned by Qloo, which sells taste data as an API. | [P] |
| Gnod maps (Music-Map, Literature-Map, Movie-Map) | Type a name, see a floating 2D cloud of similar creators, based on user co-preferences. Old, single-medium, still charming. Closest ancestor of the "wander" feel. | [P] |
| Every Noise at Once | Map of thousands of music genres by audio features. Widely loved; reported to have stopped updating after its creator left Spotify in late 2023. | [P] |
| TV Tropes | The largest existing set of cross-media concept nodes with human-written explanations. Text wiki, no graph. Content is CC BY-NC-SA, so it cannot feed a commercial product. | [P] |
| Wikidata | Has `influenced by` (P737), `based on` (P144), `movement` (P135), `main subject` (P921). Sparse but CC0. | [P] |

Academic work exists on cross-domain recommendation and on LLM-generated explanations for recommendations. I did not survey it in depth; for a 100-node curated MVP it would not change the plan.

## Comparison matrix

| | Graph UI | Cross-media | Feel/theme based | Explains connections | Concept nodes | AI | Provenance shown | Live |
|---|---|---|---|---|---|---|---|---|
| Media Influence Map | Yes, core | Yes (8 types) | No (influence) | Per-edge, community | No [?] | No sign | Yes (public log) | Yes |
| Tangent | No (map visual [M]) | Books, film, TV, podcasts | Yes | One line per pick | No | Embeddings + LLM | No | Yes |
| Cinnamon DB | 2D scatter | Film, TV | Yes (mood) | No | Mood clusters | Unknown | No | Yes |
| Movie Grapher | Yes, 3D | No | Partly (themes) | Path hops | Genres, themes | Unknown | No | Yes |
| Motiflow | Personal canvas | Yes [M] | Yes (user motifs) | Via motifs | User-defined | Yes [M] | No | Early [?] |
| DopamineBoard | [?] | [?] | [?] | [?] | [?] | [?] | [?] | [?] |
| TasteGraph / Mimir8 / CrossBinge | No | Yes | Yes | One line per pick | No | Yes [M] | No | Yes |
| **This project** | Yes, core | Film, TV, books, albums, games | Yes | Every edge | Yes, first class | LLM + embeddings + review | Yes | — |

## What is and is not differentiated

**Already done, do not pitch as new**
- Cross-media similarity by theme and mood.
- A one-line "why" on each suggestion.
- A film map organised by feel.
- A cross-media graph of influence.
- Shortest-path trails between works.

**Still open**
1. **Concepts as walkable nodes** joining works from different media. Nobody lets you stand on "identity as something manufactured" and see a film, a novel, a game and an album around you.
2. **Several typed edges between the same pair**, filterable by dimension (aesthetic vs theme vs mood vs narrative).
3. **Visible provenance**: fact, AI inference and human opinion kept apart.
4. **Exploration with no ask.** Every semantic competitor wants your favourites first and then recommends. None lets you simply walk in.
5. **Games and music in the same space** as film and books. Tangent has neither. MIM has them but only for influence.

**Honest risks to the opening**
- Points 1 to 3 are presentation choices on top of a pipeline competitors already run. The moat is editorial quality and design, not technology.
- "Explorer" products are loved and rarely revisited. Recommenders keep winning because they answer a recurring question. Plan a return loop (shared trails, a daily starting node) or accept that this is a showpiece.
- Graph UIs test well in screenshots and badly in use. Movie Grapher and MIM are where to see that for yourself.

## Sources

- https://moviegrapher.com.au/ (homepage and structured data, 2026-11-10)
- https://mediainfluencemap.com/ , /about , /statistics (2026-11-10)
- https://tangent.fyi/ and https://tangent.fyi/about (2026-11-10)
- https://www.cinnamondb.com/map and /about (2026-11-10)
- https://motiflow.ai/ (2026-11-10)
- https://dopamineboard.com/ (blocked, 2026-11-10)
- https://tastegraph.app/ , https://mimir8.com/ , https://crossbinge.com/ (landing pages via search, 2026-11-10)
- https://en.wikipedia.org/wiki/TasteDive

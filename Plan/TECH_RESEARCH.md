# Tech Research

_Research date: 2026-11-10. Items marked **[P]** are from prior knowledge and were not re-checked today; confirm them before launch._

## A. Graph visualization

### What the product needs

In order of importance:
1. **Clickable edges with generous hit areas.** Edges are the content. This rules out more options than node count does.
2. Readable labels at every zoom level.
3. Incremental expansion with stable layout (existing nodes must not jump when new ones arrive).
4. Custom node looks per media type, glow, animated transitions.
5. Scale headroom to a few thousand visible nodes. The MVP shows 15 to 40 at once.

### Libraries

| Library | Rendering | Strengths | Weaknesses for this project |
|---|---|---|---|
| **Sigma.js v3 + Graphology** | WebGL, 2D | Smooth at tens of thousands of nodes; Graphology gives a clean data model plus layouts (ForceAtlas2 in a worker), communities, shortest paths; edge events supported; React bindings exist | Custom looks (glow, shaped nodes) mean writing small WebGL programs; fewer built-in layouts than Cytoscape |
| **Cytoscape.js** | Canvas | Richest built-in algorithms and layouts; CSS-like styling; edge selection is first class | Slows past roughly 10k elements; look is harder to push away from "scientific tool" |
| **D3-force + Canvas/SVG** | DIY | Total visual control; easiest glow and animation at small scale | You build hit-testing, zoom, labels and culling yourself |
| **react-force-graph (2D/3D)** | Canvas / three.js | Fastest route to something pretty, 3D included | Less control over labels and edge picking; heavier bundle; weaker on large graphs |
| **cosmos.gl / Cosmograph** | WebGL, GPU simulation | Force layout for 50k+ points on the GPU, millions rendered | Built for point clouds, not rich per-edge interaction. Its README notes the many-body force no longer works on iOS since 15.4 and fails on some Android devices |
| **Three.js / React Three Fiber** | WebGL, 3D | Anything is possible | You write a graph engine. Months, not weeks |

Sources: pkgpulse.com comparison guides (2026), github.com/cosmosgl/graph README, cosmograph.app/docs-lib/comparison (all accessed 2026-11-10).

### 2D versus 3D

Recommend **2D**.

- Clicking a thin line in 3D is hard, and edge clicking is the core interaction.
- Labels occlude each other and rotate out of legibility.
- Position in 2D can carry meaning (clusters). In 3D that meaning changes whenever the camera moves.
- Trackpads and phones handle pan and zoom well, orbit poorly.

Depth can still be suggested in 2D: a dim, blurred far layer of the whole graph behind the sharp local neighbourhood, slight parallax on pan, glow falloff. That gets the constellation feel without the usability cost. Revisit 3D only as an optional "overview" mode once the 2D product works. Use Movie Grapher for ten minutes to test this judgement yourself.

### Recommendation

**Sigma.js v3 + Graphology.** At MVP size any of the first four would work, so the choice is about where you want to be later, and Sigma is the only one that needs no rewrite if the graph grows. The cost is writing a custom node program for the glow look. Spike that in the first week (see roadmap). If it fights you, D3-force on Canvas is the fallback and is perfectly adequate for a few hundred nodes.

## B. Graph data storage

| Option | Fit |
|---|---|
| **Static JSON file** | A 150-node, 800-edge graph with explanations is well under 1 MB. Ship it with the frontend. No database, no backend, no hosting cost. |
| **PostgreSQL** (`nodes`, `edges` tables) | Handles neighbour lookups and 2 to 3 hop expansions trivially with indexed joins; recursive CTEs cover paths. Fine into the hundreds of thousands of nodes. |
| **PostgreSQL + pgvector** | Adds nearest-neighbour search for candidate generation in the same database. One system for metadata, edges and vectors. |
| **Neo4j / Memgraph / Kùzu** | Worth it when you need variable-length path queries, graph algorithms (community detection, centrality) running in the database, at a size where Postgres recursive queries hurt. |
| **Apache AGE** (Cypher inside Postgres) [P] | A middle path if you want Cypher without a second system. Less mature. |

**A dedicated graph database is not needed for the MVP, or for a good while after.** The queries are "give me this node's edges" and "expand one hop". Shortest path on a few thousand nodes can run in the browser with Graphology.

Recommendation: **JSON for the MVP; Postgres + pgvector when the pipeline needs to be incremental or the dataset passes about 1,000 works.**

## C. Data sources

### Licensing summary

| Source | Covers | Licence / terms | Commercial | Limits | Notes |
|---|---|---|---|---|---|
| **Wikidata** [P] | Everything, as identifiers and facts | CC0 | Yes | Be polite; dumps available | Use as the identity backbone (QIDs). Has influence, adaptation, movement and subject properties |
| **Wikipedia** [P] | Plot, themes, reception text | CC BY-SA 4.0 | Yes, with attribution and share-alike | API etiquette; dumps | Best free text for analysis. Derived text arguably inherits share-alike; link and attribute |
| **TMDB** | Film, TV, posters | Free with attribution, **non-commercial only**; commercial needs a written agreement | By agreement (one third-party source cites $149/month for small companies; unconfirmed) | About 40 requests/second; cache at most 6 months | **See warning below** |
| **MusicBrainz** [P] | Artists, albums | Core data CC0 | Yes; commercial users are asked to support MetaBrainz | 1 request/second, identify yourself | Cover Art Archive for sleeves, rights vary per image |
| **Open Library** [P] | Books, covers | Open data, bulk dumps | Yes | Rate limited; covers API not for bulk | Quality uneven; pair with Wikidata |
| **IGDB** | Games | Free for non-commercial use under the Twitch developer agreement | Requires a partnership agreement | 4 requests/second, 8 open | Best game metadata |
| **RAWG** | Games | Free tier is non-commercial, backlink on every page using the data | Business plan $149/month | 20,000 requests/month free | No redistribution |

Sources: themoviedb.org/api-terms-of-use (via search excerpt; the page blocks automated fetch), rawg.io/apidocs and rawg.io/tos_api, IGDB v4 announcement and api-docs.igdb.com as summarised by third parties (all 2026-11-10).

### TMDB and AI: read this before using it

TMDB's API terms list as a restriction using TMDB content "in connection with, including for training, a machine learning (ML) or artificial intelligence (AI) based Application", and classify building recommendation features that generate revenue, or training and validating AI systems on TMDB content, as commercial use. Forum threads from the last few months show developers asking whether embeddings or LLM context count; at least one was told semantic search was acceptable, others had no public answer.

For a personal, non-commercial project the commercial-licence issue mostly goes away, and posters with the required attribution may be fine. The AI clause still applies regardless, so the safe reading is: **do not put TMDB text into the embedding or LLM pipeline.** Use Wikipedia and Wikidata for anything the AI reads. Use TMDB, if at all, only for posters and IDs in a non-commercial build, with the required attribution. Ask TMDB in writing before going further. Note that Tangent and Cinnamon DB both run feel-based products on TMDB data, so some arrangement is evidently possible, but their terms are not yours.

### Recommended initial set

- **Identity and facts:** Wikidata.
- **Text for analysis:** Wikipedia summaries plus themes/reception sections, with curator notes where thin.
- **Images:** none in the first prototype. Nodes are glyphs and glows, which suits the design direction and removes the whole image-rights question. Add posters later under whichever terms then apply.
- **Later, per medium:** MusicBrainz (music), Open Library (books), IGDB or RAWG (games), TMDB (film/TV art).

For a curated set of about 120 works you can enter the metadata by hand in an afternoon. No API integration is needed to prove the idea.

## D. AI and semantic connections

Detailed design is in AI_ARCHITECTURE.md. Findings in brief:

**Can embeddings place films, books, albums and games in one space?** Yes, if you embed the right text. Tangent does it at 33k titles. The trap is embedding plot summaries: the space then clusters by plot, setting and medium, so Blade Runner 2049 lands next to other replicant stories and never next to Kid A. Embed short LLM-written descriptions of each facet (themes, mood, aesthetics, narrative shape) written in medium-neutral language, one vector per facet.

**Can LLMs extract structured characteristics?** Yes for well-known works, where the model has absorbed a great deal of criticism. Reliability drops for obscure or recent works, where it will produce confident, generic or invented analysis. Ground the prompt in source text and keep the MVP to works with substantial critical writing.

**Hybrid.** Embeddings find candidates cheaply. Shared concept nodes add a second candidate source. An LLM judges each candidate pair and writes the explanation. Metadata supplies factual edges. A human approves. Each technique does the one job it is good at.

**Multimodal.** Not needed now. Poster or screenshot embeddings could later support a "visual language" dimension, and audio embeddings a sonic one, but both bring rights questions and noisy signals. Text descriptions of visual and sonic style get you most of the way.

**Avoiding generic and hallucinated edges.** Three checks: a specificity test (would this sentence fit fifty other pairs?), a grounding test (does each claim in the explanation trace to the two facet profiles?), and human review. Store provenance on every edge.

**Models and cost.** Any current general-purpose LLM and any current text embedding model is adequate; the differences are small next to prompt and rubric quality. At 120 works the whole pipeline costs a few dollars at most. Costs at scale are worked through in AI_ARCHITECTURE.md.

## E. Relationship generation

| Strategy | Cost | Latency | Quality control | Verdict |
|---|---|---|---|---|
| Precomputed batch | Paid once per work, predictable | None at runtime | Full: review before publish | **Use this** |
| On demand | Unbounded, scales with clicks | Seconds per click | None; results differ per call | Avoid for the core graph |
| Continuous enrichment | Small recurring | None | Needs review queue | Later, when new works arrive |
| AI suggests, human approves | AI cost plus reviewer time | None | Highest | **Use this** for the MVP |
| User contributed | Free, needs moderation | None | Variable; cold-start problem | Later. MIM shows it can work with public moderation |

On-demand generation has one good use later: an "explain how these two connect" button for pairs with no stored edge, clearly labelled as generated live and never saved without review.

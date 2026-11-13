# Scaling and Publishing Phase

_2026-11-13. Direction for the phase after the personal project, when publishing becomes the goal. Not a milestone: nothing here is built until that phase is planned in the roadmap, except the first factual edges (Milestone 3 step 6). Measurements come from `pipeline/similarity-check.ts` and `pipeline/wikidata-links.ts` on the 121 works of Milestone 2._

## Goal and what changes

Grow from about 120 works towards 100,000, with AI as one source of edges among several rather than the whole product. The personal-project rules (no budget, no backend, every edge reviewed by you) stop applying in this phase:

| Rule now | In this phase |
|---|---|
| Model calls on your Claude plan, capped | Its own model budget: API key, batch processing, the cheapest model that holds quality |
| No backend, database or accounts | A backend and a database (see Backend and data) |
| Only reviewed edges ship | Spot-checked samples. Unreviewed AI edges ship labelled as unreviewed |
| Small and dense | Still the goal per neighbourhood, at a much larger catalogue |

## Why AI alone does not scale

Not cost: at 100k works, profiles and judging come to about 7 billion tokens (1 profile call of ~13.6k tokens per work, ~7.5 judge calls of ~7.5k tokens per work), a one-off build cost for a funded product. The limit is trust. Nobody can check 750k AI opinions, a few percent confidently wrong is tens of thousands of bad edges, and at volume the explanations converge on one voice.

## Edge sources and their roles

Every source keeps its own provenance on screen (`factual`, `ai_inferred`, `curated`, `community`).

| Source | Role | Measured on 121 works |
|---|---|---|
| **Wikidata** | Adaptations, documented influence (on works and on creators) | Thin: "influenced by" on 4% of works. About 30 useful links (5 direct, 24 through creators); 21 of them were pairs embeddings never surfaced |
| **Wikipedia prose** | The main factual source: influences, homages, references, legacy | 164 pairs named across articles, 95 with influence wording nearby, 58 never judged |
| **MusicBrainz** | Samples, covers, remixes (CC0) | Not measured |
| **AI judge** | Links documentation never states: mood, shared questions, cross-medium surprises | 519 accepted of 1,315 judged |
| **Curators** | Showcase areas and guided trails; few, best quality, set the tone | |
| **Community** | Suggested edges, votes, flags | |
| **Behaviour** | Which edges people follow: followed edges rise, unvisited ones fade | |

Not usable for a product: TV Tropes (non-commercial licence), WhoSampled (proprietary), Letterboxd, Goodreads, RateYourMusic (no open API, terms forbid scraping). TMDB stays out of anything the AI reads (TECH_RESEARCH.md).

## Factual edges reduce the judge budget

Decided 2026-11-13: a work's documented links lower how many of its pairs are judged, down to a minimum that always stays judged. Works with no documented links, most of the long tail, keep the full budget. Distant picks always stay judged: surprising cross-medium links are almost never documented. The minimum, and how many judged edges each factual one replaces, are open (decided on a small test batch).

Mixed provenance also makes browsing richer: from a dark, moody book by mood to a horror film, then by documented inspiration to the horror game that inspired it.

## Pipeline changes

A first version of items 1 to 3, on the 121 works, is built in Milestone 3 step 6 (decided 2026-11-13), so this phase starts from a measured result.

1. **Ingest the whole article with its links.** Today ingest keeps plain text and skips Production and Development, which is where influences are usually written. Keeping link targets resolves "Twin Peaks" in a sentence to its Wikidata ID, with no name matching.
2. **Filter sentences locally, without AI.** Keep sentences with an influence cue (influenced, inspired, homage, cited, alludes, reference, legacy and similar) and a link to a work or creator, plus one neighbouring sentence for context. Measured: the cue filter alone keeps 7% of the text, about 200 words per work (median 4 sentences; some works have none).
3. **One small extraction call per work** (about 1k tokens instead of ~12k) confirms which sentences are real influence claims. Its output becomes `factual` edges with the sentence as a quote and a source link. It can also be folded into the profile call.
4. **Tuned candidates for the judge.** Embeddings choose candidates and cannot replace the judge (AI_ARCHITECTURE.md Step 4): cut aesthetic triggers, keep distant picks, rank by mean facet similarity.
5. **Approximate nearest-neighbour index** for candidate search once all-pairs similarity is too slow. Still a local file built offline.
6. **Concept hierarchy.** Merging concepts by hand stops working past a few thousand works.
7. **Judge on demand.** Judge a pair the first time someone opens it, then cache the result. Cost follows attention, not catalogue size.

## Backend and data

Browsing never needs a login. Writes never touch the live graph directly: contributions go into the database, approved ones are pulled into the next pipeline run. Votes and flags can count live.

| Feature | What it takes |
|---|---|
| Login | Sign-in through existing accounts (Google, GitHub, Apple). No passwords of our own |
| Opinions on edges | Votes ("true?", "interesting?"), flags (wrong, spoiler) |
| Suggesting edges | Two works plus an explanation, into a moderation queue |
| Adding works | A Wikidata ID; the pipeline ingests, profiles and judges it. Per-user limits, because it costs model calls |
| Moderation | A queue for you and trusted curators to approve, edit or reject |

**Data moves to a database after stage 1** (decided 2026-11-13). Up to about 1,000 works the app keeps loading one `graph.json` (0.24 MB compressed at 121 works, growing linearly because edges are capped per work). The move happens together with the backend, at about 1,000 works or the start of publishing, whichever comes first. From then on the pipeline writes to the database and an API serves neighbourhoods from it, with CDN caching in front so most clicks never reach the database. One storage model serves the pipeline, the graph and the community data. Reads then depend on the server being up.

**Stack: TypeScript on Node, with Postgres** (decided 2026-11-13). A small framework (Hono or Fastify). Chosen over .NET, which you know better, because the backend then shares node and edge types with the pipeline and frontend, and can call the pipeline code directly when a user adds a work. Where it runs (Cloudflare or the home server) is open.

## Open decisions

- **Creators and studios as nodes.** "This studio makes a lot of good horror games" makes them places to walk to. Today they are side-panel facts so the graph does not become a metadata graph. Middle way: a creator section in the panel listing their other works in the graph.
- **Judge minimum and factual swap rate** (see above).
- **Hosting for the backend:** Cloudflare, or the home server behind the existing reverse proxy.
- **Review at scale:** sample size and who reviews.
- **Model budget** and model choice.
- **GDPR:** privacy policy, data deletion, storing as little as possible.
- **Licences** for every new source before it feeds anything public.

## Costs that are not code

Moderation time (probably the largest for one person; trusted contributors who can approve help), spam and abuse handling, and GDPR obligations once there are accounts.

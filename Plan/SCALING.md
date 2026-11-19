# Scaling and Publishing Phase

_2026-11-19. Direction for the phase after the personal project, when publishing becomes the goal. Not a milestone: nothing here is built until that phase is planned in the roadmap, except the first factual edges (Milestone 3 step 6). Measurements come from `pipeline/similarity-check.ts` and `pipeline/wikidata-links.ts` on the 121 works of Milestone 2._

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
7. **Judge on demand.** Judge a pair the first time someone opens it, then cache the result. Cost follows attention, not catalogue size. Live mode (below) is the first version of this.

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

## Live mode

Added 2026-11-19. Derive is also a portfolio piece for AI engineering, and a static site that reads `graph.json` hides the pipeline that makes it. Live mode runs that same pipeline on request, so the site shows one pipeline serving two modes: offline batch for the reviewed core, online for exploration around it.

| Feature | What happens | Model calls (measured averages, Sonnet 5.5) |
|---|---|---|
| **Connect two works** | A visitor picks two works in the graph. Their profiles already exist, so the backend runs the judge on the pair and streams the verdict and explanation, including an honest "no real connection" | 1 judge call: ~7.1k input, ~0.8k output tokens |
| **Add a work** | A visitor names a work that is not in the graph. Ingest from Wikidata and Wikipedia, profile it, embed its facets, pick candidates against the existing works, judge them | 1 profile call (~11.6k in, ~1.7k out) plus ~8 judge calls: ~70k tokens |
| **How this edge was made** (no backend) | The edge panel shows the facets that matched, the candidate score, the judge's reasoning and the prompt version; a pipeline page shows the stages with real counts, including rejected pairs | None: the data is already in the pipeline's files |

Rules:

- **Provenance `live`, shown as "live AI, unreviewed".** Live edges never enter `graph.json` on their own. One worth keeping goes through the normal pipeline and review.
- **Cached once per pair or work.** The same request a second time costs nothing.
- **Limited daily runs.** A global daily budget of runs per feature (for example 20 connects and 3 adds), counted on the server. When it is used up the feature says so until the next day. A monthly spend limit set on the API key backs it up.
- **Its own API key**, never the Claude plan. Prompts and schemas are shared with the pipeline; only the transport changes (`pipeline/lib/llm.ts` gets an API path next to `claude -p`).
- **Same model as the offline judge** to start, so live and reviewed edges are comparable. Haiku 5.5 is about 20× cheaper per token; test it on the existing judged pairs before switching.

Cost at list prices (Sonnet 5.5, $2 / $10 per million tokens, 2026-11): about $0.02 per connect and $0.20 per add. The example daily budget caps spend at about $1 a day; real traffic for a portfolio link is far below that.

**Hosting: Cloudflare Workers** (recommended 2026-11-19). The site is already on Cloudflare Pages, so a Worker sits on the same domain with no CORS. The free plan covers it: 100,000 requests a day, D1 (5 GB, 100k row writes a day) for the cache and the daily counters, and Workers AI, which serves the same embedding model the pipeline uses (`bge-small-en-v1.5`) inside its free 10,000 neurons a day. The free plan's 10 ms CPU limit per request is the one risk (waiting on the model does not count, but scoring candidates against every work's vectors does); the paid plan ($5 a month, 30 s CPU) removes it. The home server is the fallback: free, but its uptime becomes the demo's uptime. This is the first piece of the backend in Backend and data, so its stack (TypeScript, Hono) applies; D1 stands in for Postgres until the database move.

Open: whether live mode comes before publishing (as a milestone after Milestone 3) or as part of it.

## Open decisions

- **Creators and studios as nodes.** "This studio makes a lot of good horror games" makes them places to walk to. Today they are side-panel facts so the graph does not become a metadata graph. Middle way: a creator section in the panel listing their other works in the graph.
- **Judge minimum and factual swap rate** (see above).
- **Hosting for the backend:** Cloudflare, or the home server behind the existing reverse proxy. Live mode starts on Cloudflare Workers (see Live mode); the full backend with Postgres is still open.
- **Review at scale:** sample size and who reviews.
- **Model budget** and model choice.
- **GDPR:** privacy policy, data deletion, storing as little as possible.
- **Licences** for every new source before it feeds anything public.

## Costs that are not code

Moderation time (probably the largest for one person; trusted contributors who can approve help), spam and abuse handling, and GDPR obligations once there are accounts.

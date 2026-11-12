# Architecture

_2026-11-12_

## Recommended for the MVP: no backend

_Updated for a personal side project on free static hosting._

The graph is small, read-only and built ahead of time. So the system is an offline pipeline that writes a file, and a static site that reads it.

```mermaid
flowchart LR
  subgraph Offline["Offline pipeline (run on your machine)"]
    A[works.yaml<br/>curated list + QIDs] --> B[Ingest<br/>Wikidata + Wikipedia]
    B --> C[Facet profiles<br/>LLM]
    C --> D[Concept clustering<br/>embeddings + LLM + human]
    C --> E[Facet embeddings]
    D --> F[Candidate pairs]
    E --> F
    F --> G[Pair judge<br/>LLM]
    G --> H[Filters]
    H --> I[Review sheet<br/>human approve/edit]
    I --> J[graph.json]
  end
  subgraph Site["Static site"]
    J --> K[React + Sigma.js<br/>Graphology in memory]
  end
  K --> U((Browser))
```

| Layer | Choice | Why |
|---|---|---|
| Frontend | React + TypeScript, built with Vite | A single-page canvas app has no need for server rendering. Plain and fast |
| Graph rendering | Sigma.js v3 + Graphology | WebGL 2D, edge events, layout and path algorithms included, scales later |
| Layout | ForceAtlas2 for the background field; the focus neighbourhood reuses those positions, with new nodes animating out from the clicked one. Milestone 1 runs ForceAtlas2 in the browser on load; precompute it offline if load time ever suffers | Stable positions, no jitter, no live simulation |
| State | URL for the trail; in-memory for everything else | Shareable trails for free |
| Data | One `graph.json` (well under 1 MB) | No database to run |
| Pipeline | TypeScript scripts run with Node, one folder of JSON files per step | Same language as the frontend, so types for nodes and edges are shared. Each step is re-runnable and diffable in git |
| Pipeline storage | Files, or SQLite if joins get awkward | A vector database is unnecessary at 500 vectors; brute-force cosine in memory takes milliseconds |
| LLM | Claude via the Claude Code CLI (`claude -p`, structured output with `--json-schema`), one fresh context per call | Uses your existing Claude plan, so no API key or API bill. Prompt and rubric matter more than vendor |
| Embeddings | A small open model run locally on CPU (for example via transformers.js in Node) | About 500 vectors; no GPU or API cost needed |
| Review tool | A spreadsheet or CSV round-trip | Do not build an admin UI yet |
| Hosting | For now: Cloudflare Pages, free tier. `npm run deploy` uploads `web/dist` with Wrangler (no repo connection, no login in front). Later: your home server behind your existing reverse proxy (Caddy or nginx) | Cloudflare is free, HTTPS, works on phones and keeps the repo private (GitHub Pages needs a public repo or a paid plan). The site is plain static files, so moving to the home server is a copy of `web/dist` |
| External data | Wikidata and Wikipedia only | Clean licensing; no TMDB content in the AI path |

Running cost: a domain, about €10 to €15 a year. Build cost: none in euros. Model calls run through the Claude Code CLI on your Claude plan (see AI_ARCHITECTURE.md).

## Day-one rules

- Every node and edge gets a **stable ID**. Works also store their **Wikidata QID**.
- Shape `graph.json` like the future tables: a `nodes` list and an `edges` list, each edge with dimension, explanation, provenance and source. Migrating to Postgres later is then just loading the file.
- Version the prompts and store the prompt version on each edge.

## When the MVP outgrows this

You add a backend and database only when one of these happens:

- **Users can write:** saved trails, accounts, suggested connections, votes.
- **The dataset passes about 1,000 works,** so the client should fetch one neighbourhood at a time.
- **New works arrive continuously,** and you want an incremental pipeline and review queue.

The plan then is PostgreSQL + pgvector and a small API (ASP.NET Core minimal API fits your background), as one more container on the home server. No graph database.

```mermaid
flowchart TB
  U((Browser)) --> FE[React + Sigma.js]
  FE -->|GET /nodes/:id/neighbourhood<br/>GET /edges/:id<br/>GET /search| API[API service]
  API --> PG[(PostgreSQL<br/>nodes, edges, trails, users<br/>+ pgvector)]
  subgraph Jobs["Background jobs"]
    Q[Job queue] --> W1[Ingest]
    W1 --> W2[Profile + embed]
    W2 --> W3[Candidates via pgvector]
    W3 --> W4[Judge + filter]
    W4 --> RQ[Review queue]
  end
  RQ --> ADM[Review UI]
  ADM --> PG
  W2 --> PG
  W4 --> PG
  EXT[Wikidata / Wikipedia / MusicBrainz / Open Library / IGDB] --> W1
  LLM[LLM + embedding APIs] --- W2
  LLM --- W4
```

| Layer | Choice | Why |
|---|---|---|
| Database | PostgreSQL + pgvector | One system for nodes, edges, vectors and users. Neighbour queries are indexed joins |
| API | A small REST service in the stack you know best (ASP.NET Core minimal APIs or Node both fit) | Three or four read endpoints; no framework decisions worth agonising over |
| Jobs | A queue table in Postgres, or the platform's built-in scheduler | Avoid a message broker until volume demands it |
| Client data | Fetch neighbourhood on demand, cache in Graphology | The browser never holds the whole graph |
| Background field | Precomputed coordinates served as a compact binary or tiled by zoom | Keeps the "universe" backdrop cheap |
| Hosting | One small VM or a managed Postgres plus a container | Still one box |

## Alternative: graph database and 3D

**Neo4j (or Memgraph) + React Three Fiber.**

Prefer it when:
- Path queries and graph algorithms become product features: "how are these two works connected in at most five hops through mood edges only", community detection driving the layout, centrality driving node size, all computed server-side over hundreds of thousands of nodes.
- User testing shows people want a spatial, flythrough overview and tolerate the edge-picking cost, or the product pivots toward spectacle (installations, large displays).

Costs: a second datastore to keep in sync with users and vectors (or moving those into Neo4j too), Cypher to learn, and a custom 3D graph engine to write and maintain. For the MVP this is weeks of work that test nothing about whether the connections are any good.

## Deliberately absent

- Vector database product. pgvector, or an array in memory, is enough.
- Graph database. See above.
- LLM calls at request time. Everything is precomputed.
- Agent frameworks or orchestration libraries. The pipeline is six scripts.
- Authentication. Nothing to protect yet.
- Kubernetes, message brokers, microservices.

## Data flow for one click

```mermaid
sequenceDiagram
  participant U as User
  participant S as Sigma canvas
  participant G as Graphology (in memory)
  participant P as Side panel
  U->>S: click node "SOMA"
  S->>G: neighbours("SOMA"), filtered by active dimensions
  G-->>S: 9 edges, 9 nodes
  S->>S: pin existing nodes, animate new ones outward
  S->>P: node + grouped edges with explanations
  S->>U: update URL trail (?t=br2049,manufactured-identity,soma)
```

In the MVP every step is local to the browser. In the service architecture the second step becomes one API call.

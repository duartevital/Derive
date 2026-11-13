# MVP Specification

_2026-11-13_

## Goal

Prove one thing: a stranger can open the site, click around for five minutes, and come away having found a connection they consider both true and new to them.

## Scope

_Personal side project: static site (Cloudflare Pages for now, self-hosted later), no budget beyond a domain._

**In:** a read-only web app with one pre-built graph, node and edge panels, dimension filter, random start, shareable trail via URL.

**Out:** accounts, saving, contributions, voting, personalisation, search beyond a simple title filter, images, mobile layout polish, 3D, any server.

## Dataset

About **120 works and 40 concepts**, hand-picked, then grown in batches of about 30 works into the same neighbourhoods, up to a ceiling of 1,000 works (see `IMPLEMENTATION_ROADMAP.md` → "More works").

| Medium | Count | Why this many |
|---|---|---|
| Film and TV | 40 | Best-documented, easiest to analyse |
| Books | 30 | Strong thematic writing available |
| Games | 25 | Makes cross-media feel real; fewer have deep critical text |
| Albums | 25 | Hardest medium for text-based analysis; keep to well-reviewed records |

Selection rules:
- Build **four or five neighbourhoods** of 20 to 30 works each, not a random spread. Suggested: existential science fiction and cyberpunk; the uncanny and folk horror; memory, nostalgia and melancholy; dream logic and surrealism; systems, bureaucracy and absurdity.
- Every neighbourhood contains all four media.
- Include a dozen deliberate **bridge works** that belong to two neighbourhoods.
- Only works with a substantial Wikipedia article including themes or reception sections.
- A random hundred works gives a sparse, dull graph. Density is a design decision.

Per work: title, year, medium, creators, Wikidata QID, one-paragraph description written for this project, facet profile (see AI_ARCHITECTURE.md).

## Data model

```
Node
  id            string
  kind          work | concept
  medium        film | tv | book | album | game        (works only)
  concept_type  theme | mood | aesthetic | question | movement   (concepts only)
  title         string
  year          int?
  creators      string[]
  description   string
  facets        object      (works only)
  wikidata_qid  string?
  links         {wikipedia?, ...}

Edge
  id            string
  source, target  node ids
  dimension     see table below
  explanation   string, max ~40 words
  strength      0..1
  surprise      1..5
  provenance    factual | ai_inferred | curated | community
  source_ref    string      (Wikidata statement, URL, or model+prompt version)
  reviewed      bool
  spoiler       bool        (the link rests on an ending, twist or late reveal; shown behind a click)
```

Multiple edges between the same two nodes are allowed, one per dimension.

`graph.json` mirrors the future database tables: a `nodes` list and an `edges` list, stable IDs on both, Wikidata QID on works. Moving to Postgres later is just loading the file.

### Edge dimensions

| Dimension | Between | Provenance usually | Example |
|---|---|---|---|
| `embodies` | work → concept | ai_inferred / curated | SOMA embodies *Manufactured identity* |
| `theme` | work ↔ work | ai_inferred | Shared underlying subject |
| `question` | work ↔ work | ai_inferred | Asks the same philosophical question |
| `mood` | work ↔ work | ai_inferred | Feels alike |
| `aesthetic` | work ↔ work | ai_inferred | Looks or sounds alike |
| `narrative` | work ↔ work | ai_inferred | Told in a similar way |
| `adapted_from` | work → work | factual | Film from novel |
| `influenced_by` | work → work | factual, cited | Documented influence only |
| `related_concept` | concept ↔ concept | curated | *Unreliable memory* ↔ *Nostalgia* |

Creators are metadata on the work in the MVP, not nodes. Adding them as nodes pulls the graph back toward the metadata structure the brief wants to avoid.

## Interface

```
+----------------------------------------------------------+---------------+
| [title filter]  [dimension chips]  [random]              |               |
|                                                          |   Side panel  |
|                                                          |   (node or    |
|                  Graph canvas                            |    edge)      |
|                                                          |               |
|                                                          |               |
+----------------------------------------------------------+---------------+
| Trail: Blade Runner 2049 › Manufactured identity › SOMA › ...  [copy link] |
+--------------------------------------------------------------------------+
```

### Graph canvas
- Dark background. The full graph sits behind as a dim, non-interactive field so the user senses scale.
- The **focus neighbourhood** is sharp and interactive: the selected node and its neighbours, plus the previous selection and its neighbours, drawn quieter. Anything older fades back into the dim field; the trail bar keeps the history. Cap at about 40 visible interactive nodes.
- Works: one glyph shape per medium, one hue per medium. Concepts: smaller, ring-shaped, neutral colour, label always shown.
- Edges: hue by dimension; solid for factual, fine dashed for AI-inferred; width by strength. Hit area at least 10 px wide regardless of drawn width.
- Layout: force-directed, existing nodes pinned when new ones arrive, new ones animate out from the clicked node.

### Node panel
Title, year, medium, creators, description. Then connections grouped by dimension, each a row: other node, explanation, provenance mark. Hovering a row highlights the edge. Clicking it travels there. A "more distant" section holds the high-surprise edges.

### Edge panel
Both endpoints, dimension, explanation in large type (behind a "reveal" click when the edge is marked `spoiler`), strength, provenance with source. If other edges exist between the same pair, list them as "also connected by". Link out to sources.

### Controls
- **Dimension chips:** toggle which edge dimensions are visible. One tap to see only mood connections.
- **Random:** jump to a random work.
- **Title filter:** type to find a starting node. Not a search product.
- **Trail bar:** breadcrumb of visited nodes. The trail is encoded in the URL, so copying the link shares the journey. No accounts needed.

## User journeys

1. **Start from something known.** Land on a pre-selected node with its neighbourhood open (never an empty canvas, never the hairball). Type a title or click a visible node. Read two or three explanations. Follow one.
2. **Cross a medium.** From a film, follow a `mood` edge to an album. The panel explains why. Follow the album's concept to a game.
3. **Inspect a line.** Click an edge between two visible nodes. Read why. See there is a second edge on a different dimension.
4. **Filter.** Turn off everything except `aesthetic`. The neighbourhood rearranges into what looks and sounds alike.
5. **Share.** Copy the trail link. The recipient opens the same path, highlighted, and can branch off it.

## Example journey

Blade Runner 2049 → *(question: does a copied self count?)* → SOMA → *(embodies)* → **Manufactured identity** → *(embodies)* → Never Let Me Go → *(narrative: a narrator slowly seeing the shape of their life)* → The Remains of the Day → *(mood: restraint as heartbreak)* → Talk Talk, *Spirit of Eden*

Six hops, four media, from a science fiction blockbuster to a 1988 album, every step explained.

## Success criteria

Tested with 3 to 5 friends who have not seen it before (ten strangers is the stricter version, if you ever want it):
- Median session reaches **6 or more nodes** without prompting.
- Most can name a connection they found interesting and had not thought of.
- When shown 10 random edges, people rate at least **70%** as "true and specific".
- Almost nobody reports being lost or overwhelmed.

If the edge rating fails, fix the pipeline. If session depth fails, fix the interface. If both pass and nobody wants to come back, that is a product question for the next phase, not an MVP failure.

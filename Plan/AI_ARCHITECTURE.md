# AI Architecture

_2026-11-13_

## The idea in brief

Do not ask a model "what is similar to Blade Runner 2049?". That produces the same list every recommender gives. Instead:

1. Describe each work along fixed **facets**, in language that does not mention its medium.
2. Find **candidate pairs** cheaply with embeddings and shared concepts.
3. Have an LLM **judge each pair** on one facet at a time and write a specific explanation, or reject it.
4. Have a **human approve**.
5. Store everything with **provenance**.

## What does which job

| Task | Tool | Why |
|---|---|---|
| Identity, creators, year, adaptations, documented influence | Existing metadata (Wikidata) | Facts should not be generated |
| Facet profile of a work | LLM, grounded in source text | Needs interpretation |
| Concept extraction and normalisation | LLM, then embedding clustering, then human merge | "Alienation", "isolation", "estrangement" must become one node or stay deliberately separate |
| Candidate pairs | Embeddings (k-nearest per facet) + shared concept lookup | Cheap way to avoid judging all n² pairs |
| Accept/reject and explanation | LLM with rubric | Needs reasoning about two specific works |
| Generic-explanation filter | Embedding similarity between explanations + simple rules | Ordinary algorithm; catches boilerplate |
| Strength score | Formula combining facet similarity, judge score, reviewer flag | No model needed |
| Layout, clusters, paths | Graph algorithms (ForceAtlas2, Louvain, BFS) | Standard |
| Final approval | Human | The quality bar is the product |

## Pipeline

### Step 0: Ingest

Input: a title and a Wikidata QID. Fetch label, type, year, creators and any `based on` / `influenced by` / `movement` statements. Fetch the Wikipedia lead plus sections on plot, themes, style, composition, reception. Store raw text with its URL and retrieval date.

### Step 1: Facet profile (LLM, one call per work)

Prompt the model with the source text and ask for structured output:

```json
{
  "themes":        [{"label": "...", "note": "one sentence, specific to this work"}],
  "questions":     ["the philosophical question it keeps asking"],
  "mood":          [{"label": "...", "note": "..."}],
  "aesthetic":     "2-3 sentences on look/sound/texture, medium-neutral",
  "narrative":     "2-3 sentences on structure and pacing",
  "world":         "1-2 sentences, or null",
  "symbols":       ["recurring images or motifs"],
  "confidence":    "high | medium | low",
  "unsupported":   ["claims not backed by the provided text"]
}
```

Rules in the prompt:
- Write as if the reader does not know whether this is a film, book, album or game. No "cinematography", "prose", "gameplay", "track".
- Every item must be specific enough to be wrong. "Explores the human condition" is rejected.
- List anything drawn from general knowledge rather than the supplied text under `unsupported`.

Works that come back `low` confidence go to a human or leave the dataset.

### Step 2: Concepts

Collect all theme, mood, question and symbol labels across works. Embed them, cluster, and have the LLM propose a canonical name and one-line definition per cluster. A human merges and prunes. Target about one concept per three works; fewer makes hubs that connect everything, more makes orphans.

Each surviving concept becomes a node. Each work gets `embodies` edges to its concepts, carrying the per-work note from Step 1 as the explanation.

Cap hub size. A concept linked to more than roughly 15% of works ("identity", "loss") says nothing; split it ("identity as manufactured", "identity lost to memory").

### Step 3: Embeddings

One vector per facet per work: themes+questions, mood, aesthetic, narrative. Four vectors, not one. This is what makes "filter by dimension" possible and stops plot from dominating.

### Step 4: Candidate pairs

For each work, per facet, take the top 3 nearest works, plus works sharing a concept, plus one deliberately distant pick: high similarity on one facet and low on the rest, different medium. That last pick is where the surprising edges come from. One work can be the distant pick of at most 4 others (more-works-7.md D5: a work with generic moods and specific themes otherwise wins the gap against almost everything). Deduplicate and keep at most 8 per work (measured best in Milestone 2 step 12).

Embeddings choose candidates; they cannot replace the judge (`pipeline/similarity-check.ts`, 2026-11-13, measured against the judge's verdicts). On all 406 pairs of Milestone 0's 29 works, similarity gives some signal (AUC 0.71; bottom fifth 14% accepted, top fifth 60%), but each work's closest works are accepted only 52% of the time, the same at top 1 as at top 8. Within the candidates the signal nearly vanishes (AUC 0.57), similarity does not track surprise (r = −0.07), and the best-matching facet sentences make poor explanations (often surface coincidences the judge rejected).

Acceptance by trigger over the 909 Milestone 2 candidates, to use when scaling the candidate set:

| Trigger | Candidates | Accepted | Mean surprise of accepts |
|---|---|---|---|
| themes | 146 | 56% | 3.0 |
| concept | 147 | 56% | 3.0 |
| mood | 252 | 44% | 2.9 |
| narrative | 153 | 32% | 3.0 |
| aesthetic | 110 | 27% | 2.9 |
| distant | 101 | 14% | 3.9 (12 of 14 at 4+) |

Aesthetic triggers are the cheapest to cut. Distant picks are rarely accepted but give the most surprising edges, which is their job. Ranking by mean facet similarity beats the best single facet (AUC 0.64 vs 0.57).

### Step 5: Pair judge (LLM, one call per candidate)

Input: both facet profiles and any documented links. The facet that triggered the candidate is stored with the judgement but not shown, so the judge picks the dimension itself. Output:

```json
{
  "verdict": "accept | reject",
  "dimension": "theme | mood | aesthetic | narrative | question",
  "explanation": "max 3 sentences and 40 words, names the concrete element in each work",
  "specificity": 1-5,
  "surprise": 1-5,
  "would_a_critic_object": "short note or null",
  "spoiler": "true only if the link cannot be stated without an ending, twist or late reveal"
}
```

Rubric given to the model:
- Reject if the explanation would still be true with either work swapped for another from the same genre.
- Reject if the link is only shared genre, setting or era.
- The explanation must mention one concrete element from each work: a premise, setup, situation, character trait, image, sound or structural choice.
- No spoilers: no endings, twists, deaths of major characters or late reveals. If the link only exists through one, accept it if it earns it, keep the wording vague and set `spoiler`.
- Name the anchor in each work: a character by name and trait, a place by its name, an object or sound by the thing itself. Never "one … the other" or a role where a name exists. Names may come from the model's knowledge of the work's setup; the idea comes from the profiles.
- State the link and stop; no qualifying it. Plain style: no semicolons, dashes, ", and" between clauses, lists of three, or "Both"/"Each" openings. Checked in code as well.
- A `question` edge opens with the shared question itself, asked as a question.
- Prefer rejecting. An expected acceptance rate of 20 to 35% is healthy.

Use a different model, or at least a fresh context, from Step 1 so the judge is not grading its own writing. There is no `world` dimension: a shared setting alone is a reject, and a specific world link is written as a theme or aesthetic edge.

### Step 6: Automatic filters

- Drop accepted edges with specificity under 3.
- Embed all explanations; if one is near-identical to many others, it is boilerplate. Drop or flag.
- Check that proper nouns in the explanation appear in the facet profiles or source text. If not, flag as possible hallucination.
- Cap edges per node: at most 10 work-to-work edges, strongest first, with the first 2 slots kept for edges across medium (Milestone 2, D12).

### Step 7: Human review

A table: pair, dimension, explanation, approve / edit / reject. At 120 works expect 600 to 900 edges to review, a few evenings. Edited edges become `provenance: curated`. Rejections with a reason feed back into the prompt as counter-examples.

### Step 8: Publish

Strength = weighted mix of facet similarity, judge specificity and a reviewer boost. Export nodes and edges to JSON (MVP) or tables (later).

## Provenance model

Every edge carries:

| Field | Example |
|---|---|
| `provenance` | `factual`, `ai_inferred`, `curated`, `community` |
| `source` | Wikidata statement ID or URL; or model name + prompt version |
| `reviewed_by`, `reviewed_at` | null if unreviewed |
| `evidence` | the two facet excerpts the judge relied on |

The UI draws these differently: solid line for factual, fine dashed for AI-inferred, a small mark for curated. Only reviewed edges go public (Milestone 4); until then the app shows unreviewed AI verdicts, marked as such; the `ai_inferred` label still tells the user a model proposed it.

## Worked example: Blade Runner 2049

**Step 0.** QID Q21500755. Wikidata gives: film, 2017, director Denis Villeneuve, sequel to Blade Runner, which is `based on` Do Androids Dream of Electric Sheep?. These become `factual` edges at no AI cost. Wikipedia supplies plot, themes and reception sections.

**Step 1.** Profile (abridged):
- themes: *manufactured memory as the basis of selfhood*; *the wish to have been born rather than made*; *obedience that erodes*
- questions: *if a memory feels real, does it matter whose it was?*
- mood: *vast loneliness*; *muted, slow dread*; *tenderness with nowhere to go*
- aesthetic: *monumental emptiness; fog, sodium orange and cold grey; low sustained tones more felt than heard; long stillness broken by brief violence*
- narrative: *a detective story that turns inward; the reveal demotes the protagonist rather than elevating him*

**Step 2.** Concepts: *Manufactured identity*, *Unreliable memory*, *Monumental desolation*, *Artificial companionship*, *The chosen one who isn't*.

**Step 4.** Candidates include, by facet:
- themes → Ghost in the Shell, SOMA, Never Let Me Go, Neuromancer
- mood → Solaris, Kid A, Disintegration Loops, Shadow of the Colossus
- aesthetic → Dune, Stalker, Disco Elysium
- narrative → The Remains of the Day (distant pick: duty-bound narrator slowly realising his life was built on a false premise)

**Step 5.** Sample verdicts:

| Pair | Verdict | Dimension | Explanation |
|---|---|---|---|
| ↔ SOMA | accept | question | Both protagonists learn they are copies and must decide whether that makes their fear and hope less real. Neither story lets them off with a comforting answer. |
| ↔ Kid A | accept | mood | The same cold: human voices processed until they sound far away, warmth present only as something remembered. K's flat affect and Yorke's buried vocals are doing the same job. |
| ↔ Never Let Me Go | accept | theme | Made people who accept their purpose almost to the end. The horror in both is quiet compliance, not rebellion. |
| ↔ The Remains of the Day | accept, surprise 5 | narrative | A servant defined by duty discovers too late that the story he told himself about his own significance was wrong. |
| ↔ Dune | reject | aesthetic | Shared director and scale. The link is authorship and budget, not a distinct shared idea. (Kept as a `factual` same-director fact in the panel.) |
| ↔ Neuromancer | reject as interpretive, keep as factual | — | Genre lineage (cyberpunk) is real but generic. Represent it by both works embodying the *Cyberpunk* movement node. |

**Result.** Blade Runner 2049 ships with about 5 concept edges, 6 to 8 interpretive edges across four media, and 2 factual edges.

Note what happened to two of the brief's own examples: Dune and Neuromancer did not survive as interpretive edges. That is the rubric working. If everything plausible is accepted the graph becomes a recommender with lines.

## Cost and usage (your setup)

Model calls run through the Claude Code CLI (`claude -p`) on your company-paid Claude plan, not a paid API key. There is no euro budget. The real constraint is the plan's usage limits, because the same plan covers your day job. Keep every call small and the runs capped.

- **Embeddings:** free. A small open model on your server's CPU handles about 500 vectors easily.
- **Profile calls:** about 120 for the full dataset. Structured extraction from supplied text.
- **Judge calls:** about 20 per work, so around 2,400. This step dominates usage and quality. Inputs are two short profiles, not source text. Milestone 0 uses Sonnet for both profiles and judge (fresh context per call): Haiku broke the profile rules in a dry run, and judging is where taste matters.
- **Local model option:** free, but small local models tend to accept generic connections, and the judge step is where taste matters. Try it on the milestone 0 spreadsheet and compare pass rates before trusting it.
- **Keep calls minimal and capped:** no tools, MCP servers, skills or hooks; one call at a time with a pause; a per-run call cap (`MAX_RUN_CALLS`); stop on the first error or usage limit; cache every result so a stopped run resumes for free. Log tokens per call. Run big batches outside working hours.

Adding one work later costs one profile call plus about 20 judge calls. Old works are not reprocessed, unless you change the facet schema or prompts, which means re-running everything. That's another reason to keep the first dataset small.

Human review is the real limit. Log minutes per edge. At 120 works, 600 to 900 edges is a few evenings.

## Known weaknesses

- **Canon bias.** Models know the Anglophone canon far better than anything else. Connections for less-documented works will be thinner and more generic.
- **Music.** Albums without lyrics or narrative depend on critics' language, which is metaphor-heavy. Expect lower precision on album edges and review them more carefully.
- **Consensus flattening.** The model reproduces received critical opinion. Truly idiosyncratic connections will come from the curator, which is an argument for keeping a human voice in the product.
- **No ground truth.** "Is this connection good?" has no dataset. Build a small rated set early (see roadmap, milestone 0) and use it to compare prompt versions.

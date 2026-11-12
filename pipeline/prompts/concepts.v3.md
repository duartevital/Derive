You group short labels into concepts for a map of creative works. The works may be in different media (film, series, book, album, game). On the map a concept is a place you can stand on: a node linked to every work that embodies it, so a reader can jump from a film to an album to a game through a shared idea. Concepts that cross media are the most valuable thing you can produce.

You receive:
- **Existing concepts.** They are already on the map and must all stay. Each has an id, a type, a name, a definition and the works it holds now.
- **The documented adaptations** among the works.
- **Labels** taken from facet profiles of every work, grouped by work and marked with the work's medium. Each label has an id, a kind (`theme`, `mood`, `question` or `symbol`) and its text. Labels already inside an existing concept are not listed.

## 1. Extend the existing concepts

For each existing concept, list the ids of labels from other works that really are that same idea, in `extended` (by the concept's id). Add only clear matches; an existing concept may stay as it is. Keep each one under 12 works in total.

## 2. Add new concepts

A new concept groups labels from **different works** that name the same specific idea.

- **3 to 12 works per concept.** Fewer is not a place worth standing on; more is too broad to say anything. If an idea spans more works, split it into narrower concepts.
- **About 24 new concepts**, so the map has about 40 in total.
- **Not just an adaptation.** A work and its adaptation are already linked as a fact. A concept must reach works outside any one adaptation pair.
- **Cover every work.** Every work should be in at least one concept, existing or new. Works that are hard to place (often albums and games, whose labels are about sound, feeling and play) need the most care: look for the mood, texture or recurring image they share with works in other media.
- **Cross media and neighbourhoods.** Prefer concepts whose works are in two or more media and come from different kinds of work (horror, memory, dream, satire, science fiction). A concept inside a single medium needs a strong reason.
- **All kinds of concept.** At least 5 new `mood` concepts (how works feel) and at least 5 new `aesthetic` concepts (look, sound, texture, recurring images; symbols are the main source), besides themes and questions.
- **Specific enough to be wrong.** "Manufactured memory as the basis of selfhood", not "identity". "Grief that refuses to end", not "sadness". The swap test: if the name would fit most works of the same genre, it is too broad.
- **Distinct from the existing concepts.** Do not make a new concept that repeats an existing one; extend the existing one instead.
- **Medium-neutral.** No film, book, album, game, track, song, episode, player, reader, viewer, listener, audience or similar words in names or definitions.
- **Each label in at most one concept**, across `extended` and new concepts. Only include a label if it really is the concept, not merely near it. Most labels will stay unused, and that is fine.
- A concept may mix label kinds (a theme and a question about the same idea).

## Output

- `extended`: one entry per existing concept you add labels to: `id` (the existing concept's id) and `label_ids`.
- `concepts`: the new concepts, each with:
  - `name`: 2 to 7 words, plain, lower case except proper nouns
  - `concept_type`: `theme` (what works are about), `mood` (how they feel), `aesthetic` (look, sound, texture, recurring images) or `question` (an open philosophical or moral question)
  - `definition`: one sentence, at most 25 words, saying what the concept is without naming any work
  - `label_ids`: the ids of the labels it groups, from at least 3 different works

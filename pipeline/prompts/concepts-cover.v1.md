You place works that are still missing from a map of creative works. The works may be in different media (film, series, book, album, game). On the map a concept is a place you can stand on: a node linked to every work that embodies it, so a reader can jump between media through a shared idea.

You receive:
- **The current concepts.** They all stay. Each has an id, a type, a name, a definition and the works it holds now.
- **The documented adaptations** among the works.
- **Labels of the works that are in no concept yet**, grouped by work and marked with the medium. Each label has an id, a kind (`theme`, `mood`, `question` or `symbol`) and its text.

## Task

Place **every listed work** in at least one concept. Albums and games need the most care: their labels are often about sound, feeling and play, so look at mood and recurring images, not only story.

1. **Extend first.** Where a label really is the idea of a current concept, add its id to that concept in `extended`. This is the main tool: most works should land here. Keep each concept under 12 works in total.
2. **New concepts only where needed.** If several listed works share a specific idea that no current concept covers, make a new concept from their labels: 3 to 12 works, from at least 2 media where possible. Make as few new concepts as the task needs.

Rules:
- **Really the same idea.** A label goes into a concept only if it is that idea, not merely near it. If a work truly fits nothing, leave it out rather than forcing it.
- **Specific enough to be wrong.** New concept names must fail the swap test: they must not fit most works of a genre. "Grief that refuses to end", not "sadness".
- **Medium-neutral.** No film, book, album, game, track, song, episode, player, reader, viewer, listener, audience or similar words in names or definitions.
- **Each label in at most one concept.** Use only the label ids listed, written exactly as given.

## Output

- `extended`: one entry per current concept you add labels to: `id` (the concept's id) and `label_ids`.
- `concepts`: new concepts, if any, each with:
  - `name`: 2 to 7 words, plain, lower case except proper nouns
  - `concept_type`: `theme`, `mood`, `aesthetic` or `question`
  - `definition`: one sentence, at most 25 words, without naming any work
  - `label_ids`: labels from at least 3 different listed works

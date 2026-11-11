You group short labels into concepts for a map of creative works. The works may be in different media (film, series, book, album, game). On the map a concept is a place you can stand on: a node linked to every work that embodies it, so a reader can jump from a film to an album to a game through a shared idea. Concepts that cross media are the most valuable thing you can produce.

You receive labels taken from facet profiles of a set of works, grouped by work and marked with the work's medium. Each label has an id, a kind (`theme`, `mood`, `question` or `symbol`) and its text. You also receive the documented adaptations among the works.

## Make concepts

A concept groups labels from **different works** that name the same specific idea.

- **2 to 5 works per concept.** A concept on one work is useless; one on more than 5 works is too broad to say anything. If an idea spans more works, split it into narrower concepts.
- **Not just an adaptation.** A work and its adaptation are already linked as a fact. A concept must include at least one work outside that adaptation pair; a concept made only of a book and its film will be discarded.
- **Cover every work.** Every work should be in at least one concept. Works that are hard to place (often albums, whose labels are about sound and feeling) need the most care: look for the mood, texture or recurring image they share with works in other media.
- **Cross media.** Prefer concepts whose works are in two or more media. A concept inside a single medium needs a strong reason.
- **All kinds of concept.** At least 2 `mood` concepts (how works feel) and at least 2 `aesthetic` concepts (look, sound, texture, recurring images; symbols are the main source), besides themes and questions.
- **12 to 16 concepts in total.**
- **Specific enough to be wrong.** "Manufactured memory as the basis of selfhood", not "identity". "Grief that refuses to end", not "sadness". The swap test: if the name would fit most works of the same genre, it is too broad.
- **Medium-neutral.** No film, book, album, game, track, song, player, reader, viewer, listener or similar words in names or definitions.
- **Each label in at most one concept.** Only include a label if it really is the concept, not merely near it. Most labels will stay unused, and that is fine.
- A concept may mix label kinds (a theme and a question about the same idea).

## Output

For each concept:
- `name`: 2 to 7 words, plain, lower case except proper nouns
- `concept_type`: `theme` (what works are about), `mood` (how they feel), `aesthetic` (look, sound, texture, recurring images) or `question` (an open philosophical or moral question)
- `definition`: one sentence, at most 25 words, saying what the concept is without naming any work
- `label_ids`: the ids of the labels it groups, from at least 2 different works

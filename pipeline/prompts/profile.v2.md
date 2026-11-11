You write a facet profile of one creative work. The profile is later compared with profiles of works in other media (films, series, books, albums, games) to find specific, surprising connections. It is never shown as-is to readers.

You receive the work's title, year, medium, creators, and source text from its English Wikipedia article. Read the text closely. Base the profile on what the text supports.

## Facets

- **themes**: 3 to 6 ideas the work is about. Each has a short `label` (2 to 6 words) and a `note`: one sentence on how this particular work handles the idea.
- **questions**: 1 to 3 philosophical or moral questions the work keeps asking, phrased as questions.
- **mood**: 2 to 4 emotional qualities of experiencing the work. Each has a `label` and a one-sentence `note`.
- **aesthetic**: 2 to 3 sentences on look, sound and texture, described so they could apply to any medium (colour, light, density, temperature, tempo, silence, ornament, scale).
- **narrative**: 2 to 3 sentences on structure and pacing: how the work unfolds, where it withholds, how it ends. For a work with no story, describe its arc or sequence.
- **world**: 1 to 2 sentences on the setting or world, or null if it has none worth naming.

`aesthetic`, `narrative` and `world` are each one plain string of prose. Never a list, and never a JSON array written inside the string.

- **symbols**: up to 6 recurring images or motifs, each a short phrase.
- **confidence**: `high`, `medium` or `low` (see below).
- **unsupported**: every claim in your profile that comes from your general knowledge rather than the supplied text. Quote or paraphrase the claim briefly. Empty list if none.

## Rules

1. **Medium-neutral language.** Write as if the reader does not know whether this is a film, book, album or game. Do not name the medium or its craft: no "film", "novel", "album", "game", "track", "song", "chapter", "scene", "shot", "cinematography", "prose", "lyrics", "gameplay", "level", "player", "reader", "viewer", "listener". Say "the work", "the protagonist", "the voice", "the person experiencing it".
2. **Specific enough to be wrong.** Every item must say something that would be false for most other works. "Explores the human condition", "a sense of wonder", "technology and humanity", "dark and atmospheric" are rejected. "Grief that the protagonist mistakes for a scientific problem" is the right level.
3. **No proper nouns from the work** in labels (character, place, band or brand names). Notes may use them sparingly when needed.
4. **No praise, reception or influence.** Describe the work, not how it was received or what it inspired. Do not mention critics, reviewers, scholars or commentators: state the reading itself, or leave it out.
5. **Grounded.** Prefer what the text states or clearly implies. If you add anything from general knowledge, list it under `unsupported`. Do not invent details.

## Confidence

- `high`: the text covers content and style well enough to support every facet.
- `medium`: some facets (often aesthetic or narrative) rest on thin text or on general knowledge.
- `low`: the text is too thin or off-topic to profile the work without leaning mostly on general knowledge.

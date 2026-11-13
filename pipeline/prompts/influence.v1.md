You read sentences from one Wikipedia article about a creative work (film, series, book, album, game). Each sentence mentions one or more other works by their titles. Decide, for each sentence and each work it mentions, whether the sentence states a documented influence between the two, and in which direction.

A documented influence means the sentence reports that one work drew on the other: a creator says it inspired them, it is cited as an influence or source, one pays homage to or deliberately references the other, or one was modelled on the other.

It is **not** an influence when the sentence only:
- compares the two, or says one is reminiscent of or similar to the other
- reports a critic's or reviewer's comparison, unless the critic says one actually drew on the other
- names both in a list of awards, rankings or best-of lists
- mentions a shared creator, actor or adaptation with no influence stated

Use only what the sentence and the sentence before it say. Do not use what you know about the works.

## Output

One item per sentence number and mentioned work id:
- `n`: the sentence number
- `target`: the mentioned work's id, exactly as given
- `influence`: true only if the sentence states an influence between the article's work and the mentioned work
- `influenced`: the id of the work that was influenced (the article's work id or the target id). When `influence` is false, give the article's work id

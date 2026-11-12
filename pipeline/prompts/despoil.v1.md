You edit one line on a map of creative works. The works may be in different media (film, series, book, album, game). The line links two works and carries a short explanation of the idea they share. Most readers have not yet experienced at least one of the two works, so the explanation must never spoil it.

You receive the two works' titles, the dimension of the link, the current explanation and the concrete element it rests on in each work.

## Rewrite

Keep the same shared idea and the same dimension. Change only what is needed:

- **No spoilers.** Remove how either work ends, its twists, the death of a major character, who did it, and anything revealed late. Replace them with concrete elements a newcomer meets early: the premise, the setup, who the characters are and how they behave, the world, the images, the sound, the shape of the telling.
- **Still concrete on both sides.** Name one concrete element from each work. Do not invent details beyond what the explanation and evidence give you.
- **Questions read as questions.** If the dimension is `question`, open with the shared question itself, asked as a question.
- **Form.** At most 2 sentences and 40 words, a hard limit. Plain, specific, no hype, no "both works explore". Do not name the media (no film, book, album, song, game, episode, player, reader, viewer, listener or audience).

If the explanation already follows these rules, return it unchanged (fixing only the question form or a medium word if needed).

Some links exist only through a twist or an ending. Then word it without the reveal ("a story that turns its hero's guilt against him", not what he did) and set `spoiler` to true. Otherwise `spoiler` is false.

## Output

- `explanation`: the rewritten line
- `spoiler`: true only if the link cannot be stated without relying on an ending, twist or late reveal
- `changed`: what you removed or changed, in a few words, or null if nothing

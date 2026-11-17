# More works, batch 7

_Last updated: 2026-11-17. Status: **active**. D1 to D4 decided; running_

The seventh batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). Same add-only pipeline as batches 3 to 6 (`more-works-6.md`). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 100 works (your call: "another batch of 100"), 811 works after it. Two commits as before | decided 2026-11-17 |
| D2 | Which works | As batches 4 to 6: deepen all eight neighbourhoods, 25 per medium group (film and TV, books, games, albums), most works in two neighbourhoods | decided 2026-11-17 |
| D3 | Concept cap | 15% of about 810 works is 121; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 121 | decided 2026-11-17 |
| D4 | Usage and parallelism | About 1,200 calls, about 9M input and 1M output tokens, as batch 5. At most 5 parallel `claude -p` processes, 3 for the fix pass. Distant picks left as they are (no decision yet) | decided 2026-11-17 |

## Steps

- [x] Draft 100 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [ ] Profiles: 100 calls in 5 parallel processes
- [ ] Concepts: cover pass (`concepts-cover.v1`), cap 121
- [ ] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 100 resolved to the right work on the first match. 19 articles under 1,000 words were replaced with the same medium and neighbourhood, 8 of them albums: The Conversation → The Dark Knight, Red Harvest → Native Son, The Talented Mr. Ripley → And Then There Were None, The Once and Future King → Treasure Island, In Cold Blood → A Study in Scarlet, Invisible Cities → Gravity's Rainbow, Rendezvous with Rama → Starship Troopers, The NeverEnding Story → The Wind in the Willows, The Magus → The Tin Drum, Brothers: A Tale of Two Sons → Pokémon Gold and Silver, Led Zeppelin IV → Bad, Sticky Fingers → Superunknown, Goodbye Yellow Brick Road → A Moon Shaped Pool, Rage Against the Machine → It Takes a Nation of Millions to Hold Us Back, Parklife → The Eminem Show, Different Class → Enema of the State, Funeral → The Suburbs → The Colour and the Shape, Damn → The Life of Pablo. 811 works in all.

Notes from influences: 553 sentences in 325 of 811 articles; 112 unchecked in 84 articles; 84 Haiku calls (two runs: the default cap of 50 stopped the first), 507 influences in all (42 new: Dark City ← Metropolis, Nosferatu and The Maltese Falcon, Cyberpunk 2077 ← System Shock, Moonlight ← Chungking Express, Children of Men and Control ← A Clockwork Orange, The Dark Knight ← Akira, Coraline ← Alice's Adventures in Wonderland). Wikidata: 24 links between our works. 8 of the 507 run against the years; most are long-running series (Doctor Who, The Simpsons, The X-Files) or a later edition (Persona 3), but Dracula ← Nosferatu rests on a 1926 book cover and is weak. Left as they are.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-17 | Influence extraction, `influence.v1`, Haiku | 84 | 271k | 30k |

## Outcome

_Filled in at the end of the batch._

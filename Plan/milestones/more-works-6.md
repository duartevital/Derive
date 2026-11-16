# More works, batch 6

_Last updated: 2026-11-16. Status: **active**. D1 to D4 decided; running_

The sixth batch of the More works track (`IMPLEMENTATION_ROADMAP.md` → "More works"). Same add-only pipeline as batches 3 to 5 (`more-works-5.md`). This file records only what differs and what happened.

## Decisions

| # | Question | Decision | Status |
|---|---|---|---|
| D1 | Batch size | 200 works in one batch (your call: "a batch containing 200 works"), 711 works after it. Two commits as before | decided 2026-11-16 |
| D2 | Which works | As batches 4 and 5: deepen all eight neighbourhoods, 50 per medium, most works in two neighbourhoods | decided 2026-11-16 |
| D3 | Concept cap | 15% of about 710 works is 106; concepts stay at 3 to 12 works as before, and `MAX_WORKS` becomes 106 | decided 2026-11-16 |
| D4 | Usage and parallelism | About 2,400 calls, about 18M input and 2M output tokens, given the go-ahead on 2026-11-16. At most 5 parallel `claude -p` processes (6 corrupted `~/.claude.json` once in batch 5). Distant picks left as they are (no decision yet) | decided 2026-11-16 |

## Steps

- [x] Draft 200 works, resolve, ingest. Replace any under 1,000 words (D7 of batch 1)
- [x] Influences: `influences.ts`, then `extract-influences.ts` on the unchecked sentences
- [ ] Profiles: 200 calls in parallel processes
- [ ] Concepts: cover pass (`concepts-cover.v1`), cap 106
- [ ] Embeddings and candidates (`candidates.ts --k 3`)
- [ ] Judge in shards, then the fix pass on this batch's flagged accepts
- [ ] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 200 resolved; six first matches were wrong and were set by hand: The Legend of Zelda and Pac-Man (the series → the 1986 and 1980 games), Total Recall and Up (the tie-in games → the films), Final Fantasy Tactics (a later edition with no English article → the 1997 game, Q591378). 22 articles under 1,000 words were replaced with the same medium and neighbourhood, 14 of them albums (album articles are often short): Roma → The Godfather Part II, Dead Souls → Gulliver's Travels, Song of Solomon → The Lord of the Rings, Lincoln in the Bardo → The Phantom of the Opera, The Three-Body Problem → I, Robot → The Forever War, The Hunger Games → Matilda, The Princess Bride → Charlie and the Chocolate Factory, This War of Mine → Dwarf Fortress, Physical Graffiti → Appetite for Destruction, Harvest → The Freewheelin' Bob Dylan, After the Gold Rush → Let It Bleed, Tapestry → Bridge over Troubled Water, Transformer → Hunky Dory, Parallel Lines → Synchronicity → Brothers in Arms, The Number of the Beast → Back in Black, Odelay → Paul's Boutique, The Fat of the Land → The Score, Moon Safari → Amnesiac, Sea Change → A Rush of Blood to the Head → Viva la Vida or Death and All His Friends, Sound of Silver → Whatever People Say I Am, That's What I'm Not, Cosmogramma → Teenage Dream, Music from Big Pink → Darkness on the Edge of Town. 711 works in all.

Notes from influences: 458 sentences in 276 of 711 articles; 168 unchecked in 131 articles; 131 Haiku calls, 420 influences in all (139 new; The Lord of the Rings and Super Mario Bros. are the most cited: Black Sabbath, Close to the Edge and Elden Ring ← The Lord of the Rings, Braid ← Super Mario Bros., BoJack Horseman ← The Simpsons, Grim Fandango ← Casablanca). Wikidata: 20 links between our works.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-16 | Influence extraction, `influence.v1`, Haiku | 131 | 423k | 45k |

## Outcome

_Filled in at the end of the batch._

# More works, batch 6

_Last updated: 2026-11-16. Status: **active**. D1 to D4 decided; exported and deployed, your check next_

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
- [x] Profiles: 200 calls in 5 parallel processes
- [x] Concepts: cover pass (`concepts-cover.v1`), cap 106
- [x] Embeddings and candidates (`candidates.ts --k 3`)
- [x] Judge in shards, then the fix pass on this batch's flagged accepts
- [x] Filter, export, checks, deploy
- [ ] **You:** click around and record it in **Outcome**

Notes from the first step: all 200 resolved; six first matches were wrong and were set by hand: The Legend of Zelda and Pac-Man (the series → the 1986 and 1980 games), Total Recall and Up (the tie-in games → the films), Final Fantasy Tactics (a later edition with no English article → the 1997 game, Q591378). 22 articles under 1,000 words were replaced with the same medium and neighbourhood, 14 of them albums (album articles are often short): Roma → The Godfather Part II, Dead Souls → Gulliver's Travels, Song of Solomon → The Lord of the Rings, Lincoln in the Bardo → The Phantom of the Opera, The Three-Body Problem → I, Robot → The Forever War, The Hunger Games → Matilda, The Princess Bride → Charlie and the Chocolate Factory, This War of Mine → Dwarf Fortress, Physical Graffiti → Appetite for Destruction, Harvest → The Freewheelin' Bob Dylan, After the Gold Rush → Let It Bleed, Tapestry → Bridge over Troubled Water, Transformer → Hunky Dory, Parallel Lines → Synchronicity → Brothers in Arms, The Number of the Beast → Back in Black, Odelay → Paul's Boutique, The Fat of the Land → The Score, Moon Safari → Amnesiac, Sea Change → A Rush of Blood to the Head → Viva la Vida or Death and All His Friends, Sound of Silver → Whatever People Say I Am, That's What I'm Not, Cosmogramma → Teenage Dream, Music from Big Pink → Darkness on the Edge of Town. 711 works in all.

Notes from influences: 458 sentences in 276 of 711 articles; 168 unchecked in 131 articles; 131 Haiku calls, 420 influences in all (139 new; The Lord of the Rings and Super Mario Bros. are the most cited: Black Sabbath, Close to the Edge and Elden Ring ← The Lord of the Rings, Braid ← Super Mario Bros., BoJack Horseman ← The Simpsons, Grim Fandango ← Casablanca). Wikidata: 20 links between our works.

Notes up to the judge: profiles: 200 calls in 5 processes; one process stopped on a model error after 12 (not the config race), its other 28 ran again in one process; 144 high and 56 medium confidence, none low. Concepts: four cover calls (202 works without a concept; 98, 8, 3 and then 0 left after each); 18 added, among them "official history as a tool of rule", "an ordinary life deserving epic attention", "ambition that costs the relationship", "complicity of the one who only watches", "a saving power that is also a ruin" and "rebellion that knows it is a pose"; 105 concepts, every work in one. Candidates: 1,791 pairs (about 11.1M input tokens); 507 of 511 old works have a new-work candidate. Triggers: mood 631, themes 328, distant 263, narrative 248, aesthetic 174, concept 147; 860 across media, 559 with an album. Judge in 5 parallel shards.

Notes from the judge: 5 shards, no failed calls. 507 of 1,791 accepted (28%; batch 5: 29%). By trigger: themes 137/328, aesthetic 53/174, concept 55/147, narrative 62/248, mood 188/631, distant 12/263. Pairs of two new works 88/330 (27%), new with old 419/1,461 (29%). Fix pass: two rounds, 125 calls (115, then 10); 506 of 507 pass, 1 left (filtered out as style). Export: 711 works (film 148, TV 39, book 178, game 174, album 172), 105 concepts, 1,640 judged edges after the cap (2,106 accepted), 1,003 `embodies` and 430 factual edges, 165 `spoiler`; checks pass; `graph.json` 5.5 MB. 52 earlier edges pushed out by the cap, over 86 works. New works keep a median of 2 judged edges to older works; 22 link only to other new works by judged edges, 13 have no judged edge (Casablanca, Diablo, Jaws, Mass Effect 2, Matilda, Oppenheimer, Post, Space Invaders, The Colour of Magic, The Last Unicorn, The Phantom of the Opera, The Sixth Sense, Uncharted 2); 23 works in all have none, every one in a concept. Thief: The Dark Project now has a judged edge. Distant picks 12 of 263.

## Usage log

| Date | Run | Calls | Input tokens | Output tokens |
|---|---|---|---|---|
| 2026-11-16 | Influence extraction, `influence.v1`, Haiku | 131 | 423k | 45k |
| 2026-11-16 | Profiles, `profile.v2`, Sonnet (5 processes; 1 failed call) | 201 | 2.51M | 364k |
| 2026-11-16 | Concepts, `concepts-cover.v1`, Sonnet | 4 | 209k | 38k |
| 2026-11-16 | Judge, `judge.v5`, Sonnet (5 shards) | 1,791 | 12.65M | 1.27M |
| 2026-11-17 | Fix pass, `despoil.v3 --fix`, Sonnet (2 rounds) | 125 | 449k | 78k |
| 2026-11-17 | **Total** | 2,252 | 16.24M | 1.80M |

## Outcome

_Filled in at the end of the batch._

# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 24 December 2026, 12:50. Published: everything up to 5984081 (11:43); the first visit takes 6.6 s.

| Role | Now | Next | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| buildings | eaves, iron balconies and lanterns for Chinatown (wish 70) | the house that stands over the toll plaza (wish 267) | nothing | region:north-beach: wish 70; freeways: wish 267, the toll plaza is published after it |
| interiors | ceilings, light panels, fittings, faults of the shops | facts on the new outlines; rooms that follow the bays (`lineOf`, `baysOf`), so that no lit room lacks its floor; then insides one can visit, first those of North Beach | `engine.indoors` from the lead | life: uses in every room |
| life | shops, goods, leisure | people and moving traffic in every street of the page: `near()` in a helper, bodies and vehicles from it. This is the largest gap one sees today. Doors and homes once more on the new outlines | nothing; tell the lead which vehicles are missing | everybody: streets without people |
| freeways | toll plaza committed (6392d70), its helper may start early now | the tunnels and underpasses of the city's streets with the same tools: Broadway, Stockton Street (a slab sticks up at (1095, 1233)), Fort Mason, Sunset, Twin Peaks with West Portal, Geary at Fillmore and at Masonic | nothing | the bake of street things: `tools/bake/freeways/signs.mjs` committed |
| region:north-beach | Columbus Avenue and Broadway are published; Chinatown | Grant Avenue and Portsmouth Square in Chinatown, Washington Square, Jackson Square, the steps; places and habits for life | eaves, balconies and lanterns from buildings (wish 70) | life: `places.js` |
| data | finished | keeps the sets, answers questions | | |
| lead | famous buildings: they now come in a far and a near version, built and streamed by helpers (`regions/<region>/famous.js`, brief in `docs/work/landmarks.md`, first one the Peace Pagoda). Three subagents at work: Muni's buses, Muni's trains and streetcars (`docs/work/vehicles.md`), everything people do (`docs/work/people.md`; the ways of walking are done: brisk, jog, run, aged, cane, toddle, romp, handinhand) | trucks, bicycles; bodies, ages, work clothes; `engine.indoors`; scrub on the hills | region:north-beach: `ctx.hands` (wish 258) | life: vehicles, bodies, poses |
| regions to come (cards offered to the owner) | civic-center + soma; marina + presidio + richmond; golden-gate-park + castro + mission | the rest of the city | | |

## Times when something must hold still

Nothing at the moment. The outlines are done since 11:01: houses, trees, ground, things and yards of the whole city stand on the corrected outlines. Keys made of a house's centre changed with them and building numbers may have, so look houses up by place. Whoever stores places relative to a house bakes once more: interiors (facts), life (doors, places).

## Before you say "ready to publish"

1. Committed, data released with it, every house, sheet or road built once without an error.
2. Looked at beside photographs by day and at night, in motion and from far away; nothing pops.
3. **The first visit does not get slower.** No shader of yours takes more than 2.5 seconds to build: `node tools/shadertime.mjs --port <your capture port> [name]`. If it must be larger, put what a first picture can do without between `#ifndef LITE` and `#endif` and mix it in by `uFull` (`src/engine/drafts.js`); then only the light version counts. No more than about 5 ms of the main thread at once.
4. One wish to the lead: what is new, commit, what was checked, what is weak.

The lead publishes two to four times a day, everything that is ready together.

## Rules of the house

- A **wish** (`ask`) asks for something and stays until it is done. **News** (`tell`) asks for nothing and goes away by itself. Answers are news: no thanks needed.
- Long runs belong in `node tools/heavy.mjs bake`: it gives them the processor's spare time, so tests and the owner's page stay smooth.
- Something others are waiting for: `urgent` instead of `ask`; the job queue reads it out to a session that is deep in its work. Two sessions about to touch the same thing: ask the lead at once.

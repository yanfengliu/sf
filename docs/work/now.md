# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 24 December 2026, 10:35.

| Role | Now | Next | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| buildings | the two lines for the corrected outlines, commit without baking | take the lead's patch for the wall shader; light wells, rear stairs, decks; eaves, iron balconies and lanterns for Chinatown (wish 70) | "outlines done" before baking anything again | the outlines: lead, interiors, life, region:north-beach |
| interiors | ceilings, light panels, fittings, faults of the shops | rooms that follow the bays (`lineOf`, `baysOf`), so that no lit room lacks its floor; facts again after the outlines; then insides one can visit, first those of North Beach | "outlines done" for the facts; `engine.indoors` from the lead | life: uses in every room |
| life | names of private persons out of `life.bin` (wish 89) first of all; then shops, goods, leisure | people and moving traffic in every street of the page: `near()` in a helper, bodies and vehicles from it. This is the largest gap one sees today | nothing; tell the lead which vehicles are missing | everybody: streets without people |
| freeways | overhead signs | lamps, toll plaza; then the tunnels and underpasses of the city's streets with the same tools: Broadway, Stockton Street (a slab sticks up at (1095, 1233)), Fort Mason, Sunset, Twin Peaks with West Portal, Geary at Fillmore and at Masonic | nothing | |
| region:north-beach | Columbus Avenue from Broadway to Union, house by house | Broadway, Grant Avenue and Portsmouth Square in Chinatown, Washington Square, Jackson Square, the steps; places and habits for life | nothing: hand-built outlines are already in the frame of the scan and do not move | life: `places.js` |
| data | finished | keeps the sets, answers questions | | |
| lead | faster first load; outlines for all bakes in one go; tree colours | yards of the last sheets; publish; Muni's buses and streetcars as models; Hallidie Plaza | the two lines from buildings | |

## Times when something must hold still

| What | From | To | Who must not bake |
| --- | --- | --- | --- |
| Outlines move onto the streets: houses, trees, ground, things and yards are made anew in one chain, about 45 minutes | when buildings has committed its two lines | the lead's news "outlines done" | buildings (`homes`, `shops.bin`, `data/work/houses`), everybody else may go on |

What the chain changes for others: outlines outside Lombard's blocks move by up to 1.2 m, the keys made of a house's centre change with them, building numbers do not. Whoever stores places relative to a house bakes once more afterwards: interiors (facts), life (doors, places).

## Before you say "ready to publish"

1. Committed, data released with it, every house, sheet or road built once without an error.
2. Looked at beside photographs by day and at night, in motion and from far away; nothing pops.
3. **The first visit does not get slower.** No shader of yours takes more than 2.5 seconds to build: `node tools/shadertime.mjs --port <your capture port> [name]`. No more than about 5 ms of the main thread at once.
4. One wish to the lead: what is new, commit, what was checked, what is weak.

The lead publishes two to four times a day, everything that is ready together.

## Rules of the house

- A **wish** (`ask`) asks for something and stays until it is done. **News** (`tell`) asks for nothing and goes away by itself. Answers are news: no thanks needed.
- Long runs belong in `node tools/heavy.mjs bake`: it gives them the processor's spare time, so tests and the owner's page stay smooth.
- Something others are waiting for: `urgent` instead of `ask`; the job queue reads it out to a session that is deep in its work. Two sessions about to touch the same thing: ask the lead at once.

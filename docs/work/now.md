# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 24 December 2026, 14:15. Published: everything up to 35ce8cc (13:10); the first visit takes 7.0 s, 61 MB. Goes out next, as soon as it has been looked at: residents in every street (1fbef4a), lakes and ponds (6169b81), 694ce70, 221c915, 397dc85.

| Role | Now | Next | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| buildings | the Painted Ladies (710 to 722 Steiner Street); shop lamps by seed, pieces of houses inside rooms (wishes 313, 318, 322) | doors that open, for the rooms one can walk into | nothing | interiors: wishes 313, 318, 322, doors |
| interiors | real rooms that open in the city page (`src/world/interiors/page.js`), compared with the painted ones | "ready to publish", then the lead switches them on; walking in; insides of City Lights, Vesuvio, Saints Peter and Paul, the hall of the Ferry Building | doors from buildings | life: uses in every room |
| life | moving cars, then Muni | people who sit (benches, stops, terraces: eighteen poses are ready), the Saturday, then ways as recipes (wish 326). Everything of life together at most 285 MB | nothing: the PCC streetcar is ready, buses and LRV4 come today | everybody: moving traffic |
| freeways | the tunnels and underpasses of the city's streets: Broadway, Stockton Street, Fort Mason, Sunset, Twin Peaks with West Portal, Geary at Fillmore and at Masonic | | nothing | |
| region:north-beach | Chinatown and Washington Square: houses, trees, ground, the crossing of Columbus Avenue | Jackson Square, the steps, the piers; places and habits for life | nothing | life: `places.js` |
| data | finished | keeps the sets, answers questions | | |
| lead | bridges, piers and walkways over the lakes; checks for the next publish. Three subagents at work: Muni's buses, Muni's trains and streetcars (`docs/work/vehicles.md`), everything people do (`docs/work/people.md`) | true heights and crowns of all trees from the laser scan; work vehicles and cycles; bodies, ages, work clothes; animals | | life: vehicles, bodies |
| regions to come (cards offered to the owner) | civic-center + soma; marina + presidio + richmond; golden-gate-park + castro + mission | the rest of the city | | |

Small things a region's session will find in its folder already: `regions/golden-gate-park` (both stone bridges of Blue Heron Lake, a plank bridge), `regions/lake-merced` (causeway, footbridge, piers), `regions/bayview` (the settling tanks). They are the lead's until a session takes the region over.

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

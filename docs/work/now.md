# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 25 December 2026, 11:00. **Next publish, today:** Harry Bridges Plaza, the sea wall and sand of Ocean Beach, sewn borders between the sheets of ground (heights within 30 m of some borders moved, mostly by centimetres), sidewalk squares of different ages, no garden fences across squares and parks, smooth shade on walkers, arms closer to the body, poses for sleeping, driving, cycling and scooters, box truck and step van as models (life drives them: wishes 689, 691). **Published 08:58, everything up to `a3bfce6`:** Pier 39 and Chase Center by hand, Battery Spencer on the Marin side, golden and olive hills, an evening sky with orange along the horizon, darker nights, one surface for each street (no more triangles in the asphalt), street trees instead of conifers on sidewalks, smoother first visit with rooms.

**The ground of the whole city is out.** Whoever stores places on it (life: footways, lanes, doors) bakes now. The next whole bake of the ground is this evening at the earliest; region ground files that change now go out with it.

**The expert's 25 points** are in `docs/work/second-pass.md` with who does them and how far they are. They go before everything else.

**Usage: 74 % of the week was gone at 10:50 on 25 December; it resets on 29 December, 18:00.** Everybody together must stay below 90 %, so that the last look and the report are certain. Finish the list below, then stop. Few pictures and those as contact sheets, short logs, no helpers.

| Role | Now | Then | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | evening streets, drivers, groups instead of rows, the bus on the lawn, people at Ocean Beach (618) | footways, lanes and doors on the new ground; Jefferson Street, the tilted car (521); then done | nothing | the owner |
| interiors | done (fdcd79a, ea2af50) | | | |
| buildings | bare fronts done (ad68321); open leaf in dark halls (638), the tower that shimmers from the water and the St. Francis Hotel (631) | then done | nothing | |
| soma | Chase Center (619); mirroring bricks and the grass beside Hallidie Plaza (639) | then done | nothing | |
| north-beach | Pier 39, then the plaza before the Ferry Building (620) | then done | nothing | |
| freeways, civic-center, marina, presidio, richmond, golden-gate-park, castro, mission, data | finished, not running | | | |
| lead | the rest of the second pass: night light, people close up, hillsides, wires, Battery Spencer, station entrances | work vehicles and cycles, dogs, report, the film | | everybody |

Regions without a session: `regions/lake-merced` (causeway, footbridge, piers) and `regions/bayview` (the settling tanks) hold a few things of the lead's; sunset, west-portal, outer-mission, bernal, excelsior and the islands are empty. A card for them comes when the present ones are through their first list.

## Times when something must hold still

Nothing at the moment. The outlines are done since 11:01: houses, trees, ground, things and yards of the whole city stand on the corrected outlines. Keys made of a house's centre changed with them and building numbers may have, so look houses up by place. Whoever stores places relative to a house bakes once more: interiors (facts), life (doors, places).

## Before you say "ready to publish"

1. `node tools/names.mjs <your files>` finds nothing. Committed, data released with it, every house, sheet or road built once without an error.
2. Looked at beside photographs by day and at night, in motion and from far away; nothing pops.
3. **The first visit does not get slower.** No shader of yours takes more than 2.5 seconds to build: `node tools/shadertime.mjs --port <your capture port> [name]`. If it must be larger, put what a first picture can do without between `#ifndef LITE` and `#endif` and mix it in by `uFull` (`src/engine/drafts.js`); then only the light version counts. No more than about 5 ms of the main thread at once.
4. One wish to the lead: what is new, commit, what was checked, what is weak.

The lead publishes two to four times a day, everything that is ready together.

## Rules of the house

- A **wish** (`ask`) asks for something and stays until it is done. **News** (`tell`) asks for nothing and goes away by itself. Answers are news: no thanks needed.
- Long runs belong in `node tools/heavy.mjs bake`: it gives them the processor's spare time, so tests and the owner's page stay smooth.
- Something others are waiting for: `urgent` instead of `ask`; the job queue reads it out to a session that is deep in its work. Two sessions about to touch the same thing: ask the lead at once.

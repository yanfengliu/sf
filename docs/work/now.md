# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 25 December 2026, 04:25. **Published at 03:43: everything up to bf26a01**, with the new ground of the whole city, the panel's facts, rooms on Russian Hill, streetcars and cable cars, Ocean Beach and all landmarks. The new ground is final: bake on it and release whenever you are ready.

**Goes out next, this morning, as soon as the seven roofs under I-280 are lowered (557):** 4dbc380 (life, code and data together), ab12269 (houses), 62f9d8e, bushes on the wild hills, fences and wires clear of the freeways, a shorter first visit. Whoever has something ready by then sends a wish; nobody waits for anybody else.

**Usage: 65 % of the week was gone at 04:23 on 25 December; it resets on 29 December, 18:00.** Everybody together must stay below 90 %, so that the last look and the report are certain. Finish the list below, then stop. Few pictures and those as contact sheets, short logs, no helpers.

**What the owner has asked for last, so it goes before everything else:** (1) a click on any person or car opens a panel with Follow, Home, Work, Driver, Destination: done by life (f3d34d3), goes out with the next publish; (2) walking into houses and seeing their rooms: Russian Hill goes out now, the rest of the city is the next job of interiors; (3) no stairs on roadways, no streets that were never built; (4) trees clear of buildings and everything else.

| Role | Now | Then | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | footways, lanes and doors on the new ground, for the whole city | the Saturday; fewer people on Jefferson Street; the tilted car at the south mouth of the Stockton Tunnel (521); then done | nothing | the owner |
| interiors | rooms for the rest of the city | houses cut off behind their entrance, open leaves in dark halls; then done | nothing | the owner |
| buildings | the seven roofs under I-280 (557); regions/north-beach/hand.js (555), it is yours now | what the critic finds on houses (comes as a wish this morning); then done | nothing | the lead's next publish |
| freeways, north-beach, soma, civic-center, marina, presidio, richmond, golden-gate-park, castro, mission, data | finished, not running | | | |
| lead | a fresh critic looks at the published city; its worst points become the second pass | work vehicles and cycles, dogs, night, report, the film | | everybody |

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

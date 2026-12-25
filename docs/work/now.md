# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 25 December 2026, 01:10. Published at 19:30 on the 24th: everything up to cf143bf. **Goes out next, all in one piece, as soon as the run over the whole city is through (the sheets are being laid, then cars, things, crowns, yards and checks; about 02:00) and has been looked at:** the new ground of the whole city (streets on two levels, stairs that end at the roadway, no streets that were never built), trees clear of walls, wires and cars, rooms on Russian Hill, the panel's homes, jobs, days and drivers, buses with riders, the streetcars' cuts, surf at Ocean Beach, the skyline, and all landmarks committed by then. Nothing is held back.

**Usage: 61 % of the week was gone at 01:03 on 25 December (about 2 % an hour); it resets on 29 December, 18:00.** So: few pictures and those as contact sheets, short logs, no helpers you can do without, and stop when your list below is done.

**What the owner has asked for last, so it goes before everything else:** (1) a click on any person or car opens a panel with Follow, Home, Work, Driver, Destination: done by life (f3d34d3), goes out with the next publish; (2) walking into houses and seeing their rooms: Russian Hill goes out now, the rest of the city is the next job of interiors; (3) no stairs on roadways, no streets that were never built; (4) trees clear of buildings and everything else.

| Role | Now | Then | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | streetcars and light rail on the mapped tracks (their cuts stand: 504), then the cable cars (511) | tints of clothes so that nobody looks like somebody else's twin; the Saturday; a car that hangs tilted at the south mouth of the Stockton Tunnel (512 ff.) | the new ground: I tell you when it is released; then lanes and footways anew, also in tunnels | the owner |
| interiors | the rest of the city | | the new ground for doors that open on steps | the owner |
| buildings | the skyline is ready (f46c215) | towers of Rincon Hill and Transbay | nothing | nobody |
| freeways | cuts of the streetcars (484, 485) | one more bake after the new ground is released | the ground of the lead | the sea's cut-outs |
| region:north-beach | the lower Filbert Steps are ready (b2b4d5f), the Embarcadero's palms too (4841e38); done after what you have in hand | | my bake of trees, things and parked cars | |
| region:soma, region:civic-center | Oracle Park and Asian Art Museum are ready | Hallidie Plaza, then done | nothing | |
| region:presidio, region:richmond, region:marina | Legion of Honor is ready (ef6727c) | Round House, café and Welcome Center at the toll plaza, then done | nothing | |
| region:golden-gate-park, region:castro, region:mission | finished: de Young, Castro Theatre, Mission Dolores | | my bake | |
| data | finished | keeps the sets, answers questions | | |
| lead | the run over the whole city; publish | wild ground (dune grass, golden hills, scrub instead of mown lawn), a fresh critic's look at everything and a second pass, dogs (395), work vehicles and cycles, bodies and ages, the film | | everybody who places things |

**The ground will change once more in the whole city** (curbs, sidewalks, steps, walls between two levels of a street, trees moved or trimmed). It comes as one piece; I say so here and as news. Until then report wrong places as a wish to `streets`, please don't patch them in a region's files. After it life bakes footways and lanes again, and interiors and regions look at what stands near a curb.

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

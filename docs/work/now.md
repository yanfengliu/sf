# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 24 December 2026, 18:15. Published at 17:15: everything up to a7a8ef8 (lakes, residents and moving cars in every street, Painted Ladies, City Hall). Goes out next, as soon as it has been looked at: the info panel for people and cars (3043b2e), shop doors in cut-off corners (3d89a9f), 70 bridges of the city's streets (2d5f07d), the health centre over the Broadway Tunnel (820fb07).

**What the owner has asked for last, so it goes before everything else:** (1) a click on any person or car opens a panel with Follow, Home, Work, Driver, Destination; (2) walking into houses and seeing their rooms; (3) no stairs on roadways, no streets that were never built; (4) no trees in walls, wires, lamps or cars.

| Role | Now | Next | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | the facts for the panel: homes, jobs, days, destinations, owners of parked cars (wishes 396, 405) | buses with riders (bus40 and trolley40 are finished and committed, 58cf8e1; the light rail car lrv too), the Saturday; people and cars on the street bridges (401) | nothing | the panel's buttons Home and Work |
| interiors | "ready to publish" for Russian Hill: rooms behind the panes and walking in (397). The ground leaves out what lies below it since today (406) | the rest of the city; insides of City Lights, Vesuvio, Saints Peter and Paul, the hall of the Ferry Building | doors from buildings | the owner |
| buildings | front doors that open (`src/world/buildings/swing.js`), before everything else (398) | domes and wings at an angle of the big buildings | nothing | interiors: doors |
| freeways | tunnels and underpasses of the city's streets; first the mouth of the Broadway Tunnel, the house above it stands already (393, 410) | Stockton Street, Geary, Duboce portal | nothing | the house over the tunnel floats until its base is there |
| region:north-beach | Washington Square, Columbus Avenue, Jackson Square: houses, ground, things | the steps of Telegraph Hill, the piers, the raised palm strip of the Embarcadero north of Folsom Street | nothing | |
| region:civic-center, region:soma | St. Mary's Cathedral; Oracle Park | Market Street's theatres, Chase Center, SFMOMA, Caltrain's yard, the palm strip south of Folsom Street | nothing | |
| region:marina, region:presidio, region:richmond | Palace of Fine Arts; Fort Point; Legion of Honor | what their notes list | nothing | |
| region:golden-gate-park, region:castro, region:mission | Conservatory of Flowers and its valley | de Young, Academy of Sciences, Castro Theatre, Mission Dolores | grass on squares laid by hand (408) | |
| data | finished | keeps the sets, answers questions | | |
| lead | streets with two levels, stairs off roadways, streets that were never built; the panel; rooms into the page. Four subagents at work: Muni's buses, Muni's trains and streetcars (`docs/work/vehicles.md`), everything people do (`docs/work/people.md`), trees clear of walls, wires and cars | one last run of everything that stands on the ground: trees, sheets, things, yards; then dogs (395), work vehicles and cycles, bodies and ages | | everybody who places things on the ground |

**The ground will change once more in the whole city** (curbs, sidewalks, steps, walls between two levels of a street, trees moved or trimmed). It comes as one piece; I say so here and as news. Until then report wrong places as a wish to `streets`, please don't patch them in a region's files. After it life bakes footways and lanes again, and interiors and regions look at what stands near a curb.

Regions without a session: `regions/lake-merced` (causeway, footbridge, piers) and `regions/bayview` (the settling tanks) hold a few things of the lead's; sunset, west-portal, outer-mission, bernal, excelsior and the islands are empty. A card for them comes when the present ones are through their first list.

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

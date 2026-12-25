# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 24 December 2026, 22:20, after the app was quit from 20:16 to 22:00 (every bake, test page and helper of that time ended; look for half-written files before you go on). Published at 19:30: everything up to cf143bf (info panel, Conservatory of Flowers, War Memorial, City Hall's square, false tower blocks gone, doors that can swing). Goes out next, as soon as it has been looked at: tunnels of the city's streets (59554c8) with the health centre above the Broadway Tunnel, Bill Graham Civic Auditorium (cc2c971), Palace of Fine Arts (ee3c7fc).

**Usage: 53 % of the week was gone at 22:03 on 24 December; it resets on 29 December, 18:00.** So: few pictures and those as contact sheets, short logs, no helpers you can do without, and stop when your list below is done.

**What the owner has asked for last, so it goes before everything else:** (1) a click on any person or car opens a panel with Follow, Home, Work, Driver, Destination: Home, Work and Destination still wait for life; (2) walking into houses and seeing their rooms; (3) no stairs on roadways, no streets that were never built; (4) no trees in walls, wires, lamps or cars.

| Role | Now | Then | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | homes, jobs, days, destinations, owners of parked cars for the panel (396, 405) | buses and streetcars with riders (bus40, trolley40, bus60, trolley60, lrv, pcc, milan are committed) | new footways and lanes: the last run of the ground | the panel's buttons |
| interiors | "ready to publish" for Russian Hill (397): rooms behind the panes and walking in, with the lines `main.js` and `controls.js` need | the rest of the city | sills of some 80 doors (buildings) | the owner |
| buildings | `city.mjs` again (it never ran), then the sills of the first area that stand below the ground the laser saw (426) | towers with their true shape | `layout.mjs` and `surface.mjs` of the lead before a new `buildings.mjs` | interiors: sills |
| freeways | dips; four answers for streets | done after that | nothing | streets: the answers |
| region:north-beach | the open houses | lower Filbert Steps, then done | nothing | |
| region:soma, region:civic-center | Oracle Park | Asian Art Museum, Hallidie Plaza, then done | nothing | |
| region:presidio, region:richmond, region:marina | Fort Point; Cliff House and Camera Obscura | Legion of Honor, then done | nothing | |
| region:golden-gate-park, region:castro, region:mission | de Young | Castro, Mission Dolores, then done | round openings (430), grass on squares laid by hand (408) | |
| data | finished | keeps the sets, answers questions | | |
| lead | the home area's streets with their walls; then streets with two levels, stairs off roadways and never-built streets in the whole city. Two subagents: trees clear of walls, wires and cars; the California cable car | one last run of everything that stands on the ground: trees, sheets, things, yards; rooms into the page; then dogs (395), work vehicles and cycles, bodies and ages | | everybody who places things on the ground |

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

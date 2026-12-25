# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 25 December 2026, 14:35. **Published 11:37 (1438813), first visit 8.2 s, 443.8 MB together:** everything committed since 08:58: the residents' second pass (two days, drivers, groups), Harry Bridges Plaza, the sea wall and sand of Ocean Beach, sewn borders between the sheets of ground, sidewalk squares of different ages, signs and signals off crossings near those borders and 900 walkers' signals that were missing, wires with conduits at the houses, no garden fences across squares and parks, smooth shade on walkers, arms closer to the body, sweeping, riding and sleeping poses, box truck; step van, garbage truck and taxi as models.

**Goes out next (this afternoon):** retaining walls with steps, garage doors and planted banks behind the sidewalks, a paved way with its gate to every front door, tables and parklets outside cafés, step van, garbage truck and taxi in traffic, phones and cups, the Embarcadero with its cobbled tracks and platforms.

**The ground of the whole city was baked anew and is released (14:15).** Whoever stores places on it (life: footways, lanes, doors) bakes now: `data/work/frontdoors/<sheet>.json` has the way from every sidewalk to its front door, `yard.bin` its paving. Afterwards the ground holds still until the evening.

**The expert's 25 points** are in `docs/work/second-pass.md` with who does them and how far they are. They go before everything else.

**Usage: 78 % of the week was gone at 14:26 on 25 December; it resets on 29 December, 18:00.** Everybody together must stay below 90 %, so that the last look and the report are certain. Finish the list below, then stop. Few pictures and those as contact sheets, short logs, no helpers.

| Role | Now | Then | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | the knots of people (Van Ness and Union), empty through roads such as 19th Avenue, stepping around a camera, riders on bicycles and scooters (710) | ways, steps and gates to the front doors; parked cars off the parklets; poses for crates, hand trucks, leaning | nothing | the lead: ready to publish |
| interiors | done (fdcd79a, ea2af50) | | | |
| buildings | everything delivered | done | nothing | |
| soma | the lawn and the tree beside Hallidie Plaza (658, 674) | then done | nothing | |
| north-beach | everything delivered (013c80b, 178e189) | done | nothing | |
| freeways, civic-center, marina, presidio, richmond, golden-gate-park, castro, mission, data | finished, not running | | | |
| lead | the Embarcadero, then publish; the front buildings of its piers | station entrances, dogs, famous buildings, report, the film | life: ready to publish | everybody |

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

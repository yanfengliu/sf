# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 25 December 2026, 22:20, after the app was restarted. **Published 14:54 (7bcb1b2), first visit 7.6 s, 445.7 MB together:** retaining walls with steps, garage doors and planted banks behind the sidewalks, paved ways to every front door, tables and parklets outside cafés with their guests, step van, garbage truck and taxi in traffic, phones and cups, the Embarcadero with cobbled tracks and platforms.

**Goes out next (26 December, about noon):** people on bicycles (c34ab5c), the piers of the Embarcadero with their real fronts and sheds, and whatever below is ready by 11:00.

**The ground holds still.** Nobody bakes ground, yards, trees or things but the lead; ask with a wish, the lead bakes everybody's sheets together before each publish.

**The expert's 25 points** are in `docs/work/second-pass.md`; nearly all are done. What is missed most now are famous buildings that still stand as ordinary houses.

**Usage: 79 % of the week was gone at 22:10 on 25 December; it resets on 29 December, 18:00.** Everybody together must stay below 90 %, so that the last look and the report are certain. The shares are in the table. Whoever sees the account at 88 % commits what works and stops, wherever they are (`get_usage`). Few pictures and those as contact sheets, stage pages instead of the city wherever they do, short logs, no helpers.

| Session (roles) | Now, in this order | Share | Waits for | Others wait for |
| --- | --- | --- | --- | --- |
| life | walkers step around a camera at eye height (begun); empty through roads such as 19th Avenue; then ways and steps to the front doors, people on the Embarcadero's platforms, hand trucks, crates, leaning | 2 % | nothing | the lead: ready to publish |
| golden-gate-park, castro, mission | Japanese Tea Garden (two houses of the map stand in it today); both windmills with their sails; Academy of Sciences with the living roof | 2 % | nothing | |
| marina, presidio, richmond | St. Ignatius; Temple Emanu-El; Holy Virgin Cathedral; the willows (500) | 1.5 % | nothing | |
| soma, civic-center | the lawn and the tree beside Hallidie Plaza (658); the park on the Transit Center's roof; SFMOMA | 1.5 % | nothing | |
| north-beach | the stairs beside the south portal of the Stockton Tunnel (542); the Fairmont and the Mark Hopkins | 1 % | nothing | |
| interiors, buildings, freeways, data | everything delivered, not running; next for freeways: the steel of the two drawbridges (403), for interiors: the first seconds after "Go inside", both after 29 December | | | |
| lead (engine, streets, plants, things, people, other regions) | the piers of the Embarcadero; covers out of tree pits; night, zoom and flicker of everything new; publish; report; the film | 3 % | everybody: ready to publish | everybody |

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

# Who does what now

Kept by the lead, looked over at least every two hours. A new lead starts from [handoff.md](handoff.md). Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

**Published locally on 27 December at 20:40 Pacific from `551bc28`.** The city on port 5210 weighs 457.7 MB of the 480 MB budget. One fresh visit took 5.9 seconds. The publisher measured 8.2 seconds and 75.8 MB. It checked 19 views and recorded 194 programs. This build includes the first 25 moving escalators, the movement worker, the split street upload and the planting pass. The new southern files and the days that use them are still being checked.

- The published page passed all 18 click cases, the navigation test and all nine interior visits with the exit button. The earlier click test showed a house number. The correction on main passed the same test against a private build. The corrected Civic Center play test saw 33 people, of whom 15, 13 and 13 were playing after 9, 14 and 22 seconds. The distant blocks and the playground surface arrived late. Check the whole sequence again after publication.
- Five fresh visits with the new skyline order took 10.200, 10.524, 6.935, 7.084 and 6.246 seconds. The queue was exclusive but other work on the machine occupied over 90% of CPU time. The goal remains five consecutive visits below seven seconds at normal load. Check the street shader, zoom response and staged arrival at a ground-level start.
- At 23:52 Pacific the [southern streets](southern-streets.md) pass covers C11 to L12. The 125 sheets with ground carry 10,541 crossings citywide. All 166,388 city identifiers survived. Beyond them 6,730 houses remain after removing 161 overlapping shells. The second run moved none of 15,991 landings including shared edges. The new approach to raised doors passed 648 samples. Check the last step onto the hill separately.
- The first fit had 318,753 parking places and 154,607 street objects. The trees and bushes are in place. The next trial adjusts the driving lanes and parking together. The walking maps now have 105,658 links. Rerun both days after the fit, check the 25 escalators and train doors, scan private names and release the pair before the next local publication. Keep Tuesday and Saturday, the roads and place numbers together.
- On main through `408f0a5`, Moscone has three new halls, the east terrace of Yerba Buena Gardens has eleven connected flights, Hallidie has continuous landings and the sidewalk now surrounds Embarcadero B2. Looking down from the stairs still reveals water. The region owner is checking all the risers. The shorter street shader and the early transfer still need a quiet first visit on the next publication.
- The owner authorized the Codex team to use its allowance now and publish locally after checks. Windows restarted twice, most recently at 18:23. The lead restored the server on port 5210. The server survived a later interruption of the Codex sessions. The lead checked it again at 23:42. The former team remains idle and the former lead's timer is off.

**All sessions.** Codex is the lead. The former team stays idle. Only the currently assigned Codex helper works each order. Report each checked piece directly to the lead for review, commit, release and push. The local channel for requests is `node tools/own.mjs ask <your-role> lead "request"`.

The lead handles southern streets, the first room checks beyond the county line and publication. The first three Codex helpers cover opening speed (engine, freeways and the agreed startup and landmark loading files), buildings and public places (Soma and Civic Center first), and life. A helper checks with the lead before writing a shared file or replacing shared data. Use `--files path ...` at the end of a commit command to keep another unfinished change of that role out. A partial commit leaves data for a separate release.

**Checked 27 December at 12:34 Pacific.** The four handover commits are on `origin/main`, followed by the Bellevue block and sidewalk planting through `1668142`. The local city still serves the 08:30 publication. The orders for all nine sessions and the lead print with `mine`, including grouped regions and the date. The nine sessions have not been woken.

- With lettering loaded and only `lee.bin` missing, the published page could stop before the first picture. Reproduced by withholding that file. The fix passed a normal visit, a missing-file visit and the preparation view. A separate fresh visit to the 08:30 page with `tools/visit.mjs` at 1600 × 900 took 10.16 s, including 8.50 s to reach the shader milestone. No errors. That is one reading with the job queue clear.
- The first planting pass took out 11,991 misplaced shrubs. A fresh bake of H11, H6, K12, L12 and N7 passed. Checked nine pairs of views, three places at night and the wharf from above. The small N3 yard repair is released locally.
- On H11, Bellevue Avenue between Whittier and Lowell now has curbs, two sidewalks, eight yellow crossings with ramps and 26 parking spaces on the school side. Eighteen are in use on a weekday morning. One space on Lowell reached into a crossing and is gone. The local files for streets and parking are ready. Run `node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/ground/bellevuecheck.mjs` after changing the streets or parking.
- Checked the local preview at street level, from the air and at night. Clicked a parked car, panned, turned and zoomed out and back at Lowell. At 1600 × 900 the preview took 17 ms between frames at the median and 37 ms at worst. The 08:30 page took 17.5 and 32 ms on the same route. Both runs flagged eight frames over 0.3%, mostly a foreground color change. The full publish tests are still due.
- The school walk showed bushes rooted in soil could still block the sidewalk. The second pass took out 1,883 overhangs and six bushes on the new pavement. All 386,917 kept their stored values. The released file passed a second scan on all 116 planted sheets. Recheck after street changes with `node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/trees/bushcheck.mjs`.

**Films:** the page can play and record planned films (key V, [film.md](film.md)). The owner will say what goes into the showcase of the finished city. Keep listing your best details in your notes under "For the film", with place, hour and what moves there.

**GitHub.** On 27 December the owner approved pushing the four reviewed commits and all future checked commits to the same `origin/main` after every finished piece. Review every outgoing commit for credentials, local paths, personal names, email addresses, restricted pictures and files over 512 KB. Push without force and verify the remote head.

**Next city publication.** Publish locally after the checks below. What is missing, guessed or unchecked stands in [still-weak.md](still-weak.md).

**The ground holds still.** Nobody bakes ground, yards, trees, bushes or things but the lead; ask with a wish, the lead bakes everybody's sheets together before each publish.

**The expert's 25 points** are in `docs/work/second-pass.md`; nearly all are done. What is missed most now: famous buildings that still wear a front made by rule (`docs/work/landmarks.md`), public rooms and stations outside Market Street and the Mission.

**Usage counts for all of us together.** Look at it (`get_usage`) before every larger piece. At 97 % everybody commits and stops; the last part is for the last tests, the publish and the report. One job after the other, few pictures, no second opinions from helpers, no new wishes for things that can wait.

**News everybody should know**

- Buildings 166,228 to 166,387 are new (`src/world/buildings/known.js`, `tools/bake/houses/stock.mjs`). All old numbers stayed, but thirteen now belong to a new building in the same place: 5416, 20146, 40818, 41677, 46315, 46363, 46371, 47951, 47952, 52746, 74015, 74044, 136939.
- `regions/caltrain`, `regions/falls` and `regions/tanks` are new, so the port of every region after them in the alphabet has moved by one or two: read it from what `tools/desk.mjs` prints.
- A landmark that lies flat takes `flat: true`, a long winding one `along` and `wide` (`docs/work/landmarks.md`): there are only 192 sunlight maps for the whole city.
- Houses were seated anew on the ground; whoever stores a house's height bakes once more.
- The live ground predates the new southern streets. Keep the surveyed streets, raised paths, lane changes at Lotta’s Fountain and parked cars in the same release as the next pair of days.

| Session (roles) | First, when assigned by the lead | Then | Done means | Waits for |
| --- | --- | --- | --- | --- |
| **life** | match all walking sheets, the two days, station riders and plaza counts to the final streets and furniture | card games and morning groups in the squares, traffic queues (778) and the longest remaining waits | Tuesday and Saturday released together, private names checked, the table of counts beside it | final parking and driving lanes |
| **data** | addresses and shops of the 162 new buildings that have none; real places of the 250 docks of rented bicycles | names of the famous buildings that still wear a front by rule, with size, year and style | a small file under `tools/data/`, told to life, buildings and lead | nothing |
| **buildings** | check the remaining steep southern steps and banked garages with the lead | remaining plain landmarks in the buildings list | all entrance positions and outlines checked against life and interiors | nothing |
| **interiors** | the first seconds after "Go inside" in the buildings added last; Main Library and Davies Symphony Hall can be entered | rooms in the Palace Hotel (the Garden Court under its glass roof) | the nine cases of `tools/insidetest.mjs` pass on the published page | nothing |
| **freeways** | bring the actual street surface up sooner and repeat the five visits | markings on the street bridges, the color of the ground under viaducts, the wedge of missing pavement at Embarcadero stair B2 with soma | five visits in a row below 7 s, the picture the same, nothing popping | nothing |
| **soma, civic-center** | close the visible openings in the fixed station steps | the statue of Simón Bolívar and the pillars at United Nations Plaza | looked at beside photographs by day and at night | nothing |
| **north-beach** | the terrace of the Grand Hyatt at Union Square with steps, hedges and tables | the stations of the Central Subway (Chinatown, Union Square) | as above | nothing |
| **golden-gate-park, castro, mission** | the figures at fountains, the second stone bridge | Glen Park and Forest Hill stations | as above | nothing |
| **marina, presidio, richmond** | Clement Street and Geary: the shop fronts one knows | Fort Point from inside its yard | as above | nothing |
| **lead** (engine, streets, plants, things, people, play, caltrain, crissy-field, embarcadero, falls, headlands, lands-end, ocean-beach, russian-hill, squares) | finish the street, plant and entrance checks, examine the boundary through the school grounds and match the next two days before publishing | roads of Yerba Buena Island by hand, public interiors and the showcase film as the owner describes it | seen by day, at night and from the air, zoom without a jump | the owner (what the film shows) |

Regions without a session: `regions/lake-merced` (causeway, footbridge, piers) and `regions/bayview` (the settling tanks) hold a few things of the lead's; sunset, west-portal, outer-mission, bernal, excelsior and the islands are empty. The lead looks after them.

## Times when something must hold still

Nothing at the moment.

## Before you say "ready to publish"

1. `node tools/names.mjs <your files>` finds nothing. Committed, data released with it, every house, sheet or road built once without an error.
2. Looked at beside photographs by day and at night, in motion and from far away; nothing pops.
3. **The first visit does not get slower.** No shader of yours takes more than 2.5 seconds to build: `node tools/shadertime.mjs --port <your capture port> [name]`. If it must be larger, put what a first picture can do without between `#ifndef LITE` and `#endif` and mix it in by `uFull` (`src/engine/drafts.js`); then only the light version counts. No more than about 5 ms of the main thread at once.
4. One wish to the lead: what is new, commit, what was checked, what is weak.

The lead publishes everything that is ready together, about every three to four hours.

## Rules of the house

- A **wish** (`ask`) asks for something and stays until it is done. **News** (`tell`) asks for nothing and goes away by itself. Answers are news: no thanks needed.
- **Pictures go through `node tools/heavy.mjs look`, not `gpu`** (new, 26 December, 22:50): up to three jobs that only take pictures run side by side. `gpu` is for what measures time, jumps or loading, and for tests with a browser: nobody looks meanwhile, so keep those short and few.
- Long runs belong in `node tools/heavy.mjs bake`: it gives them the processor's spare time, so tests and the owner's page stay smooth.
- Something others are waiting for: `urgent` instead of `ask`; the job queue reads it out to a session that is deep in its work. Two sessions about to touch the same thing: ask the lead at once.

## Loading, measured on 26 December

A first visit (7.6 s) is limited by the processor's total work, not by the order of things: about 120 seconds of processor time on all cores before the first picture, of which shaders 47 (street 6, freeway parts 5, light on sky, people and solids 8, town, landmarks and grass 2 each), models and files of the crew 30, the far houses 20. A second visit, without the shaders, takes 4.6 s.

Tried without any gain: several jobs per helper, twelve builders of far houses instead of six, boats and piers after the ground, shaders in groups of 6 to 24 with the longest first. What came earlier in one place came later in another.

What should help, for the owners after the reset: freeways only after the picture where none is in sight from the first view (shader and growth), landmarks' models of the first view lighter or baked (8 jobs of about a second), cars and furniture for the first view only.

# Who does what now

Kept by the lead, looked over at least every two hours. A new lead starts from [handoff.md](handoff.md). Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

**Published locally on 27 December at 20:40 Pacific from `551bc28`.** The city on port 5210 weighs 457.7 MB of the 480 MB budget. One fresh visit took 5.9 seconds. The publisher measured 8.2 seconds and 75.8 MB. It checked 19 views and recorded 194 programs. This build includes the first 25 moving escalators, the movement worker, the split street upload and the planting pass. The new southern files and the days that use them are still being checked.

- The published page passed all 18 click cases, the navigation test and all nine interior visits with the exit button. The earlier click test showed a house number. The correction on main passed the same test against a private build. The corrected Civic Center play test saw 33 people, of whom 15, 13 and 13 were playing after 9, 14 and 22 seconds. The distant blocks and the playground surface arrived late. Check the whole sequence again after publication.
- The newest five fresh visits took 6.709, 9.450, 11.095, 11.049 and 6.900 seconds with the graphics queue reserved and other jobs still on the computer. The median was 9.450. The goal remains five consecutive visits below seven seconds at normal load. The terrain decoder through `3d8f28f` keeps 20 MiB less scratch space. All 385 encodings passed and matched the published data. No consistent gain on a whole visit yet.
- At 01:39 Pacific on 28 December the [southern streets](southern-streets.md) pass covers C11 to L12. The 125 sheets with ground carry 10,541 crossings citywide. All 166,388 city identifiers survived. Beyond them 6,730 houses remain after removing 161 overlapping shells. The second run moved none of 15,991 landings including shared edges. The new approach to raised doors passed 648 samples. Seven fields now span the change of ground. All 37,730 line samples and the fourteen padded goals found support.
- The working set has 317,285 parking places after shifting 10,183 and removing 1,468. There are 154,828 street objects and 105,658 walking links. Tuesday has 1,574,775 trips. Saturday is running. Check both days, the moving stairs, train doors, park and plaza crowds and private names. Publish the pair with the matching roads, furniture and place numbers.
- The fixed station steps are closed, the B2 paving and the eleven flights in Yerba Buena Gardens are in place. At Francisco Park and Ghirardelli Square 105,559 samples passed the clearance test. The replay of 52,669 walks found no remaining contact with the rails or legs below ground in the sample. The visitor tests at UN Plaza clear the new monument bases. Repeat with the final pair of days. Stockton Street now has a plaza above the street, with two flights and a fountain. The hotel still has 106 rooms and 364 zones.
- As of 03:33 Pacific on 28 December port 5210 still answered. The new Chinatown Station hall is in private review. With the controls on main all five approaches and three exits passed. So did 74,796 height probes at ten pond decks and Pier 39. Remove one floating bench, check the last pictures and preserve the existing trips under the new shell. Next are Geary and Ellis.
- On Yerba Buena Island the private ground, ramps and two tunnel decks passed 6,190 road sections, 71,826 deck samples, 14,523 tunnel checks and 19,404 samples along lanes and turns. Six lamps now meet the barriers. Of 610 parking places, 216 warrant another look for grade, changed height, paving, turns or traffic. Move the owners of any changed spaces on both days and check every seam. Keep the trial out of the published files until it passes.
- The owner authorized the Codex team to use its allowance now and publish locally after checks. The former team remains idle and its timer is off.

**All sessions.** Codex is the lead. The former team stays idle. Only the currently assigned Codex helper works each order. Report each checked piece directly to the lead for review, commit, release and push. The local channel for requests is `node tools/own.mjs ask <your-role> lead "request"`.

The lead handles Yerba Buena Island, the southern boundary, public rooms and publication. The three Codex helpers cover opening speed, buildings and public places, and life. A helper checks with the lead before writing a shared file or replacing shared data. Use `--files path ...` at the end of a commit command to keep another unfinished change of that role out. A partial commit leaves data for a separate release.

The four handover commits are on `origin/main`. Through the first publication the school walk at Bellevue, the planting and the fallback when lettering is missing were checked. Repeat the shrub scan after ground changes with `node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/trees/bushcheck.mjs`.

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
| **life** | match all walking sheets, the two days, station riders and plaza counts to the final streets and furniture | card games and morning groups in the squares, traffic queues (778) and the longest remaining waits | Tuesday and Saturday released together, private names checked, the table of counts beside it | final checks on both days |
| **data** | addresses and shops of the 162 new buildings that have none; real places of the 250 docks of rented bicycles | names of the famous buildings that still wear a front by rule, with size, year and style | a small file under `tools/data/`, told to life, buildings and lead | nothing |
| **buildings** | check the remaining steep southern steps and banked garages with the lead | remaining plain landmarks in the buildings list | all entrance positions and outlines checked against life and interiors | nothing |
| **interiors** | the first seconds after "Go inside" in the buildings added last; Main Library and Davies Symphony Hall can be entered | rooms in the Palace Hotel (the Garden Court under its glass roof) | the nine cases of `tools/insidetest.mjs` pass on the published page | nothing |
| **freeways** | bring the actual street surface up sooner and repeat the five visits | markings on the street bridges, the color of the ground under viaducts | five visits in a row below 7 s, the picture the same, nothing popping | nothing |
| **soma, civic-center** | check the fixed station steps with riders | finish the public halls with the lead | looked at beside photographs by day and at night | nothing |
| **north-beach** | finish Chinatown Station and both entrances at Union Square | station riders and visitor routes with life | day, night and entry pictures, clear doors and exits | final checks with both days |
| **golden-gate-park, castro, mission** | the figures at fountains, the second stone bridge | Glen Park and Forest Hill stations | as above | nothing |
| **marina, presidio, richmond** | Clement Street and Geary: the shop fronts one knows | Fort Point from inside its yard | as above | nothing |
| **lead** (engine, streets, plants, things, people, play, caltrain, crissy-field, embarcadero, falls, headlands, islands, lands-end, ocean-beach, russian-hill, squares) | match the next two days to parking and the new stairs, publish and check, fit the island roads and ramps | the steep entrances, public interiors and the showcase film as the owner describes it | seen by day, at night and from the air, zoom without a jump | the owner (what the film shows) |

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

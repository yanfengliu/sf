# Who does what now

Kept by the lead, looked over at least every two hours. Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

Updated 27 December 2026, 01:35. **Published 27 December, 01:12, first visit 8.6 s / 71.2 MB on a crowded computer (7.6 to 8.2 with the version before), everything together 455.6 MB of 480 MB.** New in it: players, skaters, dancers on wheels, dogs and their owners at every place made for them ([play.md](play.md)), Main Library and Davies Symphony Hall, United Nations Plaza with its brick and its fountain of granite, Portsmouth Square, the turntables of the cable cars, Balboa and Alexandria Theatres, the sports places of Golden Gate Park, 6,891 houses of Daly City and Brisbane, 173 buildings found late, "Go inside" in 3 to 8 seconds instead of 22 to 45, far houses and freeways made after the first picture. Committed since and waiting for the next publish: no dark slab in the bay when seen from far away, a sea that reaches the true horizon, a white-gold setting sun. Since 26 December, 22:46: a way out of every building (button, Esc, F, door), shadows that keep up with cars at every distance, children on swings, slides and climbing towers at 140 playgrounds with grown-ups who watch, real tennis, pickleball, basketball and soccer ([play.md](play.md)). Since 13:20: New in it: the film desk (key V) with a second sample (`?film=fog-and-dusk`), clicks that find flowers over the edge of their bed and no longer take a bush for the sign in front of it, ground on the squares N7, K12 and L12, 14 more fountains. Since 07:02: water tanks, digesters and basins as tanks instead of round houses with windows (regions/tanks), the houses of Treasure Island and Yerba Buena Island once instead of twice, natural ground instead of dark patches in canyons and woods, fewer people in Yerba Buena Gardens, Alamo Square and on Twin Peaks (at the last two and at the Sutro Baths still too many), fewer cars stuck at junctions without lights. Since 05:59: no stripes of shadow on hills and lawns in low sun, Point Lobos and the Seal Rocks as broken sandstone, trains with smooth noses, a click on the waterfall of Yerba Buena. In it since 05:12: every building session's first list (Transit Center with its garden, SFMOMA, 181 Fremont, Fairmont, Mark Hopkins, the stairs of the Stockton Tunnel, St. Ignatius, Temple Emanu-El, Holy Virgin Cathedral, the windmills, the Japanese Tea Garden, the Academy of Sciences), all piers of the Embarcadero with the cruise terminal, Crissy Field, Lands End with the Sutro Baths, waves at Baker Beach, trodden trails, brush and dry grass where nobody mows or waters, parking lots along their aisles, 162 buildings that were missing, traffic on the through roads, people on bicycles, the line with the sources, running water (Huntington and Rainbow Falls, the waterfall of Yerba Buena, jets in the fountains), the Prayer Book Cross, floors of litter and ivy in the woods, the railway from 4th and King to the city line with its yard, trains and freight tracks, nobody in ponds or in the surf.

**The owner said on 26 December, 22:20: use up the rest of the week's usage, do as much as you can, and keep all sessions well together.** So nobody waits for the 29th any more: your order is in the table below, start now. If the account runs dry before we are through, everything stops by itself until 29 December, 18:00; a timer then wakes the lead at 18:10 and the lead wakes you. So commit at every step that works: an hour of work that is not committed may be lost.

**Films:** the page can play and record planned films (key V, [film.md](film.md)). The owner will say what goes into the showcase of the finished city. Keep listing your best details in your notes under "For the film", with place, hour and what moves there.

**GitHub:** the lead pushes `main` after every finished piece (the owner's wish of 26 December). So nothing goes into a commit that may not leave this computer: no keys, no names from city records, no local paths, no pictures under a licence that forbids it.

**Goes out next:** one more publish as soon as the whole run of life is released (about 03:00 on 27 December), with whatever is committed and reported ready by then. What is missing, guessed or unchecked stands in `docs/work/still-weak.md`.

**The ground holds still.** Nobody bakes ground, yards, trees, bushes or things but the lead; ask with a wish, the lead bakes everybody's sheets together before each publish.

**The expert's 25 points** are in `docs/work/second-pass.md`; nearly all are done. What is missed most now are the famous buildings listed in `docs/work/landmarks.md` under "nobody yet", and Daly City and Brisbane south of the county line, where thousands of houses are missing.

**Usage: 88 % at 22:20 on 26 December, for all of us together.** Look at it (`get_usage`) before every larger piece. At 94 % everybody but life and the lead commits and stops; at 97 % life too; the last part is for the last tests, the publish and the report. One job after the other, few pictures, no second opinions from helpers, no new wishes for things that can wait.

**News everybody should know**

- Buildings 166,228 to 166,387 are new (`src/world/buildings/known.js`, `tools/bake/houses/stock.mjs`). All old numbers stayed, but thirteen now belong to a new building in the same place: 5416, 20146, 40818, 41677, 46315, 46363, 46371, 47951, 47952, 52746, 74015, 74044, 136939.
- `regions/caltrain`, `regions/falls` and `regions/tanks` are new, so the port of every region after them in the alphabet has moved by one or two: read it from what `tools/desk.mjs` prints.
- A landmark that lies flat takes `flat: true`, a long winding one `along` and `wide` (`docs/work/landmarks.md`): there are only 192 sunlight maps for the whole city.
- Houses were seated anew on the ground; whoever stores a house's height bakes once more.
- `seat.mjs` keeps parked cars out of parklets now. Three old ones stay until its next run, after which life must hand out the cars again.

| Session (roles) | First | Then, if usage is left | Done means | Waits for |
| --- | --- | --- | --- | --- |
| **life** | **The next whole run.** In it: numbers of visitors after what data finds out (Alamo Square, Twin Peaks, Sutro Baths, Dolores Park first), so that nobody has to be hidden; players come to courts and fields in groups and at the hours people really play ([play.md](play.md)), children with grown-ups to playgrounds; the walkable map keeps clear of the equipment (`play.json`: `kits.js` says what ground each piece needs) and of the five fountain basins (785); residents and jobs for the 162 new buildings; whoever lives or works in a water tank moves out (781) | queues (778); riders for the trains at 4th and King; clothes for sport | Tuesday and Saturday released, private names checked, the counts at the four sights beside data's numbers | data (visitors) and buildings (addresses), at most one hour; everything else at once |
| **data** | **Within the hour, life waits: how many people are really at the sights and in the parks**, by hour, on a weekday in June and on a Saturday: Alamo Square, Twin Peaks, Sutro Baths and Lands End, Dolores Park, Crissy Field, Yerba Buena Gardens, Alcatraz boats, Lombard Street (National Park Service counts, Recreation and Parks, SFMTA studies). As a small table with the source of each number | who plays what where: diamonds, volleyball, skateparks, bowling greens, exercise places, dog areas with middle, direction and size (lead waits for it; OpenStreetMap and the city's lists) | both tables in `docs/work/data.md` or a small file under `tools/data/`, told to life and lead | nothing |
| **buildings** | **Within the hour, life and interiors wait: use, address and shops of the 162 new buildings.** | Daly City and Brisbane south of the county line, only what one sees from the city; no garage doors on banks no car can climb | released and told to life and interiors | nothing |
| **interiors** | **From the click on "Go inside" to standing in the room: at most 5 seconds.** `node tools/insidetest.mjs button` shows 37 s on the published page (`SF_PAGE=http://localhost:5211`), 7 s on foot | rooms of the 162 new buildings | the nine cases of `insidetest.mjs` pass, none takes longer than 8 s to get in on the published page | rooms: buildings |
| **freeways** | **The first visit: from 7.8 s to 6.6 s or less** (`node tools/visit.mjs http://localhost:5211/ profile`). For this job you may change `src/main.js`, `src/engine/**` and whoever's code runs before the first picture; tell the owner. What is known stands below under "Loading". Freeways where none is in sight belong after the first picture | steel of the two drawbridges (403) | five visits in a row below 7 s on a page built with `.cache/fam/buildhere.mjs`, the picture the same, nothing popping, click and navigation test pass | nothing |
| **soma, civic-center** | the Main Library and Davies Symphony Hall: both stand next to City Hall, where the owner often looks | Palace Hotel, Moscone, station entrances on Market Street | looked at beside photographs by day and at night | nothing |
| **north-beach** | Portsmouth Square: the tables where people play cards and Chinese chess, the pavilion, the two playgrounds; say in a wish to the lead where people sit, stand and practise tai chi (also Washington Square in the morning) | the turntables at Beach and at Bay Street (531) | as above | nothing |
| **golden-gate-park, castro, mission** | places made for something in the park: bowling greens, horseshoe pits, handball courts, the skating place at Sixth Avenue, Kezar's track, the dog areas: surface, lines, fences, benches. Send the lead their middle, direction and size, the lead gives them people | de Young's round pond; the black path at Kezar Drive | as above | nothing |
| **marina, presidio, richmond** | the Balboa and the Alexandria Theatre | Clement Street; the exercise course and the volleyball nets on Marina Green | as above | nothing |
| **lead** (engine, streets, plants, things, people, play, caltrain, crissy-field, embarcadero, falls, headlands, lands-end, ocean-beach, russian-hill, squares) | what people do on ball fields, volleyball courts, skateparks, places for exercise, bowling greens and dog areas ([play.md](play.md)) | trees, bushes, lamps and poles on the new squares N7, K12, L12; ground, yards and trees for everybody before each publish; tests, publish, push | seen in real time with `tools/playtest.mjs` | data, golden-gate-park (places) |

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

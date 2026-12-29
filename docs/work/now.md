# Who does what now

Kept by the lead, looked over at least every two hours. A new lead starts from [handoff.md](handoff.md). Your row is printed at the top of `node tools/own.mjs mine <role>`. Something wrong or missing in it? `node tools/own.mjs ask <you> lead "..."`.

**Published locally on 29 December at 05:57 Pacific from `192bd83`**, stamp `1798552672995`. Port 5210 serves 465.0 MB of 480. The publisher got its first picture in 7.9 seconds with 66.5 MB transferred, and checked 204 graphics programs in 19 views. People and moving cars numbered 141 and 18 on Hyde, 557 and 42 on Market, 14 and 10 in the Mission, then 147 and 22 on Hyde.

- All 17 selections, navigation controls and ten interior routes passed. The walk across Alice Marble reached both gates, the net, sprint, wheel zoom, both perspectives and the indoor threshold. Turning right near the wall in the apartment left the player's shoulders below the frame. Track the repair below. In Civic Center 14, 14 and 15 of 32 people were playing after 9, 14 and 22 seconds. Nobody in view was waiting for a pose.
- Five fresh visits gave first pictures in 6.327, 6.392, 7.820, 6.029 and 6.055 seconds. The median improved from 6.467 to 6.327. Four met 6.6 seconds. The CPU was 42 to 79% busy before opening. A separate visit took 6.1 seconds. A trace reached the picture in 6.299 seconds, then took another 1.171 seconds to start the first paced draw. Track both readiness and visible play.
- The [southern streets](southern-streets.md) pass covers C11 to L12. The 125 sheets with ground carry 10,540 crossings citywide. All 166,388 city identifiers survived. Beyond them 6,730 houses remain after removing 161 overlapping shells. A repeat check moved none of 15,991 landings. The diagonal curb at F11 and G11 passed 1,793 pairs of samples. Seven difficult entries passed mouse, walking and exit tests. On their way up the 147 lines kept at least 2.06 m of headroom. All 37,730 field line samples and the fourteen padded goals found support.
- Tuesday contains 1,575,726 trips and Saturday 1,473,789. The parking checks covered 320,690 slots on each day. All 15,678 life files were compared to the release screened for names. The only changes were four approach points, door coordinates and a clearance flag in the F8 network. Keep roads, places, cards, occupants and parking together.
- B2 has new paving and solid risers. The two days include riders on 24 moving escalators. Yerba Buena Gardens has eleven new flights. At Francisco Park and Ghirardelli Square 105,559 samples passed the clearance test. A replay of 52,669 walks found no rail contact or legs below ground in the sample. Visitors cleared the new monument bases at UN Plaza. Stockton Street has a plaza above the street, with two flights and a fountain. The hotel still has 106 rooms and 364 zones.
- Chinatown, Geary and Ellis have fitted entrances with landings, stairs and exits. The garden paths in Union Square now meet the Geary walk. A K4 replay covered 1,065,113 walks, 43,042 around the square. The closest rail was 31 cm away and the largest step was 25 cm. Check these sites at night and fit trains to the two public station interiors.
- Yerba Buena Island passed 6,190 road sections, 71,826 deck samples, 14,523 tunnel checks and 19,404 samples along lanes and turns. The first check on the 610 parked cars missed traffic clearance at seven places. The stricter screen is below. Moving 313 cars kept the matching 654 stays. Drivers now continue through the tunnel and over the east span. In eight five-minute samples there were 34 hard stops and no detected overlaps.
- The owner authorized the Codex team to use its allowance now and publish locally after checks. The former team remains idle and its timer is off.

**Also on port 5210**

- C3.4 on Treasure Island replaces the excavation next to Johnson Street. Both ground sheets, the 148-home block, garage, three entrances, three moved cars, street furniture and planting fit together. The seam check found a largest jump of 2.1 cm. The 148 visits cover 929 rooms. A fresh yard build and the installed version both passed 37,961 checks, including the passage where the old boundary used to return as a wall. After a second housing build all fourteen sections, the addresses and the shops matched byte for byte. See [island notes](../../regions/islands/notes.md).
- On Yerba Buena Island the lane test now uses the full width from the road model. The 610 places passed again after 14 moves. The earlier picture with cars in the middle of the causeway is obsolete. The earlier check at Portsmouth Square and Washington Square counted 571 players using 17 tables and 56 seats across the two days. All 57,018 checked positions of passersby clear the furniture.
- On Grove Street two fence panels no longer cross the gardens and entrance. The garage threshold follows the slope to within 1.92 cm. In the wider housing check 16 bay returns changed and all 20 affected approaches cleared the entry test at both distances. The 31 home visits kept the same gates and destinations.
- Street furniture, parked cars, wires and signs take less work to select and draw. Empty geometry buffers in the travel test fell from 972 to 552 MiB while the active set stayed near 500 MiB. This is one part of graphics memory. Repeat the full trip after more districts have loaded.
- The court builder trims hidden paint. The test covers 1,128 playing areas on 126 yard sheets, including 262 tennis areas. In 12 matching still frames at Alice Marble the checked strip went from 307 pixels over the variation threshold to 27 on port 5210. The walker now stops at fences and nets. The gate at Alice Marble worked both ways. The city has 6,297 panels on 59 sheets. They take 201,504 bytes in all, with only the nearby sheets held.
- The door builder tests both hinges, direction, split leaves and folding tracks against the neighboring leaves and fixtures. Of 17,683 inner doors on 508 plans, 2,721 serve bathrooms, 175 fold and none lacked a leaf. The checked conflicts between leaves fell from 288 to zero. Run `node tools/bake/interiors/check-swing.mjs` through the bake queue after door or furniture changes.
- F switches between walking and flying. Move with WASD, hold Shift to run, turn with right drag and set camera distance with the wheel. C changes perspective on foot. Esc and the amber button lead out. The camera shortens near walls, staircases, furniture and door panels. The same character appears indoors and outdoors.
- Motion uses distance travelled after collisions. In `tools/stepinput.mjs` the 420 common sample times matched to 0.001 mm at 60, 120 and 240 Hz. `tools/life/playerfeet.mjs` also checks 24 Hz. The largest displacement in a frame with the foot down was 0.50 mm on the hill and 1.70 mm on the steps. The earlier 49-model test missed drift across a whole step.
- The navigation check measured 26 intervals. The median was 25 ms, the 95th percentile and maximum 100 ms. A street pan slipped 1.1 pixels. Walk and run speeds were 2.10 and 5.59 m/s. The animation matched both.
- In still Hyde the average variation was 1.148 of 255. Turning on Lombard gave 17.716 including camera motion. Hyde, street and transit zooms flagged 25 of 523, 75 of 205 and 75 of 399 frames above 0.3% image change. The 95th percentiles for spacing were 22.2, 44.8 and 26.0 ms. These runs disable people and traffic.
- Early buses wait for their departure time again. Walkers on the Golden Gate Bridge use the deck height under each end of a step. Ten vertical jumps while standing still disappeared. The two days have 5,622 and 10,185 distinct bridge walkers. In the Union Square replay, groups cleared the garage rail by at least 39 and 42 cm respectively.
- Omitting a chimney where it would block a door cleared 964 of 974 obstructed approaches. The exit checks the landing, first steps and camera against trees and buildings. Skipping leaves hidden by opaque surfaces preserved all 18,499,095 surface and depth words in the three comparisons.
- The freeway cut now keeps grass out of the lane markings. Three of the five road views showed weeds on the paint or asphalt before the change.

**Earlier checks still in effect**

- The entry label uses the unshifted camera. Both walking perspectives found the path between the hedges. The door label stayed still over 50 pictures in each view.
- At 1280 by 720, covering the ground under the hillside hallway removed all 20,846 grass pixels in the room. Two outdoor controls kept all 10,823. An earlier bank view lost one pixel. Across 16 views along the wall ten lost blade tips were within 8 cm of the covered ground. Repeat `tools/turfrooms.mjs` after changes.
- The sun and lamp sheets omit 63 and 36 MiB of color storage. The test of 24 paired sheets compared 707,788,800 depth values without a difference. Check a moving 4K view again. The slower frames in one close view cost more.
- In the Saturday Pier 39 replay, the crowd reserved 18,432 slots for 16,616 arrivals, down from 32,768. Across four places on two days the replay agreed on active positions and visibility every quarter second at 60, 120 and 240 Hz. The navigation test measures the player and speed used by the animation together.

**From the 02:29 build**

- The fence at H11 now ends before the front steps. Four local views show the flight and the opening. The yard pass checked 237,955 approaches including shared margins. It split or trimmed 1,828 lengths on 90 sheets. Every one of the 76,767 nonwood segments in that comparison stayed the same. All 37,730 field samples and fourteen goals passed.
- The three steep entrances passed routes to 49 rooms. Six low roof cells passed 126 tracks with a 20.6 cm maximum step and 2.208 m minimum overhead along the approaches. The four visits in that test reached 66 rooms. The door sweep covers 700 doors and 109 bathrooms. Curtain checks passed 588 cases, and 1,296 comparisons of the two door faces passed with and without a separate grille.
- The local chapter “The service line” shows the change at Alice Marble and two more sites. The check sampled 330,872 positions, including 55,334 marks on 262 courts. At 1600 by 900 a turning camera moved at 2.1 m/s. Across five views we followed 384 points for 30 frames each. The median fluctuation of local contrast fell from 1.30–3.53 to 0.50–0.85 points in 255. Both gates, the divider and the net passed at 60, 120 and 240 Hz.
- In two Golden Gate Bridge samples the observations under 32 cm fell from 168 and 221 to 6 and 16 as arriving groups made room. Across two days 344,447 active positions matched at 60, 120 and 240 Hz. A separate 57,929 matched with changing frame intervals. Keep checking head-on meetings.
- At Pier 39 the movement arrays for 18,432 slots occupied 4.06 MB in the replay, down from 30.67. The two hourly bridge files needed 142,587 bytes in the checked columns after narrowing. The replay checked 8,640 child and minder positions on eight occupied playgrounds after limiting the search for free space to nearby equipment.
- The large clothing pictures start with two close places and grow to fourteen as needed. At 61.3 MiB for the first group they defer up to 256 MiB. All 974,848 compared values matched through a graphics reset. The far lighting scratch peak fell from 100 to 64 MiB. The exit overlay releases 31.64 MiB at 4K after it closes. These are separate allocations.
- An automatic walk through a street entrance now stops on the flat part of the first room. The hall checks include 164 arrivals, route controls and cancellations. The nearest shoe in the stair picture clears the first riser by 8.7 cm. The diagonal doorway in G11 moved along the frontage to fit the model. Its exact placement is inferred.
- The turn under the arch uses a fixed fan above an opening grille. A sweep covered 192 panels in 120 openings. The changed G11 network takes 16 more bytes and retains all 44,783 walk rows. On the two days, 31 visits and one negative control passed at steady and irregular frame times. In a browser replay of a departure and return the two door faces stayed together, with the gate fully open in 254 visible crossing frames.
- At Majestic Avenue, 2,516 of the 29,450 sight lines missed the ground. After closing the wall end they all hit. Ten sheets gained 420 faces at inferred wall ends, with identical walking surfaces.
- The first close outfit has priority over ordinary clothing. Four ordinary image batches can be decoding or waiting at once. The overlap and recovery checks include 14 close people and 1,116 delivery schedules. If an explicit still takes longer than the existing 400 upload passes, it may show the smaller costume until all parts arrive.
- Preparing one large aerial map first lowered the opening map texture allocation from 178.50 to 86.02 MB. The peak with the other five reached 144.48 MB before transfers. Every tested image and smaller level matched, including after a graphics reset. A separate early walk, four resizes and two switches of perspective completed all six maps. On the published page, F to the close character took 431 ms in the early input test. Higher clothing detail took 2.082 seconds, with the transition complete at 2.590.

**New in the 05:57 build**

- The wind shelter for Aquatic Park now reads the actual depth map. The old read returned one depth in all 122,200 cells. A second check refuses a flat map during preparation. Eight pairs of identical frames also confirmed that the final indirect light pass needs only one completed volume, saving 12.36 MB.
- The vehicle texture grows as the camera encounters more bodies and wheels. In a view with 625 cars and 37 close ones, the CPU and GPU buffers each fell from 640 to 128 KiB. Growth keeps the last movement of cars already in the picture.
- The 49-model replay now measures continuous heel, ball and toe contact at 60, 120 and 240 Hz. Use `node tools/life/footplants.mjs`. With individual landing times the worst sidestep in the running test fell from 36.8 to 2.1 mm. The largest turn measured 2.33 mm, the largest distance from a planted shoe 3.03 mm at the far coordinates. Two runners and a walker matched distance in the headless court trial.
- N7 closes 381.56 m of missing quay at the bay. `tools/bake/ground/check-quays.mjs` checked 12,218 samples on each side and 2,002 pairs at M7 and N8. The largest dry difference across each join was 27.1 and 0.9 mm. The two packed files shrank by 800 bytes.
- Two recessed entrances in F9 and F12 now have continuous landings. All 6,351 probes found a solid surface, up from 6,149. The F8 and F9 walking data keep all 74,277 records. The gallery includes the quays, both approaches and the door recesses.
- Walking through two moving doors passed 1,920 trips across 95 entrance and bathroom pairs in 22 buildings. The 799,743 samples at 20, 60, 120 and 240 Hz check the player, handles, leaves and camera. The tightest player distance was 24.35 cm and the tightest camera distance to a leaf was 14.21 cm. Keep checking turns from outdoors and folded doors in close-up.
- In three frames at each rate, the number of dark pixels trailing runners on the court fell from 4,817 to 27 at 60 Hz, 2,371 to six at 120 and 823 to five at 240. We compared with the same poses without image history. The still 4K test had 3,580 high-variation pixels in both builds.
- In the short head-on bridge replay, six Tuesday and ten Saturday observations remain below 32 cm. The 344,447 positions at three rates and 57,929 at variable intervals agreed. Measure display speed separately on a monitor at each refresh rate.
- The walk page cache fell from 74.6 to 20.8 MB on the Union Square route. Releasing the freeway construction arrays saved 69.3 MB after a moving visit. Creating the building indices once in the worker removes a 74 MB temporary copy. An early water survey saved 13 MB on the GPU. These are different points in the visit.
- Grouping distant buildings and freeway bounds preserved 6,038 lists over 126 camera poses. The sampled selection work for two to six views took 0.33 ms instead of 0.67. The revised uploader made 29 calls in place of 1,169 for the same 79,282,176 bytes over 27 frames.
- The full 3072-pixel shadow maps now use 126 MiB of depth storage, down from 252 MiB. Quantising the light positions on the same depth steps kept the roofs steady. The retained and active maps passed 1,260 copies in 420 frames and a simulated graphics reset. Do not shrink the distant tiles on their own. That trial left stripes on roofs.
- Splitting packed street blocks directly avoids a 52.5 MB temporary copy. Its 22 output arrays agreed byte for byte. Sizing the fade table for visible objects took the measured typed storage from 4.80 MB to 2.20 MB. In a separate 31-frame test the uploads fell from 1.47 MB to 148 kB.
- The upright strip between double doors moves with its panels. The camera moves towards the free shoulder and blends its tilt through tight turns. The test of 208 walks covered 21 central seams. It checked physical clearance but missed framing.

**Checked on main since 05:57**

- The walk and run tests now switch between 60, 120 and 240 Hz during each trip. On a clear road and against a wall, all 420 common positions agreed with continuous 240 Hz to within 0.001 mm. In the mixed-rate replay the largest movement of a planted shoe between frames was 0.484 mm on the slope and 1.619 mm on stairs.
- Distant dogs turn 30 times per simulated second. They move and change stride between those decisions. Both groups of dogs agreed at shared times in the 60, 120 and 240 Hz test. The clock pause, picking and rapid camera return also passed.
- The follow camera kept the head and upper body in frame across 208 walks through 13 entrance and bathroom pairs. The new test projects both points in all 96,921 frames. The camera kept at least 14 cm away from the panels. The largest vertical turn at 60 Hz and above was 3.54 degrees in a frame. The full mouse and keyboard test passed on a separate build. Two zoom settings kept the shoulders on screen through 603 frames of entry, turn and exit.
- The leash now follows the same hand pose as the walker through a turn or a change of grade. The test covers 1,260 positions. Separate checks are needed for the collar and the paws on stairs.
- Restoring a lost graphics context between shader checks used to leave an invalid query running. At two different interruption times the corrected renderer made no invalid calls and redrew all 256 test pixels. Fades for tiles without a shadow now request only the surface program. A second tile can still cast with the same material.

**All sessions.** Codex is the lead. The former team stays idle. Only the currently assigned Codex helper works each order. Report each checked piece directly to the lead for review, commit, release and push. The local channel for requests is `node tools/own.mjs ask <your-role> lead "request"`.

The lead handles the two islands, the southern boundary, public rooms and publication. Three Codex helpers cover opening speed and graphics memory, steep entrances and rooms, and the cost of crowds. A helper checks with the lead before writing a shared file or replacing shared data. Use `--files path ...` at the end of a commit command to keep another unfinished change of that role out. A partial commit leaves data for a separate release.

The four handover commits are on `origin/main`. Through the first publication the school walk at Bellevue, the planting and the fallback when lettering is missing were checked. Repeat the shrub scan after ground changes with `node tools/heavy.mjs bake --gb 4 --as lead -- node tools/bake/trees/bushcheck.mjs`.

**Films.** The page can play and record planned films with V. See [film.md](film.md). The owner will specify the final showcase. Run `node tools/changes.mjs --check` to verify the local timeline. It currently pairs 382 views across 49 changes, with 344 shared camera records. Keep the original pictures in local renders and link them from the index. Record the viewpoint, time, version and action when choosing pairs.

**GitHub.** On 27 December the owner approved pushing the four reviewed commits and all future checked commits to the same `origin/main` after every finished piece. Review every outgoing commit for credentials, local paths, personal names, email addresses, restricted pictures and files over 512 KB. Push without force and verify the remote head.

**Next city publication.** Check the H11 steps, the six low roofs, close-up clothing, the courts, bridge spacing and the hillside exit on the published build. Compare opening speed, motion, shoe contact and memory. Test the published build again. See [still-weak.md](still-weak.md).

**The ground holds still.** Nobody bakes ground, yards, trees, bushes or things but the lead; ask with a wish, the lead bakes everybody's sheets together before each publish.

**The expert's 25 points** are in `docs/work/second-pass.md`; nearly all are done. What is missed most now: famous buildings that still wear a front made by rule (`docs/work/landmarks.md`), public rooms and stations outside Market Street and the Mission.

**Usage counts for all of us together.** Check the remaining allowance before every large piece. At 97% finish and commit the checked work. Reserve the rest for final tests, publication and the report. The owner asked for parallel work with separate writers. Coordinate memory and timing in the shared queue.

**News everybody should know**

- Buildings 166,228 to 166,387 are new (`src/world/buildings/known.js`, `tools/bake/houses/stock.mjs`). All old numbers stayed, but thirteen now belong to a new building in the same place: 5416, 20146, 40818, 41677, 46315, 46363, 46371, 47951, 47952, 52746, 74015, 74044, 136939.
- `regions/caltrain`, `regions/falls` and `regions/tanks` are new, so the port of every region after them in the alphabet has moved by one or two: read it from what `tools/desk.mjs` prints.
- A landmark that lies flat takes `flat: true`, a long winding one `along` and `wide` (`docs/work/landmarks.md`): there are only 192 sunlight maps for the whole city.
- Houses were seated anew on the ground; whoever stores a house's height bakes once more.
- The two days on port 5210 were generated against the corrected survey. Keep the 279 checked inputs with them. The island moves from the previous day files have already been accounted for.

| Session (roles) | First, when assigned by the lead | Then | Done means | Waits for |
| --- | --- | --- | --- | --- |
| **life** | test waiting, starting again and reversing on slopes and stairs | Fort Point, bridge contacts, long waits, Market access and traffic queues (778) | compare identical replays at several rates and verify both days | lead for data changes |
| **data** | addresses and shops of the 162 new buildings that have none; real places of the 250 docks of rented bicycles | names of the famous buildings that still wear a front by rule, with size, year and style | a small file under `tools/data/`, told to life, buildings and lead | nothing |
| **buildings** | check the four remaining chimney approaches, hinge clearance and failed visits | remaining steep southern stairs and banked garages, then plain landmarks | exterior, entrances, residents and generated rooms checked against each other | matched ground and town file |
| **interiors** | the first seconds after "Go inside" in the buildings added last; Main Library and Davies Symphony Hall can be entered | rooms in the Palace Hotel (the Garden Court under its glass roof) | the ten cases of `tools/insidetest.mjs` pass on the published page | nothing |
| **freeways** | trace the pause on the first drag and check memory after travel, then repeat the five visits | markings on the street bridges, the color of the ground under viaducts | five visits in a row below 7 s, the picture the same, nothing popping | nothing |
| **soma, civic-center** | check the fixed station steps with riders | finish the public halls with the lead | looked at beside photographs by day and at night | nothing |
| **north-beach** | replay the Chinatown and Union Square entrances on the final pair | Geary Street garage portals and station riders with life | day, night and entry pictures, clear doors and exits | final checks with both days |
| **golden-gate-park, castro, mission** | the figures at fountains, the second stone bridge | Glen Park and Forest Hill stations | as above | nothing |
| **marina, presidio, richmond** | Clement Street and Geary: the shop fronts one knows | Fort Point from inside its yard | as above | nothing |
| **lead** (engine, streets, plants, things, people, play, caltrain, crissy-field, embarcadero, excelsior, falls, headlands, islands, lands-end, ocean-beach, russian-hill, squares) | check the hillside rooms and measure frame times, shoe contact and memory | remaining steep entrances, public interiors and open wishes, then the showcase film as the owner describes it | checked by day, at night and from the air, zoom without a jump | the owner for the film contents |

The lead also looks after the causeway, footbridge and piers in `regions/lake-merced`, the settling tanks in `regions/bayview`, and sunset, west-portal, outer-mission and bernal. Harvest Street sits in the extension of the Excelsior group across the county boundary.

## Times when something must hold still

The current Tuesday and Saturday share the same roads and transit. Do not mix a new day with an older one. Recheck walking links, parking, fitted positions and names before any replacement.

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

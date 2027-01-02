# sf

San Francisco in the browser: 166,000 buildings with rooms behind their windows, 2,000 km of streets, 613,000 trees, and 815,000 residents who have a home, a job and a plan for the day. Drawn with three.js on WebGL2. It runs on static files; there is no server behind it.

![Both towers of the Golden Gate Bridge stand out of the fog, the whole city behind them](docs/pictures/golden-gate.jpg)

Every picture on this page is a frame of the city as the browser draws it. None is a photograph and none was painted over.

## From the whole peninsula to one flower

Six steps down to the same flower bed on Lombard Street. In the page it is one turn of the mouse wheel, without a cut or a loading screen.

| ![The peninsula from high above the bay, fog over the ocean](docs/pictures/zoom-1.jpg) | ![Thousands of houses on Russian Hill and the curved pier of Aquatic Park](docs/pictures/zoom-2.jpg) |
| --- | --- |
| **3,700 m up.** The whole peninsula, Golden Gate Park as a dark strip, fog on the ocean | **1,100 m.** Russian Hill, North Beach and the curved pier of Aquatic Park |
| ![Blocks around Lombard Street with gardens behind the houses](docs/pictures/zoom-3.jpg) | ![The crooked block of Lombard Street from the air](docs/pictures/zoom-4.jpg) |
| **270 m.** Every roof has its own shape, every block its gardens | **110 m.** The crooked block and its eight turns |
| ![Flower beds, a red car in a bend and a pink house, seen from the sidewalk](docs/pictures/zoom-5.jpg) | ![One hydrangea in the bed with the veins of its petals](docs/pictures/zoom-6.jpg) |
| **On the sidewalk.** A car comes down between the beds | **One hydrangea,** down to the veins of its petals |

## Scale and detail

![The rows of the Sunset District, Golden Gate Park and downtown behind them](docs/pictures/sunset.jpg)

The Sunset, with Golden Gate Park and downtown eleven kilometres away. In the whole city stand 166,000 buildings, 613,000 trees of 30 kinds, 394,000 bushes, 300,000 parked cars and 153,000 lamps, signs, hydrants, bicycles and other street things. All of it is 457 MB; a first visit loads 70.

| ![The seven Painted Ladies on Alamo Square with downtown behind them](docs/pictures/ladies.jpg) | ![Shingles, brackets and spindles on two of their gables](docs/pictures/facade.jpg) |
| --- | --- |
| The Painted Ladies on Alamo Square | Two of their gables: shingles, brackets, spindles |
| ![The Bay Bridge leads to downtown](docs/pictures/bay-bridge.jpg) | ![A cable car crosses Hyde and Lombard Street](docs/pictures/cable-car.jpg) |
| The Bay Bridge and downtown in the morning | A cable car on Hyde Street, the gripman at the lever |
| ![Sutro Tower and Twin Peaks, fog on the bay behind downtown](docs/pictures/hills-fog.jpg) | ![The rotunda of the Palace of Fine Arts mirrored in its lagoon](docs/pictures/fine-arts.jpg) |
| Sutro Tower, Twin Peaks and a bay full of fog | The Palace of Fine Arts and its reflection |
| ![The city at night with Market Street as a line of light](docs/pictures/dusk-market.jpg) | ![The Castro Theatre with its neon sign and marquee lit](docs/pictures/castro.jpg) |
| Night over Market Street, seen from the hills | The Castro Theatre once its neon is on |
| ![City Hall at dusk behind rows of pollarded trees](docs/pictures/city-hall.jpg) | ![The gate of Chinatown with green tiles, dragons and lanterns up Grant Avenue](docs/pictures/dragon-gate.jpg) |
| City Hall at dusk | The gate of Chinatown, lanterns up Grant Avenue |
| ![The Ferry Building after sunset, seen across the water](docs/pictures/ferry-dusk.jpg) | ![Children on the swings in Dolores Park](docs/pictures/playground.jpg) |
| The Ferry Building after sunset | Children on the swings in Dolores Park. A click tells who they are and where they live |

## Inside

![A living room: bookshelf, two green armchairs, fruit on the table, trees outside the window, the dining room behind an open door](docs/pictures/room.jpg)

Behind the windows are rooms. "Go inside" on the card of a house takes you in, "Go outside" takes you out again. They are furnished by rule, from the age, the width and the use of the building; none of them copies somebody's real home.

## Look at it

```
node tools/live.mjs
```

serves the published copy at http://localhost:5210. It needs a real graphics card (built and measured on an RTX 4090) and a Chromium browser. Other browsers are untested.

- W A S D moves, faster the higher you are. The wheel zooms, right-drag turns, middle-drag pans.
- A click selects a house, person, car, bus or tree and says what it is. People and cars have buttons: follow, home, work.
- F walks at eye height. Doors open when you walk up to them. "Go inside" is on the card of every house.
- V opens the film desk: planned camera moves, lens, focus, slow motion and events, recorded to a video file ([how](docs/work/film.md)).
- L, or "Quality" at the bottom right, switches between three levels: prototype is fast and rough, for trying out where a camera flies; browsing is for going about; film shows everything there is, and a view you hold still becomes a photograph with ray tracing. `?level=prototype`, `browse` or `film` in the address does the same.
- 1 to 9 jump to places. `[` and `]` change the hour. `?t=21.5` in the address starts at half past nine in the evening, `?day=190` on a Saturday.

## What is measured, and what is made up

- **Measured:** the shape of the land and of every roof (USGS laser survey of 2023), outlines of houses and lots, curbs, street trees with their species, lamps, signs, signals, meters, wires, timetables, traffic counts. More than a hundred pieces are built by hand after photographs and the survey, from City Hall to the piers of the Embarcadero.
- **Made by rule from facts:** the front of an ordinary house (from its year, use, storeys, width and neighbourhood), its rooms, what lies in its yard, the bushes on the hills.
- **Invented:** the residents, their names and their days. They follow the census, surveys of how people spend their time and counts of traffic, but nobody in here is a real person.

What is missing, guessed or unchecked stands in [docs/work/still-weak.md](docs/work/still-weak.md), and who works on what in [docs/work/now.md](docs/work/now.md).

## Build it

Node 24. `npm install`, then `npm run dev` for the page while you work on it. `node tools/live.mjs publish` tests, builds and swaps the copy on port 5210.

The data are not in git: `data/` holds what was downloaded (about 40 GB), `public/world/` what the bakes make of it (about 457 MB, of which a first visit loads 70). [docs/work/data.md](docs/work/data.md) names every source with its licence and the script that fetches it. The bakes are in `tools/bake/`.

| Where | What |
| --- | --- |
| `src/engine/` | the renderer: sky, sun, shadows, bounced light, lamps, fog, water |
| `src/world/` | the city: ground, houses, rooms, trees, street things, freeways, vehicles, people |
| `src/life/`, `src/world/life/` | who lives here and what they do at any minute |
| `src/app/` | camera, selection, panels, films (`src/app/film/`, plans in `films/`) |
| `regions/` | places built by hand, one folder a neighbourhood |
| `tools/` | data, bakes, tests, captures |
| [docs/work/full-city.md](docs/work/full-city.md) | the plan, and how several sessions build side by side |
| [docs/work/prompt.md](docs/work/prompt.md) | the prompt that starts such a session |
| [docs/learning/lessons.md](docs/learning/lessons.md) | traps already stepped into |

## Sources and thanks

- Map: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), Open Database License.
- Land, houses, lots, trees, lamps, signs, traffic: City and County of San Francisco, [DataSF](https://datasf.org), Public Domain Dedication.
- Laser survey, terrain: USGS 3D Elevation Program. Aerial pictures, used to read colours: USDA NAIP. Both public domain.
- Timetables: [Cal-ITP GTFS-Ingest Pipeline Dataset](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset), Creative Commons Attribution.
- People are built on [Microsoft Rocketbox](https://github.com/microsoft/Microsoft-Rocketbox), MIT.
- Stars: Yale Bright Star Catalogue. Sun, moon and planets: NASA/JPL.
- Photographs from Wikimedia Commons, KartaView, Panoramax and the Library of Congress were looked at and measured, never copied into the page. Their authors are listed beside them in `data/raw/photos/*/credits.json`.

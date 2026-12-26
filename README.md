# sf

San Francisco in the browser: 166,000 buildings, 2,000 km of streets, about 600,000 trees, and residents who have a home, a job and a plan for the day. Drawn with three.js on WebGL2. It runs on static files; there is no server behind it.

![A cable car climbs Hyde Street, Alcatraz behind it: a frame of the page, not a photograph](docs/hyde-street.jpg)

## Look at it

```
node tools/live.mjs
```

serves the published copy at http://localhost:5210. It needs a real graphics card (built and measured on an RTX 4090) and a Chromium browser. Other browsers are untested.

- W A S D moves, faster the higher you are. The wheel zooms, right-drag turns, middle-drag pans.
- A click selects a house, person, car, bus or tree and says what it is. People and cars have buttons: follow, home, work.
- F walks at eye height. Doors open when you walk up to them. "Go inside" is on the card of every house.
- V opens the film desk: planned camera moves, lens, focus, slow motion and events, recorded to a video file ([how](docs/work/film.md)).
- 1 to 9 jump to places. `[` and `]` change the hour. `?t=21.5` in the address starts at half past nine in the evening, `?day=190` on a Saturday.

## What is measured, and what is made up

- **Measured:** the shape of the land and of every roof (USGS laser survey of 2023), outlines of houses and lots, curbs, street trees with their species, lamps, signs, signals, meters, wires, timetables, traffic counts. More than a hundred pieces are built by hand after photographs and the survey, from City Hall to the piers of the Embarcadero.
- **Made by rule from facts:** the front of an ordinary house (from its year, use, storeys, width and neighbourhood), its rooms, what lies in its yard, the bushes on the hills.
- **Invented:** the residents, their names and their days. They follow the census, surveys of how people spend their time and counts of traffic, but nobody in here is a real person.

What is missing, guessed or unchecked stands in [docs/work/still-weak.md](docs/work/still-weak.md), and who works on what in [docs/work/now.md](docs/work/now.md).

## Build it

Node 24. `npm install`, then `npm run dev` for the page while you work on it. `node tools/live.mjs publish` tests, builds and swaps the copy on port 5210.

The data are not in git: `data/` holds what was downloaded (about 40 GB), `public/world/` what the bakes make of it (about 450 MB, of which a first visit loads 73). [docs/work/data.md](docs/work/data.md) names every source with its licence and the script that fetches it. The bakes are in `tools/bake/`.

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

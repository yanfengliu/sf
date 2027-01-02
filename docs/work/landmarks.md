# Famous buildings: brief and interface

The buildings by which people know San Francisco, in every region: City Hall, the Palace of Fine Arts, the ballpark, the windmills. Rules cannot make them, so each is modelled by hand from measurements and photographs. A hundred of them have to fit into the page without slowing it down, so each comes in two versions: a far one that is always there, and a near one that is built when somebody comes close and dropped when they leave.

The bar: somebody who models architecture for a living is impressed, and somebody who works in the building finds nothing wrong. From the sidewalk in front of it the picture has to read as a photograph; from Twin Peaks the outline has to be right to the last finial. "Good for a browser" is not the bar.

`regions/README.md` says what else a region may write (ordinary houses, trees, squares, street things) and how a photograph is turned into measurements. `src/world/assets/landmarks/` holds the tools. First example: `regions/civic-center/peace-pagoda.js`. Bigger ones in the old form, without versions: `regions/north-beach/*.js`, `src/world/assets/landmarks/{churches,towers,ghirardelli}.js`.

## What you write

`regions/<region>/famous.js` is a light list that the page reads at the start. No building code in it, no imports but plain numbers.

```js
export default [{
  id: 'city-hall', name: 'City Hall', text: 'Opened 1915\nArchitects: Bakewell and Brown',   // what a click shows: facts, short lines
  at: [44, 2464], ground: 17.6,             // its middle, and the height of the ground there (metres above the sea)
  r: 86, top: 94,                           // the upright cylinder it fits into: radius, height above the ground. As small as possible, one sunlight map covers it
  face: [1, 0.17],                          // the direction in which its front looks (for the views of the stage)
  over: [[44, 2464]],                       // a point inside every house of the rules that has to go; free: true if there is none
  ring: [[x, z], …],                        // its ground plan, for the outline a click draws. Left out: that of the largest house in `over`
  walls: [[[x, z], …], …],                  // what nobody walks through. Left out: the ring. [] for something open like an arcade
  doors: [[x, y, z, heading], …],           // the entrances that are in use, main one first; heading: degrees clockwise from north in which one looks when stepping out. The residents will use them
  near: 4,                                  // only if needed: from how many pixels a metre covers the near version is wanted (2)
  flat: true,                               // for what lies flat (tracks): no sunlight map of its own. There are 192 of these for the whole city; a landmark under 5 m needs none either
  along: [[x, z], …], wide: 22,             // for what is long and winding: places on it and how far around them it reaches, instead of the distance to a circle
  open: () => import('./city-hall.js'),
}];
```

The building itself, in a file (or a folder) of its own:

```js
import { STY, win } from '../../src/world/assets/landmarks/styles.js';
import { mould, letters, … } from '../../src/world/assets/landmarks/kit.js';
export default (ctx, near) => {
  const G = ctx.geo(), F = ctx.geo(), W = ctx.thin();              // the mass; fine detail; thin members (rails, cables, flagpoles)
  G.use(0xc9c4b6, { sty: STY.ashlar, rough: 0.8 }); G.box(…);
  ctx.put('city hall', G);                                         // up to about ten pieces, each culled by itself: wings, dome, roofs …
  if (near) { ctx.put('balusters', F, { feature: 0.12 }); ctx.wires('rails', W, { round: true }); }   // feature: metres that must cover a pixel before the piece is drawn
  ctx.flood([x, y, z], [tx, ty, tz], { cd: 40000, tone: 1 });      // what shines at night, alike in both versions
};
```

It runs in a helper without a page, twice: `near` false and `near` true. No `document`, no three.js scene, no materials, no `ctx.e`. No `ctx.tile`: the stream gives every building its own sunlight map. `ctx.lamp` and `ctx.rope` are not for here (street lamps go into `things.js`).

| | far | near |
| --- | --- | --- |
| seen | always, up to the horizon, from about 500 m | nearer than about 500 m, or zoomed in |
| triangles | at most 6,000 | at most 250,000, better 100,000; what is small goes into pieces with `feature` |
| thin members | 300 | 2,000 |
| time to build | | at most 0.4 s |

They dissolve into each other in front of everybody's eyes. So the outline, the colours and the rhythm of light and dark must be the same: same roofs, same columns (a column in the far version is an eight-sided prism), same windows. Windows in the far version are a window style on a flat wall; keep it for the plain walls of the near version too, and cut real openings only where people stand in front of them.

## Tools

- `mesh.js`: `Geo`, the writer: `use(colour, { sty, rough, seed, ex, ao })`, `at(x, y, z, turn)`, `box quad tri wall prism loft skin lathe cyl tube beam sweep arcade gable hip pyramid teeth`. Outlines are lists of [x, z]; walls run left to right as seen from outside (`ccw(P)` brings any outline into that order). `lathe` with the profile from the bottom up shows its outside, from the top down its inside.
- `styles.js`: surfaces. `plain(name, kind, …)` a material with joints and weathering, `win(name, …)` a repeating window with depth, bars, blinds, lights at night. Reuse what is there (`STY`), at most twelve new ones a building; their names begin with the building's (`chArch`). There is room for 1,000 in the whole city.
- `parts.js`: `frame(x, z, turn)` a local system of axes with `w(x, y, z)` for its world place, `column`, `urn`, `disc`, `quoins`, `clock`, `cross`.
- `kit.js`: tools for classical buildings: `mould` (a profile along a line, mitred), `arched`, `pierce` (a wall with holes), `annulus`, `hood`, `dentils`, `corinth` (a Corinthian column with its leaves), `egg`, `letters`, `numerals`, `flag`, `noise`, `age` (dirt that runs down below ledges). It belongs to the lead: what you need besides goes into `regions/<region>/kit.js`; good things come over later.
- Colours are albedo in even light. A sunlit photograph shows a wall one to two steps too light and too yellow: granite and limestone 0xb5b0a4 to 0xc9c4b6, white paint 0xd9d6cc, terracotta tile 0x9a5f45, green copper 0x6f8f7f. Compare beside a photograph, in sun and in shade.
- No two faces in one plane (at least 5 mm apart), no holes one can look through, nothing that ends in the air. Set the foot of the walls at least 1 m below the lowest ground around.
- Clocks: `ctx.hands(name, faces, colour)`. Floodlights: a lit wall is right at 6 to 12 cd/m², a clock 60, a sign 150 to 300. They throw no shadows: tilt the normals of what lies above them, or keep the reach short.
- Openings of a wall style (`win`): `arch` is the height of a round head as a share of the cell; below zero the opening is round at both ends, so `open` as a square with `arch: -radius` gives a round hole (`regions/golden-gate-park/copper.js`, the skin of the de Young).
- `regions/golden-gate-park/coarse.js`: `coarse(G, 0.35, { rot })` makes the far version of a rich model by itself. `src/world/assets/landmarks/{rocks,timber}.js`: boulders and wooden beams for anybody. After dark `ctx.flood(from, to, { cd, wide, reach })` and `ctx.glow(at, { cd, reach })` are lamps that light what stands around them; `Geo.use(colour, { ex })` makes a surface glow by itself (35 a floodlit wall, 120 a lit sign), warm white or, with 1 as the fourth value of a plain style's `weather`, amber.
- `landmark.mjs` compares outlines only: windows or doors missing from the far version, or missing from both, pass unnoticed, so look at both versions side by side on the stage. The far version is built first and in the same module: a cache filled with `??=` must never keep a result that belongs to one version only.

## Measuring

1. `node tools/scanpic.mjs <x> <z> <r> [--turn -9.4]` draws the laser scan of 2023 from above with a grid in metres, `--from e|s|w|n|<degrees>` from the side like an architect's elevation, `--deep a,b` cuts a slice out of it, `--round` gives the profile of a dome as numbers. A hundred points a square metre: cornices, columns, statues and flagpoles are in it. Everything that shows in the scan is measured there and nowhere else.
2. Photographs for study: `python -I tools/commons.py search "San Francisco City Hall" ` and `… fetch landmarks/city-hall 1600 "File:…"` (Wikimedia Commons, freely licensed, credits are kept; to look at only, never a texture, never into git). `node tools/trace.mjs photos <x> <z>` lists street photographs. For old buildings the Library of Congress has measured drawings (HABS), the city has landmark reports. No Google Street View, no real-estate photographs, no plans of private homes.
3. Counts before sizes: bays, columns, steps, storeys, panes. Write them and where they come from into `regions/<region>/notes.md`.
4. What cannot be found out is guessed like the rest of the building and noted as a guess.

## Looking

```powershell
node tools/desk.mjs region:<region>[,region:<second>]     # in the background, keeps running: your test page and capture browser. The first region gives the ports
node tools/landmark.mjs <region> [id]                     # no browser: sizes, limits, corners outside the cylinder, whether far and near have the same outline
node tools/pics.mjs region:<region> <region>/<id> front street above --beside data/raw/photos/landmarks/<id>/a.jpg,data/raw/photos/landmarks/<id>/b.jpg
node tools/heavy.mjs gpu --as region:<region> -- node tools/pics.mjs region:<region> city "x,~1.7,z;x,~8,z;60" name="…"
```

- Views of the stage: `front left back right street corner door above plan far km`; or any place with `--at "x,~1.7,z;x,~8,z;50"` (where the eye is; what it looks at; the angle). `--far` shows only the far version, `--near` only the near one; look at both from the same place and lay them over each other. `--t 22` is night, `--t 19.5` low sun.
- Beside a photograph: stand where the photographer stood, same height, same angle, and put the two next to each other. Then look at what is wrong, not at what is right. Do it for at least three photographs of every building.
- The stage takes about 1 GB of graphics memory, the whole city 4 GB. Six sessions share one card with 24 GB. So: work on the stage; look at the city only when a building is done, always through `node tools/heavy.mjs gpu --as region:<region> -- …`, and never keep a second page open.
- In the city: does it stand on the ground on all sides, do trees or cars stand in it, are lamps and signs in front of doors (`things.js`, `trees.js`), does the square in front fit (`ground.js`)?

## Done means

- `tools/landmark.mjs` finds nothing wrong.
- Three photographs beside three pictures from the same places, by day; one by night; far and near version from the same place without a visible difference.
- A stranger who knows the building recognizes the far version from two kilometres.
- Entry in `notes.md`: sources, what is measured, what is guessed, what is weak.
- Commit after every building: `node tools/own.mjs commit region:<region> "City Hall, …" "Co-Authored-By: …"`. Then tell the lead: `node tools/own.mjs ask region:<region> lead "ready to publish: …"`. Only the lead publishes.
- After a building comes what stands around it: its square, steps, flagpoles, fountains, the trees in the right rows. Then the next one.

## Who builds what

Regions and their sheets are in `docs/work/full-city.md`. The places are in the local system of metres (x east, z south).

| Session | Region | Buildings, in the order in which they are missed |
| --- | --- | --- |
| 1 | civic-center | City Hall (37, 2463) with its square; War Memorial Opera House and Veterans Building with the court between them; Davies Symphony Hall; Main Library, Asian Art Museum, Bill Graham Auditorium; St. Mary's Cathedral; Japantown's Peace Plaza; the federal and state buildings; Glide, Fillmore, Great American Music Hall |
| 1 | soma | Oracle Park (2679, 2524); Chase Center (2827, 3699); SFMOMA (1644, 1743), Yerba Buena Gardens, Moscone Center, Metreon, Contemporary Jewish Museum, St. Patrick's; Salesforce Transit Center with the park on its roof; Old Mint; Caltrain station and yard; Rincon Center; the piers of the Embarcadero, the drawbridge on Third Street, the sign and the bow and arrow on Rincon Park |
| 2 | marina | Palace of Fine Arts (-2559, -140) with its lagoon; Fort Mason; the yacht harbour with St. Francis Yacht Club and Wave Organ; Haas-Lilienthal House; Lyon Street Steps, Swedenborgian Church, the mansions along Broadway |
| 2 | presidio | Fort Point (-5064, -969); Main Post with barracks and Officers' Club; Letterman Digital Arts Center; Crissy Field's hangars; Presidio Tunnel Tops; the cemetery; Battery Chamberlin and Baker Beach; Lands End's lookouts |
| 2 | richmond | Legion of Honor (-7143, 1927); Cliff House, Sutro Baths, Lookout; Temple Emanu-El; Holy Virgin Cathedral on Geary; Balboa and Alexandria Theatres; the row on Clement Street |
| 3 | golden-gate-park | Conservatory of Flowers (-3561, 3228); de Young (-4309, 3354) with its tower; Academy of Sciences with the living roof; Music Concourse with its bandshell; Japanese Tea Garden; McLaren Lodge; both windmills and Beach Chalet; Kezar; Sharon Building and carousel; Stow Lake's boathouse; Portals of the Past |
| 3 | castro | Castro Theatre (-1334, 4391); the flag at Harvey Milk Plaza; Pink Triangle's slope; Corona Heights with the Randall Museum; Twin Peaks' lookout; UCSF on Parnassus; Haight Street's corner houses; Kite Hill |
| 3 | mission | Mission Dolores and its basilica; the Women's Building with its mural; the Armory; Roxie, New Mission and Victoria Theatres; Dolores Park's bridge, bell and tennis courts; General Hospital; Balmy Alley and Clarion Alley (own paintings in their spirit, no copies); Anchor's old brewery; 16th and 24th Street plazas |
| later | sunset, west-portal, lake-merced, outer-mission, bernal, excelsior, bayview, islands | Zoo and Fleishhacker's bathhouse portal; West Portal station and theatre; San Francisco State, Stonestown, Fort Funston; Cow Palace, McLaren Park's amphitheatre, Bernal Hill's sutrito tower; City College, Balboa Park; Hunters Point's crane, Opera House of Bayview, Candlestick; Treasure Island's Building 1 and hangars, Yerba Buena's lighthouse |

## Standing already

Every entry of `regions/*/famous.js` and `src/world/assets/landmarks/`. What a session adds goes here with its commit.

| Region | Stands |
| --- | --- |
| civic-center | City Hall with garden and plaza, Opera House, Veterans Building and their court, Civic Auditorium, Asian Art Museum, St. Mary's Cathedral, Peace Pagoda |
| soma, Market Street | Oracle Park, Chase Center with its plaza, Flood Building, One Powell, Emporium and San Francisco Centre, Hallidie Plaza, the turntable at Powell Street, Transit Center with the garden on its roof, square and gondola, 181 Fremont, the San Francisco Museum of Modern Art |
| north-beach, downtown | Union Square, Dewey Monument, Pier 39 (ten entries), plaza before the Ferry Building, Filbert Steps, stairs at the south portal of the Stockton Tunnel, the Fairmont and the Mark Hopkins on Nob Hill |
| embarcadero | Fronts of Piers 35, 33, 31, 29, 23, 19, 17, 15, 9, 5, 3, 1½, 1, 26, 28 and 38, thirteen sheds, two halls, two annexes, office blocks; the cruise terminal on Pier 27 with its yard, boarding bridge and the plaza before it; promenade with tracks, platforms and shelters |
| marina, presidio, richmond | Palace of Fine Arts, Fort Point, visitor plaza of the Golden Gate Bridge (Round House, Welcome Center, café, rest rooms, shelter), Legion of Honor with The Thinker, Cliff House with Camera Obscura and rocks, St. Ignatius, Temple Emanu-El, Holy Virgin Cathedral |
| golden-gate-park, castro, mission | Conservatory of Flowers, de Young, two stone bridges at Stow Lake, the Japanese Tea Garden, Academy of Sciences, both windmills with the tulip garden, Castro Theatre, Mission Dolores (old church, basilica, garden) |
| ocean-beach, headlands | Sea wall, promenade and sand; Battery Spencer |
| crissy-field | Marsh with its bridge and boardwalk, promenade with rope fence, the Coast Guard station with its pier |
| lands-end | Ruins of the Sutro Baths, the cliff behind them with its two tunnels, Seal Rocks, Louis' |
| built into the page | Golden Gate and Bay Bridge, Alcatraz, Coit Tower, Transamerica Pyramid and the tall towers, Sutro Tower, Ferry Building, Grace Cathedral, Saints Peter and Paul, Ghirardelli Square, the island in the bay |
| lake-merced | The African Savanna of the zoo (two meadows with fences, giraffe lodge, zebra barn, sunk deck between two pools with its rocks, dead trees, poles for branches) and the zoo's entry houses (shop, tickets, washrooms, education center); what of the zoo is still missing stands in regions/lake-merced/notes.md |

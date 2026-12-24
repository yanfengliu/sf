# The houses

This is the design and the notebook of the `buildings` session. The plan it belongs to is [full-city.md](full-city.md). What is finished, measured and weak stands at the end and is kept current.

## In one paragraph

Every house of San Francisco is grown from a few facts (outline, height, year, use, number of homes, garages, shops) and a seed. A house is a pure function: the same facts give the same house in Node, in a helper of the page and in the page, so nothing but the facts is stored. Three levels of geometry and one far version, drawn by a shader on plain walls, dissolve into one another. They share the same rules for style, floors, shops and lamps, so a house keeps its outline, its colours and its lit windows as you come closer.

## How a house is made

| Step | File |
|---|---|
| facts of 165,846 houses → `public/world/homes/*.bin` | `tools/bake/city.mjs`, read by `src/world/town/record.js` |
| facts of the shops → `public/world/shops.bin` | `tools/bake/shops.mjs`, read by `src/world/buildings/shops.js` |
| what a house of that age, size and use looks like | `src/world/buildings/style.js` |
| floor levels and street sides | `src/world/buildings/levels.js` |
| walls, bays, cornices, doors, roofs | `house.js`, `parts.js` |
| shops: who is behind which glass, and how the front looks | `shops.js` (rules), `trades.js` (what a trade sells and is called), `front.js` (geometry) |
| lettering | `type/` |
| surfaces, painted rooms, notices, tiles, neon | `material.js` |
| what burns at night, in real units | `lights.js` |
| houses built by hand | `block.js`, `hyde.js`, `kit.js`, and `regions/*/` |
| far away: a wall is four numbers, windows and shops are drawn by the shader | `src/world/town/massing.js`, `town/material.js` |

Level 0 reaches to 62 m, level 1 to 170 m, level 2 to 560 m, then the far version. `R` in `house.js` is one stream of random numbers that every level draws in the same order; details that only the closest level has take theirs from `Q`. Whoever adds something to a house has to keep to that, or the levels stop agreeing.

## Shops

`tools/bake/shops.mjs` puts 12,170 shops with 10,371 different names into 7,860 houses. It takes the open map first (name, trade, position), then the city's list of kitchens and its register of businesses for houses the map says nothing about, finds the house by position or address, the wall by the nearest street side, and the place along the wall in metres. Owners' names are never used. The table holds only name, trade, place and a few bits; the front is grown from them.

Rules (`shops.js`): the front is divided among the shops by the usual width of their trade, a door to the floors above keeps its place at one end, a corner shop looks into both streets. Material, frame, base, transom, recess, awning, sign, blade sign, goods on the sidewalk and typeface follow from trade, decade of the house and quarter: Chinatown gets tall signs with characters, box awnings and crates of vegetables, North Beach green, white and red cloth and gilded letters, the Mission bright boards and folding gates, Union Street painted wood and slim letters. Well-known places have their real colours in `CHAINS`, without their logos.

## Shops by hand

Region sessions can state for every house what stands in reality. In `regions/<region>/houses.js`:

```js
record: { shops: [
  { name: 'Molinari Delicatessen', trade: 'deli', w: 7.5, no: 373, street: 'Columbus Ave', look: { fam: 'wood', frame: '1F5A3A', awning: 'slope', cloth: '1F5A3A', stripe: 'F2EFE4', sign: 'none', face: 'deco' } },
  { door: 1, w: 1.4, gate: true },
  { name: 'Eastern Bakery', zh: '東亞餅家', trade: 'bakery', look: { blade: 'neon' } },
] }
```

The list goes from left to right as seen from the street. `side: 1` puts a shop into the next street side (0 is the longest). `door: 1` is the door to the floors above, `gate` its iron gate. `w` in metres is optional; the rest of the width is shared out.

`trade` is one of the names in `trades.js`; it decides the room behind the glass. Everything in `look` is optional and wins over the rules. Colours are six hex figures.

| Word | Values |
|---|---|
| `fam` | `wood` `tile` `alu` `stone` `steel`: what the front is built of |
| `frame` | colour of the frames |
| `base` | `{ k: 'panel' / 'tile' / 'stone', col, h, tile }`: the part under the glass; `tile`: 0 to 11, kinds of tile |
| `pane` | widest pane in metres |
| `trans` | `lights` small panes, `board` closed, `clear` one long pane, `''` none; `ribbed: 1` for ribbed glass; `light` height |
| `door`, `two`, `rec`, `splay` | place of the door 0 to 1, two leaves, depth of the recess, how far its sides slant |
| `mosaic`, `step` | floor of the recess, a step |
| `sign` | `none` `board` `band` `box` (lit) `boxawning` `letters` |
| `board`, `ink`, `accent` | colours of sign, letters and small line |
| `face`, `hanFace` | typeface: `sans cond heavy round geo serif roman fat west slab script brush formal deco hand`; `kai` or `ming` |
| `awning`, `cloth`, `stripe`, `out` | `slope` `box` `dome` or `''`, its colours, how far it stands out |
| `blade`, `bladeAt` | `tall` `box` `board` `neon` or `''`, at the left (0) or right end (1) |
| `lamps`, `neon`, `onGlass`, `papers` | goose-neck lamps, an OPEN sign, the name on the glass, number of notices |
| `goods` | crates on the sidewalk 0 to 3 |
| `open`, `shut`, `cover` | front without glass, closed for good, 4 slats, 6 papered over |

In a house built with `kit.js` a front is a hole of the wall, beside `win`, `door` and `garage`:

```js
const F = y.wall(a, b, y0, y1, [ y.shop(0.3, 6.4, 16.1, { name, zh, trade, no, street, year, look }), y.win(…) ], { ground });
y.letters(F, 'BOOKSELLERS & PUBLISHERS', s, y, cap, { face: 'roman', col: 'E0C070' }); // s: middle, y: foot of the letters, cap: their height, all in metres
y.upright(F, '書店', s, y1, size);                                                      // from y1 downwards
```

`y.shop(s0, s1, top, …)`: `top` is the height of the ceiling line above which the wall goes on.

**Lettering.** `type/text.js` writes any text in 15 Latin faces, two Chinese ones, and Korean, Japanese and Cyrillic: `write(F, text, { face, s, y, cap, align, d, col, on, how, bold, track, max, light })`, `how` one of `paint cut neon gold line glow`. The sheet holds 2,434 letters and 272 Chinese characters (386 KB). It is made by `tools/bake/houses/type.mjs` from the names in the shop table and from `HAN`/`EXTRA` in `type/han.js`; a character that is not there is left out and reported by `has(face, text)`, so add it to `EXTRA` and ask for a new sheet.

## `openings(record)`: the contract with the rooms

`import { openings } from 'src/world/buildings/openings.js'` runs the generator and returns every window, door, garage and shop front as it was drawn, hand-made houses included, in 2 ms a house. One entry: `{ kind, a, b, n, y0, y1, w, cover, seed, … }` in the axes of the record, a → b with the inside of the house on the left, `n` outward, a and b where glass or leaf stand. The whole list of words is at the top of that file. `levelsOf(r, styleOf(r))` in `levels.js` gives the floor levels.

Near houses are drawn in five parts: the house, and the glass of its four sides. `sf.town.panes(i, k, away)` (house number `i`, side `k`) and `sf.homes.panes(i, k, away)` for the detailed ones dissolve the glass of a side in 0.4 s or bring it back; glass that is away throws no shadow, and stays away when the house changes its level. The glass of every pane that can go has a line in `openings`.

## Light at night

`lights.js` uses real numbers: one candela per square metre is 0.00017 in the unit of the engine, where a white wall in the noon sun is 5.7. A lit room is 330, a shop 480, a lit sign 520, neon 900 and a bare bulb 4,000. Which windows are lit depends on the hour and the house: 36 % in the evening, 8 % at midnight, 26 % before dawn; shops 92 %, 36 %, 55 %. Far away, windows that share a pixel are joined in groups with the same mean and scatter, so the city twinkles at every distance and never gets brighter or darker. All of this waits for `uNight`, which the engine sets.

## Checked

See the end of this file; every number there says how it was measured.

## For the film

- **Stockton Street between Broadway and Vallejo, eye level, towards the south (999, 676):** red and yellow box awnings with characters, tall signs over the sidewalk, crates of oranges and greens.
- **Columbus Avenue at Vallejo (986, 262):** Caffè Greco with its green frames and tiled base; at dusk the row of lit fronts under dark flats.
- **Grant Avenue at Vallejo (1089, 323):** The Saloon, the oldest bar of the city.
- **From the air at night, 275 m over the Tenderloin (500, 2600), looking north-east:** the shopping streets draw the grid with lines of light.

## Sources and licences

- Outlines, heights, ages, uses, businesses, kitchens: City and County of San Francisco, public domain (PDDL).
- Names and places of shops: © OpenStreetMap contributors, ODbL.
- Typefaces of the lettering sheet: SIL Open Font License 1.1; the list with authors is in `tools/bake/houses/type.mjs`.
- Photographs (Library of Congress, Wikimedia Commons, Openverse) were only looked at. No texture, picture or logo was copied.

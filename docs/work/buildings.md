# The houses

This is the design and the notebook of the `buildings` session. The plan it belongs to is [full-city.md](full-city.md). What is finished, measured and weak stands at the end and is kept current.

## In one paragraph

Every house of San Francisco is grown from a few facts (outline, height, year, use, number of homes, garages, shops) and a seed. A house is a pure function: the same facts give the same house in Node, in a helper of the page and in the page, so nothing but the facts is stored. Three levels of geometry and one far version, drawn by a shader on plain walls, dissolve into one another. They share the same rules for style, floors, shops and lamps, so a house keeps its outline, its colours and its lit windows as you come closer.

## How a house is made

| Step | File |
|---|---|
| facts of 166,388 houses → `public/world/homes/*.bin` | `tools/bake/city.mjs`, read by `src/world/town/record.js`; what goes into them: *Order of the bakes* below |
| facts of the shops → `public/world/shops.bin` | `tools/bake/shops.mjs`, read by `src/world/buildings/shops.js` |
| 57 kinds of houses with their proportions, windows, bays, colours | `src/world/buildings/types.js` |
| what this one of its kind looks like | `style.js` |
| roofs, light wells, floor levels, street sides, bays | `levels.js`, `src/world/town/roof.js` |
| walls, bays, cornices, doors | `house.js`, `parts.js`, `fronts.js` (stairs, porticos, crests, spandrels, balconies and belts of towers) |
| strips of tiles, gables and hips over the fronts of the builder rows | `rooflines.js` |
| a tower on its base, with an outline and axes of its own | `towers.js` |
| how the best known tall buildings are dressed (141 lines) | `skyline.js` |
| what stands behind and on the roof: stairs, decks, porches, escapes, uneven windows, terraces, solar panels | `rears.js` |
| front doors, gates and shop doors that open | `doors.js` (which leaves a house has), `swing.js` (their motion), `parted.js` |
| shops: who is behind which glass, and how the front looks | `shops.js` (rules), `trades.js` (what a trade sells and is called), `front.js` (geometry) |
| lettering | `type/` |
| surfaces, painted rooms, notices, tiles, neon | `material.js` |
| what burns at night, in real units | `lights.js` |
| which painted windows burn for whom | `lives.js` |
| houses built by hand | `block.js`, `hyde.js`, `ladies.js`, `kavanaugh.js`, `health.js`, `pagodas.js`, with the tools of `kit.js` and `carpentry.js`, and `regions/*/` |
| what somebody knows about a house | `known.js` (kind, colours, front), `tools/bake/houses/outlines.mjs` (corners the survey drew wrong) |
| far away: a wall is four numbers, windows and shops are drawn by the shader | `src/world/town/massing.js`, `town/material.js` |

Level 0 reaches to 62 m, level 1 to 170 m, level 2 to 560 m, then the far version. A block with a tower whose uprights stand closer than 2.6 m turns to the far version sooner, in proportion (`fine` in `town/index.js`; 50 California Street with 1.62 m at 350 m): as thin as a pixel, real uprights jumped from frame to frame. The far version fades them to their mean between five and two and a half pixels (`wp` in `town/material.js`). `flicker.mjs` from the water, 670 m away: 10.4 before, under 3 now. `R` in `house.js` is one stream of random numbers that every level draws in the same order; details that only the closest level has take theirs from `Q`. Whoever adds something to a house has to keep to that, or the levels stop agreeing.

## Kinds of houses

`types.js` holds 57 kinds, from the Italianate of 1870 to the glass towers of 2020, each with the shares of its variants. Which house is which decides `tools/bake/houses/kinds.mjs` from facts only: year, floors, width of the front, homes, use, class of the assessor, the material the city's survey names, whether neighbours touch, and the quarter. The builder rows of the Sunset are found as rows: the same builder's year, width and height side by side. The variant (gable or false front, bay left or right, arched or square, which crest) comes from the seed, which comes from the place, so a new bake does not change a house. Neighbours that would come out alike are pushed apart, except where one builder really built them alike.

The shares inside a kind are estimates from photographs, not counts.

**Rooflines of the builder rows.** Hardly any house of the Sunset shows the street its flat roof, and no two neighbours have the same outline. `st.roofs = { strip, gable }` says what a front wears: a strip of tiles or slates that climbs over the parapet (`over: 'all' | 'half'`), a gable or a hip over the half with the living room. `split` in `types.js` gives a front one wide living-room window and one narrow opening beside it, `juliet` a tall door behind a small iron railing, `pairs` makes the two flats over a garage that builders put up by the hundred after 1936 (two wide windows a floor, the half over the garage a step forward). The detailed house, its light version and the far version all ask `roofsOf` in `rooflines.js`.

**What a record carries beyond outline, height and roof:** `type` (kind), `yard` (depth of the front yard in metres) and `fall` (how much higher the ground lies at its end than at the door), `mood` (which set of colours), `wall` (colour of the front as the aerials saw it, in Lab, not RGB), `rd` (the second tone of the roof and its share), `wells` (light wells, for the far version), `shops` and `strings` (lanterns), `towers` and `tall` (how high the whole building is). Every wall `e[i]` has its sort `k`: `f` on a street, `o` open, `a` beside a house nearby (`tight` within 3 m), `p` against a neighbour (`nb` how high he is), and `g`, the line of the ground along it.

## Houses somebody knows

Three ways to say what stands there in reality, from the cheapest to the dearest:

- **Facts.** `known.js`: `{ at: [x, z], type, name, front, set }`, found by the middle of the outline (2.5 m). `set` overrides any field of the record. Regions do the same in `regions/<region>/houses.js` and win.
- **Outline.** `outlines.mjs` takes single corners out of an outline of the survey, for example the front stairs that were mapped as part of the house. Number, order and place key of every house stay. Then `city.mjs`; the roof of single houses again with `roofs.mjs --only x0,z0,x1,z1` (seconds).
- **By hand.** `set: { traced: 'name' }` hands the house to a function: `name(record, level)` returns the finished geometry.

**Bodies.** A house built by hand from several boxes has walls inside its own rooms. `k.mass([[u, v], …], y0, y1)` (or `[u0, v0, u1, v1]`) says before the walls are drawn: here the house is solid. `k.wall` and `k.box` then leave out what lies inside a body, and nothing else changes. For the eleven houses on Lombard and Hyde that took 540 m² of hidden walls down to 22 m², while 2,600 rays a house from outside hit the same surfaces as before (`tools/bake/interiors/strays.mjs` measures it).

## A courtyard on Treasure Island

The C3.4 replacement keeps its existing town slot. The registered shell in `regions/islands/portico.js` supplies the footprint, main levels, three public doors and garage to both the site and the house. `regions/islands/houses.js` assigns the exterior in `src/world/buildings/portico.js` by a point inside that outline. Publish those edits together with the replaced row of `homes/0.bin` and the fitted ground. There is no new ID. Only the avenue name is used on the card.

The public [site drawing](https://media.api.sf.gov/documents/011024_9_SBE_Update.pdf#page=129) and [exterior study](https://media.api.sf.gov/documents/2023_Vertical_SBE_Reports_Combined.pdf#page=30) informed the court, entrances and finishes. The [city’s 2025 account](https://media.api.sf.gov/documents/City__County_of_San_Francisco_IRFDNo.1_TIRB_Ser2025B_OS.pdf#page=418) gives six storeys and 148 homes. Window positions, heights, equipment and planting are estimates. The rooms are fictional. The garage is represented at the entrance. The underground parking deck is omitted.

After the site fit, run `node tools/heavy.mjs bake --as buildings --gb 4 -- node tools/bake/houses/check-portico.mjs`. It reads the working tree, the packed row and the ordinary city facts. To try an isolated fit, set `SF_HOMES` to the directory containing `0.bin` and `SF_LAND` to the corresponding `land.bin`. It checks the three drawing distances, the raised court in the distant mass, the leaf of each door from both sides and a walk to every home. The check writes no data.

## Doors and the ground in front of them

A front door is where feet meet the house, so its sill has to agree with the ground that is drawn there, and in the first area the ground is measured to the centimetre.

- `tools/bake/houses/foot.mjs` reads the ground along every wall of the 1,947 houses round Lombard from the laser scan and stores it as a line of points, `r.e[i].g = [s, h, …]` (metres along the wall, height). `groundOf(r, i)` in `levels.js` gives the height at any metre, with `.low`, `.high` and `.mean`. A straight line between the corners (`r.g`) is only the fallback.
- The sill stands on the highest ground in front of the leaf; where the walk lies lower, steps lead up to it. A wall runs down to the lowest ground, so nothing floats on a slope.
- `thresholds.mjs` asks the drawn ground (`streets.bin`) at every street door and garage and writes what the street has to be cut to into `data/work/houses/thresholds.json`; the `streets` session reads it. Order: `buildings.mjs`, `types`, `tones`, `first`, `shops`, `thresholds`, then `streets.mjs`. Street doors with ground more than 5 cm above the sill: 230 of 2,866 in the morning of 24 December, 71 with the sills raised, 41 with the new ground.
- `houses/recesses.mjs` checks the finished triangles in `streets.mjs` against the measured openings. The corners of a triangle can all be outside a doorway even when its edge passes through the step. Upright faces of retaining walls count too. The cut shares each new point with the next face, lowers the bank around the step and preserves the house's own floor. For a trial set `SF_HOME_STREETS` to a private output folder. Check doorways 715 and 798 from the sidewalk and 1808 from below. The old height map can read the hillside under the house where there is no street triangle.
- **27 December, J3 trial.** The 3,206 openings include 3,195 recesses deeper than 5 cm. In the packed street triangles 47 recesses and 19 narrow centre approaches had a bank more than 5 cm above the sill, 63 different openings. None remained in either test after the cut. A second check on a 7.5 cm grid went from 37 recesses and 14 approaches to none. Out of 2,760,667 samples, three outside the paths lost ground coverage and eight gained it, all within 3 mm of the other version's edges. Thirteen flanks still meet high ground. The change added 27,533 triangles and 167,020 bytes to `streets.bin`. Before and after views are under `renders/2026-12-27-doorways/`.
- **House numbers never move.** Rooms, residents and colours are kept by the number of a house. When `buildings.mjs` runs on a better measured ground, sheds it brings in come last (`LATE`), and one it would drop stays (`DUG`).
- A house without any street side takes as its front the walls that look at a lane, path or stair with a name, first the one of its address: 44 walls on Macondray Lane, Havens Street and others.
- Garages of the first area stand where the laser saw a lowered curb. The city's own curb survey tells driveways only by their distance along the street; half of them are off by more than 3 m, so it is not used here.

## Towers

The survey draws one outline for a building and its base. `tools/bake/houses/towers.mjs` looks for bodies in the laser scan: for rising heights it takes the connected parts of the plan above that height; where such a part loses much of its area from one height to the next, a body ends and others may begin on its roof. Straight lines are fitted to the edge of the region, laid on the wall below where they nearly run along it. A body stays when it brings the model much closer to the scan than the grid of levels alone, counted in cubic metres. Facades of glass throw the beam back, so single low readings among high ones are taken out first (`cleaned` in `bodies.mjs`).

Result: 402 towers on 368 buildings. They are the second item in `homes/<section>.bin`, a record like that of a house but in axes of their own; `unfold(item, towers)` hangs them on their house as `r.towers`, `towersOf(r)` completes them. A tower knows the house below as `r.base`: its floors count on from there, its own roof ends the rooms below, it has no doors, shops or bays. Every level and the far version draw it in the same way.

Outline and scan do not lie on each other to the centimetre, and what is left over between two cuts used to stand on the roofs as thin walls metres high. Two rules take care of that when a record is read (`levels.js`): `finless` gives a strip between two parts of a roof the height of its higher neighbour, `reached` looks at the strip between a light well and a wall of the house. That strip is the wall to the neighbour, so it ends at the height of his house; where nobody stands there, or his roof lies below the floor of the well, the well is open to that side.

Fourteen buildings have no base left when the tower is taken out (it stands beside the outline of the survey); they keep the old form: (914, -332), (-582, 408), (-870, 1266), (-563, 1320), (2019, 1165), (-1795, 3380), (1675, 3100), (507, 3399), (-577, 3648), (1684, 3714), (2481, 4656), (-2050, 5443), (2144, 6079), (-2403, 8841).

## The skyline

Above 60 m a building is seen from half the city, and everybody who lives here knows it. So the 135 best known have one line each in `skyline.js`: place, name, kind, look. Outline, height and steps still come from survey and scan; the line only says how it is dressed: colour and material, whether it has single windows, uprights before glass, level strips or a skin of glass, how far apart, how high a storey is, what is bare at the top, and crossed braces for One Maritime Plaza.

**How the looks were learned.** From free photographs, never by copying a picture. For five of them the camera was found by fitting known corners to the map (Coit Tower looking south, Tank Hill, Potrero Hill, over the bay from the east, Montgomery Street at Green): with that, a building in the picture can be named without guessing, and our page can look through the same lens. Storeys were counted against the city's inventory of tall buildings: 101 California 47 of 48, 333 Market 33 of 33, 575 Market 40 of 40, 44 Montgomery 42 of 43, 50 Fremont 42 of 43.

**The words of a look:** `wall`, `mat`, `w`, `h`, `gap`, `sill`, `fh` (window, space between two, storey) · `P`, `pw`, `pd` (uprights: distance, width, depth), `over: 1` when they stand before one continuous strip of glass · `dark` (panels between two storeys) · `blind` (metres of bare wall under the roof) · `brace` (crossed braces) · `glazed` (a skin of glass, then `wall` is the colour of the glass) · `sash`, `base`, `side`, `balcony` · on skins of glass `fins` (uprights of metal), `edge: 1` (a light line at every storey), `belts: n` (a broad one every n storeys) · `decks: [P, w]` (balconies above each other in columns, w wide, every P metres).

**Tops** that a grid of levels cannot hold are words of the same line, in metres over the foot of the building: `hat` (a steep roof with or without a spire: 505 Montgomery, 580 California, Hunter-Dulin), `lid` (what the scan saw above this height is only masts) `needles` (slender pyramids), `masts` (round the two of 345 California: `[x, z, [[half width, up to] …]]`, each step thinner than the one below) and `slot` (an open cut between two masts, down to this height). `topped` puts them into the roof before a record gets it, so near, far, shadow and collision all have them. `ends` are solid piers at both ends of the highest body, higher than its roof. `flat` is for the one tower whose outline the scan got wrong: at the Hilton on Portsmouth Square the beam went through the glass and came back from the ribs between, so the outline was a comb of teeth 2 to 4 m deep; `combed` (`bodies.mjs`) lays a straight wall through them. Ten more towers have such combs, but regular ones that may be real bays, so they stay as the scan has them.

**All round.** The side and rear walls of ordinary houses have fewer and wider spaced windows than the front. A listed building and every skin of glass has its front on all sides (`st.round`, bit 26 of word 15 in `massing.js`).

**Coated glass.** Offices since the fifties and all glass towers have tinted or coated panes: by day one sees the sky in the colour of the glass and hardly any blinds. The pane has a metallic share for that (its mirror image is tinted), near and far with the same formula, `coated()` in `lights.js`; after dark the lamps inside show through it. A colour read off a photograph already shows a blue sky. `coated()` takes that blue out again, or it counts twice and every tower turns teal. On a skin of glass the panels between the storeys are glass too, painted on the back: a little lighter than the panes, and they mirror as well (`METAL` with 200 as its third number).

**Windows that burn for somebody.** Every painted window has a number that chance has drawn, and burns as long as the share of lit windows (`homesLit` in `lights.js`) is above it. In J3, where the people of the houses are known, the numbers come from `public/world/life/windows.bin` (86 KB, not in git) and are chosen so that a window burns when somebody behind it needs light: then the picture does not change when one comes near and real rooms take the place of the painted ones. At 20:45 37 of 100 windows of these homes were painted otherwise than their room, now 3; 36 of 100 burn then, now 41, and at 22:15 29, now 23. Of numbers that fit equally well the window gets the one whose lamp has most nearly the colour it had. `lives.js` brings the file in after the first picture: the far version of the houses gets its new numbers while the lens looks elsewhere, near houses are built again and dissolve. Without the file, and for a house it does not know (offices, houses arranged by hand, everything outside J3), chance decides as before. Because curtains follow from the same number, about one curtain in three hangs differently with the file than without it. The file is written by `node tools/life/athome.mjs --panes` and has to be written again when windows of the houses or the people at home change.

**Rooms behind painted panes.** After dark every window with a lamp on shows a room: `den()` in `den.js` follows the line of sight through the pane into a box with ceiling, floor and walls, with rows of panels or tubes, desks, screens, doors and pillars in offices, a hanging or a standing lamp or only a television, shelves, pictures and a sofa in homes, and now and then somebody who stands there. Nothing is built; what lies deep moves less than the window as one flies past. Near houses (`paneAt` in `material.js`), far ones (`../town/material.js`) and the towers of the skyline (`../assets/landmarks/material.js`) share it. Far windows are painted plain in the mean brightness of such rooms (`den()` is 1 in the mean, measured over 260,000 lines of sight), so a street gets neither brighter nor darker as one comes near, and details give way before a pixel swallows them. In far houses and towers a room has several windows and one lamp for all of them; `officeOf` gives every office a colour and a brightness of its own, as `lampOf` does for homes. Measured in the page (night of 31 December) a lit room had 2 to 50 candelas per square metre, mostly 10, where photographs have 15 to 60: `LAMP_HOME` went from 80 to 140, `LAMP_OFFICE` from 75 to 110.

**Dressed all round.** Towers and glass houses wear their front on every side, also above the steps in their own outline (`allRound` in `house.js`). Other houses keep the sparse windows of a rear wall there.

**One building, two outlines.** The survey cuts some towers in two and gives the smaller part to the outline next door. `HALVES` at the end of `skyline.js` dresses it like the larger one. With `aloft` only what stands on the roof wears that dress, and the old banking hall below stays what it is (One Sansome Street, Four Seasons).

**How dark is glass?** Measured against the sky beside it, on the same spots of a photograph and of our page looking through the same lens: the shaded side of a glass tower gives back a quarter of the sky, a third at most. Ours gave back 40 to 60 % more and looked like painted slabs. The colours in the table are set so that the shares agree. The sun then needs something to light, which is what fins, storey lines, belts and slabs are for. And what a front mirrors is not one even sky: `sheen()` in `lights.js` makes it lighter and darker in large patches (clouds) and darker near the ground (the houses opposite), the same near and far.

**Higher than 128 m.** Surface coordinates are stored in 16 bits with a step of 1/256 m, so they end at 128 m. Every corner above that got the same number, the texture lost its scale, and the upper walls of all towers broke up into sparkling dots. Now a piece beyond 128 m, up or along, begins anew at a multiple of 65.28 m (24 level joints of 2.72 m, so the joints run through): `near` and `wall` in `geo.js`.

The towers at Transamerica, Salesforce, 555 California, Embarcadero Center and some others are built by hand in `src/world/assets/landmarks/towers.js` and belong to the lead session.

### Tall houses on every side, and no slices

A tall house is dressed on its flanks and back as on its front, by kind and year (`flanks.js`): columns of windows of bathrooms and stairs, party walls that stay blank where a neighbour stood, fire escapes at the backs of old ones, the line of every floor, runs under what sticks out. The far version reads the same choice from two words of a house (`massing.js`, `material.js`). The floors of a tall house are counted by its body, not by a low hall before it, and a tower that stands on a house or in one wall with it continues the storeys of that house (`storeysOf` in `levels.js`).

A part of a house that rises more than a floor above what lies beside it and is less than 4.5 m deep is no storey: the scan saw a billboard, a parapet, an aerial or the edge of a neighbour. `src/world/town/slices.js` takes such a part down to the roof beside it, moves the cut to the next wall, or makes a closed house for stairs and lifts of it when it is small and compact. It runs when a record is made, near and far alike; `SEEN` asks for the roof as scanned. Where a wall of the neighbour had been hidden behind such a part it is laid bare again from a table, `bared.js`. After a new bake of the roofs: `node tools/bake/houses/slices.mjs --write`, which also counts what is left (1250 parts in 1146 houses as scanned, 10 as built, none within 400 m of the films).

### Fronts of towers one comes close to

`curtain.js` holds two kinds of front that are more than a wall with holes, both asked for by a look in `skyline.js`. `hung`: glass before the floors, an upright of aluminium at every joint of the panes (plate, web and flange, open by a finger at every storey), rails above and below the dark glass that hides the floor; each pane leans a little by itself. `coffer`: one folded panel of metal for every bay and storey, a slope below the window, cheeks at its sides, a row of louvres under the smooth band at the top. Far away both are flat, with windows and piers in the same number. One Bush Plaza has the first (photograph: Commons, File:OneBushStreet.JPG, 1.69 m from joint to joint), 425 Market Street the second (File:425 Market Street, San Francisco.jpg).

A `hung` front may also carry a cradle for the people who wash it (`cradle()`, in the look `rig: { s, y }`: metres along the front, its floor in metres above the foot of the house): floor, rails, a winch at either end, ropes, arms on the roof. Who works in it comes with a film (`cast`, pose `paint`, 0.62 m before the glass). Panes that do not open (kind 4 in `glass.js`) lean half as much as sashes and have hardly a wave: what they mirror breaks from pane to pane and stays sharp within each.

## The health centre over the Broadway Tunnel

1490 Mason Street stands on the east mouth of the tunnel (`health.js`, built in 1968 by Clarence Mayhew): two storeys of tall windows with rounded corners between blank piers of concrete, a roof slab that reaches out over all of it, and over the roadway the Dragon Relief by Patti Bowler on its wall of small mosaic. The camera of one photograph fits outline and scan to about 10 cm; roof, stair tower and porch come from the scan, the doors beside the tower from the city's design review of 2024. In November 2023 the Arts Commission voted to take the dragon down for a rebuilding; nothing found says that this has happened, so it hangs there. No free picture shows the sides on Mason Street and on the north: that the windows go round, the planter in the porch and the letters on the tower are made up in the manner of the other sides. `from: 46.5` in `known.js` lets a house begin above the ground: what lies below is the portal of the `freeways` session.

## The Painted Ladies

710 to 722 Steiner Street, built by hand from photographs under free licences, in `ladies.js` (the six sisters of 1894 and 1895) and `kavanaugh.js` (722, the corner house of 1892, where the carpenter Matthew Kavanaugh lived himself).

- **Measuring.** A panorama of 2022 (Wikimedia Commons, 10,545 pixels wide) gives the widths along the row. Its heights are stretched by 5 %, which shows only when both ends are known: the ridges from the laser scan and the foot of the stairs from the terrain. 722 was measured again from two photographs whose cameras were found by fitting eleven corners of the house; a view from the same place lies on the photograph almost line on line.
- **`carpentry.js`** is the tool box of a carpenter of 1890 and works on any front: `new Site(k, o, a, n, W, m)` counts x along the front, d out of it and heights above the sea. Boards, panels, turned posts, brackets, dentils, sunbursts, garlands, fretwork, spindles, gables with their barge boards, finials, iron fences, stairs, bushes and beds. Lines of a face run so that the outside is outside: left side from back to front, front from small to large x, right side from front to back.
- The six sisters share one function, `sister()`, and differ in a table: depth, width, roof, mirrored or not, what fills the gable, which balcony, which columns, eight to fourteen paints each. Paints are the ones that show the colour of the photograph under our sun, not the ones that a pipette takes from it.
- 722 has a glazed porch one can look through (`MAT.SCREEN`): white panelled walls, the house door, a hanging lamp that lights them at night. Its shingles were counted on the photograph: 17 cm wide, 11 cm a row, every other row narrower and in a second paint.
- Level 0 has 14,700 to 22,300 triangles a sister and 38,500 for the corner house, level 1 4,400 to 7,900, level 2 430 to 920.

## Colours and roofs

**Roofs.** `tools/bake/houses/tones.mjs` reads each roof off the aerial pictures of May 2022: it finds the roof in the picture (tall houses lean away from the flight line, three lines, 0.153 m a metre of height and kilometre), measures brightness against the asphalt around it and hue against the neutral grey of its flight line, and keeps one tone, or two with the share of the second where a part was laid anew. Walls that the camera saw at a slant (20,462 fronts) get their colour the same way.

**Shapes.** `roofs.mjs` fits level and pitched pieces to the laser scan of 2023 for 165,769 houses. `wells.mjs` finds light wells and open corners in the same scan: 27,426 shafts, each with the depth the scan saw; a reading that only a glass front threw back (a mirror image below the ground) is left out. Under a freeway the scan saw the deck and not the roof. Where a measured roof comes nearer than 1.6 m to the deck above it (16 houses), `roofs.mjs` takes the deck out of the scan, measures what lies beside it and keeps the roof under the deck; the eight long sheds under I-280 at Cesar Chavez came down from 12 to 13 m to their real 3.4 to 4.1 m this way, and `decked.json` tells `types.mjs` that they are sheds. A building taller than the deck keeps its roof: the bus ramps lead into the Transit Center. `first.mjs` brings kinds, tones and wells to the 1,947 hand-surveyed houses around Lombard.

**Paint and stuff.** Boards, shingles and brick have a paint of their own: old brick that was painted shows its joints but no red (`SURF.PAINTED`), shingles may be laid in two paints, poured concrete shows either a level joint every 2.7 m or the grid of its formwork. No two houses are equally old: `worn` gives each its own share of pale and dark runs and of streaks under its ledges, from none to three times the usual, without changing its colour as a whole. Net curtains have folds, twigs and leaves are cut out of flat pieces.

**Backs.** Bushes and fences hide decks and stairs from the scan, so `rears.js` goes by rule: which kind of house has what behind it, where it fits (it must stand outside, reach a floor, and leave the house next door alone). Of the houses with a free wall behind them, wooden flats of three floors get the switchback stair with landings most often, single houses a deck, some an enclosed porch, brick blocks an iron escape. The windows at the back are uneven as they are in reality: kitchen, bath, bedroom, each in its column. All levels ask the same function, so the far version shows the stair in the same place.

## The wall shader and how long it takes to build

One shader draws every part of every house. The first visit waits for the slowest shader, so its time to build counts more than its time to run. On 24 December it took 6.7 s; now 1.5 s whole and 0.5 s in the light version (`node tools/shadertime.mjs --port 5403 house`). What made the difference, measured one by one:

- an early `return` in `main` makes the driver carry two versions of everything that follows: one path, one `discard`, one `writeG` at the end (6.0 → 4.8 s)
- a long `else if` chain nests; separate `if` blocks do not (→ 3.9 s)
- a function called in six places is copied six times: noise is looked up once with coordinates chosen per material, bevelled panels come from one call at the end
- numbers per material belong in a table indexed by the material, not in branches
- `dFdx` inside a branch forces the driver to flatten it: all derivatives at the top

Anything new that is heavy goes between `#ifndef LITE` and `#endif` and is mixed in by `uFull` (`src/engine/drafts.js`).

## Panes

Measured on 25 December 2026 in five photographs (Outer Sunset, 24th Avenue, Forest Knolls, Nob Hill, Alamo Square; `data/raw/photos` c68332860, c177617814, c72965249, c21272023, c54315294): on average a window is half as bright to as bright as the wall beside it, its light varies by 0.6 to 1.3 of that average, and hardly one is bare. Ours were black (0.02 of the wall) or one flat grey (spread 0.06).

- What hangs there (`coverFor` in `parts.js`): 12 % bare, 32 % nets, 20 % drapes, more than half of them with nets between them (`chance(seed, 9) < 0.55`), 16 % roller blinds, 20 % slats. Cloth is pale and hangs in folds of 40 cm that still show across the street. Offices and hotels keep their own shares. One flat takes about 9.5 m of a front and keeps to one kind of cloth (`household.js`); a fifth of its windows on the street and half of those behind stay as chance drew them.
- What stands behind a painted pane (`within.js`, 1 January 2027): cloth at its real size and distance behind the glass, so that it shifts against the sash while one goes past; the sun falls on it only where it gets past head and jamb, in folds and on the slats; behind it a room with its own paint, floor, ceiling and a second window now and then, dark under the lintel; a plant on one sill in ten. The same numbers (`drapeOf`, `rollerDown`, `slatsOf`, `netHalf`, `rollerTone`) hang the cloth of the real rooms, so nothing changes when a room opens. Whoever counts on a curtain takes them from there.
- Tinted glass (`coat` of an opening) is glass and not only a mirror: dark glass gives back 36 % of the light straight on, light glass 17 %, and what comes through is the rest. Behind it runs one open floor as wide as the house with rows of ceiling lamps, desks, screens, blinds and somebody at one window in seven. Panes that do not open hardly wave.
- A pane mirrors the jamb, head and sill of its own window where the mirrored ray meets them (`DEEP` in `../interiors/panes.js`). Before that the march through the picture met the jamb in every other dot: a torn white band beside the sash, seen from close by and along the front.
- Cost of all this in the shader of the houses: 5,219 instructions and 68 branches against 4,915 and 65 before, its draft 2,836 against 3,399; 4.4 s to build on a busy computer against 3.8 s. Faults that are left, worst first: without rays a pane mirrors an invented street; nobody stands at the windows of homes and hardly a sash is up; rooms open while the lens comes nearer and their reach does not follow `finer`.
- The sun that falls into a bare room comes back from its floor and walls.
- `glass.js`, shared with the real panes of the rooms (`../interiors/panes.js`): every sash leans by up to a degree, old glass is wavy, and dust lies in the corners and in the tracks of the rain; big shop panes are washed.
- What the panes mirror is the light pass's work (`src/engine/bounce.js`): in the first area the houses as photographed from above, elsewhere the real skyline from the heights of the whole city.
- The far version (`../town/material.js`) has the same mean and lets each pane lean, too.

## What gathers on walls

`fixtures.js` (25 December 2026, point 6 of the second pass; photographs c68332860, c177617814 and others of the Sunset, the Mission and Alamo Square). What a house has follows from its seed; the shares are estimates.

- **Fronts** (`fitFront`): a downpipe with straps and a shoe at one end (46 percent of the older houses), the mast of the electric line behind the parapet at the other (44), a box with a cable along the foot of the main floor (42), slits near the ground (55), the hood of a fan (40), a dish (7); shelves on brackets under the windows of stucco houses (30). Garage doors have pairs of small vents in their lowest panel (70, in `parts.js`).
- **Side walls** (`fitSide`): pipes, hoods, a pipe with wires, the meters of houses with more than two homes, and a line of tar where the wall rises above the neighbour's roof.
- **Bare side walls** (`blind.js`, 31 December 2026; walls at a yard, a lane or a neighbour, houses under six floors): the outline in tar of a lower house that once stood there, with the wall below it in another tone (a fifth of the walls, houses before 1945); boards or plaster put on later; a downpipe near the corner; vents above each other with a dark or rusty run below each. Most of it hangs near the two ends, for that is the part a neighbour leaves free. Pipes and vents up to 170 m, the outline and the other tones up to 560 m, at the same place at every distance.
- **Paint** (`age`): streaks below the ends of window sills, dark at the sill and gone at their foot, and patches of a slightly different tone, mostly within reach of the pavement. They wear the wall's own material and coordinates, so boards and grain run through them; nothing was added to the shader.
- Small things stand only up to 62 m; pipes, tar, dish, shelves and the box of the meters are kept, plainer, up to 170 m. On average 510 triangles more per house at level 0, 23 more at level 1.
- Not on glass fronts, nor on houses of six floors and more.

## Walls one could touch

`walls.js` with the folder `walls/` (31 December 2026). From across the street the picture that the house carries in its own shader is enough; from one metre it was painted cardboard. Within some metres every brick, board and patch of plaster is now drawn again on the same wall by a shader of its own kind, as sharp as the lens, with relief that light rakes over. Farther away it dissolves into the picture of the house.

- **Where.** A house takes part while a pixel covers less than 8.5 mm of its wall: at least 8 m, at most 40 m with a long lens (`far()`). A finished recording multiplies that by `engine.finer` (2.5, so 63 m through a 28 mm lens), and `uKeen` takes a pixel for so much narrower there, because every picture is the mean of 32 that lie a fraction of a pixel apart. `later.js` opens it after the first picture. A helper (`walls/worker.js`) gets the record of one house at a time and sends its pieces back after 20 to 120 ms; at most one house is put up in a picture, and it comes up within half a second. What lies behind is let go.
- **How it lies on the wall.** `walls/cut.js` copies the triangles of the house and measures again from where their corners really stand, for the numbers in the house go in steps of 4 mm; so joints run through from piece to piece. The copies lie exactly on the wall, only their depth says that they are nearer (`OFF`, 1 to 5.5 mm), so nothing shifts against the frames when one walks by. They are drawn first of all: the house's own picture behind them costs nothing. Streaks and patches (`age`) are found and drawn again with real bricks under them.
- **Three programs**, each built only when the first wall needs it: `wall-brick`, `wall-plain` for stucco, boards and shingles, `wall-trim` for painted wood and iron. No picture is loaded for them. They follow from the place on the wall and the seed of the house.
- **Brick.** `walls/laid.js` lays the bricks for the house and for the near wall alike: three bonds (running, a row of ends every sixth course, long and short in turn), fronts of picked bricks in thin joints, sides of common ones in thick joints, no sliver at a corner or a window, bricks on end over flat openings (`soldiers` in `parts.js`). Every brick has its colour, depth, worn edge, chips, creases and pores; seven in a hundred were burnt too long, some places are mended with others. A look into a joint ends at the next brick or at the mortar, and the light that reaches it is counted for the sun, for lit windows and for lamps and neon (`rake`).
- **Light from windows** (`walls.js`, `light`): the six nearest count. A pane sends out what the lamps of the real room behind it throw on it, weakened by its curtain; where no room stands, 7 candela per square metre if a light is painted there. A living room is dimmer than one thinks, so the lamps of the street decide how a wall looks at night, and a window shows on its own frame and on the sides of its opening.
- **Old brick walls** (`brickwork.js`, up to 170 m, houses until 1935): plates of the ties that hold walls and floors together, square, on their corner or round, one row a floor, on two houses of three, with rust below; the ghost of a painted sign on the largest bare piece of a wall, a trade and never a firm, at most one on the front and one on the sides, on a quarter of the fronts and a third of the sides that have room for it; soot under sills (`age`). A trade is read from the street, where `s` grows to the left.
- **Stucco, boards, shingles.** Rows lap over each other and lean, their lower edge throws a shadow, nails sit at every stud and some have rusted, boards have ends; stucco has the grain of the float, hairline cracks and mended patches. How far the paint has come off follows from a share of the house (`oldOf`): most are kept, some are not, and in Chinatown it stands longer.
- **Boards from across the street** (`walls/boards.js`, one rule for the house and for the near wall): a row shows by the thin shadow below the edge of the board above it, longer when the sun stands high, by the dark in the crack, now stronger, now weaker, and by the hollow along its upper edge; boards end every few metres and each took its paint a little differently; bare wood shows in chips, on a house painted lately hardly one, on the most neglected on a twentieth of the wall. Before, all this was one line of the same width and darkness, as if ruled with a pen.
- **Dark edges** (`ledges.js`, up to 170 m): under sills, bands and cornices no rain washes a wall, so it is darker there by a quarter to two fifths and light again a hand's breadth or two below. They set the parts of a pale front off from each other when the sun stands behind the one who looks.
- **Painted wood and iron.** Every flat side of a frame, sill, ledge or pipe knows its size, so wear follows its edges: strokes of the brush, coats that have come off down to an older colour, grey wood or rust, dust in the corners, runs of rain. The panes of old wooden sashes sit in a slope of putty (`parts.js`, `putty`).
- **What hangs there** (`hung.js`, up to 62 m): cables in bundles with clips that go round piers and end in a window, the downpipe beside a pier, irons of signs that are gone, pots with plants, washing on a rod before a window; in Chinatown on most old fronts, elsewhere rarely.
- **What climbs between the windows** (`risers.js`, up to 62 m): a waste pipe with its hubs every five feet, clamps, a branch into the wall on every floor and the lime that runs down below it, a thinner pipe and cables tied to it; cables over the edge of the roof that go in at a window; in Chinatown now and then an enamel plate below a window with a trade on it, never a firm. It looks for the widest bare strip between windows that stand above each other, goes over ledges and stays away from sills, tie plates and other pipes. On most fronts of Chinatown, on a third of other masonry fronts over two floors.
- **Painted concrete** (1 January 2027) is drawn near the lens as plaster with its own joints (`how` 8). The cloudy tones of half a metre to a metre that lay on it and on bare cement looked like smoke and are a third as strong now, near and far.
- **Boards shade each other** (1 January 2027): `walls/boards.js` works out how much of a row the edge above it leaves in the sun (share of sun in the G-buffer), so a clapboard wall shows its rows in slanting light and is plain in the shade. Some boards bend away from the wall, a few were replaced. Blocks of cast stone at the foot of a house have joints a thumb wide with one lit and one dark side.
- **Casings** (`casing.js`, level 0): a frame of wood round a window is a board with an eased edge, a hollow moulding and a narrow band, mitred at the corners, also round arches and on the houses built by hand (`kit.js`).
- **Rain and dust as thin pieces** (1 January 2027). Whatever gathers on a wall is laid 1 to 4 mm before it in the wall's own material and coordinates, and the colours of the corners carry the tone; nothing is added to the shader. A piece covers what lies below it, so its edges must have the tone that is there (`under()` in `ledges.js`), or they stand out as light patches. `pours.js`: sides of tall houses storey by storey, and with `low` runs, closed cracks and spots painted over on plaster sides and backs of lower ones. `age` in `fixtures.js`: damp at the foot of plaster and stone follows the ground below it (`F.soil`), not the lowest corner of the house. `worn()` in `ledges.js`: runs and a dirty lower edge on solid balconies, which have a cap of sheet metal. `aged()` in `carpentry.js`: dust and streaks on the walls beside the stairs of the Painted Ladies.
- **What it costs** (stage, 2560 by 1440, the whole picture one wall at 3 to 4 m, a recording's reach): 2.4 to 2.9 ms and 2.6 to 3.3 ms a picture, so half to three quarters of a millisecond. For a visitor (`engine.finer` 1, measured on 1 January 2027 with houses of Steiner Street, the same size): a wall at 3 m that fills the picture 1.77 to 2.09 ms, on the sidewalk along a front 1.46 to 1.64 ms, before 722 and 720 1.38 to 1.48 ms. So they stay on for everybody.
- **Judging without the card:** the headless browser draws a house with its real shaders on the processor, 15 to 45 s a picture at 1600 by 900. Stains, shapes, normals and filtering can be judged there while the queue is long; its shadow map is coarse and the pictures of `surf.bin` are missing, so clouds and fine shadows need the card.
- **A film waits** for near walls before every picture (`missing()`: houses due where the lens stands, asked for or not, or waiting for their program). A house is asked for a tenth before its walls begin to show, and one that comes while nobody can see it stands at once.
- **Paint fades alike** near and far: `weathered()` in `flash.js` for walls and wood, once in the shader and once for whoever takes a house apart; metal keeps its colour. Boxes that stand in for a chimney until the real one comes have no near walls.
- **To look at it:** `/stage.html?asset=../buildings/walls&house=t9778&bare&still=1` shows one house without the city (h and a number for the first area, t and a number for the rest). `tools/walltest.mjs` checks that every brick is there once, that the pieces fit the house and that walls come and go.

## Order of the bakes

Each through `node tools/heavy.mjs bake --as buildings --gb N -- node --max-old-space-size=…`:

1. `houses/stock.mjs`: outlines, ages, uses, homes, buildings since 2010 (9 GB, 40 s)
2. `city.mjs` (13 GB, 35 s), then garages and seats of the lead
3. `houses/roofs.mjs` (6 GB, 6 min; single houses with `--only x0,z0,x1,z1` in seconds; those under a freeway deck with `--decks` in one to two minutes) and `houses/towers.mjs` (7 GB, 2 min), `city.mjs`
4. `houses/types.mjs` (9 GB, 10 s), `city.mjs`
5. `houses/tones.mjs` and `houses/wells.mjs` (6 and 5 GB, 60 and 80 s, together)
6. `houses/first.mjs`, `city.mjs`, `shops.mjs`, `houses/thresholds.mjs`
7. `houses/late.mjs` (7 GB, 20 s), `city.mjs`, `shops.mjs`: use, homes, address and shops of the 173 buildings that were found late. They come from the city's address points, the open map and, where neither says anything, from a table by hand in the script
8. South of the county line, only after a change of the open map or of the kinds: `HOMES=.cache/south … city.mjs --south`, `HOMES=.cache/south … houses/roofs.mjs --south --only -8048,10380,5520,10740`, `city.mjs --south`, `shops.mjs` (12 s, 80 s, 12 s, 14 s)

**After every new ground of the whole city** (`sheet-ground.mjs`): `tools/bake/seat.mjs` measures the ground at every corner of every house, then `city.mjs` writes it into the homes files, then the yards. Left out once on 25 December 2026, 5,036 houses hung 0.4 m and more over or in the ground, with shop fronts climbing the walls. `node --max-old-space-size=3500 .cache/fam/seatdiff.mjs 0.4` counts them; right is none.

The first area alone, after a new ground: `buildings.mjs` (9 GB, 25 s), then `types`, `tones`, `first`, `shops`, `thresholds`, two and a half minutes together.

The last log of `city.mjs` should name about 165,800 roofs of the scan, 402 towers and 27,400 light wells.

## South of the county line

In Daly City and Brisbane the two extra sections reach the edge of the ground (z 11,745). The December 27 trial put 6,730 houses in `homes/12.bin` and `13.bin`, 0.28 MB together. Of the earlier 6,891, 161 also had city numbers. Each now appears once, under its city number. The city's own sections include another 2,571 buildings whose centres lie beyond the county line.

- **Outlines and streets** come from the open map. `houses/south.mjs` skips existing survey footprints and the outlines already included by `houses/stock.mjs`.
- **Heights and roofs** come from the laser scan as far as it reaches. Further out, houses borrow roofs from buildings of similar plan and slope along the line or in the city's southern quarters. Measured roofs keep their elevation above sea level. Borrowed roofs keep their shape and height above the foundation. The one-metre elevation sheets leave space for a storey on the uphill side of an unmeasured house. A change of street front can turn the local axes. Where that happens `ROOF_AXIS` marks the edge that the roof was measured against so the near and distant models still agree.
- **Yards, steps and garages** use `houses/frontages.mjs` on both sides of the file boundary. A ray from each clear wall finds the street and sometimes a mapped sidewalk. The remaining space determines how far the steps can reach. The width of the front, slope of the approach, neighbouring walls and lamp positions rule out some drives. Mapped drives and light paving in the aerial photograph favour the others. These are estimates. The trial found a street front for 8,762 of the 9,301 buildings and a yard for 8,436. Of the 539 without a clear frontage, 521 have an entrance on another side. The model drew 9,716 pedestrian entrances and 5,687 garages. It found no door for 23 buildings.
- **Age and kind** follow the quarter. The builder of the Sunset also built Westlake between 1949 and 1962. The model uses 1912 to 1948 around Mission Street in Daly City, with Crocker, Bayshore and Brisbane in between. No assessor's roll of that county was used.
- **Shops** include 71 mapped businesses in 52 of the extra houses. Other houses on the main streets have fronts without a name.

At GENESIS Station in Daly City the mapped outline has nine levels and the name of one tenant. The public building records give the year 2001 and the use as offices with laboratory space. [Acquisition announcement](https://www.cerberus.com/media/harvest-properties-and-cerberus-capital-management-acquire-dc-station-in-daly-city-california/), [current developer](https://www.p3re.com/genesis-station). The estimated 37 m envelope uses nine times the 13 ft 6 in between decks. [Building specifications](https://www.genesis-station.com/faq). The glass office model keeps the mapped ground-floor business.

To check the three bakes together, set `HOMES` to one trial folder, then run `city.mjs`, `city.mjs --south` and `shops.mjs` through the queue. In that folder `0.bin` through `13.bin`, `addresses.bin` and `shops.bin` sit side by side. Use `--keep-city-garages` on the first command when a garage survey north of the county line is still in progress. This keeps the last printed garages there and checks every city house number against its location. Omit it when publishing the new northern survey. The houses and shops travel together because the extra sections are numbered in order.

The southern records in `roofs.south.json` now carry a flag at index 10. The laser scan writes false and `lend()` writes true. In older files the scan reader rounded headings to five decimal places and ran inside the `--only` box printed in `houses/south.mjs`. A more precise heading or a position beyond those bounds identifies a borrowed roof. The few ambiguous headings inside the bounds are treated as measured.

When testing new ground, point `SF_LAND` at the corresponding trial `land.bin` for all three runs. The city overview and the houses use `ground/terraces.mjs` to sample the same hillside. `SF_SEAT` takes a complete trial `seat/houses.json`. If only a few sheets were baked, copy the old entries into a private file and replace the matching rows with the trial measurements. Both options need `HOMES`. Corner corrections are in steps of 5 cm and reach 6.35 m in either direction. Check larger corrections against both terrain grids before printing the houses.

Run the three bakes once before fitting new streets. Use those houses to lay the driveways and steps, then run `seat.mjs` and repeat the three bakes with the new corner heights. Compare the door and garage positions on both passes. South of the line, `houses/stable.mjs` first lays out the entrances on the original elevation sheets. It then tries the fitted corner heights on the compact house record, backing off in eighths if they move an entrance or shift a garage sill more than 28 cm relative to the survey. It checks the remaining corners one at a time, in order of largest discrepancy. When a measured house moves, each surveyed roof plane and light well keeps its absolute height. This keeps a ramp from moving its own garage on the next pass. The garage clearance test in `houses/frontages.mjs` samples the approach out to a metre past the estimated curb and skips steep banks. `houses/reach.mjs` measures the recess from each door to its outside wall so the street steps meet it.

Keep the first and second passes in separate `HOMES` folders. Use the same `SF_LAND` for both. To check the generated entrances including shops, garage choices and roof heights, run the following command with the two folders.

```
node tools/heavy.mjs bake --as buildings --gb 3 -- node tools/bake/houses/check-fronts.mjs <first-folder> <second-folder>
```

On the page they are one more lot of blocks (`more()` in `src/world/town/index.js`). It is fetched when the camera is in the southern half of the city or more than 150 m up, never with a first visit, and dissolves into view. The houses count on after those of the city. `T.n` stays the number of the city's houses. The southern shop table uses the full numbers. Generated rooms use the same entrances as the exterior, and the model has no resident survey for these houses.

### Retaining walls and rear decks

After fitting the streets and rebuilding the final houses and shops, finish the retaining walls and the ground sheets with those same entrances. Run the following steps before releasing the houses. A fresh `city.mjs` or `city.mjs --south` resets the affected sections, so repeat these steps when replacing them.

```
node tools/heavy.mjs bake --as buildings --gb 3 -- node tools/bake/houses/banks.mjs --write
node tools/heavy.mjs bake --as buildings --gb 3 -- node tools/bake/houses/backs.mjs --write
node tools/heavy.mjs bake --as buildings --gb 3 -- node tools/bake/houses/banks.mjs
node tools/heavy.mjs bake --as buildings --gb 3 -- node tools/bake/houses/backs.mjs --check
```

For an isolated run, set `HOMES` to a private folder with the fourteen house sections and `shops.bin`. Set `SF_LAND` to its matching `land.bin`. For `banks.mjs`, `SF_WALL_GATES` can replace `data/work/gates`. Include all the gate surveys, since that command checks the whole city. For `backs.mjs`, `SF_SHEETS` can replace `public/world/sheets`. Include all the southern sheets. Without `--write`, both commands only report what would change.

The first command projects each garage onto the retaining wall. A higher door aligned with a gate at street level becomes a basement wall. Unmatched and ambiguous gates are reported and left alone. Bits 6 and 7 of `lot` mark the two possible upper doors. The street survey uses `openings(r, { survey: true })` to recover the original positions and slot numbers on repeat bakes. The ordinary call used by rooms omits the closed doors. The second command measures the rectangles of southern decks, stairs and porches against road and sidewalk triangles. The top three bits of the wall byte `k` give the available depth in half-metres, or zero for no limit. Where a shorter deck will not fit, the back wall has ordinary windows.

The last two commands check the results. The garage survey should report zero changed files. Review unmatched and ambiguous gates. The deck check builds the restricted backs from the packed sections and fails on any remaining overlap. Compare entrances with `check-fronts.mjs` before applying the garage flags, since closed garage doors intentionally disappear from the visible openings.

## Shops

`tools/bake/shops.mjs` puts 12,354 shops into 7,907 houses. It takes the open map first (name, trade, position), then the city's list of kitchens and its register of businesses for houses the map says nothing about, finds the house by position or address, the wall by the nearest street side, and the place along the wall in metres. Owners' names are never used. The table holds only name, trade, place and a few bits; the front is grown from them.

Rules (`shops.js`): the front is divided among the shops by the usual width of their trade, a door to the floors above keeps its place at one end, a corner belongs to one shop only, which looks into both streets: the known one nearest to it, else the one on the main side (`corners` in `shops.js`; the house builds the side of the owner first). Material, frame, base, transom, recess, awning, sign, blade sign, goods on the sidewalk and typeface follow from trade, decade of the house and quarter: Chinatown gets tall signs with characters, box awnings and crates of vegetables, North Beach green, white and red cloth and gilded letters, the Mission bright boards and folding gates, Union Street painted wood and slim letters. Well-known places have their real colours in `CHAINS`, without their logos.

**Behind the glass** (`shopAt` in `material.js`): the room is a box as wide as the front, and a ray finds its back wall, its furniture and the row of goods right behind the pane. What that is follows from `room` of the trade: up to four boards of goods above each other, dolls in clothes, a ledge with cakes, tables, a menu over a counter, machines, mirrors, pictures. What stands within a metre of the pane has the sun on it, whatever is deeper fades: without that every shop looks closed by day. Upright blinds have strips of 11 cm like the real ones `interiors` hangs there.

Figures in clothes shops have hips, legs, arms, a skirt or trousers; in every other shop they have no heads. A row of goods mixes boxes, bottles and round things. A shop to let has its glass covered with sheets of paper from a roll. Names stand in the middle of one sheet of glass, notices hang beside the door from eye level down, and nothing covers anything else (`small()` in `front.js`).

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

**Lettering.** `type/text.js` writes any text in 15 Latin faces, two Chinese ones, and Korean, Japanese and Cyrillic: `write(F, text, { face, s, y, cap, align, d, col, on, how, bold, track, max, light })`, `how` one of `paint cut neon gold line glow`. The sheet holds 2,456 letters and characters (386 KB). It is made by `tools/bake/houses/type.mjs` from the names in the shop table and from `HAN`/`EXTRA` in `type/han.js`; a character that is not there is left out and reported by `has(face, text)`, so add it to `EXTRA` and ask for a new sheet.

## Chinatown

`china.js` makes the parts, all of them at three levels: eaves of glazed tiles with rafters and turned-up corners, scrolled and tiered brackets, painted iron balconies with fret, cross or picket railings, round columns, silk lanterns and strings of them. `chinatown(st, r)` at its end decides which ordinary house wears what: it asks for the street (Grant Avenue, Waverly Place, Stockton Street, near Grant, elsewhere), then draws an eave, balconies, a tiled roof over the shops, painted walls and lanterns with the chances in `CHANCE`, in one of eight sets of colours. Of the 602 houses of the quarter 144 wear at least one of the parts, on Grant Avenue 46 of 92. Over the shops are rooms and clubs with curtains, no offices with ceiling lights. A string of lanterns hangs over Grant Avenue every nine or ten metres from Bush Street to Broadway, 44 in all, none over a crossing; `tools/bake/shops.mjs` finds the walls they hang from and stores both ends as the third item of `shops.bin`, the record of the house has them as `r.strings`.

**The corners with pagoda roofs** everybody knows the street by are built by hand in `pagodas.js`: the former bank at Sacramento Street, Sing Fat and Sing Chong on both sides of Grant at California Street, the brick house at Pine Street. Heights and plans of their towers come from the scan, windows, brackets and lettering from photographs. No free picture shows Sing Chong: its towers stand where the scan has them, the rest follows its twin across the street, by the same architects. The version for more than 560 m gets their tiers from `stack` in `known.js`. Three of these outlines were wrong in the survey and are set right in `outlines.mjs` (`MOVE`: a corner put elsewhere).

For houses built with `kit.js` (heights in metres above the sea, colours as hex, every word of `o` in `china.js`):

```js
y.pagoda([[0, 0], [14, 0], [14, 9]], top, { out: 1.1, lift: 0.5, tile: '3A6655', beam: '3A5A48', under: '8E3D33', edge: 'EEE8DA', brackets: { kind: 'scroll', every: 2.6, h: 0.95, col: '9A3830' } });
y.gallery(F, 0.4, 7.2, floor, { d: 1.1, kind: 'fret', col: '9A3830', floor: '3C6251', posts: 2.9 });   // balcony, kind: fret | cross | picket
y.railing([0, 0], [6, 0], floor, { kind: 'fret', h: 1.05, col: '9A3830' });                            // the railing alone
y.scroll(F, s, top, { d: 0.75, h: 0.95, col: '9A3830' });  y.pillar(u, v, y0, y1, { r: 0.09, col: '9A3830' });
y.lampion([u, h, v], { r: 0.34 });  y.lampions(y.over(F, 3, h, 0.1), y.over(F, 3, h, 12), { n: 7 });    // one lantern, a string across the street
```

`china.GLAZE` and `china.PAINT` hold the usual colours. Lit lanterns have 48 cd/m², sway in the wind and are red at night: light that has gone through silk or coloured plastic is purer than what the same stuff throws back by day (`stained()` in `lights.js`, for sign boxes too).

## `openings(record)`: the contract with the rooms

`import { openings } from 'src/world/buildings/openings.js'` runs the generator and returns every window, door, garage and shop front as it was drawn, hand-made houses included, in 2 ms a house. One entry: `{ kind, a, b, n, y0, y1, w, cover, seed, … }` in the axes of the record, a → b with the inside of the house on the left, `n` outward, a and b where glass or leaf stand. The whole list of words is at the top of that file. `levelsOf(r, styleOf(r))` in `levels.js` gives the floor levels.

Windows of one room (side by side, less than 0.9 m apart, or round one bay) share `seed`, `cover` and lamp, so a living room never has one lit and one dark pane; offices built after the war keep a lamp for every window. `loft: 1` marks windows of dormers, stair houses and sheds, which stand above the roof line on purpose.

Near houses are drawn in five parts: the house, and the glass of its four sides. `sf.town.panes(i, k, away)` (house number `i`, side `k`) and `sf.homes.panes(i, k, away)` for the detailed ones dissolve the glass of a side in 0.4 s or bring it back; glass that is away throws no shadow, and stays away when the house changes its level. The glass of every pane that can go has a line in `openings`.

**Doors that open** (`swing.js`). Every street door of a house swings on its hinge, iron gates in front of it and pairs of shop doors too. The leaf stays part of the house: whatever is drawn inside `g.moves(() => …, leaf)` gets a mark (a negative shade byte, whose lowest bit says which of two leaves), and the vertex shader turns marked corners that lie in a door standing open. So a shut door costs nothing, an open one eight numbers a leaf, and its shadow turns with it at every level of detail. A leaf that has turned into the hall sees the sky only through the doorway and keeps a fifth of its light and of its mirror image; one that opens towards the street keeps all of it.

```js
import { doors } from 'src/world/buildings/swing.js'   // also sf.homes.doors and sf.town.doors
doors.near(x, y, z, 2.5)        // street doors of the houses close to the camera, nearest first
doors.hit(from, direction)      // the first door a ray meets, for clicks
doors.open(door, 1)             // 0 shut … 1 wide open, takes about a second; at most 16 leaves at a time
doors.pass(x, y, z, may)        // every frame, for whoever walks: opens before them if may(door), shuts behind them
```

A door knows its house (`home` or `town`) and `no`, its number in `openings(record)`, where its line says `swing: 1` with hinge, colour and drawing, `out: 1` if it opens outwards (shop doors in a recess deep enough for them) and `gate` for the iron gate. Nothing stands behind such a leaf. Its inner face and real panes in it belong to the rooms, which turn them by the same angle (`interiors/hinges.js`).

## Light at night

`lights.js` uses real numbers: one candela per square metre is 0.00017 in the unit of the engine, where a white wall in the noon sun is 5.7. White walls in a lit room are 80, in an office 75, in a shop 36 at the back of the night (`LAMP_SHOP`), a lit sign is 150, a silk lantern 48, neon 800 and a bare bulb 4,000. Which windows are lit depends on the hour and the house: 36 % in the evening, 8 % at midnight, 26 % before dawn; shops 92 %, 34 %, 55 %. Far away, windows that share a pixel are joined in groups with the same mean and scatter, so the city twinkles at every distance and never gets brighter or darker. Homes and offices wait for `uNight`, which the engine sets.

**Shops burn their lamps all day**, 300 to 500 lux in life. Until the sun is five degrees down they show all of that (`shopStrength`, 8.5 times the night's value), since the street outside is as light; then it goes down, as a camera set for the street at night would only see white glass. So at sunset a shop is about as light as the walls around it, in the blue hour three times as light. `skyWall()` says how bright the sky alone makes a white wall (measured for twelve heights of the sun); lamp and sky share the pixel in that ratio, so that nothing turns orange before its time. While the sun is up a pane stays glass and what the lamps add makes the room behind it paler; after that it gives light itself, each pane at its own moment.

## Checked

On 24 and 25 December 2026, with the state of this commit:

- **Every house built.** All 166,228 at level 2 and in the far version, about nine tenths of them at level 1 and more than half at level 0, the 1,891 surveyed ones at all levels: no error. Triangles a house, middle of the city to its edge: level 0 6,200 to 1,900, level 1 2,500 to 870, level 2 550 to 230, far 56 to 28.
- **Openings.** 618,202 windows, doors, garages and fronts of 6,366 houses against the glass that is really drawn: 44 panes without a line, all in three houses; the glass of closed back porches (5,372 panes) is left out on purpose. 16 houses have no door.
- **Changes of level.** The same view with all distances stretched: 1.36 of 255 in the Sunset, 0.11 % of the pixels by more than 20. Near and farthest version side by side at 40 m, where every difference shows: same outlines, floors, colours; walls of boards were 8 % too bright from afar and are not any more.
- **The skyline beside photographs.** Through the fitted cameras from Coit Tower, over the bay, from Potrero Hill and Tank Hill: outlines, heights, colours and window patterns agree building by building. Glass towers measured on the same spots of both pictures from Potrero Hill, after our darker sky is allowed for: brightness within a fifth (most within 3 %, 500 Folsom 19 % brighter), saturation 21 to 38 % against 20 to 42 %. Still dressed by kind and year only: 415 Natoma, 75 Hawthorne, 211 and 221 Main, 180 Sansome, 555 and 601 Montgomery, 30 Otis, the new blocks of Mission Rock and Treasure Island.
- **Near beside far, by numbers.** Colour, kind of surface and share of the sun read straight from the layers of the picture, the same patch in the near and in the far version. Mean colour differs by 2 to 5 % downtown and by 2 to 3 % among wooden houses; it was up to 12 %. Three causes: far windows were too dark (behind near ones hang nets, blinds and drapes, 0.16 on average with a third of the sun), piers and deep reveals did not hide the glass when one looked along a wall, and near concrete had a yellow tint because its texture is not grey.
- **A picky critic, twice.** First a helper who got nothing but our pictures beside photographs. Its three worst points, all repaired: Chinatown without its pagoda corners, rows of the Sunset without rooflines, far towers as blank slabs. Then the same pairs once more, by the session itself: speckled walls above 128 m, flat fronts on Grant Avenue, half-empty shop windows with no sun on the goods, office ceilings over Chinese shops, blinds without strips, paint that looked equally new everywhere, five entrances on a slope instead of the street. What it liked from the start: the Painted Ladies, the Pyramid, the places of the towers, the grain of the city from Twin Peaks.
- **Doors and the ground.** Of 2,893 street doors around Russian Hill the ground lies more than 5 cm above the sill at 8, more than 12 cm at 6, more than half a metre at 2; it was 41 at 5 cm. Of 313 garages 1, 0 and 0.
- **Building the wall shader.** 1.7 to 2.2 s whole, 0.5 to 0.8 s light, where the first version took 6.7 s on the same clock. Limit: 2.5 s.
- **Roofs against the aerials of 2022.** Twelve steps of brightness from 5 to 99 %: drawn 0.11 0.22 0.30 0.46 0.61 0.74 against measured 0.11 0.21 0.34 0.49 0.62 0.76.

- **Corners.** Cornices of two street sides that meet at a corner at the same height are one moulding with a mitre since 24 December; before, a square was missing at every street corner.

- **Corners of shops.** 485 houses have shops on both sides of a street corner; in 60 of the 156 in the first area two shops claimed the same corner, now none.
- **Doors.** 1,894 street doors of 632 houses at two levels: each has its own leaf where `openings` says it is, no triangle got lost.

## What is weak

- Two houses of the first area stand partly in the ground: 162 (571, 410), one block in the survey, in reality terraced houses and a tennis court on a slope of 25 m, and 1760 (212, -320), where the aerial shows a garden.
- Which kind a house is follows from its facts. A single house may be of another kind in reality; the row and the block should be right.
- Walls near the lens (1 January 2027): yellow brick reads as boards from across the street; brick at 5 to 15 m shows dark dots but no grid of mortar; fronts of cut stone have no joints; the underside of a bay is a flat grey where it should be boards; runs on plaster all have the same soft edge.
- About 500 of the 620 buildings in the Presidio (x -5300 to -2450, z -800 to 900) are drawn as shops (types 36 and 38). The assessor's roll knows no use for federal land, and `tools/bake/houses/types.mjs` probably falls back to shops there; they were barracks, officers' houses and stores.
- Shares inside a kind (how many false gables, how many arched windows) and what stands behind a house are estimates from photographs.
- The colour of a street front is measured for 20,462 houses. The rest follow the shares of their kind.
- Some bungalows (Westwood Park) read as flat boxes where the scan fit a level roof better than a hipped one.
- A few surveyed houses (records 136, 138, 147) need two to three times the triangles they should.
- From far away the rooms behind shop windows are painted and rather plain; near the eye `interiors` puts real ones there.
- 340 Fremont has the same white wall on every side; in reality its western half is dark glass. A tower has one look, not one for each side.
- 345 California lacks the glass bridges in its open slot.
- The Transit Center (2006, 1361) has a plain metal roof; in reality it carries a park with lawns and trees from end to end.
- Three houses reach with a corner of their parapet 0.7 to 0.9 m between the girders of a deck, below the roadway: 16301 (2065, 1662), 26544 (1772, 2377), 43626 (1034, 3626).
- The second critic pass was not made with fresh eyes.
- Seven towers rise less than a metre over their base: 11849, 18068, 24107, 41513, 43670, 46513, 158364.
- The 24 December height-map check put the ground more than 40 cm above three first-area sills including 1265 (105, 85) and 1167 (399, 305), whose walls look at a slope and not at a street, and 2 (587, 361). See the later triangle check above. In the city 1,773 of the 12,296 houses without a wall on a street have their entrance in a wall along which the ground falls more than a metre, though 1,119 of them have a level one: `back` in `levels.js` takes the longest. Changing it moves doors that `life` has baked.

## For the film

- **Treasure Island, near (3974, -2192) at 11 m.** Face the brick span at (4011, -2190) in the afternoon. Rise above the parapet, then settle among the benches in the raised court at (4025, -2210), 10 m above the bay.
- **Downtown from Coit Tower (1210, -105), at the height of its gallery, looking south:** the Pyramid between Bank of America, the masts of 345 California and the roofs of 505 Montgomery and 580 California, street by street as in reality.
- **Between two Golden Gateway towers at One Maritime Plaza (1850, 470), 40 m up:** the crossed braces run over the dark glass while the sky slides along in it.
- **Downtown at night from the south (1500, 2100), 220 m up, looking at (1800, 1300):** lit storeys in the dark glass of the new towers, the old stone ones with single windows.
- **The bank at Grant and Sacramento (1191, 898), eye level, looking up; then the brick corner at Pine (1212, 1093):** red pagoda roofs with turned-up corners against the towers.
- **A row in the Sunset (-6519, 4913), eye level, two in the afternoon:** gables, strips of red tiles, arched entrances, no two alike.
- **The Painted Ladies from Alamo Square (-1199, 2833), eye level, half past three in the afternoon:** the seven gables in a row against the towers of downtown; then closer (-1172, 2806) along the balconies with their fretwork.
- **722 Steiner from the corner (-1163, 2783), night:** through the big panes of the porch at the white panels under the hanging lamp, the dark door behind them, garlands and scales above.
- **Backs near Duboce Park from above the yards (-994, 3536), looking south, 16 m up:** a redwood stair winds down a brick-red house, fences and brick paths below, the hills behind.
- **West slope of Bernal Heights, over the gardens (258, 6082), 12 m up:** clapboard backs in pale blue, sand and yellow step down the slope, each with its own stair.
- **The Sunset from 50 m (-6440, 5000):** rows of flat roofs, white, grey and red, solar panels, a ladder of fenced yards between them.
- **Grant Avenue from Jackson Street towards the south (1140, 622), eye level, dusk:** strings of red lanterns one behind the other, red and green balconies, eaves with turned-up corners, sign boxes in red and green.
- **Waverly Place from Sacramento Street (1138, 884):** painted balconies on both sides of the narrow street.
- **Stockton Street between Broadway and Vallejo, eye level, towards the south (999, 676):** red and yellow box awnings with characters, tall signs over the sidewalk, crates of oranges and greens.
- **Columbus Avenue at Vallejo (986, 262):** Caffè Greco with its green frames and tiled base; at dusk the row of lit fronts under dark flats.
- **Grant Avenue at Vallejo (1089, 323):** The Saloon, the oldest bar of the city.
- **From the air at night, 275 m over the Tenderloin (500, 2600), looking north-east:** the shopping streets draw the grid with lines of light.

## Sources and licences

- Outlines, heights, ages, uses, businesses, kitchens: City and County of San Francisco, public domain (PDDL).
- Names and places of shops, buildings since 2010: © OpenStreetMap contributors, ODbL.
- Roofs and light wells: USGS 3DEP lidar CA_SanFrancisco_1_B23, public domain.
- Colours of roofs and fronts: USDA NAIP aerial pictures of May 2022 through the USGS, public domain. Only colours were read off, no picture is shown.
- Typefaces of the lettering sheet: SIL Open Font License 1.1; the list with authors is in `tools/bake/houses/type.mjs`.
- Photographs (Library of Congress, Wikimedia Commons, Openverse) were only looked at. No texture, picture or logo was copied.

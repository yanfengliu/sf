# Freeways, ramps, viaducts

Owner: `freeways` (`src/world/freeways/**`, `tools/bake/freeways.mjs`, `tools/bake/freeways/**`, this page).

## What stands

- 140 roads, 138 km: US-101, I-280, I-80 with the approach to the Bay Bridge, the Central Freeway, Presidio Parkway, CA-1, all ramps. The whole recipe is one file of 0.38 MB (`public/world/freeways.bin`), the page grows it in about a second in a helper (41 MB on the graphics card, all of it in full detail at every distance, so nothing ever changes with distance).
- Decks with the true heights and cross slopes of the 2023 laser scan, painted lines read from the scan's brightness (edge lines, dashes, dots, exit lanes; the left edge of a one-way road is yellow), joints, tar in the cracks, tones from the aerial photographs.
- Viaducts in the manner of their decade, after the National Bridge Inventory: mint steel girders on square steel columns (Bayshore Viaduct and old Central Freeway, 1955), dark girders on round beige columns (Central Freeway, 2005), hollow concrete boxes (I-280, I-80 of 2008), the double deck of I-280 with the lower road hung between the columns, slabs and tee beams. Parapets have the sections measured in the scan, the old ones carry a pipe on posts.
- Walls that hold a slope back, walls that hold the road up, sound walls: told from the height of the wall and of the ground behind it.
- Eight tunnels and underpasses, measured at their mouths in the raw scan: the four vaults of Presidio Parkway with leaning collars, the MacArthur Tunnel with its turquoise headwalls, the box of I-280 in Daly City, the underpasses at the toll plaza and at Glen Park. Inside, the light comes from the lamps and from the distance to the mouth (`inside.js`), because no probe and no shadow of the page knows about it.
- Presidio Parkway's own guard: a kerb with two red square rails, also in the tunnels.
- A mask that makes the ground give way where a road lies on it, and below the middle of a tunnel's shell where the wide cells of the terrain would cut through the vault (`hole.js`).
- Ramps begin and end on the line where the asphalt of the grown streets begins (105 mouths), slanted from corner to corner where the crossing is, and lie there on the ground the streets are grown on. Where two roads part or join, both follow the lines painted there.

## How it is made

| stage | what it finds out |
|---|---|
| `scan.mjs`, `points.mjs` | laser points along all freeways and bridges |
| `levels.mjs`, `level.mjs`, `ridge.mjs` | the height of every road, also under other decks |
| `roads.mjs`, `marks.mjs`, `lanes.mjs`, `gore.mjs` | painted lines, lanes, tips of the ramps |
| `edges.mjs` | where every road ends on both sides, and how |
| `recipe.mjs` | all of that at one station every 4 m; roads hidden under another deck |
| `tidy.mjs` | hooks and flares of edges taken out; stretches the scan never saw laid on the bare ground |
| `joints.mjs` | places set by hand after the rolled-out scan (tips, gores, shared roadways), seams between neighbours, the joints with the two great bridges |
| `tubes.mjs` | the tunnels: mouths, walls, the ground that gives way around them |
| `above.mjs` | where a deck lies above another road: there it is a bridge, or it lies on a tunnel's roof |
| `mouths.mjs`, `grown.mjs` | where a ramp meets a street, after the map of asphalt that the streets are drawn from. Runs last, so it has to be repeated (`recipe`) when the sheets of the streets change |
| `bents.mjs` | what make every viaduct is, and where its columns stand (searched: between the streets, evenly spaced, in line with the deck above) |
| `gear.mjs` | posts, sign bridges and other things over the lanes, found in the scan |
| `check.mjs` | overlaps, jumps, slopes and kinks of the whole net |
| `../freeways.mjs` | packs the recipe |

In the page: `recipe.js` opens it, `walls.js` tells what stands at the edges, `grow.js` makes decks and barriers, `tube.js` and `tunnels.js` the tunnels, `under.js` girders, columns and abutments, `mask.js` the ground's mask, `deck.js` and `parts.js` the two materials, `works.js` the makes of viaducts with their parapets.

## Lessons

- The scan cannot see a road below another one: there the lower deck needs edges from its lines, and columns come from a rule.
- One spot without a legal place for a column made a whole viaduct fall back to a crude rule. A forced column that costs much keeps the rest right.
- Retaining walls are smeared over two metres in the terrain: the ground has to give way 2.2 m behind them, and a strip of our own climbs to it.
- Straight edges stay straight in a mask of distances with one value a metre. Square corners do not: a strip that begins has to begin slanted.
- A road that passes below another one is not seen by a rule that looks at the bare ground: walls and columns stood in its lanes. Drive every lane with rays after every bake.
- The page's exposure follows darkness by a third only. Inside a tunnel the lamps count ten times what they give, or everything is black.

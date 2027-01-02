# Open grounds: playgrounds and golf courses

## Playgrounds that had nothing on them (row 15 of section 111 in docs/work/not-built.md, 1 January 2027)

129 play areas got ground and equipment by rule: the children's play areas of the city's list of park grounds and the named playgrounds of the open map that had no equipment in `public/world/play.json` and nothing made by hand. 87 towers, 51 castles (two towers with a rope bridge), 103 swing frames, 90 rope pyramids, 249 spring riders, 52 rubber mounds, benches, taps, pails and balls, fences with one gate.

Code: `play/lay.mjs` (bake: which grounds, what stands where; `plan.js`), `play/kit.js` (the pieces), `play/expand.js`, `play/open.js` (copies, `field.js`), floors in `ground.js`.

Measured: outlines from the open map and the city's list; roads, walks, houses, trees and shrubs that keep the pieces off. By rule: what stands there follows the free area and a start number; benches and taps look in; the floor is poured rubber in three colours, sand or bark. Guessed: sizes of the pieces (usual ones), colours, which floor, where the gate is. No ground was seen in photographs.

`regions/civic-center/playgrounds.js` (hand-made) is untouched; its shapes were not moved into the kit, because the kit draws copies and those are single pieces.

Weak: residents use only the pieces of `play.json`, so no child plays here yet; the pieces stand on the drawn ground but their floor is not flattened on a slope (towers reach 35 cm into the ground).

Check: `node regions/grounds/play/test.mjs` (no piece or fence panel in a road, house, trunk or shrub, on another or outside its ground).

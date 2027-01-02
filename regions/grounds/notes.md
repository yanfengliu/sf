# Open grounds: playgrounds and golf courses

## Playgrounds that had nothing on them (row 15 of section 111 in docs/work/not-built.md, 1 January 2027)

129 play areas got ground and equipment by rule: the children's play areas of the city's list of park grounds and the named playgrounds of the open map that had no equipment in `public/world/play.json` and nothing made by hand. 87 towers, 51 castles (two towers with a rope bridge), 103 swing frames, 90 rope pyramids, 249 spring riders, 52 rubber mounds, benches, taps, pails and balls, fences with one gate.

Code: `play/lay.mjs` (bake: which grounds, what stands where; `plan.js`), `play/kit.js` (the pieces), `play/expand.js`, `play/open.js` (copies, `field.js`), floors in `ground.js`.

Measured: outlines from the open map and the city's list; roads, walks, houses, trees and shrubs that keep the pieces off. By rule: what stands there follows the free area and a start number; benches and taps look in; the floor is poured rubber in three colours, sand or bark. Guessed: sizes of the pieces (usual ones), colours, which floor, where the gate is. No ground was seen in photographs.

`regions/civic-center/playgrounds.js` (hand-made) is untouched; its shapes were not moved into the kit, because the kit draws copies and those are single pieces.

Weak: residents use only the pieces of `play.json`, so no child plays here yet; the pieces stand on the drawn ground but their floor is not flattened on a slope (towers reach 35 cm into the ground).

Check: `node regions/grounds/play/test.mjs` (no piece or fence panel in a road, house, trunk or shrub, on another or outside its ground).

## Golf courses (row 56 of docs/work/not-built.md, 1 January 2027)

The courses of the open map inside the city: 161 fairways and 22 roughs repainted with grass of their own, 199 greens with a collar and mowing stripes, 433 tee boxes raised 10 cm, 522 bunkers cut 28 cm into the ground inside a raised rim of turf, with raked sand, 199 flags that wave over their cups, 733 tee markers, 511 rakes, 125 hole boards, 106 posts at 150 yards. Cart paths are the ground's own paths (all 221 of the map are highways too).

Code: `golf/lay.mjs` (bake → `golf/plan.js`, outlines in a few letters each, `golf/pack.js`), `golf/expand.js` (ground and things), `golf/kit.js`, `golf/open.js`.

Measured: every outline, pin and line of play from the open map. By rule: collar 1.1 m round each green; mowing along the line of play; tee markers across it, colour by the length of the hole; one rake in each bunker large enough; a board at the back tee; a post at 137 m from the middle of the green. Guessed: depth of bunkers, height of tees, colours of grass, flags, markers, boards. No photograph was looked at.

Weak: greens are flat on the terrain, without contour of their own; a bunker's face is straight down, the turf does not hang over it; 50 bunkers have a trunk of the laser scan or a way somewhere in them and are left as they are; nobody plays golf yet.

Check: `node regions/grounds/golf/test.mjs` (no flag, marker, rake, board or post in a road, house, trunk or shrub, or outside its green, tee or bunker).

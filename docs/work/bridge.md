# Golden Gate Bridge

`src/world/assets/landmarks/bridges.js` makes the bridge that stands from the start: towers, cables, hangers, deck, truss, piers. `src/world/assets/landmarks/bridge/` holds what is added when somebody looks closely, and the numbers both share. Builder: `bridge` in `tools/owners.json`. Test: `node tools/bridgetest.mjs`, under a minute, no browser.

## How it is put together

- `plan.js`: the bridge in numbers. Frame of a tower: s metres along the bridge from the middle of the south tower to the north, t metres across it to the east, y metres above the sea. It is loaded at the start, so numbers that only the close parts need stand in `work.js`.
- `body.js`: legs, struts, brackets, and what stands on a leg as it looks from afar (platform, saddle, pedestal, lamp, the two dishes), all closed bodies, used by the bridge that stands from the start. The bodies run 10 cm into each other, so no sun leaks through a joint into the shadow.
- `steel.js`: the material that takes the place of the plain one: cells, plates, seams, about 600,000 rivets a tower, paint of different age, salt and rust. Everything is worked out in the pixel from the place on the wall and averaged over the pixel, so rows of rivets come in by themselves as one gets nearer and never flicker. A rivet is not geometry: it tilts the paint and throws a small shade.
- `head.js`: what stands on and hangs from a tower. Both have over each leg a platform with rails, a cast saddle, a pedestal with its cage, sleeves in which the cables end, and between the legs the walkway with its steps and rails, galleries, ladders, doors, manholes, and one lamp that turns, on the eastern leg. Only the south tower has the frame with two dishes and a white antenna and the mast with wind instruments. The north tower is the same one turned round, because the main span lies on its other side.
- `rope.js`: the skin of the cable with its wire winding, five patterns of cast bands, the loops of the hangers, clamps, hand ropes on their posts. Each is made once and set in place many times.
- `rods.js`: ropes and rods that keep their width in light and shade below a pixel; they are blended over the picture instead of being cut out of it. They are drawn after the bank of fog, so they fade in it by themselves.
- `cradle.js`: the painters' frame on the second strut and two platforms that hang from the south tower.
- `men.js`, `dress.js`, `fit.js`: who works there and what they wear.
- `close.js`, `close.worker.js`: the close parts are built in a helper beside the page. `index.js`: when they are fetched and shown.
- `stage.js`: the bridge alone, for `node tools/desk.mjs bridge` (page 5314).

## When it is there

- The city asks for the close parts (`src/world/later.js`) when a metre of a tower or of its cables covers 2.4 pixels. The people come at 6 pixels a metre. Nothing of it is loaded before, and nothing is drawn or worked out while nobody looks closely.
- They come in without a step: the outline of the plain bridge is that of the fine one (at most 0.31 square metres of it vanish), and with `uIn` at 0 the new material paints exactly what the old one painted.
- If a part cannot be fetched, the plain bridge stays, the page tries once more after six seconds, and `missing()` says 0, so that no film waits for it. If a helper never answers, the same happens after a minute: everything that waits for it is let go at once and the helper is ended. What comes later still makes nothing: every step first asks whether anybody waits, so no helper is started and nothing is put into the city that nobody looks after.
- Cost, at 1920x1080 on the stage: 0.15 to 0.23 ms on the card, 0.12 to 0.19 ms on the main thread. Limits: 0.5 and 0.3.

## The people

- By rule: on working days from seven to three two ironworkers walk on one of the four pieces of cable beside the south tower, another one every day, half a metre a second, down and up again. A painter with a roller stands on each platform, somebody works on the lamp of the near leg.
- The two walk one ahead of the other. Each has a stretch of their own; at its end both turn round, and whoever went ahead goes behind, so they never meet and never stand still for longer than a turn takes.
- Their hands stay on the ropes also over the cable bands, where the path steps up and the ropes do not: `sag` tells the walk how far the ropes hang below their usual height over the path. The test measures at most 2 cm between the hollow of a hand and the middle of its rope, over 160 seconds with two turns.
- The painters use the pose `paint` of the crowd (`folk/act/painter.js`): strokes of 56 cm, the roller on the edge of a folded rib, the left hand on the rail behind them, both feet inside the platform.
- They are people of the crowd (`folk`): the walk between the two ropes is `folk/act/ropes.js`. Helmet, harness, belt, tool bags, roller and its handle are one mesh on their bones. `fit.js` says for each of the five how far every point of a strap lies from the plan, measured on the body, so that it neither floats nor sinks in.
- Each of the two is hooked to both hand ropes, the others to a rope of their own.
- In the film (`"kind": "ironworkers"` in the cast) the first is `down` metres from the tower's middle at second `t`. Where everybody is, and what their hands do, follows from the second of the film alone, so they go on as people do while the city's clock races, and every part of a recording fits the next.

## What the real one has

From the operator's pages and the chief engineer's report:

- Towers 746 feet above the water, 500 feet above the roadway; the foot of a leg 33 by 54 feet; both towers 44,000 tons.
- A leg is a bundle of cells 3 feet 6 inches square: 103 at the foot (15 by 9), 21 at the top (7 by 3). Where cells end the plates slope over about 21 feet. Manholes about 70 feet apart. About 600,000 rivets driven on the spot in a tower. The only ornament is upright fluting.
- Four struts above the road, each about three cells wide, with folded plates on their faces. Balconies run around the legs. There is a lift in the east leg; the climb by ladders takes up to 20 minutes.
- Main cable 36 3/8 inches with its wrapping, 27,572 wires in 61 strands, 7,650 feet long, sag 470 feet. The wrapping ends about 15 feet before a saddle at a collar; over the saddle lies a groove with a steel cover, in its middle a small penthouse with manholes.
- A cast band every 50 feet, held by bolts; over it run two loops of rope of 2 11/16 inches, so four parts hang down. 250 pairs, renewed from 1972 to 1976.
- Turning beacons stand on pedestals above the two eastern saddles: one red light a tower, not one in the middle.
- The top of a tower moves up to 22 inches towards the shore and 18 towards the channel.
- Sidewalk 10 feet, roadway 62 feet, 90 feet from cable to cable.

From photographs:

- One hand rope on each side, 1.10 m above the cable and 0.42 m beside it, on pairs of thin rods at every band.
- Every wall between two cells carries four rows of rivets, 15 cm apart, staggered. Level rows come every 2.29 m, by turns a seam of two plates and a stiffener behind them, and change from cell to cell. Heads are 36 to 38 mm wide.
- Galleries stand out 0.53 m on brackets 0.6 m apart, with two rails at 0.6 and 1.15 m.
- The top of the south tower, as it was on 15 April 2017: the legs go straight up to a platform that stands out 0.28 m at its ends and 0.58 m at its sides, on short brackets. The saddle is a ribbed casting of two unequal halves: the cable comes up more steeply from the shore, so the highest point of its back lies 0.42 m towards the main span. On it a pedestal that gets narrower, with a cage of two frames of angle iron whose openings have eight sides. The men's ropes end there on turnbuckles.
- Between the legs, on the walkway: a frame of channels with two dishes 3 m across, one to the hill in the north and one down to the toll plaza, with stays to their rims, and behind it a white whip antenna. It ends at the height of the cages. Older photographs show other things there, so the year matters.
- Rain leaves darker streaks below the ledges, patches of newer paint are richer, old paint in the sun is paler.

## Colour

- International Orange. The operator gives about CMYK 0/69/100/6 or sRGB 192, 54, 44 for a sample. In photographs the sunny side is about 220, 110, 80 to 229, 103, 64 and the shady side 121 to 125, 54, 47. The albedo `IO` in `plan.js` comes out like that here at noon.
- By day the bridge looks raspberry red from the city, and that is the air, not the paint: at 5 km and 9 in the morning red is still four fifths paint, green only a third and blue a tenth. Measured in photographs: from Pier 39 the hue is 308 to 336 degrees, from Twin Peaks 336 to 343, with a long lens in full sun 354. The paint has 16, the published sample 4.
- Through 5 to 9 km of air the shade turns violet: the blue light the air itself adds. Photographers take it away with a filter. The renderer does that by the length of the lens: nothing up to 200 mm, most of it from 1600 mm on.

## Sources

Looked at, nothing taken from them:

- Operator, facts and figures: https://www.goldengate.org/bridge/history-research/statistics-data/design-construction-stats/
- Operator, how the towers were built: https://www.goldengate.org/exhibits/worlds-tallest-bridge-towers/
- The chief engineer's report of 1937: https://archive.org/details/goldengatebridge1970gold
- Photographs of the Historic American Engineering Record at Wikimedia Commons, public domain: HAER CAL,38-SANFRA,140 numbers 25 and 32, HAER CA-31 numbers 27, 28, 30 and 31, and the views from and of the top of the south tower of 1984.
- For the top: "Golden Gate Bridge tower views 01.jpg" to "18.jpg", 15 April 2017 (CC BY-SA 4.0), and "GoldenGateBridge BatteryEastTrail(2025).jpg", all at Wikimedia Commons.
- For the colour by day, at Wikimedia Commons: "Golden Gate Bridge from Pier 39.JPG", "Golden gate bridge seen from twin peaks.jpg", "Golden Gate 04 2015 SFO 1751.JPG".
- Photographs at Wikimedia Commons: "Golden Gate Bridge architecture 10.jpg" (CC BY 2.5), "Golden Gate Bridge, detail South tower.jpg" (CC BY-SA 4.0), "Golden Gate Bridge - Top.jpg" (CC BY-SA 3.0), "A different view of Golden Gate Bridge.jpg".

## Still weak

- The cups and the vane of the wind mast do not turn yet.
- On the steep piece of cable beside the tower the hips of the two who walk there jump by 4 to 7 cm at a step (the walk belongs to `folk`).
- The haze filter could begin at 60 mm instead of 200. Then the tower would turn from raspberry towards rust while the film zooms in (38.8 to 39.8 s; expected hue 354 instead of 349 at 39.00 s, about 0 instead of 354 at 39.50 s), and the way back in the dusk (43.75 to 45 s) would be clearer as well; views from very near keep today's air. Written and agreed with the builder of the engine, but never compared in pictures, so it is out again: `.cache/bridge-open/haze-from-60mm.diff`, `git apply` brings it back.
- The new top has been seen in the film's pictures, from 5 km away, and in drawings, but not yet from close by on a graphics card (views crown, cage and north of `stage.js`).
- What the fine bridge costs was measured on its test page only (1920x1080: 0.15 to 0.23 ms on the card, 0.12 to 0.19 ms on the main thread, before the new top), not yet in the whole city.
- Below the road and on the sidewalk the bridge is still the plain one. What comes next is written and passes its checks: riveted railing, kerb rail with its wires, lamp posts, floodlights, twisted hanger ropes, the door to the lift, the lower gallery with its ladder. It has only been seen in drawings on the processor, so it stays out. The files lie in `.cache/bridge-sidewalks/`, in the same folders as here, with the drawings made so far. To go on: lay them over these, run `tools/bridgetest.mjs`, look at the views rail, kerb, lamp, hanger, platform, door and beside of `stage.js` on a graphics card and measure what they cost; after that `bridge_gate` may leave `src/world/things/lamps.job.js`.

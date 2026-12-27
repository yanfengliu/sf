# Playgrounds and courts

People at places made for something do what the place is for. Owner's wish of 26 December: "People on tennis / basket ball / soccer courts should be playing the actual sport. Same for all other purposeful places", and at playgrounds "a mix of children playing at the playground and adults watching them".

## How it works

- `tools/bake/play.mjs` writes `public/world/play.json`: 1,093 courts from the yards (sport, middle, direction, length, width) and 138 playgrounds with their equipment. Run it again after `yards.mjs`, `trees.mjs`, `bushes.mjs`, `things.mjs` or a new run of life (it needs `life/<sheet>/net.bin`), then `node tools/own.mjs release things`.
- The two playgrounds before City Hall are modelled by hand (`regions/civic-center/playgrounds.js`); where one swings, slides and climbs there stands in `src/world/play/places.js`.
- `src/world/play/kits.js` holds every piece of equipment as numbers: the ground it needs, the way up, the way down, the seats. `kit.js` draws the same numbers. A new piece needs both, and a line in `WISH` of the bake.
- `src/world/play/playing.js` makes the programmes of children (swing, slide, mound, sand, running, back to the parent) and of those who mind them (watch, talk, push a swing). `courts.js` plays tennis, pickleball, basketball and soccer: who serves, where the ball lands, who gets there in time, who scores. Both run in the helper (`src/world/life/near.worker.js`), half a minute ahead.
- The page gets pieces of motion like those of everybody else and flights of the ball (`[number, kind, x0, h0, z0, t0, x1, h1, z1, t1, how]`), and draws seats, balls, baskets, goals and equipment in `src/world/play/index.js`.
- Movements that belong to one piece (a stroke, a shot, a way up) run from 0 to 1 over its length, so the racket meets the ball whatever the length is. The moment and place of contact stand in `HIT` of `courts.js` and must be those of the pose in `src/world/assets/folk/act/play.js`.
- Who comes to a court is decided by the residents' day, not here. Too many for a game wait at the side.

## Checks

- `node tools/life/games.mjs 12` plays twelve matches without a page and fails on people who jump or run too fast, balls that break off, and balls that do not leave racket, hands or foot.
- `node .cache/fam/watch.mjs` (not in git) waits until somebody makes a given movement and photographs it.

## Not there yet

- Baseball and softball fields (39), volleyball (4), skateparks (6), places for exercise (14), bowling greens, dog areas: people still stand, walk or talk there.
- 33 play areas have no equipment: no walkable ground in the residents' map, or trees and shrubs all over.
- Few people come to the courts on a Tuesday morning, so big soccer fields are mostly empty and matches are small. The next run of life should send more, in groups, and in clothes for sport.
- Visitors on their way to somewhere else may still walk through a swing set; the residents' map of walkable ground does not know the equipment.
- `folktest.mjs` feeds seconds and not shares, so it does not check the new movements.

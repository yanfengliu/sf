# Playgrounds and courts

People at places made for something do what the place is for. Owner's wish of 26 December: "People on tennis / basket ball / soccer courts should be playing the actual sport. Same for all other purposeful places", and at playgrounds "a mix of children playing at the playground and adults watching them".

## How it works

- `tools/bake/play.mjs` writes `public/world/play.json`: 1,093 courts from the yards (sport, middle, direction, length, width) and 116 playgrounds with their equipment. A "dog play area" of the city's list is none of them (until 27 December 22 of those had swings and castles among the dogs). What stands stays where it is when it runs again (the residents' map has holes around the equipment it knew; `anew` chooses all places again, and then that map has to follow). Run it again after `yards.mjs`, `trees.mjs`, `bushes.mjs`, `things.mjs` or a new run of life (it needs `life/<sheet>/net.bin`), then `node tools/own.mjs release things`.
- The two playgrounds before City Hall are modelled by hand (`regions/civic-center/playgrounds.js`); where one swings, slides and climbs there stands in `src/world/play/places.js`.
- `src/world/play/kits.js` holds every piece of equipment as numbers: the ground it needs, the way up, the way down, the seats. `kit.js` draws the same numbers. A new piece needs both, and a line in `WISH` of the bake.
- `src/world/play/playing.js` makes the programmes of children (swing, slide, mound, sand, running, back to the parent) and of those who mind them (watch, talk, push a swing). `courts.js` plays tennis, pickleball, basketball and soccer: who serves, where the ball lands, who gets there in time, who scores. Both run in the helper (`src/world/life/near.worker.js`), half a minute ahead.
- The page gets pieces of motion like those of everybody else and flights of the ball (`[number, kind, x0, h0, z0, t0, x1, h1, z1, t1, how]`), and draws seats, balls, baskets, goals and equipment in `src/world/play/index.js`.
- Movements that belong to one piece (a stroke, a shot, a way up) run from 0 to 1 over its length, so the racket meets the ball whatever the length is. The moment and place of contact stand in `HIT` of `courts.js` and must be those of the pose in `src/world/assets/folk/act/play.js`.
- Who comes to a court is decided by the residents' day, not here. Too many for a game wait at the side.

## Checks

- `node tools/life/games.mjs 12` plays twelve matches without a page and fails on people who jump or run too fast, balls that break off, and balls that do not leave racket, hands or foot.
- `node .cache/fam/watch.mjs` (not in git) waits until somebody makes a given movement and photographs it.

## Ball fields, skateparks, exercise, dogs

- `tools/bake/spots.mjs` writes the list `spots` of `play.json` from `tools/data/purposes.json`: 83 ball fields with home plate, direction and base paths, 69 places for exercise, 29 volleyball courts (three of them the nets people put up on Marina Green), 9 skateparks, 2 bike parks, the skating ground at Sixth Avenue, 14 greens and courts for bowls, 57 dog areas. `--look` draws every ball field on its aerial photograph. Run it again after `play.mjs`, then release `things`.
- `src/world/play/spots.js` has the programmes: softball with batter, pitcher and fielders in gloves, volleyball, bowls and bocce, rounds on a skateboard with ollies (only so many have a board, whoever else comes stands round the edge in small groups, `Onlooker`), and exercise in turns (pull-ups at the bar, push-ups, squats, lunges, sit-ups, stretching at the low bar). `kit.js` draws bases, plate, backstop, net and bars.
- The movements are in `src/world/assets/folk/act/{street,field}.js`. When and where ball, bat, board and bar are met, how long a movement lasts and where the ball lies in the hand until then stands in `act/meet.js` (`HITS`, `SECONDS`, `HELD`), and `spots.js` reads it there. A softball that has been caught is out of sight in the glove until the next throw; a volleyball is carried under the arm.
- What somebody plays with (racket, bat, glove, board) stays with them between two strokes (`TAKES`, `GEAR` in `src/world/life/distant.js`). Quick strokes have their pictures where the arm swings (`QUICK`).
- Dogs: `src/world/play/walkies.js` finds in the files of life who is out because of the dog, also on the way home. `src/world/play/dogs.js` is what the dog does: at the owner's side on a hanging leash, sniffing, waiting, sitting down; in a dog area it runs free, chases others and comes back. A dog goes only where its owner could walk too (`fits`, `beside`): on the side of a house it changes sides, on narrow stairs it follows. `node .cache/fam/packwall.mjs` (not in git) counts dogs in walls and on roofs. `src/world/assets/dogs.js` draws twelve breeds. A household keeps the same dog for ever.

## School fields

Seven American football fields had visible markings in the aerial survey.
Three more map tags cover a roof, a lawn and an unmarked practice space.
The position, direction, end colours and track follow the local
[map and survey](southern-streets.md#local-inputs). The yard lines, hash
marks and goals use the [NFHS eleven-player field diagram](https://assets.nfhs.org/umbraco/media/1017259/football_field_diagrams_2016.pdf#page=1)
as a guide. The paint scales down to fit short fields. Logos and lettering
are omitted. The support depth, pad colours and individual lane widths
are estimates. At the east end in I6 the ground falls away more than
70 cm behind the line, so both supports there use a shorter neck.

G10 and H10 share a single field. At Jefferson the south end and track
lie beyond the detailed streets. The yard file keeps the regional
triangles under that bend for clipping paint to the actual ground. Use
the lead’s bake queue after rebuilding the bay or these yards.

1. Run `tools/bake/yards/fields.mjs` and repeat with `--check`. The first
   pass replaces only the surface records and field data on seven sheets.
2. Run `tools/bake/goals.mjs` for the 14 uprights. It retains existing
   playgrounds, spots and court order. A full `play.mjs` run also writes
   the goals. Follow a full run with `spots.mjs`.
3. Run `tools/bake/yards/fieldcheck.mjs` for grass exclusion, centre lines,
   corners on the regional mesh and the bounds and winding of both goal
   models. Inspect the two sides of the line at z = 11,760 m from a low
   angle as well as from the stands.

The field equipment is static. An American football practice needs its
own people, timings, ball and handling rules.

## Not there yet

- Fishing piers, golf courses, surf, kites, model boats, chess tables: known (`purposes.json`), but nobody goes there for it yet. That is for the next run of life.
- Horseshoes, handball, archery, bike polo and disc golf have no programme.
- 18 play areas have no equipment: no walkable ground in the residents' map, or trees and shrubs all over.
- Few people come to the courts on a Tuesday morning, so big soccer fields are mostly empty and matches are small. The next run of life should send more, in groups, and in clothes for sport.
- Visitors on their way to somewhere else may still walk through a swing set; the residents' map of walkable ground does not know the equipment.
- `folktest.mjs` feeds seconds and not shares, so it does not check the new movements.

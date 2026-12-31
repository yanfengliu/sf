# People, second version

The user asked for much more realistic people: cloth physics, bones and muscles, natural animation, and above all faces.

## Decisions

- Base characters come from Microsoft Rocketbox (MIT licence): photographed skin and clothes, 81 bones, 175 face shapes per person (visemes, blinks, FACS units), and hundreds of motion-captured clips on the same skeleton. Raw files live in `data/raw/people/rocketbox` (not in git).
- The page ships the small original mesh of each person and refines it on arrival: one round of Loop subdivision gives the close-up level, the original points are the next level, and index lists over the same points give the far levels.
- Close people go through a deform pass on the graphics card, one texel per point: face shapes, muscle bulge, skinning, then cloth simulation, then normals. All drawing passes read the result.
- My own footstep planner stays (`people/walk.js`): feet never slide and land on real treads. Motion capture drives everything above the feet.
- Hair is built from strips that follow the hair direction found in the photographs.
- ICT-FaceKit (MIT) and MakeHuman (CC0) were fetched as alternatives and are not needed so far.

## Where things are

- `tools/bake/folk.mjs` turns the raw characters into `public/world/folk/` (about two minutes; `--only <id>` for one person, `--geometry` skips the pictures).
- `src/world/assets/folk/` draws and moves them: `deform.js` (muscles, skinning, cloth on the graphics card), `walk.js` (footsteps), `reel.js` (what people do while standing), `face.js`, `streets.js` (walking routes and avoidance), `crowd.js` (the public functions).
- `stage.html?asset=folk` is the review stage. All 49 people: 20 women, 25 men, 4 children.

## Still weak

- Seated people and cable car riders have not been watched closely with cloth on.
- Trunk leans back slightly when walking down stairs.
- One man's jacket, shirt and trousers are a single piece of cloth.
- Few colour variants of the same clothes.

# Third version: everything people do, and every kind of person

The city is to be lived in: people eat, cook, sleep, work, ride, push, carry, play and rest, in rooms and in the open. The simulation says who does what where (`src/life/`), the rooms offer the places (`src/world/interiors/`), and the crowd shows it. Two pieces of work, separate by file.

## A. What people do

`src/world/assets/folk/poses.js` is the list: 141 poses as plain data with the body's place, what they touch and at what height, what is in the hands, the room they need, and `as`, the stand-in while a pose isn't made. Others plan with it already, so names stay; numbers may be corrected, `made: true` is set when a pose is done, poses may be added.

- `addStanding({ clip: 'eat', x, y, z, heading, on: { table: 0.74, reach: 0.38 } })`, `addPassenger(…)` the same in a vehicle's frame, `addWalker({ gait: 'jog', carry: 'stroller', path })`. Unknown or unmade names show their stand-in, never an error.
- Every pose must also come out of `still(p, time, out, o)` alone: a pure function of person and time, because `src/world/life/distant.js` takes a few frames of each for the thousands farther away.
- Motion capture first, where there is any: 290 clips lie converted in `.cache/folk/clips` (source `data/raw/people/rocketbox/Animations`), among them running, clapping, cheering, seated gestures, stretching. What is packed for the first visit (`moves.bin`) stays as it is; further clips go into a second file `moves2.bin`, at most 2 MB, loaded after the first picture.
- Everything else is authored: key places for hands, elbows, hips, spine and head over time, solved with the limbs of `pose.js`, laid over the breathing and small shifts of a captured clip. Nothing moves in straight lines at constant speed, nothing repeats exactly, both sides differ, the body leads and the hand follows, weight is where the feet are, eyes go to what the hands do.
- What is in the hands is really held: fingers close round it, it stays in the grip, it touches the plate, the stove, the string. Things larger than a hand's breadth come from others (furniture from the rooms, bicycles and strollers from `../vehicles/`), so the pose takes their measures from `on` and gives back nothing but the body. Small things (`fork`, `book`, `broom`, `guitar` …) belong into `things.js` or a file beside it, at two levels of detail, a few hundred triangles each.
- Bodies differ in size: 1.10 m to 1.95 m have to reach the same table. Children's feet hang from chairs.

Order: 1. gaits (`brisk jog run aged cane toddle romp handinhand`), 2. at tables, on benches, on the ground, lying, 3. riding and driving, 4. carrying and pushing, 5. counters, kitchens, cleaning, 6. trades, 7. play, music, sport, greetings.

Done means: seen on the stage beside photographs or film of the real thing, from four sides, at the start, middle and end of the movement, on at least four bodies (small woman, tall heavy man, child, somebody in a skirt or long coat); nothing passes through anything; feet and seats touch without sliding; cloth is calm; a test (`tools/folktest.mjs`) runs every made pose on every body and fails on holes in the numbers, joints bent the wrong way, hands more than 1 cm from what they hold, feet below the ground, more than 0.06 ms for one body.

## B. Who there is

Missing: children of 3 to 8, people over 70, more Asian faces and bodies of all ages (more than a third of the city), heavier people, and work clothes (Muni operator, builders' vests, scrubs, cooks, police, fire, aprons). Rocketbox has builders, cooks, nurses, police, firefighters and pilots under the same MIT licence that aren't fetched yet. To be settled before building: whether heads share one mesh, so that faces can be mixed from two or three; shape by numbers (age, weight, height, proportions of a child) computed on the page, not shipped; and graphics memory, which must not grow beyond today's 450 MB, so people are loaded by neighbourhood and need.

# Faces near the lens

Skin, eyes and hair for a lens at arm's length, 35 cm to 4 m, for all 49 bodies by rule. Files: `src/world/assets/folk/face/`, test `tools/facetest.mjs`, review stage `stage.html?asset=folk/face/stage&ids=Female_Adult_01,Male_Adult_01&walk=0&look=1` (add `room=77&in=12` for the kitchen of house 77).

- Nothing is loaded until somebody is nearer than 9 m. A helper (`build.worker.js`) then makes the head of each body the first time it is wanted; it ends after a minute without work.
- `index.js` keeps eight places. A head comes in from 4 m to 2.2 m; from there on the body leaves its own face away and this one draws all of it, painted hair and hats too. The four nearest get a rounder net from 2.2 m to 1.4 m (`head.js`): same corners and middles as the body, new points on curved patches, those on the border to the body pinned to its edges, so no gap can open.
- Skin (`look.js`): four small tiles of real relief in millimetres (cheek, nose, lines, lips; `pores.js`) lie on the head at rest, so nothing swims when a face moves. Where pores, oil, blood, blue, beard and down are is drawn once for the layout all bodies share (`zones.js`). Who somebody is (rough, old, oily, freckles, spots of age) comes from the body and from a number of its own (`who.js`). `tone.js` brings face, neck, arms and hands to the red and green of real skin.
- Light in rooms: the average of a room is wrong at a window. A tiny table on the card holds for each close head what comes from six sides and from every window and lamp; skin, lashes and hair use it, and it is read back five times a second so that clothes, hands and eyes get the light of the same place.
- Hairs (`lashes.js`, `hair.js`, drawn by `strand.js`): each is a ribbon rooted in a triangle of the body's net, so it goes with every blink. Lashes and brows are always drawn, hairline and loose hairs get fewer with distance, down only within 1.2 m. A hair thinner than a dot is not sprinkled: fewer of them are drawn, each stronger, chosen by a number of their own.
- Switches, one line each: `GROWN` (lashes) and `HAIRS` (all others) in `who.js`, `rooms` in the constructor of `index.js`.

Still weak: painted hair keeps its painted folds, stubble is only painted, tears and the inside of the mouth are as before.

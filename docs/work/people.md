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

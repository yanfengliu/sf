# People, second version

The user asked for much more realistic people: cloth physics, bones and muscles, natural animation, and above all faces.

## Decisions

- Base characters come from Microsoft Rocketbox (MIT licence): photographed skin and clothes, 81 bones, 175 face shapes per person (visemes, blinks, FACS units), and hundreds of motion-captured clips on the same skeleton. Raw files live in `data/raw/people/rocketbox` (not in git).
- The page ships the small original mesh of each person and refines it on arrival: one round of Loop subdivision gives the close-up level, the original points are the next level, and index lists over the same points give the far levels.
- Close people go through a deform pass on the graphics card, one texel per point: face shapes, muscle bulge, skinning, then cloth simulation, then normals. All drawing passes read the result.
- My own footstep planner stays (`people/walk.js`): feet never slide and land on real treads. Motion capture drives everything above the feet.
- Hair is built from strips that follow the hair direction found in the photographs.
- ICT-FaceKit (MIT) was fetched as an alternative and is not needed so far. MakeHuman (CC0) gives the two old people of the film's flat the shape and the skin of age.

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

- Nothing is loaded until somebody is nearer than 9 m. A helper (`build.worker.js`) then makes the head of each body the first time it is wanted; it ends after a minute without work. If it says nothing for half a minute it is ended and one more is tried, after that none for five minutes (`helper.js`); a file that did not come is fetched again for the next head (`keep.js`). A still or a film waits for all of this for half a minute at most.
- `index.js` keeps eight places, twelve while the pictures of a film are taken. Where more people are near than there are places, both distances shrink to that of the first who has none (`share`), so a head fades out before its place goes to somebody else; before that a head changed by a tenth, and its shape all at once, when two people changed ranks. A head comes in from 4 m to 2.8 m; from there on the body leaves its own face away and this one draws all of it, painted hair and hats too. The four nearest get a rounder net from 2.8 m to 1.4 m (`head.js`): same corners and middles as the body, new points on curved patches, those on the border to the body pinned to its edges, so no gap can open. Towards that border, over 6.5 cm, everything this skin adds goes back to nothing: bare skin of the body knows no pores and no single lamps, and a hard bright bib would lie on every bare chest.
- Skin (`look.js`): four small tiles of real relief in millimetres (cheek, nose, lines, lips; `pores.js`) lie on the head at rest, so nothing swims when a face moves. Where pores, oil, blood, blue, beard and down are is drawn once for the layout all bodies share (`zones.js`). Who somebody is (rough, old, oily, freckles, spots of age, stubble) comes from the body and from a number of its own (`who.js`). `tone.js` brings face, neck, arms and hands to the red and green of real skin.
- Two mistakes of the bodies are put right for all of them: corners at the eyes that count to the lid instead of the ball, or the other way round (`kinds.js`, five bodies; every body then has the same 146 corners on its eyeballs), and tails, buns and a patch on the crown that the mask in the picture takes for skin (`mask.js`).
- Light in rooms: the average of a room is wrong at a window. A tiny table on the card holds for each close head what comes from six sides and from every window and lamp; skin, lashes and hair use it. Clothes, hands and eyes get the light of the same place, from the side it comes from (`from.js`), measured before anybody is seen there (see "The light of a room"): a bare chest under a lamp is as bright on top as the throat above it and as dark below. Hair shines in it by the same rule as outdoors: every strand is a rod with a band of light across.
- Hairs (`lashes.js`, `hair.js`, drawn by `strand.js`): each is a ribbon rooted in a triangle of the body's net, so it goes with every blink. Lashes stand on the rim of the lid and not on the skin before it. Lashes and brows are always drawn, hairline and loose hairs get fewer with distance, down only within 1.2 m and only along the outline. A hair thinner than a dot is not sprinkled: fewer of them are drawn, each stronger, chosen by a number of their own. They are drawn after the shade in corners has been worked out (`beforeLight` of the engine), or each of them would count as a wall.
- A man either has a beard, which is in his picture and gets single hairs in its colour, or stubble in the skin, more or less of it by a number of his own.
- Whatever depends on how things change from dot to dot is asked before hair and skin part in the shader, and both use it: what only one of them needs may be worked out after they have parted, whatever the text says. Then it is wrong for the last dot beside the hair, and a line runs along every hairline.
- Hair does not end on the line that the mask draws (`edge.js`). How far a strand stands out, and with it how much it shines, is measured against hair alone and not against a mean with bright skin in it. Up to three centimetres on both sides of the line the colour of each dot says whether it is hair or skin, compared with the forehead and the hair of this very head (`parts` in `mask.js`): roots on the temple, short hair on the nape and strands that the mask has forgotten are lit as hair, skin between the roots as skin. Lit as skin, roots lay in the shade of the hair above, with an orange rim; lit as hair, skin was a golden hem in low sun and a white dotted wire round the ear where the sun came along the side of the head, for a strand takes light from any side. Next to skin and on the side turned away from the sun hair is never drawn as a pale strand. A dot between the two that is drawn as skin keeps its brightness and takes the hue of skin, or fair hair has an orange rim.
- Hairs of the hairline lie close on the skin and shine half as much as one that stands alone, those of a brow a quarter; black brows were grey in the sun.
- Switches, one line each: `GROWN` (lashes) and `HAIRS` (all others) in `who.js`, `rooms` in the constructor of `index.js`.

Still weak: painted hair keeps its painted folds, a bun has a spiky edge, fair hair in full sun ends a little torn at the forehead, lower lashes are dots from half a metre on, tears and the inside of the mouth are as before. Cost at 2560 by 1440: eight near heads take 0.25 ms on the card, 0.06 ms of it their hairs, and 0.01 ms on the main thread.

## The family of the film's flat

Four people who are in no street and in no list: a grandmother, a grandfather, a daughter and a boy of seven (`Family_Grandmother`, `Family_Grandfather`, `Family_Daughter`, `Family_Boy`). They come only to who asks: `await crowd.invite([names])` gives back the names that are still missing. Until then nothing of them is loaded and nobody else changes.

- `tools/bake/folk/family.mjs` makes them out of heads and bodies of the old cast, by rule and without new photographs: `--only id,id` bakes some of them, `--look` only puts them together, `--pack` only writes the two common files (`family.bin` bodies, `family.wear.bin` small pictures; close pictures are `<id>.big`). Who they are stands in `family/who.mjs`, ageing of a head by shape in `age.mjs` (the difference between MakeHuman's old and young heads, laid on ours), skin and lines in `paint.mjs`, hair in `hair.mjs`, glasses, collar, bangle in `dress.mjs`, the apron in `apron.mjs`.
- A body near the lens may have 5120 points (`WIDE` times `TALL` in `deform.js`). With more of them the rest flies about in shards, so the bake refuses it; the grandmother has 5117, her hands are left alone, and what lies well behind the apron is taken away.
- Her apron is cloth and not a shape: `node tools/bake/folk/family/apron.mjs` stands her as she stands when she pours, lays a bib of double linen and a skirt 1.6 times as wide as its band over her with the solver of the washing (`weave.js`), lets both fall for seven seconds and writes `apron.bin` (130 KB, in Git) beside it; about a quarter of an hour. Needed again only when her body, her hips or her legs change. `who.mjs` reads it: 418 points where the folds turn, the folds between them in the bump picture, the shade of the small gathers in the colour. Bib and skirt are sewn together under the band, so that `cloth.mjs` takes them for one garment which hangs from the waist and swings about once a second. The page lets cloth hang by the lean of the bones that carry it (`deform.js`); the skirt is laid that much to the other side (`lean` in `wear()`), or its hem stood off behind her.
- The permanent wave is grown strand by strand near the lens (`face/curls.js`): centres about 1.65 cm apart, each with an axis of its own, strands of one curl turning side by side. A strand whose bend is longer than `TURN` is a curl, and the length of its bend is the angle it turns by. Deep between the others it is dark. From afar the body draws a cap with the mean grey of these strands; near the lens the cap lies in their shade, or her hair would change its colour on the way.
- Straight hair of the other three grows strand by strand as well (`face/locks.js`, by name in `LOCKS`): the boy's falls from a whorl at the crown, the daughter's is combed back to where it is tied, the grandfather's is thin and combed back. Some twenty strands are a lock: they start side by side and end in one point, and each lock lies a little higher, lighter or more turned than its neighbours. An end stops where the painted hair stops, a few millimetres before or after it, so there is no cut line on the forehead; it lies over the head whatever shape that has there (the nearest place of the hair is looked up). 19000, 18000 and 6000 strands, about a megabyte each on the card, made once in the helper.
- In the pictures of a film people are near from farther away (`lines`, cast.js): with 2160 lines somebody is as large at eight metres as on a screen at four, so heads and bare hands of their own come in at twice the distance, and whoever was made for the film (`p.keen`, set by world/life/athome.js) another 1.6 times farther. Before that the grandmother's hair was a black cap with painted swirls until the lens was four metres away, and grey curls half a second later. In the page nothing changes.
- The white of an eye seen from the side lies in the shade of lids and lashes and mirrors no window (draw.js, `frontal`): beside a window it was the brightest spot of the head and looked like a glance at the lens. `S.lids` (act/solve.js) lowers the lids on purpose, for somebody who looks at what lies deep before them.
- Layers that lie hidden under clothes come through when somebody bends over, and then they look like a half transparent patch: the tail of the blouse under the cardigan and the thigh behind the apron did. Take away or push in what nobody sees.
- Pictures of a collar or a patch lie in the middle of their place with the colour of the cloth around it: triangles of the neighbourhood reach over its edge, and what is dark there is a dagger on the shoulder.
- Weak: the ponytail of the daughter is jagged from behind within a metre. Her neckline is low for a T-shirt at home. What the curls cost on the card is not measured.

# Hands at work, and the light of a room

Made for the film (`showcase.md`, part H): somebody's hands and face may fill the picture at a twentieth of the speed. Every act says in the first lines of its file what it takes in `on`; `poses.js` has the sizes that hold if nothing is said. This section says where things are, what they promise, and what is missing.

## The light of a room

- `crowd.lit(p, light, pane, room)`: `light` is `[r, g, b]` in the unit of the rooms' light, null outdoors. Everybody carries their own, in the row that each draw reads anyway (`draw.js`), and what they hold has it too (`act/kit.js`). Nobody outdoors pays for it. `folkdrawtest` checks that thirty people in thirty rooms each have their own and people outdoors none.
- How much light a place gets, and from which side, is measured on the graphics card with the same numbers that light the room (`Gauge` in `face/light.js`, 96 places at once: `now` waits for the answer, `ask` does not). Whoever puts people into rooms asks before anybody sees them and hands the answer on as `room.here`; skin, clothes, hands and what they hold are then lit by it from the first picture on (`placed` in `light.js`, `whence` in `draw.js`). It depends on the room, the place and the hour, never on the lens. Until 1 January 2027 the heads near the lens measured it for themselves: from outside a boy on the floor stood in a guess a fifth as bright, and he lit up when the lens came in at the window.
- `pane`: `{ to, half, shine, across }`, the window or lamp that the eyes mirror: from the head to its middle, half its size, how bright, and which way it is wide. Only within 6 m. `room` is for the heads near the lens (`face/`).

## Hands

- `hands.worker.js` makes fine hands from those of each body the first time a lens is within 6 m: leather gloves with seams, creases and worn palms (`glove.js`, `leather.js`) for whoever has `p.gloves`, else bare skin with nails (`bare.js`, `skin.js`). From 2.1 m to 1.7 m they come in for the body's own. Fourteen bodies are kept, the helper ends after a minute without work; one that says nothing is ended and replaced once, and a still waits half a minute at most.
- The pose of people near the camera is worked out in 64 bits and drawn from an anchor near by, so a long lens does not tremble far from the middle of the city.
- `st.flat` in an act names hands that lie flat; the test measures them on the skin as it is drawn, not on the skeleton.
- `crowd.acts.outline(p)` gives the outline of a body (`lowest`, `farthest`, by part), for a belt over shoulder, chest and hip.

## What they do

- `grip` (`lever.js`): both hands on the lever of a cable car, in gloves; it goes by `cablecar/lever.js`. `on.lever` its seed, or `pole` and `pole2`.
- `pour` (`kitchen.js`, `../pour.js`): `pourAt(clock, seed)` says where kettle and spout are, for the hand and for whoever draws kettle and water. `on.own`, `on.seed` are read anew in every picture.
- `drive` (`wheels.js`): `on.turn` in radians, a function of the clock (then the hands know what is coming) or a number; hands go along for about 60 degrees and take the rim again. `on.mirror` for looks into the mirror at certain seconds.
- `cook` (`on.lid === false`, `on.laid`), `chop`, `dishes`, `teeth` (`counter.js`), `fold` (`linen.js`: `on.deep`, `on.show`, `on.turned`), `paint` (`painter.js`), `sofa`, `bricks` (`on.falls`, `on.reach`, `on.aside`: the tower itself is in `interiors/close/topple.js`), `marvel`, `piano` (`piano.js`), `homework` with `over` for the grown-up beside it (`study.js`: `on.to`, `on.by`, `on.ends`), `pole` and `ropes` for riders and bridge workers, `paper` with a printed newspaper (`news.js`, set in type by a helper when a reader is within 14 m).
- Made for the flat of the film: `tea` (`steep.js`, `tea.js`: hot water from a kettle into a teapot; `teaAt(clock, when)` says where the kettle is, `on.when` from when to when the water runs in one piece), `bridge` (`bridge.js`: a boy builds with small bricks; `on.out: 1` holds a brick further out, so that one sees his face), `gazette` (`gazette.js`: an old man with a Chinese newspaper, legs crossed; `on.leg`, `on.over`, `on.slippers`), `mooncake` (`mooncake.js`: a cake is cut into wedges). None of them begins or ends anything: whoever looks sees the middle of a round. The paper is printed by `tools/bake/folk/gazette.mjs` (`--see` writes its pages for reading) into `gazette.webp`, which is fetched only when somebody near holds it.
- `on.says`: `[[from, to], …]` in seconds of the clock: a few quiet words over what they do (`say.js`), only where a voice is heard; `on.nods`: one small nod in each span, lips at rest.
- Seconds: `on.at` is the second of the clock at which the key moment of an act happens (`st.key`), `on.falls` the same for the tower of bricks; a film's `cue` sets `on.at`. Names in `live` of an act are read anew in every picture without a new plan.
- `on.keeps`: `[from, to]` in seconds of the clock (`keep.js`): in this span head and eyes do not leave what the hands do. The looks away that an act would take in it are left out, the head hangs still against the captured clip (within about 4 degrees), and only the eyes go to and fro. For `tea`, `gazette`, `mooncake` and `bridge`.
- `p.look`: where somebody looks; `nod` in it says how far the head goes along (0: the eyes alone), `shut` how far the lids are closed.
- Movement is a function of the clock and a seed. An act may ask only for `t`: hands try out moments that lie ahead (`Body.rehearse`).

## Things in hands

- `goods*.js` holds the shapes, `shelf.js` one buffer for all. A shape is made by `shelf.worker.js` when somebody is about to hold it (the plan of an act asks, and every hand that will take something, 1.2 s before), the fine one when a lens is within 12 m. On the page's own thread that takes less than a millisecond. Whoever would begin with empty hands stands about a moment longer. Pictures of a film (`engine.shutter`) and ten seconds after `crowd.settle()` get everything at once. A helper that says nothing for five seconds of pictures is late: until it speaks again the page makes what is missing, one shape in a picture, and `folkdrawtest` compares every shape made both ways.
- What a helper draws for the page crosses over as dots (`news.worker.js`). A picture of a canvas that lies on the graphics card goes with the helper when it ends, and the newspaper was black.
- `between.js` lets things glide between stored poses: `keep`, `carry`, and `pass` for whoever goes over from pictures stored beforehand to the pose of the moment.

## In a film

- Nobody notices the lens (`shun` in `face.js`; the owner saw somebody look up, nod and turn away again and took it for a greeting). The way of the lens through a shot is known beforehand as a function of the clock (`course` in `../../life/athome/lens.js`). Whoever it comes within 20 m of chooses what they look at, once for each stretch of attention and long before the lens is there, so that eyes and nose stay 48 degrees beside it for as long as the stretch lasts and on the way from one look to the next. Somebody who looks to the left of it does not go on to its right: they look at the ground before their feet until it has passed. So nobody breaks off a look because the lens comes. Looks written into an act that would meet it are left out of every round (`Gaze.calm` in `act/hand.js`), and looks that move are led past it (`past`). Only what the own hands do is looked at all the same. Riders count in the frame of their vehicle. Without a film everything is as it was.
- Whoever walks straight at the lens cannot do it: a nose goes about 39 degrees aside at most while one walks, and it looks odd. Let people pass beside the lens, or walk away from it.
- Whatever shows only from near by is there before the picture is taken (`near.js`): the large pictures of clothes, face and hair of whoever is within 9 m of the lens now or in the next three seconds of the film, the head within 6 m, bare hands within 4 m, gloves within 15 m. The lens of a film is a function of its seconds (`../../life/athome/lens.js`), so they are known beforehand, whoever they are: a family at home, riders, walkers. `missing()` in `athome.js` asks for them, and `gather()` waits. What has failed is not waited for. In the page the same things come while one walks up to somebody, as before.
- While pictures are taken, heads and hands of up to forty bodies are kept (16 otherwise). A cable car full of riders and the street around it want about thirty, and with fewer places they would be thrown away and made anew in the middle of the passage.
- There are large pictures for fourteen bodies. Where more of them are within 9 m, as on that cable car with 21, they come in only inside the distance of the first who has none (`reaches` in `cast.js`), over a metre. So somebody's clothes never change at once because somebody else came nearer.
- Whoever comes into a film is at it from the first picture on; `p.was` with `made` is a stand-in that is dropped if nobody saw it (`seen`). While pictures are taken, those in the picture are planned first and without a limit.
- Walkers with `exact` stand where `startAt` says to the millimetre; a film that is moved on puts them anew, whether back, by a second or by minutes. On a slope and for joggers `startAt` has to be the way really gone, or pieces recorded apart do not fit by some centimetres.
- Clothes have a clock of their own (`deform.js`). How cloth hangs depends on how long a step of it lasts, and a picture of the film is exposed at 32 moments a quarter of a millisecond apart, with a long gap before the next: as long as every moment was a step, hems and sleeves of whoever was near were thrown to and fro by 6 mm on average and 16 mm at most within each picture, and the stripes of the boy's shirt ran into each other below the chest, where it is loose. Now a picture is one step, at its first moment, and in between the clothes go along with the body: 0 mm within a picture, at rest at most 0.06 mm from one to the next (worked out on the processor with the same formulas for the four of the flat). On a fast screen a step lasts at least 9 ms.
- Whoever comes near in a film, or is there when it begins or is moved on, hangs before the first picture: 24 steps at once in the pose they have; without a film only for whoever turns up within 6 m. In rooms and cabins the wind of the street does not blow (`CALM` in `body.js`).
- Footprints get on by a tenth of a step at least and end after a fixed number. What is too short for a foot (a ledge, a drain) is stepped over.

## Looking and testing

- `node tools/life/unseen.mjs`, forty seconds: walkers, talkers, standers, sitters and riders of a moving car with a lens through the middle of them: nobody's eyes or nose come within 40 degrees of it (noses of walkers 24), the same twice, and no head turns faster than without a film. `node tools/life/unseen.mjs film <film.json> [from] [to] --port <port>` asks an open page the same about everybody within 15 m of the lens of a real film.
- Stage: the first lines of `act/stage.js` name all parameters. Useful for hands: `&eyes=thumb2R:.10:.16:.30:14` puts a camera beside a bone, `&macro=x:y:z:r` takes a picture from very near, `&place=2200:-900` puts all of it far from the middle of the city, `&help=1` the helper beside the child, `&pole=`, `&hang=`, `&frees=`, `&rise=` for riders and ropes, `&lit=` and `&pane=` for the light.
- `folktest.mjs name,name [--few] [--long]`: every pose on every body. Besides the poses: `kettle`, `rim`, `arms`, `near`, `look`, `way` (footprints and walkers of a film), `glide` (things, elbows and forearms between stored poses), `film` (who is at it when), `struck` (brick and tower). `folkdrawtest.mjs [--quick]`: gloves, bare hands, light, the helpers, all shapes.
- The limit of 60 microseconds a body fails on a busy machine and holds on a quiet one.

## Still open

- Not made, a stand-in shows: `water`, `hug`, `deal` (cards that change hands round a table; `cards` is for each player alone), and the others without `made` in `poses.js`.
- A passenger who stands in a cable car and is not given `pole` holds a strap with the open hand of the captured clip (`grip` in `crowd.js`), so that it hangs limp beside the heads of those who sit.
- Tendons that rise when a hand grips, and skin that whitens where it presses, are not made.
- Wide cuffs of two bodies (`Female_Adult_06`, `Female_Child_02`) go about 3 cm into a table on which the hand lies flat.
- `lean`: one wrist of `Business_Female_02` is bent a little further than the test allows (1.81 of 1.75).
- Captured clips, and pictures stored beforehand, are blended along straight lines; nobody has looked at that in slow motion. The acts of the film do not use them within 16 m.
- `folktest` over all poses at once fails on 42 captured ones (taichi, throw, guitar, swing, slide, climb, crawl and others), before this work as after it; not looked into.
- On a steep path the hips jump 4 to 7 cm from one step to the next.
- Heads of small children are too small for their bodies, and from 65 on only the gait is another one.
- Not seen on the card so far: `chop`, `dishes`, `teeth`, `sofa`, `bricks`, `over` at the end of a table. They were looked at as plain bodies drawn on the processor, from several sides and in strips of eight moments.

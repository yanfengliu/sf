# Cats

Code: `src/world/assets/cats.js` and `src/world/assets/cats/`. Test page: `/stage.html?asset=cats`. Test without a browser: `node tools/cattest.mjs` (58 tests, 20 to 40 seconds).

There are two uses: one cat that a lens comes close to (the film: asleep in a ring on a folded blanket in an armchair of the flat, house 77; before that half asleep on the back of the blue chair), and the cats of the ordinary city, which are where they are by rule. Both are the same animal, grown by the same code; only the number of hairs differs.

## How to use them

```js
import { open } from 'src/world/assets/cats.js';
const C = await open(sf);                                   // once per page; loads the shaders and the helpers
const c = await C.cat({ kind: 'short', coat: 'orange', seed: 3, pose: 'drape', at: [x, y, z], dir: 0.16, keys, seen });
c.set(clock);                                               // how it is at that moment: a pure function of the clock
c.place('eye-left');                                        // where a part of it is in the city: eye-left, eye-right, face, nose, chest, tail
c.remove();
```

- `kind`: `short`, `slim` or `long` hair. `coat`: orange, tabby, tabbywhite, black, tuxedo (black and white), tortie, calico, grey, seal. `seed`: where the white ends and how the stripes run.
- `pose`: `ring` (asleep in a ring on a folded blanket, see below), `drape` (along the top of the back of an armchair), `loaf`, `sit`, `wash`, `side`, `curl`, `stand`. `at` is where the pose stands: for `drape` the middle of the top of the chair's back, for the others the ground under its middle. `dir` is the way it looks: 0 is +z, turning to +x.
- `keys`: `[{ t, open: [left, right], ear: [[turn, tilt, fold], …], head, look: [to its left, down], tail: [side, up], pupil, third, gaze }]`, every key at its own clock; what a key leaves out goes on as before. Lids open from 0 to 1, `third` is the inner lid, `pupil` half its width in millimetres, all turns in degrees. `head` turns the head on the neck, `look` the whole neck.
- A cat whose keys lift its head by more than three degrees is grown with the head nearly all the way up (`lift` in `still.js`), so that there is fur where the chin lay; at rest it lies as the pose says.
- `seen`: places of the lens. What none of them can see grows no hair, which saves time and memory. `loose`: how many single hairs lie beside it on what it lies on (6 for one in a room, only where the cloth faces up). The blue chair in house 77 brings 14 more of its own, on the ridge where the cat rubs (`backRest` in `src/world/interiors/pieces.js`).
- `behind`: a window that stands in its eyes, `{ at: its middle, along: [x, z] the way it runs, wide, high, times: 2.4, light: 0.5, fill: 4 }`: how many times its size it is drawn in the eye, how bright, and how much of its light falls on the coat. Without it the eye mirrors only what the room has.
- `sleek`: 0 to 1, how smoothly the coat lies: 0 in locks, 1 as if somebody had just stroked it. `deep`: how deep it breathes, 1 awake, 2 to 3 fast asleep. `inhale`: a moment of the clock at which a breath begins. `base`: how it is before any key; `{}` is fast asleep with both eyes shut, without it a cat dozes with its lids a little open. `lively: 0` leaves only the breath and what the keys say. Keys also take `toes`: how far the toes of left and right fore paw and of left and right hind paw are spread, in degrees.
- `thick`: 1 is a whole coat (660,000 hairs on the film's cat), 0.05 is what the cats of the city have near by, 0 is none.

## How one is made

`bones.js` is the skeleton: 46 bones, in millimetres, measured from photographs of walking cats seen from the side: with the shoulder at 1, the way from the shoulder to the buttock is 1.29, the trunk is 0.5 deep, elbow and knee are at 0.47, the wrist at 0.17, the heel at 0.22, the tail is 0.9 to 1.1 long. The shoulder blades are free: they stand out over the back when it crouches and slide when it walks.

`flesh.js` lays muscles, fat, skin folds, skull, cheeks, paws and pads round the bones as about 180 rounded bodies that flow into each other. `skin.js` draws a net over them: coarse on the trunk, one millimetre on the head, 0.4 on the nose. Where a cat rests its flesh spreads: a pose names its bed, how broad the weight presses each part of the trunk and the thighs, and how far the belly sinks.

The cat on the chair is measured on photographs of cats that lie on walls, sills and chairs: the trunk is 1.2 to 1.9 times as high as the head (ours 1.2 to 1.4), the thigh is one round form from the back to the knee, the elbow lies on the edge and the forearm hangs. A trunk lower than the head looks like a toy, however good the fur is. An open eye is a fifth of the face wide; the head is longer and rounder than one thinks.

`pose.js` says a pose the way one would tell it to somebody who keeps cats: where the hips are and how they are turned, where the head lies, where each paw is and where it points, how the tail runs. Spine, neck and joints between follow.

`face.js` holds what a face needs: lids that close over a round eye, thin ears with a pocket at the edge and long hair inside, whiskers in four rows, the hairs over the eyes. `coats.js` paints the coat in the frame of the standing cat, so stripes stay where they belong in every pose; each hair has three colours, at its foot, in its middle and at its tip.

`grow.js` plants the hairs one by one. Each knows its tuft and the lock that tuft belongs to and lies in both, so the coat has partings and dark gaps; stripes end in torn edges because whole tufts take one colour or the other. It bends round the body, never goes into the body or into the chair, and knows how much light reaches it from six sides. Every triangle of the skin draws its numbers from its own place, so two helpers can share a cat and the result is the same byte for byte. The film's cat takes 2.8 seconds with two helpers (before: 13 to 18) and never holds up the page for longer than 7 ms.

## How it is drawn

`near.js` puts one cat into the picture, `look.js` holds the shaders. In a room it takes the light of the windows and of the room from the tables of `src/world/interiors/`; outdoors it goes through the same steps as people and dogs, with the hair light of the engine. Hairs are ribbons whose corners the card works out from twelve numbers. Farther away fewer of them are drawn, each as much wider. A hair thinner than a dot is there only in its share of the moments, in even steps, so that few moments make no specks.

Whiskers and single loose hairs in a room are laid over the lit picture, as thin as they are and as much there as that is of a dot (`SOFT_FRAG`): they are whole lines in 1280 x 720 with eight moments as well as in the final size, standing and moving. Outdoors they are drawn like the other hairs.

`shade.js` lays the shade of a cat on the cloth of a room: the light of a room is worked out without knowing who is in it, and without that shade a cat looks pasted on. The body comes with the cat as a cloud of distances, the tail throws its own shade. The cloud is a texture of one number a place, with rows of odd length: somebody who sets the upload switches of the graphics card behind the back of three.js empties it, and the chair shows a black patch. That happened once; since cc7c4a1 and a66374d it is mended, and `tools/texturetest.mjs` watches over it.

The eye is a ball with a cornea in front of it: the iris lies deeper and moves against the pupil when the lens moves, the pupil is a slit, the inner corner is wet, the upper lid throws a shadow. The iris ends in a dark ring, and the cornea gathers the light of a window on the side of the iris that is away from it. The lids have a dark wet edge, so a closed eye is a dark bow. In the film all windows of the living room stand behind the cat, and an eye without a point of light looks stuffed. In front of it, 10.9 m away through the two doors the lens has come through, are the two kitchen windows: they stand over the pupil with their bars. The cornea would show them five dots wide in a picture of 3840 dots; they are drawn 2.4 times as large and much brighter than optics allow, as a photographer's lamp would do it. The nose is grained like leather and wet. Light from behind comes red through the ears, less where veins are.

White fur lights itself: what its folds hide from the window it gives back in its own colour (`given` in `look.js`), so white stays white in the hollows, orange gets warmer there and black stays black. Along the edge of the cat the light of a window behind it comes through the outer hairs.

For the city `near.js` has two ways to grow and draw one: far off without single hairs, near by with few and wide ones over a skin that shows the coat. The distant one has 15,000 triangles, in the main picture and in the nearest shadows; the near one has up to 460,000 together with its shadows. Whatever of cat and shadow cannot lie in the picture is not handed to the card.

A cat gets into the picture only when all its shaders are ready, and nothing of it stays behind when it goes.

## How it moves

`skel.js` turns a row of 134 numbers (trunk, blades, the four paws and where they point, tail) into bones, `moves.js` makes the rows. Paws are planted: a paw on the ground does not slide, and a walking cat sets its hind paw into the print of the fore paw. Walking, trotting, turning, washing, getting up, jumping down and sitting down are all functions of the clock.

The tests hold these limits: a paw misses its place by at most 20 to 25 mm (only where a leg is too short for a moment), no joint is pushed harder than 700 m/s² (900 at the edge of a wall), no paw is deeper in the ground than 45 mm at a curb.

## The cats of the city

`rule.js` says who is where: it follows from the place, the day and the hour alone, so the same place always has the same cat, and one that stays does so for about two and a half hours. Coats are as common as they are in life: tabby, black, black and white, orange first, seal point and calico last.

`places.js` finds the places from what the city knows anyway: garden walls beside a sidewalk (0.35 to 1.6 m high, level, without a railing), the landing before a street door, window seats and cat trees behind the glass of those households that own one, and the bonnets of cars parked at the curb. At most one cat for a square of 100 m on walls: about one third of the squares in quiet streets, one fifth in others, none in busy ones, fewer at night. About one parked car in 150 has a cat by day, none in busy streets and none in lots that empty in the evening; it lies across the bonnet, at most 6 mm from the paint, and only where that leans less than 15 degrees: on a hill these are the cars that stand uphill. The map sheets are read by a helper of their own.

`town.js` keeps at most six of them in the page, within 95 m (30 m indoors). Each has two versions: without single hairs while it is small in the picture, with few and wide hairs when it is larger than about 46 dots; one goes over into the other dot by dot. One cat after the other is grown, never two. Nobody appears nearer than 20 m while one looks. While a film runs they are not drawn. A helper that says nothing is given up, after ten seconds when it looks for places and after a minute when it grows a cat, so no still picture waits for ever. When something goes wrong with one cat, only that one is taken out.

Every third cat on a wall goes to and fro on it, where the wall is level for at least 2.6 m and wide enough to turn round at both ends (`roam.js`): it sits and looks round for 16 to 42 seconds, turns on the spot, walks to the other end and sits there. Where it is follows from the clock; it does not set off while somebody on foot would reach one of the two ends before it. Two walls of five are good for this, on the others the cat stays where it sits.

## When somebody comes

A cat looks at whoever comes near; from 20 m on it begins to look where it could go, a little before every picture (`ways.js`: every place it can reach on foot within 9 m, no roadway, no step higher than 0.1 m, nothing thin in between). Nobody is feared who flies past, only who walks.

At 9 m it chooses for where that person will be when it is time: a place where one is left alone, on a way that keeps 2.2 m from them if there is one, else 1.6 or 1.1. From a wall it jumps down (up to 0.95 m) if there is level ground below, or it runs on along the top, also back after turning round on the spot. The whole movement is looked at once before anybody sees it (`away.js`); a way with a jerk, a paw in the stone or no room to sit is thrown away. Where no good way is it stays and looks at them.

It gets up when they are about 4 m away, a little earlier when they walk faster, is on its way before they are nearer than 2.5 m, trots off and sits down 3 to 9 m on. There it looks back at them as far as a cat can turn its head, and leaves again when they follow. It is taken away only when it has not been in the picture for a while, and its place stays empty for five to ten minutes.

Of 145 places on real walls that were tried with somebody walking past or straight up to them, 130 cats leave; the others lie where every way ends at a house, a fence or the roadway.

## How to look at them

`node tools/desk.mjs cats` opens the test page on port 5312 and a capture browser on 5412. Views of the stage: `f1` to `f5` (what the film's lens sees at 1.2, 1.6, 2, 2.3 and 2.6 s), `face`, `eye`, `nose`, `paw`, `ear`, `body`, `top`, `back`. The film's place needs `&id=77&rooms=9`; the cat then lies there as `films/showcase-flight.json` says, and `&coat=` puts another one in its place. `&set=street` puts the cats of the city side by side on a pavement: resting, washing, walking, and how they look from afar.

`sf.cats` is the town in the page: `sf.cats.cats` who is there, `sf.cats.look(sf.engine.camera.position)` who should be.

## Asleep in a ring on a blanket

`ring` in `pose.js` lies on its right side with its back in one bow, face and paws on the open side: chin on the blanket, the fore paws half under its cheeks, hind feet before the belly, the tail round them with its tip beside the upper fore paw. Folded in sleep the paws are small and flat: `flesh` in the pose makes the fore paws 0.7 and the hind paws 0.86 of those it stands on, without bare pads, because nobody sees them from below. Full size they looked like slippers with black patches in front. Spine joint by joint it turns by 35, 32, 38, 29 and 22 degrees.

`apart` in a pose's bed keeps the legs apart: each grows together with the trunk only, and where two of them lie on each other there is a furrow and no web. That ended the two hind paws that looked like one slipper.

`nest.js` is the hollow the cat makes, in numbers: 21 mm at the deepest, under hip and chest, with wool pushed up by 2.6 mm round it. The pose lies on it (`bed.at`), and the wool takes the same numbers (`press`), so both fit to the millimetre. `blanket.js` makes the blanket itself: four layers of wool with rolled folds on the top of a seat, in the frame of the chair, as a net of points that `src/world/interiors/draped.js` draws; `cat.at` in what it gives back is where the cat stands.

The eyes of a sleeping cat are two dark lines, and those have to be seen from three metres, with the blur of a lens that flies past: dark hairs run along the line where the lids meet, and farther away they are drawn wider than other hairs. Over and under each line the coat is palest (`cream` in `coats.js`, for the brown tabby), from the outer corner a dark line runs across the cheek, and the groove under the nose and the lips are drawn by such hairs too (`mouth` in `face.js`). The leather of the nose is a dull brick pink with a dark line round it (`lined`).

Where the skin turns away from the places of the lens (`seen`), one hair in twenty-five stands out of the coat, longer, a little wider and paler at its tip. Tips that stand over the coat have the sun on them from all round (`tip` in `look.js`), so the outline is hairs in the light and no dark seam. With many more of them, or paler ones, the cat looks as if it lay in straw.

In a room a cat is told whether the sun falls on it (`sunny`, by itself for `ring`): then whiskers and brows are drawn like the coat and the sun lights them. Otherwise they are laid over the lit picture, which shows thin lines better but knows no sun.

In the sun the coat is lit by the light pass of the picture, which knows a colour and the way a surface faces. A hair faces no way, so `look.js` works out what light it gives back and tells the pass a way that comes to just that. Hairs throw no shade on each other from farther away than 1.1 m in a room, because there few and wide ones are drawn and their shade would make straw of the coat.

A breath takes three seconds and lifts the flank by 3 mm. Once an ear goes to a sound in the kitchen and comes back. Nothing else stirs, and none of it is tied to where the lens is.

## The cat on the chair against photographs

The owner said of the first version: it looks fake. What was wrong, in the order in which it counted: the coat was even as a carpet with painted stripes, legs were tubes, paws socks, the face was one flat board, nothing glued the cat to the chair, and the trunk was lower than the head. Each was found by laying the picture beside photographs of ginger cats in the same view and writing down what differs, before anything was changed.

On the calm flight the lens passes at 2.4 m (40.5 s), 1.4 m (41.2 s) and 1.1 m (41.4 s). At 1.4 m the still stands beside a photograph. Nearer than 1.1 m nobody has looked on this flight.

## What is still weak

- In the sun in a room a ginger coat turns to pale peach once the picture opens up for the dark of the room (in the film from about 2.3 s on). `sunned` in `look.js` only settles how bright the sunlit coat is and not its hue: `both` gives the light pass one colour, and that is the coat's in the light of the room.
- Seen from its front the sleeping cat has broad cushions beside the nose and paws with little shape in them; at the size it has in the film that does not show, nearer than a metre it would.
- Black fur in the sun in a room looks grey, like stone: most of what it shows there is the sheen the light pass gives to every matt thing. Dark stripes of a tabby lose their depth the same way.
- The cat on the back of the chair (`drape`, no longer in the film): its two hind paws lie on each other like one long white slipper, and the back runs nearly straight from the shoulder to the hip.

- Cats on a landing do not walk down its steps, and cats on a car do not jump down from it; they stay and look.
- Warm places on roofs have no cats. The garden walls of the detailed streets round the start have none either; there cats lie on landings, on cars and behind the glass.
- Cats throw no shadow from street lamps.
- One that has run away sits down the way it ran, so it often shows its back; it does not turn round to watch.
- The white in the corner of an open eye is a small dark triangle; the ears of dark cats are rather red against the light; irises are a little too bright outdoors.
- Shadows of walking cats have ragged edges; the shadow of a black tail lies a little off.
- From a wall higher than 0.45 m the wrists go up to 50 mm through its edge for some hundredths of a second.

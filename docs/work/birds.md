# Birds

Code: `src/world/birds/`. Test page: `/stage.html?asset=birds` (`src/world/assets/birds.js`). Test without a browser: `node tools/birdtest.mjs`.

## How to use them

```js
import { open, pilot, track, ring, LAST } from 'src/world/birds/index.js';
const B = await open(sf);                              // once per page, after it stands; sets sf.birds
const a = B.actor({ kind: 'parrot', seed: 3 });        // a bird somebody else moves (size: 0.94 … 1.06 and red: 0 … 1 can be given, otherwise the seed decides)
a.set({ at, ahead, up, move: 'fly', beat, power });    // everything about one moment; what is left out takes its ordinary value
a.place('eye-left');                                   // { at, ahead, up } in the world, right after set()
B.update(dt, clock);                                   // once per moment, after the people have moved
```

- `at` is the middle of the body in the air and the point between the feet on a perch (top of the bark). `launch` starts with the one and ends with the other, `land` stands on its feet all the way.
- Moves: sit, sleep, shake, preen, walk, launch, fly, glide, brake, hover, land. `beat` grows by one per wing beat (fly, brake), from 0 to 1 (launch, land) or per loop (all others: `LAST[move]` seconds). `from`, `blend` (1 … 0) and `was` (the phase of that move) blend from another move.
- `perch` (half the thickness of the branch in metres) and `along` (which way it runs) let the toes close round it. `perch: 0` is flat ground (a sill, a cornice, a pavement): the toes lie on it, `along` is not needed.
- Head: `look: [x, y, z]` turns it to a place, `eye: 'left'` or `'right'` lets that eye look straight at it, `gaze` (0 … 1) says how much; `turn` (to its left), `nod` (up), `tip` (radians) are added. `calm: 1` stops all glances and all drifting of head and body, only breathing and blinking go on; `lid: 0` stops the blinking too.
- Body: `roll` (its right side down), `yaw`, `pitch` (nose up), in radians, turn the whole bird about itself; in the air its head stays level. `crane`: 0 … 1 stretches the neck up, to see over its own back. `gust`: 0 … 1, who hangs on a gusty wind: wrists, front edges and tail never quite at rest (move `glide`).
- `lid`, `third` (the inner lid), `pupil`, `ruffle`, `beak`, `spread`, `fold`, `fade`: 0 … 1.
- `tuck`: 0 … 1, wings half folded and still, the tail closed: how a parrot slips through a gap (30 cm across, for no longer than 0.3 s). `narrow`: 0 … 1, a beat with half shut wings for a door (38 cm across, for as long as you like). `fold` draws the wings in completely, for a dive.
- `hang`: 0 … 1, it stands in the air: upright, deep beats forward and back, tail spread, feet half let down. The pilot does it by itself where the way is slower than about 3 m/s in the bird's own time, so a flutter downwards is simply a way that sinks by 1 to 2.5 m/s. `faces`: where it looks while it hangs, in degrees from north to the east.
- `place()` knows eye, eye-left, head, beak, back, breast, wing-left, wing-right, tip-left, tip-right, tail, tail-tip, feet.

Flying: `pilot(way, { seed, kind, leave, land, calm })` returns `t => state`. `way(t)` gives a place; `track([{ t, at }, …])` makes a smooth way through points, `ring({ at, radius, seconds, rise })` one that goes round a place. `leave: { time, at, ahead, along, perch }`: it sits there until its feet let go at `time`. `land: { time, at, ahead, along, perch, lead, acts: [[58.7, 'shake'], …] }`: its feet close at `time`; `lead` (seconds): the right wing shuts so much earlier than the left one, below zero the left one earlier. `at` may be a function of the time when the twig sways. Speeds above 18 m/s count as 18, it leans at most 55 degrees and climbs or dives by at most 35. Who is made to go faster than any bird does not brake when he gets slower: only the clock of the film does.

Crowds: `B.flock({ kind, n, seed, path, room, groups, land, leave })`, see the head of `flock.js`. With `line: { gap, side, lag, beats, where }` they fly one behind the other like pelicans: `gap` metres from bird to bird, each `side` metres beside the one before, and when the first comes past the place `where` it beats its wings `beats` times, the next one `lag` seconds after it, and so on down the line; without `beats` each beats when it likes.

Eyes that mirror their surroundings: `await B.mirror({ bird, part: 'eye-left', hour, day })` takes a picture of everything round that eye, one to forty seconds, for the city round it has to stand first. Every bird within a few metres of there then mirrors it. With `stop: { now: false }` you can end it early, or `B.forget()` does: then it resolves with `null`, keeps nothing and leaves camera and hour alone. For this picture alone the glow of dawn or dusk is turned until it stands where a lens before the eye sees it, a third of the way from the middle of the eye to its rim (`GLOW` in `sight.js`): one gold strip that runs over pupil and iris alike. By night a warm lamp is laid into it (`LAMP`), which goes out as the lower lid passes over it. `GLASS` in `look.js` says how strongly the cornea mirrors, nearly three times as much as real glass would. The same picture says from where the light comes there (six colours from six sides); with `sf.birds.D.local = 1` the bird stands in that light before sunrise and after sunset instead of the even light of the engine's sky. That is switched off until a picture of the film has shown that it is better. Such a picture takes about 100 MB of the card: `B.forget()` lets go of all of them, call it when a film is closed.

In a house: a bird in a room takes the light of that room (`home.js`, from the tables of `src/world/interiors/`), in the depth of a window both lights are added up, each with its share (never pixel by pixel by chance: that looked like sand), and after dark a lit window warms whoever flies past it within five metres. Nothing has to be asked for; without rooms on the page nothing happens.

Very near pictures (closer than about half a metre): the camera's `near` has to be smaller than its usual 0.12 m, and `engine.macro = { x, y, z, r }` (`src/engine/macro.js`) gives the shadows of single feathers.

## How it is built

- `kinds.js` and `kinds/*.js`: everything measured, one record for each kind: bones, how it stands and flies, rows of feathers, colours of what is bare. `paint.js`: the colour of each feather.
- `shape.js` lays the feathers (one record of 24 numbers each) in a helper (`build.worker.js`), `bare.js` makes what is bare: beak, eyes, legs, the skin under the feathers.
- `rig.js` turns a pose of about 70 numbers into the places of the joints, `moves.js` makes the poses, `pilot.js` and `flock.js` choose the moves along a way.
- `draw.js` puts the birds into two draw calls, `look.js` holds their shaders, `vane.js` the drawing of a single feather with its barbs, `eye.js` the eye and its lids, `horn.js` beak and claws from very near, `sight.js` the picture of the surroundings that an eye mirrors.
- A new kind: copy `kinds/pelican.js`, measure the bird, add it to `KINDS` and give it a painter in `paint.js`. `node tools/birdtest.mjs` then checks its bones, its feet and its feathers.

## The birds nobody directs

`city.js`, made to be opened by one line in `src/world/later.js` once the first picture stands (`openLife(sf)`; not switched on yet, see the end): gulls on the wind over seventeen places at the water, on the piers and over three hills (the list `GULLS`: place, height, how many by day and by night), 26 parrots that fly from one of eight gardens to the next every two and a half minutes (`GARDENS`, in the order of `TOUR`), over what really stands below them and round Coit Tower, and sit unseen in the crowns between (in the last half hour before the sun goes and the first after it comes, 36 of them circle over the trees they sleep in, those of Sue Bierman Park), five to nine pelicans in a line along the shore (`SHORE`). Where they are follows from the clock and a seed; only crowds within 640 m of the camera are awake, only birds in the picture or nearer than 70 m are worked out, and the attitude of those further away than 60 m only in every second picture. While a film plays they are gone.

Pigeons (`SQUARES`: 16 squares, 10 to 22 on each) stroll and pick up crumbs within half a metre of a place of their own (`ground.js`: `Stroll`, steps of a foot at a time, the head stands still while the body walks up to it). Who comes nearer than 2.3 m as a visitor, or 1.05 m as somebody who walks past, makes the whole flock go up (`burst`): one round above the roofs, then down on another place of the same square; for 40 seconds after that they stay whoever comes. They wake 170 m from the camera and only by day.

Gulls also stand on 68 flat tops of piles and lamps (none with a pointed hat) between Aquatic Park and Pier 39 (`stands.js`, taken from the lines of the piers; the test looks whether they still agree). Each comes and goes a few times an hour, nearly half of the places are taken; who climbs up to one within 4 m makes it leave.

## What is looked at from very near

- Lids and bare skin (`eye.js`): chalk white and pebbled, a few soft folds, grey grains along the rim. The white is held back by 14 percent (`* 0.86` in `lidSkin`): a picture that is exposed for the red feathers round it loses the pebbles otherwise. The grains are drawn in the frame of the edge as it runs at this moment, so they stay round and keep their size while the lid closes; everything else on the lid is pulled along with the skin. The pale bristles (`bristles()` in `bare.js`) are few and stand on the upper and lower rim only, or a closed eye looks human.
- Over the root of the beak hangs a tuft of dark red feathers (`tuft()` in `shape.js`), as on the wild bird: without it the shaded edge of the forehead reads as a black notch.
- Light from behind (`look.js`, end of `VANE_FRAG`): along the outline (`skim`) the surface that lamps see is turned away from us, so a lamp behind the bird draws a rim; a small feather seen from its back (`thin`) keeps the light of its front, as thin things do. Without the second the far side of the throat is a black saw blade as soon as the head is turned.
- Flight feathers seen from below are palest where only one of them lies between us and the sky, and with the sun on our side the sky behind them still shines through.
- A new bird is unseen until the first `set()`: whoever makes one and then fails leaves nothing standing in the city.

## Kinds

Parrot (red-masked parakeet): bears a look from 5 mm. Brown pelican: made for a look from about 3 m and more; its flight feathers and the join of neck and shoulders are plain from nearer. Western gull: from about 1.5 m in flight and 3 m standing; one in four is a brown young one (`red` above 0.8). Rock pigeon: from about 2 m, on foot and in the air; `red` says how dark it is (below 0.3 two bars on the wing, above that more and more black, above 0.9 all of it) and `morph` makes it red (1), white (2) or white in patches (3), left out the seed decides. `red` means the amount of red for a parrot.

Words only some kinds have in their record: `settle` (the coverts follow the quills, which hang down towards their ends), `bob` and `peck` (how a pigeon walks and picks), `morphs`, `coat.from` (where on the rump the first feathers lie), `glides` and `sail` (how it glides). In a painter: `gloss` (the neck of a pigeon: its colour changes with the angle), `band` (a dark end), `lift` (how far the feather stands up when it ruffles).

## What is open (31 December)

- The birds of the whole city are not switched on. They were seen in fourteen pictures in the city; two faults found there (pigeons half transparent while they appear, gulls on pointed caps of piles) are mended but were not looked at again. `openLife` is open after 79 to 353 ms, then 0.1 to 0.7 ms of the processor a picture, more than the 0.2 ms it was meant to take; its time on the graphics card was never measured.
- In the common run of the film from 31 December the birds that fly home look flat grey at 45.25 to 45.75 s, as if a little of the sky stood in them, and black again from 46.0 s on; in the third cut they were black all the time and the houses are the same in both. The shader has changed in between (`thin`, `skim`, the sky's light through quills), but drawn alone in the light of 21.2 h the bird is not grey. The cause is not found.
- `D.local = 1` (light of the place before sunrise and after sunset) was never compared in the film.
- Never measured: the time 300 birds take to draw. The near shaders of the parrot take 45 to 95 s when they are built for the first time on a computer.
- Kinds that are missing: cormorant, raven and crow, red-tailed hawk, small songbirds, hummingbird. Moves that are missing: yawn, scratch, shuffle.
- Seen from near, parrot: pale dots along the outline of the nape, a beige patch at the rear of the shut wing, no new feathers in their white sheaths, blood patches and growth lines of the beak faint. Gull: dark tips in the fold of the neck when the head turns far, a tile-like patch at the elbow. Pigeon: a pale clump at the belly, the front of the thigh too thick. Pelican: a hole between the folded neck and the shoulders, legs that stick out behind, an eye like a button.

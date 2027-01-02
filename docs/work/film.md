# Films made in the city

A film is a plan: shots, camera points, a lens, the speed of time and events. The city plays the plan and writes a video file. Every picture is worked out for itself, so a slow computer makes the same film as a fast one, it only takes longer.

## Make one in the page

1. Press V. The film desk opens at the bottom.
2. Move to a view you like and press K. The view becomes a camera point. Move on, press K again: the camera glides from one to the other. A point lands where the film stands, or three seconds after the last one.
3. P plays the film. A film of one take first runs through once behind a black sheet, so that nothing has to be built or fetched in the middle of it: half a minute to some minutes, and "Play at once" skips it. "Back to the city" or Esc leaves the film while it does. At its hidden changes a film that plays goes on without a stop, while a recording waits there until all of the next chapter has come. A pause shows the picture exactly as it will be in the file. Esc, or simply moving, gives the camera back to you.
4. Click a dot to change its second, lens, aperture, sharpness, speed of time, lean or brightness. Click a shot to change its length, time of day, day, fades, words, fog, or what has to pass by.
5. "Record video" writes an MP4 (H.264) into your downloads. "Save" keeps the plan as a file that "Open" and `tools/film.mjs` read. The page remembers the last plan by itself.

`?film=sample` in the address opens a film from `films/` at once, and `&play=1` starts it as soon as the city and its rooms are there. `?film=fog-and-dusk` shows two more things a plan can do: fog that comes in, and a sun that runs.

### Three levels of quality

L, the button at the bottom right or `?level=` in the address chooses one for the whole page (`src/app/levels.js`). "Record video" asks for it too.

| Level | For | Picture | Film |
| --- | --- | --- | --- |
| `prototype` | trying out where a camera flies | half as many pixels each way, fine detail only close by | plays without going through beforehand; a recording of 960x540 takes about three times as long as it plays, waits at most 60 ms for what is missing, and has no rays, no measured light out of doors and no running fog |
| `browse` | going about the city | as sharp as the card manages at an even pace | plays after the city has gone through it once |
| `film` | the finished thing | every pixel, detail from two and a half times as far; a view held still becomes a photograph of 32 moments with traced rays | as its plan says |

## Make one without a window

```
node tools/film.mjs sample --draft --sheet 12
node tools/film.mjs sample
```

The first is quick and small (960 by 540, 30 pictures a second), with twelve pictures of the finished file side by side in a second file. The second is the real thing, as large as the plan says. Both go to `renders/`, which is not in git. Without `--page` they use the published city; `--page http://localhost:5300` uses a page that is being worked on. `--check` only says what is wrong with a plan, `--at 9.4,17.6` takes photographs at those seconds, `--shot 2,5` makes single shots, `--size 3840x2160 --fps 60 --samples 32` overrules the plan.

## The plan

`films/sample.json` has everything in it once. The parts:

| Where | What |
| --- | --- |
| film | `name`, `size` [1920, 1080], `fps` 60, `samples` 16 (moments averaged into one picture), `shutter` 180 (degrees), `hour`, `day` for all shots; `finer` 2.5: houses, trees and people keep their close-up detail two and a half times as far away as for a visitor; `rays` 1: light that bounces, true shade and mirror images worked out by rays, only in finished pictures ([rays.md](rays.md)); `without` [[x, z, metres round it], ...]: posts and small things of the street that a crew would have taken down for the day |
| shot | `name`, `length` in seconds, `hour` 0 to 24, `day` 179 (a Tuesday in June) or 190 (a Saturday), `fade` { in, out, colour }, `camera`, `events`, `follow`, `cue`, `flow` (the camera is already moving when the shot begins and still moving when it ends) |
| camera point | `t` seconds into the shot, then only what changes there |
| `at`, `look` | where the camera is and what is in the middle of the picture: [x, y, z] in metres, x east, z south. "~1.7" for y means 1.7 metres above the ground. Between two points the view follows from where the lens is at that moment, so in a fast flight `look` has to lie further off than the lens flies in a second, or the view swings; say with `focus` what is sharp |
| `lens` | millimetres, as on a full-frame camera: 24 wide, 50 like the eye, 200 far away |
| `f`, `focus` | the aperture (1.4 blurs a lot, 16 hardly, 0 everything is sharp) and metres to what is sharp, or "look" |
| `speed` | of the city: 0.1 is slow motion, 60 lets a minute pass in a second |
| `hour` | moves the sun by itself, whatever the city's clock says |
| `sun` | the day of the year whose sun stands in the sky, where it is not the film's own day: on day 112 it goes down behind the southern tower of the Golden Gate Bridge, seen from Russian Hill. People and timetables keep `day` |
| `roll`, `ev`, `shutter` | lean in degrees, brighter or darker in stops, blur of movement (0 freezes it) |
| `hold`, `lift` | 0 to 1: bring down what is much brighter than the middle of the picture and bring up what is much darker, the way a grader keeps the street behind a window. A room by day about 0.6 and 0.25, lit windows at dusk 0.45 and 0.15, a street 0.2 and 0.2. Above 0.8 a picture looks flat |
| `crisp` | 0 to 1: the finest shade of the sun in the four metres round what the camera is about to pass, also for a wide lens. For washing, leaves or railings within two and a half metres of the lens; 0 is right everywhere else: two more maps are drawn with every picture meanwhile |
| `shade` | 0.5 to 4, usually 1: how far the widest map of the sun's shade reaches, times 520 metres to every side. Farther away only solid bodies throw shade, no bridges and no wires: over water a bridge wants 2.5 to 3. Everything between 150 metres and there gets coarser edges by the same factor |
| `mist` | 0 | 1: the fog of this shot is worked out anew at full size, with its own stream round cliffs and towers and with light that goes deep into it (`docs/work/fog.md`). Where it lies and how far it has come still follows the hour or the event `fog`. Some seconds more for every finished picture; the live city never loads it |
| `air` | seconds of wind on top of the clock, 0 by itself | how far the high clouds and the fog have moved on. The wind blows with the clock, not with `hour`: where hours pass in seconds, give it here how much of that the sky should show. 14 seconds of wind in a second look right round a sunset; more than 45 and the clouds race |

Lens, aperture, speed and the rest run smoothly from point to point and never beyond what you wrote. The path of the camera is a curve through its points.

**Going along with somebody.** `"follow": { "kind": "person", "at": [x, z], "within": 60 }` takes whoever is nearest when the shot begins. Kinds: person, car, cab, truck, bus, streetcar, tram, cablecar; `line` picks one ("F", "30", "Powell-Hyde"), `doing` what a person is busy with ("walk"). In such a shot `at` and `look` are metres from them: x to their right, y up from the ground, z behind them.

**Waiting for something.** `"cue": { "kind": "cablecar", "at": [-8, -55], "within": 14, "t": 3 }` lets the city run on, unseen, until a cable car is about to pass that place, so that it is there three seconds into the shot. It gives up after 25 minutes of city time. Traffic never happens twice in the same way: every take gets another car.

**Events**, each with its second `t`:

| Event | What it does |
| --- | --- |
| `{ "t": 1, "say": "San Francisco", "place": "middle", "for": 3, "size": 1 }` | words on the picture; `place` bottom, middle or corner. `"ink": 0.7` makes them dimmer, for a night |
| `{ "t": 0, "fog": 0.8, "over": 6 }` | fog rolls in: 0 it stays out at sea, 0.1 to 0.3 an ordinary June day, 0.5 it lies on the Golden Gate, the Richmond and the Marina, 1 only hills and towers look out of it |
| `{ "t": 2.4, "lamps": 7.4, "over": 1.8 }` | the lamps of the city run ahead of the sun by so many degrees, while the sky stays as it is: windows of houses first, then beacons and floodlights, at 5.4 to 7.4 degrees past the height of the sun the street lamps, each at its own moment; those of the Golden Gate Bridge one after the other, from the city to Marin |
| `{ "t": 0, "person": { "at": [x, z], "faces": 90, "does": "photo" } }` | somebody stands there and does something. `does` is a name from `DOING` in `src/world/assets/folk/reel.js` or a pose from `poses.js` beside it; `faces` in degrees, 0 north, 90 east |
| `{ "t": 2, "person": { "walk": [[x, z], [x, z]], "pace": 1, "carry": "box" } }` | somebody walks along those points from that second on |

## One take

A film without a cut has a `camera` of its own beside its shots. Each shot of the film of one minute is such a film: ten files in `films/minute/`, made by `tools/film/minute.mjs` ([their plan](showcase.md)). The camera's points then count from the beginning of the film, one curve runs through all of them, and the shots become chapters: `length`, `day`, `hour` for the people and the traffic, `events`. When one chapter ends and the next begins the city changes its hour and its people while the camera flies on, so put that where nobody can be told apart: high up, in a rush, down a long lens. The city's clock starts at the same second in every take, so waves, leaves and everybody of the cast are the same each time. The traffic of the simulation is not.

| Where | What |
| --- | --- |
| `fill` | metres across the picture at the point the camera looks at, instead of `lens`. What stands there keeps its size however far the camera is: 0.05 for a flower, 120 for the top of a bridge tower. Between a point with `fill` and one with `lens` the one turns into the other |
| `on: "cab"` | ties a point of the camera to somebody of the cast: `at` and `look` are then metres in their own frame, x to their right, y up, z behind them. `on: { "at": "cab", "look": "parrot" }` ties each to another one. The curve passes from the street into the car and out again without a seam |
| `lean` | how far the camera leans into its bends by itself, like a bird: 1 is about 20 degrees where it turns by 60 degrees a second, 0 keeps it level, minus leans out. `roll` comes on top |
| two points that say the same | between them the camera stands still, also inside a car that drives and turns |
| `through: true` in a chapter | the check of the plan does not mind that the camera flies through houses |
| `cast` in the film | who is on a way of their own: `"cab": { "kind": "powell", "path": "hyde", "t": 25, "from": 27.44, "through": "west" }` drives the way of that name and is at its second 27.44 when the film is at 25. The traffic of the city sees it and keeps its distance. `"pace": [[16, 1], [21, 0.23], [25, 0.23], [28, 0]]` lets it go slower than is usual there: at second 21 of the film with 0.23 of its speed, smoothly from one to the next, as a cable car that rolls to its stop. A `path` can also be a list of points `{ "t": 3, "at": [x, y, z] }`. Kinds: the cars and `powell` (`src/world/assets/cars/staged.js` says what else they take), birds (`src/world/birds`), `person`, and `ghost`: nobody at all, only a place that moves, to try a way before its driver exists |
| ways of the cast | a point of a way can be tied like a point of the camera: `"on": "cab"` for a bird that flies through the cable car. `"on": "camera"` counts from the lens: [0.3, 0.1, -3] is 3 m ahead, a little to the right. So a bird leads the camera round every corner, whatever is changed later. Whoever is tied to somebody stands behind them in the list |
| `pace`, `from`, `to`, `calm` of a bird | `"pace": 0.6`: it lives with the city in slow motion, but never faster than 0.6 of the film, or its wings would hum when the city runs five times as fast. `from`, `to`: between which seconds it is there. `calm`: how still it holds its head, 0 to 1, or `[[0, 1], [2.4, 1], [3, 0]]`. `leave` and `land`, each with its second `t`, say where it sits before and after: `{ "t": 3.5, "branch": "perch", "s": 1.5 }` (the branches `perch` by Coit Tower and `roost` by the Embarcadero, with their seats in [plants.md](plants.md); both sway, and give way under the birds of the film) or a place with `at`, `ahead` and `along` |
| `free` of a bird | `"free": [[28.7, 0], [29, 1], [30.3, 1], [30.6, 0]]`: between these seconds of the film it leaves the slow motion of the city and lives in the film's own time: it flies through the washing, brakes and lands as a bird does, while the washing takes its time. 0: with the city, 1: free |
| `mirror` of a bird | `"mirror": 0.9`: the second at which the lens is so near that the city stands in its eye. Before a film is recorded, the eye looks round once at its own place in the light of that second, and that is what its cornea mirrors |
| `pose` of a bird | `{ "lid": [[0, 1], [0.15, 1], [0.6, 0]], "pupil": [[0, 0.95], [1.1, 0.4]] }`: a lid opens, a pupil tightens, at these seconds of the film. Also `beak`, `ruffle`, `turn`, `nod` and the other words of [birds.md](birds.md). A camera point `"on": "hero.eye-left"` is tied to that eye: [0, 0, -0.055] is 5.5 cm straight before it |
| a flock | a bird with `n`: `"wake": { "kind": "parrot", "n": 13, "room": [2.5, 0.95, 6.5], "groups": 3, "from": 0, "to": 9.6, "path": […] }`. The path is the way of its middle, `room` half its width, height and length in metres, `groups` into how many bunches it falls. It is there from `from` to `to`. Points with `"on": "camera"` let it fly with the lens: keep `room` clear of [0, 0, 0], or a bird flies into the picture's glass |
| `gap` | `"kind": "gap", "way": [[x, y, z], …], "r": 2.2`: a way through the crowns for the camera, at most twelve places. No leaf and no twig comes nearer to the line through them than `r` metres, a strong limb may come a little nearer, and what would hang in the air beyond the way goes too. It is the same from the first picture to the last, its shade as well, so nothing comes or goes while the film runs. Give it the places the camera passes inside or beside a crown, a metre or two apart |
| `flower`, `bee` | `"kind": "flower", "at": [x, y, z]` is a flower that nods in the wind: tie the camera to it for anything nearer than a metre. A bee takes `sit` (where, until when with `t`, and since when with `from`: before that second it flies and then lands) and a `path` |
| `cat` | `"kind": "cat", "at": [x, y, z], "dir": 0.16, "pose": "drape", "coat": "orange", "from": 33, "to": 36`: a cat that stays where it lies, breathes and flicks an ear by itself. `keys` say more: `{ "t": 34.6, "open": [0.84, 0.07], "ear": [[-14, 0, 0], [2, 0, 0]] }` opens its left eye by that second (`src/world/assets/cats/still.js` names everything that can be asked for). Fur grows only on the side the lens sees between `from` and `to` |
| `gaze` of a car | `{ "driver": "bee", "backR": "bee" }`: heads and eyes follow somebody of the cast, a moment late |
| `crew` of a car | besides `riders`, `empty`, `who` and `pose` (`src/world/assets/cars/staged.js`): `"blink": { "driver": [18.4] }`: at which seconds of the film the lids are shut for a moment; `"rise": { "backR": 18.2 }`: from when on the hand of a passenger comes up towards what they look at. `gaze`: `{ "driver": "bee" }`, whom of the cast their eyes follow. `"mirror": 24.6`: the second at which the driver looks into the rear mirror. The car's own `mirror: second` (beside `crew`) says when its paint and glass are seen best: they mirror the street as it stands round the car then |
| `person` | `"kind": "person", "at": [x, "~0", z], "faces": 90, "does": "photo", "from": 50, "to": 53`: somebody who is there for the film only, between those seconds. Or on foot: `"walk": [[x, z], [x, z]], "t": 51.5, "started": 8, "pace": 1, "carry": "bag"` has gone 8 metres along that way at second `t` and goes on at a pace of their own. Where they are follows from the second of the film alone, so pieces recorded one by one fit together. `"gaze": "parrot"` (or a place `[x, y, z]`): head and eyes follow somebody of the cast, a moment late. Whoever sits is put on the seat: `"at"` is the middle of the hips on it, `"drop": 0.455` how high it is above the ground |
| `home` | `"kind": "home", "house": 77, "from": 30.2, "to": 36.3, "open": [{ "no": 18, "t": 30.3 }]`: a house the camera flies through. Its rooms are made ready before the camera comes and the recording waits for them; the windows of `open` (their number, or `at` a place near them) stand open with their nets flying when the camera passes at second `t`; `homes` puts others there than those who live in it (`cast` in `src/world/life/athome.js`), and what one of them does by the film's own seconds stands beside it: `sees: [from, to]` they look up into the lens, `turns: [[from, to, who or place], …]` they look at somebody, `laughs`, `dips` the head of a sleeper sinks, `cue: second` the card goes down (all in [life.md](life.md), "For a film"); `pour: [from, to]`: the seconds of the film between which hot water runs into the teapot in the kitchen; `way` names places whose rooms have to be ready for a camera that only looks in `"bricks": 34.3` in one of `homes` knocks over the tower of toy bricks of that house so that its first brick is hit at this second. Where a cast says what somebody does besides (`sees`, `turns`, `laughs`, `dips`, `cue`, `leans`), the same words work for a `person` outside |
| `ironworkers` | `"kind": "ironworkers", "from": 38, "to": 45.8, "t": 42.6, "down": 22.5`: the two who walk down the near main cable of the Golden Gate Bridge; at second `t` the first of them is `down` metres from the middle of the tower. The painters and whoever sees to the lamp come with them. Without a film they are there on working days from 7 to 15 h |
| `light` in the film | how bright every moment is, measured beforehand, so that the iris moves before the light changes: without it a street seen after a dark room is white for a second. A recording measures it by itself when the plan has changed; `tools/film.mjs films/minute/01-home.json --meter` writes it into the plan |
| `grade` of the film | `"grade": { "ev": -0.25, "contrast": 1, "colour": 1.06, "cool": 0.5, "steady": 0.5 }`: how the whole film is printed, on top of its measured `light`: stops darker or lighter, steeper or flatter, strength of the colours, and `cool`, how much of the iris's correction towards white is kept. 1 (the default) makes a white wall white at any hour, 0 leaves an evening sun as yellow as it is. `steady`: how far contrast and colours stay those of full daylight where there is less light: 0 (the default) makes a room flatter and paler, as an eye sees it, 1 prints it like the street. `gold`: how far the colours of the evening stay while the camera looks away from the low sun: 0 (the default) gives the white balance of an eye that turns with it, 1 keeps them, so they do not swing with every turn. `blaze`: how much a low sun dazzles: 0 (the default) draws the disc of a long lens, which one can look into, 1 a small white-hot dot with a wide glow, as a wide lens sees it. It is not part of what is measured, so changing it costs nothing. `ev`, `contrast`, `colour`, `cool` and `steady` may be a list `[[second, value], …]` instead of one number, for instance more depth in a pale kitchen than in the street outside it. None of this needs a new measurement of the light |
| `cloud` of the film | `"cloud": 0.35`: how much high cloud its sky has, 0 to 1. The city has 0.12: a few loose groups of fibres. At 0.35 they cross a third of the sky and light up in the evening |

Slow motion slows everybody down, the camera not: a point is where the camera is at that second of the film. A path through very different distances wants its points at even factors of distance, for example 2.5 m, 0.6 m, 0.17 m, 0.05 m, or it rushes at the end. In fast flight a short `shutter` (60 to 120) keeps the picture crisp. What the camera looks at never swings beyond the points you wrote; keep it about as far away from one point to the next, or it turns quickly in between. The camera turns as if its view ran over a ball round it, evenly from point to point; how fast it turns and how much that blurs is best looked at before anything is drawn: `node tools/film/look.mjs way films/minute/02-cable-car.json 1 4`. `look.mjs hops` flies the whole film in the page, picture by picture, and tells where the lens leaves its course. Run it after every change to the way: where the camera gets into a car or out again, a plan that is wrong about the lean of the street by five degrees makes it hop by twenty centimetres, and in the finished film that is one smeared picture. `look.mjs clear` tells where the camera comes close to a roof, a wall or a crown, `look.mjs sheet` lays drafts of a passage side by side; all three use a page that is open already. In flight it should lie further away than the camera travels until the next point, three times as far is good: a camera that flies past what it looks at turns right round.

`tools/film.mjs films/minute/01-home.json --at 2.6,7.1 --size 3840x2160` makes photographs of single seconds. `--slice 5` records a long film in pieces of five seconds and joins them without touching a picture (`tools/film/join.mjs`): a piece that is done stays done, so after a breakdown the same command goes on where it was. Street traffic is only as old as the run-up of its piece, one second unless `record({ runup })` says more. Where a street is in the picture at a seam, let both pieces begin their world at the same moment, or a car appears out of nothing: seen on the prototype at 29 s. A second of run-up costs about two. `--check` asks the page it is given: the published city may not yet know a new word of a plan, so name the page of the current work.

## Good to know

- The hour of a shot brings everything with it: light, fog, who is in the street, which windows are lit.
- A shot takes 10 to 20 seconds to get ready, more with a cue. A picture of 1920 by 1080 with 16 moments takes about a fifth of a second on an RTX 4090. With an open lens the number of moments goes up by itself, or the blur would show rings.
- The first film after the page opens waits until everything is there, 10 to 20 seconds.
- With a moving `hour` the light of every finished picture is worked out anew and the eye keeps up, however fast the sun runs. The city itself keeps its own pace: give it `speed` 10 to 30 as well, or cars creep while night falls.
- Fog from 0.35 on lies higher than most lookouts. Watch that it doesn't swallow the camera.
- Recording needs Chrome or Edge. There is no sound. Shots follow one another with a cut or a fade.
- A film that is shown to others needs "© OpenStreetMap contributors" in it once, see the last shot of the sample. The timetables say "for analysis purposes only": look at that before anything is made public.

## Keeping a record for the city film

Open `renders/changes/index.html` locally to slide between earlier and later views. Arrow keys move the divider. The chapter menu follows Git dates in Pacific time. Each entry identifies the change or its test report, and links to the full gallery with the trial results. A view can come from a trial made before the commit. Only matching camera records are shown as a shared camera. Some older frames lack a camera log.

1. For a visual change, reuse a fixed view on both sides. Save just the selected original pairs under `renders/YYYY-MM-DD-place/` as `side-before.jpg` and `side-after.jpg`, for example. Keep the gallery in `index.html`, plus a compact `cameras.json` array with one row per shared view. Include `id` (here `side`), `name`, `pos`, `look`, `fov`, `time`, `day`, `size` and the two trial or revision references. Keep the real conditions and note any differences in the gallery.
2. Add the folder suffix, change, lead view, title and a detail worth seeing in `tools/changes/chapters.mjs`. Run `node tools/changes.mjs` and then `node tools/changes.mjs --check` on the machine with the originals. Check the slider and the full pictures before retiring scratch files.
3. Back up the local galleries together with `renders/changes/homes.json`, the older camera log. Git holds the chapter list and viewer. The index points to the originals without making another image set. Keep renders and video exports out of Git.

Use the shared camera or the original pictures when cutting an iteration sequence. Movement and traffic can differ between takes. Keep the credits and limits above in mind before sharing one.

## How it works

`src/app/film/plan.js` turns a plan into curves, `index.js` plays them and tells the city where the camera will be in the next second (`sf.eye`, read by `src/world/buildings/near.js` and the street sheets), `cast.js` puts the cast on its ways, `clock.js` waits until everything around the camera has loaded, `events.js` finds, follows and stages, `record.js` and `mp4.js` write the file, `desk.js` is the strip at the bottom. `src/engine/shutter.js` averages the moments of a picture in linear light before glare, exposure and colour are worked out. That gives true blur of movement and of depth at the full size, without the help of earlier pictures.

Two tests hold this together without a browser: `node tools/filmtest.mjs` for the arithmetic of plans and the films in `films/`, those of the minute among them, `node tools/playertest.mjs` for the player itself, in a city that is only made up: a plan that is changed, closed or broken off halfway, even distances between the pictures of one take, walkers in their places. In a film of one take all pictures lie on one grid from its first second to its last, whatever the length of its chapters.

## Macro

What the engine does for pictures 1 cm to 2 m wide, for wide open lenses and for long ones. Code in `src/engine/`: `macro.js` (fine maps of the sun's shade, corners at that scale, places counted from the camera), `lens.js`, `smear.js` and `shutter.js` (the open lens, the moments of a picture), `local.js` (brightness by region), `sky.js` and `fogbank.js` (evening sun and fog through a long lens). `node tools/heavy.mjs gpu -- node tools/macrotest.mjs` watches over all of it. With `--soft`, and then without the queue, the processor draws instead of the graphics card: everything but the milliseconds, in 20 seconds. With `--count` it only counts the textures of the light pass.

### A fine shade of the sun

`engine.macro = { x, y, z, r, k }` in metres: the middle of what is sharp, how far round it the fine shade reaches (0.02 to 300) and how far it has come in already, 0 to 1. `null` switches it off; then nothing is drawn, nothing is asked and after ten seconds no memory is held. A film sets it by itself (`fine()` in `src/app/film/plan.js`): for every picture less than 2.2 m wide, r being three quarters of that width, and when a long lens looks at something more than 400 m away and less than 330 m wide.

- Two maps, one within the other, 4096 by 4096 cells each, depth in 32 bits. A cell of the inner one is r/2000 wide: 0.06 mm for a picture 16 cm wide. The outer one reaches three to eight times as far. What stands farther towards the sun than that still comes from the ordinary maps.
- The half-shade has the width the sun gives it: 0.1 mm behind an edge 1 cm away, 0.7 mm at 10 cm, 7.6 mm at 80 cm. An edge lies within 0.04 mm of where it belongs at x = 1230 m and within 0.2 mm at x = 2200 m.
- In a film picture of 8 and more moments the ordinary maps give the half-shade its real width as well (a visitor's city keeps it twice as wide, `BROAD` in `shadows.js`). The looks of all moments together share the disc of the sun evenly, and where the half-shade is wide each of them reads four cells smoothly: sunlight that comes into a room through a few gaps between leaves, a hundredth of the sun and still as bright as the room, falls without grain. The nearest map moves by a part of a cell from moment to moment, so its cells leave no teeth along an edge of light.
- Whatever draws into the ordinary shadow maps is in it, at its finest level. A set that picks its detail for a shadow by distance or by the number of the map has to give its finest one while `engine.shadows.fine` is set. A shade thrown by a coarser body than the one in the picture shows as dark polygons on sleeves and as light coming through the skin.
- Corners are darkened within the height of the picture instead of within a fixed metre, and contact is followed down to 1 mm.
- Glass and other things that are drawn forward and ask for the sun themselves: what stands in every picture writes `EITHER` (from `macro.js`) where `SHADOW` was, adds `...engine.nearby` behind `...engine.shadows.uniforms` and asks `sunOn()`; its shader learns the fine maps only when somebody wants a near picture. What is only ever made for near pictures writes `FINE` and goes on calling `sunShadow()`. A shader may use 16 textures; one that is over the limit adds `#define STACKED` before it and calls `engine.bounce?.stack()` before it is drawn.
- `await engine.readyMacro()` builds the shaders beforehand and throws with the name of the program that fails.

### Places counted from the camera

A 32-bit number steps by 0.12 mm at x = 1230 m. A picture 1.1 cm wide has 0.003 mm in a pixel, so corners that are sent as places of the city jump. `emitRel(rel, relWas, N)` in every G-buffer shader takes the way from the camera instead: `rel = mat3(M) * position + (origin - camera)`, the difference taken in JavaScript. What is drawn with it lies exact in every picture, from near or not: two skins a tenth of a millimetre apart show no cracks. The light pass, the maps of the shade, the corners and the open lens work that way by themselves while `engine.macro` is set. How far corners are off, in pixels of a picture 3840 wide, on average (at most):

| Picture | `emit`, as always | `emit` with `engine.macro` | `emitRel` |
| --- | --- | --- | --- |
| 5 cm wide at x = 97 | 0.35 (1.13) | 0.25 (0.56) | 0.001 (0.002) |
| 60 cm wide at x = -281 | 0.17 (0.42) | 0.07 (0.20) | 0.000 |
| 1.1 cm wide at x = 1230 | 15.6 (50.6) | 13.0 (30.8) | 0.001 (0.002) |
| 1.1 cm wide at x = 2200 | 30.5 (102.5) | 24.2 (58.6) | 0.001 (0.002) |

### The open lens

A film draws each moment of a picture from another point of the lens. `engine.shutter.lens = { wide, focus }` (metres) and the camera points of `engine.shutter.pieces(n)` belong together: the round opening is cut into n pieces of the same size, each moment looks through one of them, and before it is added whatever lies out of focus is spread over the shape of that piece. So a lamp becomes a whole, evenly lit disc and an edge a soft one with 8 moments already, where bare points would show as a handful of dots up to several thousand. `await engine.shutter.ready(engine)` builds what that needs.

- 8 moments do for discs up to 50 pixels wide in a picture 1920 wide; 16 for what fills a third of the picture, such as the eye of a bird at f 36 mm and 5 mm of lens, 6 cm away. 32 are only worth it where something fine and near moves.
- The edges of neighbouring pieces overlap softly. A lamp that only some points of the lens see, past a branch or a head, is a shaded disc and not one with a slice cut out of it.
- Its price lies on top of each moment: 1.3 ms at 3840 by 2160.
- What is seen through glass, hair or spray gets the blur and the way of what lies behind it.

### Moments in between

`engine.shutter.open(n, dt, share)` says how many moments a picture has, how long one picture lasts and during what share of it the shutter is open. Between two moments everything is drawn out along its own way (`smear.js`), so a quick pass leaves no row of ghosts: 8 moments look like 64 bare ones. Each is drawn out over a third of the way of the whole picture, at most a dozen dots, for thin bright edges would have teeth otherwise, even in 32 moments. Each moment lies a part of a pixel beside the others, evenly for any number of them; what is drawn as dots (leaves, hair, nets) stays even in motion. What moves less than two pixels in the whole picture stays as it is, to the last digit. `share` 0 leaves every moment as it was drawn. At 3840 by 2160 a moment costs 0.2 ms more where all is still and 0.9 ms more in a rush.

### Brightness by region

`engine.exposure.uLocal` = (hold, lift), 0 to 1 each: how much of what lies above the middle grey is brought down and how much of what lies below is brought up, without a halo at window frames or roofs. A camera point of a film has both as dials. Good values: rooms by day 0.6 and 0.25, lit windows at dusk 0.45 and 0.15, open streets 0.2 and 0.2. 0.05 ms at 1920 by 1080, nothing at 0 and 0.

### Two dials for the whole picture

- `engine.white`, in stops, 0 by default: by day the lens opens by up to so much until the brightest fiftieth of the picture is white. Good value 0.8. It does nothing towards a low sun and at night. Set it before the light of a film is measured.
- `engine.exposure.uOne.value`, 0 to 1: deep shade gives up half of its own colour and takes a common cool grey, so that navy, olive and brown shadows of different places belong together. Films use 1.

### Long lenses

- Far shadow maps are asked by the size of their cells in the picture and not by distance alone; a tower 5 km away gets the fine maps when `engine.macro` lies on it.
- From 200 mm on, and wholly from 1600 mm on, the air between the lens and what it looks at grows clearer, for films and visitors alike (`sky.clear()`): five kilometres of it would turn orange paint pink by day and swallow tower and sky in the evening. A photographer waits for such a day and screws a haze filter on.
- The running fog is walked in finer steps when the picture is less than 14 degrees high, and wholly so from 8 degrees on; in films from 28 and 16 degrees on, because nobody waits for their pictures (`LENS` and `longLens()` in `fogbank.js`). After sunset its crests take the orange and pink of the sky and its hollows the blue; the lamps of streets and bridge make it shine from inside.
- The setting sun is a disc one can look into, flattened by the air, with a rim in steps, hot in the middle and red along its lower edge, with thin bands of cloud drawn over it. The eye sets itself by the sky beside it and not by the disc. Whoever looks towards it gets gold and orange as they are, without the white balance of the day, and what is far brighter than white burns out through yellow.

### What is loaded when

`macro.maps.js`, `local.js`, `lens.js` with `smear.js` and the shaders in them come with the first picture that asks for them. `readyMacro()`, `readyLocal()` and `shutter.ready()` fetch and build them beforehand; without that the first pictures are drawn as if nobody had asked.

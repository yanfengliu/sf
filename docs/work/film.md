# Films made in the city

A film is a plan: shots, camera points, a lens, the speed of time and events. The city plays the plan and writes a video file. Every picture is worked out for itself, so a slow computer makes the same film as a fast one, it only takes longer.

## Make one in the page

1. Press V. The film desk opens at the bottom.
2. Move to a view you like and press K. The view becomes a camera point. Move on, press K again: the camera glides from one to the other. A point lands where the film stands, or three seconds after the last one.
3. P plays the film. A pause shows the picture exactly as it will be in the file. Esc, or simply moving, gives the camera back to you.
4. Click a dot to change its second, lens, aperture, sharpness, speed of time, lean or brightness. Click a shot to change its length, time of day, day, fades, words, fog, or what has to pass by.
5. "Record video" writes an MP4 (H.264) into your downloads. "Save" keeps the plan as a file that "Open" and `tools/film.mjs` read. The page remembers the last plan by itself.

`?film=sample` in the address opens a film from `films/` at once. `?film=fog-and-dusk` shows two more things a plan can do: fog that comes in, and a sun that runs.

## Make one without a window

```
node tools/film.mjs sample --draft --sheet 12
node tools/film.mjs sample
```

The first is quick and small (960 by 540, 30 pictures a second), with twelve pictures of the finished file side by side in a second file. The second is the real thing, as large as the plan says. Both go to `renders/`, which is not in git. Without `--page` they use the published city; `--page http://localhost:5300` uses a page that is being worked on. `--check` only says what is wrong with a plan, `--shot 2,5` makes single shots, `--size 3840x2160 --fps 60 --samples 32` overrules the plan.

## The plan

`films/sample.json` has everything in it once. The parts:

| Where | What |
| --- | --- |
| film | `name`, `size` [1920, 1080], `fps` 60, `samples` 16 (moments averaged into one picture), `shutter` 180 (degrees), `hour`, `day` for all shots |
| shot | `name`, `length` in seconds, `hour` 0 to 24, `day` 179 (a Tuesday in June) or 190 (a Saturday), `fade` { in, out, colour }, `camera`, `events`, `follow`, `cue`, `flow` (the camera is already moving when the shot begins and still moving when it ends) |
| camera point | `t` seconds into the shot, then only what changes there |
| `at`, `look` | where the camera is and what is in the middle of the picture: [x, y, z] in metres, x east, z south. "~1.7" for y means 1.7 metres above the ground |
| `lens` | millimetres, as on a full-frame camera: 24 wide, 50 like the eye, 200 far away |
| `f`, `focus` | the aperture (1.4 blurs a lot, 16 hardly, 0 everything is sharp) and metres to what is sharp, or "look" |
| `speed` | of the city: 0.1 is slow motion, 60 lets a minute pass in a second |
| `hour` | moves the sun by itself, whatever the city's clock says |
| `roll`, `ev`, `shutter` | lean in degrees, brighter or darker in stops, blur of movement (0 freezes it) |

Lens, aperture, speed and the rest run smoothly from point to point and never beyond what you wrote. The path of the camera is a curve through its points.

**Going along with somebody.** `"follow": { "kind": "person", "at": [x, z], "within": 60 }` takes whoever is nearest when the shot begins. Kinds: person, car, cab, truck, bus, streetcar, tram, cablecar; `line` picks one ("F", "30", "Powell-Hyde"), `doing` what a person is busy with ("walk"). In such a shot `at` and `look` are metres from them: x to their right, y up from the ground, z behind them.

**Waiting for something.** `"cue": { "kind": "cablecar", "at": [-8, -55], "within": 14, "t": 3 }` lets the city run on, unseen, until a cable car is about to pass that place, so that it is there three seconds into the shot. It gives up after 25 minutes of city time. Traffic never happens twice in the same way: every take gets another car.

**Events**, each with its second `t`:

| Event | What it does |
| --- | --- |
| `{ "t": 1, "say": "San Francisco", "place": "middle", "for": 3, "size": 1 }` | words on the picture; `place` bottom, middle or corner |
| `{ "t": 0, "fog": 0.8, "over": 6 }` | fog rolls in: 0 it stays out at sea, 0.1 to 0.3 an ordinary June day, 0.5 it lies on the Golden Gate, the Richmond and the Marina, 1 only hills and towers look out of it |
| `{ "t": 0, "person": { "at": [x, z], "faces": 90, "does": "photo" } }` | somebody stands there and does something. `does` is a name from `DOING` in `src/world/assets/folk/reel.js` or a pose from `poses.js` beside it; `faces` in degrees, 0 north, 90 east |
| `{ "t": 2, "person": { "walk": [[x, z], [x, z]], "pace": 1, "carry": "box" } }` | somebody walks along those points from that second on |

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

`src/app/film/plan.js` turns a plan into curves, `index.js` plays them, `clock.js` waits until everything around the camera has loaded, `events.js` finds, follows and stages, `record.js` and `mp4.js` write the file, `desk.js` is the strip at the bottom. `src/engine/shutter.js` averages the moments of a picture in linear light before glare, exposure and colour are worked out. That gives true blur of movement and of depth at the full size, without the help of earlier pictures.

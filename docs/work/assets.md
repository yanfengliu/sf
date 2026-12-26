# Brief for asset modellers

The project is a photoreal, explorable San Francisco in the browser with three.js. The first area is Russian Hill: the crooked block of Lombard and the Hyde Street cable car hill, on a clear late-September afternoon at about 4 pm. See `docs/work/plan.md`.

The owner's bar: someone who models for a living should be impressed, and they will notice small things that look fake. "Good for a browser" is not the bar. Compare every render with real photos and ask what gives it away.

## Conventions

- Metres, y up. Ground at y = 0. Vehicles and people face -z, with +x on their right. Origin at the centre of the footprint.
- Build geometry in plain JavaScript at load time with `src/world/kit.js` (`Mesher`). Read that file first: boxes with bevels, lofts, sweeps, tubes, revolves, extrusions with holes, parametric patches, a transform stack, mirroring, and surface kinds in `KIND`. Write your own curve and section helpers inside your module.
- `use({ color, rough, metal, kind, aux, tint, decal })` sets the surface. Colours are sRGB hex of the real albedo: nothing darker than about #141414 or lighter than about #e6e6e6. `tint: 1` takes the per-instance paint colour. `kind: 'GLASS'` becomes real transparent glass when drawn through `parts()`, so model what is behind it. `kind: 'LIGHT'` with `aux` glows.
- Lettering and small graphics go through `decal(key, w, h, draw)` in `src/world/decals.js`. The 4096 px atlas is shared by everyone, so size decals for how close people get. No real company logos, badges or readable real licence plates.
- `mover(engine, geo, { glass, tint })` draws one moving object. `LodSet` draws many instances with levels of detail. Both are in `src/world/assets.js`; `src/world/assets/primitives.js` shows how to use everything.
- Real objects have thickness, seams, bevels, wear and slight irregularity. Give edges a small bevel so they catch light. Avoid coplanar faces (they flicker). Keep triangles facing outward.
- Keep the module fast to run: under about 150 ms for all its geometry at load. Cache shared parts.

## Seeing your work

Put your module at `src/world/assets/<name>.js`, exporting its builders and `async stage(sf, engine)`, which places the models on the review stage and sets `sf.views` (named cameras: `{ at: [x, z], h: eyeHeight, look: [x, y, z], fov }`).

The dev server is already running on port 5210 and belongs to the lead; don't start or stop it. Start your own capture browser once, in the background, with your own port, then take pictures in a second or two each:

    SF_PORT=<port> SF_URL='http://localhost:5210/stage.html?asset=<name>&still=1' node tools/shotd.mjs      (run in background)
    SF_PORT=<port> node tools/shot.mjs front,side --out .cache/stage/<name> --w 1600 --h 900 --reload
    SF_PORT=<port> node tools/shot.mjs --pos 3,1.6,4 --look 0,0.8,0 --fov 30 --name close --out .cache/stage/<name>

`--reload` picks up code changes. `--t 18.4` changes the hour. `--debug 2` shows normals, 1 albedo, 3 occlusion. Stop your own browser at the end with `--quit`. If a capture fails because of a file you don't own, the lead is probably mid-edit: wait a minute and retry.

Look at the images yourself with the Read tool, at full size and in crops, from the distances people will really see: 2 to 4 m, 10 m, 40 m and beyond. Expect at least six rounds of look, name the worst thing, fix it. If something still looks off after a couple of tweaks, throw that part out and rebuild it another way.

Reference photos, for study only and never for textures, are in the session's scratch folder, outside the repository: `b<id>.jpg` at 1280 px, `list.json` for titles, and contact sheets `m1.jpg` to `m4.jpg`.

## Rules

- Edit only your own module (and any helper files you create next to it). If `kit.js`, `assets.js` or the engine needs a fix, tell the lead in your report instead, unless it is a plain bug that blocks you; then make the smallest fix and say so.
- No git commands. No new dependencies. Nothing outside this repository. Stop only processes you started.
- If a tool call is refused, don't look for another way to do the same thing; carry on with the rest and report it.
- Send nothing about the owner or the project to outside services.
- Finish with a short report: what you built, exports and their options, triangle counts, load time, what is still weak, and the names of your best captures.

## What cafés put out

- Models in `src/world/assets/furniture/cafe.js`: folding, steel and wicker chairs, round and square tables, parasol, menu board, planter, parklet with and without a roof. Stage: `asset=furniture`, row `cat_cafe`.
- Where they stand comes from the residents: `data/work/life/tables.json` = `{ places: [{ shop: number, entries: [{ as: 'table' | 'parklet' | 'planter' | 'board', x, z, turn, n, style, shade }] }] }`. `src/world/things/cafe.js` turns an entry into its parts and seats, and both the bake (`tools/bake/things.mjs`) and the people who sit down use that one function.
- Each place keeps to one colour for its chairs, parasols and planters (`coat(shop, kind)`, colours in `tints` of `src/world/things/kinds.js`).
- A parklet's bulbs are a lamp of their own (`parklet_roof` in `src/world/things/lamps.job.js`), so the deck and the guests are lit after dark.
- Try a list of your own: `TABLES=<file> node tools/heavy.mjs bake --gb 6 --as things -- node --max-old-space-size=5000 tools/bake/things.mjs`, and bake again without it before a release. New lettering (the menu boards) needs `node tools/prepare.mjs` once, else no thing in the city gets its near model.

## Doors in walls, alarm boxes, lamps of the waterfront

- Garage doors set into the retaining walls of hillside lots: `wall_garage` and `wall_garage_boards` in `src/world/assets/furniture/gates.js`. Which wall gets one is decided by the ground bake (`tools/bake/ground/lotwalls.mjs`, list in `data/work/gates/<sheet>.json`): a house on a bank no car can climb, with a door for a car.
- Fire alarm boxes: `fire_alarm` (red post with the round lamp on top) and `fire_alarm_flap`, after two photographs. The city's list says where they stand, not which kind; three in five are of the first kind by lot.
- The Embarcadero's lamps: `lamp_bay` and the acorn lamps `lamp_acorn_bay`, blue grey after photographs of 2017 to 2020.

# Lands End: the ruins of the Sutro Baths, Louis', the Seal Rocks

Owner: the lead. Nobody else writes here.

- **Walls, floors, steps between them** (`plan.js`, `ground.js`): traced in the raw points of the laser survey of 2023 (USGS 3DEP, public domain), walls to about 5 cm; checked against the aerial picture. `plan.js` is written by a script that is not kept; change it by hand from now on.
- **Colours** by eye after six photographs on Wikimedia Commons (study only; credits in `data/raw/photos/sutrobaths/credits.json`).
- **Water** of the great pool: level 5.36 m, the day of the survey; `tools/bake/ponds.mjs` takes its shore from `BED` in `ground.js`.
- **Rocks**: loose boulders stand where the survey shows them (`baths.js`, blocks with three pairs of faces, half sunk in, rounded only in the surf). The thirteen on the beach before the sea wall belong to the ground (`LONE` in `src/world/ground/cliff/lands.look.js`), at the same places and heights. The cliff, the island and the Seal Rocks are no longer blocks of their own but ground, see below; `cliff.js` only keeps their three names, empty, and nothing reads `cliff.plan.js` any more. `tools/bake/life/rocks.mjs` still asks `cliff.js` where animals can lie and gets nothing from it: it has to ask the new ground.
- **Tunnels**: the two mouths are rough holes in the rock at their places (`hole()` in `lands.look.js`); nobody can walk in, behind them is only darkness.
- **Louis'** (`louis.js`): outline and roof from the survey, the street front after one photograph of 2003; the windows towards the sea are assumed, the sign is left out.
- **Missing**: graffiti, the low brick ruins on the slope, low tide, puddles on the walls, rubble at the foot of the walls on the side of the pool.

**The ground is rock (1 January 2027).** The coast from Point Lobos to the baths is a cliff like the one of the Marin side (`src/world/ground/cliff/`, place `lands`): a mesh over the laser survey with a number every metre, and below that size a rule. The rule here: beds of sandstone and shale from a hand to a pace thick, tilted, cut into blocks by joints, some fallen out (`ledges.js`); stones heaped along the sea wall and below the cliff; sand with ripples, footprints and pebbles; colour that runs inside the beds, lichen above, weed, barnacles and a dark wet band below (`lands.look.js`). Measured are heights and the places of the large stones; which bed lies where is not.

**The near slope is not what stands there.** South of the sea wall the survey and the aerial picture show the concrete south bastion of the baths (x -8315, z 2480 to 2503, terrace at 6.7 to 8 m). It is drawn as bedded rock because the film asked for rock in that place.

**Ice plant** has leaves of its own within forty metres (`iceplant.js`): tufts of three-sided fingers in pairs along a stem, dead stems under them, a few flowers. The card is asked once for every tile of twelve metres where a cushion lies, how it slopes and what colour it has, and tufts are planted on the answer; nothing of it is stored. Further off it is the coloured skin of the ground.

**Broken walls** (`ruins.js`, `broken.js`): straight runs as they were poured, between them pieces that have broken out, with upright sides, a rough floor and loose lumps on it. Lines, heights and thickness are measured, the breaks are chance. The clean walls in `ground.js` stay so far below them that they do not show, and go on holding what walks and swims there.

**The breaking sea** (`src/world/ground/breakers/`) knows the depth before the sea wall and the rocks (`sheets/B5/breakers.bin`, made by `tools/bake/yards/`, outside git like `cliff.bin`). A film can order a wave: cast entry `"sea": {"kind": "sea", "breaks": seconds}`.

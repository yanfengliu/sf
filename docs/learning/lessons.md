# Traps

What cost time here, one line each, so nobody pays twice. Read it before you start. Correct a line when it turns out to be wrong. Defects the owner reported are in [defect-register.md](defect-register.md).

## Where things really are

The laser scan of 2023 is the truth for every place and size. Everything else is off by a known amount.

- City building outlines: add 1.0 m east and 0.5 m south. `tools/bake/city.mjs` does it.
- The old curb map, lots and street centre lines share one frame: add 0.85 m west and 0.8 m north, plus a local rest of up to 0.5 m that `tools/bake/curb-offset.mjs` measures for each sheet.
- What people drew in OpenStreetMap lies 1.1 m west and 0.2 m north of the real curbs. The sets of `tools/data` are corrected, the raw files in `data/work/osm` are not.
- Aerial photographs lie 0.55 to 0.6 m too far west. Roof edges in them include the eave, 0.4 to 0.6 m beyond the wall.
- Street trees of the city's list are good to one or two metres. Signs of the city's list are only placed at the middle of a block or a crossing.
- The newer curb survey (`curblines`) covers Golden Gate Park and Mission Bay and nothing in the Presidio. At Mission Bay it also shows streets that are planned and not built, and the old lots there are out of date: houses and photographs decide.
- Along a wall seen at a grazing angle a photograph is only good to a metre.
- Paint looks more saturated in a photograph than it is. No cloth is darker than two or three percent.

## Ground

- Every border between two surfaces needs its own line in the triangulation, and the 1 m map beside it must agree. Otherwise the border becomes a saw.
- A lookup in a raster answers "nothing" outside its box. Clamping draws stripes to the horizon.
- Neighbours that share an outline use `dense(line, step)`; `resample` loses corners.
- Curbs, bed walls and stairs are set on the finished mesh, not on the height map.
- Curb pieces of the survey that already touch are joined first; only what is left over can be the mouth of an alley.
- An alley may not be wider than the room between the lots on both sides. Block-long parking records have to be cut into spaces.
- Concrete or asphalt: read it off the raw aerial photograph, relative to the streets around it, never from the street's class.
- After a change of the street field, bake in this order: `photos.mjs near city`, `trees.mjs`, `city.mjs`, `sheet-ground.mjs all`, `seat.mjs`, `city.mjs` again.

## Houses

- Side walls are always built in full, also where a neighbour touches: neighbours differ in height and depth, and a missing wall shows from the next hill.
- A door that is not at the ground gets steps.
- Three levels of one house must agree in outline and colour. Random numbers that only the closest level uses come from a stream of their own, the shared stream is drawn in the same order at every level.

## Drawing

- Chrome on Windows turns WebGL into Direct3D. Writing with `bufferSubData` into a large buffer that is in use stops the picture for 30 to 90 ms. Use `pass()` in `src/engine/batch.js`: about 1 MB a frame.
- Textures of the vertex and the fragment stage count together, and 16 is the limit. Terrain and people use all 16.
- An array texture above about 1 GB fails without an error.
- Several small programs compile much faster than one huge one. One output per long shader, derivatives once at the top of `main()`. Never draw with a program before `compiled()` says it is ready.
- A `//` comment inside a statement on one line swallows the rest, in JavaScript and in shaders. The whole ground vanished that way. Use `/* */`.
- In shaders `cast` is reserved, `?:` does not work on structs, and names of shared functions must not come back as local variables.
- Never call `renderer.resetState()` or `state.reset()`. Raw buffer work begins with `gl.bindVertexArray(null)` and puts back what was bound.
- A change of level needs the same blend in the picture and in the shadow maps, or the shadow jumps.
- Nothing disappears before it is about two pixels tall on a screen of 1080 lines.
- "Not a number" in simulated state never goes away by itself and makes things half invisible. State has to heal, and poses are checked before they are drawn.

## Working here

- The page server answers unknown addresses with the city page, and it does not watch `tools/`, `data/`, `docs/` or `.cache/`.
- Times measured while other sessions bake or draw are worth nothing. Compare two versions back to back.
- The capture page does not draw by itself; ask it for frames (`sf.step(2, 1 / 60)`).
- Workers have no `document`, copy whole buffers when a part of them is posted, and cannot send back functions.
- Leave other sessions' processes, browsers and files alone.

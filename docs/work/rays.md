# Rays for films

For finished pictures of a film the light is worked out by rays: light that bounces, the true shade of the sun, and mirror images of what really stands around. A browser cannot reach the ray tracing units of the card, so the rays run in our own fragment shaders (WebGL2). Live play never loads this code.

## Switch

The dial `rays` of a film (`src/app/film/plan.js`): `"rays": 1` at the top of a plan, beside `samples`, turns it on for the whole film; a shot or a point of the camera may say otherwise. 0 is off and the default. Only finished pictures use it (`Film.shoot`), not playing in the page and not the measurement of light. The first picture of a shot waits until the city round its way has been caught.

## How it works

1. `rays/capture.js` lets three.js draw the scene once more with a camera that looks straight at a box round the way of the shot. Every draw call is caught and sent through the same vertex shader as points; the card writes down where the corners land (transform feedback). When more than nine million triangles come together the box becomes smaller while it is being filled, in steps of a sixty-fourth. So copies, wind, hinges and levels of detail need no code of their own here. Houses and rooms also say what a corner is made of, which leaves out painted letters and lets half the light through nets and railings.
2. `rays/grove.js` and `rays/tree.js` build a tree of boxes over these triangles, eight branches to a node, 80 bytes a node, in eight helpers at once. Tree and triangles lie in two textures.
3. `rays/trace.js` is the way of a ray down that tree and the numbers that say where rays go: a Sobol sequence handed out along a curve that fills the picture, so that any block of 2 x 2 or 4 x 4 pixels, and the moments of one picture, send their rays evenly in all directions.
4. `rays/photos.js` takes pictures all round from places on the way of the shot before it begins, with every texture and with distances. A place a ray has hit is looked up there. What is farther away than the box comes from there as well. They are taken in rounds, each lit by rays that look into the round before; in the first round there are none, and a ray goes on by itself through what it takes for grey. For every place the city is made ready first, since a house draws only the rooms that an eye at that place can see. A photo taken behind a face does not count for it, however thin the wall. Where no photo sees a place the ray goes on: one to the sun, one thrown at random, and after two such places it is dark.
5. `rays.js` sends the rays of each moment: one to the sun, one for light that bounces, one from what mirrors. In a house a share of the second kind is aimed at the windows and at the spots where the sun falls in, and each ray counts the less the likelier it was to go there, so the mean stays the same and the grain falls. Light that bounces is kept without the colour of the surface and smoothed over neighbours on the same plane, more widely where nothing stands close. A strip a few pixels wide, like a moulding, has nobody to share with and sends four rays instead of one. Bronze and other metal that is not polished sends its ray into the width of its shine, and the result is smoothed a little. The light pass of the engine runs once more with these results in place of its own; the changes are made in its text when a film begins, and it says so if that text has become another one.
6. `rays/rooms.js`: surfaces inside houses hand over their light already put together. While a film with rays runs their shaders hand over colour, shine and the light of lamps instead, and whatever is polished in a room (kettle, tap, tiles, varnish, glass before pictures) sends a ray where it used to ask the tables of the room. `rays/glass.js`: real panes and car windows send a ray where they used to look into the picture before. All of it is taken back afterwards. The card needs up to half a minute for one of these shaders, so they are built side by side before anything is drawn with them (`Rays.fit`).
7. `rays/film.js` puts all this together for one shot.

## What keeps its old way

Leaves, people, animals and traffic throw their shade by shadow maps, which know their outlines. The light pass with rays has a second set of maps that holds only them; the maps of the engine stay whole, for nets, panes and everybody else who asks them. They are not in the tree, so they are missing in mirror images and do not darken the ground round their feet by rays. Leaves and skin keep their own shading. People and cats indoors put their light together themselves, from the tables of the room; they also say how much of it is the light falling on them, and the light pass with rays exchanges that share for what the rays find at their place, so highlights on eyes and hair stay. Water sends two rays a picture from different faces of its waves, and things without a surface, like the jet of a fountain, are laid over (`engine.mirrors`).

## Checks

`node tools/raystest.mjs` needs no page: the tree against a search through all triangles, in one piece and in eight; the evenness of the numbers; and whether the texts that are changed in the light pass, the rooms and the panes are still there. Run it after any change in `src/engine/renderer.js`, `src/world/interiors/material.js`, `src/world/interiors/light.js` or `src/world/interiors/panes.js`.

`node tools/raystest.mjs --stage http://localhost:<port of a page server>` opens the small stage as well, on the processor, in about two minutes: a box without a window is black (0.0003 of light against 0.32 in one with a window), so is the part of a box behind a wall, a room with a window is not evenly bright, and aimed rays bring as much light as random ones (within 2 %).

Small stage: `/stage.html?asset=../../engine/rays/stage&still=1&bare=1&t=16.6`, then `await sf.gather()`. `sf.rays.on = false` shows the same picture without rays.

Evenness on that stage (560 x 316, 16 moments, against 64): 1.4 % error per pixel, 0.3 % over 4 x 4 pixels, 0.2 % over 16 x 16. Two sets of numbers differ by 0.6 % per pixel.

## Lessons

- The depth of the engine runs the other way round (reversed). Take it back by the camera's own matrix, or everything caught lies upside down and no ray hits.
- Pictures for the photos hold the sun itself. A ray that meets it by chance leaves a white spot, so their light is cut at 6; white walls in the sun reach 4.
- Judge noise only in pictures made by the shutter. The ordinary page mixes each picture with the ones before and draws flat patches with sharp edges out of the same numbers.
- Textures are at most 8192 wide where the processor draws (SwiftShader). With that the small stage also runs without the card: `--use-angle=swiftshader --enable-unsafe-swiftshader`.
- Never set the clear colour past three.js. It remembers its own and does not send it again: for hours every photo began white, so every wall gave light by itself and rooms looked as if they stood outdoors. Nothing failed; the test that did it had passed.
- A light fault in a room: look at the photos, the light without colour, the openness and the sun each by itself before guessing. The photo showed the fault at once.
- When rays are shared out between several aims, one number of the sequence has to decide the aim as well as the place. With a number for each the places are no longer evenly spread and the grain gets worse than without aiming.

# Rays for films

For finished pictures of a film the light is worked out by rays: light that bounces, the true shade of the sun, and mirror images of what really stands around. A browser cannot reach the ray tracing units of the card, so the rays run in our own fragment shaders (WebGL2). Live play never loads this code.

## Switch

The dial `rays` of a film (`src/app/film/plan.js`): 1 is on, 0 is off and the default. Only finished pictures use it (`Film.shoot`), not playing in the page and not the measurement of light. The first picture of a shot waits until the city round its way has been caught.

## How it works

1. `rays/capture.js` lets three.js draw the scene once more with a camera that looks straight at a box round the way of the shot. Every draw call is caught and sent through the same vertex shader as points; the card writes down where the corners land (transform feedback). So copies, wind, hinges and levels of detail need no code of their own here. Houses and rooms also say what a corner is made of, which leaves out painted letters and lets half the light through nets and railings.
2. `rays/grove.js` and `rays/tree.js` build a tree of boxes over these triangles, eight branches to a node, 80 bytes a node, in eight helpers at once. Tree and triangles lie in two textures.
3. `rays/trace.js` is the way of a ray down that tree and the numbers that say where rays go: a Sobol sequence handed out along a curve that fills the picture, so that any block of 2 x 2 or 4 x 4 pixels, and the moments of one picture, send their rays evenly in all directions.
4. `rays/photos.js` takes pictures all round from places on the way of the shot before it begins, with every texture and with distances. A place a ray has hit is looked up there. What is farther away than the box comes from there as well.
5. `rays.js` sends the rays of each moment: one to the sun, one for light that bounces, one from what mirrors. Light that bounces is kept without the colour of the surface and smoothed over neighbours on the same plane. The light pass of the engine runs once more with these results in place of its own; the changes are made in its text when a film begins, and it says so if that text has become another one.
6. `rays/rooms.js`: surfaces inside houses hand over their light already put together. While a film with rays runs their shaders hand over colour, shine and the light of lamps instead. `rays/glass.js`: real panes and car windows send a ray where they used to look into the picture before. Both are taken back afterwards.
7. `rays/film.js` puts all this together for one shot.

## What keeps its old way

Leaves, people, animals and traffic throw their shade by the shadow maps, which know their outlines; the near maps then hold only them. They are not in the tree, so they are missing in mirror images and do not darken the ground round their feet by rays. Leaves and skin keep their own shading. Water does not send rays yet.

## Checks

`node tools/raystest.mjs` needs no page: the tree against a search through all triangles, in one piece and in eight; the evenness of the numbers; and whether the texts that are changed in the light pass, the rooms and the panes are still there. Run it after any change in `src/engine/renderer.js`, `src/world/interiors/material.js` or `src/world/interiors/panes.js`.

Small stage: `/stage.html?asset=../../engine/rays/stage&still=1&bare=1&t=16.6`, then `await sf.gather()`. `sf.rays.on = false` shows the same picture without rays.

Evenness on that stage (560 x 316, 16 moments, against 64): 1.4 % error per pixel, 0.3 % over 4 x 4 pixels, 0.2 % over 16 x 16. Two sets of numbers differ by 0.6 % per pixel.

## Lessons

- The depth of the engine runs the other way round (reversed). Take it back by the camera's own matrix, or everything caught lies upside down and no ray hits.
- Pictures for the photos hold the sun itself. A ray that meets it by chance leaves a white spot, so their light is cut at 6; white walls in the sun reach 4.
- Judge noise only in pictures made by the shutter. The ordinary page mixes each picture with the ones before and draws flat patches with sharp edges out of the same numbers.
- Textures are at most 8192 wide where the processor draws (SwiftShader). With that the small stage also runs without the card: `--use-angle=swiftshader --enable-unsafe-swiftshader`.

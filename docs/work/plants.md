# Plants

Trees (src/world/assets/trees), gardens (src/world/assets/garden) and what lives on them.

## Small life

`src/world/assets/garden/small.js` holds the smallest things of the city: `const small = await open(sf)` once the page stands, then `small.update(dt, clock)` once a picture. Everything is worked out from the city's clock and a chance number.

### The branch the parrots sleep on

`trees/perch.js`, shape in `trees/perch/grow.js`, look in `trees/perch/skin.js`, built by `trees/perch/build.worker.js` beside the page. It grows out of the northern limb of the blue gum beside Coit Tower (number 48541 of trees.bin, kind `eucalyptus`, individual 2, foot at 1228.69, 89.88, -86). The corners of the limb stand as numbers in `grow.js`; if the tree is ever grown differently, `tools/smalltest.mjs` says so.

The foot of the branch is a collar: lines walk down the bark of the branch, round the hollow and out over the flat sides of the limb, take on the limb's own bark picture and dissolve. So there is no seam.

Everything is measured from ORIGIN and goes to the picture through matrices multiplied in JavaScript. With city coordinates 32 bits would let it tremble by 0.12 mm.

Bark, lichen, buds and leaves are worked out in the pixel shader in millimetres. What is finer than a pixel is left out. The height of the bark also moves the corners of the mesh, so its outline is rough as well.

`perch.seat(s, clock)` says where a bird sits: `{ at, along, up, radius }`, `at` is the top of the bark, `s` the distance along the branch, `SEATS` the smooth stretch. `perch.birds([{ s, kg, come, leave }])` lets the branch give way under them and swing back after the leap.

The limb sways in `trees/shaders.js`; `garden/small/air.js` works out the same wind in JavaScript, line for line. Whoever changes one has to change the other.

Three levels: under 3 m about 300,000 triangles, to 45 m 14,000, to 280 m 4,000.

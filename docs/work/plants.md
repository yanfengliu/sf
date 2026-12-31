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

### Flower heads for a lens at a hand's breadth

`garden/small/blooms.js` puts a head of real petals in the place of a hydrangea's own head once the lens comes nearer than 85 cm (a long lens earlier), and the finest one from 20 cm. Each petal sits where `florets()` in `garden/hydrangea.js` puts the garden's petal, so the change is not seen. Shape in `small/petal.js` and `small/flower.js`, veins in `small/veins.js`: a net of cells in which sap flows to the foot, so thick veins split into thin ones. All of it is built beside the page.

A petal the sun shines on from behind is written with the normal of its sunny side, turned at least 0.33 away from the eye, and the colour of the light that comes through. The light pass looks for things in the way of the sun a few millimetres off in the picture unless the normal says that the sun side is turned away, and would otherwise find the petal itself and leave it black.

`small.flower({ at, clear })` names a head: `frame(clock)` says where the wind has carried the place `at`. `clear` is the way of a camera; leaves that stand within 10 cm of it are left out.

`blooms.live(seat, clock)` is the spot of a petal as the wind, the neighbours and those who sit on it have moved it. The shader does the same in the piece called LIVE. Whoever changes one has to change the other.

### Bees

`small.bee({ seed, load, path, sit })` is a bee that does as it is told: `set(clock)` once a picture, `remove()` at the end. `path(clock)` gives a place in the city, `sit: { at, normal, ahead, until }` a seat on a petal and the second it leaves. Before that second it drinks, turns, walks up the petal, washes its feelers and presses the pollen into its baskets.

Shape in `small/bee/shape.js` (honey bee and yellow-faced bumblebee), joints in `rig.js`, what it does in `act.js`, look in `look.js`, drawing in `draw.js`. The feet stand on spots of the petal, not on places in the air, and the legs are worked out from there; their pieces never change length.

The wings beat 230 times a second. When a picture is averaged from eight moments or more, they are drawn at the exact angle of each moment. Otherwise up to 48 thin copies share the way since the last picture, one for ten degrees of the beat. They have no depth of their own; only their veins are written into the depth.

A petal gives way under a bee like a spring and swings back when it leaves. At most four bees push at once.

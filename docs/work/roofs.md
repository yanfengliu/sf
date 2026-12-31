# The roofs

What stands and lies on the flat and the pitched roofs of the city: flues, vents, chimneys, skylights, hatches, dishes, aerials, machines, solar panels, terraces with furniture, washing, cables, and the surface itself with its laps, patches and stains. `src/world/assets/roofs.js` and `src/world/assets/roofs/`, the models of pipes, chimneys and skylights also in `src/world/assets/furniture/roof.js`.

## The rule

Nothing is stored as a list. `plan.js` lays out a roof from the record of its house and its seed: the same on every visit, the same near and far. It knows eight sorts of houses (wooden, row, flats, condominiums, shops, offices, works, public) and what each of them has on top.

`floor.js` knows where there is room: the level parts of the roof, its edges and light wells, the boxes that the laser scan saw there, and what the house itself has already put up. A thing is only placed where its whole outline fits, with a gap to everything else, and it stands on the surface below it.

What the laser scan saw comes first. A box below the height of a shed is a stand-in in the house (`buildings/house.js`): here a chimney, a skylight, a stair head or a machine of that size takes its place. The corners of such a box carry 64 more in the number of their material, and the shader of the houses lets the box go exactly as fast as the real thing comes (`instead.js` tells it by squares of 160 m). A visitor whose roofs have not come yet still sees the boxes.

Then come the things that belong together: flues over the kitchens, vents over the baths, a hatch or a stair head, skylights over stairs and wells, one drain at the lowest place, cables from the aerial and the dishes to the edge, gas pipes to the machines. Each group draws its chances from a row of numbers of its own, so that a change in one of them does not move all the others.

In Chinatown people live over the shops and offices: there these houses also have pots with herbs, buckets, stools one in the other, washing on lines between two posts, and on some the pole for the flag of a family association behind the middle of the front.

`famous.js` holds the few roofs that belong to landmarks and not to houses: the nave of Saints Peter and Paul with its slates, ridge and gutters, and the flat roofs over its aisles.

## Near and far

A thing within its reach (30 to 260 m, longer through a long lens) is a model with three levels of detail (`near.js`, `models.js`); beyond that it is one to eight boxes and bars of the same size in the same place (`far.js`, the table in `kinds.js`). The two dissolve into each other. Both read the same table on the graphics card (`table.js`), one row for each thing.

Bars, cables, guy wires and pipes thinner than a pixel are ribbons one pixel wide that cover their share of it, drawn over the finished light (`lines.js`, `BAR_FRAG` in `far.js`), so that they neither break up nor shimmer. Their shadows leave out as many dots as they are thinner than one.

The surface of the roofs near the eye is a covering of its own over the plain one of the house (`skin.js`, `cover.js`): gravel, rolled sheets with laps a metre apart, white coating, aluminium paint, foil, smooth tar. Each has its age, its patches, the rings of old puddles towards the drain, tar at the walls, moss at the north side, sheet metal with joints on the parapet. Pitched roofs get shingles, slates, shakes or tiles with ridge, valley, gutter and fascia (`slopes.js`). Farther away the plain roof of the house has the same mean tone.

`worker.js` lays out the blocks around the camera in a helper, the nearest first, after the first picture.

## Night

A skylight over the stairs of a house of flats is lit all night, one over a room when its people are at home, by the same rule as the windows. Over some terraces hang strings of small lamps from post to post (`strings.js`); on a Saturday evening most of them burn, and what stands below them is lit. The bulbs over the doors on the roof belong to the small lamps of the city (`src/engine/lamps.small.js`).

## What other parts ask for

`places.js`: `terraceOf(r)` tells where on the terrace of a house one can sit or stand and which way one looks, `restsOf(r)` the warm level places where a cat might sleep, `steamOf(r)` the mouths of flues and hoods. The same mouths come with every block as `sf.roofs.blocks`, field `steam`.

## Looking at it

`/stage.html?asset=roofs` shows the houses of the first area with their roofs and nothing else, `&town` those of the whole city, `&kinds` every model in rows, `&plain` the houses without this part. `&still=1` gives stills with `sf.still(…)`.

`node tools/rooftest.mjs` lays out 3,500 roofs in Node: the same twice, nothing through anything else, nothing over an edge or a light well, everything on its surface, how much there is on each sort of house, near and far of the same size, every level roof covered, every box of the scan replaced by a thing in its place. `--count` prints the densities.

## What it costs

After the first picture a visitor loads 25 KB for the part and 60 KB for its helper (packed with brotli). Before the first picture nothing.

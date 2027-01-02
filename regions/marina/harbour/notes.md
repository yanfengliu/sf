# The yacht harbours and the houseboats

What stands (docs/work/not-built.md rows 4 and 42, and the light of row 43): the Marina's West Harbor (382 boats) and Gashouse Cove (304), South Beach Harbor at Pier 40 (546), Mission Creek with its 31 floating homes and small boats (64), and the yacht harbour of Clipper Cove (36; the map has only its main walks, so boats lie alongside and there is no gangway).

Measured: every walk, finger, side dock and the shore come from OpenStreetMap on this computer (`node regions/marina/harbour/extract.mjs` writes `plan.js`, 27 kB, credit ODbL). The water is the city's sea, 0.95 m.

From descriptions, not checked against a survey: the small stone light at the tip of the Marina jetty (built 1931 of old street cobbles); its exact spot is put at the tip beside the Wave Organ.

Guessed: which slip holds which boat (86 of 100 are taken), the sizes and colours of the boats, the heights of the docks (0.5 m above the water), where piles, lamps, boxes and posts stand, and the looks of each floating home. Boat names are invented.

How it is made: `layout.js` lays boats into the slips and fails nothing by hand: a boat is bow in or stern in, a little askew, and made fast to the cleats of its own slip. `hulls.js` has the hulls (three sizes of sailing cruiser from one builder, ketch, trawler yacht, sport cruiser, console boat, boat under a tarpaulin, dinghy; the motor cruiser and skiff are the wharf fleet's). They roll and heave with the fleet's sway, each with its own phase. `docks.js` builds the floats, piles with tide marks, dock boxes, power posts, lamps, gangways with locked gates, and the light; `homes.js` the floating homes; `moor.js` the lines, held at the boat end only; `names.js` the names on the sterns. The float decks use the paving surface, not the pier concrete, because the concrete wears a tide line and a float rides with the tide.

Nothing is loaded until the eye is within 2.6 km (`near.js`). Rigging is drawn as lines with their true share of a pixel, so masts do not shimmer: masts and spars to 2.5 km, fine rigging and mooring lines to about 480 m, dock furniture to about 300 m, names to 130 m.

Check: `node regions/marina/harbour/test.mjs` (no boat in a boat, a dock or the shore, no dock off the water, every line made fast at both ends). A stage without the city: `/stage.html?asset=../../../regions/marina/harbour/stage&still=1&h=west` (west, east, south, creek).

Weak: never seen in the city page (the late loader has one line for it), so the quay heights under the gangways, the light on the jetty and the cost on the card are unchecked there. The docks have no pools of light at night, only the lamps themselves. Boats do not surge on their lines, they roll, pitch and heave.

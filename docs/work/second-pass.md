# The second pass

A fresh expert looked at the published city on 25 December 2026 (24 corners drawn by lot, 56 views of their own choice) and was asked to be picky. These are the 25 points, worst first, with who does them. A point is done when the same view has been looked at again beside a photograph. Mark it here in the same commit.

The one change that would lift the picture most: the surfaces that fill every street picture, together: finer asphalt, greyer and dirtier concrete, glass that reflects. What holds up best: the landmarks built by hand, the streetcars, the view over the city at dusk.

Coordinates are x,z in metres. State: open, doing, done.

| # | What | Where | Who | State |
| --- | --- | --- | --- | --- |
| 1 | Shards, holes and stray pieces wherever the ground is neither road nor sidewalk | (849,-752), (1535,1392), (-2268,3472), (4097,-2489), (-2419,4700), (4348,-1906), (827,3978) | streets | done: borders sealed by a graph cut, 313 of 1,159 places without roadway left, 72 craters levelled, a real sunken court at Montgomery Street |
| 2 | Asphalt: grains of 2 to 3 cm that glitter, blue black in shade, pale as gravel in the sun, the same dark spots every metre. Real: grain under 1 cm, calm grey, polished wheel tracks | everywhere | streets | done |
| 3 | Window panes are flat navy or grey sheets; car paint looks like rubber; a van drives with an empty cab | everywhere | buildings (panes), things (cars), life (drivers) | done (panes and car paint mirror sky, houses and trees); life: drivers |
| 4 | Empty streets in the evening: two people at Valencia and 18th at 19:48, one or two on Castro at 20:36, none at the Ferry Building at 21:30, no moving car on I-80 or Van Ness. Real: hundreds. Café tables, parklets, queues | every shopping street, freeways | life | open |
| 5 | Concrete and pale walls burn out in the sun, spotless, one or two identical dots per slab. Real sidewalks: mid grey, patched, black with gum | everywhere | streets | doing: sidewalks 13 % darker, still nearly white in full sun |
| 6 | Bare house fronts: smooth plaster, long blank side walls. Real: downpipes, house numbers, vents, a dish, patched paint, weeds; hedges, bins | all residential streets | buildings; streets (front yards) | done (ad68321): pipes, vents, meters, dishes, patched paint. Left: hedges and bins (streets) |
| 7 | Shop windows: figures of three blocks, notes over the shop's own letters, blank beige panes; Castro's shops are dark at 20:36 | every shopping street | buildings | done (bc50b9e) |
| 8 | Sky: deep blue with thin streaks in every picture. Late in June the western half often lies under fog in the morning. A fog bank from the ocean, paler blue, softer light | everywhere | engine | done: fog bank over ocean and strait by the hour, looked at by day, dusk and night; evening sky with two bands of red (8b0e860) |
| 9 | Trees: lime crowns lit evenly, no dark inside; lemon under street lamps; conifers at Hallidie Plaza (1034,1903) and Union Square; a crown swallows a walker's head (1206,973) | everywhere | plants | done: crowns, Union Square, 878 conifers on sidewalks now of the kind of the nearest listed street tree, low crowns lifted; Hallidie Plaza's conifer: region:soma |
| 10 | Night: streets lit evenly in amber, from the air gold bands without headlights, the Ferry Building's tower white as paper. Real: whiter lamps with dark gaps between | everywhere at night | things, engine | mostly done: nights darker, lamps less amber, dark gaps between them; region:north-beach: floodlights on the Ferry tower; life: evening traffic with headlights |
| 11 | People from three metres: black seams of cardigans as if dipped in ink, hands that hold nothing, arms off the body | everywhere | people | open |
| 12 | Bay water: holiday blue, long satin streaks, noise near the bank; from above pale blotches with hard holes. Real: grey green, short steep waves, ferries, freighters | whole waterfront | engine | done |
| 13 | Crowds on parade: forty in one row at Lombard (135,-73), sixty shoulder to shoulder at Steiner (-1180,2805). Real: twos to fives, sitting, facing each other | at the sights | life | open |
| 14 | Paint, rails and lanes collide: zebra bars over streetcar rails (1030,1915), two crossings overlap (-5323,4264), a bus on the lawn (798,116) | many crossings | streets; life (bus) | done (992 doubled crossings cleared, rails above the paint); life: bus on the lawn |
| 15 | Hillsides red brown with black tufts; real in June: blond grass and grey green scrub | Twin Peaks (-2420,5626), Stow Lake | streets | done: beside water the haze was read off the dark sea and tinted the photo red; now from land only (yards.mjs), dry grass lighter, bare patches with soft edges, no sand on cliffs (wild.mjs). Left: inky blots at Stow Lake, to be looked at |
| 16 | The far shore: Oakland and Berkeley are bare pinkish desert | every view east from a height | engine | done |
| 17 | Wires: a kink in empty air (-1331,4332), house lines end in bare plaster, Union and Columbus lacks most of its net | all trolley streets | things | open |
| 18 | Saw teeth on shadow edges under viaducts at night (1355,7620); a wooden fence closes I-80 (2308,1887) | viaducts | engine; streets (fence: done) | fence done; teeth not seen in three pictures under the viaduct, the exact view not found |
| 19 | Market and Powell: Flood Building (1062,1879) in red brick, One Powell (1020,1870) in rust plaster, the Emporium's front (1070,1912) in brick. Real: grey sandstone, white arched stone, a stone colonnade | one place | region:soma | done (f11d6f0) |
| 20 | Union Square (1035,1532): gravel, pines, a long grey hut. Real: granite plaza, tall column, palms | one place | region:north-beach | done (e7e5528) |
| 21 | Chase Center (2827,3699): a plaster drum with hundreds of windows, a tenement glued on, houses on its plaza. Real: white metal ribbons, a giant screen | one place | region:soma | done (0392b0f) |
| 22 | In front of the Ferry Building (2240,700): a field of asphalt with a red box. Real: a paved plaza, streetcar tracks, palms | one place | streets, region:north-beach | doing (region:north-beach) |
| 23 | Pier 39 (853,-804): anonymous sheds, saplings, three people. Real: a huge sign, flags, weathered timber, crowds | one place | region:north-beach | done (80b8c7b) |
| 24 | Ocean Beach: a smooth brown sheet without footprints, ripples, kelp or people; a ditch (-8078,3540) where the sea wall belongs | one place | streets, life | open |
| 25 | Views of the bridge: Battery Spencer (-5508,-2897) is white pyramids with grass through them; Pier 14 (2495,857) a dyke of gravel; the Golden Gate Bridge too bright from afar | three places | streets, engine | done: Pier 14; Battery Spencer by hand (regions/headlands), 10,600 guessed trees taken off the Marin hills and the groves of Kirby Cove planted (trees/marin.mjs). Left: the red of the bridge from afar (engine) |

Not judged by the critic: movement, weather, interiors, running cable cars, City Hall, Oracle Park, Fisherman's Wharf, Broadway and Columbus.

One point of our own: station entrances. The open map has 97 outdoor stairs that lead down from the street (level -1;0 and the like), in groups of one to three beside each other: 16th Street Mission (-10,4071) and (35,4020), UN Plaza (498,2410), Powell (1234,1705), Montgomery (1661,1274). Their ground is level now; each needs a pit that slopes with the stairs, walls with a parapet on three sides and a lit opening at the deep end.

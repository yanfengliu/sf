# Russian Hill: what is measured and what is still to be done

Places are x, z in metres of the city's frame. Grid axes u, v are turned by 9.403 degrees (u = x cos - z sin, v = x sin + z cos). Heights are above sea level. Record numbers are those of `public/world/buildings.bin`.

## Guesses that should be checked

- The text on the front of the plate "DO NOT BLOCK INTERSECTION" is a guess: the photo shows only its back.
- The shape of the crossing Hyde and Lombard is measured from photos and the laser scan; the south-west bank is steeper in photos than here.

## 1112 Lombard: brick garden wall, measured, nothing built yet

- The ground in front (v -66 to -64) rises from 84.0 at u -50 to 84.5 at u -38.5.
- Right bay, a garage with a terrace on it: face v -66.4, u -42.6 to -38.6, floor 87.3, tops of the balustrade 88.45 (front strip v -66.9 to -66.5, west side u -42.2 to -41.8 back to v -70, east side u -39.0 to -38.7 back to v -69.5), shrubs u -38.3 to -37.
- Left bay: face v -66.5, u -50.9 to -46.7, floor 87.2, tops 88.2, sides back to v -70, iron fence up to 88.5.
- Gate court u -46.7 to -42.6: floor 84.2 to 84.4 back to v -67.6, steps u -45.2 to -44.4 (84.7 at v -68, 85.0 at -68.5, 85.3 at -69, 85.6 at -69.75) to the garden at 86.7; planters 85.8 to 85.9 and 87.1 to 87.2. Gate at v -66.65, middle u -44.6, top of the arch 86.7.
- Looks: red-brown brick with a darker projecting course, white balustrades with corner piers, two garage openings in flat cream frames (top 86.45, about 2.6 m wide, dark inside), a gooseneck lamp at 87.0, a black wrought-iron double gate with an arched top rail (86.7 in the middle, 86.1 at the sides), clipped round bushes on both sides, a small magnolia-like tree.
- Geometry outside a record's outline: look at `ballOf(r)` in `src/world/buildings/near.js` first.

## Houses

- Traced from photos: 387 pink, 1170 grey, 1815 boards, 1334 taupe, 1767 clapboard, 1358 bays (its number should be 1079), 849 orange (1083), 362 corner, 1937 corner west, 1341 tiled (1010), 246 white, 1012 white from behind, 1238 cream (1028), 1543 blue (1040), 1896 mansard (1050), 1220 court (1070), 1131 yellow (2319 Hyde), 1399 lavender (1100 Lombard).
- Next: 2310 Hyde (781, lot 0068025, north-east corner), a dark brown building with angular balconies, pale glass railings, dark glass bays at the corner, roof pipes, brick steps and walls below, a lamp grown over with ivy, thick pollarded planes; now a light brown block at x -1.2 to 21.9, z -90.7 to -67.7, foot 80.02, height 15.65. Then 2264 Hyde (1586, white, warm gravel roof, 16.4 m above 81.66).
- To trace: 1536 and 1034 (1000 Lombard: white walls, grey-blue coping, patio roofs on round columns), 1444 (2233 Leavenworth), 1916 and 978 (1067, behind), 560 (44 Lurmont, navy), 5 (1065), 466 (1071), 133, and on Montclair 946, 1714, 1044, 287, 1829, 870, 1455.
- The cream house with the tile roof west of 1112 (about grid u -55 to -75, v -73 to -82): two rows of pinkish barrel tiles, a grey-blue band, a moulded cornice.
- Small faults: 1028's double-hung windows and thin parapets; the strip beside the corner building is bare; satellite dishes look like rings; blinds are too dark; the clapboard house is too green; the pink house's tiles are too orange and its roof deck is empty; the south stairs are too purple.

## Gardens

- To do: iron edging on the first south bed, two clipped hedges beside it, more leaves and fewer white heads in the lower beds, patches in the paving, planting and brick steps in front of 1040 and 1050, planes at the edge of the road with clear mottled trunks 2 to 2.5 m high and dense bright crowns, the foot of the Montclair stairs without brick piers.
- Bougainvillea on 1040, its outline on the wall plane v 9.6 of record 1543: (-6.40, 77.50) (-6.36, 79.30) (-5.96, 80.03) (-4.33, 79.81) (-3.78, 78.72) (-3.05, 79.41) (-1.81, 79.44) (-0.99, 78.54) (0.64, 78.26) (1.17, 77.61) (2.09, 76.88) (0.74, 76.14) (-0.01, 75.37) (-1.05, 74.31) (-0.79, 72.36) (-1.23, 70.69) (-2.51, 70.15) (-3.06, 71.86) (-5.04, 73.33) (-5.67, 71.56) (-5.11, 70.04); the entrance stays free.

## Alice Marble's courts

- Outline, courts, colours and cage are in `tools/bake/yards/known.mjs`, the edges from the laser scan: the flat top lies at 99.05, the ground outside 2.1 m lower. In reality a concrete wall holds that step; here it is still a short bank.

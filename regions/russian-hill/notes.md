# Russian Hill: what is measured and what is still to be done

Places are x, z in metres of the city's frame. Grid axes u, v are turned by 9.403 degrees (u = x cos - z sin, v = x sin + z cos). Heights are above sea level. Record numbers are those of `public/world/buildings.bin`.

## The public stairs on J3

The decks and the high points of the ground below them were measured separately in the [USGS San Francisco 2023 laser scan](https://s3-us-west-2.amazonaws.com/usgs-lidar-public/CA_SanFrancisco_1_B23/ept.json), public domain. The [USDA aerial photograph](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer) of 18 May 2022, public domain, shows the limits of the reservoir and planting. The paths are from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Published photographs and drawings were consulted for the fittings. No pictures, lettering or logos from those sources are used in the meshes.

- **Francisco Park**. The local frame of `francisco.plan.js` starts on Hyde Street. The four flights run west, 2.25 m wide between the outside faces of the stringers. The three intermediate landings are about 4 m wide. The upper walk on the page is 43 cm higher than the scan, so the first flight joins it at 55.18 m. The other measured levels are 53.02, 51.00, 48.97 and 46.16 m. The opening follows the measured deck, about 2.4 m south of the mapped stair. The old reservoir wall is lowered just under the deck. The public path at its foot and the street olive stay clear. The supports, cables, board spacing and 12, 13, 13 and 18 risers are estimates. Aerial colour alone does not separate the banks from the level strips in the playground. The bank limits in `park.beds.js` also follow changes of slope and the spread of laser returns. The shrubs under the deck are illustrative.
- **Ghirardelli Square**. The local frame of `court.plan.js` matches the original brick works in `src/world/assets/landmarks/ghirardelli.js`. Five flights descend from the upper court to the corner of Beach and Larkin. The landings are at 16.86, 15.58, 14.38, 12.86, 10.59 and 9.34 m. The 8, 8, 10, 15 and 8 risers fit the measured runs. Their individual widths, brick bond, iron pickets, types of plants and the shared pair of glazed doors are interpretations. The eastern eave ends at u 47.76, the glazing at u 46.19. The octagonal roof is centred at u 60.73, v −25.39 and reaches 22.32 m. The adjoining return stops short of the third flight. The shared shop threshold is on the upper landing at u 46.25, v −21.55, with 2.29 m to the soffit.
- **Rebuilding**. Keep `parkPath` and `courtPath` in city metres, with the third value the landing height. The street bake uses the two exact stair matches, the opening, the pin iterators, the two ground functions and `keepCourtFloor`. Once the street mesh is checked, bake the J3 yard with `parkBeds`. The regional tree list drops only generated plants in the deck footprint. Use the same path points in the walking network. Check both resolutions with `node tools/landmark.mjs russian-hill francisco-stairs court-stairs`. Inspect the full gate from Hyde, the underside and the foot of each stair, the shop from the terrace and the lower planter from Beach Street.

### References for the finishes

- [Francisco Park](https://sfrecpark.org/Facilities/Facility/Details/Francisco-Park-442) and [Francisco Park construction update](https://recpark.sf.gov/m/newsflash/home/detail/988), 2021, San Francisco Recreation and Parks. Agency photographs, reference only.
- [Francisco Park from Hyde Street (1), July 2023](https://commons.wikimedia.org/wiki/File:Francisco_Park_from_Hyde_Street_(1),_July_2023.jpg), 29 July 2023, CC BY-SA 4.0. Reference only.
- [900 North Point Street, Architectural Review Committee](https://commissions.sfplanning.org/hpcpackets/2018-016789COA_900%20North%20Point%20Street_ARC%20Memo.pdf#page=54), 2019, San Francisco Planning. The [gateway photograph](https://commissions.sfplanning.org/hpcpackets/2018-016789COA_900%20North%20Point%20Street_ARC%20Memo.pdf#page=74) shows the stone beds, black handrails and brickwork. Reference only, no reuse licence assumed.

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

# The lights of the city after dark

What gives light at night, from where it comes, how strong it is and what it costs. Numbers are those of life: candelas, lumens, lux. The page turns them into its own unit with one factor (LUX in src/engine/sky.js), so lamps, windows, signs and sky stand to each other as in a photograph.

## Rules

- Everything follows from the clock of the city and from numbers of its own. No dice while the page runs: the film asks for moments in any order.
- By day nothing of it runs. A helper starts when the sun is lower than 3.5 degrees; until then neither files are read nor memory taken.
- A lamp that is smaller than a pixel keeps its candelas: it is drawn 0.85 pixels wide and dimmer in the same measure. So nothing shimmers and nothing gets brighter by going away.
- Haze and fog dim a light as they dim everything else. Houses and hills hide it, because it is tested against the depth of the picture.

## Street lamps (src/engine/lamps*.js, src/world/things/lamps*.js)

- 60,300 lamps, all of them drawn and all of them light what stands around them within 38 m, near or far. 55 percent white LED of 3000 K, 38 percent 4000 K on wooden poles and parking lots, 4 percent 2700 K in historic glass, 3 percent old orange sodium. Their numbers have 16 bits: there is room for 65,535.
- Each has a light cell of its own and comes on between 2.4 and 4.4 degrees of sun below the horizon, some twelve minutes in all.
- Some are not in the city's list and were added by src/world/things/night/parks.mjs (twelve seconds), which writes parks.js beside it, 13 KB compressed. It comes with the other things of the city, because posts stand there by day too.
  - 1,905 along the paths of 136 parks and squares: 180 places from the open map, the others by rule, one every 22 m beside a path. Wild hills stay dark. They are acorn lamps of 4,400 lumens on posts of 4.2 m, with light to all sides, so crowns above them are lit from below.
  - 2,771 wooden poles carry a lamp although the list knows none there, and 1,296 posts stand at a curb, their arm over the road: in streets that were darker than the rest of the city, with no lamp within 30 m of the pole or 42 m of the road. Only where a road lies on the ground and has a sidewalk; roads through parks and the Presidio stay dark.
- An LED lamp of 9,500 lumens sends 1,900 cd onto its street, 120 cd level and 30 cd upwards. The last two used to be nothing, and that is why a hill saw a dark city: real arms and streets tilt, and glass gets dirty.

## Streets that glow from below (tAround in src/engine/lamps.js, tGlow in lamps.small.js)

- What pavements, walls and windows throw back and forth is kept as lumens per square metre in squares of 64 m, one map for the street lamps and one for shops, signs and lamps at doors, and spread to the neighbouring squares.
- The fourth number of a square is the height of its streets. The light is strongest at the feet of the houses and falls to a fifth forty metres up (canyon() in lamps.table.js), so roofs and tops of towers stay blue while the streets between them glow.

## Shine on asphalt

- Asphalt is dull from above and shines when one looks along it. streak() in lamps.table.js narrows the shine there to what was measured on real roads (class R3 of the lighting engineers): right within a factor of 1.3 over thirty directions, before 1.9. A lamp or a sign now comes back as a streak towards the eye, two to three times as bright in its middle as before and darker beside it. Pavements of concrete keep their dull look.

## Cars

- Around the camera every car drives by itself and has its own lamps (src/world/things/headlights.js): discs for what is seen, cones for what is lit. From 120 m on only the end that faces the camera has lamps, one on each side.
- Beyond 1,100 m, or nearer where the streets are full, points take over (src/world/things/night/streams.js): 32,457 cars on 2,431 lanes at the busiest hour, 19,000 at nine in the evening. They keep to the lanes of the near cars, slow down and brake in waves as at red lights, and are worked out on the graphics card from the time of day alone.
- The table comes from a helper in about a second (streams.job.js, 2 MB in memory, no file).

## Traffic lights (src/world/things/signals.js)

- 7,923 heads. By night a lens that is smaller than a pixel (from some 300 to 800 m on) becomes a point with the candelas of a real LED signal: 365 red, 475 green, 910 yellow along its street, a twentieth of that for somebody who looks down on it. They are seen to 9 km, by day to 2.6 km as before. Near by a lens stays at a quarter of its real brightness, because the picture is exposed for the street.

## Shop windows, signs, lanterns, lamps at doors (src/engine/lamps.small*.js, src/world/things/night/small*.js)

- 146,163 small lights by rule from the numbers that draw the houses: 29,588 show windows and lobbies (130 cd for every metre of front and two metres of height, up to three and a half times that behind tall glass, lobbies 1.6 times as much, in the white of that shop; a front wider than 12.5 m has several), 11,920 lit boxes, 5,540 signs across the pavement, 2,839 rows of lamps over a board, neon, the word OPEN, 38 strings of lanterns, 88,404 lamps beside garage doors, at front and back doors and over 80 of 100 doors on roofs.
- The houses around Lombard and Hyde Street, where the page begins, have records of their own (buildings.bin) and few garages. There 1,364 front doors have a lamp, under the ceiling of the porch or beside the door: src/world/things/night/porches.js, made by porches.mjs in fifteen seconds from the houses as they are drawn, because that is too slow for the page. 9 KB, read at dusk. Elsewhere front doors stay without: the same for the whole city would be some hundred thousand lamps and a file of about 500 KB.
- A window or a sign is a line of light: its pool on the pavement is as long as the shop is wide. What it throws is as strong as what it shows: 150 cd/m² for a lit box, coloured by its plastic.
- Shops go dark one by one after closing time as their windows do; the lamp at the door goes out in half of the houses towards midnight; signs stay.
- Every square of 16 m has a list of those that reach it, so all of them are lit at any distance. 10 MB in memory and on the card, made by a helper in four seconds when the sun is lower than 3.5 degrees. A film and a still picture wait for it (engine.baking).
- `engine.lamps.small.near`: at most eight that are strongest at the lens, for surfaces that are lit one by one: `{ at, dir, cd, size, reach }`, candelas as they burn now, dir of length 0 for all sides.
- They cast no shadows. What stands close together is darkened by the ambient occlusion.

## Red lamps on roofs (src/world/things/floods.js, places from night/small.job.js)

- Two steady red ones of 65 cd at the edge of the highest roof of everything from 95 m on and of 35 to 90 percent of the houses from 61 m on; a slow flash of 2,000 cd from 150 m on, or where a hill lifts a tower as high. The Golden Gate Bridge has its own (assets/landmarks/bridge).

## What it costs

- Measured at 2560 by 1440, 146 m up with the whole city in view (film, 45.5 s): street lamps 0.08 ms, small lights 0.06 ms, the points of both 0.06 ms, cars from afar 0.01 ms. Together 0.2 ms of a picture of 9.7 ms.
- On the main thread 0.04 ms for 1,100 cars around the camera and next to nothing for the rest. The loop over the cars asks first whether a car is too far or out of the picture and makes nothing new in memory; before that it took 0.3 ms.

## Checks

`node tools/nighttest.mjs`, seconds, without a browser.

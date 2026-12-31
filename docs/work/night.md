# The lights of the city after dark

What gives light at night, from where it comes, how strong it is and what it costs. Numbers are those of life: candelas, lumens, lux. The page turns them into its own unit with one factor (LUX in src/engine/sky.js), so lamps, windows, signs and sky stand to each other as in a photograph.

## Rules

- Everything follows from the clock of the city and from numbers of its own. No dice while the page runs: the film asks for moments in any order.
- By day nothing of it runs. A helper starts when the sun is lower than 3.5 degrees; until then neither files are read nor memory taken.
- A lamp that is smaller than a pixel keeps its candelas: it is drawn 0.85 pixels wide and dimmer in the same measure. So nothing shimmers and nothing gets brighter by going away.
- Haze and fog dim a light as they dim everything else. Houses and hills hide it, because it is tested against the depth of the picture.

## Street lamps (src/engine/lamps*.js, src/world/things/lamps*.js)

- 54,368 lamps, all of them drawn and all of them light what stands around them within 38 m, near or far. 58 percent white LED of 3000 K, 33 percent 4000 K on wooden poles, 5 percent 2700 K in historic glass, 2 percent old orange sodium.
- Each has a light cell of its own and comes on between 2.4 and 4.4 degrees of sun below the horizon, some twelve minutes in all.
- An LED lamp of 9,500 lumens sends 1,900 cd onto its street, 120 cd level and 30 cd upwards. The last two used to be nothing, and that is why a hill saw a dark city: real arms and streets tilt, and glass gets dirty.

## Cars

- Around the camera every car drives by itself and has its own lamps (src/world/things/headlights.js): discs for what is seen, cones for what is lit. From 120 m on only the end that faces the camera has lamps, one on each side.
- Beyond 1,100 m, or nearer where the streets are full, points take over (src/world/things/night/streams.js): 32,457 cars on 2,431 lanes at the busiest hour, 19,000 at nine in the evening. They keep to the lanes of the near cars, slow down and brake in waves as at red lights, and are worked out on the graphics card from the time of day alone.
- The table comes from a helper in about a second (streams.job.js, 2 MB in memory, no file).

## Checks

`node tools/nighttest.mjs`, seconds, without a browser.

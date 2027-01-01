# The lights of the city after dark

What gives light at night, from where it comes, how strong it is and what it costs. Numbers are those of life: candelas, lumens, lux. The page turns them into its own unit with one factor (LUX in src/engine/sky.js), so lamps, windows, signs and sky stand to each other as in a photograph.

## Rules

- Everything follows from the clock of the city and from numbers of its own. No dice while the page runs: the film asks for moments in any order.
- By day nothing of it runs. A helper starts when the sun is lower than 3.5 degrees; until then neither files are read nor memory taken.
- A lamp that is smaller than a pixel keeps its candelas: it is drawn 0.85 pixels wide and dimmer in the same measure. So nothing shimmers and nothing gets brighter by going away.
- Haze and fog dim a light as they dim everything else, by its distance along the line of sight, not along the axis of the lens. Houses and hills hide it, because it is tested against the depth of the picture.

## Street lamps (src/engine/lamps*.js, src/world/things/lamps*.js)

- 60,500 lamps, all of them drawn and all of them light what stands around them within 38 m, near or far. 55 percent white LED of 3000 K, 38 percent 4000 K on wooden poles and parking lots, 4 percent 2700 K in historic glass, 3 percent old orange sodium. Their numbers have 16 bits: there is room for 65,535.
- Each has a light cell of its own and comes on between 2.4 and 4.4 degrees of sun below the horizon, some twelve minutes in all. At the end of June that is from 20.75 to 20.95 h: before that the city from above is grey, the best light is around 21.1 h.
- Some are not in the city's list and were added by src/world/things/night/parks.mjs (twelve seconds), which writes parks.js beside it, 13 KB compressed. It comes with the other things of the city, because posts stand there by day too.
  - 2,050 along the paths of 136 parks and squares: 180 places from the open map, the others by rule, one every 22 m beside a path, in the small squares downtown every 13 m. Wild hills stay dark. They are acorns on posts of 4.2 m with 8,500 lumens, 75 watts of LED (the city's own list has 60 watts of LED or 100 of sodium in most acorns), and with light to all sides: a lawn gets 20 lux at 4 m, 5 at 8 m, trunks 25 at 6 m, and crowns above them are lit from below.
  - 2,771 wooden poles carry a lamp although the list knows none there, and 1,278 posts stand at a curb, their arm over the road: in streets that were darker than the rest of the city, with no lamp within 30 m of the pole or 42 m of the road. Only where a road lies on the ground and has a sidewalk; roads through parks and the Presidio stay dark.
- An LED lamp of 9,500 lumens sends 1,900 cd onto its street, 120 cd level and 30 cd upwards. The last two used to be nothing, and that is why a hill saw a dark city: real arms and streets tilt, and glass gets dirty.

## Lamps in the fog (src/engine/lamps.halo.js)

- The fog bank knew how much light a whole neighbourhood gives it, but a single lamp in it was a bare point. Now the drops around a lamp catch its light: it stands in a ball of glow nine metres wide to each side, brightest close to the lamp because most of the light goes straight on, and under a hood it is a cone that reaches down to the street. Seen above all on the Golden Gate Bridge, at Fort Point and Lands End, where the fog lies on the ground at night.
- Along a line of sight six places are asked how many candelas the lamp sends there (the same spread() as on the street), how much of that the fog sends on and how much it swallows. It is a true sum of the light, not a painted ring: nighttest.mjs compares it with four thousand places. Houses, posts and cars in front cut it off.
- The 64 nearest lamps within 120 m have it, fading out towards that distance. It is loaded and built at dusk with the other lights, so a still picture or a film that begins in the fog has it at once; away from the fog one look at its map is all it costs.

## Streets that glow from below (tAround in src/engine/lamps.js, tGlow in lamps.small.js)

- What pavements, walls and windows throw back and forth is kept as lumens per square metre in squares of 64 m, one map for the street lamps and one for shops, signs and lamps at doors, and spread to the neighbouring squares.
- The fourth number of a square is the height of its streets. The light is strongest at the feet of the houses and falls to a fifth forty metres up (canyon() in lamps.table.js), so roofs and tops of towers stay blue while the streets between them glow.

## Shine on asphalt

- Asphalt is dull from above and shines when one looks along it. streak() in lamps.table.js narrows the shine there to what was measured on real roads (class R3 of the lighting engineers): right within a factor of 1.3 over thirty directions, before 1.9. A lamp or a sign now comes back as a streak towards the eye, two to three times as bright in its middle as before and darker beside it. Pavements of concrete keep their dull look.

## Cars

- Around the camera every car drives by itself and has its own lamps (src/world/things/headlights.js): discs for what is seen, cones for what is lit. From 120 m on only the end that faces the camera has lamps, one on each side.
- Two dipped headlamps give the road 50 lux three metres ahead, 14 at ten and 5 at eighteen. Up to 140 m from the camera a car lights everything that stands before it. From there to 640 m the pool on the road stays, 28 m long and in a hull as flat as itself, because from above a street shows more of those pools than of the lamps: a car driving away was two dim red points until then.
- Beyond 1,100 m, or nearer where the streets are full, points take over (src/world/things/night/streams.js): 32,457 cars on 2,431 lanes at the busiest hour, 19,000 at nine in the evening. They keep to the lanes of the near cars, slow down and brake in waves as at red lights, and are worked out on the graphics card from the time of day alone.
- The table comes from a helper in about a second (streams.job.js, 2 MB in memory, no file).

## Traffic lights (src/world/things/signals.js)

- 7,923 heads. By night a lens that is smaller than a pixel (from some 300 to 800 m on) becomes a point with the candelas of a real LED signal: 365 red, 475 green, 910 yellow along its street, a twentieth of that for somebody who looks down on it. They are seen to 9 km, by day to 2.6 km as before. Near by a lens stays at a quarter of its real brightness, because the picture is exposed for the street.

## Shop windows, signs, lanterns, lamps at doors (src/engine/lamps.small*.js, src/world/things/night/small*.js)

- 171,464 small lights, nearly all of them by rule from the numbers that draw the houses: 30,087 show windows and lobbies (100 cd for every metre of front and two metres of height, up to three and a half times that behind tall glass, lobbies 1.6 times as much, in the white of that shop; a front wider than 12.5 m has several), 10,679 lit boxes, 1,597 lit awnings, 5,600 signs across the pavement, 2,839 rows of lamps over a board, neon (70 cd for some eight metres of tube), the word OPEN, 44 strings of lanterns, 111,773 lamps beside garage doors, at front and back doors and over 80 of 100 doors on roofs.
- One house in four has neither a shop nor a lobby nor a garage, above all the blocks of flats in the Tenderloin, on Nob Hill, in North Beach and in the Mission. Their front doors give light, 27,207 of them: at nearly every door that ten or more households share, at 7 of 10 for two or three, at every second for one. Around Lombard and Hyde Street, where the page begins, houses have records of their own (buildings.bin) and every door is asked, garage or not: 1,344 lamps. The light comes from the lamp that the house itself draws under the ceiling of its porch, close to the eye (entry() in src/world/buildings/parts.js).
- The lamps beside garages and at back doors are placed by rule, and one in four hung on a window, over an edge or in the air. src/world/things/night/porches.mjs builds every such house in full and looks what stands behind the plate of the lamp: of 73,796 lamps 16,405 now hang up to 1.2 m aside or where the wall really is, and 4,245 without a wall are left out. It also reads the places of the lamps in the porches. That takes four helpers a minute and a half, too long for the page, so porches.js beside it holds the answers: 280 KB, 151 KB compressed, read by the helper at dusk. nighttest.mjs looks for some of them at the doors, asks some houses for their walls and says when the list has to be made again.
- 84 houses are built by hand (Columbus Avenue, Broadway, Stockton Street, the bazaars of Grant Avenue, the crooked block of Lombard Street) and follow none of these rules. byhand.mjs builds each of them at full detail and reads the light off every surface that shines: boards, neon tubes, letters, lanterns, lamps in the ceiling of an entrance, panes of a shop. What touches belongs together, and one group gives one light with the candelas of its area: 752 in byhand.js, 17 KB. nighttest.mjs builds two of the houses again and says when the file has to be made again.
- The lit poster at the end of each of the 780 bus shelters shines to both sides, 200 to 400 cd.
- A window or a sign is a line of light: its pool on the pavement is as long as the shop is wide. A lit box sends out 330 cd/m², coloured by its plastic, as boxes in life do; its face is drawn with 150, because a picture set for the street burns it out even so. An awning is dark on top: its light goes ahead into the street and down on the pavement, not up along the wall. The strengths stand in lamps.small.table.js (PER_METRE, BOXED), one place for the rules, the houses built by hand and the waterfront.
- In Grant Avenue signs and windows now give about the same: 9 lux and 7 on average from wall to wall, lamps 7, everything thrown about 2.5. Before it was 3, 9, 7 and 2, and the pavement was grey. The brick wall of house 11669 gets 65 lux of red at 3 m, 27 at 6 m, 13 at 10 m.
- Shops go dark one by one after closing time as their windows do; the lamp at the door goes out in half of the houses towards midnight; signs stay.
- Every square of 16 m has a list of those that reach it, at most 85, so all of them are lit at any distance; a window or a lamp at a wall is left out of the squares behind that wall. Behind each number in a list stands which part of the square that light reaches, from and to in eighths, so a spot in Grant Avenue has 65 in its list and reads 38. 11 MB in memory and on the card, made by a helper in four to five seconds when the sun is lower than 3.5 degrees. A film and a still picture wait for it (engine.baking).
- `engine.lamps.small.near`: at most eight that are strongest at the lens, for surfaces that are lit one by one: `{ at, dir, cd, size, reach }`, candelas as they burn now, dir of length 0 for all sides.
- They cast no shadows. What stands close together is darkened by the ambient occlusion.
- Within 26 m of the camera the lamp beside a garage or at a back door is a thing (night/fixtures.js): an opal globe of 20 cm under a cap of metal on an arm at the wall, in black iron, bronze, white enamel or brass. The nearest 128 at once, all in one call, only after dark. From 21 to 26 m its shine passes over into the point of light that stands for it from afar. The wall it hangs at lies behind it and is the brightest of all: 100 lux at 30 cm, 16 at 60 cm.

## The northern waterfront (src/world/things/night/wharf.*, src/world/assets/waterfront/material.js)

- It is built by hand and has no records, so nothing there shone: neither panes nor lamps. Now its windows go by the rules of the houses (src/world/buildings/lights.js): three windows side by side are one shop, four one restaurant, each with its own hour of closing; sheds, ferries and the museum have mostly gone home; in the garages the lamps burn all night. At nine in the evening 63 of 100 panes of its shops are lit and 31 of its rooms, in the streets behind it 73 and 29. By day nothing.
- wharf.mjs reads the light off the same models in a second and writes wharf.js, 8 KB: 63 lamps on quays and piers (acorns of 4,200 lumens, on high posts LED heads of 6,500), 207 show windows, 45 lamps over the doors of the sheds, the two lights at the mouth of the harbour. A window and its pool on the quay go on and off together, because the generator counts the number of a shop with the very line of the shader. nighttest.mjs says when the file has to be made again.

## Ships in the bay (src/world/things/night/boats.js)

- Every ship under way shows what the rules at sea ask for: white at the mast over the bow, green to starboard, red to port, white astern, a yacht under sail all in one lamp at the top of its mast. So the colours tell which way it is going. Candelas about twice the least that is asked for: 90 at a mast (190 on the container ship), 9 at the sides (24). From three kilometres that is one pixel of 1 to 11 cd/m² on black water. The two lights at the mouth of the harbour flash every four seconds.

## Lamps mirrored in the bay (standing() in src/engine/sea.js, src/engine/columns.js, lamps on the quay in night/quays.js)

- The last picture is averaged over blocks of 2 by 8 pixels with the distance of its light (columns.js), and every pixel of water adds up what its waves mirror of it (sea.js). By day neither is asked for.
- Three faults made the bay an even blue sheet at night. A lamp that stands before water, on a bridge, a ship or a low shore seen from above, was left out as water. The strip in which a pixel looks for lamps was as wide at the foot of a lamp as far away from it, so every streak was spread thin over ten times its width. And lamps were taken from the smoothed picture, in which small bright points lose half to two thirds of their light; now from the raw one.
- How wide a streak is: a wave that leans sideways by b moves the mirrored lamp by b (sin of the view + sin of the lamp) D / (D + d), D from the water to the lamp, d from the eye to the water. So a streak begins as a thin bright thread at the quay and widens towards the viewer. nighttest.mjs holds that against rays thrown back one by one: right to 4 percent.
- Seven flood lamps of 8,000 to 21,000 cd hang on lamp posts that stand on the shore of Treasure Island anyway. On every far shore a few lights outshine all others, and only under those a streak is long.

## Lamps on the piers (src/world/things/night/piers.mjs, piers.js)

- The city's list ends at the quay, so the piers lay black in the bay. Pier 7 is known from photographs: two rows of acorn lamps thirty feet (9.14 m) apart at its railings, pairs of benches half way between them, more lamps on the platform in the middle and around the head. The benches are in our data, and the 54 lamps stand where they ask for them.
- Everything else is a rule, not a record: a flood lamp of 700 to 1,500 cd over the apron every 21 m along the walls of the sheds that look at the water, 6 m above the deck, one in three sheds still with orange sodium and one lamp in eight broken, round the Ferry Building softer and all of 3000 K (201 lamps); on open decks a post at the edge every 30 m where no wall and no other lamp is near (130); in the railing of Pier 14 small warm lights every 5 m (77). They burn all night.
- Benches: of the 3,112 benches of the city 1,676 had no lamp within 22 m. On squares and quays of the eastern half one lamp now stands at the end of a bench for every 28 m of them, never on a road, in a trunk or against another thing (182 lamps, the acorn of the Embarcadero). The large parks in the west stay as dark as they are.
- piers.mjs makes them anew from the outlines of the decks (data/work/piers.json) and of the houses on them in nine seconds; nighttest.mjs says when that is needed.

## Crowns lit from below (src/world/things/floods.js, places in night/uplights.js)

- In the squares downtown 80 tall trees beside a path, one in every 19 m, have a lamp in the ground at their foot: 23 to 53 lux half way up, next to nothing at the top. These lamps are not in the city's list, they are a rule of ours, because a lawn with trees was a black hole in the flight over the park before the Ferry Building. parks.mjs writes the places together with the lamps along the paths.
- From the post of one park lamp there a spotlight shines on the branch where the parrots sleep (ROOST in night/small.js): 50 lux of 2700 K from behind on the left, seven metres around the branch, for the last picture of the film and for whoever flies up to them.

## Red lamps on roofs (src/world/things/floods.js, places from night/small.job.js)

- Two steady red ones of 65 cd at the edge of the highest roof of everything from 95 m on and of 35 to 90 percent of the houses from 61 m on; a slow flash of 2,000 cd from 150 m on, or where a hill lifts a tower as high. The Golden Gate Bridge has its own (assets/landmarks/bridge).

## What it costs

- Measured at 2560 by 1440, 146 m up with the whole city in view (film, 45.5 s): street lamps 0.08 ms, small lights 0.06 ms, the points of both 0.06 ms, cars from afar 0.01 ms. Together 0.2 ms of a picture of 9.7 ms. Cars near by, 52 of them with a pool on the road, and the lamps of landmarks add 0.06 ms when the lens looks down from there.
- At a height of 200 m over Chinatown, looking west at 21.1 h: street lamps 0.13 ms, small lights 0.16 ms, points of the street lamps, shore lights and beams 0.14 ms. Together 0.43 ms; the points of the small lights and the cars from afar were left out by mistake, from 146 m they took less than 0.07 ms.
- In Grant Avenue at eye height, with some fifty signs and windows around: small lights 1.66 ms, street lamps 0.52 ms, headlamps and beams 0.14 ms. So a street full of signs costs twice the millisecond that holds for the whole city from above. That a spot reads 38 of the 65 lights in its list and skips the others saves nothing there: 1.66 ms with and without, and the same picture to the last bit. Whoever wants it cheaper has to make the lists shorter.
- The water at night, from the Embarcadero with half the picture full of it: 1.1 to 1.4 ms, before the change of its mirror 2.2 ms. columns 0.05 to 0.1 ms, as before. While the lens glides sideways the water changes from picture to picture as much as it did (37 percent against 36).
- The glow of twelve lamps in the fog on the Golden Gate Bridge: 0.04 ms.
- On the main thread: 0.11 to 0.19 ms for all lamps of cars, ships and landmarks together with 530 cars around (0.46 before), 0.06 ms for street lamps and small lights. The glow in the fog looks through the lamps of its quarter every six metres (0.02 ms) and through those of the whole city every 250 m (0.4 ms).
- Not settled: whether lights far away twinkle while the lens withdraws fast. At 8 m a picture the light in five by five points around a lamp changes by a tenth from one picture to the next at 250 to 600 m and by a quarter to two fifths beyond that, but windows wander in and out of such a square, so the number says little. It has to be looked at in motion.

## Before a release

- The list of shaders for a first visit (public/world/shaders.bin, tools/shaders.mjs) has to be recorded again. Changed since the last one: light-sky, light-water, light-people, light-solid (all four carry the text of sea.js), lamps, beams, shore-lights, things-wire. Not in it yet: columns, small-lamps, small-points, far-traffic, door-lamps, lamp-halos. Until then a browser builds them when they are first needed, those of the night at dusk.

## Open

- A lamp burns in the porch of every house near by, but only the share of doors named above throws light. The material of the houses (LAMP in src/world/buildings/material.js) would have to let as many burn.
- From 1 to 3 km whole blocks look like checkerboards: the painted windows are all equally large and bright there and denser than close by.
- Shops are lit with some 26 lux inside; in life it is 300 and more, and from the street one sees goods, not only light.
- Traffic lights do not colour the asphalt below them. Parked cars throw no shadow in the light of a shop.
- Fog over the city is not lit from below, only the air round each street lamp glows. The strings of lamps over roof gardens shine through fog.
- The mouths of the tunnels at the Presidio burn out white at dusk.
- The brick wall of house 11669 has red light below and is still dark at the height of the lens at 49 s, about 9 lux.

## Checks

`node tools/nighttest.mjs`, seconds, without a browser.

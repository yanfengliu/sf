# The showcase film: one minute of San Francisco

Ten calm shots, exactly 60.0 seconds, 3840x2160, 60 pictures a second, cut to the bars of an upbeat song. Every shot is a film file of its own in `films/minute/`. `node tools/film/minute.mjs` makes, prints, checks and lists them, and `tools/filmtest.mjs` keeps the rules below. How films work is in [film.md](film.md), song and sounds are in [sound.md](sound.md), the light worked out with rays is in [rays.md](rays.md).

## What the owner asked for

- 30 December 2026: "a 1 min video showcasing the city, with extraordinary details in every single frame", passing through cars and people's homes.
- On the way: "the camera movement to be smooth. We should give people time to comprehend what is happening." "Just a normal speed video, no birds, just the camera flying through the city." No zoom, no slow motion, no laugh. "When going through the trolley it should be confident and straightforward." "It is a good idea to start inside an apartment and moving out to the city, but the actions inside the apartment seem suddenly triggered when the camera is close." "For that particular apartment, make chinese people live in it." "The cloth physics need to be perfect." "grandma shouldnt be aware of the camera." "All the buildings visible in the final video have extremely high quality realism and visual presentation."
- 1 January 2027: "dont fly over chinatown. Pick something else." "Legion of honor, de young, palace of fine arts fountain, SF zoo, downtown highrise, seaside park, etc." "The film should be strictly 1 min, and the camera flight path should always be smooth and stable." "4k rendering this time." "Need ray tracing." "Also fix texture everywhere and make it look realistic." "The video should be paired with a song and synced to its beats and pockets if possible, without looking jerky." "Song should be upbeat."

The places lie up to ten kilometres apart, so one unbroken flight cannot reach them all calmly within a minute. Hence ten shots with clean cuts.

## Ten shots

| | Bars | Seconds | Shot | Time of day |
| --- | --- | --- | --- | --- |
| 1 | 1 to 8 | 0 to 15 | in through the open window of a flat on Lombard Street, living room, hall, kitchen, out of its window at 11.25 (bar 7, where the beat comes in) and slowly up out of the yard to the roofs | 16:42 |
| 2 | 9 to 11 | 15 to 20.625 | straight through the cable car at Hyde and Lombard, the crooked street below | 15:42 |
| 3 | 12, 13 | 20.625 to 24.375 | a climb beside the Transamerica Pyramid, the bay and its bridge behind it | 18:09 |
| 4 | 14 to 16 | 24.375 to 30 | low along an ordinary street of wooden Victorians, Steiner Street, towards the Painted Ladies | 16:06 |
| 5 | 17 to 19 | 30 to 35.625 | San Francisco Zoo, the giraffes | 16:48 |
| 6 | 20, 21 | 35.625 to 39.375 | de Young Museum from the Music Concourse, a school class on its steps | 10:36 |
| 7 | 22 to 24 | 39.375 to 45 | the coast at Lands End, the ruins of the Sutro Baths; a wave breaks on the first beat of bar 23, where the whole band comes back | 17:42 |
| 8 | 25 to 27 | 45 to 50.625 | Palace of Fine Arts, low over the lagoon past the fountain | 9:12 |
| 9 | 28, 29 | 50.625 to 54.375 | Legion of Honor, into the court with The Thinker | 17:15 |
| 10 | 30 to 32 | 54.375 to 60 | the Golden Gate Bridge out of a sea of fog at sunset, with the credit line | 18:41 |

All of it is Friday, 25 September 2026, the day of the Mid-Autumn Festival. Each place has the hour that suits it, so the clock jumps at the cuts.

## Rules for every shot

- One even movement and one lens that never changes. It turns by at most 8 degrees a second, never leans, and is pushed or held back so gently that nobody feels it (`LIMIT` in `tools/film/minute.mjs`).
- The city's own speed. Nothing begins when the lens arrives: whoever does something was busy before the cut and goes on after it. Nobody looks at the lens.
- 128 beats a minute, four to the bar: a beat is 0.46875 s, a bar 1.875 s, the film 32 bars. Every cut falls on the first beat of a bar. The camera never moves to the beat. What falls on beats or into the pockets between them are things that would happen anyway: a brick that is laid, the bell of the cable car, a wave, a giraffe that lifts its head, a gust in the fountain, lamps that come on.
- Every file has half a second before the used part and half a second or more after it, so that no movement begins or ends in the picture.
- Nothing is a film set: every house, tree, wall and animal stays in the city for every visitor. Only some of the people belong to the film.
- Nobody of the city is seen twice, and nobody stands in the way of the lens (`kind: 'free'` in the cast).

## How a shot is printed

`PRINT` in `tools/film/minute.mjs` holds brightness and contrast of every shot. Out of doors a shot is exposed for a grey card held into the sun and not for what happens to be in the picture, so that walls in the sun keep their colour. The flat is exposed from room to room as the eye gets used to it, by half a stop from the living room to the kitchen. The Palace and the bridge stand against the light and are metered as a camera would.

## Frames things agree on

- **The flat** is house 77 (lot 0500020A, three floors up over Lombard Street). In through the living-room window with its middle at (-293.13, 47.29, -62.91), 0.85 by 0.74 m clear; out through the kitchen window with its middle at (-281.41, 47.20, -70.45), lower sash up, 0.71 by 0.64 m clear. The way is in `tools/film/minute/home.mjs`, who is at home in `tools/film/family.mjs`.
- **The Powell car**: origin at half length on top of the rails, -z ahead. The camera crosses on `THROUGH.west` of `src/world/assets/cars/through.js`; least air 20 cm at the middle posts, 37 cm to the lever's knob. The car rolls to its stop at a quarter of the lens's pace, and the lens keeps one line, one height and 4.25 m/s (`tools/film/minute/cable.mjs`).
- **The gap in the crown** behind the house (`kind: 'gap'`): no leaf comes nearer to the lens than 2.2 m while it rises out of the yard.
- The other eight ways are proposals of whoever built the place, taken in with `minute.mjs take`.

## How it is recorded

1. `node tools/film/minute.mjs check`, then a round of stills of all ten shots at full size.
2. A draft of the whole minute with the song goes to the owner.
3. The final recording from a frozen copy of the city, so that no change of the code falls into it: every shot by itself, its light measured first, 3840x2160, 60 pictures a second.
4. `tools/film/join.mjs` joins the ten pieces picture by picture, `tools/film/sound.mjs` adds song and sounds.

## Versions before this one

"As the Parrot Flies", one take through one day with slow motion, macro and long lenses (30 and 31 December), a calmer cut of it, and one unbroken flight at normal speed, first 60 seconds, then three and a half minutes long (1 January). The owner turned them down or asked for something else; what was good in them, the flat and the cable car, lives on in shots 1 and 2. Their plans and tools are in Git up to commit 613f467e.

## For the owner to decide

- Protected works of art in the city (Cupid's Span, the murals, Goldsworthy's Spire, the figures of Yoda and of ballplayers) are left out or stand as shapes of our own. None of them is in the film.
- Before anybody else sees the film: the credit line has to stay in, and the timetables behind the traffic are "for analysis purposes only", which needs a look first.

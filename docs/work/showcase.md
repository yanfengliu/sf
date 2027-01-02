# The showcase films

On 1 January 2027 the owner settled on two videos. The first is one unbroken flight of 70 seconds and is being made now. The second shows the places that this flight cannot reach. How films work is in [film.md](film.md), sounds are in [sound.md](sound.md), the light worked out with rays is in [rays.md](rays.md).

## What the owner asked for

- 30 December 2026: "a 1 min video showcasing the city, with extraordinary details in every single frame", passing through cars and people's homes.
- On the way: "the camera movement to be smooth. We should give people time to comprehend what is happening." "Just a normal speed video, no birds, just the camera flying through the city." No zoom, no slow motion, no laugh. "When going through the trolley it should be confident and straightforward." "It is a good idea to start inside an apartment and moving out to the city, but the actions inside the apartment seem suddenly triggered when the camera is close." "For that particular apartment, make chinese people live in it." "The cloth physics need to be perfect." "grandma shouldnt be aware of the camera." "All the buildings visible in the final video have extremely high quality realism and visual presentation."
- 1 January 2027: "dont fly over chinatown. Pick something else." "Legion of honor, de young, palace of fine arts fountain, SF zoo, downtown highrise, seaside park, etc." "The film should be strictly 1 min, and the camera flight path should always be smooth and stable." "4k rendering this time." "Need ray tracing." "Also fix texture everywhere and make it look realistic." "The video should be paired with a song and synced to its beats and pockets if possible, without looking jerky." "Song should be upbeat."
- The same day, about the first of two videos: "No it needs to be one continuous shot." "If you want to transition you should fly the camera there smoothly." "Joe Hisaishi, ask me why, from 2:13 to 3:23." "So make the video 70 seconds." "You are flying right through palace of fine arts. Camera should not collide with anything." "Ok maybe we need 2 videos, just focus on the first one for now." "Let's get the 70s video really good."

## First video: San Francisco in one breath

One shot of exactly 70.0 seconds at the city's own speed through one lens of 23 mm, on Friday, 25 September 2026, the day of the Mid-Autumn Festival. The light runs from 16:42 to 18:41, a quarter of an hour before the sun goes down. `tools/film/one.mjs` holds the whole way as rows of places and writes `films/one.json`; with `--table` it prints place, speed and turning for every second.

| Second | What one sees |
| --- | --- |
| 0 | the living room of a flat on Lombard Street, its family busy with the evening of the festival |
| 5 | hall and kitchen, where the grandmother pours tea |
| 9 | out of the raised kitchen window, through the yard with its washing, up over the roofs |
| 16 | over Russian Hill |
| 24 | straight through the cable car at Hyde and Lombard Street |
| 28 | down over the crooked street |
| 32 | one wide curve over North Beach, with Coit Tower, the Pyramid and the bay |
| 37 | the wharf and Alcatraz |
| 44 | high along the waterfront into the evening sun |
| 52 | the lagoon of the Palace of Fine Arts, then through the open arches of its rotunda at 55, the low sun in the middle of the last arch |
| 60 | up over Crissy Field and out over the bay, the bridge in the middle of the picture from now on |
| 66 | gliding out 1,250 metres in front of the bridge, lower and slower, until the sun stands exactly behind the middle of its span |

- The speed follows from what is near: so many times as many metres a second as there are metres to the nearest thing, but never more than 1.9 times the height above the city, over open water a quarter more. It gathers and loses speed evenly. The camera turns by at most 15 degrees a second and only once each way.
- Nothing is touched. `node tools/film/look.mjs room films/one.json` flies the way and measures at every moment what is nearest in all directions. Narrowest are the kitchen window (66 by 54 cm, the lens passes through its middle) and the cable car. No version goes out before that check is clean.
- `node tools/film/flow.mjs film.mp4` goes through a finished recording and names every jump, flash and every wavering of the brightness.
- The lens keeps out of the fog. In the first rough version it flew through its wisps, and the whole picture flickered.
- The last picture is true to the day: on 25 September the sun goes down at 267 degrees, and seen from the bay at right angles to the bridge that is the middle of its span. The lens ends on the line from there (the last row of `ROWS`, kept by a test), so the hour of the end and its place belong together.
- The evening keeps its gold also while the lens looks to the side (`grade.gold`), and bright gold burns out through cream to white (`uSpill` in the renderer); before, the path of the sun on the water was lemon yellow. Land and sea fade into the colours of the sky behind them (`fade` in `src/engine/sky.js`), and `grade.blaze` makes the low sun the brightest thing in the picture.
- Rays are worth their time in the flat: half in the living room, whole in the kitchen. In the rotunda they make the picture worse.
- The music is the owner's own copy of a recording. It lies beside the project and never goes into Git, and a film with it may be shown in public only with a licence. The credit "© OpenStreetMap contributors" stands near the end.

A rough version takes six minutes from a closed page: `record({ quick: true })`, 960x540, 30 pictures a second, one moment a picture. Let nobody else use that page meanwhile, and count the pictures of the file: a recording whose film is taken out of the page hands over what it has. Or watch it live with `?film=one&level=prototype&play=1`, which starts by itself as soon as the rooms are there, two to three minutes after the page is opened.

`node tools/film/sound/song.mjs <recording> 2:13 3:23 film.mp4 film-with-music.mp4` puts the piece of the owner's recording under it.

### What is left before the last recording

Somebody who had not built it looked at 33 pictures in 4K on 2 January 2027. They were printed without the film's `grade`, because a recording that measured its own light forgot it (mended since); the grade was then chosen anew beside them: contrast 1, colour 1.04, cool 1, steady .25. Mended since: plaster instead of boards on the towers, the yellow haze and the pale sun of the last ten seconds, the mustard walls of the flat, the blank wharf sign, vents in a roof light, a lawn like a tartan, black stripes on the urns, and the house across the yard is salmon now: in cream its panes, curtains and wall were one bright sheet. Left, the worst first (seconds of the film):

| Second | What gives it away |
|---|---|
| 7.2 to 8.0 | Grandmother's hair is a cap with a hard edge; her cheek is still orange in the lamplight, more light from the window on her face would help (her skin is no longer a dull red) |
| 21 to 32 | Far houses on the hill under Coit Tower are cream boxes, many sunny walls show no window |
| 25.4 | The brackets of the red-brown house end in steps, its stairs lead to a board without a door; a window of the grey house beside it shows the sunny city like a hole |
| 9.2 to 12.6 | The wall opposite wants an open window, plants, somebody looking out; white washing turns from bluish to yellowish green in the half second in which the rays fade out (8.95 to 9.65): the shade of the yard without rays is too warm |
| 35.0 | The court in the big grey roof has no windows and a black floor |
| 41 to 48 | Bright edges of parapets run in little teeth, also with 32 moments a picture |
| 53.4 | The bases of the columns are soft; the arch frames a blank wall with three shut doors (55.2) |
| 58.6 | The white line of the ramp wobbles and forks, green signs carry no letters |
| 59.4 | The mud flats have shores like cut with a knife |
| 61.5 | The lower half is empty dark water: turn to the sun and its track earlier |
| 23.6 | The driver's hands in the cable car look like wood, a child's head like a pink ball |

Smaller: the armchair's shade is nearly black (0.3), the daughter's hair is a moulded cap (5.6), the man in the old photograph has no face (4.2), a thick branch ends in a stump (9.2), zigzag flakes on a footpath (14.2), a couple stands there twice (21.4) and the woman with the white scarf again at 27.4.

## Second video, later: places one flight cannot reach

Zoo, de Young, Legion of Honor and a downtown high-rise lie up to ten kilometres apart, so they need cuts. Ten calm shots of exactly 60.0 seconds were planned, built and tried for that before the owner asked for one unbroken flight. Every shot is a film file of its own in `films/minute/`. `node tools/film/minute.mjs` makes, prints, checks and lists them, and `tools/filmtest.mjs` keeps the rules below. The first two and the eighth have their place in the first video now.

### Ten shots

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

### Rules for every shot

- One even movement and one lens that never changes. It turns by at most 8 degrees a second, never leans, and is pushed or held back so gently that nobody feels it (`LIMIT` in `tools/film/minute.mjs`).
- The city's own speed. Nothing begins when the lens arrives: whoever does something was busy before the cut and goes on after it. Nobody looks at the lens.
- 128 beats a minute, four to the bar: a beat is 0.46875 s, a bar 1.875 s, the film 32 bars. Every cut falls on the first beat of a bar. The camera never moves to the beat. What falls on beats or into the pockets between them are things that would happen anyway: a brick that is laid, the bell of the cable car, a wave, a giraffe that lifts its head, a gust in the fountain, lamps that come on.
- Every file has half a second before the used part and half a second or more after it, so that no movement begins or ends in the picture.
- Nothing is a film set: every house, tree, wall and animal stays in the city for every visitor. Only some of the people belong to the film.
- Nobody of the city is seen twice, and nobody stands in the way of the lens (`kind: 'free'` in the cast).

### How a shot is printed

`PRINT` in `tools/film/minute.mjs` holds brightness and contrast of every shot. Out of doors a shot is exposed for a grey card held into the sun and not for what happens to be in the picture, so that walls in the sun keep their colour. The flat is exposed from room to room as the eye gets used to it, by half a stop from the living room to the kitchen. The Palace and the bridge stand against the light and are metered as a camera would.

### Frames things agree on

- **The flat** is house 77 (lot 0500020A, three floors up over Lombard Street). In through the living-room window with its middle at (-293.13, 47.29, -62.91), 0.85 by 0.74 m clear; out through the kitchen window with its middle at (-281.41, 47.20, -70.45), lower sash up, 0.71 by 0.64 m clear. The way is in `tools/film/minute/home.mjs`, who is at home in `tools/film/family.mjs`.
- **The Powell car**: origin at half length on top of the rails, -z ahead. The camera crosses on `THROUGH.west` of `src/world/assets/cars/through.js`; least air 20 cm at the middle posts, 37 cm to the lever's knob. The car rolls to its stop at a quarter of the lens's pace, and the lens keeps one line, one height and 4.25 m/s (`tools/film/minute/cable.mjs`).
- **The gap in the crown** behind the house (`kind: 'gap'`): no leaf comes nearer to the lens than 2.2 m while it rises out of the yard.
- The other eight ways are proposals of whoever built the place, taken in with `minute.mjs take`.

### How it is recorded

1. `node tools/film/minute.mjs check`, then a round of stills of all ten shots at full size.
2. A draft of the whole minute with the song goes to the owner.
3. The final recording from a frozen copy of the city, so that no change of the code falls into it: every shot by itself, its light measured first, 3840x2160, 60 pictures a second.
4. `tools/film/join.mjs` joins the ten pieces picture by picture, `tools/film/sound.mjs` adds song and sounds.

### Versions before this one

"As the Parrot Flies", one take through one day with slow motion, macro and long lenses (30 and 31 December), a calmer cut of it, and one unbroken flight at normal speed, first 60 seconds, then three and a half minutes long (1 January). The owner turned them down or asked for something else; what was good in them, the flat and the cable car, lives on in shots 1 and 2. Their plans and tools are in Git up to commit 613f467e.

### For the owner to decide

- Protected works of art in the city (Cupid's Span, the murals, Goldsworthy's Spire, the figures of Yoda and of ballplayers) are left out or stand as shapes of our own. None of them is in the film.
- Before anybody else sees the film: the credit line has to stay in, and the timetables behind the traffic are "for analysis purposes only", which needs a look first.

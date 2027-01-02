# The showcase film: As the Parrot Flies

One minute, one unbroken take, one day. The owner asked for it on 30 December 2026: "a 1 min video showcasing the city, with extraordinary details in every single frame. The flight path should be creative, such as passing through cars, people's homes, slow motion, zooming in and out, etc." This page is the plan. The plan file the city plays is `films/showcase.json`. It is made by `node tools/film/route.mjs`: whoever wants another way changes it there, and `tools/filmtest.mjs` sees to it that both agree. How films work is in [film.md](film.md).

## One minute, ten shots (third plan, 1 January 2027, 17:00)

On the afternoon of 1 January 2027 the owner changed the film again: "Also dont fly over chinatown. Pick something else." "Legion of honor, de young, palace of fine arts fountain, SF zoo, downtown highrise, seaside park, etc." "The film should be strictly 1 min, and the camera flight path should always be smooth and stable." "4k rendering this time." "Need ray tracing." "Also fix texture everywhere and make it look realistic." "Maintain supreme visual quality using all the tools and tricks in the gaming industry." The places lie up to ten kilometres apart, so one unbroken flight cannot reach them all calmly within a minute. The film is ten calm shots with clean cuts, exactly 60.0 seconds, 3840x2160, 60 pictures a second. Each shot is one even movement with one lens that never changes: no zoom, no slow motion, no birds, no turn faster than 8 degrees a second. One afternoon runs through it, from a quarter to five to sunset.

| | Bars | Seconds | Shot | What had to be built for it |
| --- | --- | --- | --- | --- |
| 1 | 1 to 8 | 0 to 15 | in through the open window of the flat, living room, hall, kitchen, out of its window at 11.25 (bar 7, where the beat comes in) and slowly up out of the yard to the roofs | nobody notices the lens; every surface at 3840x2160 |
| 2 | 9 to 11 | 15 to 20.625 | straight through the cable car at Hyde and Lombard, the crooked street below | windows and walls round the crossing |
| 3 | 12, 13 | 20.625 to 24.375 | close past a downtown high-rise: its front, the rooms behind the glass, the city mirrored in it | depth in its front, rooms with people, real mirror images |
| 4 | 14 to 16 | 24.375 to 30 | low along an ordinary street of wooden Victorians, Steiner Street towards the Painted Ladies | fronts, windows, street, trees, people |
| 5 | 17 to 19 | 30 to 35.625 | San Francisco Zoo, giraffes close by | all of it: the zoo did not exist |
| 6 | 20, 21 | 35.625 to 39.375 | de Young Museum and the Music Concourse in Golden Gate Park | pollarded planes, gravel, copper close by |
| 7 | 22 to 24 | 39.375 to 45 | a park by the sea: Lands End and the Sutro Baths | surf, rock, planting |
| 8 | 25 to 27 | 45 to 50.625 | Palace of Fine Arts: low over the lagoon past the fountain, the rotunda behind it | the fountain; water close by |
| 9 | 28, 29 | 50.625 to 54.375 | Legion of Honor, into the court to The Thinker | stone and bronze close by |
| 10 | 30 to 32 | 54.375 to 60 | the Golden Gate Bridge out of a sea of fog at sunset, credit line | fog at full sharpness |

The film is paired with an upbeat song (the owner: "The video should be paired with a song and synced to its beats and pockets if possible, without looking jerky." "Song should be upbeat"). 128 beats a minute, four beats to the bar: a beat is 0.46875 s, a bar 1.875 s, the film exactly 32 bars, four phrases of eight bars and 15 seconds each. Every cut falls on the first beat of a bar: shots of three bars (5.625 s) and of two bars (3.75 s). The camera itself never moves to the beat: it glides evenly. What moves to it are things that would happen anyway, set so that they fall on a beat or into the pocket between two: a wave that breaks, a brick that is laid, the bell of the cable car, a giraffe that lifts its head, a gust in the fountain, a lamp that goes on. Counted from the beginning of a shot the strong beats are at 0, 1.875 and 3.75 s, the others every 0.46875 s. One or two such moments per shot, natural and never all at once; if one cannot be had without looking staged, leave it.

Each shot has one builder who answers for everything in it and proposes its exact way; a draft of the whole minute goes to the owner before the recording. Light in the recording is worked out with real rays (`docs/work/rays.md`, once it stands).

## The one flight (second prototype, 1 January 2027)

On 1 January 2027 the owner said of the calm version: "Actually the zooming in and out is weird, and you don't really do slow motion that well. Just a normal speed video, no birds, just the camera flying through the city. Remove the bee scene." The first plain flight of 60 seconds followed the same day, and its idea was accepted. Then the owner asked for more: "Remove the fake laugh." "When going through the trolley it should be confident and straightforward instead of moving sideways with the trolley." "The actions inside the apartment seem suddenly triggered when the camera is close." "Really polish that apartment to make it look realistic." "Make chinese people live in it." "The camera should also go over more areas of san francisco and cover both points of interest and ordinary neighborhoods." "1080p is good enough for final product." "The cloth physics need to be perfect." The second prototype went to the owner on 1 January: the whole flight in 720p (`renders/showcase-city-prototype.mp4`, 3:28) and its first 23 seconds in final quality (`renders/showcase-opening-1080p.mp4`). The film itself comes only after the owner's word.

They answered the same day: "grandma shouldnt be aware of the camera", and "make sure all the buildings visible in the final video have extremely high quality realism and visual presentation. The inside and outside, the texture of materials, etc." So the film waits until every house along the way stands up to a look in full size.

Known weak in it, and being mended for the film: grandfather's face is never seen; a fine dot pattern over framed pictures; a bare wall and too clean doors, tiles and refrigerator; front curtains that hardly move; a dark empty wall outside the kitchen window; plain, pale apartment and office towers (13 to 16, 41 to 46, 85 to 109 s); an almost empty Market Street (100 to 109 s); painted-looking rock on the Marin side (192 to 208 s); ordinary streets seen mostly from above. Nobody has listened to the sound.

`tools/film/flight.mjs` (the home, the cable car, the crooked street, the car) and `tools/film/tour.mjs` (everything after it) make `films/showcase-flight.json`. Everything below this section describes the first film, and the calm one (`tools/film/calm.mjs`) was turned down. Both leave with their sources once the owner has accepted this one.

- **One lens, the city's own time.** 23 mm from the first picture to the last, nothing blurred by focus. It is Friday, 25 September 2026, a quarter to five in the afternoon, the day of the Mid-Autumn Festival: the low sun reaches deep into the living room and stands behind the lens whenever it looks east over the city. Where it flies towards the sun, from Market Street to the Lower Haight and from the Marina to Crissy Field, the sky is held and the shaded fronts are brought up (`against` in flight.mjs), as one would expose for them.
- **From one window over the whole city.** A home, its back yard, the hill, a cable car, the crooked street, a car, then North Beach, Chinatown, Union Square, Market Street and City Hall, the neighbourhoods in the middle of the city, the Marina and the Golden Gate Bridge, which at the end stands in full sun before everything we have crossed. Landmarks and ordinary streets take turns.
- **As fast as the picture allows.** What one feels is not metres a second but how fast the picture moves. So the speed of every place follows from the distance of roofs and ground there: four fifths of the picture move by less than four tenths of its width in a second, as in the flight the owner liked, more only between the houses of Grant Avenue, where that is the point, and much less before the Painted Ladies and at the end. High up that makes 250 metres a second and looks calm.
- **Straight through the cable car.** The car rolls to its stop at a quarter of its speed, the lens keeps one line, one height and four metres a second.
- **Limits, kept by `tools/filmtest.mjs`:** it turns by at most 20 degrees a second (really 14), never leans, gains, loses or bends at most nine tenths of its speed in a second (really 0.73), crosses the cable car within 12 cm of a straight line, and nobody in it flies.
- It starts two metres before the window because the neighbours' wall stands behind it, and leaves the kitchen on the north side of the big tree in the yard.

| Second | What one sees |
| --- | --- |
| 0 to 1.5 | An open window in an old house front |
| 1.5 to 5 | The living room of a Chinese American family on the afternoon before the festival dinner |
| 5 to 11 | Through the hall into the kitchen, where the grandmother makes tea |
| 11 to 15 | Out of the window, past a tree, washing and stairs, up over the yards |
| 15 to 24 | Over the roofs of Russian Hill until the bay appears, and down along Lombard Street to its top |
| 24 to 26 | Straight through a cable car, between its passengers |
| 26 to 33 | Down over the flower beds of the crooked street |
| 33 to 37 | In at the window of a car that drives there, past the woman at the wheel, out at the other side |
| 37 to 65 | The street falls away, North Beach opens: Washington Square, its church, Columbus Avenue with the pyramid at its end |
| 65 to 82 | Low through the middle of Grant Avenue in Chinatown, between balconies and lanterns, past Old St. Mary's and the pagoda roofs |
| 82 to 94 | Up over the roofs, between the towers, and low over Union Square |
| 94 to 103 | Down along Powell Street with its cable cars to the turntable, and round into Market Street |
| 103 to 118 | Along Market Street, over United Nations Plaza, straight at City Hall and closely past its dome |
| 118 to 129 | Over Hayes Valley and in a wide bend over the Duboce Triangle and the Lower Haight, until the skyline stands in the sun |
| 129 to 142 | Slowly and straight across the lawn of Alamo Square towards the Painted Ladies, with downtown behind them, and close over their gables |
| 142 to 158 | North over the Western Addition and the crest of Pacific Heights, and the bay opens |
| 158 to 176 | Down over the Marina to the lagoon of the Palace of Fine Arts, in under one arch of its rotunda, below the painted dome, and out under the opposite one |
| 176 to 186 | Over the roof behind it the Golden Gate Bridge appears; low over the water off Crissy Field |
| 186 to 208 | Across the bridge and round, to a last long look back at the city |

On the south-east lawn of Alamo Square 74 guests sit, sleep, read, play and take pictures on and around 22 blankets, with eight dogs (`tools/film/park.mjs`, `src/app/film/outing.js`), besides those of the city. They come 17 seconds before the lens is over the lawn and go 13 seconds after: both while the lawn is out of the picture. Whoever moves that passage of the flight checks this again.

## The idea

A wild parrot of the Telegraph Hill flock wakes at dawn, flies across Russian Hill, and is back on its roost by the Ferry Building when the city lights are on. The camera goes with it. Where the bird goes over, the camera goes through.

- **The closer, the slower.** Time follows the distance of the camera. A hundred metres up, an hour passes in a second: shadows sweep, streets fill, fog pours in. At arm's length time almost stands still, so a drop of coffee or a wing beat becomes an event.
- **Never a cut.** One curve from the first picture to the last. Between chapters the city changes its hour and its people, and that happens only while no person or car can be told apart: in the rush over the roofs, and in the long zoom while the sun runs across the sky.
- **Every dive ends on something one can touch.** A picture without a detail worth stopping for is a fault. The check: any still taken from the film has to work as a photograph.
- **It begins and ends in the same eye.** The city stands in it, first at dawn, then with its lights on.

## The route

From east to west along one line, 1.5 km long, then one great zoom, then backwards across the whole city at dusk and home down one straight street. The order follows the light: the morning sun stands in the east, so the climb up Lombard Street is lit from behind the camera, and every look back is against the sun. Long pans were taken out: where the camera has to turn round, it goes round something worth seeing.

| | Place | x, y, z | Hour |
| --- | --- | --- | --- |
| 1 | Branch of a blue gum by Coit Tower, Telegraph Hill | 1228.2, 101.0, -87.7 | 5:52 |
| 2 | Down over North Beach, north between the spires of Saints Peter and Paul, left into Lombard Street | 824, 61, 3 | 5:55 to 7:15 |
| 3 | The crooked block of Lombard: a flower, and a car in the bend beside it | 93.7, 62.6, -78.6 and 96.9, 60.3, -77.1 | 7:24 |
| 4 | Cable car on the crest of Hyde Street | -5.7, 85.9, -55.5 | 7:32 |
| 5 | A flat west of Hyde: kitchen, hall, living room (house 77) | -281.4, 47.2, -70.5 to -293.1, 47.3, -62.9 | about 8:40 by the sun, 8:16 by what people do |
| 6 | Straight up from Lombard, and the long lens to the Golden Gate | -300, 48 to 196, -60 | 7:50 to 21:06 |
| 7 | Grant Avenue in Chinatown: three storeys of windows of one brick house, then the street | 1176, 40 to 28, 851 | 21:08 |
| 8 | Up from Chinatown past the windows of the Transamerica Pyramid, down between the towers of Clay Street to the park where the parrots sleep, with the Ferry Building and the Bay Bridge behind the trees | 1181, 32, 792 over 1484, 135, 718 to 2005, 22, 611 | 21:00 to 21:12 |

## Second by second

The seconds are those of the film. The points and dials stand in `films/showcase.json`.

`speed` is how fast the city runs. "Wide" is how many metres the picture shows across at what it looks at, which says more about a zoom than a focal length does.

### 1. The eye, 0 to 6.5 s, 5:52

- 0 to 1 s. Black, then a lid opens. One eye fills the picture (1.1 cm wide). Fibres of the iris, amber outside and grey inside. The pupil narrows. In the wet cornea, curved, the towers of downtown and the first light. Speed 0.4. The lens is tied to the eye itself, because the twig sways and the bird breathes.
- 1 to 3.3 s. Straight back and then round to the front, four times wider every half second: 4 cm, 16 cm, 64 cm, 1 m. Bare skin with its fine lines, the red mask feather by feather, the beak, the whole bird on its branch, another asleep behind it. Behind it the bay at first light.
- 3.3 to 5.3 s. It lets go of the twig, and time nearly stands still (speed 0.17). The bird hangs in the air a hand's breadth under its branch while the camera goes round it at 80 to 90 cm: from the front with the sunrise behind it, by way of the bay and the islands, to its back with the tower, the city and the first sun on them. Light through the flight feathers, their tips bent by the first beat. By the tower the early birds among the people: two at the parapet with the sun in their faces, tai chi on the plaza, somebody stretches on the lawn.
- 5.3 to 6.5 s. Time runs again and it is off, 2.6 m/s off the branch, 12 m/s a second later, as a parrot can. The camera falls in behind it.

### 2. The race, 6.5 to 12.8 s, 5:55 to 7:20

- Time runs five times as fast and the sun much faster still. With the bird down the hill and over the roofs, wide lens, 45 m up: it flies a metre ahead and to the right, so that one sees its side and its red face and not only its tail. Street lamps go out, shadows shorten as one watches, the streets fill.
- North between the two spires of Saints Peter and Paul, just above the gold cross on the gable, slower for a second. Lean left into Lombard Street: the crooked block stands at its end like a wall of flowers.
- The people and cars of the morning take over here (first hidden change, at 9.9 s between the spires).

### 3. The crooked block, 12.8 to 22 s, 7:24

On both stairs stand and climb about 120 visitors, taking pictures of each other and of the bends (`tools/film/crowd.mjs`), and four more cars creep down before and behind ours.

- 12.8 to 16.5 s. Brakes at the foot of the hill, low over the beds, past the bonnet of a pale car that waits in the bend. Then round a lilac head of hydrangea by the north, ever closer (4 m, 1 m, 40 cm, 18 cm) and ever slower, until the camera looks back down the hill and the sun shines through the petals: 5 cm wide, speed 0.07. Veins, dew with the street upside down in every drop, a bee cleaning the pollen off its legs. Behind it, melted into circles, brick, the sunlit houses, the car rolling by.
- 16.5 to 19.9 s. The bee takes off and we go after it: over the flower, down to the driver's open window (speed 0.25), and slower inside. The bee flies ten centimetres before the lens the whole way, an eighth of the picture wide from wing to wing, and everything behind it is sharp too. The driver has just blinked and catches it with her eyes at arm's length; it passes between the seats, beside it the child in the back who lifts a hand to it; out at the other window, where we overtake it.
- 19.9 to 22 s. Up in a loop and backwards over the roof of the car, up the whole block: bed after bed comes into the picture, then the hill with Coit Tower where we came from, the bay, the towers of downtown. Speed back to 1. The parrot comes after us from between the trees.

### 4. The cable car, 22 to 26.2 s, 7:32

- It tips over the crest and we go through it backwards (speed 0.07 to 0.08). First its posts and the riders on the running board close in from both sides and frame the crooked street, Coit Tower and the bay. Then the lever, both gloves, the gripman's face. The parrot comes after us, between the posts, straight at the lens.
- Out on the other side: the whole car with its riders, then it rolls down Hyde Street towards Alcatraz while we turn after it to the north, over the roofs, past the Golden Gate in its fog, to the west. The bird has passed the lens and is ahead again.

### 5. The flat, 26.2 to 36 s, 8:40

- 26.2 to 28.9 s. After the bird over the roofs, time up to six times as fast; it joins us from the left and flies four metres ahead.
- 28.4 to 30.7 s. Down over the edge of a roof into a back yard, and there hangs the washing in the morning sun. A gust lifts a striped cloth, the bird slips through between it and a white sheet, we two metres behind it, the cloth 43 cm from the lens. Then it brakes, wings and tail spread, and lands on a perch beside an open kitchen window while time slows down (speed 0.75 at the edge, 0.45 in the gap, 0.15 at the window). The bird alone stays in real time until it sits, or it would have to fly four times too fast.
- 30.7 to 33 s. Speed 0.05, half past eight by the sun, because then it reaches the stream between the leaves of the tree (in the yard it was twenty past nine: the sun goes back a little in the gap, where nobody can see it). In below the lifted net. Water runs from a long spout into the coffee: a rope of glass that breaks into beads, steam in the morning sun. We go round it at 35 to 45 cm on its north side, by a third of a circle, until the light comes towards us.
- 33 to 35.9 s. Wings behind us: the parrot comes in at the window too, over the lens, which whips round after it over the wall, and there it hangs before the person at breakfast, who looks up. It flies ahead of us through the hall, dark for a moment, past French doors and somebody who reads, over the cat and out at the other window. The cat lies along the back of the blue chair, chin on its paw. An ear turns after the bird, then, while the lens comes down to 40 cm before its face, it opens one eye. Over it and to the window. The living room has no direct sun in the morning, so the beam with its dust belongs to the kitchen.
- 35.9 to 36.6 s. Out at the front window, where the parrot flies already, turning towards the bridge.

### 6. A day in four seconds, 36 to 45.8 s, 7:50 to 21:06

- Straight up, past the bird. At 105 m a western gull hangs on the wind, 1.7 m from the lens: lens and time slow down beside it for two thirds of a second (37.5 to 38.15 s), it looks round at us, then the lens lets go of it and reaches out for the bridge. At 150 m the sun lets go: noon at 39.3 s, late afternoon at 40.5 s, sunset at 43.5 s. The lens gets longer all the while, and the Golden Gate Bridge comes up over the roofs, larger and larger, though we fly away from it (from 22 to 1,600 mm).
- 39.5 to 44.2 s. The top of the south tower fills the picture above the running fog. The day runs while the lens reaches for it: shadows sweep over the Marina, the light goes from the face of the tower round to its side and behind it, two people walk down the main cable. It runs slower the lower the sun stands, for the sun goes down exactly behind the tower, as it does on 22 April and 20 August: half a degree wide, three quarters as high as the picture at 1600 mm, with seven pelicans in a line in front of it. The sun has its own day here (`sun` 112), the people below keep theirs.
- The evening's people and cars take over here (second hidden change, at 40.7 s).
- 44.2 to 46.5 s. The sun is in the fog. The lens lets go and we fly backwards, 1.8 km across the whole city, the bridge and the glow still in the middle of the picture, while the lamps come on below. From 45 s the parrot and five of its own follow us, their faces to the lens, against the last light.

### 7. Lanterns, 46.5 to 52.8 s, 21:08

- Backwards over a roof edge and down the front of an old brick house on Grant Avenue (house 11669). Three storeys, three evenings, each in a light of its own: the parrot flutters down from window to window beside us, the lens stops for half a second a metre before each pane, so that the room fills the picture, and drops past the bricks in between; speed 0.22 to 0.3. From top to bottom: a child at homework with a grown-up leaning over, somebody cooks behind them; four at cards with tea; the light of a television on somebody asleep, and an old person who folds laundry at the window.
- Past a string of lanterns, along the street 3 m above the people, right round the corner into Clay Street.

### 8. The roost, 52.8 to 60 s, 21:10 to 21:16

- 52.8 to 56.5 s. Up like a thrown ball, with the spire of the Transamerica Pyramid ahead; slowest at the top, 135 m up and 10 m from its lit offices, with the whole bay and the lights of the Bay Bridge behind them; down between the crossed steel of the Alcoa building and the towers of the Embarcadero Center. Sixteen parrots come over a roof of Grant Avenue into the picture and fly with us; the other ninety we overtake on the way.
- 56.5 to 57.8 s. Between two poplars over the lawn: the lit tower of the Ferry Building, the chains of light on the bridge. The flock swings round the trees once and comes down. Ours comes in from the right, brakes and lands beside its own, a few steps before the lens, in slow motion (speed 0.25).
- 57.8 to 60 s. In to the same left eye, two to four times closer every half second; for the last second the lens is tied to it. The afterglow and the towers stand in it. The lid closes from below. Black. Small in the corner: © OpenStreetMap contributors, City and County of San Francisco, USGS.

## What the city needs for it

Everything here stays in the city for every visitor. Nothing is a film set: the film only looks closer.

| | What | Who | State |
| --- | --- | --- | --- |
| A | One take: a camera curve through all chapters, points tied to moving things, lens by width, houses and rooms ready ahead of the camera, a cast on ways of its own, recording in pieces, light measured beforehand so that the iris moves before the light changes | lead, `src/app/film` | works. Before a film plays, a rehearsal behind a black sheet loads every place it goes through, and the hidden changes no longer stop it |
| B | Birds: hero parrot, flock, then pelicans, gulls, pigeons | birds, `src/world/birds` | parrots, flock, seven pelicans and twelve gulls fly in the film; the head stands feather by feather, and the eye mirrors the place where it is. The birds that nobody directs, for the whole city, are written and wait for a last look before they are switched on |
| C | A car one can fly through: windows down, gauges, belts, stitches, a wheel that turns. The Powell car: a lever that moves, worn brass, empty and full seats, a stage for both on a given path | things, `src/world/assets/cars`, `cablecar` | car and cable car stand with driver, child, gripman and riders who lean out from their poles, with worn oak, brass and mirrors that show the street |
| D | House 77 and the house on Grant Avenue (11669): windows that stand open, curtains that move, a real kitchen at breakfast, pouring coffee, steam, food, falling bricks, rounder small things | interiors | kitchen, hall and living room of house 77 and three evenings on Grant Avenue stand, each evening in a light of its own; in the whole city the sash windows have their brass, and steam rises from pans and cups |
| E | People at home: whoever the simulation says is at home is seen in the room, doing what they do | life | works in the whole city, by day and behind the evening windows; those in the film look up into the lens. Beyond 9 m some held things are still wrong, see [the reviews](showcase-review-0.md) |
| F | Small life: bees, a butterfly, dew and a falling petal on the hydrangeas, and the branch the parrot sits on, with bark, lichen and leaves | plants | bees, dew, petals, perch and roost stand, bees and withered heads in all gardens |
| G | Air and yards: washing on lines, steam and smoke from roofs, a bakery door | things, `src/world/assets/yards` | washing hangs by rule in 260 yards of the old quarters and beside house 77, with a gap for the lens; flues steam all over the city; no bakery door |
| I | A fine shadow of the sun round what is in focus, brightness by region for windows seen from inside, soft discs for what is out of focus, the low sun behind the bridge | engine | shadow, regions, discs, true blur of movement from few moments, the sun behind the tower, the fog before a long lens and the sky after sunset stand |
| L | Everything one hears, worked out from the film itself, and a sound track in the film's file | sound, `tools/film/sound` | the whole minute is mixed at -16 LUFS, in step with the picture to the sample; nobody here can listen, so the owner's ear has to judge the voices |
| M | The bridge from close: bands and hand ropes of the cables, rivets, beacons, ironworkers in the morning | bridge, `src/world/assets/landmarks/bridge` | the steel of tower, cables, ropes and deck stands, and two ironworkers walk the cable every day |
| N | The roofs the film flies over and all others: everyday things, decks, lit skylights | roofs, `src/world/assets/roofs` | chimneys, flues, skylights, terraces, dishes and cables stand on every roof of the city |
| O | The foot of Coit Tower and the park round it | hill, `src/world/assets/landmarks/coit` | tower, plaza, park, stairs and benches lie as in the laser scan and as in photographs, with the murals behind their glass |
| P | Faces near the lens: skin, lashes, hair | faces, `src/world/assets/folk/face*` | skin with pores, brows by the hair, wet eyes, light measured where the face is; lashes and loose hair are being tried |
| Q | Walls near the lens: brick, stucco and boards with a real relief, pipes, far windows | walls, `src/world/buildings/walls` | brick, stucco and boards have their relief within a few metres and keep joints, pipes and window depth far away |
| R | The city at dusk: street lamps to the horizon, headlights, the light of signs and windows on street and walls | nightlights | 60,000 lamps reach to the horizon, and shop windows, signs, lobbies, park lamps and headlights light street and walls |
| S | Crowns of trees from 3 to 40 m: light through the leaves, real leaves on twigs with sky between them, bark, fallen leaves, wind | plants, `src/world/assets/trees` | crowns from 3 to 40 m have their own twigs and leaves with light through them; single leaves next to the lens are being tried |
| K | A cat on the blue chair of house 77 that opens one eye, and cats at windows, on steps and garden walls of the whole city | cats, `src/world/assets/cats` | the cat of house 77 opens its eye; cats sit and stroll at windows, on steps and walls of the whole city |
| H | Hands and poses: both hands on the grip lever in worn gloves, pouring from a kettle, cooking, washing up, the sofa, the piano, a child with bricks, cards that change hands; room light for everybody indoors | people | hands close round levers, kettles, cups, cards, poles and wheels; people cook, wash up, read, play the piano and fold washing |

## Rules for whoever builds a part

- Movement is a pure function of the city's clock and a seed. The film steps through time in uneven steps and is recorded in pieces; the same second has to look the same twice. No `Math.random` at run time.
- It has to hold at a twentieth of the speed. Compute positions, don't step between stored pictures. If there are stored ones, blend them along curves.
- It has to hold at the distance the table says, in 3840 by 2160. Round things need enough sides: at 10 cm a mug takes 96.
- Motion vectors must be right. The film averages 16 to 32 moments per picture, the page smooths over time.
- Nothing may slow the first picture of the page.

### Frames things agree on

- **The car** (`c`): origin on the road in the middle of the footprint, -z ahead, +x to the driver's right, y up. The camera comes in at the driver's open window and leaves on the passenger's side; the line is measured with the real driver in place (`THROUGH.ev` in `src/world/assets/cars/staged.js`, read from its end, checked by `tools/cabintest.mjs`). The film takes the car at second 59 of its way `crooked`.
- **The Powell car** (`p`): origin at half length on top of the rails, -z ahead. The camera crosses on `THROUGH.west`: (2.2, 2.02, -1.99), (0, 1.93, -2.54), (-2.2, 1.97, -3.09), a curve through the three; least air 20 cm at the middle posts, 37 cm to the lever's knob. A straight line across is not free: posts and grab poles stand at z -2.54 on both sides. The film takes the car at second 27.4 of its way `hyde`.
- **The flower**: middle of the head (93.680, 62.587, -78.626), the bee's petal (93.692, 62.683, -78.687). The wind carries it up to 3 cm, so everything nearer than a metre is tied to it (`kind: 'flower'` in the cast). Best seen from the west-north-west, 15 degrees from above.
- **The Pyramid**: middle (1479.6, 693.4), foot at 5.2 m, half as wide as (263 - height) times 0.0969, turned by 9.5 degrees.
- **Poplars in the park**: trunks at (1947, 640), (1955, 635) and (1956, 650), 30 m tall and slim; the lane runs through (1956, 17.6, 642.5).
- **Grant Avenue**: windows of house 11669 at x 1173.6 to 1173.9, z 850.9 and 852.6, y 38.75, 34.95 and 31.2, normal (0.987, 0, -0.163). Lanterns hang from (1174.9, 32.6, 856.2) to (1187.2, 32.7, 854.2), so the camera leaves the wall by y 30.5 to the north.
- **Clay Street**: axis z = 793.5 - (x - 1174) * 0.162, free of buildings from x 1180 to 2100 except a footbridge 7 m high at x 1752.
- **Pouring coffee** (in the frame of whoever pours: origin between the feet, +x to their right, -z ahead, floor at y = 0, counter 0.91 high): middle of the filter's rim (0.02, 1.12, -0.42), tip of the spout (0.05, 1.20, -0.40), right hand round the kettle's handle at (0.26, 1.21, -0.30), left hand flat on the counter at (-0.22, 0.93, -0.34). One pour lasts 12 s of the city and repeats.
- **House 77**: in through the kitchen window with its middle at (-281.41, 47.20, -70.45), lower sash up, 0.71 by 0.64 clear; out through the living room window with its middle at (-293.13, 47.29, -62.91), 0.85 by 0.74 clear. The straight line between the two is free of furniture at that height. The person who pours stands off the line, on the south side.

## How it is made

1. Every station gets a still first, in full size, and is worked on until it stands as a photograph.
2. The path is tuned in drafts of 960 by 540 with 4 moments a picture. The fast stretches have a short shutter (90 degrees), so that they stay crisp.
3. A critic who did not build it looks at a sheet of 60 stills, one for every second, and names the worst five. Fix, repeat.
4. The final film: 3840 by 2160, 60 pictures a second, 32 moments each. One to two hours on an RTX 4090.
5. Sound comes last. Nothing is planned that needs a licence: wind, wings, a bell, a kettle can be made by ourselves. Music only with a licence the owner agreed to.

Two reviewers who built none of it read the code part by part; what they found and what became of it stands in [showcase-review-0.md](showcase-review-0.md).

## What one will hear

Made by `tools/film/sound.mjs`, for both films; [sound.md](sound.md) tells how. It can only be measured here, nobody who builds it can hear it, so the last word is the owner's. No music unless the owner chooses some. Every sound is worked out by ourselves, comes from the place where its thing stands, and gets louder, duller and lower with distance and speed like the thing itself. Slow motion pulls the sounds down with it, as a slowed tape does: a wing beat becomes a gust, the hum of the bee a purr. One thing always leads; the rest makes room for it.

| Seconds | What leads | Behind it |
| --- | --- | --- |
| 0 to 3.3 | nearly silence: feathers rub, the bird breathes | two notes of the fog horn at the bridge, far away; the first calls of the flock |
| 3.3 to 6.5 | one single beat of the wings, stretched to three seconds | the flock passes from right to left, held in the air |
| 6.5 to 12.8 | wind, and wings at five beats a second | roofs rush by; one stroke of the church bell as we pass between the spires at 9.9, its pitch falls behind us |
| 12.8 to 16.5 | the wind drops, the bee: 230 Hz, falling to a purr as time slows down | leaves, a car rolling over brick |
| 16.5 to 19.9 | the bee in the car, now left, now right | the motor's thin whine, the indicator, leather; outside becomes dull and clear again at the windows |
| 19.9 to 26.2 | the cable under the street, then the grip: a clatter with a ring to it | the bell, two and three strokes; people who hold on |
| 26.2 to 30 | wings and wind over the roofs | cloth that flaps on a line |
| 30 to 36.6 | the stream of coffee, every drop; at 33 wings, from behind over our heads | the room: a clock, a spoon on a cup, a page that is turned, the cat's purr; then the net in the wind |
| 36 to 45.8 | wind on the way up, a hush beside the gull, then wind in the cables of the bridge | a whole day in four seconds: gulls, a ferry, the horn, crickets |
| 45.8 to 52.8 | behind each window another evening, muffled by the pane | plates, cards on a table, a television, voices in the street |
| 52.8 to 60 | the flock comes home: ninety voices, then a few, then one | the bridge hums; with the lid everything is still |

## For the owner to decide

- Nothing blocks the work. The idea with the parrot, the order of the stations and the title are the lead's; say so if you want another one.
- Before anybody else sees the film: the credit line has to stay in, and the timetables behind the traffic are "for analysis purposes only", which needs a look first.

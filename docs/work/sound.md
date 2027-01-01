# The sound of the film

The sound of the film "From one window" (`films/showcase-flight.json`) is worked out on the processor from the film's own plan and from the city's own files: no recordings, no downloads, no music, no voices. The same film always gives the same sound, sample for sample. What the film shows, and why, stands in [showcase.md](showcase.md).

Nobody who built this could hear it. It was measured, drawn and compared with published figures. The last word belongs to an ear; what only an ear can judge stands at the end.

## Make it

```
node tools/film/sound.mjs films/showcase-flight.json .cache/film/sound/showcase-flight.wav
node tools/film/sound.mjs films/showcase-flight.json .cache/film/sound/showcase-flight.wav --into renders/showcase-flight.mp4 --out renders/showcase-flight-sound.mp4
```

The first line makes the sound: 48 kHz, 24 bit, two sides, as long as the film, in about half a minute. The second puts it into a finished silent film and leaves every picture as it is. A WAV that exists already is used as it is, so after a change of the film or of a handle make it anew first.

`--begin 12.5` says that the film's file is only a part and begins at that second. `--only tea,pot` and `--mute church` choose layers, `--levels air=-3` changes one for this once, `--stems <folder>` writes each layer as a file of its own, `--picture <file.png> --from 12 --to 20` draws what one would hear, `--rows <file.png>` draws how loud each layer is, `--who 60-80` writes down who is heard how loudly.

## What one hears

The film is one flight in the city's own time. The seconds still move while the route is being worked on; `node tools/soundtest.mjs --table` prints place by place from when to when, how loud, and who is heard. So here are the places in their order.

- Before the window: the street far below, leaves, and from inside already the tea.
- Living room, hall, kitchen: quiet. Soup simmers, hot water runs into the large teapot and its note rises as the pot fills, the clock ticks, somebody eats with chopsticks, somebody turns a page, a child puts one brick onto another. Near the window the teapot leads.
- Out of the kitchen: wide at once. Twigs of the tree pass on the side where it stands, cloth flaps on the lines of the yard, then roofs, streets, a little air.
- The cable car: it rings once, two quick strokes, while it is still far ahead. Then the rope under the street, wheels that turn more and more slowly, wood, and out again on the other side. It does not ring beside us.
- The crooked block: leaves, steps on both stairs. In the electric car the street is dull and far away for two seconds, and one hears its motor and the bricks under its tyres.
- Lombard Street to Washington Square: air and streets. The bell of Saints Peter and Paul strikes twice, softly.
- Columbus Avenue and Grant Avenue: lower and nearer. Single cars, and between the houses plates, the tiles of a game behind an upper window, a crate, a hand truck, steps. Where the cable line of California Street is crossed, the rope hums in its slot.
- Union Square, Powell Street, Market Street: a fountain, a cable car that rings far down in Powell Street, an old streetcar with its gong.
- City Hall, Hayes Valley, Lower Haight: high up, where it is mostly air, and the quietest part of the way.
- Alamo Square: wind in the trees and the streets round the park.
- Western Addition, Pacific Heights, Cow Hollow: air again. Down at the harbour ropes knock against masts.
- Palace of Fine Arts: the jet in the lagoon. Under the dome the city goes dull, and the steps of two people and the water outside ring on for three seconds. Over the roof it opens again.
- Crissy Field: the freeway once, then small waves and the hush of the bay.
- Golden Gate Bridge: tyres on the joints of the road, air, and when the bridge lies behind us its fog horn, once, two seconds, with an answer from the hills. Then the sound goes out with the picture.

## Rules the owner has set

- Nothing that has a throat: no laugh, no giggle, no cheer, no gasp, no murmur, no dog, no cat, no bird, and no loudspeaker that speaks or sings. One made by a computer is heard at once. What sounds is air, water, leaves, cloth, wood, metal, tyres, steps, crockery and bells. The code for voices is gone, and the test looks for it.
- Nothing begins because the lens comes near. Everything in the flat goes on from before the first second until after we have left. Only distance, doors and panes change how loud it is. The test measures that too.
- Calm. At 300 metres a second the air is a stronger breath than at ten, and no storm.

## The handles

`tools/film/sound/levels.mjs` has one line for each thing one hears, in decibels: 0 is as built, 6 clearly louder, 10 about twice as loud, `null` leaves it out. The last line of that file says how loud the whole film is (-20 LUFS) and what the peaks stay below (-1.5 decibels). Films on the web often lie at -16 to -14. This one is almost only air and streets, and at -16 these would be as loud as somebody who speaks to us. For a louder film change `LOUD`; there is room for four decibels.

## How a sound gets to its place

`scene.mjs` asks the film where the lens is and how it is turned, 240 times a second, and where everybody of the cast is. No second is typed in: the windows, the tree, the cable car, the car, the church, Chinatown, the rotunda and the bridge are looked for in the film, so a changed route needs no new sound plan. What is not in the film stays silent.

`world.mjs` reads the same files as the page (`public/world`): streets with their kind and speed, trees, cable lines, rails, fountains, the height of the ground. From them it works out, twenty times a second, how much traffic, leaves and water arrives from the left and from the right. Streets count by the cars an hour that such a street carries on a Friday at a quarter to five, by their speed and by the square of their distance; houses hide a street unless we look into it from above. Without these files there is a warning, and only the air is heard.

`space.mjs` puts a sound where its thing is: quieter and duller with the distance, first at the near ear and then at the far one, with the shadow of a head between them, higher when it comes and lower when it goes, thrown back by walls, and ringing on in rooms. The two ears sit on the lens and turn with it.

`mix.mjs` holds who leads when (`leads`). The others step back by one to four decibels, and only while the leader really sounds. Then the whole is brought to its loudness, and a brake that looks ahead keeps the peaks down. It hardly ever has to.

One second outside these files has to be moved by hand when the route changes: `PASS` in `src/world/assets/yards/hang.js`, what the city's clock shows as the lens slips through the washing. The big gust hangs on it, in the picture and in the sound. If it does not fit, the test says so and names the right number.

## What is what, and where its figures come from

- Air (`layers/air.mjs`): three bands of noise that breathe in slow gusts, the strongest between 200 and 800 Hz, above that each octave weaker than the one below. It grows with the speed, but less and less.
- Streets (`layers/traffic.mjs`): 22 vehicles pass again and again, nearer and further, each with tyres and engine, its pitch falling a little as it goes by, and behind them everything that is too far away to be told apart. The spectrum is that of the European standard for traffic noise (EN 1793-3): almost as strong at 100 Hz as at 1000, then falling. The test compares third by third of an octave and allows five decibels. An ear gets used to what is loud, so a freeway is not ten times as loud as a side street.
- Single cars (`cars` in the same file): where the lens is slow and low, as many cars as such a street carries, each at its own place, those that come within 45 metres and at most one in 1.2 seconds. They are not the cars of the picture, which drive as the city sends them.
- Leaves (`layers/leaves.mjs`): hundreds of tiny taps and slides a second and no even hiss. How many trees stand how near comes from the city's list of trees. The twigs behind the kitchen come one by one, each at its own place.
- Tea and soup (`layers/home.mjs`): bubbles. One of radius r sings at 3.26 / r hertz (Minnaert 1933) and dies away as in van den Doel 2005. In the teapot the column of air above the water adds its note, which rises as the pot fills. The soup is thick, so its bubbles are short and dull.
- Washing (`layers/washing.mjs`): the lines of the yard, piece by piece from the same list as the picture (`yards/hang.js`), moved by the same wind (`yards/wind.js`).
- Cable car (`layers/cable.mjs`): the rope in its trough, wheels and joints from the car's own movement in the film, the lever, the wooden brake, and a bronze dish with tones at 1 to 2.6 to 4.8 to 7.5, each of them double. The streetcar on Market Street is in the same file.
- Electric car (`layers/car.mjs`): the orders of a motor with a gear of 9 to 1, and a brick under the tyres every ten centimetres.
- Chinatown and the stairs (`layers/street.mjs`): steps where the cast of the film walks; plates, tiles, crate and hand truck at the side of the street that we pass just then. They are not tied to things in the picture.
- Parks (`layers/park.mjs`): the jet in the lagoon, and the dome with its long echo.
- Church and fog horn (`layers/bells.mjs`): hum, prime, minor third, fifth, octave and the row above, in pairs that beat. The bridge district describes its horns but publishes no notes; the one of the south tower is estimated from the length of its trumpet.
- Water and bridge (`layers/water.mjs`): hush that swells to the left and right in turn, single waves where land and water meet, masts as short tubes of metal, and the two thuds of each axle on a joint of the road.

Left out on purpose, because it might not pass for real or would be one thing too many: a radio in the flat, the purr of the sleeping cat, a dog, gulls, crickets, the horn of a car, a ferry, the hum of the bridge's railing, a whoosh for every roof.

## In the film's file

The browser that records the films also packs the sound: AAC, 192 kbit/s, two sides. Where it cannot, Opus is used. The packed sound is unpacked again and laid over the original, so that a shift would be known and written into the file. Packing can also push a peak up: if one goes over -1 decibel, everything is packed once more, quieter by just that much. Pictures and sound lie in turns of half a second (`into.mjs`, `join.mjs`, `src/app/film/mp4.js`). A film without sound comes out exactly as before.

## The test

`node tools/soundtest.mjs` needs no browser and takes under a minute. It makes the whole mix once and every second layer again in another order and compares them; looks for jumps, for a standing part, for peaks, for loudness, for both sides, and for a tone that stands alone; asks whether everything in the flat sounds before we come and after we have gone, whether the cable car rings only far ahead, whether no place begins with a blow, whether the air stays a breath, whether the streets have the spectrum of streets; and puts a sound track into a film file and reads back that picture and sound keep together within a millisecond.

## What only an ear can judge

- Whether the streets are traffic or only noise. They carry most of the film. If they tire: `traffic=-4`, and `air=-3`.
- Whether the tea is water that runs into a pot, and not too loud at the kitchen window. `tea`.
- Whether plates, tiles, crate and hand truck in Grant Avenue are a street at work, or a cupboard. Gone: `street=null` (that also takes the steps).
- Whether the bell may strike at all: in the city it is then a quarter to five, in the film about two minutes earlier. Gone: `church=null`.
- Whether the fog horn is a good last word. Its note is an estimate. `horns`.
- Whether the masts in the harbour are masts or a wind chime. `harbour`.
- Whether the film is loud enough on a telephone: `LOUD`.

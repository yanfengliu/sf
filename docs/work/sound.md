# The sound of the film of one minute

The film of one minute ([showcase.md](showcase.md)) has a song, and under it, quietly, what one would hear at each of its ten places. Both are worked out on the processor: no recordings, no samples, no downloads, no voices, no quotation of a tune that exists. The same code always gives the same sound, sample for sample.

Nobody who built this could hear it. It was measured, drawn, read like a score and compared with published figures. The last word belongs to an ear; what only an ear can judge stands at the end.

## Make it

```
node tools/film/sound.mjs minute renders/minute-sound.wav
node tools/film/sound.mjs minute renders/minute-sound.wav --into renders/minute.mp4 --out renders/minute-sound.mp4
node tools/film/sound/music.mjs renders/song.wav --stems renders/song-stems --score --measure
```

The first line makes everything: 48 kHz, 24 bit, two sides, exactly 60 seconds or 2,880,000 samples, in about a minute. The second also puts it into the finished silent film and leaves every picture as it is. The third makes the song alone, prints its score and its measurements, and writes drums, bass, keys, plucks, strings and effects as files of their own; added up they are the song.

`--song renders/song.wav` takes a song that is ready already, and the rest takes a quarter of a minute. `--only 1,7` makes only these places, `--stems <folder>` writes the song, all places together and every place by itself, `--picture <file.png> --from 12 --to 20` draws the places without the song.

A single film without a song still works as before: `node tools/film/sound.mjs films/minute/02-cable-car.json out.wav`, with `--only`, `--mute`, `--levels`, `--stems`, `--picture`, `--rows` and `--who`.

## Rules the owner has set

- The song is upbeat, and the film goes with its beats and pockets without looking jerky. Never cheap, never stock music.
- Nothing that has a throat: no laugh, no giggle, no cheer, no gasp, no murmur, no dog, no cat, no bird, and no loudspeaker that speaks or sings. One made by a computer is heard at once. What sounds is air, water, leaves, cloth, wood, metal, tyres, steps, crockery and bells. The test looks for it. So there are no gulls at Lands End, no birds at the zoo and no children on Steiner Street.
- Nothing begins because the lens comes near. Everything in the flat goes on from before the first second until after we have left. Every place is there with its first picture, as if it had sounded all the time.
- Calm. Wind is a breath, and no storm.

## The song

"Out of the kitchen window": D major, 128 beats a minute, 32 bars of 1.875 seconds, disco and funk with a guzheng that has the tune. The cuts of the film fall on the first beats of bars 9, 12, 14, 17, 20, 22, 25, 28 and 30.

- Bars 1 to 6, the flat: the guzheng alone and close, then electric piano, muted guitar, snapping fingers, heard as through a door that opens more and more. Everything stops for an eighth before the run up to the window.
- Bar 7, 11.25 seconds: the lens is through the kitchen window and the whole band is there. Bars 9 to 11, cable car: its bell answers the tune.
- Bars 12 and 13, high-rise: glass, vibraphone, two or three decibels less. Bars 14 to 16, Steiner Street: the street groove, a clavinet. Bars 17 to 19, zoo: bass and wood blocks play with each other, quieter again. Bars 20 and 21, de Young: the strings.
- Bar 22, Lands End: no beat, the sea draws back. Bar 23, 41.25 seconds: the wave strikes, and the band is back at its widest.
- Bars 25 to 27, Palace of Fine Arts: the tune in octaves. Bars 28 and 29, Legion of Honor: no drums, then only a few. Bars 30 and 31, Golden Gate: the widest harmony, the tune once more. Bar 32, 58.125 seconds: the last chord, gone at 60.

The notes stand in `tools/film/sound/music/score.mjs`, who plays them how in `feel.mjs` (swing, who is early and who is late, how hard each note is struck, by rule and not by chance), the faders in `levels.mjs`, the last desk in `master.mjs` (`WAY` says bar by bar how loud the whole is), and the instruments in `voices/`. `beats.json` lists the second of every accent and every gap for whoever sets pictures to it; `music.mjs --beats` writes it anew.

What the instruments are: strings as waves that run to and fro and as sums of their partials, plucked at a place, in two directions that fade at different speed; the electric piano as a tine in front of a magnet that bends its wave the more the harder it is struck; the vibraphone as bars with partials at 1, 4 and 10; the strings as fourteen players with a bow, a fiddle and a vibrato of their own; cymbals as hundreds of partials; rooms as boxes with walls and a steel plate. Everything in tune to two cents.

Measured: -14.0 LUFS over the minute, peaks below -1.2 decibels, every stroke within a few milliseconds of its place, -4.3 decibels an octave from 80 Hz to 10 kHz as in good records, nothing lost in one loudspeaker but half a decibel.

## The ten places

`tools/film/sound/minute.mjs` has one line for each shot: which layers sound there and how loud each of them is, how far the place stays below the song (`under`, twelve to fourteen decibels), and what the song asks of it.

1. A home: water runs into the large teapot, soup simmers, a newspaper, bricks, a knife that comes through a mooncake onto the plate; the clock ticks on the second and fourth beat. Out of the window: the tree, the washing in the wind, the streets.
2. The cable car: the rope under the street, wheels, joints, brake, old oak, and its bell together with the bell of the song.
3. Downtown: the wind round a tower, the street deep down, an old streetcar.
4. Steiner Street: leaves, a car in the next street, tennis far away in the park, a stroke every three beats.
5. The zoo: a giraffe strips leaves off a twig and grinds them, zebras pull at the hay, hooves come down in the time of the bar; the ocean behind the dunes.
6. de Young Museum: our own steps on gravel, one to every beat, somebody else at a pace of their own, the fountains of the concourse.
7. Lands End: the swell on the rocks. The water runs back, there is almost nothing, and the wave strikes with the first beat of bar 23; then drops rain down and the rest runs off.
8. Palace of Fine Arts: the jet in the lagoon, small waves at its edge.
9. Legion of Honor: steps in the court, one to every beat, and the walls that answer.
10. Golden Gate Bridge: wind, tyres on the joints of the deck, the ocean far below. When the last chord rings out the fog horn answers once, on its D.

A walk of 1.3 metres a second has one step to every beat of this song. So where the lens goes like somebody who walks, the steps go in time, and the picture was not changed for it.

In the gaps of the song the places come up by three decibels, in long ones by two. Whatever stands out of its place by more than three decibels is held back by two thirds of the rest, whether it is the moment inside the cable car or the wave. The song itself is never turned down for a place.

## How a sound gets to its place

`scene.mjs` asks the film of a shot where the lens is and how it is turned, 240 times a second, and where the cable car stands. The windows, the tree, the cable car and the bridge are looked for in the film, so a changed shot needs no new sound plan. What the song asks for (when a bell rings, when a foot comes down) comes as a cue from `minute.mjs`, in seconds of the minute, and is handed on in seconds of the shot.

`world.mjs` reads the same files as the page (`public/world`): streets with their kind and speed, trees, cable lines, rails, fountains, the height of the ground. From them it works out, twenty times a second, how much traffic, leaves and water arrives from the left and from the right. Without these files there is a warning, and only the air is heard.

`space.mjs` puts a sound where its thing is: quieter and duller with the distance, first at the near ear and then at the far one, with the shadow of a head between them, higher when it comes and lower when it goes, thrown back by walls, and ringing on in rooms.

`mix.mjs` and `levels.mjs` are for a film without a song: who leads when, and one handle for each layer. Such a film lies at -20 LUFS.

## What is what, and where its figures come from

- Air (`layers/air.mjs`): three bands of noise that breathe in slow gusts, the strongest between 200 and 800 Hz, above that each octave weaker than the one below.
- Streets (`layers/traffic.mjs`): 22 vehicles pass again and again, nearer and further, and behind them everything that is too far away to be told apart. The spectrum is that of the European standard for traffic noise (EN 1793-3). The test compares third by third of an octave and allows five decibels.
- Leaves (`layers/leaves.mjs`): hundreds of tiny taps and slides a second and no even hiss. How many trees stand how near comes from the city's list of trees.
- Tea and soup (`layers/home.mjs`): bubbles. One of radius r sings at 3.26 / r hertz (Minnaert 1933) and dies away as in van den Doel 2005. In the teapot the column of air above the water adds its note, which rises as the pot fills.
- Washing (`layers/washing.mjs`): the lines of the yard, piece by piece from the same list as the picture (`yards/hang.js`), moved by the same wind (`yards/wind.js`).
- Cable car (`layers/cable.mjs`): the rope in its trough, wheels and joints from the car's own movement in the film, the lever, the wooden brake, and a bronze dish. Under the song the dish is founded to E, A, G and D.
- Steps (`layers/steps.mjs`, `street.mjs`): on gravel a few dozen stones a step under heel and toe; on stone a hard sole and a court of 23 metres.
- Zoo (`layers/zoo.mjs`): where giraffe and hay are comes from the zoo's own list (`regions/lake-merced/zoo/places.js`).
- Sea (`layers/surf.mjs`, `water.mjs`): the swell comes every 10.4 seconds, as in the picture (`src/world/ground/breakers/place.js`), and strikes at the second that the film gives its wave (`cast.sea.breaks`).
- Fog horn and church (`layers/bells.mjs`): the bridge district describes its horns but publishes no notes; the one of the south tower is estimated from the length of its trumpet.
- Tennis (`layers/rally.mjs`), fountains (`layers/park.mjs`).

Not heard in the minute but still there for a film that comes by: Grant Avenue, the church of Washington Square, Powell Street, the harbour, the dome of the rotunda, and the electric car of the crooked block, if somebody says where it stands (`standsOf` in `scene.mjs`; only the cable car has somebody now).

## In the film's file

The browser that records the films also packs the sound: AAC, 192 kbit/s, two sides. Where it cannot, Opus is used. The packed sound is unpacked again and laid over the original, so that a shift would be known and written into the file. If packing pushes a peak over -1 decibel, everything is packed once more, quieter by just that much. Pictures and sound lie in turns of half a second (`into.mjs`, `join.mjs`, `src/app/film/mp4.js`). The shots are joined first and get their sound together: pieces that have a sound already are not joined.

## The test

`node tools/soundtest.mjs` needs no browser and takes about two minutes. It looks at the instruments of the workshop, at the first three shots as films of their own, and at the whole minute: length to the sample, loudness, peaks, jumps, standing part, both sides, lone tones, the same result the second time; how far each place and each bar lies under the song; whether bell, steps, tennis and wave fall on their beats; whether every place is there with its first picture; whether the cuts of film and song agree and `beats.json` is the one of today; and whether picture and sound keep together in a file within a millisecond.

## What only an ear can judge

- Whether the song makes one happy, and whether its tune stays. Whether the strings are strings and the snare is a snare.
- Whether the drop at 11.25 seconds and the landing at 41.25 are as large as the picture there.
- Whether the places are there without getting in the way. All of them: `under`. One of them: its line in `minute.mjs`.
- Whether steps in time with the beat are elegant or too much. Gone: take `steps` out of lines 6 and 9.
- Whether the fog horn is a good last word. Gone: take `horns` out of line 10.

# The sound of the film

Every sound of "As the Parrot Flies" is worked out on the processor from the film's own plan: no recordings, no downloads, no music. The same film always gives the same sound, sample for sample. The score is the table "What one will hear" in [showcase.md](showcase.md); the plan of a film is explained in [film.md](film.md).

Nobody who built this could hear it. It was measured, drawn and compared with published figures. The last word belongs to an ear; what only an ear can judge stands at the end.

## Make it

```
node tools/film/sound.mjs films/showcase.json .cache/film/sound/showcase.wav
node tools/film/sound.mjs films/showcase.json .cache/film/sound/showcase.wav --into renders/showcase.mp4 --out renders/showcase-sound.mp4
```

The first line makes the sound: 48 kHz, 24 bit, two sides, as long as the film, in about a quarter of a minute. The second puts it into a finished silent film and leaves every picture as it is.

A WAV that exists already is used as it is. After a change of the film or of a handle make it anew first.

`--begin 12.5` says that the film's file is only a part and begins at that second. `--only bee,car` and `--mute calls` choose layers, `--stems <folder>` writes each layer as a file of its own, `--picture <file.png> --from 12 --to 20` draws what one would hear, `--rows <file.png>` draws how loud each layer is.

## The handles

`tools/film/sound/levels.mjs` has one line for each thing one hears, in decibels: 0 is as built, 6 clearly louder, 10 about twice as loud, `null` leaves it out. The last line of that file says how loud the whole film is (-16 LUFS) and what the peaks stay below (-1.5 decibels). To try something once: `--levels wind=-3,bee=2`.

## How a sound gets to its place

`scene.mjs` asks the film where the lens is and how it is turned, 240 times a second, how fast the city runs, and where everybody of the cast is. No second is typed in: the moments (the bell, the bee's start, the car, the windows, the roost) are looked for in the film, so a new route needs no new sound plan. What is not in the film stays away with its sound.

`space.mjs` puts a sound where its thing is: quieter and duller with the distance, first at the near ear and then at the far one, with the shadow of a head between them, higher when it comes and lower when it goes, thrown back by walls, and ringing on in rooms. The two ears sit on the lens and turn with it.

Slow motion pulls the sounds of the city down like a slowed tape, but not all the way: at a twentieth of the speed a true tape would leave only rumble. When something happens follows the city's time exactly; how low it sounds follows it by a share that differs from thing to thing. The wind at the lens keeps the time of the lens. When the city runs faster than life nothing squeaks, there is only more of it.

`passing.mjs` reads the roofs and trees along the way from the same files as the page (`public/world`). They make the swells and lulls of the wind. Without these files there is a warning, and the wind is only wind.

`mix.mjs` holds who leads when (`leads`). The others step back by 3 to 7 decibels, only while the leader really sounds. From the first movement of the lid everything fades, and with the closed lid there is silence to the last sample.

## What is what, and where its figures come from

- Wind and what passes (`layers/wind.mjs`): a roar with its weight between 60 and 500 Hz, above that each octave 3 to 7 decibels weaker than the one below. Wind at a microphone out of doors falls by about 8 an octave (26.7 a decade, a paper at Brigham Young University); ours is a little brighter on purpose, or it would only rumble. Gusts within gusts, a swell on the side where a roof, a crown or a tower goes by, and a moment of stillness behind it. The beats of the bird ahead can be felt in it. Where the lens shoots straight up after the flat, the air strikes both ears from above. Beside the gull it stops within a tenth of a second and starts again as suddenly; when the lens comes to rest at the top the wind drops within half a second, and the horn and the gulls stand in the stillness.
- Wings (`layers/wings.mjs`): each beat follows the beat of the bird in the picture. The stroke down pushes air, the vanes shake in it, on the way up the feathers open and rattle softly. The strength lies round 500 Hz to 1 kHz and falls away above. No figures were found for parrots; of owls that fly past nothing could be measured above 6.3 kHz (Brandenburg University of Technology), and theirs are the softest wings there are. Half shut wings (at a door) beat smaller, higher and softer, tucked ones are still, and on the perch each wing shuts when it shuts in the picture. In the flat the parrot calls from the window, comes in from the left, passes over our heads and is gone to the right; the lens turns after it. Down the brick wall it leads between the windows and steps back before each of them. The thirteen that start with us are heard one by one round the leader. The ninety at the end are one rush, as loud as their cries for the moment in which they come round us, and only a breath once ours sits. The seven pelicans before the sun beat their wings twice each, one after the other: soft and deep, brought near by the long lens.
- Calls (`layers/calls.mjs`): cherry-headed conures. A stack of overtones over 0.6 to 1.3 kHz, strongest between 2 and 5 kHz, whose pitch trembles 45 to 80 times a second; screams in two syllables, short cries in flight, small talk and murmurs on the branch. Every bird has a voice of its own. Ours calls when it turns its head round to us. The ninety at the end are a crowd: up to a hundred cries a second, each from the place where one of them flies, so that it swells as they come round us; whoever sits only chats, and two murmurs are left before the lid. After published descriptions and sonograms of parakeets of this family. So that nobody calls with a shut beak (gulls closer than six metres too), `node tools/film/sound/beaks.mjs films/showcase.json --write` writes down how far each is open at which second (`tools/film/beaks.json`), and `route.mjs` puts that into the film: when the route moves the calls, first the one, then the other once more. A bill opens in one go for each call and dips a little between two syllables; where the city runs fast it only opens and shuts. The test compares file and film with the calls.
- Gulls (same file): western gull after a sonogram of the National Park Service: three notes a second, an arch from 1 to 1.55 kHz, the first overtone strongest. They call from where one sees them: on the way straight up each says something as we pass it, the one at the window only a word while it looks in, and the long call at noon comes from the nearest. Where the lens slows down beside one of them the others are silent and everything steps back by 9 decibels: air over its feathers to the left and right of it, the tips of the long ones tremble about thirty times a second in short flurries, and when it has looked round it says its commonest call, one low word ("a low, piercing keow", Cornell Lab of Ornithology), lowest tone up to 800 Hz, the first overtone strongest. The moment is found in the film: the lens slower than 25 metres a second and sharp on something closer than four. As soon as a gull of the cast hangs there the sound sits on it.
- Bee (`layers/bee.mjs`): 230 strokes a second (honeybees: 210 to 240), two pushes of air for each. In slow motion there are fewer strokes, down to a purr of which one hears every one. It sways as it turns, and is brought forward on its flight to the car, because the eye follows it there.
- Electric car and the line before and behind it (`layers/car.mjs`): the orders of a motor with a gear of 9 to 1, the soft chord that warns people at walking pace, a brick under the tyres every ten centimetres, a relay as indicator, leather. The four others idle.
- Cable car (`layers/cable.mjs`): the rope in its trough, the lever's pawl from the car's own movement, jaws that take hold, wheels, and a bronze dish of 26.5 cm with tones at 1 to 2.6 to 4.8 to 7.5, each of them double.
- Church (`layers/bells.mjs`): one stroke of a bell of about a ton: hum, prime, minor third, fifth, octave and the row above, in pairs that beat. Its pitch falls as we pass.
- Fog horns (same file): the bridge has two tones in the middle and a lower one at the south tower, as the bridge district describes them. Their notes are published nowhere; ours are estimated from the length of the trumpets. A little more of their overtones is left than two kilometres of air would leave, so that a small loudspeaker plays them too.
- Bridge (`layers/bridge.mjs`): since its railing was renewed in 2020 it sings in a west wind, between 280 and 700 Hz, mostly near 440. The chord goes with us over the evening city until the first window.
- Coffee (`layers/coffee.mjs`): each bead of water that is drawn makes its click and mostly a bubble. A bubble of radius r sings at 3.26 / r hertz (Minnaert 1933) and dies away as in van den Doel 2005.
- Flat (`layers/home.mjs`): the clock on the wall over the breakfast table, five ticks a second of the city's time, a spoon on a cup, a newspaper that is turned over as its reader looks up (or goes back to it, if a tower of bricks hangs in the air just then), a tower of toy bricks that a child has knocked over (`bricks` in the film's entry `flat`): the knock lies behind us and has become a long low note between 150 and 300 Hz, two bricks touch in the air, deep and slow, and nothing reaches the floor as long as we are there, the nets at both windows, and the purr of the cat, 25 to 28 knocks a second of its own time, brighter when it breathes in.
- People (`layers/voices.mjs`): a throat and a mouth, no words. Vowels bend towards the consonant beside them, phrases rise at the stressed syllable and sink to the end. Their average over 40 seconds was laid over the published average of speech (Byrne and others 1994), third by third of an octave from 160 Hz to 8 kHz: the man's voice lies within 5 decibels of it, the woman's within 5 but for the gap between her two lowest tones. The s and sh are about as loud against the vowels as in the two reading voices of this computer. The dictation of the same computer takes them for speech (three quarters as many words a second as from somebody who reads aloud; from noise of the same colour and rhythm it gets a quarter) but is sure of none of them: a murmur without words, as it should be. On the stairs of the crooked block they talk, laugh and take pictures; on Grant Avenue we fly past a game with tiles, somebody who laughs, the open door of a restaurant, guests behind the show windows on both sides, people in talk, and a tyre on wet asphalt.
- Three windows (same file): homework and a pan, cards and tea, a television and linen, each dulled by its pane and clearest when the lens stands before it. What they do is heard when the picture shows it, by the seconds the film gives them: the child looks up and hums a question, whoever explains breaks off as they look up too, the card is heard when it touches the table, one of them laughs, a head sinks with a breath, the cloth rustles as it goes over and gives a soft thud when its halves meet.
- Washing (`layers/washing.mjs`): the five lines of the yard, piece by piece from the same list as the picture (`yards/hang.js`), moved by the same wind (`yards/wind.js`). A sheet pushes much air, a sock hardly any, poplin cracks at its hem and terry does not. The line we fly along stands in a gust, the one below it in a lull. The big flap comes when the gust in the picture lifts the striped cloth beside the gap.
- Feathers and breath, leaves, crickets (2.8 and 4.6 kHz), the Bay Bridge far off: `close.mjs`, `air.mjs`, `bridge.mjs`.

## In the film's file

The browser that records the films also packs the sound: AAC, 192 kbit/s, two sides. Where it cannot, Opus is used. The packed sound is unpacked again and laid over the original, so that a shift would be known and written into the file. Packing can also push a peak up: if one goes over -1 decibel, everything is packed once more, quieter by just that much. Pictures and sound lie in turns of half a second (`into.mjs`, `join.mjs`, `src/app/film/mp4.js`). A film without sound comes out exactly as before. Pieces of a long film are joined first and get their sound afterwards.

## The test

`node tools/soundtest.mjs` needs no browser and takes about half a minute. It makes the whole mix once and every second layer again and compares them, looks for jumps, for a standing part, for peaks and for silence after the lid, asks whether the wind is a roar and not a hiss, whether opening and ending stay still and the great flock is heard when it comes round, at each stretch whether the leader can be heard through everything else, whether it holds its own on a telephone (one loudspeaker, nothing below 400 Hz) and whether anything gets lost when both sides are added up, and reads back from a film's file when each picture and each packet of sound is due. `--table` prints how loud each chapter is and who leads when.

## What only an ear can judge

- Whether the parrots sound like parrots or like a machine that screams. Their figures are right; charm is not a figure.
- Whether voices without words are pleasant or uncanny, most of all where time is slow: on the stairs from 14 to 20 s and behind the three panes.
- Whether the bee inside the car is close enough to be exciting and far enough not to annoy.
- Whether the wind reads as speed. It was an even hiss once; since then it is quieter, darker and has gaps.
- Whether the chord of the bridge is wonder or music. If it is too much like music: `bridge=-4`.
- Whether the call from the kitchen window at 32.6 s is a joy or a fright. If it is a fright: the first line of `ours('guest', …)` in `calls.mjs`.
- Whether the breath held beside the gull (37.5 to 38.2 s) is a wonder or a hole, and whether its word is charming. Louder or softer: `gulls`.
- Whether the long low note under the falling bricks (34 to 35 s) is time standing still or just a hum. Softer or gone: `0.055` in the paragraph about the tower in `home.mjs`.
- Small loudspeakers. By the numbers every leader except the fog horn at 38.8 s holds its own on a telephone. But the wings, the purr and the horns live partly below 150 Hz, and how much of their weight one misses there only trying tells.

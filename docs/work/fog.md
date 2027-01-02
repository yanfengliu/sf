# Fog

There are two fogs. The live one (`src/engine/fogbank.js`) runs while somebody walks through the city and has to be quick. The other one (`src/engine/fog/`) is for finished pictures of a film: it is loaded only when a shot has `"mist": 1` in its plan, and the live city never pays for it.

Both ask the same map how far every place lies behind the open ocean (`public/world/fog.bin`, made by `tools/bake/fog.mjs`), and both follow the same number: how many metres of way the front has come (`uFog.x`, by the hour or by the event `fog`).

## The fog of a film

| file | what it does |
|---|---|
| `noise.js` | a block of cloud, 128 x 128 x 128, made on the card: rounded heads, threads, slow swells |
| `flow.js` | the stream: how fast and where to the air goes over sea and hills, and how far back each bit of air was some seconds ago. Worked out once for a shot, in about a second, on the processor. Also how high the shade of the hills reaches |
| `shape.js` | how thick the fog is at a place: a smooth bed (one number every 24 m, drawn anew for every picture) with heads of 430, 118, 36 and 11 m on it, threads where it is torn, a pile before each tower and two rows of eddies behind it |
| `light.js` | the light inside: two blocks of space (cells of 8 m near the lens, 36 m round about) that are asked for every picture how thick the fog is, how much of it lies towards the sun, how much light is thrown about there (nine times over) and how much of that goes to the lens. The lamps of the bridge are sources of light in it as well |
| `film.js` | the march at full size, laying it over the picture, the shade it throws on what stands in it and the light it throws up at what stands above it |
| `stage.js` | the strait with nothing but water, hills as heights and the real bridge: a page of 2 to 3 GB instead of 12 |

Everything follows from the second of the film alone. Nothing is carried from one picture to the next, so the same second always looks the same and pieces that are drawn apart fit together.

Where it can stand: the two blocks and the map of the stream are laid before the camera in the middle of the shot (`lay()` in `light.js`); for the Golden Gate they have a fixed place (`GATE`). The fog ends where that map ends, about six kilometres from its middle, so a shot should not look from high above far beyond that.

What a plan needs: `"mist": 1` beside `name` and `hour` of the shot, and usually an event `{ "t": 0, "fog": 0.25, "over": 0.01 }`, because the hour alone brings the fog of a day in June. 0.25 is a sea of fog in the strait with the towers looking out of it, 0.08 a long low bank off Lands End.

The sky's light in the fog is paler than the sky itself (`paler` in `light.js`, half of the way to grey). With the plain blue of the sky the shade on the fog looked violet; on photographs of such an evening it is slate blue, because haze lies over it and an eye that looks at so much white takes it for white.

What it costs in a recording of 3840 x 2160 on the card of this desktop, beside other programs: about 65 ms of light for each picture and 50 to 80 ms for each moment of the shutter, so 2 to 3 seconds for a picture of 32 moments. The step of the march (`dt` in `film.js`) is the knob: twice as long is half as dear, and then thin lines like grain in wood begin to show on the lit heads. The block of cloud holds half floats for the same reason; with 256 steps the heads stood in terraces of twelve centimetres.

How still it is: of ten pictures in a row, a sixtieth of a second apart, a spot in the fog changes by half a step of 255 on average, and 99 of 100 spots by less than three, while the fog moves on by seventeen centimetres.

`node tools/fogtest.mjs` reads every shader of it without a card and checks the stream, the place and the row of lamps.

## Lamps ahead of the sun

The event `lamps` (docs/work/film.md) adds degrees to how dark the lamps think it is (`engine.early`). The lamps of the Golden Gate Bridge hang on one line and come on one after the other, from the city to Marin; that is so in the live city too (`ROW` in `src/engine/lamps.table.js`). Against a sky that is still bright a lamp is only a small bright point; in the fog of a film it also makes a ball of light round itself, and that is stronger than it would be in truth (`GLOW` in `film.js`).

## The sky near sunset

The sky of this model was a little green close to the horizon in the last hour of the day. The reason was the ozone: the amount that makes the blue hour right is more than there is, and it took the red and the yellow out of the long way through the air. Now there is as much as in the books while the sun is up, and the old amount from two degrees below the horizon on (`AIR` in `src/engine/sky.js`). The colour of the sunlight itself has stayed as it was.

## The edge of the hills' shade

The sun is half a degree wide, so the shade of a hill has a soft edge that grows with the distance: 9 m after one kilometre. `src/engine/afar.js` keeps for every place how far away the ridge is that shades it, and softens by that. It costs 36 MB on the card and no time that can be measured.

## Seeing it without the city

`src/engine/fog/stage.js` is the page for all of this: `?live` shows the live fog there instead.

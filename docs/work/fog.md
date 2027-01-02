# Fog

There are two fogs. The live one (`src/engine/fogbank.js`) runs while somebody walks through the city and has to be quick. The other one (`src/engine/fog/`) is for finished pictures of a film: it is loaded only when a shot has `"mist": 1` in its plan, and the live city never pays for it.

Both ask the same map how far every place lies behind the open ocean (`public/world/fog.bin`, made by `tools/bake/fog.mjs`), and both follow the same number: how many metres of way the front has come (`uFog.x`, by the hour or by the event `fog`).

## The fog of a film

| file | what it does |
|---|---|
| `noise.js` | a block of cloud, 128 x 128 x 128, made on the card: rounded heads, threads, slow swells |
| `flow.js` | the stream: how fast and where to the air goes over sea and hills, and how far back each bit of air was some seconds ago. Worked out once for a shot, in about a second, on the processor. Also how high the shade of the hills reaches |
| `shape.js` | how thick the fog is at a place: a smooth bed (one number every 24 m, drawn anew for every picture) with heads of 430, 118, 36, 11 and, close to the lens, 4 m on it, threads where it is torn, a pile before each tower and two rows of eddies behind it |
| `light.js` | the light inside: two blocks of space (cells of 8 m near the lens, 36 m round about) that are asked for every picture how thick the fog is, how much of it lies towards the sun, how much light is thrown about there (nine times over) and how much of that goes to the lens. The lamps of the bridge are sources of light in it as well |
| `cars.js` | the clouds of light that the cars on the bridge carry with them: the same cars whose lamps one sees as points from afar (`src/world/things/night/streams.js`), at the same place in the same second |
| `glare.js` | the small ball of light that lens and air make of every lamp of the bridge, and the red lights on top of its towers: without it a lamp against the bright evening sky is a pale dot, and nobody sees the row come on |
| `film.js` | the march at full size, laying it over the picture, the shade it throws on what stands in it and the light it throws up at what stands above it |
| `stage.js` | the strait with nothing but water, hills as heights and the real bridge: a page of 2 to 3 GB instead of 12 |

Everything follows from the second of the film alone. Nothing is carried from one picture to the next, so the same second always looks the same and pieces that are drawn apart fit together.

Where it can stand: the two blocks and the map of the stream are laid before the camera in the middle of the shot (`lay()` in `light.js`); for the Golden Gate they have a fixed place (`GATE`). The fog ends where that map ends, about six kilometres from its middle, so a shot should not look from high above far beyond that.

In a film of one unbroken shot the fog gets a chapter of its own: two entries under `shots` and one `camera` for the film. The lens goes on through both of them unbroken, and `"mist": 1` stands only in the second. `mist` does not fade, it is either one fog or the other, so lay the change where nobody can see it: at a moment when the strait is hidden, or with no fog at all on both sides. `"fog": 0` is not yet none, a bank still lies far out on the ocean; `"fog": -0.15` is. Blocks, map and stream are laid for the camera in the middle of that chapter, so let it begin as late as you can. Give the event that sets the beginning `"t": -1`; with `"t": 0` the first picture of the chapter still has the fog of the hour.

Open: where hours pass within a chapter (`hour` at the points of the camera) the shade of the hills on the fog stands still as long as the sun is within 1.5 degrees of that in the middle of the chapter, and it jumps when that begins and when it ends. To do: `index.js` hands over no sun for such a chapter, `q.dial.hour(0) === q.dial.hour(q.length) ? sunAt(...) : null`, and `film.js` works the shade out for every picture, `> 1e-9` in place of `> 2.5e-7`. Until then let the hour stand still while the fog is in the picture.

What a plan needs: `"mist": 1` beside `name` and `hour` of the shot, and usually an event `{ "t": 0, "fog": 0.25, "over": 0.01 }`, because the hour alone brings the fog of a day in June. 0.25 is a sea of fog in the strait with the towers looking out of it, 0.08 a long low bank off Lands End.

The sky's light in the fog is paler than the sky itself (`paler` in `light.js`, half of the way to grey). With the plain blue of the sky the shade on the fog looked violet; on photographs of such an evening it is slate blue, because haze lies over it and an eye that looks at so much white takes it for white.

Over a sea of fog the air is damp. `damp()` in `film.js` lays a thin layer over it, thickest below 70 m and a third of that 45 m higher up. How much light gets through has a closed form, so it costs no steps. What lies miles behind the bridge takes on the colour of the horizon from below: the foot of downtown loses a third of its own light, its roofs and the bridge next to nothing. Without it the city was as sharp and dark nine kilometres away as the bridge, and the woods of the Presidio stood black behind the fog as if cut out. A bank out at sea has none of it (the front has to have come 1300 to 2400 m).

What it costs in a recording of 3840 x 2160 on the card of this desktop, beside other programs: about 30 ms of light for each picture and about 80 ms for each moment of the shutter, so about 2 seconds for a picture of 24 moments and 2.5 for one of 32. In the whole city such a picture of 24 moments took 2.2 to 3.4 seconds with everything in it. Once for each page the driver needs about 5 seconds more to build the light with the wide half-shade. The step of the march (`dt` in `film.js`) is the knob: twice as long is half as dear, and then thin lines like grain in wood begin to show on the lit heads. The block of cloud holds half floats for the same reason; with 256 steps the heads stood in terraces of twelve centimetres.

How still it is: of ten pictures in a row, a sixtieth of a second apart, a spot in the fog changes by half a step of 255 on average, and 99 of 100 spots by less than three, while the fog moves on by seventeen centimetres. With the camera of the last shot of the minute moving as well, sixty pictures in a row show no jump: a spot leaves the line between its neighbours in time by 0.7 of 255 on average with twelve moments of the shutter, one spot in a thousand by five, and the brightness of the whole picture goes on in steps of less than 0.01.

`node tools/fogtest.mjs` reads every shader of it without a card and checks the stream, the place and the row of lamps.

## Lamps ahead of the sun

Along the roadway of the bridge the layer lies lower and is thinner, here more and there less, as if the bridge combed it (`comb` in `shape.js`). Without it the far half of the roadway was gone under sixty metres of fog and not one of its lamps came through; now about thirty of seventy-five stand free, ten glow in the fog and five can be guessed.

Opposite a low sun the sky over the horizon is rose and grey. The model of the air counts with four colours, and theirs came out yellow, with a breath of green between the yellow and the blue above; the table of the sky (`skyview` in `src/engine/sky.js`) takes that out with one factor, most when the sun stands between four degrees over and one under the horizon, nothing from ten degrees on. It costs nothing, because the table is drawn only when the sun has moved, and the live city has it too.

The event `lamps` (docs/work/film.md) adds degrees to how dark the lamps think it is (`engine.early`). The lamps of the Golden Gate Bridge hang on one line and come on one after the other, from the city to Marin; that is so in the live city too (`ROW` in `src/engine/lamps.table.js`). Against a sky that is still bright a lamp is only a small bright point; in the fog of a film it also makes a ball of light round itself. The bright middle of that ball is drawn by the march (`lampsNear`), the wide part comes out of the blocks of light: there it grows weaker with the distance and not with its square, because in fog light is thrown on and on, and so the fog glows from within also where no lamp can be seen. It is about 600 times stronger than in truth (`GLOW` in `film.js`): while the sky still has three thousand lux, a lamp of 16,000 lumens cannot be made out in fog at all, and on photographs in which the bridge glows out of the fog it is an hour later.

## The sky near sunset

The sky of this model was a little green close to the horizon in the last hour of the day. The reason was the ozone: the amount that makes the blue hour right is more than there is, and it took the red and the yellow out of the long way through the air. Now there is as much as in the books while the sun is up, and the old amount from two degrees below the horizon on (`AIR` in `src/engine/sky.js`). The colour of the sunlight itself has stayed as it was.

## The edge of the hills' shade

The sun is half a degree wide, so the shade of a hill has a soft edge that grows with the distance: 9 m after one kilometre. `src/engine/afar.js` keeps for every place how far away the ridge is that shades it, and softens by that. It costs 36 MB on the card and no time that can be measured.

That map speaks from half a kilometre before the lens on. Closer by the ordinary shadow maps speak (`src/engine/shadows.js`), and they let every edge go within ninety centimetres at most: on the north tower of the bridge the shade of a ridge a mile off ended in a line as if cut with a knife. In a film they now look for whatever stands more than 200 m towards the sun in a circle as wide as the sun is from there, up to twelve metres, and count how much of it is hidden (`awaySun`). A map knows only the first thing in every line; so below the edge of the ridge, where part of the sun still looks over it, posts and walls nearby are asked for just over the ridge. The ground, the houses and the bridge get it in a program of their own (`SUN_AWAY`, `light-solid-film` in `renderer.js`), which is built with the first finished picture of a film; so for a visitor nothing changes, neither a picture nor the time the driver needs. Hangers, people and water keep the narrow edge. `node tools/shadowtest.mjs` works the edge out without a card.

## Seeing it without the city

`src/engine/fog/stage.js` is the page for all of this: `?live` shows the live fog there instead.

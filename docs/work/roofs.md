# The roofs

What stands and lies on the flat and the pitched roofs of the city: flues, vents, chimneys, skylights, hatches, dishes, aerials, machines, solar panels, terraces with furniture, washing, cables, and the surface itself with its laps, patches and stains. `src/world/assets/roofs.js` and `src/world/assets/roofs/`, the models of pipes, chimneys and skylights also in `src/world/assets/furniture/roof.js`.

## The rule

Nothing is stored as a list. `plan.js` lays out a roof from the record of its house and its seed: the same on every visit, the same near and far. It knows eight sorts of houses (wooden, row, flats, condominiums, shops, offices, works, public) and what each of them has on top.

`floor.js` knows where there is room: the level parts of the roof, its edges and light wells, the boxes that the laser scan saw there, and what the house itself has already put up. A thing is only placed where its whole outline fits, with a gap to everything else, and it stands on the surface below it.

What the laser scan saw comes first. A box below the height of a shed is a stand-in in the house (`buildings/house.js`): here a chimney, a skylight, a stair head or a machine of that size takes its place. The corners of such a box carry 64 more in the number of their material, and the shader of the houses lets the box go exactly as fast as the real thing comes (`instead.js` tells it by squares of 160 m). A visitor whose roofs have not come yet still sees the boxes.

Then come the things that belong together: flues over the kitchens, vents over the baths, a hatch or a stair head, skylights over stairs and wells, one drain at the lowest place, cables from the aerial and the dishes to the edge, gas pipes to the machines. Each group draws its chances from a row of numbers of its own, so that a change in one of them does not move all the others.

No roof stays empty for ten metres. In the widest bare places of a roof over 60 m² (`bare()` in `plan.js`) rain has stood, a leak was mended and whoever did it has walked back to the door with tar under the soles, a bath below is aired, a folding chair or a stool was forgotten; and along one edge of every second one runs a cable, straight, a hand's breadth or two from the wall, over the parapet at both ends and down the corner of the house (a cable lying across the roof in bows read as a crack). On 1,601 such roofs there are 1.3 puddles, 0.5 repairs, 0.3 loose cables and 22 things a roof.

Large houses have plant: cooling towers, air handlers, ducts on legs, screens of louvres round them, several drains, slabs to walk on, rails along the edge for the machine of the window cleaners on towers of ten floors and more, aerials of the telephone companies on posts.

On four of five terraces with a table somebody has been a moment ago: a bowl of oranges and a book lie in the middle, where nobody's arms are, and before one of several chairs stand plate and cup, half the time with a jacket over its back. That chair is taken: `terraceOf()` does not offer it to anybody. Whoever sits on the others finds the edge of the table free for forearms, cup and plate, which the test compares with the poses of the folk.

Tall houses of flats often stand back towards the top. Where a wall higher than a door rises from a level part more than twenty metres up, that part is somebody's terrace (`steps()` in `plan.js`): a railing of pipes on weights along every side from which one could fall more than 90 cm, tubs with shrubs at the railing and at the wall, a table with chairs and an umbrella or two loungers, on some of them lamps on a wire from the wall to two posts. Edges that go on in one line are one edge for the railing.

In Chinatown people live over the shops and offices: there most of the old houses of more than two floors count as flats and have their chimneys, flues and stairs with skylights, and on their roofs are pots with herbs, buckets, stools one in the other, washing on lines between two posts, and on some the pole for the flag of a family association behind the middle of the front.

`famous.js` holds the few roofs that belong to landmarks and not to houses: those of Saints Peter and Paul where the laser scan has them, the flat one over the aisles behind its parapet, the flat one of the low nave that stands on it, the low one over the sacristy.

## Near and far

A thing within its reach (30 to 260 m, longer through a long lens) is a model with three levels of detail (`near.js`, `models.js`); beyond that it is one to eight boxes and bars of the same size in the same place (`far.js`, the table in `kinds.js`). The two dissolve into each other. Both read the same table on the graphics card (`table.js`), one row for each thing.

The things of a block lie on the card in the order in which they are left out with distance (`sort` in `kinds.js`): large things first, then boxes, then boxes with bars, then bars alone, then the small things that only the blocks nearby have at all. So one call draws a whole block, and what is left out is always the end of the row. A block costs a camera one or two calls for its boxes and one for its bars.

Each camera, the four shadows and the eye, keeps the blocks that it sees (`Sight` in `roofs.js`) until something has come or gone or until it has moved by some metres or turned by a degree and a half; what lies just beside the picture is therefore drawn along. While the eye rests or moves a little nothing is counted and nothing is sent.

A visitor sees everything on the roofs to 1,100 m and bars to 450 m, as the lens counts; a film sees both to 1,500 m. Into the second shadow go the things within 90 m, into the third boxes to 330 m, into the last one only what is a metre large, to 600 m, and no bars: a dot of that shadow is half a metre wide.

Bars, cables, guy wires and pipes thinner than a pixel are ribbons one pixel wide that cover their share of it, drawn over the finished light (`lines.js`, `BAR_FRAG` in `far.js`), so that they neither break up nor shimmer. Their shadows leave out as many dots as they are thinner than one.

The surface of the roofs near the eye is a covering of its own over the plain one of the house (`skin.js`, `cover.js`): gravel, rolled sheets with laps a metre apart, white coating, aluminium paint, foil, smooth tar. Aluminium paint is dull and differs from sheet to sheet, its laps have bled through as dark lines, and no white is brighter than 0.56. Each has its age, its patches, the rings of old puddles towards the drain, tar at the walls, moss at the north side, sheet metal with joints on the parapet; from a few metres one sees the silt that a puddle leaves at its rim, the leaves that the rain has carried to the drain, what the gulls have left, and rust that has run down from an old cap. On one roof in twelve the deepest puddle still holds water and mirrors the sky. Black mastic lies around the feet of the pipes of most white roofs. Some laps are tarred over by hand. Pitched roofs get shingles, slates, shakes or half-round tiles, in rows with dark troughs between them, with ridge, valley, gutter and fascia (`slopes.js`); the ridge of a slate roof is a roll of sheet metal, and strips of it run along its gables. Farther away the plain roof of the house has the same mean tone.

The covering itself is worked out by one function for near and far, `roofed()` in `above.js`: gravel with lanes worn by those who walk there, sheets in rows with their laps and here and there a band of tar, patches over old leaks, hollows with silt, dirt at the foot of everything that stands, the part that was laid at another time. The houses seen from far away (`../../town/material.js`) ask it always, the surface near the eye (`cover.js`) as soon as a pixel is broader than three to eight centimetres. Both get the same few chance numbers of a house from `coat.js`: where its sheets begin, its age, in which hollows rain stands. So a lap, a patch or a pool lies where it lay at 900 m when one stands before it, and nothing changes when one version takes over from the other. Lines are measured exactly over the pixel, clouds and sheets fade to their mean before they get finer than one; the mean of every covering is within six percent the tone measured from the air.

The far houses have no vertex data, so each writes one piece more after its walls that is never drawn, its card (`card()` in `above.js`, `note()` in `../../town/massing.js`): the box and the axes of the roof, its age, the way it falls, its second tone. Every piece of the roof says how many pieces back the card lies. Behind the card lie the walls of the house, and the shader asks each of them how far it is, how high it stands over the roof, whether it keeps the sun away and whether its top hides the place: from that come the dark feet, the shade of parapets and stair houses, which is too fine for the shadow maps out there, and the sheet metal on the parapets, which moves before the roof as one flies by. A house with more than 127 pieces of wall goes without. All this takes the driver seconds to build, so a first visit opens with the plain tone of each roof (`LITE`, `../../../engine/drafts.js`) and the rest comes in softly once the picture stands. Solar fields have their rows where the house itself has them.

The sheet metal on a parapet is bare zinc, painted like the trim or like the walls, or dark like old window frames, by the chance number of the house, the same near and far (`capping()` in `above.js`, `metal` in `skin.js`). Within 130 m it also hangs over the outside of the wall by a hand's breadth, with an edge that is bent away from the plaster and the thin shade below it: without that edge a roof seen from a yard or a street ends like a box of cardboard. Where a higher part of a roof ends over a lower one, the wall stands 12 cm above it and carries the same metal.

`worker.js` lays out the blocks around the camera in a helper, the nearest first, after the first picture. The things of a block and its surface come from one plan, in one job where both are wanted. The map of a surface is painted row by row, and only where an edge, a thing or a path reaches; most of the time of a block once went into that map.

Nothing is drawn, and the houses keep their plain boxes, until every program and every model is ready (`build()` in `roofs.js`); what has come by then dissolves into view. While somebody looks around already (`soft`, see `src/world/later.js`) all of that happens in portions of a few milliseconds a picture (`pace()`): one store on the card, one program, a few models at a time, and before the roofs show each of the drawings takes its first turn in a picture of its own, because the driver does the last of its work on a program only when something is drawn with it. A turn of the browser in which the page draws nothing, as on screens faster than 60 pictures a second, does not count as one (`try()`). Should the models fail, the boxes and bars of the far form stand near the eye as well; should the programs fail, the boxes of the houses stay.

Through a long lens things are shown as much farther away as it brings them closer, but only where the lens looks (`weigh()`). A film tells its longest lens beforehand; that lens then counts instead of the one of the moment, not on top of it.

`look()` keeps the books: for every block of the city one entry with all that is known of it. Wanted are the nearest blocks and the nearest surfaces, as many as the stores on the graphics card hold. Nothing is let go because somebody looks elsewhere: a block stands until a nearer one needs its room, and then goes to a shelf in the page, from where it comes back without the helper. The shelf holds 24 MB; what nobody has wanted for longest goes first. The cables of a block have a store of their own, and there too the farthest block gives way to a nearer one. Whoever finds no room is asked again only when eye or lens have changed, so that two blocks cannot push each other out for ever, and whoever waits for the end of it does not wait in vain.

Indoors only blocks are wanted that one of the windows of the house may show (`windows()`, `shows()`), and those within 150 m.

`sf.roofs.missing()` tells a film how many blocks it has to wait for where the camera stands now, without letting time pass: those that count as nearer than 320 m, and those whose larger things (a metre) cover three pixels. The others come while the film goes on and dissolve into view. 0 when nothing of that is missing, or when the helper is lost: one that has failed or has not answered for a minute is given up, and what has come stays. `settle()`, for stills and before a film begins, waits for everything.

## Night

A skylight over a room is lit when its people are at home, by the same rule as the windows but less often; below one in five of the skylights over the stairs of a house of flats a weak lamp burns all night. No two are equally bright, and each is brightest over its lamp and dull at its rim. Over some terraces hang strings of small lamps from post to post (`strings.js`): every lamp is a round globe of its own, from afar a point that keeps its candelas; where they hang comes with each block (`bulbsOf` in `block.js`). On a Saturday evening most of them burn, and what stands below them is lit by the same rule. The bulbs over the doors on the roof belong to the small lamps of the city (`src/engine/lamps.small.js`).

## What other parts ask for

`places.js`: `terraceOf(r)` tells where on the terrace of a house one can sit or stand and which way one looks, `restsOf(r)` the warm level places where a cat might sleep, `steamOf(r)` the mouths of flues and hoods. The same mouths come with every block as `sf.roofs.blocks`, field `steam`.

## Looking at it

`/stage.html?asset=roofs` shows the houses of the first area with their roofs and nothing else, `&town` those of the whole city, `&kinds` every model in rows, `&plain` the houses without this part. `&still=1` gives stills with `sf.still(…)`.

`node tools/rooftest.mjs` lays out 3,500 roofs in Node: the same twice, nothing through anything else, nothing over an edge or a light well, everything on its surface, how much there is on each sort of house, near and far of the same size, every level roof covered, every box of the scan replaced by a thing in its place. A second part streams the roofs on a graphics card of cardboard: nothing before the programs are ready, every program waited for, a film that waits only for what it can see, somebody who turns round three times without anything being built twice, more surfaces wanted than fit and still an end to the jobs, indoors only what a window shows, a helper that fails or never answers, a camera that keeps what it has seen while it moves and misses nothing, the roofs opening in portions. `--count` prints the densities.

## What it costs

Before the first picture nothing. After it a visitor loads 36 KB for the part and 43 KB for its helper (packed with brotli).

Opening while somebody looks around, measured once each in the whole city at 1920 x 1080: in portions the roofs near the eye stand after 2.5 s and all 219 blocks around after 7.6 s, and the longest picture takes 50 ms; in one go it is 3.1 s, 12.1 s and 217 ms. In two earlier runs in portions the largest program, alone in its picture, took 108 ms; that cannot be cut smaller.

On the page's own thread the roofs take, at rest and while the lens moves: Hyde Street 0.10 and 0.14 ms, Twin Peaks 0.04 and 0.07, 60 m over North Beach 0.07 and 0.12, over Russian Hill 0.05 and 0.12. A whole picture takes 0.50, 0.18, 0.15 and 0.25 ms longer with them than without; single rounds of that scatter by 1 to 3 ms, so these four are rough. The covering that the far houses draw on their own roofs takes another 0.26 ms of a picture of 1920 by 1080 over Steiner Street and 0.27 from Twin Peaks and over North Beach (medians of nine turns with and without it). Allowed are 0.4 ms on the thread and 0.8 ms a picture. Before a block was drawn in one or two calls and a camera kept its list, the thread needed 0.7 to 1.8 ms at rest.

On the graphics card they hold 44 MB: 16 for the maps of the surfaces, 15 for the table of things, 5 for the models, 8 for the pieces of the surfaces and the cables.

## What is open

Near and far are covered alike now, and since then the part of a roof that the aerial picture shows in a second tone is there near the eye as well. What still differs a little is the brightness within some 80 m of the lens, where the finest version of the covering is drawn: measured roof by roof from 70 m above Russian Hill, sheets are 4 percent darker there than farther out, white coatings and gravel 9 percent.

People on the terraces. Only the film puts somebody there (`terraceOf()`); a visitor finds the tables laid and nobody at them.

Offices have no flag poles, cooling towers no plume, and the shrubs in the tubs are simple from a metre away.

The tiles of the houses that are built by hand at the top of Lombard Street belong to `buildings/hyde.js`. Their tones were drawn closer together after the last pictures of the film, and so far only a drawing shows that, no picture of the city.

One of four openings in portions had a picture of 642 ms. None of the functions of this part that were timed took that long, it did not come back in two runs with a profile, and its cause is not known.

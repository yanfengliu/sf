# Lake Merced and the zoo: notes

## What stands of the zoo

The African Savanna (opened 2004, about 3 acres): two meadows with their fence of split chestnut and steel posts, the giraffe lodge, the zebra barn with its shed, the sunk deck between two pools with its rocks, logs, dead and living trees, poles with hanging branches, hay; behind it the houses of the entry of 2002 (shop, tickets, washrooms, education center with great hall) and an open viewing deck. The animals are in `src/world/assets/zoo/` and belong to another builder; visitors for the film are in `films/minute/05-zoo.json`.

Nothing else of the zoo is built yet: the list at the end says what comes next and where it lies.

## Where things are

`zoo/famous.js` names the houses and rocks, `over` takes points and not outlines: one point inside every house of the rules that has to go. `zoo/plan.js` holds the outlines from the map, trees and logs, `zoo/places.js` what animals need to know (where they stand, walk, eat, drink), `zoo/ground.js` the kinds of ground, `zoo/levels.js` the heights for helpers that have no ground of their own.

`zoo/rise.js` is the small relief of the meadow, which no survey shows. Whoever stands something on the meadow adds `rise(x, z)` to the height of the ground, else hooves and stones hover or sink. `WAYS` are broad worn ways, `TRACKS` in places.js the narrow trails of the animals that really walk.

Until the film of one minute is recorded the bundle of branches A (`BROWSE` in `zoo/places.js`) stays where it is: giraffe A stands 2.36 m before its middle and reaches the lowest leaves with the tongue, and its place is worked out from the bundle.

`zoo/field/` draws the meadow near by: `lay.js` lays surface, cover and hoof prints once in a helper, `tiles.js` makes what repeats, `look.js` draws earth, grass, leaves, prints and the wet mud at the pools. Blades stand up to 39 m from the eye, the surface is drawn up to 420 m; farther off the ordinary ground of the sheet lies there.

`zoo/savanna/` makes everything that stands in the meadow (`wood.js` trees, logs, poles, hay; `stone.js` and `rock.js` stones and the great sprayed rocks; `lodge.js`, `barn.js`, `island.js`), `own.js` draws wood, leaves and rock. `zoo/entry/` holds the houses of the entry; `kit.js` is the family they belong to and can carry the other houses of 2002 as well.

## How to look at it

The zoo alone, without the city: `node tools/desk.mjs region:lake-merced` in the background, then `node tools/heavy.mjs look --small 1 --as region:lake-merced -- node tools/pics.mjs region:lake-merced "asset=../../../regions/lake-merced/zoo/stage" shot0 shot2 pool --t 16.8 --day 268 --w 3840 --h 2160`. The page needs two to three minutes before its first picture. Views: shot0, shot1, shot2 (way of the film's camera), ground, pool, deck, lodge, barn, viewpoint, north, above, plan, animal.

## Found out on the way

The aerial picture lies 0.55 to 0.6 m too far west here; outlines of the open map fit the survey within about a metre.

In the aerial picture eight slim "conifers" at the northern edge of the meadow are tall fan palms: their shadows show a bare stem with a tuft.

Cracks in wood drawn as bands of a noise are as wide as the noise is flat and look like tiger stripes. Divide the distance from the middle of the crack by the slope of the noise, then every crack has its real width in metres.

A bough that only touches the trunk looks glued on. It needs a collar, the trunk needs a swelling above and below it, and a limb that ends must go on in a thinner one or break off with splinters.

The bough that carries the trunk on (`before` in `zoo/savanna/wood.js`) takes over its frame, grain, roundness and number of sides and finds its own shape over the next metre and a half; with a start of its own a ring shows right round the trunk.

Where the bank of a pool stands up like a wall the meadow leaves the bank to the ground of the city, else its triangles show as a saw.

Wet mud with one even gloss looks like plastic: only hollows and prints hold water and shine, the rest is dark and dull.

## Still to be built, with the numbers of the open map (id: centre x, z; square metres; height)

Savanna and round it: African Aviary 382796787 with its house 287907706 (-7431, 7774; 384; 6), Gorilla Preserve 382796785 (-7443, 7809; 1489), houses 287907702 (-7397, 7743; 725; 5) and 287907698 (-7384, 7785; 707; 4), visitors' path 55953836, Acacia Plaza 382821014 (-7421, 7749).

Entry: plaza 382796796, gatehouse 382806680 (-7449, 7615), car park 404847040 on the site of Fleishhacker Pool, wall that may be left of the pool's buildings 1021063581 (-7604, 7585).

Primates: Primate Discovery Center 287907705 (-7358, 7673; 1101; 4) with 287907701 (8 m) and 287907703, Lemur Forest 382798029 (-7408, 7647; 1490) with its boardwalk 382804944, Mandrill 382796788, Patas 382796789, Sifaka 773826062, Chimpanzee 382803059 (-7300, 7640; 1326), round café 55953431 (-7328, 7620; 811; 7).

Middle: Pachyderm Building 56030959 (-7230, 7644; 1789; 7), rhinoceros 5695997, Komodo dragon 847331806, Penguin Island 28942138 (-7196, 7698; 797), lion fountain 382803066 (-7151, 7686), Lion House of 1940 28942097 (-7180, 7736; 1104; 7), lion and tiger yards 404862894 (2661), snow leopard 382816208, river otter 382803073, earthquake shack of 1906 287908366, Koala Crossing 287907699 (-7265, 7570; 252; 5), Komodo Alley 287907700, flamingos 382798035, pelicans 382822566.

North: Mothers' Building of 1925 28941692 (-7360, 7446; 443; 9), playfield lawn 28941822, playground 28941875 (-7294, 7515), family farm 28941660, 28941677, 28941681 with its yard 382798030, Animal Resource Center 28941652, Insect Zoo 287906140, meerkats 382798031, prairie dogs 382798032, red panda 382801491, Dentzel Carousel 5696002 (-7383, 7575), Australian WalkAbout 382822568, cassowary 382822567.

East: South American Tropical Rainforest and Aviary 287910488 (-7132, 7515; 722; 11), house 28942067 (-7060, 7538), Wolf Canyon 28942076 with its grottoes of the thirties (-7004, 7574; 2365), Puente al Sur 382813682, train barn 287910261 (-7153, 7588), track of the Little Puffer 55953308 (559 mm gauge) with its bridge 382835230 and platform 287910273 (-7063, 7612), Terrace Cafe of the thirties 55954315 (-7031, 7626), Eagle Island 382805057, Grizzly Gulch 382805054 (-6936, 7657; 2507).

South: black rhinoceros 382818430 (-7192, 7814), hippopotamus 382818432, bongo 382818435, service buildings. The waters of all of them are already in `public/world/ponds.bin`.

# The animals of the zoo

They live in the two meadows of the African Savanna (regions/lake-merced/zoo, places.js says who stands where). Everything is grown from rules when somebody comes near; nothing of them lies in public/world. Code: src/world/assets/zoo.js and src/world/assets/zoo/.

## How one is made

- form.js: a body is a field of soft parts (long lofts for trunk, neck, legs; eggs, rods, bumps, furrows) hung on joints; no mesh is drawn by hand.
- giraffe.js, zebra.js: the measures. A reticulated giraffe of 2.70 m at the withers, made larger or smaller for each animal; a Grant's zebra of 1.30 m. Here also the colour of every place of the skin, the hairs that are drawn one by one (mane, tail, tufts of the horns, rims of the ears, lashes, feelers), the eyes, and how it stands and goes (POSE).
- net.js: the field becomes a closed net, finer at eyes, lips, nostrils, ears and hooves. A grade of 1.6 is for the lens close by, 3, 6 and 12 for farther away.
- grow.js: what every corner has to know: four bones with shares, the way the coat lies, how open it lies to the sky, folds, colour, wet or bare, which patch is near. Runs in helpers (grow.worker.js), three at once, fewer on a small computer. The finest skin (grade 1.6, for a film or a lens within 16 m) grows in a second step from the same seeds, so that every patch stays where it is; a film waits for it (ready, missing).
- look.js: drawing. Short hair is measured in the body along the way the coat lies; the cells of that measure have soft borders, since hard ones looked like planks. The net pattern is not painted: every patch grows from a seed on the skin until it meets its neighbours, per dot of the picture, so its edges stay sharp at any distance; they are torn along the hair, some lines break off. Stripes of the zebra are lines of slowly turning measures: square to the neck, upright on the barrel, fanning out from the fold of the flank over the rump, level on the legs. Neck, shoulder and barrel share one measure that turns through the breast; the fore leg has its own, and the two are mixed per dot of the picture. Both have to run on beyond the border: where a measure changed from one corner of the net to the next, a pale ring and a bundle of hair lines stood round the elbow. Fur goes into the light pass as hair with a direction, eyes as eyes.
- rig.js, moves.js: motion is a function of the clock alone; the same second always shows the same pose. A day is a round of stays (browse, graze, drink, chew the cud) and trips between them. Feet stand where they were set down until they are lifted; the legs reach for them; where the ground falls away the trunk sinks. A head goes from one place to another on an arc round the foot of the neck (swing), each at its own length; on a straight line the neck folds up and gets a hump.
- herd.js: who lives there and what each does all day.
- Lying down (`does: 'lie'`, moves.js): one fore leg after the other folds and is put on its knee, the trunk kneels ahead over them, then the rump sinks back behind the hind feet, and up again the other way round, about 8 seconds down and 6 up for a giraffe, 5 and 4 for a zebra. How deep and how folded stands in the POSE of each kind. The knees, the folded feet and both ends of the trunk find the ground under them, so that they rest on a slope too. The young giraffe lies for seven minutes of its round, the zebra at the pool for five. The tail hangs straight down from its root and goes on along the ground (settle): a tail that was bent by the same angle in every joint stood up into the air at its end.
- beast.js: one animal on the page; animals that were grown alike share what lies on the card. Who is farther away than 460 m, or behind the lens with the whole shadow, rests and looks every three seconds whether that is still so.
- A thin wall of skin (the mane of the zebra, 2 cm) needs a fine net in every grade: in a coarse one it fell apart and the crest stood free in the air (fineness in zebra.js).
- Head and neck of the zebra have stripes of two measures. Where they meet every corner carries the one of the head and how much it belongs to the head, and the one of the neck is reckoned for each dot of the picture (look.js, nape), as at the root of the fore leg; before, both ran into each other within one triangle and left a torn seam.
- Nostrils and mouth of the zebra: the pit is a centimetre deep, a real one much deeper, so paint() says how shut a place is and the card lets little sun in and mirrors nothing there; as bare skin they shone like glass beads in the low sun. The slit of the mouth is five millimetres high: the net there is three millimetres fine in the near grade (fineness), and the tool that cuts it reaches only a little beyond the lips, or a corner stands out like a thorn.

## Where the measures come from

- Proportions of the giraffe: photographs taken square from the side and from behind (London Zoo and Kirkman's Kamp, Wikimedia Commons), looked at only.
- Walk of the giraffe: Basu, Wilson and Hutchinson 2019: 0.7 to 1.3 m/s, mostly 1.0; a foot stands for 0.70 of its stride; the fore foot lands 0.14 of a stride after the hind foot of its side, so both legs of one side go nearly together; the neck nods twice a stride and is highest soon after a fore foot has come down; about 2 m a stride.
- Who lives at the zoo: its own pages (reticulated giraffes, Grant's zebras, greater kudu, ostrich in the Savanna).

## For the film

Shot 5: giraffe A stands at the left and eats from the hanging bundle; her round begins with the cut (clock 1000.5), the tongue takes a twig in the first second, the head goes up at 1.875 s, the right ear flicks at 3.75 s, the tail swings once at 4.55 s (herd.js: start, lift, flick, swish). B walks away in the middle, C eats farther back, three zebras stand round the hay, one goes to the water.

## What it costs

Measured on the shared computer on 1 January 2027, in the real meadow (sf.bench with and without the herd, five rounds).

- Drawing at 3840x2160: 0.6 ms for the whole herd in the view of shot 5 with the finest skin of A, 0.36 ms from the visitors' path. Of it the skin is half; A 0.3, the four zebras 0.17.
- The bones of all seven: 0.5 ms of the processor a picture; nothing for those who rest.
- Memory on the card: about 35 MB (giraffes 10 each, zebras 4 together), and 14 MB more for the finest skin of A.
- Growing: about 10 s in three helpers beside the page after somebody has come within 300 m; the finest skin 11 to 15 s more. Nobody waits for it but a film. Who has just grown comes into view dot by dot within 0.7 s.
- Of the seventeen seeds round a dot only those are read wholly that can be the nearest or whose line can be felt there; the picture is the same.

## Tests

`node tools/zootest.mjs`: closed skins, feet that do not slide (4 mm between two pictures at most, where a hoof rolls over its tip), legs that reach, nobody walks through anybody in two hours, one that lies rests on the ground and not in it, the stripes of the neck are the same for the card and for the skin, the same second the same pose. The stage: `/stage.html?asset=zoo` (who=giraffe or zebra, does=browse, walk, graze, rest, grade=1.6); the meadow with the whole herd: `/stage.html?asset=../../../regions/lake-merced/zoo/stage` (two minutes to open).

## Still open

- The greater kudu and the ostrich are missing, and so is everybody outside the Savanna (gorillas, lions, tiger, rhinoceros, bears, chimpanzees, lemurs, koalas, penguins, flamingos).
- The patches of the giraffes come out less orange in the film than on the stage (109 78 61 in the sun against 175 116 71): that is its grade (`colour` of the shot), not the coat; a coat with more red only turns the picture redder.
- The tuft of the giraffe's tail shines grey when one looks along it into the low sun.
- What the herd costs at 1920x1080 has not been measured on a card that had nothing else to do.

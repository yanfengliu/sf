# The animals of the zoo

They live in the two meadows of the African Savanna (regions/lake-merced/zoo, places.js says who stands where). Everything is grown from rules when somebody comes near; nothing of them lies in public/world. Code: src/world/assets/zoo.js and src/world/assets/zoo/.

## How one is made

- form.js: a body is a field of soft parts (long lofts for trunk, neck, legs; eggs, rods, bumps, furrows) hung on joints; no mesh is drawn by hand.
- giraffe.js, zebra.js: the measures. A reticulated giraffe of 2.70 m at the withers, made larger or smaller for each animal; a Grant's zebra of 1.30 m. Here also the colour of every place of the skin, the hairs that are drawn one by one (mane, tail, tufts of the horns, rims of the ears, lashes, feelers), the eyes, and how it stands and goes (POSE).
- net.js: the field becomes a closed net, finer at eyes, lips, nostrils, ears and hooves. A grade of 1.6 is for the lens close by, 3, 6 and 12 for farther away.
- grow.js: what every corner has to know: four bones with shares, the way the coat lies, how open it lies to the sky, colour, wet or bare, which patch is near. Runs in a helper (grow.worker.js), 5 to 15 seconds for an animal with all its grades.
- look.js: drawing. The net pattern is not painted: every patch grows from a seed on the skin until it meets its neighbours, per dot of the picture, so its edges stay sharp at any distance; they are torn along the hair, some lines break off. Stripes of the zebra are lines of a slowly turning measure: upright on neck and barrel, fanning out from the fold of the flank over the rump, level on the legs. Fur goes into the light pass as hair with a direction, eyes as eyes.
- rig.js, moves.js: motion is a function of the clock alone; the same second always shows the same pose. A day is a round of stays (browse, graze, drink, chew the cud) and trips between them. Feet stand where they were set down until they are lifted; the legs reach for them; where the ground falls away the trunk sinks.
- herd.js: who lives there and what each does all day.
- beast.js: one animal on the page; animals that were grown alike share what lies on the card.

## Where the measures come from

- Proportions of the giraffe: photographs taken square from the side and from behind (London Zoo and Kirkman's Kamp, Wikimedia Commons), looked at only.
- Walk of the giraffe: Basu, Wilson and Hutchinson 2019: 0.7 to 1.3 m/s, mostly 1.0; a foot stands for 0.70 of its stride; the fore foot lands 0.14 of a stride after the hind foot of its side, so both legs of one side go nearly together; the neck nods twice a stride and is highest soon after a fore foot has come down; about 2 m a stride.
- Who lives at the zoo: its own pages (reticulated giraffes, Grant's zebras, greater kudu, ostrich in the Savanna).

## For the film

Shot 5: giraffe A stands at the left and eats from the hanging bundle; her round of 7.5 s begins with the cut (clock 1000.5), the head goes up at 1.875 s, the right ear flicks at 3.75 s (herd.js: start, lift, flick). B walks away in the middle, C eats farther back, three zebras stand round the hay, one goes to the water.

## Tests

`node tools/zootest.mjs`: closed skins, feet that do not slide, legs that reach, nobody walks through anybody in two hours, the same second the same pose. The stage: `/stage.html?asset=zoo` (who=giraffe or zebra, does=browse, walk, graze, rest, grade=1.6).

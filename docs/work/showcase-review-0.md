# Independent reviews of the film and what the city gained for it

The change is about 200 commits long, so it was reviewed in parts. For each part a clone was made that holds the city of the day with the old state of that part, and one commit on top with the new state; two reviewers read only that commit and whatever they needed around it. Mechanics: `../fleet/docs/skills/multi-cli-review.md`.

## Target

| Round | Part | State of `main` | Asked |
| --- | --- | --- | --- |
| core | `src/app/film`, `src/engine`, start and later parts of the page, `films`, `tools/film` | 6313af3 | does it do what it is for without breaking the ordinary city? |
| rooms | `src/world/life`, `src/world/interiors`, `src/world/buildings` | 31 December, 05:20 | the same |
| nature | `src/world/birds`, cats, garden and trees in `src/world/assets` | 1be081c | the same |
| town | yards, roofs and landmarks in `src/world/assets`, `src/world/later.js` | 1be081c | the same |
| folk | people, cars and cable car in `src/world/assets` | f8e037c | the same |

## Reviewers and coverage

All rounds: `claude-opus-5-6` and `gpt-6.3-astra`, each at the highest effort, reports complete, trees unchanged afterwards. They read the code and ran tests and probes in Node. The data of the city is not in the clone, so no picture, no time on the card and no sound was judged by them.

## Reports

- core, claude: nothing blocks, eleven findings. core, codex: three findings block, sixteen in all.
- rooms, claude: two block, five more and some minor ones. rooms, codex: three block, fourteen in all and one broken test.
- nature, claude: nothing blocks, eight findings. nature, codex: the cats of the city block (they were being switched on just then), eleven in all.
- town, claude: not fit to ship before the roofs and the washing are mended, seven findings and some minor ones. town, codex: the washing blocks, thirteen in all.
- folk, claude: nothing blocks, nine findings. folk, codex: no report on the whole part, which was too long for it; asked again about people alone: one blocks, twelve in all.

## Findings and disposition

| Id | What was found | What became of it |
| --- | --- | --- |
| F-1 | Opposite the setting sun stood a second one | fixed, 5f2b98e |
| F-2 | A film that is changed while it is paused or on its way goes on without its cast, or with the old one | fixed, fbcb707, `tools/playertest.mjs` |
| F-3 | Every chapter of a take began its own count of pictures: uneven steps at the seams | fixed, fbcb707: one grid for the whole take |
| F-4 | Closing a film leaves `sf.clock` where the film had it | declined: it is a running count of seconds since the page began, everything is anchored anew when the hour is set, and setting it back would itself be a jump. That people who are just leaving stay behind when it goes back was true: fixed, 93833e0 |
| F-5 | A picture that throws leaves the macro state and the exposure changed | fixed, 7a3ec89 and fbcb707 |
| F-6 | Zooming in on foot starts the film's fog | fixed, f8b0a9d: below 14 degrees, which nobody on foot reaches |
| F-7 | The fine shadow is compiled into ordinary glass before the first picture | fixed, ec519cb |
| F-8 | Every sunlit pixel near the camera asks two shadow maps | open, to be measured on the card |
| F-9 | A bridge that fails to load holds up every picture | fixed, bc51d7e: tried twice, waited for a minute at most |
| F-10 | A film started before the page has settled can stall, and rooms that come late stay without open windows and coffee | fixed, fbcb707 |
| F-11 | Jumping back cancels the way through the rooms ahead | fixed, fbcb707: a home ends only its own way |
| F-12 | The flock dives through the picture where it should vanish | fixed, fbcb707: hidden by its fading, not by its place |
| F-13 | Walkers of a film are twelve metres too far along | fixed, a15c1c9 |
| F-14 | A measurement of light that is broken off counts as complete; another hour of the film does not count as a change | fixed, fbcb707 |
| F-15 | Drafts of four moments smear things that stand still | fixed, 082ac6d, `tools/macrotest.mjs` |
| F-16 | Flower and bee leave their traces in the garden | fixed with `remove()` of both, fbcb707 |
| F-17 | The halo of the moon is 45 percent weaker | fixed, 207f487 |
| F-18 | "Only this shot" records with an old light | fixed, fbcb707 |
| F-19 | Closing while on the way moves the visitor's camera | fixed, fbcb707 |
| F-20 | Washing may appear in the middle of a film | fixed, cd3b857: the recording waits for all later parts, a minute at most |
| F-21 | Whoever walks about never sees the near walls, and what is made for them piles up | fixed, 543d3f0: one house at a time, nothing is kept, `tools/walltest.mjs` goes past 119 houses the ordinary way |
| F-22 | Somebody taken out of a house can come back for ever | fixed, bb619dd |
| F-23 | A window a film has opened can stay open | fixed, 960a11f |
| F-24 | Whoever goes inside after dark stands in the dark | fixed, bb619dd |
| F-25 | The recording may begin with the coarse room or the shut window | fixed, c178192 |
| F-26 | A way that passes outside a window asks for no room | fixed, 16eb45d |
| F-27 | Lamps and televisions stay on where nobody lives any more | fixed, b1ed8a1 |
| F-28 | People at home appear and vanish in full view | fixed in b1ed8a1, found again by the last review as L-69 |
| F-29 | Two sleep in the same place on a folding sofa | fixed in b1ed8a1, found again by the last review as L-57 |
| F-30 | A rider of the cable car stands in a forbidden place | fixed, e99d7a9; short trips found by the last review as L-58 |
| F-31 | An old file of residents throws in the middle of a picture | fixed, b1ed8a1 |
| F-32 | The helper of the residents keeps every sheet and plans every house twice | fixed in b1ed8a1, two rests found by the last review as L-59 and L-60 |
| F-33 | One of two curtains vanishes when the other gets its near mesh | fixed, da505a0 and 719eb80, `check-nets.mjs` |
| F-34 | The steam of the coffee is computed behind the camera and keeps 45 MB on the card | fixed, 9ad52d9, `check-steam.mjs` |
| F-35 | 65 KB of residents in the first bundle, and ten times as many corners in every near window | windows fixed, 5820ad8, `check-near.mjs`; the bundle fixed, b1ed8a1 |
| F-36 | Which windows are lit changes where real rooms take over, 56 m away | half fixed, b1ed8a1 and 6ef19a9; the rest is L-26 |
| F-37 | `clear()` does not find a window that `set()` stored by its place; `check-way.mjs` crashes | fixed, 42ea223 and c178192 |
| F-38 | Bees and butterflies never come back once a film has been loaded; the cats and birds of the city had the same fault | fixed, fcc389a, 05c5cb6 |
| F-39 | The mirrored city in a bird's eye keeps about 100 MB each on the card for good | fixed, d3ad50c and the commit after it: closing a film frees them |
| F-40 | Freshly opened green hydrangea heads turn brown near the lens, withered ones get a green crown | fixed, 1a70ed7 |
| F-41 | Hydrangeas between 4.5 and 15 m have 60 percent more triangles, also in the shadow map | open, to be measured on the card |
| F-42 | What a film opens in the garden stays there; one flower loads both special trees | fixed, fc76d77 |
| F-43 | A load that failed once is never tried again: garden, birds, cats | fixed, fcc389a |
| F-44 | Bees freeze in the air when the butterfly cannot be loaded | fixed, fcc389a |
| F-45 | Every garden material carries 2 KB of numbers that only a film needs | in work |
| F-46 | The city never creates its cats, and a name is hidden by a method | fixed, 765d350 and 5f0c63f |
| F-47 | A cat that cannot be finished leaves its meshes in the scene; every film leaves a pass of light | fixed, 05c5cb6 |
| F-48 | A cast that has been overtaken by a newer one sends the newer one's birds off their branch | fixed, 3f5c5f4, `tools/playertest.mjs` |
| F-49 | Leaves of the roost vanish between two rules of distance | fixed, 8b8a2ef |
| F-50 | A take-off at second 0 or 10 exactly throws | fixed, d3ad50c |
| F-51 | No gulls, though a film may ask for them | fixed, 7dc28b0 |
| F-52 | Washing: freed rows are never joined; after about 14 neighbourhoods sheets vanish and every picture throws | fixed, 17ab42b, `tools/yardtest.mjs` |
| F-53 | The page stops for seconds when the roofs arrive: ten programs are drawn without waiting for them | fixed, e81c9c8, `tools/rooftest.mjs` |
| F-54 | A long lens overfills the table of the roofs, and a still then hangs | fixed, e81c9c8 |
| F-55 | Whole blocks of flues, dishes and chimneys pop in and out; roofs flicker when they open; details vanish when the picture gets larger | fixed, e81c9c8 |
| F-56 | The film does not wait for roofs and yards | fixed, 36750b2, d20dd56, 17ab42b |
| F-57 | A roof helper that fails stalls a still for 13 minutes; a silent bridge helper keeps the film from starting | fixed, 7e7307b, 36750b2, e81c9c8 |
| F-58 | Conduits on roofs can leave long diagonal triangles in 4K | fixed, e81c9c8 |
| F-59 | The long lens at the bridge makes the yards search 201,601 squares; back stairs pop in at up to 190 m; far washing keeps all its shapes | fixed, 17ab42b |
| F-60 | A yard file that is old or missing takes the steam of the city along, without a word | fixed, 17ab42b |
| F-61 | The two on the cable of the bridge stand at its end for the rest of the day | fixed, 7e7307b, `tools/bridgetest.mjs` |
| F-62 | Lotta's Fountain gets the murals of Coit Tower; a gap under the tower's collar | fixed, 1feb41d and 8bdc60f, `tools/hilltest.mjs` |
| F-63 | 36 KB of roof models in the first bundle | fixed, b08adfe and e7f7d53, `tools/rooftest.mjs`: eleven new checks failed before |
| F-64 | Washing that is folded shrinks to a thread beyond 9 m, for everybody who looks into homes | fixed, b1ed8a1 |
| F-65 | Folding is done inside wardrobes, above beds and half beside washing machines | fixed, b1ed8a1 |
| F-66 | A film vehicle that fails while it is built leaves its parts in the city; after one failed load a film cannot open again | fixed, 45fad72 and e112281, `tools/cabintest.mjs` |
| F-67 | Two helpers for hands and faces stay for the whole visit, and are kept when they are dead | in work |
| F-68 | Beyond 9 m a spoon hops while the hand glides, and who helps with homework may lean the wrong way | fixed, b1ed8a1 and bfcd87e |
| F-69 | A program for lashes is built although they are switched off | in work |
| F-70 | A walker of a film who joins between two ticks has no footprints yet: the picture throws | fixed, f2e2ba8 and bfcd87e, with checks that failed before |
| F-71 | A walker who arrives at an exact second may stand up to two metres ahead, so pieces recorded apart do not fit | fixed, f2e2ba8 |
| F-72 | Drivers and passengers never get their near faces: the head's place is kept in the vehicle's coordinates | fixed, b675602, with a check that failed before |
| F-73 | Residents who sit pay for every prop of every pose, 1.6 MB | fixed, 781e3c6 |
| F-74 | Near hands and faces are never let go down to their limit; a body without skin tone throws | fixed, 7e22fc4, 0833edf and b675602 |
| F-75 | The grown-up who helps with homework props a hand in the air beside the table | fixed, cddd77c |
| F-76 | On the bridge's cable: hands 75 mm too high at every band, and reaching 54 m away in the last step of a turn | fixed, f2e2ba8 and 76fbb93 |

## Found by the builders themselves

Faults of their own that no reviewer saw. Kept here because each is a kind that comes back.

| Who | What | State |
| --- | --- | --- |
| lead | A film waited before every picture for whatever a long lens made worth asking for: 250 blocks of roofs, seconds each, seen by nobody in the kitchen | fixed, e7f7d53 |
| lead | A number where the film asked for a function: every film page threw for six minutes. The test had a stand-in, not the real thing | fixed, 961c80b |
| yards | Rows of a table were given back but never joined, so it filled up with holes | fixed |
| yards | An error thrown inside the renderer by a guest of it stopped the picture; guests are now caught one by one | fixed |
| yards | An estimate read packed numbers without their scale | fixed |
| yards | Without its file of washing the yards threw at every picture, and took the steam of the roofs with them | fixed, e53db17 |
| faces | Single hairs were drawn before the shade in corners was worked out, so each counted as a small wall and darkened the edge of the hair | in work, not in any commit |
| sound | The parrots called with their beaks shut | 8367d05, not yet seen |

## The third cut, read by somebody who built none of it

A critic looked at 177 stills of the third cut at full size and at some pictures between them. Strongest: through the cable car (23.25 to 25 s), the sun behind the tower (42.75 to 45 s), the bee on the petal (15.5 to 16.4 s). What was wrong, the most damaging first:

| No. | Second | What | State |
| --- | --- | --- | --- |
| C-1 | 50.7 | The man in the last window bends down: a bare dome with a dotted hair patch, no hands, a placeholder on the television | another man since 2430acd; pose, crown and television in work |
| C-2 | 17.9 | The driver: shadow edges glow like embers, a dotted line along the hair, a brow without hairs | embers fixed, 8864c25; hair in work |
| C-3 | 0 and 59.5 | The eye: beads of the lid are pulled into grains when it closes, skin like wood grain, the iris mirrors nothing | in work |
| C-4 | 50.0 | The card player's beard is gone from one picture to the next; cups hover over the table | in work |
| C-5 | 37.0 | Half the picture is empty sky, and for eight seconds nobody is there to follow | a gull hangs beside the lens, d8c33fa; crowns of the trees in work |
| C-6 | 14.0 | The slope beside the steps is a black sheet without a leaf | in work |
| C-7 | 47.75, 49.0, 33.0 | Nothing but blurred brick or a back | signs, pipes and stains on the brick, 54ed0ac; judged again |
| C-8 | 48.0 | The evening kitchen is lit from everywhere; a half transparent red ball passes over the wall | in work |
| C-9 | 34.0 to 36.0 | A milky veil; grey cat, newspaper without print, two blocks on the sill, a flash of white dashes at 36.0 | contrast raised, 4d3baed; the rest in work |
| C-10 | 31.0 to 32.75 | A grey veil; coffee like dishwater, a filter like a clay pot | contrast raised, 4d3baed; coffee in work |
| C-11 | 58 to 59 | Birds without a bright rim before their lamps; notch at the beak | in work |
| C-12 | 12.5, 34.25, 46.75 | The parrot from behind is a ball on two sticks | flies lower and higher, 34db9e7; the stroke in work |
| C-13 | 5.0 to 6.25 | Shrubs like eggs on bare paving; an orange kinked line on the lawn | feet and beds, c06373a; the line in work |
| C-14 | 51.5 to 52.5 | Signs that light nothing | fixed, d61adf6, 863f3ba and ec188ea |
| C-15 | 53.0 to 56.25 | Windows like tiles, no streaks of light on the bay, stairs in the paving, credit line over lit windows | paving laid by hand; credit line earlier and larger, a8e46f4; streaks in work; windows stay as they are |
| C-16 | 38.5 to 39.5 | A blue board of water, fog that dissolves, a raspberry red bridge | in work |
| C-17 | 14.25 to 15.0 | Leaves flat as paper, a stem cut off | in work |
| C-18 | 9.5 | The church is a plaster model and its clock is wrong | in work |
| C-19 | 8.75, 28.75, 36.25 | Walls and a roof with nothing on them | in work |
| C-20 | 42.5 to 43.75 | The sun falls while the clouds stand still | tried in a copy first |
| C-21 | 4.25, 26.25, 45.25 | Shapes that stick together | 45.25 changed with 34db9e7; the rest in work |
| C-22 | 25.25 | The bench facing us is empty and nobody looks at the parrot | in work |
| C-23 | 46.75 | Patches like melting snow on the roofs, every skylight lit | in work |
| C-24 | 10.75 | A playground without lines or people | lines, library: 0d779c6, 0ad3ed7; the rest in work |
| C-25 | 17.0, 22.25, 26.75, 52.5 | Surfaces drawn instead of built; two dark bands across the night sky | in work |

## Verification

To be filled in when the last finding is closed: tests of the final state, and which findings have a test that fails without the fix.

## Round outcome

Open.

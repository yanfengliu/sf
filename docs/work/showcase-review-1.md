# The last independent review before the final film

What had been added or repaired since the first round (`showcase-review-0.md`) was read once more on the morning of 31 December 2026, in four parts. For each part a clone was made that holds the city of the day with the old state of that part, and one commit on top with the new state; the reviewers read only that commit and whatever they needed around it. Mechanics: `../fleet/docs/skills/multi-cli-review.md`.

## Target

| Part | What | State of `main` | Reviewers |
| --- | --- | --- | --- |
| drawing | `src/app/film`, `src/engine`, start and later parts of the page, `films`, `tools/film` | 7d6e197 | `claude-opus-5-6`, `gpt-6.3-astra` |
| town | houses, roofs, yards, hill, bridge | a6b95a4 | `claude-opus-5-6`, `gpt-6.3-astra` |
| people | people, cars and cable car | ee034e5 | `gpt-6.3-astra` |
| life | residents, rooms, birds, cats, garden and trees | 1bf2519 | `gpt-6.3-astra` |

All at the highest effort, reports complete, trees unchanged afterwards. They read the code and ran tests and probes in Node. The data of the city is not in the clone, so no picture, no time on the card and no sound was judged by them.

## What they said

- drawing: one reviewer let it pass with three findings, the other held it for a film that comes back after it was closed and a black page after a failed first rehearsal. Sixteen in all.
- town: held for the car park and the shrubs of Coit Tower that nobody ever sees and for lamps that hang beside their wires. Nineteen in all.
- people: held for somebody walking who can hang the page and for the child that never plays. Sixteen in all.
- life: held for the bee, which nobody saw any more. Nineteen in all.

## Findings and disposition

| Id | What was found | What became of it |
| --- | --- | --- |
| L-1 | A film that could not begin, then "Play": the clock of the city is no number any more | fixed, 56ae73e, `tools/playertest.mjs` |
| L-2 | "Play at once" waits for the mirror pictures it was meant to skip | fixed, 56ae73e and 8d0f30d |
| L-3 | A film that was changed plays with the light of its earlier version | fixed, 56ae73e |
| L-4 | The sun comes through a petal unevenly: 3, 4, 5 and 4 of 16 moments | fixed, 916b816 |
| L-5 | Closed while somebody to follow is looked for, the film still moves the visitor's camera | fixed, 56ae73e |
| L-6 | A first rehearsal that fails leaves a black page | fixed, 56ae73e |
| L-7 | A shader of the fine shade that is refused spoils ordinary glass | fixed, 2768a2f, `tools/macrotest.mjs` |
| L-8 | At dusk the glow in the fog jumps to the other side of the sky | fixed, 4327b86 |
| L-9 | The recording waits for an upload that it holds up itself | fixed, 56ae73e |
| L-10 | A cast that has been overtaken takes house and branch away from the newer one | fixed, 56ae73e |
| L-11 | A photograph that is broken off leaves the shutter open | fixed, 56ae73e |
| L-12 | A picture asked for at the second a chapter begins is not made | fixed, 56ae73e |
| L-13 | A chapter recorded alone leaves its light to everything played afterwards | fixed, 56ae73e |
| L-14 | The tower of toy bricks never stood there | fixed, 674a897 |
| L-15 | A film that passes from day to night never fetches the small lamps | fixed, 56ae73e |
| L-16 | A silent helper for the places of the cats holds up a photograph for ever | fixed, 156c85e |
| L-17 | One thing that cannot be put away keeps the rest from being put away | fixed, 56ae73e |
| L-18 | Small lamps shine through the fog at the edge of the picture | fixed, 524cde8 |
| L-19 | The bands of cloud have a seam due east | fixed, 2768a2f |
| L-20 | Walkers of a shot begin ten seconds too far along | fixed, 56ae73e |
| L-21 | Near bricks bring back boxes on the roof that had already given way to the real thing | fixed, 8df9bc9 |
| L-22 | Pale brick is up to 30 percent brighter near the lens | fixed, 8df9bc9 |
| L-23 | The new entrance and the round car park of Coit Tower are never opened | fixed, ed562cf |
| L-24 | The shrubs and benches of Pioneer Park are gone between 255 and 75 metres | fixed, 96f5db4, `tools/hilltest.mjs` |
| L-25 | Lamps and washing on roofs hang up to a metre beside their wires | fixed, cfa507f |
| L-26 | Windows that burn because somebody is behind them are not switched on (F-36) | open |
| L-27 | Bridge work that comes late is still carried out | fixed, 0c3dde0 |
| L-28 | A recording can begin before the near walls stand | fixed, 8df9bc9 and 7cbd228 |
| L-29 | Long thin triangles in the edges of sloping roofs | fixed, 4e7399d, `tools/rooftest.mjs` |
| L-30 | A sheet on a roof vanishes when its line leaves the picture | fixed, 62c2e5b |
| L-31 | Through a long lens a staircase that fills the picture is taken away | fixed, 5b06222 |
| L-32 | A long lens asks for roofs whose detail nobody can see | fixed, 4e7399d |
| L-33 | The entrance walls of Coit Tower push whoever flies aside far above their tops | fixed, 4a0b2b1 and 63e6ec8 |
| L-34 | Shingles have joints that are too wide and too dark | fixed, 8df9bc9 |
| L-35 | Steam goes on after its washing has failed, and the test of it passes although the steam throws | fixed, fd4b164 |
| L-36 | Every helper that builds furniture loads the models of the roofs as well | fixed, a95b86c |
| L-37 | When the table of cables is full, near roofs get none | fixed, 4e7399d |
| L-38 | Somebody who walks along a short ledge can hang the page | fixed, a0bb719 |
| L-39 | The child of the film stands idle instead of playing | fixed, fe51dab |
| L-40 | A film closed while the cable car is being built leaves parts of it in the city | fixed, 01189a8 |
| L-41 | Films that are opened again keep the materials of their cars | fixed, 01189a8 |
| L-42 | A cancelled rehearsal takes the visitor's camera back once more | fixed, 56ae73e and 8d0f30d |
| L-43 | A short jump ahead moves walkers twice | fixed, c749b59 |
| L-44 | A body without a tone of skin breaks the drawing of near hands | fixed, 7cee26f |
| L-45 | One download that fails switches off fine faces for the whole visit | in work |
| L-46 | Helpers that fall silent stay busy for ever | in work |
| L-47 | Knives and plates jump out of hands as one comes closer | handed over smoothly since f84744d; to be seen |
| L-48 | The washing on Grant Avenue lies on a table that is not there | fixed, 1ffa0e6 |
| L-49 | The first pictures of a film can still show somebody in a stand-in pose | fixed, f72af81 |
| L-50 | Things people hold are built in the middle of a picture | fixed, cb4ddae |
| L-51 | Faces that were given back are still held by hidden parts of the scene | in work |
| L-52 | Hair that is switched off still has its shader built | in work |
| L-53 | The open windows of the film's car shut at 6.6 metres | fixed, 01189a8 |
| L-54 | The bee cannot be seen in the whole film | fixed, 56ae73e |
| L-55 | Kitchens weigh far too much for ordinary visitors: a cupboard went from 420 to 30,906 corners | fixed, ffe5ffc; within two metres of an ordinary home the fine furniture still weighs more than it did |
| L-56 | A cat first seen from near keeps its fine body at 85 metres | fixed, e6a565b |
| L-57 | Two people can still get the same place on a folding sofa (F-29) | in work |
| L-58 | Somebody on a short trip vanishes although seats are free (F-30) | in work |
| L-59 | The empty answer of a cancelled request can count as that of the next one | in work |
| L-60 | One file that hangs holds up every house after it | in work |
| L-61 | A curtain that blows far out is drawn twice | fixed, 1703475 |
| L-62 | The folding table of the evening house stood behind a comment | fixed, 1ffa0e6 |
| L-63 | Going back in time can leave people on the pavement | in work |
| L-64 | Closing while an eye takes its picture overwrites the visitor's camera | fixed, 8d0f30d |
| L-65 | A cast that failed can open the garden once more after closing | fixed, db0855d |
| L-66 | A bird whose shaders fail stays behind | fixed, 8d0f30d and 56ae73e |
| L-67 | A house whose residents could not be loaded stays empty for good | in work |
| L-68 | The coffee divides by nothing at one moment of its fall | fixed, 1703475 |
| L-69 | People arrive and leave in rooms one can look into from three doors away (F-28) | in work |
| L-70 | Two lamps stand in one another on the sideboard of Grant Avenue | fixed, c1d7546 |
| L-71 | A frightened gull never takes off | fixed, 8d0f30d; no gull of the city is drawn yet |

## Verification

To be filled in with the state of the final film.

## Round outcome

Open.

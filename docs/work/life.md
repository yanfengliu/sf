# Life: who people are and what they do

This is the design and the notebook of the `life` session. The plan it belongs to is [full-city.md](full-city.md). What is finished, measured and weak stands at the end and is kept current.

## In one paragraph

A simulation of everybody who lives, works or spends the day in San Francisco. It runs on facts and a seed, without three.js, the same in Node and in a helper of the page. People have a home, a family, a job, money, habits and friends. Each morning their day is planned from duties, needs and what they like; then events carry it out in a world with real distances, timetables, opening hours, seats, lines and prices, and plans change when something comes up. What is shown on the page, told in a diary or said about a person after a click is always read from the same record of what happened.

## Rules of the model

1. **One truth.** The events write a record: who was where, from when to when, doing what, why, with whom, in which vehicle. Positions, words and totals are views of that record. Nothing is staged beside it.
2. **Everything has a cause.** The reason is stored when a decision is made (a duty, an empty fridge, a missed bus, a friend's call), not made up afterwards.
3. **Chance only makes people and small surprises.** Every draw comes from its own stream, `hash(seed, concern, who, day)`. A change in one place does not reshuffle another, and any day can be computed without the days before it.
4. **Things are moved, never made.** Money goes from one account to another; people go by legs or in vehicles; goods come with a driver and leave with a customer or in the bin.
5. **Measured first.** Where a public record exists it is used. Where it does not, the assumption is written down here and in the code.
6. **Residents are invented.** They have first names only. No name is ever tied to a house number: words say "a flat on Hyde near Union". Names of private people that stand in public registers (practices, small firms) are not repeated either.

## Time

- A day runs from 04:00 to 04:00, in whole seconds, like the national time use survey, because that is when the fewest people do anything.
- `day` is the day of the year as on the page (1 is January 1). The year has no number; its January 1 is a Saturday, so that day 179 is a Tuesday, June 28 (as in 2022 and 2033). Holidays and customs follow from the rules of the calendar: Pride was the Sunday before, Independence Day is the Monday after. Schools have been closed since the start of June.
- A run may start on any day. Shifts, days off, trips and illness are functions of person and day, so yesterday's night shift and tomorrow's early start can be asked for without running those days.
- The city is as it was about 2023.

## Facts

Read through `load()` of `tools/data/index.mjs` or cut out of the raw files by `tools/bake/life/`, kept in `data/work/life/` (not in git).

| File | Holds | From |
| --- | --- | --- |
| `blocks.json`, `pums.json`, `outside.json` | 5,954 census blocks; records of households and people whose traits go together; people from outside who work here | 2020 census (DHC), ACS microdata 2020 to 2024 (anonymous) |
| `houses.json`, `households.json` | 151,104 buildings with homes or work and their door on the walking net; 364,399 homes with a household each | building records, assessor's roll, census |
| `places.json` | 33,018 places: shops, kitchens, hotels, offices, schools, parks, sights, with kind, hours, size, seats, jobs | OpenStreetMap, business register, health permits (seats), licensed nurseries and homes, hotels' own room numbers, regions |
| `walk.bin`, `drive.bin` | sidewalks, crossings, stairs and paths with the time each way on that slope; streets with direction and lanes; hub lists for exact shortest ways | OpenStreetMap, laser heights |
| `transit.bin` | 120 lines, 29,270 trips on a weekday without school, a Saturday and a Sunday, with vehicle blocks, running times, stops and tracks; stations of the region and the towns they serve | the operators' timetables as the State of California republishes them (Cal-ITP dataset, Creative Commons Attribution, meant for analysis and not for trip planners); exact stops and lines from the city |
| `jobs.bin` | who works where: jobs counted, positions on rosters, visits to homes, commuters and the gate they come through | LODES 8 (2024), the census records' own way and minutes |
| `life.bin` | all of this welded into 5.4 MB of number columns | |
| `src/life/rates.js` | how often people go somewhere, what they do at home by age, sex, hour | American Time Use Survey 2023 to 2025 |
| `known.json`, `stations.json`, `prices.json` | what the maps do not say about single places: hotel rooms, seats, camps' hours, the artists' corners; exits of the ten underground stations; prices at the door of 27 sights | the houses' own pages, listings where marked |
| `tools/life/published.json`, `local.json`, `customs.json`, `sights.json` | totals to compare with; facts about shops, prices, wages and rules; markets, feasts, games and small customs; visits a day per sight | each line names its source |

## Who there is

**Households.** For every block, households are drawn from the microdata so that the block's own census counts come out: households by size and tenure, people by age, origin, and the income level of the tract; scaled to today's homes. 814,537 residents in all, 25,342 of them in dormitories, homes for the old, wards, shelters, boats and the jail.

**Homes.** Each household gets a dwelling of its block whose size and tenure fit.

**Jobs.** A record says trade, pay, hours, usual start and way to work. Places that cannot open without somebody choose first; then the workers choose among counted jobs of their trade, by the way and the minutes they told and by where people of their tract really work. Work that needs hands or people in front of one is done at the place, never "at home". 237,571 commuters come from the records of people who live elsewhere and enter through the station, bridge, pier or road that fits their county.

**Ties.** Friends, relatives and colleagues are pairs that both sides can compute, so a meeting stands in both diaries or in neither.

**Visitors.** Hotel guests fill real rooms at the season's occupancy; day visitors come from the region. Couples, families, friends, people travelling alone or on business, each with a hotel, a day of their stay, the parts of town they mean to see today and what they have seen already. Who comes before three leaves the bags at the desk and goes for lunch first.

**People who work in the streets.** Letter carriers, parcel vans, refuse trucks, suppliers, parking officers, repair people with a route of real doors; taxi drivers and couriers who take the calls that come; the operators and conductors of every Muni trip.

**Habits.** Everybody keeps the same temper, coffee, sport, faith, dog, licence and pastimes from day to day.

## A day is planned

At 04:00, household by household, because families share people, cars, meals and money (`plan.js`).

1. **Duties and sleep.** Work from the roster (shift, days off, days at home for those who may), camp or nursery; when to get up for it and when to go to bed.
2. **Care first.** Every child under ten has a grown-up for every minute: parent, grandparent, nanny, nursery or camp, a neighbour. Bringing and fetching are given to whoever can do them on the way; if nobody can, somebody's work moves (`care.js`).
3. **What the household needs.** Shopping, laundry, pharmacy, post, the dog.
4. **Meals** at home, at work, bought or in a restaurant; families eat together when they can.
5. **Meetings, customs and habits**, then what one would like, with the frequencies of the time use survey and places that fit distance, hours and purse.

Hours at home and at work are filled only when somebody looks (`home.js`, `shift.js`): washing, breakfast, dishes, children, a book; opening the shop, the rush, the break, the trips of a driver.

## The day happens, and plans change

One queue of events, a list per second (`sim.js`). An event ends a step and starts the next: leave, wait, board, get off, stand in line, be served, pay, sit, end. What can go differently, and what people then do:

- Late because of a bus or a line: the next flexible thing gets shorter or is dropped, a duty is reached by a faster way, or one arrives late.
- The bus is full or late: the next, another line, on foot, a taxi if the purse allows. Whoever sees a crowd at a stop thinks again after 12 to 18 minutes.
- The line is longer than one's patience, the shop closed, every table taken: another place of the kind with a free table, something to take away, or not at all.
- Too early for the next thing: a bench, a coffee, a look around, home if it is worth the way; whoever works stays on at work.
- Somebody is ill or away: a colleague takes the shift; a child is ill: a parent stays at home.
- A friend is late: the others wait, sit down, or go.

## Money, shops, goods

Every household, shop, office and the world outside has an account in cents. `pay(from, to, cents, what)` is the only way money moves, so the sum over all accounts never changes. Paid are purchases with sales tax, tips to whoever served, fares, tolls, taxis, parking, tickets at the door, hotel nights with their tax, wages after tax, rent and the costs of owning, power and fees, goods. What a thing costs is a price per kind of shop with a level; what a household spends follows its income.

A place needs so many people in each role at each hour (kind, size, hours, the jobs counted in its block). It is open only while they are there. Being served takes time per customer and server; restaurants have seats, a quarter of them known from the class of the health permit or the building's floor area, the rest drawn from the classes. Shops hold stock in nineteen sorts of goods (`stock.js`): what is sold is gone, what spoils is thrown away, and what is missing is noticed ("the croissants were gone"). Goods come with drivers on rounds in the hours usual for them; somebody has to be there to take them in.

## Transit

Vehicles run the operators' own timetable: every trip of Muni, BART, Caltrain, the ferries and the neighbours' buses that touches the city. Late buses stay late, nobody overtakes, about six in ten arrive between one minute early and four late, as Muni counts it. A vehicle's day is cut into pieces, two pieces with a break make a duty, and each duty has an operator from the line's yard, a cable car a gripman and a conductor. Crews of BART, Caltrain, the ferries and other counties are not followed. Riders board while there is room. In a run for one sheet only the simulated people ride.

## Cars and parking

A trip by car has a driver with a licence and a reason. It starts where the car stands and ends with a search for a space whose length depends on place and hour. Taxis and rides have drivers with shifts; seven of ten come from other towns. Cars without a driver, which do exist in the city, are left out: the owner's rule is that no car drives without one. Bicycle share is left out too.

## Markets, feasts, games, small customs

A list with a place, a rule for the day, hours, how many come and a source for every line (`customs.js`): farmers' markets, ball games, parades, music, tai chi in the square, artists on the Port's marked spots. A region can add its own in `regions/<region>/places.js`:

```js
export default {
  places: [{ name, at: [x, z], kind, hours: 'Mo-Su 10:00-21:00', seats, size, rooms, level: 1, food, called, gone: true, src }],
  events: [{ name, on: { wd: 'Sa' } /* or { month: 6, wd: 'Su', nth: 3 }, { date: '06-18' }, { lunar: '01-15' } */, from: 9, to: 14, at: [x, z] /* or route: [[x, z], …] */, people, doing, src }],
  habits: [{ at: [x, z], days: 'Mo-Su', from: 7, to: 9, doing: 'taichi', people, who: { age: [55, 90], origin: 'chinese' }, src }],
};
```

`gone: true` closes a place the map still shows. Hours are decimal. A place with the name of a mapped one within 60 m corrects it.

## Weather

A function of day and hour (`weather.js`): low cloud in the night and morning, sun, wind from the west after noon, rain from November to March. It decides walks and the beach. It does not know neighborhoods yet, and the sky of the page does not read it.

## On the page

The day of the whole city is computed once in Node and written down as files (`tools/bake/life/page.mjs`); the page reads the parts near the camera. A helper of the page (`src/world/life/near.worker.js`) thinks in steps of 0.2 s and sends short pieces of motion some seconds ahead; the page only moves and draws. Nobody on the sidewalks, in a car or on a bus is staged: each has the number of a person of the record.

**On foot** (`stream.js`, `net.js`, `styles.js`, `distant.js`). People walk on footways that are measured against the drawn sidewalks, keep their lane, step aside, walk abreast with their own party, wait at the curb for the light of the drawn signal, form a line at doors, and stand where there is room, 1.5 m² a person at busy places. On street bridges and in the car tunnels they walk on the deck (`tools/bake/life/decks.mjs`). Who waits or rests may sit: on benches, in shelters, on lawns facing downhill. Whoever would be late hurries; nobody jumps.

**Cars** (`roads.js`, `driving.js`, `rolling.js`). A trip follows the lanes painted on the street, keeps its distance, stops at lights, stop signs and for people on the crosswalk, and gives way. Its driver first walks to it, and nobody walks away from a car before it has arrived.

**Buses** (`lines.js`, `fleet.js`, `riders.js`). Every bus trip of the timetable drives among the cars, with its line on the sign, its number, its operator, and its riders: they come from the stop through the doors, sit or stand, and get off where they meant to. Within 125 m the riders are to be seen.

**Streetcars, light rail and cable cars** (`rails.js`, sizes and places inside in `models.js`; the tracks from `tools/bake/life/tracks.mjs`). Every trip of the F, J, K, L, M, N and T and of the three cable car lines runs on the tracks of OpenStreetMap: out of the tunnels and back into them, over the bridges, through the cuts, with the lights and behind whatever stands on the rails. The doors open on the side of the platform; at a high platform the steps stay up. A cable car goes as fast as its cable, 9.5 miles an hour; people sit on the benches that face the street and stand on the running boards, and get on from the street.

At the end of a line a car becomes its next trip (`turnback.mjs` finds the way along the rails). Where they make a loop it goes around it and waits behind the one before. Where there is none it goes on to the nearest switch with room for the whole train and changes direction: whoever drives walks to the other cab, through the car or along the street beside two of them, and what was behind is in front. On Powell Street, at Bay and Taylor and at Beach and Hyde it rolls onto the turntable; gripman and conductor step down, push at opposite corners and get on again. One car at a time: the next one waits at its last stop. Nobody stands on tracks or turntables (`offtrack.mjs`).

**After a click** (`cards.js`, `tell.js`). Who that is, what they are doing and why, who is with them, their home (street and neighborhood, never a number), their work, their car, and their day in about ten lines. For a car or bus also the driver, the riders, where it is going or its next stops; for a parked car its owner. The panel asks:

| Question to the helper | Answer |
| --- | --- |
| `{ ask, tell: id }`, `{ ask, car: [slot, key] }` | `tell: { id, who, what, why, title, others: [{ id, text }], home, work, car, to, arrives, riders, day: [{ t, end, text, x, z, name }], bus, stops }`; whatever is not known is missing |
| `{ ask, where: id }` | `where: { slot }`, `{ car: [slot, key] }`, `{ bus: [slot, key] }`, `{ in: { x, z, door, name }, until }`, `{ at: [x, z] }` or `{ away }` |
| `{ ask, parked: [x, z] }` | `parked`: like `tell`, about the owner |
| `{ ask, near: [x, z, r] }` | people within r metres |

Slots are the page's own: `item[slot]` for cars, `fleet.by.get(slot)` for buses. The heading of a door counts as the camera counts: 0 looks north.

**Files** in `public/world/life/` (not in git):

| File | Holds |
| --- | --- |
| `about.json` | days that exist, bodies, how many people |
| `<sheet>/net.bin` | footways, doors, places to stand and sit, room, decks, curbs |
| `<sheet>/<day>/<hour>.bin` | who walks and who stays in the open on that sheet in that hour |
| `folk/<day>.bin` | everybody of a day: body, height, pace; and the tables needed to read the hours |
| `roads.bin`, `drives/<day>/` | lanes; trips by car in pieces of twenty minutes |
| `lines.bin`, `lines/<day>.bin`, `lines/<day>/<k>.bin` | ways and stops of the bus lines; the trips of the day; their riders |
| `rails.bin` | tracks of every line with heights, stops, side of the doors, and how a car gets from the end of a line to its next trip: loop, change of direction, turntable |
| `names.bin`, `cards/`, `cards/<day>/` | who everybody is, 512 people a file; visitors of a day |
| `days/<day>.bin`, `days/<day>/` | the sentences of a day; the whole day of everybody, 512 people a file |
| `parked/<day>/` | whose car stands at which space along the curbs (the spaces of `parked.bin`, and of `dress.bin` for the first area) |

**Kept small** (`src/world/life/squeeze.js`, written by `tools/bake/life/squeeze.mjs`). What a program can find out again is not written down. Nearly nine walks in ten take the quickest way between two doors, so only the two doors are kept and the helper finds the way; when somebody arrives follows from the way and their own pace, and only the seconds that differ are kept; whoever lives or travels with the person before and does the same is written as "the same again". The rest is packed by how often each value turns up in the whole day (range coding with tables shared by all files of a day). The hours of the Tuesday take 36 instead of 79 MB, the days in words 56 instead of 82. Every file was compared with what it replaced: no way, no stay and no sentence differs.

One day of the whole city takes about 118 MB, what all days share about 27.

## What is computed when

| When | What | Cost |
| --- | --- | --- |
| Bake, when data changes | facts, households, jobs, places, streets, timetable | about two minutes in Node (`bakeall`), plus walk and drive |
| Opening | unpack, rosters, ties as functions | 1.5 s |
| 04:00 of a day | plans of the households | the whole city about 65 s in one thread |
| Every event | the next step of one person, vehicle or place | a Tuesday of the whole city: 18 million entries, about 5 minutes, 3 GB |
| Page files | ground plans of 115 sheets, trips, riders, hours, cards, days, parked cars | about 40 minutes on the shared computer |
| When somebody looks | home hours, exact way, words | about a millisecond a person |

A **sheet run** (`--sheet J3`) takes everybody with a reason to be there: residents, staff, visitors, guests, friends and the crews of its lines, about 100,000 people. The rest of the city exists as places and timetables. A **city run** takes everybody. A person's plan does not depend on which of the two is running.

## Code

| File | Does |
| --- | --- |
| `src/life/index.js` | opens the facts, chooses a day and a part of the city, lets it happen |
| `world.js`, `net.js`, `transit.js`, `lines.js`, `gates.js`, `crew.js` | the city: places, streets, timetable, yards and crews, ways in and out |
| `kinds.js`, `roles.js`, `roster.js`, `trades.js`, `needs.js`, `hours.js` | kinds of places, what they need, when they are open |
| `work.js`, `care.js`, `ties.js`, `habits.js`, `origins.js`, `customs.js`, `calendar.js`, `weather.js`, `rates.js` | what a person's day depends on |
| `plan.js`, `guests.js`, `sights.js`, `rounds.js`, `ways.js` | the plan of residents and commuters, of visitors, of people on rounds; how to get somewhere |
| `sim.js`, `fleet.js`, `money.js`, `stock.js`, `record.js` | the day happens; taxis; the ledger; goods; the record |
| `home.js`, `leisure.js`, `shift.js`, `names.js`, `words.js`, `view.js`, `where.js` | looking closer: hours at home and at work, words, diaries, where somebody is at a second |
| `card.js`, `short.js`, `reason.js`, `pace.js` | who somebody is, the short day of the panel, why, how fast somebody walks: shared by the simulation and the page |
| `src/world/life/` | the page's side, see above; `clothes.js` gives everybody their own colours for a day (measured from the bodies' pictures by `tools/bake/life/clothes.mjs`) |
| `tools/bake/life/` | facts from raw data, in the order extract, osm, walk, drive, homes, people, places, transit, jobs, weld |
| there: `lanes`, `lines`, `tracks` (with `turnback`), `stage` (with `footways`, `doors`, `spots`, `seats`, `decks`, `looks`, `offtrack`), `curbs` | the ground the page needs: lanes, bus ways, tracks, footways, places to stand and sit |
| there: `page`, `drives`, `runs`, `cards`, `days`, `parked`, `about`, `squeeze` | the files of a day |
| `tools/life/run.mjs` | one day of a sheet: diaries and the ledger; `--ask <port>` keeps it open for questions |
| `tools/life/test.mjs` | rules that may never fail, read from the record and not from the simulation's own state |
| `tools/life/compare.mjs`, `usual.mjs`, `sights.mjs` | totals next to published ones; usual crowds; how many see a sight |
| `tools/life/stream.mjs`, `driving.mjs`, `riding.mjs`, `lights.mjs`, `asking.mjs` | the page's helper without a page: people, cars, buses with riders, lights, the panel's questions |

A whole day for the page:

```
node tools/bake/life/lanes.mjs
node tools/bake/life/lines.mjs
node tools/bake/life/tracks.mjs
node tools/bake/life/page.mjs --day 179 --stage 4 --dir <new folder>
```

## Never

Checked over the whole record of a day, for everybody (`test.mjs`):

1. A day has no gap and no overlap; each step begins where the last one ended.
2. Nobody is faster than legs on that slope, or than the vehicle they are in; who rides is where the vehicle is.
3. Every moving vehicle has its driver, a cable car two people, and never more riders than places.
4. Nothing is sold in a closed shop or in one without its staff.
5. No child under ten without its grown-up, asleep or awake.
6. All accounts add up to what they were.
7. Everybody sleeps, in a bed that is theirs.
8. Who meets somebody is met: both records say the same place and time.
9. No more people in a restaurant than it has seats, no more children in a nursery than places.
10. Who works is there on time, stays, and goes home.
11. Cars are driven from where they stand.
12. Nobody is left hanging.

The page's helper has its own: nobody leaps, walks faster than they can, or sits where somebody sits; nobody is on foot and in a car at once; no car jumps.

## Compared with published totals

`compare.mjs` prints them side by side; the sources stand in `tools/life/published.json` and `local.json`. The numbers below are runs of sheet J3 alone: everybody who lives, works or spends time there, 109,618 people on Tuesday, June 28 and 144,442 on Saturday, July 9. Boardings are therefore only those of these people. The same table for the whole city is still to be made.

| what | published | here |
|---|---|---|
| asleep, hours a day | 8.76 | 8.56 |
| at work | 4.26 | 5.33 |
| leisure (television alone) | 4.60 (2.33) | 5.80 (1.90) |
| eating | 1.16 | 1.57 |
| household | 1.88 | 1.37 |
| shopping | 0.67 | 0.37 |
| caring for others | 0.53 | 0.14 |
| ways a day | 4.48 | 4.51 |
| on foot / car / transit / bicycle, % | 44 / 38 / 12 / 2 | 69 / 12 / 15 / 3 |
| to work: car / transit / foot / bicycle / at home, % | 38 / 25 / 10 / 4 / 20 | 25 / 23 / 14 / 7 / 31 |
| people passing Lombard and Hyde, Tuesday | 6,670 | 9,130 |
| Hyde Street at the Wharf, Tuesday / Saturday | 16,806 / 23,622 | 22,368 / 39,001 |
| Jefferson, Taylor to Jones, Tuesday / Saturday | 19,818 / 65,328 | 64,958 / 115,890 |
| cars down the crooked block, Tuesday | 1,560 | 2,358 |
| cars on Columbus, Tuesday | 11,900 | 4,653 |
| boardings of the cable cars / the F line | 7,700 / 9,800 | 6,087 / 7,245 |

Misses and what is behind them:

- **Cars.** The published shares are for the whole city; J3 is one of its densest corners, and visitors walk. Traffic that only passes through and trucks based outside the city are missing, which is why Columbus has less than half its cars.
- **The Wharf is too full.** A third more on Hyde, two to three times as many on Jefferson as were counted in 2008. The number of visitors to its sights is my estimate, and parties go to and fro between shops and sights instead of along one line.
- **Shopping and caring are too short.** Shops are visited quickly, and minding a child while doing something else counts as the other thing.
- **Shops at the edges.** A few get no customers at all, others at the Wharf serve 250 people with one clerk.

## Assumptions

What the facts do not say and somebody had to decide. The number behind each stands next to its code.

- **Homes:** which records of the census sample live in which house (block totals fit, the rest is by lot); the census's "shelters" at the Wharf are boats; first names by age and origin.
- **Work:** staff by size of the place, pay by role, shifts from opening hours, how many work at home on which day, homes and hours of drivers from outside.
- **Money:** rent and costs of businesses, taxes, what is bought where and for how much.
- **Habits:** who has a dog, prays, plays, runs, gardens, plays an instrument; who calls whom and when; what people like to read and watch.
- **Visitors:** how many go to which sight (`tools/life/sights.json`), how long they stay and rest, when hotel rooms are ready, tickets to Alcatraz every 35 minutes, prices at the door where only a listing was found.
- **Muni:** which yard a line belongs to, the length of its buses, which lines have wires, how long a bus stands (5 seconds and 1.7 a person), station exits marked `guess`; two cars on the K, L, M and N, every fifth car of the F from Milan; how fast trains run and brake; which platforms are high where the map does not say; where trains change direction (the nearest switch with room for the whole train, 25 seconds, 50 for two cars); half a turn on the turntable in 24 seconds and 7 before and after for the crew.
- **Streets:** how hard people brake and how long they wait for a gap, no turn on red where walkers get a head start, 25 miles an hour nearly everywhere.
- **Clothes:** which colours people wear and how often (much black, grey, navy and denim).
- **On foot:** how people wait at a curb, queue at a door, step aside; who sits down and for how long; which footways lie on a bridge or in a tunnel.
- **Cars at the curb:** which household owns which parked car (the nearest free space, longest stay first), who has a garage.
- **The city is the city of about 2023**, as far as the sources go; every working day on the page is this Tuesday, every free day the Saturday.

## For the film

- The first kitchen light on Russian Hill, a few minutes before six, and who switched it on.
- The first cable car leaves the barn with two people on it. Bread is carried into a restaurant that is still dark. Exercises in the fog on Washington Square.
- Windows light up one by one in the evening, each because somebody came home.
- The last guest leaves, the till is counted, the chairs go up.
- One person from morning to night: the first of the house to fall asleep, the last to switch off the light.

## Status

**Done:** homes, jobs, shops, timetables, visitors for the whole city; a Tuesday in which all rules hold for J3, a Saturday likewise; people on foot, cars, buses, streetcars, light rail and cable cars on the page for the whole city on that Tuesday; whoever is clicked tells who they are, what they do and why, where they live and work, and their day.

**Weak:** the misses above. Cars come and go out of sight instead of pulling out of a parking place. A parked car on the page stands there all day and does not look like the car its owner drives. There are 49 bodies with their faces and hair, dyed anew for every person; whoever drives for Muni wears navy, which is my guess at the uniform. High platforms are not built, and the lanes of the cars do not follow the tracks yet, so that cars and trains get in each other's way. The turntables are not drawn yet: the cars turn on the bare street. All cable cars of Powell Street wear one of three numbers and the sign of the Hyde line; every PCC car is lettered 1050 and every light rail car 2087, whatever the panel says. The queues for the cable cars are shorter than real ones at midday. Trucks look like vans. Nobody buys gas or uses a shared bicycle. Children under four are not drawn, and no dogs. Visitors who stay with relatives or in rented flats, cruise passengers and tour buses are missing. People who sleep on the street are only counted as residents of shelters. A few people without a duty go long without a meal.

**Not checked yet:** the rules over the whole city (only sheets); boardings by line for the whole city; people and buses beside photographs; the hour around four in the morning, when one day ends and the next begins.

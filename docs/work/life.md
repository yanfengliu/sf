# Life: who people are and what they do

This is the design and the notebook of the `life` session. The plan it belongs to is [full-city.md](full-city.md). What is finished, measured and weak stands at the end and is kept current.

## In one paragraph

A simulation of everybody who lives, works or spends the day in San Francisco. It runs on facts and a seed, without three.js, the same in Node and in a helper of the page. People have a home, a family, a job, money, habits and friends. Each morning their day is planned from duties, needs and what they like; then events carry it out in a world with real distances, timetables, opening hours, seats, queues and prices, and plans change when something comes up. What is shown on the page, told in a diary or said about a person after a click is always read from the same record of what happened.

## Rules of the model

1. **One truth.** The events write a record: who was where, from when to when, doing what, why, with whom, in which vehicle. Positions, words, shop windows and totals are views of that record. Nothing is staged beside it.
2. **Everything has a cause.** The reason is stored when a decision is made (a duty, an empty fridge, a missed bus, a friend's call), not made up afterwards.
3. **Chance only makes people and small surprises.** Every draw comes from its own stream, `hash(seed, concern, who, day)`. A change in one place does not reshuffle another, and any day can be computed without the days before it.
4. **Things are moved, never made.** Money goes from one account to another; goods go from supplier to shelf to kitchen to plate; people go by legs or in vehicles.
5. **Measured first.** Where a public record exists it is used. Where it does not, the assumption is written down here and in the code.
6. **Residents are invented.** They have first names only. No name is ever tied to a house number: words say "a flat on Hyde near Union".

## Time

- A day runs from 04:00 to 04:00, in whole seconds, like the national time use survey, because that is when the fewest people do anything.
- `day` is the day of the year as on the page (1 is January 1). The year has no number; its January 1 is a Saturday, so that day 179 is a Tuesday, June 28 (as in 2022 and 2033). Holidays and customs follow from the rules of the calendar: Pride was the Sunday before, Independence Day is the Monday after. Schools have been closed since the start of June.
- A run may start on any day. The state of that morning (days since the last wash, what is in the fridge, stock on the shelf, where the car stands) comes from the household's own rhythm; when a run goes on into the next day, the real state is carried over.

## Facts

Read through `load()` of `tools/data/index.mjs`, turned into numbers by `tools/bake/life/`, kept in `data/work/life/`, packed for the page into `public/world/life/`. Where a set does not exist yet, the bake reads the raw file or makes a stand-in of the same shape and says so.

| File | Holds | From |
| --- | --- | --- |
| blocks | 5,954 census blocks: people by sex and age, households by size and tenure | 2020 census (DHC) |
| patterns | 18,000 households and 39,600 people as records of traits that go together: ages, family, origin, language, income, work, hours, start of work, way to work, rent, cars | ACS microdata 2020 to 2024 (anonymous), plus people from outside who work in the city |
| flows | 729,550 jobs: work block, home block or county, trade, pay | LODES 8, 2024 |
| homes | every dwelling: building, floor area, bedrooms, year, tenure, rent | assessor's roll, building records |
| places | shops, kitchens, hotels, offices, schools, parks, with kind, hours, seats | OpenStreetMap, business register, regions |
| streets | walking and driving graph with length, climb, names, stairs | OpenStreetMap, city survey, laser heights; the `streets` graph once it exists |
| `transit.bin` | 120 lines, 29,270 trips on a weekday without school, a Saturday and a Sunday, with vehicle blocks, running times, stops and tracks; stations of the region and the towns they serve | the operators' timetables as the State of California republishes them (Cal-ITP dataset, Creative Commons Attribution, meant for analysis and not for trip planners); exact stops and lines from the city |
| rules | street cleaning, meters, permits, garbage days | city records |

## Who there is

**Households.** For every block, households are drawn from the patterns of that part of the city so that the block's own census counts come out: households by size and tenure, people by age, origin of the householder, and the income level of the tract. The population is then scaled from 2020 to today (about 828,000).

**Homes.** Each household gets a dwelling of its block whose size, year and tenure fit; rent comes from the record and the year of moving in (long tenants under rent control pay less).

**Jobs.** A worker's record says trade, occupation, pay, hours, usual start and way to work. The work block is drawn from the flows between home and work, among places of that trade that still need people. Commuters from outside come from the records of people who live elsewhere and work here, and enter through the station, bridge, pier or road that fits their county.

**Ties.** Friends, relatives and colleagues are pairs that both sides can compute: people of a like kind (same part of town and age, same origin, same firm) are put in a shuffled order and neighbours in that order know each other. A meeting between two is computed from both rosters, so it stands in both diaries or in neither.

**Visitors.** Hotel guests fill real rooms at the season's occupancy, day visitors come from the region. They travel as couples, families, friends, groups or on business, with an itinerary made from sights, opening hours, distances and their time in town.

**Habits.** Every person keeps the same early or late temper, coffee, breakfast, exercise, faith, dog, favourite shops, cook's repertoire and pastimes from day to day. They depend on age, origin, income, family and health. Weekly habits have their weekday.

## State

- **Person**, fixed: record, household, job or school, body, temper, habits, ties. Changing: the step they are in, where, with whom, what is left of the plan, hunger, tiredness, how long since company and exercise.
- **Household**: dwelling, account, food at home in meals, days since laundry and cleaning, cars and where they stand, who looks after whom.
- **Place**: open or not (a shop is open only while staff is inside), staff on duty, people inside, seats taken, when each counter is free again, shelves by kind of goods, till.
- **Vehicle**: driver or crew, line and run or errand, where, who is inside, how much it carries.
- **World**: weather of the hour, free curb space per block.

Per person this is about 60 bytes besides the plan; a plan is about ten steps of 12 bytes. The whole city fits into roughly 250 MB of number arrays.

## A day is planned

At 04:00, household by household, because families share people, cars, meals and money.

1. **Duties.** Work from the firm's roster (shift, days off, days at home for those who may), school or its summer replacement, care of small children and of the old, appointments.
2. **Care first.** Every child under ten has a named grown-up for every minute: parent, grandparent, nanny, day-care or camp. Bringing and fetching are tasks with a time window, given to whoever can do them on the way. If nobody can, somebody's work starts later.
3. **What the household needs.** Shopping when the fridge says so, laundry, cleaning, bins the evening before the truck comes, moving the car before street cleaning, pharmacy, post. Whoever has time and passes by does it.
4. **Meals.** Three a day in their hours: at home with what there is, packed, bought, or in a restaurant; families eat together when they can.
5. **Meetings and habits.** The choir on Tuesday, the run by the water, the friend at eight.
6. **What one would like.** Free hours are filled from needs (rest, company, movement, something new) with things that fit age, money, weather, hour and distance.

Each item has a place, a time window, a length with a minimum, a rank, companions and a reason. Items are put into the day where they cost least extra travel; the lower ranks give way. Travel uses the way that fits: time, money, climb, luggage, children, weather, the ticket or car one has.

**At home** between these fixed points the hours are filled by a function of the person, the gap and the state of the household (cooking, dishes, work at the table, play, a call, television, a nap). It costs nothing until somebody looks: the page, a diary or a test asks for it.

## The day happens, and plans change

One queue of events in time order. Every person, vehicle and place has at most one event waiting, so the queue is a list per second, and adding or removing costs the same at any size. An event ends a step and starts the next: leave, walk, wait, board, get off, stand in line, be served, pay, begin, end.

What can go differently, and what people then do:

- Late because of a bus, a line or a long talk: the next flexible thing gets shorter or is dropped, a duty is reached by a faster way if there is money for it, otherwise one arrives late and the others wait or go on.
- The bus is full or does not come: wait for the next, take another line, walk.
- The line is longer than one's patience: another shop, or later. The shop is closed because nobody came to open it: the same.
- What one wanted is sold out: something else, or another shop.
- Fog or wind where sun was hoped for: another place, a warmer coat, home earlier.
- Somebody is ill, a child has a fever, a colleague calls in sick: care and shifts are given to others, with the reason passed on.

## Money

Every household, firm, public office and the world outside has an account in cents. `pay(from, to, cents, what)` is the only way money moves, so the sum over all accounts never changes. Wages are earned by the hour and paid on pay day, rent on the first, purchases at the till, tips to the staff, sales tax to the city, fares to the operator, goods to the supplier. What a household spends follows its income and the consumer expenditure survey; what a thing costs is a price list with a level per shop. `run.mjs` prints the ledger and checks it.

## Shops, staff, goods

- **Positions.** A place needs so many people in each role at each hour (from kind, size, hours and the jobs counted in its block). Shifts cover opening hours plus setting up and closing; positions rotate through the week so that everybody has days off. A place without staff is closed.
- **Work has content.** What a cook, housekeeper, nurse, gripman or accountant does at ten in the morning depends on the trade and the phase of the shift, with breaks at the right time.
- **Counters and tables.** Being served takes time per customer and server; the line is what has not been served yet. Restaurants have seats and a kitchen that closes before the door.
- **Stock.** Goods are counted in a few kinds (fresh, bread, dry, drinks, household, medicine, clothes, souvenirs, books, prepared meals). Selling lowers the shelf; what is missing is ordered in the evening.
- **Deliveries.** Suppliers send trucks with drivers on rounds, in the hours usual for the goods: bread and fish before dawn, produce from the wholesale market, beer in the morning, parcels all day. Somebody has to be there to take them in. What comes in is paid, what spoils is thrown away and counted.

## Transit

Vehicles run the operators' own timetable: every trip of Muni, BART, Caltrain, the ferries and the neighbours' buses that touches the city, with the vehicle that runs it (`block`), on a weekday without school, a Saturday or a Sunday; public holidays run like a Sunday. Late buses stay late, nobody overtakes the one before, and about six in ten arrive between one minute early and four late, as Muni counts it. A vehicle's day is cut at ends of the line into pieces of three to five hours, two pieces with a break make a duty, and each duty has an operator from the line's yard, a cable car a gripman and a conductor, with a way to work before the first bus. Crews of BART, Caltrain, the ferries and other counties are not followed: they live outside. Riders wait at real stops, board while there is room, and get off at real stops. In a run for one sheet, riders who are not simulated are added as a load from published counts.

## Cars and parking

A trip by car has a driver with a licence and a reason. It starts where the car stands and ends at a free space: own garage, permit curb near home, meter, garage. When the block is full the driver circles outward and walks back. Before street cleaning cars are moved or ticketed. Taxis and rides have drivers with shifts. Cars without a driver, which do exist in the city, are left out: the owner's rule is that no car drives without one.

## Weather

A function of day, hour and place, from the normals of late June: low cloud in the night and morning, sun first in the Mission and last in the Sunset, wind from the west after noon, 13 to 19 degrees. It decides coats, walks, terraces and the beach. It has to agree with the sky of the page.

## What is computed when

| When | What | Cost aimed at |
| --- | --- | --- |
| Bake, when data changes | facts, households in their homes, jobs, places, streets, timetable | minutes, in Node |
| Opening | unpack, rosters, ties as functions, walking times between corners nearby | a sheet 0.5 s, the city 5 s |
| 04:00 of a day | plans of all households, rounds of the suppliers, crews | the city 10 s, spread out |
| Every event | the next step of one person, vehicle or place | less than a microsecond on average; about 25 million a day in the whole city, 300 a second in real time |
| When somebody looks | home hours, exact way along the sidewalk, words | well under a millisecond a person |

A **sheet run** (`--sheet J3`) takes everybody with a reason to be there: residents, staff, visitors, guests, friends and the crews of its lines. The rest of the city exists as places and timetables. A **city run** takes everybody. A person's plan does not depend on which of the two is running.

## On the page

`near(x, z, radius, time)` gives the bodies and vehicles around the camera, `at(person, time)` one of them. The simulation runs in a worker and hands over plain numbers; the main thread only turns them into bodies, a few at a time.

Nobody pops in or out. People enter through doors, vehicles, stairs and corners, and where the edge of what is drawn lies in the open they blend in over more than a third of a second. When the clock is turned, one crowd dissolves into the next.

## Code

| File | Does |
| --- | --- |
| `src/life/` | the simulation: `index.js` opens it and answers `at`, `near`, `who`, `diary` |
| `tools/bake/life/` | facts from raw data |
| `tools/life/run.mjs` | one day of a sheet or the city: diaries and the ledger |
| `tools/life/test.mjs` | rules that may never fail, read from the record and not from the simulation's own state |
| `tools/life/compare.mjs` | totals next to published ones |
| `src/world/life/` | what the page does with it: bodies, cars, the card after a click |

## Never

Checked over the whole record of a day, for everybody:

1. A day has no gap and no overlap; each step begins where the last one ended.
2. Nobody is faster than legs on that slope, or than the vehicle they are in; who rides is where the vehicle is.
3. Every moving vehicle has one driver who is old enough, awake and on duty, and never more people than places.
4. No customer in a closed shop, no open shop without staff.
5. No child under ten without its grown-up, asleep or awake.
6. All accounts add up to what they were; every till, shelf and fridge too.
7. Everybody sleeps, eats at least twice, and has a bed that is theirs.
8. Who meets somebody is met: both records say the same place and time.
9. No more people in a home than live there or visit, no more in a restaurant than it has seats.

## Compared with published totals

Hours asleep, at work, at table, on leisure; share awake by hour; way to work and hour of leaving; trips a day and their ways; riders by line; visitors on the crooked block and at the Wharf; spending by kind. Misses are named in the last section.

## For the film

Moments worth flying into; every one is computed, so the hour can be looked up with `run.mjs`.

- The first kitchen light on Russian Hill, a baker or a gripman getting up at four.
- The first cable car leaving the barn with its crew, coffee in hand.
- Trays of bread carried into a restaurant before anybody sits there.
- A grandmother doing her exercises while the fog still lies on the bay.
- The last guest leaving a bar and the bartender counting the till.

## Status

Started 2026-12-23. Census, microdata and job flows are cut out (`tools/bake/life/extract.mjs`). Nothing runs yet.

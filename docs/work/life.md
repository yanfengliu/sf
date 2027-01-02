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
| `places.json` | 33,020 places: shops, kitchens, hotels, offices, schools, parks, sights, with kind, hours, size, seats, jobs | OpenStreetMap, business register, health permits (seats), licensed nurseries and homes, hotels' own room numbers, regions |
| `walk.bin`, `drive.bin` | sidewalks, crossings, stairs and paths with the time each way on that slope; streets with direction and lanes; hub lists for exact shortest ways; in streets where the map has no sidewalk, the sidewalks as they are drawn, with corners and crossings (`sides.mjs`) | OpenStreetMap, laser heights, the drawn ground |
| `transit.bin` | 120 lines, 29,270 trips on a weekday without school, a Saturday and a Sunday, with vehicle blocks, running times, stops and tracks; stations of the region and the towns they serve | the operators' timetables as the State of California republishes them (Cal-ITP dataset, Creative Commons Attribution, meant for analysis and not for trip planners); exact stops and lines from the city |
| `jobs.bin` | who works where: jobs counted, positions on rosters, visits to homes, commuters and the gate they come through | LODES 8 (2024), the census records' own way and minutes |
| `life.bin` | all of this welded into 5.4 MB of number columns | |
| `src/life/rates.js` | how often people go somewhere, what they do at home by age, sex, hour | American Time Use Survey 2023 to 2025 |
| `known.json`, `stations.json`, `prices.json` | what the maps do not say about single places: hotel rooms, seats, camps' hours, the artists' corners; exits of the underground stations, those under Market Street as built (`stairs.mjs`); prices at the door of 27 sights | the houses' own pages, listings where marked |
| `tools/life/published.json`, `local.json`, `customs.json`, `sights.json` | totals to compare with; facts about shops, prices, wages and rules; markets, feasts, games and small customs; visits a day per sight | each line names its source |

## Who there is

**Households.** For every block, households are drawn from the microdata so that the block's own census counts come out: households by size and tenure, people by age, origin, and the income level of the tract; scaled to today's homes. 814,537 residents in all, 25,342 of them in dormitories, homes for the old, wards, shelters, boats and the jail.

**Homes.** Each household gets a dwelling of its block whose size and tenure fit.

**Jobs.** A record says trade, pay, hours, usual start and way to work. Places that cannot open without somebody choose first; then the workers choose among counted jobs of their trade, by the way and the minutes they told and by where people of their tract really work. Work that needs hands or people in front of one is done at the place, never "at home". 237,571 commuters come from the records of people who live elsewhere and enter through the station, bridge, pier or road that fits their county.

**Ties.** Friends, relatives and colleagues are pairs that both sides can compute, so a meeting stands in both diaries or in neither.

**Visitors.** Hotel guests fill real rooms at the season's occupancy; day visitors come from the region. Couples, families, friends, people travelling alone or on business, each with a hotel, a day of their stay, the parts of town they mean to see today and what they have seen already. Who comes before three leaves the bags at the desk and goes for lunch first.

**People from around the bay** (`callers.js`). On a weekday about 100,000 come for something else than their job: a doctor, a meeting, relatives, the shops, an exhibition, a few hours outdoors; some 36,000 more only for the evening, for dinner with friends, a show or a bar. Another 37,000 drive through on the way from Marin to the peninsula or from Oakland to the airport, and stay at the wheel. Each has a town, a way that fits it (car, BART, ferry, Caltrain), and a whole day around the visit: who comes for the evening has worked at home first, and friends from one town each live alone.

**Residents leave the city too.** Besides the 36,000 who drive to work outside, people take somebody to the airport, visit relatives in Oakland, shop at the big stores in Daly City or see a doctor in Berkeley (table `AWAY` in `plan.js`). In the morning the Bay Bridge is full, and a quarter to a third of those who would drive from the East Bay take the train.

**People who work in the streets.** Letter carriers, parcel vans, refuse trucks, suppliers, parking officers, repair people with a route of real doors; taxi drivers and couriers who take the calls that come; the operators and conductors of every Muni trip.

**Habits.** Everybody keeps the same temper, coffee, sport, faith, dog, licence and pastimes from day to day.

**Matches** (`games.js`). Tennis, pickleball, basketball, soccer, softball, volleyball and bowls need others. Before anybody plans the day, those whose day for sport it is and who are free look for company: people who live within reach of the same ground (2.8 km for basketball, 3.4 for tennis, 8 for softball and volleyball) and have an hour in common make up a match of a usual size, two or four at tennis, eight to twelve at soccer, eighteen at softball, in slots of an hour and a half from seven in the morning on. Whoever has a match has no other appointment that day. Whoever finds nobody shoots hoops or kicks a ball alone, or stays away. Skateparks and places to exercise need nobody else. Families whose children are all six or older take a ball along on three of ten outings; with small children three of five outings go to a playground. The grounds come from `public/world/play.json` through `tools/life/courts.mjs`, which has to run again whenever that file or the list of places changes. On the Tuesday that makes about 800 matches of tennis, 210 of pickleball, 206 of basketball, 103 of soccer, 22 of softball, 34 of volleyball and 49 of bowls, on the Saturday 923, 194, 248, 117, 23, 34 and 52; half of the players come from less than 1.1 to 2.7 km away.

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

Vehicles run the operators' own timetable: every trip of Muni, BART, Caltrain, the ferries and the neighbours' buses that touches the city. Late buses stay late, nobody overtakes, about six in ten arrive between one minute early and four late, as Muni counts it. A vehicle's day is cut into pieces, two pieces with a break make a duty, and each duty has an operator from the line's yard, a cable car a gripman and a conductor. Crews of BART, Caltrain, the ferries and other counties are not followed. Riders board while there is room. Whoever waits takes the first vehicle that goes their way, whatever its number, and thinks again when it is full: another line, on foot, a taxi, or home if what they wanted is not worth it. Nobody stands at a stop for longer than fifty minutes. Rides beyond the city cost what they cost there. In a run for one sheet only the simulated people ride.

## Cars and parking

A trip by car has a driver with a licence and a reason. It starts where the car stands and ends with a search for a space whose length depends on place and hour. Whether a round from home is done by car depends on the distance and on how hard it is to park there; what lies within twelve minutes is walked. Seven of ten single houses have a garage that is used for a car. Taxis and rides have drivers with shifts; seven of ten come from other towns; a ride costs more by day than it is worth to most, and late in the evening it is what people like best. Cars without a driver, which do exist in the city, are left out: the owner's rule is that no car drives without one. Nobody of the record rents a bicycle from a dock; on free days riders from elsewhere do, of whom only the way is known (see Bicycles).

The roads out of the city are gates with their own way in and out (`gates.js`): the Golden Gate Bridge, the Bay Bridge, Highway 101, Interstate 280, Skyline Boulevard, Mission Street and Bayshore Boulevard. `ROADS` says which of them people of a town take. The simulation counts the cars at each by hour (`tools/life/hours.mjs`), to be compared with the counts of the state.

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

**On foot** (`stream.js`, `net.js`, `styles.js`, `distant.js`). People walk on footways that are measured against the drawn sidewalks, keep their lane, step aside, walk abreast with their own party, wait at the curb for the light of the drawn signal, form a line at doors, and stand where there is room, 1.5 m² a person at busy places. A crossing in two pieces without room to stand between them is walked in one go. On street bridges and in the car tunnels they walk on the deck (`tools/bake/life/decks.mjs`). A camera at the height of an eye (less than 2.4 m above their feet) counts as somebody standing there: they pass it 0.8 m to the side, beginning 4.5 m ahead, on the side that is nearer and free (`pass` in `distant.js`). Who waits or rests may sit: on benches, in shelters, on lawns facing downhill. Whoever would be late hurries; nobody jumps. People often arrive before the exact ground of their sheet does; the moment it is there, everybody on it gets the exact height. At a sight everybody stays with their own group of two to five, a metre or two from the next, turned this way and that: pictures of each other, one of all together, looking side by side, talking, one of them a few steps off (table `BUSY`); some sit down in the grass; after a minute or two they move on. Whoever strolls along shops goes into one every now and then and comes out again by the same door; where a place is full, people stand on the free ground beside it. The east sidewalk of the Golden Gate Bridge is walked where it is drawn (`tools/bake/life/gate.mjs`), with a look over Fort Point, at the south tower and in the middle.

**Waiting for a cab.** Whoever calls one at a door stays inside until one or two minutes before it comes. Whoever has to wait more than four minutes in the street, as after a full bus, looks about, walks to a café, a shop or a hotel near by that stays open (at most 170 m and four minutes away) and comes to the curb when the cab does. Where there is none they stand at a wall along the block and go to the curb for the last minute or two.

**From the door to the sidewalk** (`porches.mjs`) people take the paved way of the front yard where one is drawn: 15,397 of 175,024 doors have one.

**The stairs at Francisco Park and Ghirardelli Square** (`public-stairs.mjs`). Walkers follow the railings between measured landings. Both shops on the upper terrace meet the same level approach. The day files record each turn by the rank of its exit, so the refit keeps the original rank where the new angle of the steps would exchange two turns on Beach. A visitor can join the flight at either end. Short walks from a group to a path and between standing places also respect the rails.

**The stairs on Stockton opposite the fountain** lead to the north and south paths on the roof of the shops. The north path turns around the hotel and crosses the west parapet on the raised walk. The one on the street bends round the planter below the southern flight. Moving the two stair links to their landings shifts the time between consecutive links. The overall time in quarter seconds stays exactly the same for everyone using these paths. Both directions keep their turn ranks, including routes to transit stops.

**The south walk in Union Square** connects the two western garden stairs, the central flight and the passage between the palms above Geary Street. The approach to each terrace checks the retaining walls and railings. Where a wall blocks the nearest tread, the walker can join the same path at a level landing. The three garden paths carry those landing positions in the K4 net. The check replays the whole party on the rendered ground of both days, including the final steps to meeting places beside the station.

The refit keeps every standing place's number, moving points clear of the banks at Francisco Park, the station roof and planters in Union Square and the sculpture bases on UN Plaza. On the two steep banks, compare heights one metre apart in both directions and leave slopes above 22 percent and the planted beds clear. A quarter-metre map checks each member of a group after the group chooses its centre.

**Gardens and squares laid by hand** (`spots.mjs`). Beds, water, raked gravel and the ground under stairs are no place to stand, a lawn only in parks, on squares and beaches; islands are land, lakes are not. In the Japanese Tea Garden people keep to its paths, terraces and courts, at most 150 at once; whoever comes when these are full is in the tea house or in the shop until they leave (`GARDENS`); it has a fence and a ticket, so no resident strolls or walks a dog there. The lawns of Yerba Buena Gardens hold 90 before ten, 150 until half past eleven, 300 at lunch, 210 in the afternoon and 110 later (a tenth more on free days); all others are in the cafés and shops around, Target or the cinema. The other open sights have no limit: as many plan to go there as have been counted. Nobody stands closer than about 0.4 m to a fountain; paths that meet inside a small basin on the map go round it to a spot on its shore (`water.mjs`). The equipment of playgrounds and the ground it needs is no place to stand or walk (`footways.mjs`). A square on the roof of its garage (St. Mary's Square, the terrace above the waterfall of Yerba Buena Gardens) is ground and no house: `footways.mjs` leaves out what the page leaves out (`GONE`) wherever ground is laid by hand on it. The terrace belongs to the gardens, about every ninth of their places lies there. The passage that the map has behind the waterfall does not exist here; people walk by in front of its basin.

**Walls** (`residents.js`, `distant.js`). Some footways of the map cross a wall because the stairs are missing in the model: beside Metreon and at the south-west edge of the terrace in Yerba Buena Gardens, at the mouths of the Stockton Tunnel, behind some houses on slopes. Where the ground leaps by more than 1.6 m within a hand's breadth, nobody climbs through the air: people walk up to the wall, fade within a third of a second and appear on top the same way. As soon as somebody builds stairs or a ramp there, they walk on it; nothing has to be worked out again.

**Water, sand, rocks and shrubs** (`water.mjs`, `rocks.mjs`, `spots.mjs`). Nobody stands in one of the 393,659 shrubs of `bushes.bin`. Whoever looks at the Golden Gate from Hyde Street stands on the sidewalk on top of the wall, not in the planted slope below it. Nobody stands in a pond or lake of `ponds.bin`, only on decks, piers and the tops of walls above it, and friends who stop on the shore all stay on land. A footway that the map leads over a corner of the water goes round it along the shore, or over the footbridge a few metres beside it and no wider than its planks; on a street's bridge without sidewalks (Mason Street) it has the height of the bridge. The outlines of all waters lie in `net.bin`, so on the page nobody strolls straight across one either. On the beaches whose waterline is known (`data/work/shore.json`) whoever sits is at least 25 m away from it, and a few stand on the wet sand 3 to 12 m up. In the ruins of the Sutro Baths people are on the lookout, on the trails, on the terrace before the caves, on the sand and up on the sea wall and the walls between the basins, whose heights come from regions/lands-end/plan.js; its rocks are found by running the region's own builders, and nobody stands inside one. Left as they are: a trail over the stepping stones of the Tea Garden's pond and one through the memorial pool of Yerba Buena Gardens.

**Streets without a mapped sidewalk** (`sides.mjs`). In the south of the city the open map has the streets only: 4,003 of them, 484 km that people walked in the middle of the roadway. The ground as it is drawn knows better: 3,026 have a sidewalk on both sides, 442 on one. Both sides of every centre line are measured, two lines laid on the sidewalks (708 km), joined at 8,546 corners, with 5,741 crossings and 2,946 ties to the ways of the map. 305 streets (49 km) without any drawn sidewalk are walked along the rim, facing the cars; 219 that exist on paper only are left out. 47 km of 3,758 are still walked in the roadway, most of them park and Presidio roads without a sidewalk.

**Down into the stations** (`stairs.mjs`). The ordinary flights take people both ways. At 25 moving stairs, riders coming up can also step onto a tread, follow it at the speed of the visible steps and walk off at the landing. At 16th and 24th Street Mission the four openings keep the walkers and waiting places outside the parapets. The lift routes stay open. The same landing lines, step spacing and clock serve the nearby and distant views.

**High platforms** (`platforms.mjs`). At Folsom, Brannan and 2nd and King the riders of the N wait near the shelters and come and go by the ramps at the ends. At 4th and King the 22 m platform meets the middle doors of the paired cars. Their outer doors stay closed. The train fits between the crossings and keeps its steps folded at the platform (`rails.bin`, `wd` 4).

**At the tables outside cafés** (`tools/bake/life/terraces.mjs`, `cafes.mjs`, `dishes.js`). There are 435 tables with 1,080 seats at 259 shops. The tables stand clear of doors, trees, meters and hydrants and leave six feet for walking. Most guests come around noon. Friends share the smallest free table big enough for the party, with four minutes between parties. They walk around the tables, take their seats and eat or drink for as long as their visit lasts. When someone finishes early they can talk or look at their phone. Plates, bowls, cups, glasses and forks appear within 60 m.

**Cars** (`roads.js`, `driving.js`, `rolling.js`). A trip follows the lanes painted on the street, keeps its distance, stops at lights, stop signs and for people on the crosswalk, and gives way. At a junction without lights whoever has stood at the line for more than twenty seconds gets the next turn (`turnOf`): nobody whose way crosses theirs sets out before them. That took the cars that a jam removes around Hyde and Lombard from 203 to 179 in fourteen minutes, and those that stand for more than 45 seconds from 70 to 45. The simulation finds ways without knowing how many others want the same street; `tools/bake/life/spread.mjs` then counts the cars on every piece of street in twenty minutes against its lanes and its share of green, and whoever meets a full one looks for another way there, a third of all trips. Private cars keep off the closed part of Market Street. Its driver first walks to it, and nobody walks away from a car before it has arrived. In every car sit the people of the record (`cabs.js`): whoever drives with both hands on the wheel, grown-ups beside, children and the passengers of a cab in the back. They are there within 82 metres of the camera; glass is clear within 70. Whoever works from a van or truck drives the one of their round (`rig()` in `drives.mjs`): step vans for parcels, box trucks for goods and furniture, garbage trucks; one called car in seven is a taxi. At the customer's door trucks stand a minute or two in the second row with all blinkers on, not on the arteries. The lanes lie on the drawn roadway between the curbs, on the tracks where streetcars run in the street, on the two big bridges where their decks are drawn (`tools/bake/life/spans.mjs`), and take their height from tunnels, bridges and cuts. The two directions of a divided street share its roadway by halves; stop lines lie before rails that cross.

**Vehicles of a film** (`invite` in `driving.js`, `src/app/film/road.js`). A car or cable car that a film puts on the road keeps to the timetable of the film, and nobody steers it here. Without being told, the others drove straight through it: on the crooked block, where the film goes at walking pace and everybody else twice as fast, a stranger's head filled the picture. Now its whole way is told to the helper before the film begins. There it stands in the line of its lane like any other car, so whoever comes behind falls back, whoever is close ahead does not dawdle, and on rails it counts as a cable car. It stops for nobody, so whoever would still stand in its way within a quarter of a minute is taken out while the camera cannot see them. `tools/guesttest.mjs` lets the real trips of sixteen hours meet both: 753 would have driven through the car and 570 through the cable car, now none.

**Which streets the cars take** (`ways.mjs`, `outside.mjs`, `spread.mjs`). The simulation knows from where to where somebody drives and when; the streets between are chosen afterwards for the whole day together. The map's quickest ways alone would put everybody on the one street that is seconds shorter. So every stretch of street is liked more or less, between half and one and seven tenths of its time, in the way that brings the cars closest to the counts of the city and the state; sixteen kinds of drivers have habits of their own; nobody takes a way that is more than a quarter and 45 seconds longer; and whoever meets a full street looks again. What the counts still ask for then are drivers from other towns, 53,622 on the Tuesday and 57,981 on the Saturday: with goods, with a trade, on an errand, or only on their way through, for example from Marin down 19th Avenue to the Peninsula; never more than a road over the city line has room for. The panel knows their town, their trade and why they are here (`src/life/strangers.js`), but they have no day of their own. Last of all the taxis look once more (`taxis.mjs`): to them the closed part of Market Street is open, which `spread.mjs` did not tell them, and hardly one was seen there; now twenty to thirty-six an hour pass between Fifth and Eighth Street instead of three or four, by ways that are no more than a quarter and 45 seconds longer.

**Bicycles** (`cycles.js`, `driving.js` with `wheels: true`, `tools/bake/life/bikes.mjs`). Whoever goes by bicycle in the simulation rides it on the page: 60,238 rides on the Tuesday, 27,720 on the Saturday, a seventh of the riders on a rented e-bike. The way is chosen by what riders like: painted lanes, the city's numbered routes and level streets are worth a detour, big streets without a lane and hills over eight percent are avoided (`TASTE`, fitted to the city's own counts at 89 junctions). They ride in the painted lane where the ground has one; elsewhere a door's width beside the parked cars, or 0.8 m from the curb, and they keep that line from block to block instead of swerving into every gap. Where the strip is too narrow they share the lane, and cars wait or go around them.

The Tuesday fits the counts of the city (Market and Fifth Street from 16:30 to 18:30: 1,600 riders, counted 1,438). On the Saturday the simulation lets people ride in the morning, and from noon on hardly anybody: 1,392 rides begin between four and five, on the Tuesday 3,404. By the national travel survey a Saturday around the bay has 0.76 times the rides of a working day, seven of ten from noon to seven (45 and 250 rides in the sample, so give or take a fifth). `outside-bikes.mjs` adds what is missing, 18,064 riders of whom only the way is known, as the drivers from other towns are: half of them on rented electric bicycles from one of the 117 docks of the map to another, most others on their own, some with a meal from a restaurant, a quarter with a friend. Market and Fifth Street has 595 of them in those two hours now instead of 197. Shares and distances are my numbers.

Bicycles and cars are two worlds of the same kind that step together and see each other. A car leaves 0.92 m where it can and does not pass with less than 0.36 m. Riders stop at red lights, go to the front where there is room, roll through a stop sign when nobody comes, lean in curves, let the pedals rest downhill and before a stop, and stand on one foot while they wait. A rider appears on the bicycle or not at all: a bicycle is drawn once its rider is known.

**How far traffic reaches** (`far()` and `BIKES` in `driving.js`). Eight hundred private cars at most are near the camera. Over a full downtown that many stand within 700 to 760 m, and with them the radius of all traffic shrank: seen from above Market and Seventh Street, where the timetable has 64 buses, streetcars and cable cars within 1,100 m at 16:42, a third to a half were missing. What runs by the timetable keeps the whole 1,100 m now, only private cars draw back. People on bicycles ride within 480 m instead of 270 and are drawn to 520.

Curves of all vehicles are a straight piece, a round arc and another straight piece; the front axle follows the mean of the way two meters before and behind it, so that nobody jerks sideways. Streets that begin with a piece of a few meters at a crossing (416 directions) have their stop line on the street before it.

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
| `about.json` | days that exist, bodies, how many people, the floors of Pier 39 |
| `<sheet>/net.bin` | footways, doors, places to stand and sit, seats at café tables, room, decks, outlines of ponds and lakes, curbs, rooms where one can wait and until when, ramps of high platforms |
| `<sheet>/<day>/<hour>.bin` | who walks and who stays in the open on that sheet in that hour |
| `folk/<day>.bin` | everybody of a day: body, height, pace; and the tables needed to read the hours |
| `roads.bin`, `drives/<day>/` | lanes, and where one rides beside them (`bikes`); trips by car in pieces of twenty minutes, in the order of who drives (`trips.js`), and in the same files the trips by bicycle |
| `lines.bin`, `lines/<day>.bin`, `lines/<day>/<k>.bin` | ways and stops of the bus lines; the trips of the day; their riders |
| `rails.bin` | tracks of every line with heights, stops, side of the doors, and how a car gets from the end of a line to its next trip: loop, change of direction, turntable |
| `names.bin`, `cards/`, `cards/<day>/` | who everybody is, 512 people a file; visitors of a day |
| `days/<day>.bin`, `days/<day>/` | the sentences of a day; the whole day of everybody, 512 people a file |
| `parked/<day>/` | whose car stands at which space along the curbs (the spaces of `parked.bin`, and of `dress.bin` for the first area) |

**Kept small** (`src/world/life/squeeze.js`, written by `tools/bake/life/squeeze.mjs`). What a program can find out again is not written down. Nearly nine walks in ten take the quickest way between two doors, so only the two doors are kept and the helper finds the way; when somebody arrives follows from the way and their own pace, and only the seconds that differ are kept; whoever lives or travels with the person before and does the same is written as "the same again". The rest is packed by how often each value turns up in the whole day (range coding with tables shared by all files of a day). The hours of the Tuesday take 36 instead of 79 MB, the trips by car 16 instead of 19. Every file was compared with what it replaced: no way, no stay and no sentence differs.

**Left out** (`tools/bake/life/lean.mjs`, the last step of a day). Nobody can ask about somebody whom they cannot meet: the days in words of people who are neither in the open nor in a car nor have one at a curb that day are not written, and neither are small things at home and at work of less than about half an hour (a glass of water, a look at the phone); meals, cooking and reading stay. That takes the days in words from 59 to 50 MB.

One day of the whole city takes 117 to 120 MB, what all days share about 27: 264 MB for the Tuesday and the Saturday, of the 285 that this part may use and the 450 of the whole city.

## People at home

Whoever the record says is at home is seen in their room, doing what they do there: supper at the table, a child over homework, somebody asleep in front of the television. The rooms are those of `src/world/interiors/` ([interiors.md](interiors.md)). Everything follows from the day and the clock of the city: the same moment shows the same, also right after a jump in time.

**From the record to a chair** (`src/life/indoors.js`, `src/world/life/athome/`). A plan says what its places are for, the record says what somebody does; the two were made apart and know nothing of each other. `places.js` reads a plan as a list of places: every chair at its table, every seat of a sofa and whether it faces the television, the halves of a bed, the floor in front of stove, sink and wardrobe, the windows, free floor. `doing.js` brings the hundred activities of the record down to 39 and says for each where it is done and what it looks like, the best place first. `link.js` gives the households their homes (the biggest gets the most beds) and every stay its place: couples share a bed, whoever does something together sits together, two people never share a chair, nobody sits in a wall. Where a home is too full they double up as people do: on the floor, on the edge of a bed, standing at the counter. Two in five of those who have the television to themselves lie down on the sofa in front of it. Whoever helps with homework leans over the chair the child sits on, from the side the plan leaves free. Washing is folded where there is a top of the right height, otherwise they do something else.

**Who lives where.** The page cannot run the simulation, so the households with their stays are written to files, one a day and sheet; places are worked out on the page, because rooms change more often than people. In J3 6,640 households live in their own house on the Tuesday and 331 in an empty home close by. Elsewhere the plans have far fewer homes than the record: in K4 3,268 of 10,813 households find one. One reason is that 1,855 houses of the city stand in the land use table as shops or offices; the record has 6,365 homes there, their plans none.

**Who is drawn, and how** (`athome.js`). Up to 62 m away, further with a long lens, and only if the line from the lens goes through a pane of their room: at most 160 at once. Whoever stands inside a house sees those up to three doors away, not everybody behind the walls. The nearest ten within 9 m are posed by the crowd anew in every picture, like people on the street. The others take turns between 3 and 24 pictures of what they do, which a helper works out in advance (`poser.worker.js`). What they hold lies in those pictures as well and glides from one to the next with the hand (`act/between.js` of the crowd). Whoever comes nearer passes over from those pictures to the pose of the moment within half a second; in a film at once, because its city hardly moves meanwhile. The panes of a house open only when its people are there, and nobody comes without a pose. Every question to the helper has a number, and only the answer to the newest one counts. The files of all houses that wait are fetched side by side, so one that hangs holds up its own house only and is given up after half a minute. What has failed is asked for again after 2, 8 and 32 seconds, also the code itself; a film waits for the first three tries. The light on each of them is that of the spot where they are (`sf.inside.lightAt`). The code for all this loads only when the rooms of the houses open (`gate.js`), so the first picture does not carry it; what a film asks of `sf.athome` before that is kept and done then.

**At the windows by day** (`link.js`). From seven in the morning to half past seven in the evening whoever has time gets up about every hour and a quarter and looks out of a window for six to thirteen minutes, in the morning mostly with a cup in the hand. The best window is one without a net, to the street, in the room they are in; nobody goes where somebody sleeps or into the bedroom of others, and their seat stays theirs meanwhile. Of 298 people who were awake at home at 8:12 in 63 houses 30 stood at a window, 18 of them where one can see in from outside; without this rule it was 10 and 3. How far nets, drapes, rollers and slats leave the pane free is asked where the window itself asks for it (`src/world/buildings/within.js`).

**They come, go and change place only while nobody sees it.** Nobody walks from room to room yet. So as long as one looks at somebody they stay where they are, whatever their day says, and whoever has come home meanwhile is not there yet; both are put right as soon as the place is out of sight. A room that has just come into view may still fill for half a second, and for six after the clock has been turned.

**Lamps** (`lamps.js`). By day the rooms decide by their own light whether a lamp burns and only hear from here who is up, who sleeps and who watches (`lamps` in `athome.js`, `../interiors/host.js`); a television runs by day as well when somebody watches. After dark in homes somebody lives in the lamps follow the people: all of them where somebody cooks, eats or works, one where they rest, the television where they watch, none where they sleep. That alone would light only 19 of 100 windows at a quarter to nine in the evening. So a lamp is left on now and then in the hall or in the kitchen, and one in the home of people who are out. Which one that is follows the painted panes in front of the room (`glowOf` in `buildings/lights.js`), so a lamp left on does not go out when one comes near. With those the share is what the rest of the city shows by chance (`homesLit` in `buildings/lights.js`): 36 of 100 at 20:45, 34 at 21:45, 21 at 22:45. After midnight it is darker than by chance: 4 to 5 of 100 instead of 8. Homes the record knows nobody in stay with chance. A visitor's own light wins over a room that is dark for want of people, and whatever was switched on for people who are gone, the cast of a film or those of another day, is given back to the room.

**Their light** is measured where they are (`measure` in `athome.js`, `Gauge` in `../assets/folk/face/light.js`), once for each place and again when the lamps or the daylight of the room change. Nobody is shown before their place has been measured, and a film waits for it (`missing()`), so it is the same from the street and from the next chair, on a page just opened and on one that has shown the whole city. Only where the graphics card cannot measure does the old guess from windows and lamps stand in (`lightAt` in `../interiors/index.js`), up to ten times too dark on a seat near a window.

**For a film.** `sf.athome` answers these; `i` is the number of a house as in `sf.inside.houseAt(x, z)`:

| Call | Does |
| --- | --- |
| `at(i)` | everybody who is at home there now, seen or not: what they do, where, in which pose |
| `await all(i)` | waits until the rooms stand and everybody who can be seen is in them |
| `missing()` | how many people one would make out in this very picture are still on their way, and how much of what shows only from near by of anybody in the city the lens comes close to now or in the next three seconds (`lens.js`, `../assets/folk/near.js`); `src/app/film/clock.js` waits for them. Past a lens faster than 40 m/s only those count who are still in view a quarter of a second later |
| `cast(i, homes)` | other people instead of the residents, `null`: the residents again. In such a house no lamp burns that nobody needs |
| `act(i, t, eye, seen)` | what those people do besides at second `t` of the film, before every picture; `seen`: name → place of whoever else is in the film and may be looked at |
| `gaze(p, words, t, eye, where)` | the same for anybody else a film has put somewhere, on a roof for instance. There is no word for a look into the lens: nobody notices it ([people.md](people.md), "In a film"; `node tools/life/unseen.mjs`) |
| `eyes(i, who, at, share, smile)` | where one of them looks |

`homes` is a list of `{ home, people, live }`, `home` the number of the home in the plan; `live: true`: these people are posed anew in every picture however far the lens is, so nothing about them changes when it comes close (only for a few people). A `look` that is not among the bodies of the city is sent for (`crowd.invite`, `../assets/folk/guests.js`), and the film waits until it is there; for whoever does not come somebody is found who suits. A person is `{ age, sex: 1 or 2, does, near, at, clip, look, tall, mate, group }`: `does` one of the words in `doing.js` or a list `[[from hour, to hour, word], …]`; `near` a place in the world they keep close to; `at` a kind of place (`places.js`) or exact coordinates with `faces`, `seat` and `on`; `clip` the pose; `look` the body. Whoever is put on an exact spot stands, sits, lies or kneels as their `clip` asks for. A film whose city runs slowly shows nothing of what people do in half a second. So these words count in the film's own seconds: `sees: [from, to]` they look into the lens, `turns: [[from, to, who or place], …]` they look at somebody, `laughs: [from, to]`, `dips: [from, to]` they are asleep, chin on the chest and eyes shut, and then the head sinks further, `cue: second` that is when it happens what their pose is about, such as the card going down onto the table.

Whoever has a `look` was made for the film and is seen from a metre: they have the hair of their own from thirteen metres on (`p.keen`, folk/cast.js) and blunter elbows (`p.b.blunt`, folk/pose.js).

A home in the list can also be a restaurant or a shop of the house: `{ shop: true or its number, near, full: share of the seats taken, seed }` (`shops.js`): guests at the tables, whoever serves them, whoever queues at the till, customers at the shelves. Without a film they come from the record as well, once `public/world/life/out/<day>/<sheet>.bin` is there (`tables.js`, written with `--out`); there is none yet. The Saturday of K4 has been written once for trial, 437 KB for 501 houses, and has guests on their seats at half past twelve; it is not among the files the page reads.

**Files** in `public/world/life/home/<day>/<sheet>.bin` (not in git): J3 and K3 for the Tuesday, K4 and L4 for the Saturday, K4 also for the Tuesday, 1.28 MB together. The whole city would take about 24 MB a day. They are written by `node tools/life/athome.mjs --write J3,K4 --day 179` (3 to 8 minutes, up to 6 GB) and have to be written again when the number of homes in the plans changes, not when furniture does. The helper keeps at most six of one day (`shelf.js`), looks there before it plans a house, and plans none about which nothing is known. A body that a file names and the city does not have is left out. `node tools/own.mjs release life` hands them out.

**Checks.** `node tools/life/athome.mjs`, one and a half minutes, four on a busy computer (`--drawn` and `--places` are its halves, `--only` takes parts of the first; `--drawn --only family`, ten seconds: nobody in the flat of the flight looks at the lens (eyes and nose stay more than 40 degrees beside it unless they look at what their own hands do, and no head turns by more than 12 degrees while it is in the picture), they are as busy before and after it as while it passes, neither their poses nor the light on them depend on where it is, and that holds for a page opened at second 1.3, 1.5, 1.7, 11 or 11.4): 400 homes at four hours: nobody in two places, nobody at home without a place, bodies in their room and out of furniture they do not use, sleepers in beds, eaters at tables, the same answer twice, the share of lit windows; then the page's own code without a graphics card: nobody shown without neck, trunk and legs, nothing held that is as thin as a thread or hops, a film gets everybody it waits for, a lens at 300 m/s waits for nobody, a look, a laugh and a card come at their second, nobody turns up or vanishes before somebody who looks at the same houses for four hours, lamps go out with a film; a file that hangs, an answer that comes too late and a helper that breaks down cost nobody their home; what somebody holds does not hop when the crowd takes over, sleeves stay on their arms on the way from pose to pose, and nobody is caught half way in a film. `--plans` alone looks at the plans without the simulation, in seconds: seven people in every home sleep without lying in each other, washing is folded only on something of the right height, whoever helps with homework stands beside the child, and requests made before the rooms open are carried out. `node tools/life/riding.mjs --places`: in buses and cable cars nobody stands where the knees of somebody who sits are, and nobody on a short ride is left out while a seat is free.

## What is computed when

| When | What | Cost |
| --- | --- | --- |
| Bake, when data changes | facts, households, jobs, places, streets, timetable | about two minutes in Node (`bakeall`), plus walk and drive |
| Opening | unpack, rosters, ties as functions | 1.5 s |
| 04:00 of a day | plans of the households | the whole city about 65 s in one thread |
| Every event | the next step of one person, vehicle or place | a Tuesday of the whole city: 20 million entries, 4 to 5 minutes, 3.5 GB |
| Page files | ground plans of 117 sheets, trips, riders, hours, cards, days, parked cars, what can be left out | about 25 minutes a day on the shared computer |
| When somebody looks | home hours, exact way, words | about a millisecond a person |

A **sheet run** (`--sheet J3`) takes everybody with a reason to be there: residents, staff, visitors, guests, friends and the crews of its lines, about 100,000 people. The rest of the city exists as places and timetables. A **city run** takes everybody. A person's plan does not depend on which of the two is running.

## Code

| File | Does |
| --- | --- |
| `src/life/index.js` | opens the facts, chooses a day and a part of the city, lets it happen |
| `world.js`, `net.js`, `transit.js`, `lines.js`, `gates.js`, `crew.js` | the city: places, streets, timetable, yards and crews, ways in and out |
| `kinds.js`, `roles.js`, `roster.js`, `trades.js`, `needs.js`, `hours.js` | kinds of places, what they need, when they are open |
| `work.js`, `care.js`, `ties.js`, `habits.js`, `origins.js`, `customs.js`, `calendar.js`, `weather.js`, `rates.js` | what a person's day depends on |
| `plan.js`, `guests.js`, `callers.js`, `sights.js`, `rounds.js`, `ways.js` | the plan of residents and commuters, of visitors, of people from around the bay and those who drive through, of people on rounds; how to get somewhere |
| `sim.js`, `fleet.js`, `money.js`, `stock.js`, `record.js` | the day happens; taxis; the ledger; goods; the record |
| `home.js`, `leisure.js`, `shift.js`, `names.js`, `words.js`, `view.js`, `where.js` | looking closer: hours at home and at work, words, diaries, where somebody is at a second |
| `card.js`, `short.js`, `reason.js`, `pace.js` | who somebody is, the short day of the panel, why, how fast somebody walks: shared by the simulation and the page |
| `src/world/life/` | the page's side, see above; `cabs.js` puts people into cars and trucks, `floors.js` knows the boards of Pier 39, `trips.js` packs the trips by car, `clothes.js` gives everybody their own colours for a day and a shade of hair for life (measured from the bodies' pictures by `tools/bake/life/clothes.mjs`, hair with `--hair`); what people hold in their hands (phone, cup) is drawn by `distant.js` |
| `tools/bake/life/` | facts from raw data, in the order extract, osm, walk (with `sides`), drive, homes, people, places, transit, jobs, weld |
| there: `tracks` (with `turnback`), `lanes` (with `spans`), `lines`, `stage` (with `footways`, `doors`, `stairs`, `spots`, `seats`, `decks`, `gate`, `pier`, `platforms`, `water`, `rocks`, `crowds`, `looks`, `offtrack`), `porches`, `public-stairs`, `hill-doors`, `lombard`, `southard`, `curbs` | the ground the page needs: lanes, bus ways, tracks, footways, places to stand and sit |
| there: `terraces`, `cafes` | tables, menu boards and planters before cafés that have seats outside, and the parklets: `data/work/life/tables.json`, in the form of `src/world/things/cafe.js`; which chair belongs to whom, and the way there from the door |
| there: `page`, `drives`, `outside`, `spread` (both on `ways`), `runs`, `cards`, `days`, `parked`, `about`, `squeeze`, `lean` | the files of a day |
| `tools/life/run.mjs` | one day of a sheet: diaries and the ledger; `--ask <port>` keeps it open for questions |
| `tools/life/test.mjs` | rules that may never fail, read from the record and not from the simulation's own state |
| `tools/life/compare.mjs`, `hours.mjs`, `usual.mjs`, `sights.mjs` | totals next to published ones; who is where by hour, and the cars over the city line; what shops usually sell; how many see a sight (tunes the dice in `sights.js` after every change to the visitors' plans, one set for weekdays and one for free days: `--day 179 --write`, then `--day 190 --write`) |
| `tools/life/present.mjs`, `games.mjs`, `courts.mjs` | people on the page beside the counts of `tools/data/visitors.json`, hour by hour; who plays where; the grounds for sport from `play.json` |
| `tools/life/plazas.mjs` | packed paths, standing places, lift access and stair heights against the four openings at 16th and 24th Street Mission |
| `tools/life/public-stairs.mjs` | addresses, turn ranks, clearances and heights on J3 and K4, journey times and transfers on K4, standing groups on J3, K4 and J5 |
| `tools/life/curb-space.mjs` | packed parking order, widths, grades, reported changes and separation of neighbouring cars |
| `tools/life/roads.mjs` | cars a day on every street that was counted, beside the count |
| `tools/life/keeping.mjs` | places a film keeps free of people and cars: who was there, who is there now, who leaps; also that a sheet can be put away and come back while a film is on |
| `tools/life/guests.mjs` | the people of a shot of the film of one minute, without a page |
| `tools/life/passing.mjs` | people and cars within 60 m of a place by hour, read from the page's files |
| `tools/life/stream.mjs`, `driving.mjs`, `riding.mjs`, `lights.mjs`, `asking.mjs` | the page's helper without a page: people, cars, buses with riders, lights, the panel's questions |

For a trial, use a separate copy of the simulation facts under `LIFE_FACTS` and give each command the same fresh folder with `--dir`. The ground plans, bench counts, crowds, rides and drivers' choices stay with the copy of the facts. Keep both days together. `present.mjs` reads only the folder named on the command line so an absent hour in a trial cannot pick up a different day's people from the live city.

Add `--check` to `page.mjs` to check the same day's log against the twelve rules in `tools/life/test.mjs`. A broken rule gives a failing exit code. The files remain available for diagnosis. Run `node tools/life/plazas.mjs --dir <new folder>` on the finished footways.

For a count trial, `page.mjs --day 179 --check --hours --dir <new folder>` stops after writing the walks and stays. This saves the time of describing every person's day. Run `node tools/life/present.mjs --day 179 --dir <new folder> --only fort-point,alamo,twin-peaks` on those hours, then repeat for day 190. Before a release run the full sequence for both days so the cards, parked cars and panel agree with the people in the street.

### Fitting the lanes and parked cars

Begin with the parking survey from `seat.mjs` and its height and lot checks. Keep that survey before making any adjustments. Measure the lanes and bicycles against the survey. The initial bus lines give the fit its active stops. With a fresh set of inputs, `--routes` names the last matched pair of published days and their own road table. These jobs run through `heavy.mjs` with the life role.

```
node tools/bake/life/tracks.mjs --dir <measured>
node tools/bake/life/lanes.mjs --dir <measured>
node tools/bake/life/bikes.mjs --dir <measured>
node tools/bake/life/lines.mjs --dir <measured>
node tools/bake/life/curb-space.mjs --dir <measured> --parking <survey.bin> --routes <previous pair> --out <fit>
```

For this release the saved inputs are `data/work/life/parking-survey.bin`, `data/work/life/parking-traffic.bin` and `roads.bin`, `rails.bin`, `lines.bin` under `data/work/life/parking-input/`. To repeat the fit using those measured inputs, run the following from the project root.

```
node tools/heavy.mjs bake --as life --gb 6 -- node tools/bake/life/curb-space.mjs --dir data/work/life/parking-input --parking data/work/life/parking-survey.bin --traffic data/work/life/parking-traffic.bin --out <fit>
node tools/heavy.mjs bake --as life --gb 4 -- node tools/life/curb-space.mjs --parking data/work/life/parking-survey.bin --dir <fit>
```

`traffic-widths.mjs` replays the arrival lane choice and body width for each directed link used by either day. `curb-lanes.mjs` tries moving both lanes of a local two-way street together when several parked cars obstruct one side. It keeps the separation, lane count and turn order. At individual spaces the parked car can move or turn a little where the road, walls, crossings and nearby traffic allow. Only a direct obstruction with no safe placement loses its space. A wide truck or a bus pull-in alone can prompt a shift. The report records the original row numbers and any removals. The lane strips describe normal travel along links. They do not cover every turn, lane change or overtaking manoeuvre.

Use the checked `<fit>/parked.bin` for the world and `<fit>/roads.bin` for the new life folder with the measured `rails.bin`. Keep the original survey and measurements for any repeat. Check lot classifications with `tools/bake/lotcars.mjs`, then lamps with `tools/bake/lots.mjs` and refresh `things.mjs` when the list changes. Run `lines.mjs` again to recompute pull-ins. Remeasuring lanes on the adjusted parking would change the reference paths.

On J3 the original 3,405 parked cars are in `dress.bin`. After `lines.mjs` has measured the stops, adjust the lanes against that separate set of cars. Use the original curb fit as input on every run and a fresh output folder.

```
node tools/heavy.mjs bake --as life --gb 4 -- node tools/bake/life/home-lanes.mjs --dir <fit> --life <new folder> --out <J3 fit>
node tools/heavy.mjs bake --as life --gb 4 -- node tools/life/home-lanes.mjs --dir <fit> --life <new folder> --after <J3 fit>
```

Use the checked J3 fit in place of the curb fit for both days. Its `parked.bin` stays identical. The only changes to `roads.bin` are lane offsets, including the spacing between parallel lanes. The check follows the new ends of neighbouring bicycle routes as well. Boarding positions, travel directions, costs and the order of exits must stay fixed. The clearance checks apply to lanes. Turns, overtaking and vehicles pulling in still need traffic replays.

A change to a main road or to parallel lanes has to clear at least one parked car. On a minor two-way street with one lane each way, a smaller overlap can still help. In six Tuesday replays on and around J3, the guarded fit removed 228 car, 369 bicycle and 25 truck contacts with parked cars, with the same boarding counts and bus delays. Moving vehicles overlapped for 193 seconds in total, down from 202. Hard braking rose from 1,424 to 1,445 events. These are sums over the camera runs, including a three-minute extension of the evening scene. They count encounters again on a repeat visit. The pedestrian checks at three locations gave the same contact counts before and after.

Use `--fitted <fit>` for both days to keep the bicycle paths used for the parking check. The page job compares the new folder’s `roads.bin` and the installed `parked.bin` byte for byte with the approved pair. It verifies the path columns and turn order before planning and again before packing bicycle trips. A saved fit keeps both files together. An installed world keeps the matching road file in its `life` folder. Without this option a fresh survey still measures where bicycles ride.

### Driving through Yerba Buena Island

The two days still use the west end of the tunnel as the boundary for trips across the bay. After fitting the island roads, the movement worker continues those trips over the bridge in `src/world/life/bridge.js`. Coming into town, the extra travel starts about 154 seconds earlier. Going out, it finishes about 153 seconds later. Only a camera approaching or looking at the bridge needs the early departures. After a clock or camera reset elsewhere, drivers resume their original order. The original links keep their scheduled times. Selecting a driver still gives the original journey and passengers. The roads, individual trips and parking files on disk stay unchanged.

The span uses five lanes in each direction. The two lanes of the island loop narrow to one acceleration lane, and drivers taking the island exit keep to the right before the tunnel. The loop and the exit follow the cross sections shared with the bridge mesh. A new street table needs its link numbers and gate coordinates checked again. The worker leaves an older table alone if the turn stamp or the fitted ends do not match.

```
node tools/heavy.mjs bake --as life --gb 3 -- node tools/life/bridge.mjs --dir <installed life folder> --seconds 300
```

This compares every original turn, trip and bus pattern, checks the wide wheel tracks and overhead room, then replays 07, 12, 17 and 21 on both days. It counts crossings at both openings and mid-tunnel, measures car bodies and reports drivers who braked hard. The default replay lasts 90 seconds at each time. These samples cover the approaches and the bore. Traffic farther along the span still follows the camera’s active radius.

### Generating the two days

Run the following after terraces, furniture and parking agree. A changed lamp or street object affects every sheet within 12 m. A partial update can pass the affected sheets to `stage.mjs` with `--sheets` separated by commas. That command joins the nets and refreshes the affected curbs.

```
node tools/bake/life/lines.mjs --dir <new folder>
node tools/bake/life/stage.mjs --jobs 3 --dir <new folder>
node tools/life/fitted.mjs --dir <new folder> --fitted <fit>
node --max-old-space-size=12500 tools/bake/life/page.mjs --day 179 --check --dir <new folder> --fitted <fit>
node tools/bake/life/outside.mjs --day 179 --jobs 2 --dir <new folder>
node tools/bake/life/spread.mjs --day 179 --jobs 2 --dir <new folder>
node tools/bake/life/lean.mjs --day 179 --dir <new folder>
node --max-old-space-size=12500 tools/bake/life/page.mjs --day 190 --check --dir <new folder> --fitted <fit>
node tools/bake/life/porches.mjs --dir <new folder>
node tools/bake/life/outside.mjs --day 190 --jobs 2 --likes 179 --dir <new folder>
node tools/bake/life/spread.mjs --day 190 --jobs 2 --likes 179 --dir <new folder>
node tools/bake/life/outside-bikes.mjs --day 190 --dir <new folder>
node tools/bake/life/taxis.mjs --day 179 --dir <new folder>
node tools/bake/life/taxis.mjs --day 190 --dir <new folder>
node tools/bake/life/lean.mjs --day 190 --dir <new folder>
node tools/bake/life/public-stairs.mjs --dir <new folder> --out <refit>
node tools/life/public-stairs.mjs --dir <new folder> --after <refit> --days 179,190
node tools/bake/life/hill-doors.mjs --stage <refit>/stage --dir <refit> --out <hill>
node tools/life/hill-doors.mjs --dir <hill> --days-dir <new folder>
node tools/life/lombard.mjs --dir <hill> --days-dir <new folder> --crowd
node tools/life/check-southard.mjs --dir <hill> --days-dir <new folder> --surface
```

Tuesday establishes the street preferences used by Saturday. Both page jobs rewrite the nets, so porches follows the second one. Run both days sequentially and check them again with `tools/life/present.mjs` before publication.

Use a separate refit folder so the check can compare the originals. Run the two public stair commands before fitting either home on J3. Fit the two homes, stair lanes and service lane together. The last three commands replay the affected journeys on both days. Once the checks pass, use `<hill>` for J3 and `<refit>` for K4 and J5. Copy each `<sheet>/net.bin` into the new folder and the matching `stage/<sheet>.bin` into the life facts folder. Keep each pair together. The public files use the same edge, area and door numbers as the two days. The check reads the J3 and K4 turn tables, plays the walks using the flights and nearby parks and samples up to four standing formations per affected visit on J3 and J5. For an individual comparison, use the same `--sheets` list in both public stair commands. The home fit only applies to J3.

The two home guides lead to the west gate of the upper court and the six steps under the arch. Their approach distances use centimetres. On the net, `flights.rejoin` identifies only the doors whose visible paths start at the foot of their guide. The original sidewalk link and share still set the trip time. To verify the installed sheets and schedules, omit `--dir` and `--days-dir` on the final three checks.

Both ways along Lombard follow the drawn stairs. Each side has its own line around a bend or a landing. Where there is no room to pass someone going the same way, let them go ahead. The optional crowd replay measures the closest approach along each pair of simultaneous moves, including the intervals between ticks. The rail check covers the centres of the paths and counts 5 cm for the tube, rounding and seams. Arms and parcels need a separate check.

The Southard Place comparison checks the end of the public service lane and the journeys of a household using a virtual stop. It gives that stop a place on the paving without assigning the household to the house beside it. `--surface` checks the last metres against the triangles from `streets.bin`.

Before choosing replacement spaces, run `node tools/heavy.mjs bake --as life --gb 1 -- node tools/bake/life/parking-stays.mjs --dir <new folder> --sheets N2,O2,N3,O3 --out <fresh.json>` on the original paired days. Change the sheet list to cover the whole move. This local file groups scheduled stays by original x and z in metres. Each stay gives the day, purpose, hours from 04 to 28 and the destination `to` in the same metre grid. The diary rounds positions to half a metre and times to as much as five minutes. A null destination means the diary gave no clear match. Compare how far each stay is from its destination at both the original and the proposed space. Keep the working file private.

When moving parked cars after both days are complete, keep the inventory unchanged. Use a JSON array with one `{"old":[x,z],"next":[x,z]}` per space using the original and replacement coordinates in metres. Include unassigned spaces. A move may cross a sheet boundary. The owner files use the nearest decimetre within a sheet, so the check compares the full parking survey, each owner’s schedule and the click result at the start and last second of every moved stay.

```
node tools/bake/life/park-moves.mjs --dir <new folder> --moves <moves.json> --out <parking refit>
node tools/life/park-moves.mjs --dir <new folder> --moves <moves.json> --after <parking refit> --from <old parked.bin> --to <new parked.bin>
```

Run this once on the original schedules. Install only the checked `parked/<day>/<sheet>.bin` files from the refit together with the matching `parked.bin`.

Trips are written as turns at the crossings of `roads.bin`; its stamp changes when the order of the exits does, and trips and bus lines of another stamp are refused. When the ground changes under finished trips (a curb moves), measure the lanes anew into another folder (`lanes.mjs`, `bikes.mjs`) and let `keep.mjs <old roads.bin> <new> <out>` hold the order of the exits: the result can take the old one's place at once.

The ground plans (`stage`) measure against the houses, sidewalks and things as they are drawn, and take the tables outside cafés as they stand in `tables.json`. When houses, sidewalks or street things change, `terraces.mjs` comes first; then the furniture (`tools/bake/things.mjs`) and the ground plans, nets and hours have to follow, or people sit where no chair is.

The ground plans need the crowds of all days that shall be shown (`data/work/life/crowds.json`, written by every run of the whole city). Before that `usual.mjs --sheet all`, when customers or prices have changed.

### Morning exercises and table games

Once both days, the diaries and the public stairs are in place, fit the existing visits to the seats and the two lawns. Keep the ordinary days until the comparison passes.

```
node tools/heavy.mjs bake --as life --gb 4 -- node tools/bake/life/squares.mjs --dir <days> --out <overlay> --days 179,190
node tools/heavy.mjs bake --as life --gb 4 -- node tools/life/squares.mjs --dir <days> --after <overlay> --days 179,190 --fit
node tools/heavy.mjs bake --as life --gb 3 -- node tools/life/poses.mjs all
```

Copy the checked K3 and K4 hour files into the matching days and `K4/net.bin` into K4. Repeating the fit on those files should give identical bytes. Use `--disk` on both square commands only for private trials with uncommitted ground.

At Washington Square the two morning groups face one way. At Portsmouth Square the upper terrace has another group. Diaries distinguish a game of cards from Chinese chess. Around each table a party keeps its place across the hour. Complete chair schedules can trade places to reduce the time that two identical body models sit side by side. The seats and table tops come from `regions/north-beach/portsmouth-plan.js`.

The new columns hold positions, the approach to each chair and the last turns around the garage, steps, furniture and rails. A small standing mask keeps other visiting parties off the furniture. The comparison checks all ordinary visits for the first position and up to four moves, and checks the rest of the K4 network byte for byte. Each route joins its own public footway. The original trips and crossing waits remain in place. The replay compares the stored event bytes, both companions at the closest instant, the heights of their paths and the time to arrive before live avoidance. With `--fit` it also samples each seated body at 33 points between waiting and reaching, including the grip over the tabletop and clearance from the seat frame. A smaller person can sit with heels off the pavement. The page changes whose turn it is every 31 seconds. The cards and pieces on the table stay in place.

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

`compare.mjs` prints them side by side; the sources stand in `tools/life/published.json` and `local.json`. The numbers are those of the whole city: 1,354,077 people on Tuesday, June 28 and 1,463,911 on Saturday, July 9, residents, commuters and visitors together. Two numbers with a stroke between them are Tuesday / Saturday.

| what | published | here |
|---|---|---|
| asleep, hours a day | 8.76 / 9.68 | 8.50 / 8.79 |
| at work | 4.26 / 1.11 | 4.67 / 1.00 |
| leisure (television alone) | 4.60 (2.33) / 6.48 (3.27) | 6.12 (1.97) / 8.54 (2.79) |
| eating | 1.16 / 1.33 | 1.51 / 1.42 |
| household | 1.88 / 2.26 | 1.41 / 1.86 |
| shopping | 0.67 / 0.74 | 0.38 / 0.64 |
| caring for others | 0.53 / 0.41 | 0.29 / 0.38 |
| legs of ways a day, Tuesday | 4.48 | 4.72 |
| on foot / car / transit / bicycle / taxi, %, Tuesday | 44 / 38 / 12 / 2.2 / 2.0 | 62 / 18 / 15 / 1.6 / 2.4 |
| to work: car / transit / foot / bicycle / at home, % | 38 / 25 / 10 / 3.7 / 20 | 33 / 26 / 9.5 / 4.0 / 24 |
| minutes to work | 33 | 31 |
| boardings of Muni | 516,960 / 403,160 | 649,914 / 498,496 |
| cable cars, the F line, Tuesday | 7,700, 9,800 | 11,225, 12,186 |
| cars into the city over its line, all roads | 386,650 (average of a year) | 330,504 / 289,892 |
| cars on the city streets that were counted (2008 to 2019), Tuesday | 100 % | 58 % |
| cars on Columbus / down the crooked block, Tuesday | 11,900 / 1,560 | 9,246 / 2,325 |
| people passing Lombard and Hyde, Tuesday | 6,670 | 8,448 |
| Hyde Street at the Wharf | 16,806 / 23,622 | 18,358 / 33,373 |
| Jones Street at the Wharf | 16,980 / 18,156 | 14,643 / 26,787 |
| Jefferson, Taylor to Jones | 19,818 / 65,328 | 40,766 / 79,620 |
| visitors of the crooked block, a summer day | 21,000 | 9,709 / 12,438 |
| SFMOMA, Exploratorium, Academy of Sciences, de Young, Alcatraz, a day | 2,700, 2,000, 3,600, 3,000, 4,700 | 1,721, 1,692, 3,152, 2,255, 4,694 on the Tuesday |

Visitors, museums, Muni and ways are those of the days of 26 December; the counts of streets, of the Wharf and of time spent are from the days before, with more visitors at the Sutro Baths and Fort Point and earlier in the day in the west of the city.

**People at the sights.** `node tools/life/present.mjs --day 179 --dir <folder>` counts who is on the page within the circles of `tools/data/visitors.json` (the table of `data`, made of published counts and shares of the day), hour by hour, and divides the sum of the day by the table. In brackets how far off the table itself may be.

| place | Tuesday | Saturday | the table may be off by |
|---|---|---|---|
| Golden Gate Bridge, east sidewalk | 0.78 | 0.80 | 0.64 to 1.55 |
| Fort Point | 0.53 | 0.57 | 0.7 to 1.4 |
| crooked block of Lombard Street | 0.80 | 0.74 | 0.75 to 1.3 |
| landing of the Alcatraz boats, Pier 33 | 1.16 | 1.44 | 0.6 to 1.5 |
| Lands End, lookout and trail | 1.12 | 0.99 | 0.61 to 1.63 |
| ruins of the Sutro Baths | 1.13 | 1.25 | 0.5 to 2.02 |
| Twin Peaks, lookout and both summits | 1.81 | 1.62 | 0.49 to 1.86 |
| Alamo Square | 2.39 | 1.61 | 0.47 to 2.07 |
| Mission Dolores Park | 1.50 | 1.09 | 0.47 to 2.08 |
| Yerba Buena Gardens, both blocks | 1.41 | 1.68 | 0.49 to 1.58 |

Two places cannot be compared this way: the circle around Crissy Field (4.3 and 4.2 times the table) also takes in streets of the Marina and the Palace of Fine Arts, and the table for the south end of the bridge means two small spots only. Most people come between noon and four, as counted. Nobody is left out any more. Outside the honest range are Fort Point (too few) and Alamo Square on the Tuesday (a little too many).

Misses and what is behind them:

- **Too much on foot, too little by car.** Nearly two thirds of all legs are walked, a fifth is driven. Whoever has a choice walks up to twelve minutes and more; the value people give to their time and the trouble of parking are my numbers.
- **Streets with counters are still too empty**, less than before. They carry 58 of a hundred cars counted in 2008 to 2019, or 68 of a hundred of what I take for today's number (85 % of those counts). Beside the old counts: Sunset 89 %, Franklin 78, Van Ness and Howard 76, Lombard 71, 19th Avenue 64, Fell 62, Geary and Oak 55, Potrero 49, Cesar Chavez 48; Monterey and Kezar only 30. Of the state's highways 101 carries 83 %, 280 86, Highway 1 77, Interstate 80 55. What is missing are trips inside the city, as in the first point; the counter of the Golden Gate Bridge leaves no room for more trips through it. `tools/life/roads.mjs` prints every street.
- **Transit is a quarter too full**, the cable cars a third.
- **Evenings** are livelier than before and still quieter than the real ones. Within 60 m of Valencia and 18th 17 people walk and 4 stand at seven in the evening of the Tuesday, 5 and 1 at ten; before the Ferry Building 13 and 8 at seven, 3 and 2 at nine. Whoever sits at a table outside is missing, because no such tables are drawn. Late taxi rides stay below the published curve.
- **The Wharf.** Jefferson Street has twice the people counted on a weekday of 2008 and a fifth more than on its Saturday; the crooked block has half the visitors that are told of it.
- **Shopping and caring are too short.** Shops are visited quickly, and minding a child while doing something else counts as the other thing.
- **Shops at the edges.** A few get no customers at all, others at the Wharf serve 250 people with one clerk.

## Assumptions

What the facts do not say and somebody had to decide. The number behind each stands next to its code.

- **Homes:** which records of the census sample live in which house (block totals fit, the rest is by lot); the census's "shelters" at the Wharf are boats; first names by age and origin.
- **Work:** staff by size of the place, pay by role, shifts from opening hours, how many work at home on which day, homes and hours of drivers from outside.
- **Money:** rent and costs of businesses, taxes, what is bought where and for how much.
- **Habits:** who has a dog, prays, plays, runs, gardens, plays an instrument; who calls whom and when; what people like to read and watch.
- **Visitors:** how many Yerba Buena Gardens hold at which hour; which part of the people counted at an open sight come from outside the city (`tools/life/sights.json`: two of three at Alamo Square and the Sutro Baths, more than half at Lands End, a small part at Dolores Park); how many see the other sights, and that a Saturday has 1.45 times the visits of a weekday where nobody has counted; that four in five see the west of the city late in the day; that people wait 16 to 36 minutes for the boat to Alcatraz; how much each of the wide parks draws people from the whole city, Alamo Square open from five to midnight although the map gives office hours, how long they stay and rest, when hotel rooms are ready, tickets to Alcatraz every 35 minutes, prices at the door where only a listing was found.
- **Evenings:** who goes to bars by age and origin (nobody under 21), when dinner is, who steps outside a bar for some air (half of those under 45, 28 of a hundred older ones, 5 to 14 minutes), that half of the parties stand on the sidewalk for a few minutes before they part, which dinners and lunches are brought to the house, the last walk with the dog.
- **Patience:** lines at a counter grow shorter in people's eyes with every one they have left; tills work up to twice as fast when the line is long; cars wait 8 to 50 minutes for the crooked block and turn away after that; at stops see Transit.
- **Prices:** nine times the usual in the houses of the great fashion names, lunch a quarter cheaper than dinner, children half a portion.
- **From around the bay:** how many come for an evening, a day, an errand, or only drive through (`callers.js`), and over which bridge.
- **Hours:** an opening time like 10:00 to 06:00 at a shop is read as six in the evening.
- **Nursing homes and shelters:** their day, hour by hour.
- **Muni:** which yard a line belongs to, the length of its buses, which lines have wires, how long a bus stands (5 seconds and 1.7 a person), station exits marked `guess`; two cars on the K, L, M and N, every fifth car of the F from Milan; how fast trains run and brake; which platforms are high where the map does not say; where trains change direction (the nearest switch with room for the whole train, 25 seconds, 50 for two cars); half a turn on the turntable in 24 seconds and 7 before and after for the crew.
- **Tracks and lanes:** where streetcars run in a street the inner lane lies on the track, or all lanes beside it; a lane is at least 2.55 m wide; strips with a raised border and tracks on ground of their own belong to no car.
- **Streets:** how hard people brake and how long they wait for a gap, no turn on red where walkers get a head start, 25 miles an hour nearly everywhere.
- **Full streets:** a lane lets 1,650 cars an hour through while its light is green, 600 at a stop sign, 360 in a residential street; people look for another way from 85 % of that on.
- **Streets people like:** 85 % of the counts of 2008 to 2019 is today's number, as on both bridges in 2022 beside 2019; a Saturday has nine tenths of a weekday; how far a street may be liked or disliked, how strong habits are, how much longer a way may be.
- **Drivers from other towns:** how many come with goods, a trade, an errand or only pass through, their towns, trades, hours, stops and vehicles (`strangers.js`, `outside.mjs`).
- **Riders from elsewhere on free days:** what share rents a bicycle, brings a meal or comes with a friend, how far they ride, their towns and errands (`strangers.js`, `outside-bikes.mjs`); how much taxis like the closed part of Market Street (`taxis.mjs`).
- **Waiting for a cab:** who waits longer than four minutes goes indoors, how far they walk for it, which kinds of shops one can wait in, how early they come out again.
- **Trucks and taxis:** which vehicle belongs to which round, how long trucks stand at a door (half a minute to a bit over two), that one called car in seven is a taxi (some 1,290 of them on the Tuesday; 1,400 are licensed).
- **Bicycles:** 85 to 160 watts by age and slope, 14 % of riders on a rented e-bike, how much a detour is worth to them, children from twelve on ride themselves; 0.92 and 0.36 m of air; 2.8 m/s through a stop sign when the way is free; sideways 2.6 m/s² at most in a car and 2.1 on a bicycle; lamps on every rented and four of five other bicycles.
- **Clothes and hair:** which colours people wear and how often (much black, grey, navy and denim); shades of hair by the body's own (a blond body stays blond in 15 of 100 people).
- **On foot:** how people wait at a curb, queue at a door, step aside; who sits down and for how long; which footways lie on a bridge or in a tunnel; that two of three visitors of the Golden Gate Bridge walk out onto it, and how far; that groups at a sight stand as twos to fives with a metre or two between them; on Pier 39 people keep to the boards of the deck, nobody goes up to the walkways; that whoever strolls along shops spends about two thirds of the time inside.
- **Tables outside:** how many a place puts out and which chairs; how many of its guests sit there at which hour (6 % before seven and after half past ten, 55 % in the morning, 72 % around noon, 38 % in the evening); that two of three eat or drink all the time and the others talk or look at the phone.
- **Cars at the curb:** which household owns which parked car (the nearest free space, longest stay first), who has a garage.
- **The city is the city of about 2023**, as far as the sources go; every working day on the page is this Tuesday, every free day the Saturday.

## For the film

- The first kitchen light on Russian Hill, a few minutes before six, and who switched it on.
- The first cable car leaves the barn with two people on it. Bread is carried into a restaurant that is still dark. Exercises in the fog on Washington Square.
- Windows light up one by one in the evening, each because somebody came home.
- The last guest leaves, the till is counted, the chairs go up.
- Valencia Street at half past five: a dozen riders wait at the light, one foot on the ground, and set off together.
- One person from morning to night: the first of the house to fall asleep, the last to switch off the light.

**A film keeps places free** (`src/app/film/free.js`, `src/world/life/kept.js`). With `{ kind: 'free', way: 'camera', r: 5 }` in the cast nobody of the city stands within five metres of the way of the lens: who would stand there stands at another place near by from the first picture on, who would walk through is not seen in this film. With `of: 'cars'` it counts for whatever drives: the traffic runs once in silence, the cars that come under the lens are noted, and it starts again without them. On Steiner Street that is 1 car of 27. People of a cast push the city's people away in the same manner: nobody stands where one of them does, and walkers go round them.

**Steps, walls and doors under the people of a film** (`src/app/film/stairs.js`, `cast.js`, `road.js`). Front steps belong to the houses and the top of a wall to nobody, so the ground of the city knows neither. Somebody of a cast brings them along: `stairs: [{ at, up, y, rise, tread, n, wide, deep }]`, one tread without a rise is a wall. The feet find every tread. `{ kind: 'door', at, t, stays }` opens the front door next to that place and shuts it again. Bicycles, parcel vans with their blinkers on and trucks come from the city's own fleet and can be cast as the cars can.

**The people of the film of one minute** (`tools/film/minute/people.mjs`): Steiner Street 38, the ruins at Lands End 14, Hyde and Lombard Street 5, the Music Concourse 16. `node tools/film/minute.mjs people` puts them into the shots. `node tools/life/guests.mjs 04 --list` moves them without a page, with the page's own walkers and beside the people and the traffic of the city at that hour: where everybody is in the picture, how large and how fast, and what is wrong (too near to the lens or to each other, in a car, a tree or a post, two bodies alike side by side, somebody cut off in the air).

**On lawns people sit** (`styles.js`, `stream.js`). Of those who rest on the lawn of Alamo Square on the Saturday at six minutes past four, 33 in a hundred sat and the others stood in rows with their backs to the street; now 69 sit, and a third of the parties on a slope are turned to each other and not to the view. Whoever sits down stays five times as long as whoever stands. People who take photographs stand as before.

**Weak in films:** a dog has no leash, nobody pushes a pushchair or rides a scooter, and who is cast wears what their body wears. There are only four children among the bodies, so a school class is four children.

## Status

**Done:** homes, jobs, shops, timetables, visitors for the whole city; a Tuesday and a Saturday of the whole city. All rules hold on both days for J3; in the second round computed on 27 December five of a million people break one on the Tuesday and twelve on the Saturday: eleven sleep too little, two children of one household are alone for 25 minutes, two taxis are half a minute too fast, two cars stand elsewhere than their owners left them. Both days are on the page: people on foot, cars, box trucks, buses, streetcars, light rail and cable cars; whoever is clicked tells who they are, what they do and why, where they live and work, and their day.

**Weak:** the misses above. Cars come and go out of sight instead of pulling out of a parking place. A parked car on the page stands there all day and does not look like the car its owner drives. There are 49 bodies with their faces and hair, dyed anew for every person; whoever drives for Muni wears navy, which is my guess at the uniform. Of the high platforms three are used; the ones of the T and of West Portal and the ramps in the avenues are not built. Drivers are drawn within about eighty metres. People hold phones and cups only while they stand or sit; whoever walks carries nothing. 225 of the 471 places with seats outside get no table, 99 of them because the sidewalk is too narrow; there are no parasols; 36 tables have guests who come from somewhere else than a door, because none of the place is drawn on that sheet. Nobody sits at the tables of Union Square and Pier 39 yet. All cable cars of Powell Street wear one of three numbers and the sign of the Hyde line; every PCC car is lettered 1050 and every light rail car 2087, whatever the panel says. The queues for the cable cars are shorter than real ones at midday. Cars from other towns begin in the open where the map ends: north of the Golden Gate Bridge and on 101 and 280 south of the city line; the eastern span of the Bay Bridge has none. Downtown is dense at rush hour (8 to 14 km/h, about half of the cars standing), and cars that stand longer than 75 seconds where nobody looks are taken out, some ten a minute within 600 metres of Montgomery Street. Lanes of different streets lie within 1.55 metres of each other on 40 of 3,572 kilometres, mostly where ramps and slip lanes join. Mail trucks, cargo vans, flatbeds and the three-wheelers of the parking officers still look like vans, pickups and hatchbacks; the second person of a garbage crew stays in the cab. Nobody buys gas. No bicycles stand at the racks. Children under four are not drawn, and no dogs. Visitors who stay with relatives or in rented flats, cruise passengers and tour buses are missing; drivers from other towns, delivery trucks among them, exist only on their way. Between eight and ten in the morning there are too few free cabs: people wait 13 to 25 minutes, on the Saturday 266 at once near the Embarcadero station, most of them indoors, and most of them would walk or take a bus in reality; the cab stops where it was called, up to 170 m from the café its passenger comes out of. No weather and no news of the time in people's plans; the same handful of pastimes and first names comes back often; the pay of one trade varies widely; couples speak of each other rarely. People who sleep on the street are only counted as residents of shelters. A few people without a duty go long without a meal.

**For the next whole run:**

- At Chinatown station on K4, use the public hall and plaza at (994.75, 752) when assigning homes and jobs. The old footprint still has 24 simulated households with 29 residents and an office with six workers. Keep their north entrance near (993.70, 731.70) until those assignments and both days have been rebuilt together. Match the site by position because the door number changes between surveys.
- **New buildings:** the homes of `data/work/houses/late.json` are lived in (66 the assessor's roll did not have; the others stand on lots whose people were there already). Offices and shops in the new houses have no workers and customers of their own yet.
- **Wider sidewalks on Market Street** at 21 places: the lanes keep clear of them since 27 December, 05:15 (`keep.mjs`; five values beside the island of Lotta's Fountain stand there by hand: at the next whole run measure the lanes anew before the trips are written and look whether they are still needed); bus stops and footways still follow the older ground. The four openings at 16th and 24th Street (`regions/soma/entrances/plazas.plan.js`) are not in the ground plans yet.
- **Then:** runners, bicycles and dogs on the promenade of Crissy Field, hand trucks and crates, people leaning against a wall, bicycles at the racks and riders for the trains at 4th and King. Check the parked cars again when the parklets have been cleared.

**Tried at junctions and dropped:** whoever drives into a crossing needs the next one too when no car can stand between the two (239 cars taken out instead of 179 around Hyde and Lombard); whoever waits for room in a full street is let in (no difference). Left as they are: long queues at turns into full streets, and cars that stand in the offset crossing at (−92, 280).

**Not checked yet:** a reader found something absurd in 22 of 50 random days; nearly all causes are repaired, but nobody has read fifty new days since. People, cars and buses beside photographs; days other than these two; the hour around four in the morning, when one day ends and the next begins.

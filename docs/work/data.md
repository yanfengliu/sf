# Public data of the whole city

Notebook of the `data` session. The plan it belongs to is [full-city.md](full-city.md). The first half is written by hand. The second half (table of sets, photographs by region, checks, every set with its fields, sources and gaps) comes from the sets themselves: `node tools/data/docs.mjs` writes it, so do not edit it.

## How to use it

```js
import { load, about, names } from '../data/index.mjs';
load('lots', { sheet: 'J3' })                 // the things on that sheet, an array of plain objects
load('lots', { region: 'russian-hill' })      // the same for all sheets of a region
load('lots')                                  // the whole city
load('jobs', { sheet: 'J3', reach: true })    // also what lies on other sheets but comes into this one
about('lots')                                 // fields, sources, licence, dates, counts, codes, gaps
load('laser', { sheet: 'J4' })                // grids and pictures come one sheet at a time, as one object
```

`node tools/data/index.mjs` lists all sets, `node tools/data/index.mjs lots J3` shows three rows of one.

- **Places** are metres in the frame of the laser scan: `x` east, `z` south, heights above sea level. `shape` is a list of polygons `[outer ring, holes …]` with open rings, `line` a list of points or of lines.
- **Nothing recorded is `null`.** What is worked out and not recorded says so in its field (`sure`, `chance`, `by`, `topBy`, `headingFrom`).
- **Keys that tie the sets together:** `cnn` is a street segment (`streets`, `curbs`, `meters`, `lights`, `wires`, `traffic`, `views` …), `building` the project's key of a house (survey number × 8), `lot` a piece of land, `block` a census block, `node` a crossing.
- **To make a set again:** `node --max-old-space-size=6000 tools/data/make.mjs lots`; add `--fresh` to ask the servers again. Downloads lie in `data/raw/` (12 GB, with those of the other sessions), prepared sets in `data/work/sets/` (0.9 GB); neither goes to git. A set is swapped in one move, so nobody reads half of one.
- **More laser grids:** `node tools/data/laser.mjs <sheet>` fetches, grids and deletes the raw points of any sheet in about two minutes. Then `make.mjs laser wires` picks it up.
- **Older files that bakes read directly.** Tell their readers, the lead session above all (`tools/bake/sheet-ground.mjs`), before you change a name or the form of one:
  - `data/raw/datasf/lots/*.json` from `fetch-city.mjs lots`: 227,968 lots with outline, address range and zoning, on 155,032 pieces of land. The server takes one request at a time, more are turned away (428). Read by `sheet-ground.mjs`, `roads.mjs`, `tools/data/offsets.mjs`.
  - `data/work/raster/dem_<sheet>.f32` and `.json` from `fetch-raster.mjs dem_<sheet>`: bare ground of 114 sheets, 1 m a cell, 10 m beyond the edges; also the set `terrain`. Read by `sheet-ground.mjs`, `freeways/edges.mjs`. `naip_<sheet>` and `nir_<sheet>` are the pictures, 0.4 m a pixel.
  - `data/work/osm/<area>.json` from `osm.mjs`: `{ nodes: [{ id, t, p }], ways: [{ id, t, p }], rels: [{ id, t, rings }] }`, `t` the tags of the map, places not shifted. `city.json` has 106,801 points, 96,507 ways, 268 areas. Read by `sheet-ground.mjs`, `roads.mjs`, `trees.mjs`; `hero.json` by `dress.mjs`, `layout.mjs`; `shores.json` by `bay.mjs`.

## The maps do not lie on each other

Every public map went through its own conversion and lies up to 1.7 m beside the laser scan. The sets are already moved. Whoever reads raw files must do it too (metres to add, east and south):

| map | move | how it was measured |
| --- | --- | --- |
| city: lot lines, centre lines, old curb map, addresses, census blocks, parks | −0.55, −0.60 | curb steps in the laser scan at 14 places; they differ from −0.29, −0.66 (Haight) to −0.99, −0.66 (Portola) |
| digital curb map (`curbs`, `curblines`) | none | the same 14 places, within 0.1 m |
| house outlines of the city | 1.0, 0.5 | roof edges; the best value runs from 0.4 east (Mission, Potrero) to 1.3 east (Haight, Richmond) |
| OpenStreetMap, drawn by hand | 1.0, 0.2 | the same things in both maps; houses are moved one by one, by what their nine nearest unchanged neighbours need |
| stops of Muni | −0.2, −0.45 | curbs |
| lamps of the city, high-pressure hydrants | 0.53, −0.15 | 12,800 lamps against the curbs, and again 2,800 posts in the laser scan |
| aerial photographs | 0.04 to 0.41, 0.24 to 0.49 | paint and grass; each sheet has its own `move` |

## Licences and credit

| source | licence | what it asks for |
| --- | --- | --- |
| San Francisco's open data (`data.sf.gov`): most sets of land, houses, streets, business | Public Domain Dedication (PDDL) | nothing |
| Census, LODES, ATUS, NHTS, USGS laser and terrain, NAIP, national transit figures, bridge inventory, Library of Congress surveys | public domain | nothing |
| Caltrans: message signs and cameras (`roadside`) | public domain unless something else is said (its conditions of use) | nothing |
| OpenStreetMap: `shops doors indoor roads rails outlines nature fixtures structures`, and parts of `wires`, `hydrants`, `lights` | ODbL 1.0 | the line "© OpenStreetMap contributors" where people see it; a data base made from it and given away must carry the same licence |
| Timetables as the State of California republishes them, state traffic counts, child care licences | Creative Commons Attribution | name of the source |
| KartaView (`views`) | CC BY-SA 4.0 | name of the source, same licence, only if pictures are shown |
| Panoramax, Wikimedia Commons (`views`, `photos`) | each picture its own, field `licence` | author's name where `credit` is true; it stands behind `link` |
| Layers on the city's map server (lamps, undergrounded streets, hydrants, alarm boxes, news racks), counts of SFMTA, BART, DMV and the county | none stated; published by public agencies | ask before publishing the raw lists; facts drawn from them are used here |

**For the owner to look at:** the state writes on its timetable set that it is "for analysis purposes only" and not for trip planners. The operators' own files (Muni, BART, Caltrain) ask for an agreement first; none was accepted, no account was opened. Photographs are for looking at while building. No picture from `photos` or `views` belongs into the published page without its licence and author. Caltrans writes that whoever visits its pages agrees to its conditions of use; two public lists were fetched from there, nothing was clicked or signed.

## Names of persons

No prepared file is meant to hold the name of a private person.

- **Never fetched:** names of owners. The assessor's roll as the city publishes it has none. On the business register the city's own server compares owner and trade name and sends only the result.
- **Trade names without a sign on the street** (firms at home, landlords, practices) stay only if every word is ordinary, if the name is the address of the house, or if a firm has it at three addresses or more. 72,527 of 90,498 are held back.
- **Names on signs** pass word lists and then wide nets: any first name beside a family name or an unknown word, two unknown words side by side. What the nets catch stays only if somebody read it; `tools/data/names-read.txt` holds these 6,790 names. Everything new is held back and listed in `data/raw/names/to-read.txt`. Held back now: 1,376 of 13,832 businesses with a sign, 304 of 13,640 shops on the open map, 49 of 8,885 kitchens. `hidden: true` means that the place is real and only its name is not told.
- **What stays:** a first name or a family name alone, brands and chains, firms of several family names, and public places that honour somebody: streets, schools, halls, landmarks, monuments. Second names that streets carry in honour of people, names of artists and donors, and the texts of photographs are left out.
- **Tools that read the raw map themselves** must pass the tags of every thing through `clean(tags)` from `tools/data/sets/osm.mjs` (first `await ready()` from `tools/data/names.mjs`). It drops what names or leads to a private person and leaves `name:held = yes` where a name is held back; streets, stops, stations, waters, bridges and parks keep their names. The old extracts in `data/work/osm/` are made with it since 24 December 2026; before, 566 names stood in them that are held back now.
- **How sure:** the first version of the filter stood here as checked, and that was wrong, because the test used the same rules as the filter. Reading random samples found about 300 full names among businesses without a sign and about 100 on signs. The rules above come from that. Since then all 6,790 names that the nets catch were read, all 1,485 others in which a first name stands before a word that can be a family name (one was doubtful and is held back), and a random sample of 1,000 of the rest (none). 772 names shown equal the own name of some owner on the register, by the comparison of the city's server and not by our lists; all were read, one was a person's and is held back. Some names of persons can still be left: a sample of that size only promises that it is fewer than about four signs in a thousand.

## What was checked by hand

- **Known houses.** Floors, years, heights or homes of buildings that are public knowledge agree: Transamerica Pyramid, 555 California St, Salesforce Tower, Millennium Tower, Fox Plaza, the Fairmont, the three big bridges. Where they differ the source is off: the assessor writes 1900 for records burnt in 1906 and counts the floors of each parcel in mixed towers (Fox Plaza 14 instead of 29), and heights are from 2010, before the Salesforce Tower.
- **Ordinary houses.** For a Marina house (2255 Bay St), two Chinatown room hotels (640 Clay St, 615 Broadway), a Sunset house (1950 30th Ave), a Painted Lady (720 Steiner St) and a house at the crooked block (1000 Lombard St) the table below only compares with what was first read in these same files. That guards against changes and proves nothing about the source. What others say: 640 Clay St is the Balmoral Hotel; its sign, on a street picture of 2016, offers shared and private baths by the week, which fits 145 rooms with 16 baths, and booking sites give it 115 or 122 rooms. 615 Broadway was a hotel in the city directories of 1918 and 1925; no number of rooms found. 2255 Bay St has two house numbers, as two homes should. The other three have no second source.
- **Homes.** In 838 rows the city's land use map names a project or an old lot instead of a lot of today; 8,352 homes and 1.5 million m² of floor had been lost that way. They now go to the lots inside their outline or under their middle. In Mission Bay they agree with the roll nearly house for house (192 to 193, 273 to 273, 188 to 188, 350 to 352), in the Presidio with the census (315 to 337, 590 to 596, 130 to 137). The map also counts many condominium houses twice (74 New Montgomery St: 218 on the map, 108 on the roll, 105 in the census). Where map and roll differ by three homes or more, the census of 2020 now decides block by block: 380 lots went up by 6,128 homes, 488 went down by 5,724. By tract 76 in 100 lie within a tenth of the census, 71 before. Placing the lost rows alone raised the correlation with it from 0.863 to 0.917; that is independent. The rest, to 0.924, is not, because that rule uses the census itself. Independent again: 97 in 100 lots with one home have one address.
- **Totals.** Blocks add up to the census of 2020 to the last person (873,965). Shares of all ways of residents in 2019 (car, foot, public transport, bicycle, taxi) match the city's own report within 1 in 100. Riders by line add up to Muni's total.
- **Frame.** Points of the meters lie on the curb line (middle 0.05 m behind it, half within 0.25 m), lamps of the city 0.95 m and high-pressure hydrants 0.86 m behind it. Sidewalks of the open map lie 0.09 m off, houses on both maps agree to 1 cm where they are the same survey.
- **Laser grids** of I3, J3, J4, K4, L3: size, density (75, 85, 90, 135 and 22 returns a square metre; L3 is mostly water), ground against the terrain model (middle difference 0.00 to 0.01 m on land), roofs against the heights of 2010 (−0.03 to −0.07 m). All pictures looked at.
- **Street wires** in 184 street pictures, looked at one by one. The first rule was wrong: it took metal lamp posts for buried wires. The new one was tried on 15 streets it had not seen: 12 right.
- **Camera directions** of KartaView: two in three drives tell one fixed direction whatever the car did. Taken from the car's way instead, 84 in 100 now lie within 20 degrees of their street.
- **Links.** One Commons page, one Panoramax picture, and over 200 KartaView pictures opened. Pages of the Library of Congress refuse programs (403) and were not tried in a browser.

## What is weak

1. **Which streets have poles.** 4,318 of 15,682 segments follow a rule that is right 80 to 90 times in 100. Main streets through old quarters are wrong most often.
2. **Lamps of PG&E.** No list exists. 18,887 are worked out from reports of broken lamps: half stand within 5 m of the right place along the curb, a tenth more than 28 m off, and blocks nobody ever reported have none.
3. **New houses.** The city's outlines are from 2010. 1,153 lots with homes have no house there (towers, Mission Bay, Hunters Point), so 9,106 homes are known by lot and not by house. `outlines` has most of these houses, up to 1 m off.
4. **Traffic counts** end in 2015 and cover 2,488 of 14,203 street segments. Uber and Lyft by zone are from 2016.
5. **Homes.** 63 blocks lie more than 60 homes short of the census, together 10,930: new towers, room hotels in the Tenderloin and Chinatown, homes of students at the State University, public housing at 200 Cameron Way. Floors of mixed towers are those of each parcel. Bedrooms are missing for half of all parcels.
6. **Shops.** The open map is good in shopping streets and thin elsewhere; two in five have hours. `kitchens` proves only that somebody from the health department was inside.
7. **Bicycle racks, bins, stop signs** stand near their place, not on it. 11 of the city's 58 garages have no place in the list (among them Pier 30 with 1,300 spaces and the Music Concourse with 800).
8. **Mast arms.** Proven for 441 of 1,308 signals, by the signs that hang on them; no list exists.
9. **Tops of high-pressure hydrants** follow a rule from an old handbook. Blue and red fit all 28 that somebody wrote down; black is an assumption.
10. **Schools.** 25 have no number of pupils, among them large private ones; bell times are in no list. The state's list of private schools sits behind a captcha and was left alone.
11. **Street pictures** are mostly from 2016 and 2017.
12. **Bridges and message signs.** 9 of 145 bridges of the federal inventory lie more than 60 m from any bridge on the open map; one, Point Lobos Avenue, has a wrong place in the inventory (891 m). No list tells the size or the posts of the 19 message signs; their texts are those of 24 December 2026.

Not fetched, but there on the city's map server if somebody needs it: storm drains, sidewalk widths (16,174), bus shelters (3,468), crosswalks (9,678), public stairs (392), taxi stands, 3D buildings of 2019 (85,986). Closed or refused and left alone: the city's newer map of low-pressure hydrants, sf-fire.org, foundsf.org.

## People at the sights and in the parks, by hour

File: [tools/data/visitors.json](../../tools/data/visitors.json), made by `node tools/data/visitors.mjs` (inputs, sources and sums stand there). People on foot who are there at the same time, for every hour, on a weekday in late June and on a Saturday in early July with ordinary weather. `hours` times the two numbers in `times` is the honest range; `share` tells how many of them are at one spot, such as the lookout.

| Place | weekday 10, 13, 17 o'clock | Saturday 10, 13, 17 o'clock | range | what is known |
| --- | --- | --- | --- | --- |
| Golden Gate Bridge, east sidewalk | 260, 570, 260 | 550, 1,000, 550 | x 0.64 to 1.55 | people who come: counted; stay: a guess |
| Golden Gate Bridge, viewing places at the south end | 15, 20, 15 | 30, 50, 35 | x 0.7 to 1.4 | busiest time: counted; other hours: a guess |
| Fort Point | 35, 50, 45 | 70, 120, 85 | x 0.7 to 1.4 | busiest time: counted; other hours: a guess |
| Crissy Field: beach, promenade, airfield and picnic area | 280, 430, 370 | 730, 1,200, 850 | x 0.7 to 1.4 | busiest time and people a day: counted; other hours: a guess |
| The crooked block of Lombard Street | 230, 230, 290 | 270, 300, 420 | x 0.75 to 1.3 | counted; a Tuesday follows from Friday and Saturday |
| Landing of the Alcatraz boats, Pier 33 | 310, 300, 80 | 320, 310, 85 | x 0.6 to 1.5 | people a day: published; the rest worked out |
| Lands End, lookout and trail | 160, 370, 180 | 290, 580, 340 | x 0.61 to 1.63 | people in two days: a survey, told second-hand; the rest worked out |
| Ruins of the Sutro Baths | 30, 55, 25 | 50, 85, 45 | x 0.5 to 2.02 | worked out: one in three visitors of Lands End goes down |
| Twin Peaks, lookout and both summits | 65, 65, 80 | 80, 90, 130 | x 0.49 to 1.86 | cars and people on foot: counted; the rest worked out |
| Alamo Square | 35, 55, 60 | 100, 160, 110 | x 0.47 to 2.07 | nobody counted here: worked out |
| Mission Dolores Park | 65, 160, 240 | 290, 1,150, 910 | x 0.47 to 2.08 | people on a Saturday: an estimate of the city; the rest worked out |
| Yerba Buena Gardens, both blocks | 180, 380, 240 | 190, 360, 210 | x 0.49 to 1.58 | people a year: published without a word on how; the rest worked out |

- **Surest:** the crooked block (529 people seen at once on a Saturday at 15:00; the table gives 510 for that hour), the bridge (everybody who stepped onto it was counted; how long people stay is a guess), Crissy Field and Fort Point (people counted at the busiest time of the day).
- **Weakest:** Alamo Square, where nobody seems to have counted: it may be half or twice the number. Next to it Yerba Buena Gardens, whose five million people a year are published without a word on how they were counted, and weekdays in Dolores Park.
- **Old numbers:** Crissy Field is of 2011, Lombard Street and the bridge of 2015, cars on Twin Peaks of 2015 to 2018, when its road was still open from the north. Only the bridge has a count of today: 209,034 people on foot in June 2026.
- **Weather** (a guess): a warm Saturday doubles Dolores Park, fog leaves a third. The other places change less.
- The downloads are in `data/raw/visitors/`, one folder for each source.

## Places made for something: ball fields, skateparks, piers, chess tables

File: [tools/data/purposes.json](../../tools/data/purposes.json), made by `node --max-old-space-size=3000 tools/data/purposes.mjs` (half a minute; what was put in by hand stands there). 296 places that are not in `public/world/play.json` as a court. Each has `kind`, `name`, `in` (park or school), `x`, `z` (middle), `turn` (direction of the long side in radians, 0 = east-west, half pi = north-south, as in play.json), `length`, `width`, `area`, `sure` and `ids` (n, w, r = OpenStreetMap, g = city list); the head of the file explains the rest.

- **Ball fields (83):** `home` is home plate, `turn` points from home plate to second base (0 = east, half pi = south), `bases` is the distance from base to base (27.43 m baseball, 18.29 m softball and children; 21.34 and 24.38 m in between), `fence` the distance to the edge of the field on the left, ahead and on the right as seen on the map. No list has the home plates: a search on the aerial photographs of 2022 lays an infield over every field ([diamonds.mjs](../../tools/data/diamonds.mjs)), and every result was looked at. 75 stand as found, 6 were set by eye, 2 are a guess (bare lawn).
- **From both lists, shape measured:** dog areas 57, running tracks 20, skateparks 10, bike parks 2, volleyball 8 (18 more are in play.json already), bocce 10, petanque 2, bowling greens 3, croquet 2, horseshoes 2, handball 6, exercise courses 5 with their stations and 27 single exercise places, table tennis 7, painted or set-up games 14, chess tables in 3 places with each table, card shelters 2, archery, disc golf 2, riding, skating, bike polo and the challenge course in McLaren Park. `sure: point` means that only a point is known, without direction and size.
- **By hand:** fishing piers 7 (outline from the map; Municipal Pier has been closed since November 2022, for good as the [National Park Service](https://www.nps.gov/safr/faqs.htm) says: nobody there), swimming in the cove of Aquatic Park, surfing 5 (four stretches of Ocean Beach between real streets, and Fort Point), kitesurfing off Crissy Field, boats on Blue Heron Lake (Stow Lake) with outline, islands and boathouse, model boats, fly casting, kites on Marina Green and Kite Hill, tai chi 6, cards on Portsmouth Square. `enter` is where people come from, `when` the hours.

Sources: OpenStreetMap (ODbL 1.0, credit needed), Recreation and Parks Facilities of the city (public domain), NAIP photographs (public domain). Direction and position were compared with the 18 volleyball courts that play.json has too: at most 0.01 radians apart.

Weak: the hours in `when` marked [g] are guesses, [s] has a source. The water places (`sure: guess`) are drawn by eye; no photograph covers the water at Fort Point, off Crissy Field and at Sloat Boulevard. Tai chi has a source for McLaren Park, the Music Concourse and Spreckels Lake only; for Washington Square, Portsmouth Square and Huntington Park the whole square is given and the use is general knowledge. The base distances are fitted to the photograph and can be one size off. Pier 14 and small street spots for skaters without a name are left out. Not looked at one by one: dog areas, tracks, table tennis, single exercise places and painted games.

## All sets

<!-- index -->
**Land and houses**

| set | what | rows |
| --- | --- | ---: |
| [`lots`](#lots) | Every lot of the city with its outline, zoning, floor area by use and the assessor's rows of all parcels on it | 155,288 |
| [`roll`](#roll) | The assessor's roll of 2025, one row per parcel | 211,547 |
| [`buildings`](#buildings) | House outlines tied to lots, homes, floor area by use and the assessor's figures | 177,023 |
| [`addresses`](#addresses) | Every address with its flats, the house it belongs to and its street segment | 224,176 |
| [`outlines`](#outlines) | Houses and parts of houses as volunteers drew them, also those built since 2010 | 180,622 |
| [`doors`](#doors) | Doors with their wall | 1,993 |
| [`indoor`](#indoor) | Rooms, corridors, stairs, elevators and escalators inside buildings and stations | 1,439 |
| [`tall`](#tall) | 180 tall buildings with floors, height, structure and front | 180 |
| [`landmarks`](#landmarks) | Landmarks by city law | 400 |
| [`publicbuildings`](#publicbuildings) | Buildings the city owns or rents: libraries, fire stations, depots, clinics, piers | 1,560 |
| [`energy`](#energy) | Large buildings with their use, floor area and energy | 2,225 |
| [`rents`](#rents) | Homes under rent control: rent, size, since when | 133,319 |

**People**

| set | what | rows |
| --- | --- | ---: |
| [`blocks`](#blocks) | Census blocks of 2020 with their outline and counts of people, homes and households | 5,954 |
| [`acs`](#acs) | American Community Survey 2020 to 2024 by block group, tract and for the whole county | 922 |
| [`households`](#households) | Real households without names, each with its people: census microdata 2020 to 2024 for San Francisco | 20,656 |
| [`jobs`](#jobs) | Jobs by block of the work place: sector, pay, age, schooling, size and age of the firm (LODES 8, 2024) | 5,021 |
| [`workers`](#workers) | Workers by block of their home (LODES 8, 2024) | 5,124 |
| [`flows`](#flows) | Home block to work block for everybody who lives or works in the city (LODES 8, 2024) | 842,226 |
| [`diaries`](#diaries) | Days of real people, minute by minute: what they did, where and with whom | 22,363 |
| [`travel`](#travel) | All ways of people on one day: when, why, how, how far | 5,556 |
| [`decisions`](#decisions) | The city's own survey: ways of residents on two days, and of visitors from the Bay Area | 1,597 |

**Shops, schools, parks**

| set | what | rows |
| --- | --- | ---: |
| [`businesses`](#businesses) | Open businesses registered in the city: trade name, address, kind | 104,330 |
| [`shops`](#shops) | Shops, restaurants, offices, hotels, churches ...: every place with a use on the open map, with hours | 13,640 |
| [`kitchens`](#kitchens) | Restaurants, bars, food shops and canteens the health department visited since 2024 | 8,885 |
| [`nightlife`](#nightlife) | Permits for music, dancing and late hours | 742 |
| [`foodtrucks`](#foodtrucks) | Where food trucks and carts stand, and when | 221 |
| [`schools`](#schools) | Schools with grades, pupils and teachers | 234 |
| [`colleges`](#colleges) | Colleges and universities with their students | 18 |
| [`care`](#care) | Licensed child care centers, homes for the elderly, day care for adults, with places | 437 |
| [`parks`](#parks) | Parks, playgrounds, squares, community gardens | 253 |
| [`grounds`](#grounds) | What parks consist of: courts, fields, play areas, buildings, lawns | 2,477 |
| [`comforts`](#comforts) | Public toilets and drinking water | 492 |
| [`hoods`](#hoods) | Outlines of neighborhoods, quarters and school areas | 216 |
| [`nature`](#nature) | Parks, lawns, woods, water, beaches, sports fields, trees | 21,762 |

**Streets**

| set | what | rows |
| --- | --- | ---: |
| [`streets`](#streets) | Street segments between two crossings | 16,378 |
| [`roads`](#roads) | Roads, lanes, footways, steps, crossings | 87,153 |
| [`bridges`](#bridges) | Road bridges: year, material, spans, widths, clearances | 145 |
| [`rails`](#rails) | Rails, platforms and stops | 9,961 |
| [`crossings`](#crossings) | Signals, stop signs and school crossing guards | 12,838 |
| [`buslanes`](#buslanes) | Lanes for buses only | 120 |
| [`curbs`](#curbs) | Every piece of curb and what may stand there | 355,787 |
| [`curblines`](#curblines) | One side of a block: its curb in one line and how many cars stand along it | 24,633 |
| [`sweeping`](#sweeping) | Street cleaning: when each side of a block must be empty | 37,878 |
| [`limits`](#limits) | Permit areas, time limits and other parking rules along the curb | 7,778 |
| [`meters`](#meters) | Parking meters with hours and prices | 33,824 |
| [`garages`](#garages) | Garages and parking lots with their spaces | 1,410 |
| [`closures`](#closures) | Streets closed for events and tables in the coming days | 143 |

**Things on the street**

| set | what | rows |
| --- | --- | ---: |
| [`lights`](#lights) | Street lamps: post, lamp head, watts and light | 43,689 |
| [`wires`](#wires) | Overhead wires of every street: buried, behind the houses or on poles | 15,682 |
| [`hydrants`](#hydrants) | Hydrants, cisterns and alarm boxes of the Fire Department | 12,608 |
| [`furniture`](#furniture) | Bicycle racks, litter bins, parklets, news racks, flower stands | 8,212 |
| [`fixtures`](#fixtures) | Things along streets and in parks: lamps, benches, signals, hydrants, poles, bins, post boxes, art | 73,834 |
| [`structures`](#structures) | Walls, fences, gates, bollards, piers, bridges, towers, power lines | 28,185 |
| [`roadside`](#roadside) | Message signs and cameras of the state on the freeways | 57 |

**Traffic**

| set | what | rows |
| --- | --- | ---: |
| [`stops`](#stops) | Stops of all public transport with hours and calls per hour | 3,561 |
| [`lines`](#lines) | Lines of all public transport, each direction: hours, trips per hour, running time, vehicles, way on the map | 267 |
| [`riders`](#riders) | People who board: each Muni line by month, each operator by month | 104 |
| [`stations`](#stations) | BART stations: who enters and leaves in each hour, and where they go | 50 |
| [`traffic`](#traffic) | How many vehicles pass: counts of 24 hours on the city's streets, yearly averages on the state's highways | 3,838 |
| [`rides`](#rides) | Rides with Uber, Lyft and taxis: where they begin and end, by hour | 981 |
| [`cars`](#cars) | Registered cars by post code: how many, how old, which make, which fuel | 54 |
| [`bikes`](#bikes) | Bicycles counted at crossings in the evening rush hour, and the city's automatic counters | 101 |
| [`totals`](#totals) | Published totals to compare the living city with: people, ways, riders, cars, parking, where people are at each hour | 122 |

**Heights and pictures**

| set | what | rows |
| --- | --- | ---: |
| [`laser`](#laser) | Laser scan of 2023 as grids of heights | 6 sheets |
| [`aerial`](#aerial) | Aerial photographs of single sheets, colour and infrared | 118 sheets |
| [`terrain`](#terrain) | Bare ground without houses and trees, 1 m | 118 sheets |
| [`photos`](#photos) | Freely licensed photographs: Wikimedia Commons, and the survey of historic buildings in the Library of Congress. The most useful of a sheet come first | 28,034 |
| [`views`](#views) | Street photographs every few metres, taken from cars and bicycles: KartaView and Panoramax | 156,318 |
<!-- /index -->

## Photographs by region

`load('photos', { region: 'mission' })` is the list for a region, the most useful first, each with place, date, direction where it is known, licence and link. For an ordinary block take `load('views', …)`: a picture every few metres, with the direction the camera looked. Commons is crowded at sights and thin in the south and west.

<!-- pictures -->
| region | photographs | of streets and houses | with direction | with a house named | taken since 2015 | street pictures every few metres | newest year with 100 of them | street segments with such a picture |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| bayview | 506 | 415 | 193 | 19 | 347 | 5,100 | 2018 | 313 of 961 |
| bernal | 406 | 297 | 161 | 24 | 218 | 8,994 | 2026 | 671 of 1,587 |
| castro | 1,641 | 1,264 | 462 | 205 | 906 | 9,962 | 2026 | 640 of 971 |
| civic-center | 2,272 | 1,405 | 634 | 513 | 1,308 | 13,683 | 2026 | 668 of 730 |
| excelsior | 247 | 224 | 46 | 10 | 106 | 4,147 | 2018 | 204 of 882 |
| golden-gate-park | 1,906 | 1,086 | 561 | 463 | 1,267 | 7,837 | 2022 | 350 of 479 |
| islands | 760 | 618 | 140 | 24 | 342 | 2,778 | 2019 | 11 of 114 |
| lake-merced | 418 | 348 | 265 | 70 | 357 | 4,382 | 2021 | 251 of 531 |
| marina | 1,164 | 996 | 279 | 159 | 734 | 8,836 | 2026 | 472 of 566 |
| mission | 1,508 | 1,045 | 654 | 147 | 1,163 | 12,702 | 2021 | 708 of 967 |
| north-beach | 6,514 | 5,303 | 1,773 | 1,487 | 3,777 | 16,765 | 2026 | 823 of 984 |
| outer-mission | 301 | 241 | 172 | 9 | 271 | 3,417 | 2018 | 197 of 682 |
| presidio | 1,189 | 1,047 | 294 | 58 | 628 | 3,875 | 2022 | 47 of 156 |
| richmond | 830 | 626 | 250 | 200 | 476 | 5,874 | 2026 | 472 of 803 |
| russian-hill | 2,105 | 1,798 | 380 | 406 | 954 | 10,478 | 2026 | 588 of 692 |
| soma | 2,755 | 1,582 | 1,011 | 434 | 1,624 | 20,381 | 2026 | 726 of 836 |
| sunset | 443 | 326 | 304 | 26 | 322 | 5,266 | 2022 | 398 of 1,076 |
| west-portal | 653 | 577 | 387 | 83 | 534 | 4,664 | 2022 | 480 of 1,186 |

2,416 photographs and 7,177 street pictures lie on sheets of no region (the bay, bridges).
<!-- /pictures -->

## Checks

<!-- checks -->
Run on 2026-12-24 by `node --max-old-space-size=6000 tools/data/check.mjs`: 57 right, 0 wrong, 9 only told.

**Shape of the sets**

| what | expected | found | |
| --- | --- | --- | --- |
| sets that can be loaded | 68 | 68 | right |
| rows in all of them, as many as each set announces | no difference | none in 3,116,643 rows | right |
| key of each set names one thing only | no doubles | none | right |
| fields without a description | none | none | right |
| fields that are empty in every row | known ones | shops.seats, doors.width |  |

**By sheet and by region**

| what | expected | found | |
| --- | --- | --- | --- |
| every row lies on one sheet, or is counted as outside or without a place | no row lost | none lost | right |
| rows outside the 180 sheets or without a place | few | 38 sets have some; see each set |  |
| region russian-hill gives the same as its three sheets | the same | the same for all sets | right |
| with reach: true nothing comes twice | no doubles | none; 6 sets give more with it | right |
| time to load all sets of three sheets, three times over | some seconds | 4.7 s |  |
| laser of sheet J4: cells across and down | 4160 × 5280 | 4160 × 5280 | right |
| terrain of sheet J4: cells across and down | 1060 × 1340 | 1060 × 1340 | right |
| aerial of sheet J4: cells across and down | 2600 × 3300 | 2600 × 3300 | right |
| a sheet without a laser grid | null | null | right |

**Names of persons**

| what | expected | found | |
| --- | --- | --- | --- |
| names in the nine sets that hold signs and trade names, through the filter that made them (it cannot prove itself) | none left | none in 55,455 | right |
| the same against 16,435 names that the register gives as an owner's own (no list of ours in it) | shops, schools and firms only: those of 24 December 2026 were read by eye, one was the name of a person and is held back now | 772: businesses 67, care 11, kitchens 306, nightlife 16, shops 282, indoor 2, outlines 49, fixtures 10, photos 29 |  |
| businesses whose name is held back | most: without a sign on the street only ordinary words pass | 73,903 of 104,330; with a sign on the street 1376 of 13,832 | right |
| shops on the open map whose name is held back | some | 304 of 13,640 |  |

**Known houses**

| what | expected | found | |
| --- | --- | --- | --- |
| 950 Mason St: Fairmont Hotel: guest rooms on the roll | 606 today; the roll counts otherwise or is older | 676 |  |
| 600 Montgomery St: Transamerica Pyramid: floors, year | 48 floors, 1972 | 48, 1971 | right |
| 555 California St: tower: floors, year, metres | 52 floors, 1969, 237 m to the top; our height is that of the middle of the roof | 52, 1969, 218.4 | right |
| 415 Mission St: Salesforce Tower: floors, year | 61 floors, 2018 | 63, 2018 | right |
| 301 Mission St: Millennium Tower: homes of the lot, floors, year | 419 homes in two houses, 58 floors, 2009 | 418, 58, 2009 | right |
| 1390 Market St: Fox Plaza: homes, metres; floors on the roll | 443 homes, 29 floors; the roll counts each parcel's own floors | 445, 100.6, 14 | right |
| tall buildings: metres of the Transamerica Pyramid | 260 | 260 | right |
| Bay Bridge, western half: year, longest span in metres | 1936, 704 (2,310 feet) | 1936, 704.1 | right |
| Golden Gate Bridge: year, longest span in metres | 1937, 1,280 (4,200 feet) | 1937, 1280.2 | right |
| Bay Bridge, new eastern half: year, longest span in metres | 2013, 385 | 2013, 385 | right |

**Ordinary houses, only against what was first read in these same files**

| what | expected | found | |
| --- | --- | --- | --- |
| 2255 Bay St: Marina house: homes, metres | 2, 9.1 (as first read) | 2, 9.1 | right |
| 640 Clay St: Chinatown room hotel: class, year, floors, rooms, baths | H2, 1912, 4, 145, 16 (as first read) | H2, 1912, 4, 145, 16 | right |
| 615 Broadway: Chinatown room hotel: homes, baths | 124, 26 (as first read) | 124, 26 | right |
| 1950 30th Ave: Sunset house: year, floors, rooms, m² | 1940, 1, 4, 97.5 (as first read) | 1940, 1, 4, 97.5 | right |
| 720 Steiner St: one of the Painted Ladies: rooms, m² of floor | 9, 267.1 (as first read) | 9, 267.1 | right |
| 1000 Lombard St: house at the crooked block: homes, year | 3, 1914 (as first read) | 3, 1914 | right |

**Known shops**

| what | expected | found | |
| --- | --- | --- | --- |
| Tartine Bakery | 600 Guerrero St | 600 Guerrero Street; Mo-Su 07:30-18:00 | right |
| Swan Oyster Depot | 1517 Polk St | 1517 Polk Street; Mo-Sa 08:00-14:30 | right |
| Zuni Café | 1658 Market St | 1658 Market Street; Mo off; Tu-Th 17:00-21:30; Fr-Su 11:00-15:00,17:00-21:30 | right |
| City Lights Booksellers | 261 Columbus Ave | 261 Columbus Avenue; Mo-Su 12:00-20:00 | right |
| Mission Dolores | 3321 16th St | 3321 16th Street; no hours | right |
| restaurants, cafés and bars: open map against places the health department visited | the same order of size | 3774 and 4985 |  |
| written opening hours that could be read | nearly all | 4012 of 4102 | right |

**Homes against the census**

| what | expected | found | |
| --- | --- | --- | --- |
| homes on lots against the census, by tract: middle, share of tracts within a tenth | middle 1, most within a tenth | 1, 76 in 100 of 238 | right |
| homes on houses against the census, by tract: middle, share of tracts within a tenth | middle 1, most within a tenth | 1, 75 in 100 of 238 | right |
| lots with one home that have one address | nearly all | 97 in 100 of 94,488 | right |

**Sums against published numbers**

| what | expected | found | |
| --- | --- | --- | --- |
| residents by blocks | 873,965 (census of 2020) | 873,965 | right |
| homes by blocks | 406,628 (census of 2020) | 406,628 | right |
| homes by lots | more than in 2020, by what was built since: 414,602 in the survey of 2020 to 2024 | 420,489 | right |
| households the microdata stand for | 363,970 (census survey 2020 to 2024) | 364,046 | right |
| pupils of public schools | 56,149 enrolled in the county | 54,937; 11 public schools have no number | right |
| places for cars along the curb | 275,339 counted by hand from 2010 to 2014, before many bus lanes, bicycle lanes and parklets | 248,667 |  |
| streets one can use, km | 1,751 (1,088 miles, SFMTA fact sheet), without the Presidio and Treasure Island about 1,700 in ours | 1960.89, and 63.6 that were never built |  |
| jobs in the city, by places of work and by ways to work | the same | 729,550 and 729,550 | right |
| jobs held by residents, by homes and by ways to work | nearly the same | 444,379 and 440,789 | right |
| trips of Muni line 14 on an ordinary weekday | 140 each way | 140 and 142 | right |
| trips of Muni line N on an ordinary weekday | 114 each way | 114 and 121 | right |
| trips of Muni line F on an ordinary weekday | 71 each way | 71 and 71 | right |
| Muni boardings on a weekday, sum of its lines | 518,586 (its own total) | 518,586 | right |
| people leaving BART in the city on a midweek day | 97,143 | 97,144 | right |
| registered cars, vans and pickups | 414,094 | 414,094 | right |
| kilometres of streets with overhead wires | 756 (470 miles, told by the city in 2015) | 843 | right |
| hydrants with low pressure, with high pressure, cisterns | 8,500, 1,500 and 200 (fact sheet) | 8429, 1596, 180 | right |
| street lamps of the city and of PG&E | about 25,500 and 19,000 | 24,802 and 18,887 | right |

**Places against the curb of today**

| what | expected | found | |
| --- | --- | --- | --- |
| parking meters (the list puts them on the curb line itself, the post stands a little behind): metres behind the curb | 0 | 0.05 (half within 0.25; 31,858 places) | right |
| lamps of the city: metres behind the curb | 0.6 to 1 | 0.95 (half within 0.33; 20,639 places) | right |
| high-pressure hydrants: metres behind the curb | 0.5 to 1 | 0.86 (half within 0.44; 1489 places) | right |
| stops of Muni (points of the timetable, rough): metres behind the curb | 0, give or take 2 | -0.48 (half within 1.42; 2485 places) | right |
<!-- /checks -->

## Every set

<!-- sets -->
### lots

Every lot of the city with its outline, zoning, floor area by use and the assessor's rows of all parcels on it.

155,288 rows, key `lot`; 257 unplaced. Made 2026-12-24.

Sources: [Parcels - Active and Retired](https://data.sf.gov/d/acdm-wktn) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [Assessor Historical Secured Property Tax Rolls](https://data.sf.gov/d/wv5m-vpq2) (Open Data Commons Public Domain Dedication and License, changed 2026-06-26, fetched 2026-12-24); [San Francisco Land Use](https://data.sf.gov/d/c5ge-t6pj) (Creative Commons 1.0 Universal (Public Domain Dedication), changed 2026-12-09, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| lot | number of the piece of land (block and lot); condominiums share it |  |
| x | metres east | 99 % |
| z | metres south | 99 % |
| area | m² of land, measured on the outline | 99 % |
| street | street of its address | 98 % |
| from | house number | 97 % |
| to | last house number if there are several | 19 % |
| zone | zoning code | 99 % |
| zoneName | zoning in words | 99 % |
| hood | one of 41 neighborhoods | 99 % |
| homes | dwellings: the land use map of the Planning Department, mended where it counts a house twice or leaves one out | 90 % |
| homesBy | 'roll' where the number is that of the assessor, because the census of the block sides with it; else null | under 1 % |
| beds | places in dormitories, nursing homes, shelters | under 1 % |
| culture, medical, office, shops, industry, hotel | m² of floor of each kind | under 1 %, under 1 %, 1 %, 4 %, 1 %, under 1 % |
| lodging | sro (room hotel), senior living, student housing, group housing | under 1 % |
| flag | garage, car park or open space | 1 % |
| project | name of a large building project | under 1 % |
| together | the numbers above hold for all these lots together | under 1 % |
| parcels | list of { parcel, unit, class, use, year, stories, units, rooms, bedrooms, bathrooms, area, basement, build, lived }, one for each condominium; what nobody filled in is left out; meaning as in roll |  |
| shape | outline | 99 % |

Gaps:
- Homes and floor areas are written on one lot only when several belong together (field together).
- Some 800 rows of the land use map name a project (Mission Bay, the Presidio, Treasure Island) or a lot that was divided since, no lot of today. They were dealt to the lots inside their outline or to the lot under their middle: about('lots').landuse has the counts.
- Where map and roll differ by three homes or more, the census of 2020 decides block by block. So a comparison with that census shows how far the numbers came, it proves little. Still short of it: new towers, room hotels in the Tenderloin and Chinatown, homes of students.
- Rooms, bedrooms and baths are missing for many large apartment houses; about('lots').known counts what is filled in for J3 and for the city.

### roll

The assessor's roll of 2025, one row per parcel.

211,547 rows, key `parcel`; 244 unplaced. Made 2026-12-24.

Sources: [Assessor Historical Secured Property Tax Rolls](https://data.sf.gov/d/wv5m-vpq2) (Open Data Commons Public Domain Dedication and License, changed 2026-06-26, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| parcel | number |  |
| lot | piece of land it stands on | 99 % |
| x | metres east | 99 % |
| z | metres south | 99 % |
| from | house number | 98 % |
| to | last house number | 13 % |
| street | street | 98 % |
| unit | flat | 22 % |
| class | property class, about('roll').codes.class |  |
| use | use code, .codes.use |  |
| year | year built | 94 % |
| stories | floors as the assessor counts them | 84 % |
| units | homes | 76 % |
| rooms | rooms | 88 % |
| bedrooms | bedrooms | 48 % |
| bathrooms | bathrooms | 90 % |
| area | m² of floor | 93 % |
| basement | m² of basement | 13 % |
| lotArea | m² of land | 70 % |
| build | wood, masonry, concrete, steel or metal | 77 % |
| zoning | zoning code | 80 % |
| exempt | why it is partly free of tax: home owner, church, college ... | 39 % |
| lived | true if the owner claims it as own home | 38 % |
| sold | month of the last sale | 68 % |
| landValue | dollars | 97 % |
| houseValue | dollars | 96 % |
| otherValue | dollars of fixtures and equipment | 5 % |
| quarter | neighborhood of the assessor |  |

Gaps:
- A nought on the roll means "not filled in" and is null here. Bedrooms are filled in for half of all parcels.
- Floors: the assessor counts floors lived on, not the garage below. A typical Sunset house has 1.
- The year 1900 stands for "old, records burnt in 1906" on 14,628 parcels.
- Depth and frontage of the lots are left out: the city's file cuts them to two digits before the point (137.5 becomes 37.5). Measure on lots.shape.
- Values are taxed values: they rise at most 2 in 100 a year after a sale, so a house that was sold long ago looks cheap.
- Land of the city, the state and the Presidio is not on the roll or has no figures.

### buildings

House outlines tied to lots, homes, floor area by use and the assessor's figures.

177,023 rows, key `key`. Made 2026-12-24.

Sources: [Building Footprints](https://data.sf.gov/d/ynuv-fyni) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-22); [Assessor Historical Secured Property Tax Rolls](https://data.sf.gov/d/wv5m-vpq2) (Open Data Commons Public Domain Dedication and License, changed 2026-06-26, fetched 2026-12-24); [San Francisco Land Use](https://data.sf.gov/d/c5ge-t6pj) (Creative Commons 1.0 Universal (Public Domain Dedication), changed 2026-12-09, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| key | the project's key of a house: survey number × 8 (part 0) |  |
| id | number in the city's outline map |  |
| x | metres east |  |
| z | metres south |  |
| lot | lot it stands on | 98 % |
| also | further lots under the same outline | under 1 % |
| main | true for the main houses of a lot: those with at least 15 in 100 of the bulk of its largest; on grounds of two hectares and more every house over 60 m² and 3 m; null for sheds and annexes | 89 % |
| share | its part of the bulk of all main houses on the lot; figures of the lot are split by it | 89 % |
| homes | dwellings | 81 % |
| homesBy | 'roll' where the number is that of the assessor, as in lots | under 1 % |
| beds | places in dormitories and homes | under 1 % |
| culture, medical, office, shops, industry, hotel | m² of floor of each kind | 1 %, under 1 %, 1 %, 4 %, 1 %, under 1 % |
| lodging | sro, senior living, student housing, group housing | under 1 % |
| flag | garage or car park | 1 % |
| class | property class | 89 % |
| year | year built | 87 % |
| stories | floors as the assessor counts them | 85 % |
| units | homes on the roll | 79 % |
| floor | m² of floor on the roll | 84 % |
| parcels | parcels (condominiums) in it | 89 % |
| lived | homes whose owner lives there | 38 % |
| build | wood, masonry, concrete, steel, metal | 82 % |
| area | m² of ground covered |  |
| height | m above ground, middle of the roof, laser scan of 2010 |  |
| ground | m above sea |  |
| shape | outline, moved as the project does it (1.0 east, 0.5 south) |  |

Gaps:
- Outlines are from 2010 with few additions: about('buildings').lotsWithoutOutline lots have homes but no house here (new towers, Mission Bay, Hunters Point). The set outlines has most of them.
- Where several houses stand on one lot the split of homes is a rule (bulk), not a count.

### addresses

Every address with its flats, the house it belongs to and its street segment.

224,176 rows, key `address`. Made 2026-12-24.

Sources: [San Francisco Addresses with Units - Enterprise Addressing System](https://data.sf.gov/d/ramy-di5m) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| address | number in the city's address system |  |
| number | house number |  |
| suffix | A, 1/2 ... | 2 % |
| street | street |  |
| x | metres east |  |
| z | metres south |  |
| building | key of the house | 99 % |
| lot | lot |  |
| units | names of the flats, offices and shops with a number of their own | 7 % |
| segment | street segment (cnn), as in streets |  |
| zip | post code |  |
| hood | one of 41 neighborhoods |  |
| name | name of the building if it has one | under 1 % |

Gaps:
- The point lies on the lot, not at the door.
- Flats are complete for new buildings; many old houses have none written down although they have several.

### outlines

Houses and parts of houses as volunteers drew them, also those built since 2010.

180,622 rows, key `id`; by sheet it also gives what comes in from the neighbours; 2,942 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| part | true for a part of a house | under 1 % |
| kind | house, apartments, commercial, church ... null if only "building" | 8 % |
| name | name | 1 % |
| x | metres east |  |
| z | metres south |  |
| area | m² |  |
| height | metres to the top | 79 % |
| from | metres where it begins above ground | under 1 % |
| floors | floors above ground | 2 % |
| below | floors below | under 1 % |
| roof | shape of the roof | under 1 % |
| roofFloors | floors in the roof | under 1 % |
| roofHeight | metres | under 1 % |
| roofMaterial | material | under 1 % |
| roofColour | colour | under 1 % |
| material | material of the front | under 1 % |
| colour | colour of the front | under 1 % |
| homes | flats | under 1 % |
| since | year | under 1 % |
| number | house number | 75 % |
| street | street | 75 % |
| building | key of the house in the city's map that lies under it, null for new ones | 89 % |
| same | true if it is the outline of the city's survey, unchanged | 43 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 2 % |
| shape | outline |  |

Gaps:
- Most outlines and heights were taken over from the city's survey of 2010; the hand-drawn ones are mostly downtown and in Mission Bay.
- Half of the city was taken over 1 to 2 m too far west; every outline is moved by what its nine nearest unchanged neighbors need. New houses may still be 1 m off.

### doors

Doors with their wall.

1,993 rows, key `id`; 5 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| x | metres east |  |
| z | metres south |  |
| kind | main, service, garage, staircase, home, shop, emergency, exit; door if nothing more is known; inside |  |
| type | hinged, sliding, revolving, overhead ... | 43 % |
| automatic | true if it opens by itself | 2 % |
| width | metres | never |
| wheelchair | yes, limited, no | 18 % |
| access | who may enter | 25 % |
| level | floor | 32 % |
| number | house number | 27 % |
| street | street | 27 % |
| units | flats or suites behind it | under 1 % |
| ref | number of the door | under 1 % |
| building | key of the house | 79 % |
| away | metres from the wall of the city's outline | 79 % |
| out | direction [east, south] that looks away from the house | 79 % |

Gaps:
- Only 1,900 doors of some 200,000 houses are mapped, mostly downtown, at the university, at stations and big shops. For the rest take addresses and the front of the lot.

### indoor

Rooms, corridors, stairs, elevators and escalators inside buildings and stations.

1,439 rows, key `id`; by sheet it also gives what comes in from the neighbours; 1 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | room, corridor, area, wall, level, stairs, elevator, escalator, moving walk, inside |  |
| use | what the room is for | 23 % |
| name | name | 12 % |
| ref | number | 7 % |
| level | floor or floors, such as 0;1 | 88 % |
| height | metres | under 1 % |
| x | metres east |  |
| z | metres south |  |
| building | key of the house | 65 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 91 % |
| shape | outline | 24 % |
| line | line | 39 % |

Gaps:
- Only stations, a few malls, museums and campus buildings.

### tall

180 tall buildings with floors, height, structure and front.

180 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Tall Building Inventory](https://data.sf.gov/d/5kya-mfst) (Open Data Commons Public Domain Dedication and License, changed 2019-07-11, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| name | name |  |
| address | address |  |
| x | metres east |  |
| z | metres south |  |
| height | metres |  |
| floors | floors above ground | 99 % |
| cellars | floors below | 93 % |
| year | year finished |  |
| use | use |  |
| material | steel or concrete (RC) | 96 % |
| structure | how it stands |  |
| front | material of its front |  |
| area | m² | 92 % |
| floorHeight | usual height of a floor, metres | 69 % |
| otherHeights | floors that are higher, as written, in feet | 49 % |
| base | size of the foot, feet | 87 % |
| tower | size of the tower, feet | 58 % |
| plant | floors with machines | 12 % |
| foundation | foundation | 90 % |
| retrofit | year it was strengthened | 4 % |
| building | key of the house | 95 % |
| lot | lot |  |
| shape | outline |  |

Gaps:
- State of 2018: later towers are missing (see outlines).

### landmarks

Landmarks by city law.

400 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Landmarks](https://data.sf.gov/d/rzic-39gi) (no licence stated, changed 2026-12-09, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| number | number of the landmark | 88 % |
| name | name | 99 % |
| address | address | 97 % |
| year | first year built | 87 % |
| years | years as written | 89 % |
| kind | kind | 89 % |
| style | style of architecture | 83 % |
| state | landmark, proposed, structure of merit |  |
| x | metres east |  |
| z | metres south |  |
| area | m² |  |
| shape | outline of the lot or house |  |

Gaps:
- Houses are named after the people who built them long ago; these names are part of the landmark and stay.

### publicbuildings

Buildings the city owns or rents: libraries, fire stations, depots, clinics, piers.

1,560 rows, key `id`; 116 outside. Made 2026-12-24.

Sources: [City Facilities](https://data.sf.gov/d/nc68-ngbr) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| name | name | 99 % |
| agency | department that uses it |  |
| owned | true if the city owns it |  |
| area | m² | 53 % |
| x | metres east |  |
| z | metres south |  |
| number | house number | 87 % |
| street | street | 68 % |
| building | key of the house | 79 % |
| lot | lot | 81 % |

Gaps:
- The kind of building must be read from its name.

### energy

Large buildings with their use, floor area and energy.

2,225 rows, key `id`. Made 2026-12-24.

Sources: [Existing Buildings Energy Performance Ordinance Report](https://data.sf.gov/d/96ck-qcfe) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| x | metres east |  |
| z | metres south |  |
| number | house number | 99 % |
| street | street | 96 % |
| use | what it is used for | 99 % |
| group | group |  |
| area | floor area, m² |  |
| year | year built | 94 % |
| seen | year of the numbers |  |
| intensity | kWh a year for each m² |  |
| electricity | kWh a year | 96 % |
| gas | kWh a year | 80 % |
| steam | kWh a year | 3 % |
| building | key of the house | 98 % |
| lot | lot | 99 % |

Gaps:
- Only buildings over 930 m² (shops, offices) or 4,600 m² (homes) must report, and some do not.
- Names of buildings are left out because some are names of owners.

### rents

Homes under rent control: rent, size, since when.

133,319 rows, key `id`. Made 2026-12-24.

Sources: [Rent Board Housing Inventory](https://data.sf.gov/d/gdc7-dmcn) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| block | block of the street |  |
| x | metres east |  |
| z | metres south |  |
| year | year the house was built | 98 % |
| homes | homes in the house |  |
| state | let, owner lives there, empty, not a home |  |
| since | year this state began | 86 % |
| bedrooms | 0 for a studio, 5 for five and more | 94 % |
| baths | bathrooms, 0 if shared | 94 % |
| area | [from, to] m² | 92 % |
| rent | [from, to] dollars a month | 89 % |
| paid | what the rent includes | 51 % |
| hood | neighborhood |  |

Gaps:
- The city gives the block, not the house. One row is one home of the 2026 round; owners of small houses often did not answer.

### blocks

Census blocks of 2020 with their outline and counts of people, homes and households.

5,954 rows, key `block`; 4 outside. Made 2026-12-24.

Sources: [2020 Census, Demographic and Housing Characteristics File, California](https://www2.census.gov/programs-surveys/decennial/2020/data/demographic-and-housing-characteristics-file/California/ca2020.dhc.zip) (public domain (work of the United States government), changed 2023-05-16, fetched 2026-12-24); [Census 2020: Blocks for San Francisco Clipped to the Shoreline](https://data.sf.gov/d/e2st-aufe) (Open Data Commons Public Domain Dedication and License, changed 2022-07-25, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| block | 15 digits: state, county, tract, block |  |
| group | block group (first 12 digits) |  |
| tract | tract (first 11) |  |
| x | metres east |  |
| z | metres south |  |
| land | m² of land |  |
| water | m² of water |  |
| people | residents on 1 April 2020 |  |
| homes | housing units |  |
| lived | of them occupied |  |
| shape | outline, cut off at the shore |  |
| H3 … P20 | whole census tables as lists of numbers; about('blocks').tables names title and columns: H3 occupancy, H4 tenure, H5 vacancy, H9 household size, H12 tenure by size, H13 tenure by age, P3 race, P4 and P5 origin, P12 sex by age, P14 children by year, P16 household type, P18 group quarters, P20 own children |  |

Gaps:
- The bureau adds noise to every number of a single block to protect people (differential privacy): a block can have people without homes, or odd ages. Sums over a tract are good, single blocks are a hint.
- It is April 2020, the first weeks of the pandemic; students and office people had partly left.

### acs

American Community Survey 2020 to 2024 by block group, tract and for the whole county.

922 rows, key `area`; by sheet it also gives what comes in from the neighbours; 1 unplaced, 2 outside. Made 2026-12-24.

Sources: [American Community Survey 2020-2024, 5-year estimates, table-based summary file](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/) (public domain (work of the United States government), changed 2026-01-29, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| area | number of the block group (12 digits), tract (11) or county (5) |  |
| kind | group, tract or county |  |
| x | metres east | 99 % |
| z | metres south | 99 % |
| est | table -> list of estimates, for example est.B19001 |  |
| moe | the same with the margin of error (90 in 100) |  |

Gaps:
- A sample over five years: block groups have wide margins, use tracts or fit to several tables at once.
- Tables that the bureau does not publish by block group exist only on tract rows; about('acs').tables[t].groups tells how many groups have a table.
- Incomes above 250,000 dollars and rents above 3,500 are only known as "more than".

### households

Real households without names, each with its people: census microdata 2020 to 2024 for San Francisco.

20,656 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [ACS 2020-2024 public use microdata, California](https://www2.census.gov/programs-surveys/acs/data/pums/2024/5-Year/csv_hca.zip) (public domain (work of the United States government), changed 2026-03-05, fetched 2026-12-24); [ACS 2020-2024 public use microdata, California](https://www2.census.gov/programs-surveys/acs/data/pums/2024/5-Year/csv_pca.zip) (public domain (work of the United States government), changed 2026-03-05, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | serial number |  |
| area | one of the city's microdata areas (about 100,000 people each) |  |
| weight | how many households of the city this one stands for |  |
| people | size |  |
| type | 1 home, 2 institution, 3 other group quarters |  |
| members | the people, each with a weight of its own: age, sex, relation, married, race, asian, hispanic, ancestry, born, citizen, came, language, english, school, grade, degree, studied, work, employer, job, industry, hours, weeks, wage, business, socialSecurity, pension, income, way (to work), carpool, leaves, arrives, minutes, workArea, workState, disability, walkingHard, blind, deaf, military, movedInYear, gaveBirth, medicaid |  |
| tenure | owned with a loan, owned free, rented, no rent | 82 % |
| building | kind of house by number of homes | 89 % |
| bedrooms | bedrooms | 89 % |
| rooms | rooms | 89 % |
| built | decade the house was built | 89 % |
| moved | how long they have lived there | 82 % |
| rent | dollars a month | 47 % |
| grossRent | with electricity, gas and water | 45 % |
| value | what the home would sell for | 36 % |
| tax | property tax a year | 35 % |
| income | dollars a year of all together | 82 % |
| cars | cars, vans, pickups at the home | 82 % |
| household | couple, alone, others | 82 % |
| children | own children under 6, 6 to 17 | 82 % |
| speaks | language | 82 % |
| noEnglish | nobody over 14 speaks English very well | 82 % |
| heating | fuel | 82 % |
| internet | internet | 82 % |
| plumbing | bath and hot water | 89 % |
| kitchen | stove, refrigerator and sink | 89 % |
| foodStamps | food aid | 93 % |
| generations | three generations | 82 % |

Gaps:
- Most fields are codes: about('households').codes has the words for them (keys like tenure or members.job), .told the question that was asked. Money is in dollars of 2024.
- A home can only be placed in its area, not on a block. By sheet you get all households of the areas the sheet touches.
- Very high incomes, rents and values are cut off by the bureau.
- The years 2020 and 2021 with much work from home are mixed in; members.way 11 is worked from home.

### jobs

Jobs by block of the work place: sector, pay, age, schooling, size and age of the firm (LODES 8, 2024).

5,021 rows, key `block`; 1 outside. Made 2026-12-24.

Sources: [LODES 8, ca_wac_S000_JT00_2024.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/wac/ca_wac_S000_JT00_2024.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24); [LODES 8, ca_xwalk.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/ca_xwalk.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| block | work block |  |
| x | metres east |  |
| z | metres south |  |
| n | jobs |  |
| sector | 20 numbers, one per sector; about('jobs').codes.sector names them |  |
| age | 3 numbers |  |
| pay | 3 numbers |  |
| race | 6 numbers |  |
| hispanic | [no, yes] |  |
| school | 4 numbers, only people of 30 or older |  |
| sex | [male, female] |  |
| firmAge | 5 numbers |  |
| firmSize | 5 numbers |  |

Gaps:
- Same limits as flows. Jobs of large employers with many places pile up at one address (city hall, hospitals, head offices).

### workers

Workers by block of their home (LODES 8, 2024).

5,124 rows, key `block`; 2 outside. Made 2026-12-24.

Sources: [LODES 8, ca_rac_S000_JT00_2024.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/rac/ca_rac_S000_JT00_2024.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24); [LODES 8, ca_xwalk.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/ca_xwalk.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| block | home block |  |
| x | metres east |  |
| z | metres south |  |
| n | jobs held |  |
| sector | 20 numbers as in jobs |  |
| age | 3 numbers |  |
| pay | 3 numbers |  |
| race | 6 numbers |  |
| hispanic | [no, yes] |  |
| school | 4 numbers |  |
| sex | [male, female] |  |

Gaps:
- Same limits as flows.

### flows

Home block to work block for everybody who lives or works in the city (LODES 8, 2024).

842,226 rows, key `id`; 253 outside. Made 2026-12-24.

Sources: [LODES 8, ca_od_main_JT00_2024.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/od/ca_od_main_JT00_2024.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24); [LODES 8, ca_od_aux_JT00_2024.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/od/ca_od_aux_JT00_2024.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24); [LODES 8, ca_xwalk.csv.gz](https://lehd.ces.census.gov/data/lodes/LODES8/ca/ca_xwalk.csv.gz) (public domain (work of the United States government), changed 2026-10-14, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | home > work |  |
| home | home block |  |
| work | work block |  |
| n | jobs |  |
| age | [29 or younger, 30 to 54, 55 or older] |  |
| pay | [1,250 dollars a month or less, up to 3,333, more] |  |
| field | [goods, trade and transport, other services] |  |
| x | home, metres east (also outside the map) | 99 % |
| z | home, metres south | 99 % |
| workX | work place |  |
| workZ | work place |  |
| homeTown | town of the home, or "another state" |  |
| homeCounty | county number, 075 is San Francisco | 99 % |
| workTown | town of the work place |  |
| workCounty | county number |  |

Gaps:
- A person with two jobs counts twice. Self-employed people are not in it (10 in 100 working residents by the census).
- The work block is where the employer files the job: people of a firm with many places, home workers and building crews are put at an address where they may never be.
- Home blocks are partly synthetic, to protect people. Sums over tracts are good.
- By sheet: everybody who lives there, and those from outside the city who work there; add reach: true for people of other sheets who work there.

### diaries

Days of real people, minute by minute: what they did, where and with whom.

22,363 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [American Time Use Survey 2023, Bureau of Labor Statistics](https://www.bls.gov/tus/data/datafiles-2023.htm) (public domain (work of the United States government), fetched 2026-12-24); [American Time Use Survey 2024, Bureau of Labor Statistics](https://www.bls.gov/tus/data/datafiles-2024.htm) (public domain (work of the United States government), fetched 2026-12-24); [American Time Use Survey 2025, Bureau of Labor Statistics](https://www.bls.gov/tus/data/datafiles-2025.htm) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | year and a running number |  |
| weight | person-days it stands for; always weigh with it |  |
| year | year |  |
| month | month |  |
| day | weekday, saturday, sunday |  |
| dayOfWeek | 1 Monday to 7 Sunday |  |
| holiday | true | 1 % |
| age | years, 15 and older (80 means 80 to 84, 85 means older) |  |
| sex | m, f |  |
| work | full time, part time, looks for work, none |  |
| hours | hours of work in a usual week | 53 % |
| job | group of occupations | 57 % |
| trade | industry | 57 % |
| pay | dollars a week from the main job | 50 % |
| student | high school, college | 5 % |
| partner | true if a partner lives with them |  |
| partnerWorks | true if the partner works | 57 % |
| children | own children under 18 in the household |  |
| youngest | age of the youngest child in the household | 27 % |
| household | persons |  |
| income | bracket, about('diaries').codes.income |  |
| owns | true if they own their home |  |
| metro | true in a metropolitan area |  |
| state | number of the state, 6 is California |  |
| bay | true in the area of San Francisco, Oakland, Berkeley | 1 % |
| acts | [[start in minutes after midnight (the day begins at 240 = 4:00 and ends at 1680), activity, place, with whom as sum of 1, 2, 4 ...]]; codes in about('diaries').codes |  |

Gaps:
- The whole country; only 286 of 22,363 days are from around San Francisco. Pick persons that fit (metro, job, children), weigh them.
- One person of a household and one day each, nobody under 15.
- Ways are activities 18....; the place code tells the vehicle.

### travel

All ways of people on one day: when, why, how, how far.

5,556 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [National Household Travel Survey 2017, Federal Highway Administration: households in the San Francisco, Oakland, Hayward area](https://nhts.ornl.gov/) (public domain (work of the United States government), fetched 2026-12-24); [National Household Travel Survey 2022: big cities with rail on the Pacific coast](https://nhts.ornl.gov/) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | year and a running number |  |
| survey | 2017 (area of San Francisco, Oakland, Hayward) or 2022 (big cities with rail on the Pacific coast) |  |
| weight | persons it stands for; do not mix the two surveys |  |
| day | weekday, saturday, sunday |  |
| age | years |  |
| sex | m, f |  |
| works | true |  |
| drives | true |  |
| household | persons |  |
| vehicles | cars in the household |  |
| drivers | drivers in the household |  |
| income | bracket, about('travel').codes | 97 % |
| owns | true if they own the home | 94 % |
| density | persons per square mile around the home, in steps; 30000 and 17000 are like San Francisco | 84 % |
| commute | minutes to work | 38 % |
| commuteMiles | miles to work | 38 % |
| fromHome | days a month worked at home | 12 % |
| trips | [[start, end in minutes after midnight, why from, why to, how, miles, persons on the way]]; codes in about('travel').codes, each survey its own |  |

Gaps:
- 2017 is before the pandemic: more commuting, fewer days at home. 2022 is small and has no city.
- Codes of why and how differ between the two years.

### decisions

The city's own survey: ways of residents on two days, and of visitors from the Bay Area.

1,597 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [SFMTA Travel Decision Survey 2019](https://data.sf.gov/d/qmdj-wtj2) (Open Data Commons Public Domain Dedication and License, fetched 2026-12-24); [SFMTA Travel Decision Survey 2021](https://data.sf.gov/d/b7eg-vqw2) (Open Data Commons Public Domain Dedication and License, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | year and number |  |
| survey | 2019 or 2021 |  |
| weight | by age |  |
| lives | county |  |
| zip | zip code of the home | 99 % |
| workZip | zip code of the work | 68 % |
| workWhere | does not work, at home, changes | 29 % |
| age | years | 97 % |
| car | own, may use one, yes, no | 99 % |
| parksAtHome | where the car stands at home (2021) | 41 % |
| parksAtWork | where it stands at work (2021) | 24 % |
| uber | how often (2019) | 52 % |
| sharedBike | how often (2019) | 52 % |
| taxi | how often (2019) | 52 % |
| income | bracket (2021) | 38 % |
| household | persons (2021) | 45 % |
| trips | [[day 1 or 2, why, how]] in their order; for visitors the ways into, in and out of the city on two kinds of visit |  |
| times | visitors: how many days a month they make visit 1 and visit 2 | 43 % |
| monthly | days a month in the city (visitors) | 43 % |

Gaps:
- Only 432 residents in 2019 and 469 in 2021 (in the middle of the pandemic): good for shares of the whole city, not for neighborhoods.
- No times of day and no lengths.

### businesses

Open businesses registered in the city: trade name, address, kind.

104,330 rows, key `id`; 710 outside, 1,244 unplaced. Made 2026-12-24.

Sources: [Registered Business Locations - San Francisco](https://data.sf.gov/d/g8m3-pdis) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [Industry classification 2022](https://www.census.gov/naics/2022NAICS/2-6%20digit_2022_Codes.xlsx) (public domain (work of the United States government), changed 2026-07-13, fetched 2026-12-24); [Industry classification 2017](https://www.census.gov/naics/2017NAICS/2-6%20digit_2017_Codes.xlsx) (public domain (work of the United States government), changed 2026-07-13, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| name | trade name; null when it is, or could be, the name of a person | 29 % |
| hidden | true if the name was held back: the business is real, only its name is not told | 70 % |
| x | metres east | 98 % |
| z | metres south | 98 % |
| number | house number | 99 % |
| street | street |  |
| unit | suite, floor or flat | 34 % |
| zip | post code |  |
| naics | industry code the owner chose (2 to 6 digits) | 79 % |
| kind | the code in words | 77 % |
| size | size of a restaurant or food shop by its health permit | 4 % |
| has | what permits say: bar, live music, open after 2 am, parklet, hotel, petrol pumps ... | 8 % |
| front | true for trades with a sign on the street (shops, food, hotels, hairdressers, repair, banks) | 18 % |
| home | true if the house has homes and no commercial floor: a business run from home or only a postal address | 40 % |
| since | month the business began |  |
| here | month it began at this place |  |
| building | key of the house | 96 % |
| lot | lot | 96 % |
| corridor | shopping street | 12 % |
| hood | neighborhood | 98 % |

Gaps:
- Owners' names are never fetched. The portal itself compares trade name and owner and sends only the result. Without a sign on the street a name stays only if all its words are ordinary, if it is the address of the house, or if a firm has it at three addresses. On a sign word lists judge, and what they cannot tell stays only if somebody has read it (tools/data/names.mjs, names-read.txt). So seven names in ten are held back, most of them of firms and people nobody sees from the street.
- The kind is chosen by the owner and missing for one business in five.
- Many firms are registered at a home or a post box, and closed ones stay open on paper for a while. For shops that are surely there take shops or kitchens.
- No number of staff and no opening hours: jobs by block are in jobs, hours in shops.

### shops

Shops, restaurants, offices, hotels, churches ...: every place with a use on the open map, with hours.

13,640 rows, key `id`; 178 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | n, w or r and the number in OpenStreetMap |  |
| name | name; null when it is, or could be, the name of a person | 93 % |
| hidden | true if the name was held back: the shop is real, only its name is not told | 2 % |
| group | shop, amenity, tourism, office, craft, healthcare, leisure, club ... |  |
| kind | bakery, restaurant, hotel ... (about('shops').kinds) |  |
| what | cuisine, sport, faith, speciality | 27 % |
| hours | list of [day 1 to 7, opens, closes] in hours; 26 is 2 am of the next day | 29 % |
| hoursText | hours as written on the map | 30 % |
| x | metres east |  |
| z | metres south |  |
| number | house number | 71 % |
| street | street | 71 % |
| unit | suite | 3 % |
| level | floor, 0 is the ground floor | 17 % |
| area | m² of its outline, if drawn | 18 % |
| seats | seats | never |
| capacity | guests, pupils ... | under 1 % |
| rooms | rooms of a hotel | under 1 % |
| beds | beds | under 1 % |
| outside | true if there are tables outside | 6 % |
| takeaway | yes, no, only | 4 % |
| drive | true with a drive-through | 1 % |
| wheelchair | yes, limited, no | 19 % |
| since | year it opened | 1 % |
| building | key of the house it lies in | 90 % |
| lot | lot | 89 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 43 % |
| shape | outline, if it is not a house | 5 % |

Gaps:
- Mapped by volunteers: well kept in shopping streets, thin elsewhere. Two places in five have hours.
- A name on a sign is held back when it is the full name of a person, or could be one and nobody has read it yet (about('shops').namesHeldBack). Signs with only a first or only a family name stay.
- Nobody promises that a shop is still there: compare kitchens (visited by the city) and businesses (registered).

### kitchens

Restaurants, bars, food shops and canteens the health department visited since 2024.

8,885 rows, key `id`; 67 unplaced, 22 outside. Made 2026-12-24.

Sources: [Health Inspection Scores (2024-Present)](https://data.sf.gov/d/tvy3-wexg) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| name | name, null if held back | 99 % |
| kind | restaurant, bar, bar with kitchen, bakery, take-away, canteen, school kitchen, food shop ... |  |
| size | size of a restaurant or food shop | 63 % |
| x | metres east | 99 % |
| z | metres south | 99 % |
| number | house number | 95 % |
| street | street | 88 % |
| unit | floor or suite | 4 % |
| seen | month of the newest visit |  |
| closed | true if closed at that visit | under 1 % |
| building | key of the house | 91 % |
| lot | lot | 93 % |

Gaps:
- The best proof that a place was open: somebody was inside. Places visited early in 2024 and not since may be gone.

### nightlife

Permits for music, dancing and late hours.

742 rows, key `id`; 6 unplaced. Made 2026-12-24.

Sources: [Active Entertainment Permits](https://data.sf.gov/d/86e8-rfem) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | permit |  |
| name | name, null if held back | 99 % |
| has | entertainment, live music, open after 2 am, billiards, arcade games |  |
| x | metres east | 99 % |
| z | metres south | 99 % |
| number | house number | 99 % |
| street | street | 95 % |
| building | key of the house | 97 % |
| lot | lot | 98 % |

Gaps:
- A permit says what a place may do, not on which evenings it does it.

### foodtrucks

Where food trucks and carts stand, and when.

221 rows, key `id`. Made 2026-12-24.

Sources: [Mobile Food Facility Permit](https://data.sf.gov/d/rqzj-sfat) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [Mobile Food Schedule](https://data.sf.gov/d/jjew-r69b) (Open Data Commons Public Domain Dedication and License, changed 2026-12-20, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| truck | which truck (number of our own) |  |
| kind | truck or cart |  |
| food | what it sells | 99 % |
| x | metres east |  |
| z | metres south |  |
| hours | list of [day 1 to 7, from hour, to hour] the permit allows |  |
| stops | list of [from, to] when it only stops for minutes | 51 % |

Gaps:
- A permit allows more than what happens: a truck stands at one of its places at a time.

### schools

Schools with grades, pupils and teachers.

234 rows, key `id`; 2 unplaced. Made 2026-12-24.

Sources: [Schools](https://data.sf.gov/d/7e7j-59qk) (Open Data Commons Public Domain Dedication and License, changed 2026-02-06, fetched 2026-12-24); [Census Day enrollment 2025-26, California Department of Education](https://www3.cde.ca.gov/demo-downloads/census/cdenroll2526.txt) (public record of the California Department of Education, free to use, changed 2026-04-07, fetched 2026-12-24); [Common Core of Data 2023-24 (teachers), through the Education Data Portal](https://educationdata.urban.org/api/v1/schools/ccd/directory/2023/?fips=6) (Open Data Commons Attribution License; the figures themselves are public domain (National Center for Education Statistics), fetched 2026-12-24); [Private School Universe Survey 2023-24](https://nces.ed.gov/surveys/pss/zip/pss2324_pu_csv.zip) (public domain (work of the United States government), changed 2026-09-04, fetched 2026-12-24); [Private School Universe Survey 2021-22](https://nces.ed.gov/surveys/pss/zip/pss2122_pu_csv.zip) (public domain (work of the United States government), changed 2023-11-02, fetched 2026-12-24); [Private School Universe Survey 2019-20](https://nces.ed.gov/surveys/pss/zip/pss1920_pu_csv.zip) (public domain (work of the United States government), changed 2022-02-04, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | state number |  |
| name | name |  |
| public | true or false |  |
| charter | true | 5 % |
| kind | elementary, middle, high ... |  |
| program | special program | 54 % |
| x | metres east | 99 % |
| z | metres south | 99 % |
| number | house number | 99 % |
| street | street | 93 % |
| low | lowest grade, 0 is kindergarten, -1 before that |  |
| high | highest grade |  |
| pupils | number of pupils | 89 % |
| grades | pupils by grade for public schools: transitional kindergarten, kindergarten, grades 1 to 12 | 48 % |
| teachers | full-time places | 89 % |
| year | school year of the number of pupils | 89 % |
| building | key of the house | 97 % |
| lot | lot | 98 % |
| since | month it opened |  |
| hood | neighborhood | 99 % |

Gaps:
- Private schools answer the federal survey or not; the newest answer of three rounds is taken, and schools that never answered have null (about('schools').missing, among them big ones). The state's own list of private schools was not fetched, because its site asks automated visitors for a captcha.
- Preschools run by the school district have no pupils here; their licensed places are in care.
- Five Keys, a school for adults and prisoners (two rows, 3,487 pupils), teaches all over the state.
- No bell times.

### colleges

Colleges and universities with their students.

18 rows, key `id`. Made 2026-12-24.

Sources: [IPEDS institutions 2024](https://nces.ed.gov/ipeds/datacenter/data/HD2024.zip) (public domain (work of the United States government), changed 2025-09-21, fetched 2026-12-24); [IPEDS fall enrollment 2023](https://nces.ed.gov/ipeds/datacenter/data/EF2023A.zip) (public domain (work of the United States government), changed 2024-12-06, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | federal number |  |
| name | name |  |
| x | metres east |  |
| z | metres south |  |
| number | house number |  |
| street | street |  |
| kind | public or private |  |
| years | 4, 2 or less |  |
| students | students in fall 2023, also those who study from afar | 88 % |
| building | key of the house |  |
| lot | lot |  |

Gaps:
- One address for a whole college; its other houses are in lots (culture) and outlines.

### care

Licensed child care centers, homes for the elderly, day care for adults, with places.

437 rows, key `id`. Made 2026-12-24.

Sources: [Community Care Licensing Facilities, California Department of Social Services](https://services.arcgis.com/XLPEppdz2H9dOiqp/arcgis/rest/services/CDSS_CCL_Facilities/FeatureServer/0/query) (Creative Commons Attribution, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | licence |  |
| name | name; null when it is, or could be, the name of a person |  |
| kind | infants, preschool, school children, home for the elderly ... |  |
| places | how many they may take |  |
| x | metres east |  |
| z | metres south |  |
| number | house number | 97 % |
| street | street |  |
| building | key of the house | 97 % |
| lot | lot | 99 % |

Gaps:
- Child care in private homes is not in the state's map service. Foster homes, shelters and care homes for the ill are left out on purpose.
- One center can have two or three licences at the same address, for infants, preschool and school children.

### parks

Parks, playgrounds, squares, community gardens.

253 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Recreation and Parks Properties](https://data.sf.gov/d/gtr9-ntp6) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| name | name |  |
| kind | park or playground, mini park, regional park, community garden, civic plaza or square ... |  |
| x | metres east |  |
| z | metres south |  |
| area | m² |  |
| owner | who owns it |  |
| address | address | 86 % |
| shape | outline |  |

Gaps:
- Only what the park department runs. The Presidio, Fort Mason, Ocean Beach and other land of the nation or the state are in nature.
- No opening hours (most parks: 5 am to midnight by city law).

### grounds

What parks consist of: courts, fields, play areas, buildings, lawns.

2,477 rows, key `id`; by sheet it also gives what comes in from the neighbours; 7 outside. Made 2026-12-24.

Sources: [Recreation and Parks Facilities](https://data.sf.gov/d/ib5c-xgwu) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| name | name |  |
| kind | tennis court, basketball court, children's play area, landscaped area, restroom ... (about('grounds').kinds) | 99 % |
| park | park |  |
| parkId | id in parks |  |
| x | metres east |  |
| z | metres south |  |
| area | m² |  |
| shape | outline |  |

### comforts

Public toilets and drinking water.

492 rows, key `id`. Made 2026-12-24.

Sources: [San Francisco Public Bathrooms and Water Fountains](https://data.sf.gov/d/wfq4-upmv) (Open Data Commons Public Domain Dedication and License, changed 2026-12-01, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | toilet, drinking water, closed |  |
| name | name |  |
| x | metres east |  |
| z | metres south |  |
| open | to all, or at some hours | 99 % |
| water | true: drinking fountain | 55 % |
| bottles | true: fills bottles | 20 % |
| dogs | true: for dogs | 3 % |
| run | who runs it |  |

Gaps:
- Hours are not given.

### hoods

Outlines of neighborhoods, quarters and school areas.

216 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [Analysis Neighborhoods](https://data.sf.gov/d/j2bu-swwd) (Open Data Commons Public Domain Dedication and License, changed 2023-10-17, fetched 2026-12-24); [SF Find Neighborhoods](https://data.sf.gov/d/gfpk-269f) (Public Domain U.S. Government, changed 2023-10-17, fetched 2026-12-24); [SFUSD School Attendance Areas (2024-2025)](https://data.sf.gov/d/e6tr-sxwg) (no licence stated, changed 2023-08-22, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | kind and name |  |
| kind | neighborhood (41, the city uses them for statistics), quarter (117, finer names), school area (58) |  |
| name | name |  |
| x | metres east |  |
| z | metres south |  |
| area | m² |  |
| shape | outline |  |

Gaps:
- One file for the whole city: load('hoods') without a sheet.

### nature

Parks, lawns, woods, water, beaches, sports fields, trees.

21,762 rows, key `id`; by sheet it also gives what comes in from the neighbours; 201 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| group | natural, leisure, landuse, golf, landcover, playground, waterway, place |  |
| kind | park, wood, beach, grass, pitch, tree ... |  |
| what | sport or species | 21 % |
| name | name | 6 % |
| x | metres east |  |
| z | metres south |  |
| area | m² | 42 % |
| height | metres | 1 % |
| surface | surface | 3 % |
| leaves | broadleaved, needleleaved | 13 % |
| sheds | evergreen, deciduous | 10 % |
| access | who may enter | 2 % |
| hours | hours as written | under 1 % |
| hoops | basketball hoops | 1 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 17 % |
| shape | outline | 42 % |
| line | line | 3 % |

Gaps:
- Street trees are far better in the city's tree list (fetched by the first area).

### streets

Street segments between two crossings.

16,378 rows, key `cnn`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Streets – Active and Retired](https://data.sf.gov/d/3psu-pn9h) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [Speed Limits per Street Segment](https://data.sf.gov/d/3t7b-gebn) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24); [On-Street Parking Census](https://data.sf.gov/d/9ivs-nf5y) (Open Data Commons Public Domain Dedication and License, changed 2024-06-17, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| cnn | number of the segment, used by curbs, sweeping, limits, meters |  |
| name | street |  |
| x | metres east |  |
| z | metres south |  |
| length | metres |  |
| class | freeway, major street, arterial, collector, residential, ramp, other |  |
| kind | street, private, park road, for walkers, Presidio, unbuilt, only on paper ... |  |
| way | both; along or against the direction of the line for one-way streets |  |
| speed | posted limit in km/h; null where none is posted, then 40 (25 miles) holds by law | 22 % |
| school | limit in a school zone, km/h | 5 % |
| from | street at its beginning | 97 % |
| to | street at its end | 96 % |
| a | number of the crossing at the beginning |  |
| b | number of the crossing at the end |  |
| left | lowest and highest house number on the left | 87 % |
| right | the same on the right | 87 % |
| city | true if the city maintains it |  |
| counted | parking spaces on both sides, counted by hand | 85 % |
| countedIn | year of the count | 85 % |
| hood | neighborhood as brokers name it |  |
| line | centre line |  |

Gaps:
- The line is where the surveyors drew the middle of the street, not the middle of the roadway.
- No number of lanes (see roads).

### roads

Roads, lanes, footways, steps, crossings.

87,153 rows, key `id`; by sheet it also gives what comes in from the neighbours; 952 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | residential, tertiary, footway, steps, path, cycleway, service, pedestrian ... |  |
| use | sidewalk, crossing, alley, driveway, parking_aisle ... | 58 % |
| name | name | 19 % |
| x | metres east |  |
| z | metres south |  |
| length | metres | 99 % |
| lanes | lanes in all | 11 % |
| forward | lanes along the line | 2 % |
| backward | lanes against it | 2 % |
| turns | arrows on the lanes, from left to right | 1 % |
| turnsForward | the same along the line | under 1 % |
| turnsBackward | the same against it | under 1 % |
| way | along, against: one-way | 10 % |
| speed | km/h | 7 % |
| width | metres | under 1 % |
| surface | surface | 55 % |
| sidewalk | [left, right] | 11 % |
| cycleway | [left, right] | 7 % |
| parking | [left, right] | 3 % |
| access | who may use it | 4 % |
| foot | on foot | 4 % |
| bicycle | by bicycle | 4 % |
| crossing | markings of a crossing | 19 % |
| signals | true with a signal | 10 % |
| island | true with an island | 4 % |
| kerb | lowered, raised, flush | under 1 % |
| steps | number of steps | under 1 % |
| handrail | true | 1 % |
| incline | up, down or percent | 2 % |
| lit | true | 19 % |
| bridge | kind of bridge | under 1 % |
| tunnel | kind of tunnel | under 1 % |
| covered | true | 1 % |
| layer | above (1) or below (-1) others | 1 % |
| level | floor | under 1 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 14 % |
| line | middle of the way | 99 % |
| shape | outline of a square | under 1 % |

Gaps:
- Widths are rare: take curblines.
- Second names that a street carries in honour of somebody are left out; its real name stays.

### bridges

Road bridges: year, material, spans, widths, clearances.

145 rows, key `id`. Made 2026-12-24.

Sources: [National Bridge Inventory, as handed on by the National Transportation Atlas (state of 20 June 2025)](https://services.arcgis.com/xOi1kZaI0eWDREZv/arcgis/rest/services/NTAD_National_Bridge_Inventory/FeatureServer/0) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of the structure; 34 stands for San Francisco, 27 0052 is the Golden Gate Bridge, which the inventory counts to Marin County |  |
| x | metres east |  |
| z | metres south |  |
| carries | road on it, as the inventory writes it |  |
| over | what it crosses |  |
| at | district, county, route and mile |  |
| built | year |  |
| rebuilt | year of the last great rebuilding | 17 % |
| material | of the main spans |  |
| design | of the main spans: box girder, beams, slab, suspension ... |  |
| approachMaterial | the same for the spans that lead to it | 12 % |
| approachDesign | the same | 13 % |
| spans | number of main spans |  |
| approachSpans | number of spans that lead to it | 13 % |
| longest | longest span, metres |  |
| length | whole length, metres |  |
| deckWidth | from edge to edge, metres |  |
| roadWidth | between the curbs or barriers, metres |  |
| walkLeft | width of the sidewalk, metres | 52 % |
| walkRight | the same on the right | 51 % |
| lanes | lanes on it |  |
| lanesUnder | lanes under it | 72 % |
| median | open, closed, with a barrier | 29 % |
| skew | degrees between the piers and a right angle | 74 % |
| flared | true if its width changes | 34 % |
| clearOver | smallest height over the deck, metres; null: nothing above | 22 % |
| clearUnder | smallest height under it, metres | 75 % |
| clearFrom | measured from: road, railway | 75 % |
| on | what runs on it |  |
| under | what runs under it |  |
| deck | kind of deck | 98 % |
| surface | what one drives on | 99 % |
| owner | state, city and county, toll authority ... |  |
| vehicles | vehicles on an average day |  |
| vehiclesYear | year of that number |  |
| trucks | trucks in 100 vehicles | 99 % |
| condition | [deck, beams, piers] from 0 to 9 (new) |  |
| off | metres to the nearest bridge on the open map |  |

Gaps:
- 145 structures of 20 feet (6.1 m) or more that carry a public road. Bridges only for walkers are missing. A viaduct is one row, however long.
- One point for each, somewhere on it; off says how far the nearest mapped bridge is.
- The file of the Highway Administration itself answered with an error on 24 December 2026; this is the copy in the National Transportation Atlas of June 2025.

### rails

Rails, platforms and stops.

9,961 rows, key `id`; by sheet it also gives what comes in from the neighbours; 57 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | cable_car, light_rail, tram, subway, rail, platform, stop_position, station, subway_entrance, switch, buffer_stop ... |  |
| serves | which vehicles | 82 % |
| name | name | 83 % |
| ref | number | 15 % |
| x | metres east |  |
| z | metres south |  |
| use | yard, siding, crossover, main | 4 % |
| gauge | mm between the rails | 8 % |
| wires | true with a wire above | 8 % |
| speed | km/h | 2 % |
| bridge | true | under 1 % |
| tunnel | true | 1 % |
| layer | above or below others | 2 % |
| level | floor | 2 % |
| shelter | true with a roof | 22 % |
| bench | true | 19 % |
| lit | true | 14 % |
| bin | true | 17 % |
| kerb | height of a platform, metres | 1 % |
| wheelchair | yes, limited, no | 17 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 92 % |
| line | line of the rail | 8 % |
| shape | outline of a platform | 4 % |

Gaps:
- Hours and frequencies are in lines and stops.

### crossings

Signals, stop signs and school crossing guards.

12,838 rows, key `id`; 5 unplaced. Made 2026-12-24.

Sources: [Traffic Signals](https://data.sf.gov/d/ybh5-27n2) (Open Data Commons Public Domain Dedication and License, changed 2024-05-31, fetched 2026-12-24); [Stop Signs](https://data.sf.gov/d/4542-gpa3) (Open Data Commons Public Domain Dedication and License, changed 2026-10-21, fetched 2026-12-24); [Crossing Guard Intersections](https://data.sf.gov/d/ujya-ewdj) (Open Data Commons Public Domain Dedication and License, changed 2024-01-18, fetched 2026-12-24); [Street Signs](https://data.sf.gov/d/m48z-6ji4) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24); [Signals for bicycles (state of 2026)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Bike_Signal_Inventory_Final/FeatureServer) (no licence stated; public map layer of a city department, changed 2026-06-04, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | signal, signal for walkers, flashing light, stop sign, school crossing guard, planned ... |  |
| x | metres east |  |
| z | metres south |  |
| node | number of the crossing (a and b in streets) | 99 % |
| streets | streets that meet |  |
| walk | signals for walkers: all, some, none | 9 % |
| button | true if walkers must push a button | 2 % |
| sound | true if it sounds for the blind | 4 % |
| facing | stop sign: direction in which the traffic it stops drives | 84 % |
| side | stop sign: corner of the crossing | 78 % |
| guards | number of guards | 1 % |
| school | school they stand for | 1 % |
| arms | signal: proven mast arms, each [corner or side where the post stands, direction in which the traffic drives that sees it] | 3 % |
| posts | signal: corners with a proven signal post | 7 % |
| bikes | signal: directions with a signal for bicycles | under 1 % |

Gaps:
- No list tells which signals hang on arms. The 441 signals with arms are known by the signs that hang on the same arm; an arm without a sign is missing here. Proven for 4 in 100 directions with one lane, 21 with two and 30 with three or more; by the kind of street for 53 of US 101, 31 of primary, 24 of secondary, 11 of tertiary and 2 of residential streets. Without proof take posts at the corners.
- Signals have the place of the crossing, not of the poles. Stop signs are drawn some metres off as well: use the crossing, the corner and the direction, not the point.
- The list of signals is of May 2024.

### buslanes

Lanes for buses only.

120 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Transit Only Lanes](https://data.sf.gov/d/tzh6-6j82) (Open Data Commons Public Domain Dedication and License, changed 2024-01-18, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| street | street | 68 % |
| from | street at one end | 68 % |
| to | street at the other | 68 % |
| state | there, built, planned |  |
| way | direction | 65 % |
| hours | [days 1 to 7, from hour, to hour] | 66 % |
| red | true if the lane is painted red | 20 % |
| taxis | true if taxis may use it | 47 % |
| x | metres east |  |
| z | metres south |  |
| line | along the street |  |

Gaps:
- State of January 2024.

### curbs

Every piece of curb and what may stand there.

355,787 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Digital Curb - Curb Zones & All Policies](https://data.sf.gov/d/wntw-x37e) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of our own |  |
| block | the side of the block it belongs to (id in curblines) | 98 % |
| cnn | number of the street segment (streets) | 97 % |
| side | L or R of the street segment, seen in its direction | 97 % |
| x | metres east |  |
| z | metres south |  |
| from | metres from the beginning of the side of the block |  |
| to | metres to its end |  |
| length | length in metres |  |
| kind | parking, driveway, crosswalk, curb ramp, bus stop, no parking, no stopping, passenger loading, goods loading, loading, truck loading, trucks, taxi stand, shuttle stop, tour buses, shared bicycles, shared cars, motorcycles, bicycles, disabled parking, special permit, parklet |  |
| paint | colour such a piece gets in this city: red, white, yellow, blue, green. Worked out from the kind, not seen on the spot | 26 % |
| spaces | parking spaces by the map, where cars may stand at some time of the day |  |
| cars | cars that stand there in practice, worked out from the length; also on the short pieces between driveways, which the map counts as no space |  |
| rules | list of [days, from hour, to hour, what (park, load, no parking, no stopping, cleaning), for whom (null: everybody), longest stay in minutes, dollars an hour], the strongest first; days 1 to 7, 1 is Monday; null for driveways, crosswalks and the like | 57 % |
| line | the curb itself |  |

Gaps:
- Lies on the real curbs without a shift: within 0.1 m at nearly all of 14 places measured against the laser scan.
- Ordinary street cleaning is in sweeping, not in the rules here.
- The curb round the corners between crosswalks and some alleys, private streets and parks are missing.
- About one pair of neighbours in 40 overlaps or leaves a gap of more than 0.3 m.

### curblines

One side of a block: its curb in one line and how many cars stand along it.

24,633 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Digital Curb - Curb Zones & All Policies](https://data.sf.gov/d/wntw-x37e) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | side of the block (block in curbs) |  |
| cnn | street segment | 97 % |
| side | L or R of it | 97 % |
| street | name | 97 % |
| x | metres east |  |
| z | metres south |  |
| length | metres |  |
| spaces | parking spaces by the map |  |
| cars | cars that stand there in practice, worked out from the lengths |  |
| driveways | number of driveways |  |
| line | the curb, or a list of lines where an alley cuts it |  |

Gaps:
- The number counted by hand between 2010 and 2014 is in streets, for both sides together.

### sweeping

Street cleaning: when each side of a block must be empty.

37,878 rows, key `id`; by sheet it also gives what comes in from the neighbours; 22 unplaced. Made 2026-12-24.

Sources: [Street Sweeping Schedule](https://data.sf.gov/d/yhqp-riqs) (Open Data Commons Public Domain Dedication and License, changed 2026-05-14, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| cnn | street segment |  |
| side | L or R of it |  |
| faces | side in words | 97 % |
| street | street |  |
| day | 1 to 7, 1 is Monday; 0 for holidays |  |
| from | hour |  |
| to | hour |  |
| weeks | weeks of the month, such as 13 for the first and third |  |
| holidays | true if also on holidays | 7 % |
| x | metres east | 99 % |
| z | metres south | 99 % |

Gaps:
- x and z are the middle of the street segment; take the line from streets or curblines.

### limits

Permit areas, time limits and other parking rules along the curb.

7,778 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Parking regulations (except non-metered color curb)](https://data.sf.gov/d/hi6h-neyh) (Open Data Commons Public Domain Dedication and License, changed 2026-06-13, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | time limit, no big vehicles, pay or permit, no parking ... |  |
| days | days 1 to 7 | 96 % |
| from | hour | 98 % |
| to | hour | 98 % |
| hours | longest stay in hours | 89 % |
| areas | permit areas whose residents are free of it, such as "S C" | 83 % |
| exempt | who is free of the rule | 90 % |
| agency | whose vehicles may stand | 1 % |
| x | metres east |  |
| z | metres south |  |
| line | along the curb, drawn on the street map |  |

Gaps:
- The same rules, cut to pieces of curb, are in curbs and newer there. This set tells the permit area of a street.

### meters

Parking meters with hours and prices.

33,824 rows, key `id`. Made 2026-12-24.

Sources: [Parking Meters](https://data.sf.gov/d/8vzz-qzz9) (Open Data Commons Public Domain Dedication and License, changed 2026-12-12, fetched 2026-12-24); [Meter Policies](https://data.sf.gov/d/qq7v-hds4) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number on the post |  |
| state | works, off for now, pay station, planned |  |
| kind | for whom, by the colour of its cap: cars, goods, motorcycles ... |  |
| many | true if one machine serves many spaces | 21 % |
| lot | true if it stands on a parking lot | 2 % |
| x | metres east |  |
| z | metres south |  |
| number | house number nearby | 99 % |
| street | street |  |
| cnn | street segment | 99 % |
| station | pay station it belongs to | 21 % |
| hours | list of [days, from hour, to hour, what (pay, pay ahead, pay for other use, no stopping), dollars an hour, longest stay in minutes] | 76 % |

Gaps:
- One row in three has no hours: machines that are off, planned, or stand at the port.
- The points lie on the curb line itself; the post stands a little behind it.

### garages

Garages and parking lots with their spaces.

1,410 rows, key `id`; 11 unplaced. Made 2026-12-24.

Sources: [SFMTA Managed Off-street Parking](https://data.sf.gov/d/vqzx-t7c4) (Open Data Commons Public Domain Dedication and License, changed 2026-09-26, fetched 2026-12-24); [SFMTA - Off-Street Parking Locations (Lots and Parking Garages)](https://data.sf.gov/d/mizu-nf6z) (Open Data Commons Public Domain Dedication and License, changed 2018-10-01, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| name | name of a city garage | 4 % |
| kind | garage or lot | 97 % |
| use | public and paid, public and free, customers, permit holders, government | 99 % |
| owner | agency that owns it | 4 % |
| spaces | cars | 99 % |
| motorcycles | motorcycles | under 1 % |
| x | metres east | 99 % |
| z | metres south | 99 % |
| entrance | place of the main entrance | 3 % |
| lanes | lanes in and out | 1 % |
| number | house number | 97 % |
| street | street | 59 % |
| weekday | hours on Monday | 10 % |
| saturday | hours | 6 % |
| sunday | hours | 6 % |
| building | key of the house | 80 % |
| lot | lot | 82 % |
| seen | year it was seen |  |
| serves | kind of business it serves | 32 % |

Gaps:
- 58 are the city's own and of this year, 11 of them without a place (Music Concourse, Kezar, piers and lots of the port); the other 1,352 were counted around 2011 and some are gone. Garages of houses are not here.

### closures

Streets closed for events and tables in the coming days.

143 rows, key `id`; by sheet it also gives what comes in from the neighbours. Made 2026-12-24.

Sources: [Current and Upcoming Events based on Temporary Street Closures](https://data.sf.gov/d/v9cz-kk5i) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | event, or street given to tables |  |
| cnn | street segment |  |
| street | street |  |
| between | the two streets at its ends |  |
| from | beginning |  |
| to | end |  |
| closed | all lanes or some lanes | 99 % |
| x | metres east |  |
| z | metres south |  |
| line | centre line |  |

Gaps:
- Only those of about two weeks around the day of download (23 December 2026): examples, not a calendar.

### lights

Street lamps: post, lamp head, watts and light.

43,689 rows, key `id`. Made 2026-12-24.

Sources: [Street lights of the Public Utilities Commission (state of 2026)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/SFPUC_Streetlights/FeatureServer) (no licence stated; public map layer of a city department, changed 2026-10-24, fetched 2026-12-24); [Street lights of the Public Utilities Commission with their lamps (state of 2019)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Streetlights/FeatureServer) (no licence stated; public map layer of a city department, changed 2019-10-02, fetched 2026-12-24); [311 Cases](https://data.sf.gov/d/vw6y-z8j6) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of the lamp at the city's Public Utilities Commission; ours for the lamps of PG&E |  |
| sure | listed: the city lists this very lamp, right to about 0.3 m. near: worked out from reports of a broken lamp in front of a house, half of them within 5 m along the curb, nine in ten within 28 m. corner: reported at a crossing, which corner is a guess |  |
| owner | city or PG&E |  |
| x | metres east |  |
| z | metres south |  |
| use | lamp; lamp and overhead line (its post also holds the wires of buses and streetcars); lamp and signal |  |
| pole | steel, concrete, aluminium, wood, or metal where a report says no more | 94 % |
| form | standard (plain tapered), round, eight-sided, square, fluted, Path of Gold (Market Street), with a dragon (Chinatown), under a bridge, on a wall | 56 % |
| number | number painted on the post | 56 % |
| heads | its lamps, each [look, watts, light, where, maker's name]. Look: flat LED head on an arm, cobra head, teardrop, acorn, lantern on top, golden globe, dragon lantern ... Light: LED, sodium (orange), metal halide (white), mercury, induction, incandescent. Where: road, houses (over the sidewalk), top, or north, east, south, west | 54 % |
| behind | metres from the curb toward the houses; below 0 it stands in the road, on an island | 90 % |
| street | street | 99 % |
| cnn | street segment (streets) | 98 % |
| side | L or R of it | 89 % |
| reports | PG&E: how many reports speak of it | 43 % |
| last | PG&E: year of the last one | 43 % |

Gaps:
- No public list of PG&E's lamps exists. It owned about 19,000 of the city's 45,000 around 2013; those here are the ones that somebody once reported. Where a block with wooden poles has none, put a lamp on about every second pole, 35 m from pole to pole.
- Heads and watts are of 2019: lamps put up since then have none, and sodium lamps may have become LED.
- The look is read from the maker's name of the lamp; null where the name says nothing to us (Omega Series, Washington, Landscapeforms ...).
- Heights and arms are not in the list. about('lights').sizes has them as measured in the laser scan for each kind of post, about('lights').spacing the metres from one to the next on the same curb. The city's rules for new ones: 22, 25 or 30 feet high (6.7, 7.6, 9.1 m), 16 feet (4.9 m) over sidewalks; about 80 feet (24 m) apart; 24 inches from the face of the curb, 5 feet from the round of the corner; light of 3000 K only.
- 158 of the posts on Market Street got LED bulbs in 2023 and 2024; the list still has them with sodium.
- Lamps of parks, the port, the Presidio, Treasure Island and of private streets are missing.

### wires

Overhead wires of every street: buried, behind the houses or on poles.

15,682 rows, key `cnn`. Made 2026-12-24.

Sources: [Streets whose wires are under the ground (state of 2019)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Undergrounded_Streets/FeatureServer) (no licence stated; public map layer of a city department, changed 2019-10-02, fetched 2026-12-24); [Street Signs](https://data.sf.gov/d/m48z-6ji4) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| cnn | street segment (streets) |  |
| street | street |  |
| x | metres east |  |
| z | metres south |  |
| state | buried; behind the houses (poles stand in the back gardens); overhead (wooden poles along the curb) |  |
| sure | listed: in the city's list of 2019. seen: a wooden pole was reported, mapped or carries a sign, a line is drawn on the open map, or the laser scan sees wires. picture: looked at by hand in a street picture of 2016 to 2021. rule: by the kind of street, the age of the houses and the poles seen around; about('wires').rules has the table |  |
| chance | for those by rule: chance of poles in 100 | 27 % |
| doubt | true if something speaks against the state | under 1 % |
| trolley | wires over the roadway for trolleybus, streetcar or both | 13 % |
| wood | wooden poles with a lamp known on this block |  |
| metal | metal and concrete posts known on this block |  |
| poles | poles mapped in the open map or named by the list of signs |  |
| laser | share of its length with a thin line above 7 m in the laser scan; null where there is no grid yet | 4 % |
| lamps | lamps of the city on it |  |

Gaps:
- Which streets still have poles is in no list; the city only lists what was buried until 2019. 4,767 segments have poles that somebody saw; 4,318 are judged by a rule. It was made from 169 streets looked at in street pictures; of 15 others 12 were right. Expect 80 to 90 in 100.
- Wrong most often: main streets through old quarters that were buried without being listed (2nd Street, Guerrero Street), and industrial streets.
- Metal lamp posts do not mean buried wires: the city's own lamps often stand beside bare wooden poles, as on Geary Boulevard from 33rd Avenue on.
- The city spoke of about 470 miles (756 km) of streets with overhead wires in 2015; here they come to about('wires').kilometres, some 90 km more.
- Against the laser scan of six sheets: a wire runs along less than 5 % of the length on 71 in 100 listed streets, but on only 3 of 105 streets with known poles. Make laser grids of a sheet and run make.mjs wires again to know more there.
- The poles themselves are in no list. PG&E sets them at the curb, mostly where two lots meet, about 35 m apart on one side of the street (259 of 325 well mapped blocks have them on one side only).

### hydrants

Hydrants, cisterns and alarm boxes of the Fire Department.

12,608 rows, key `id`; 1 outside. Made 2026-12-24.

Sources: [Low-pressure hydrants (state of 2018)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Firefighting_ESF_4/FeatureServer) (no licence stated; public map layer of a city department, changed 2018-09-19, fetched 2026-12-24); [High-pressure hydrants (state of 2018)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Firefighting_ESF_4/FeatureServer) (no licence stated; public map layer of a city department, changed 2018-09-19, fetched 2026-12-24); [Cisterns under the streets (state of 2018)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Firefighting_ESF_4/FeatureServer) (no licence stated; public map layer of a city department, changed 2018-09-19, fetched 2026-12-24); [Fire alarm boxes (state of 2018)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Firefighting_ESF_4/FeatureServer) (no licence stated; public map layer of a city department, changed 2018-09-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | low pressure (drinking water, small), high pressure (the separate system for great fires, large), cistern (a tank under the crossing: a ring of red brick in the asphalt round a cover), alarm box (red, on a post) |  |
| sure | listed: right to about 0.4 m. curb: drawn up to 5 m from the curb and moved to it; along the curb half are right to 2.5 m. seen: place of the open map. crossing: known only by its crossing. drawn: no curb near, as the map has it |  |
| x | metres east |  |
| z | metres south |  |
| body | colour: white, yellow in the Presidio | 98 % |
| top | colour of the top of a high-pressure hydrant: blue, red, black | 12 % |
| topBy | noted: somebody wrote it down in the open map. rule: worked out from the ground height and the gates between the two pressure zones | 12 % |
| number | number | 95 % |
| drinking | true if it gives drinking water in an emergency (a blue drop on it) | under 1 % |
| state | works, out of service, given up, off |  |
| height | ground above the sea, metres | 12 % |
| street | street | 79 % |
| cnn | street segment; for a cistern or alarm box the number of the crossing | 97 % |

Gaps:
- State of 2018. The city has closed its newer map of low-pressure hydrants.
- No list has the colour of the tops. Below 45.5 m they are blue and above red, by the 150 feet and the eight gates in the old handbook of the Fire Department; along Van Ness Avenue red comes down to Francisco Street. Black, for the reservoir on Twin Peaks, is taken to begin above 125 m and west of Twin Peaks.
- Green tops near cisterns exist, but only two were noted: no rule.
- An alarm box stands on one of the corners of its crossing; which one is not told.

### furniture

Bicycle racks, litter bins, parklets, news racks, flower stands.

8,212 rows, key `id`; 4 outside. Made 2026-12-24.

Sources: [Bicycle Parking Racks](https://data.sf.gov/d/hn4j-6fx5) (Open Data Commons Public Domain Dedication and License, changed 2024-06-17, fetched 2026-12-24); [Trash Can Locations](https://data.sf.gov/d/5buk-jp7b) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [Parklet Permits](https://data.sf.gov/d/jczu-j2ku) (Open Data Commons Public Domain Dedication and License, changed 2026-12-23, fetched 2026-12-24); [News racks on pedestals (state of 2022)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/News%20Rack%20Locations/FeatureServer) (no licence stated; public map layer of a city department, changed 2022-09-29, fetched 2026-12-24); [Places of flower stands (state of 2026)](https://services.arcgis.com/Zs2aNLFN00jrS4gG/arcgis/rest/services/Flower_Stands_2026__Active_and_Inactive_Sites/FeatureServer) (no licence stated; public map layer of a city department, changed 2026-08-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | bicycle rack, litter bin, parklet, news rack, flower stand |  |
| x | metres east |  |
| z | metres south |  |
| by | 'address' if the place is only that of the house in front of it | 22 % |
| count | how many | 98 % |
| spaces | bicycles that fit | 67 % |
| where | sidewalk, roadway; corner for bins | 95 % |
| colour | colour of a bin | 6 % |
| type | metal or concrete bin; news rack: boxes one above the other x side by side, in one cabinet on a foot | 31 % |
| since | year | 65 % |
| street | street | 99 % |

Gaps:
- Racks and bins are not where they stand but near it, 1 to 10 m off: put them on the sidewalk in front of the house or at the corner. One rack in three has only an address.
- Parklets are only those with a permit that is new or renewed: 18. More of them are in shops (56) and curbs (16).

### fixtures

Things along streets and in parks: lamps, benches, signals, hydrants, poles, bins, post boxes, art.

73,834 rows, key `id`; 636 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| kind | bench, street lamp, traffic signals, crossing, fire hydrant, waste basket, bicycle parking, post box, artwork, surveillance ... (about('fixtures').kinds) |  |
| what | more about the kind | 39 % |
| name | name | 7 % |
| x | metres east |  |
| z | metres south |  |
| ref | number | 2 % |
| level | floor | 1 % |
| height | metres | under 1 % |
| direction | where it looks, degrees or words | 10 % |
| count | how many fit | 3 % |
| colour | colour | 2 % |
| material | material | 4 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 77 % |
| shape | outline | 6 % |
| line | line | under 1 % |

Gaps:
- Uneven: some streets have every pole, most have none.
- Names on memorial benches and plaques, of donors and of artists are left out. Monuments keep the name of whom they honour.

### structures

Walls, fences, gates, bollards, piers, bridges, towers, power lines.

28,185 rows, key `id`; by sheet it also gives what comes in from the neighbours; 232 outside. Made 2026-12-24.

Sources: [OpenStreetMap, extract of San Francisco](https://download.bbbike.org/osm/bbbike/SanFrancisco/) (Open Database License 1.0: credit "© OpenStreetMap contributors"; a database derived from it must be offered under the same licence, changed 2026-12-19, fetched 2026-12-23).

| field | meaning | filled |
| --- | --- | ---: |
| id | number |  |
| group | barrier, man made, power |  |
| kind | wall, fence, gate, bollard, retaining wall, hedge, pier, bridge, tower ... |  |
| type | chain link, railing ... | 2 % |
| name | name | under 1 % |
| x | metres east |  |
| z | metres south |  |
| height | metres | under 1 % |
| from | metres above ground where it begins | under 1 % |
| material | material | 2 % |
| colour | colour | under 1 % |
| access | who may pass | 1 % |
| layer | above or below others | 1 % |
| more | all other tags of the map as they are written there, without those that name persons or sources | 73 % |
| line | line | 19 % |
| shape | outline | 2 % |

Gaps:
- Garden walls and fences of houses are mostly not mapped.

### roadside

Message signs and cameras of the state on the freeways.

57 rows, key `id`; 5 outside. Made 2026-12-24.

Sources: [Changeable Message Signs, district 4, Caltrans](https://cwwp2.dot.ca.gov/data/d4/cms/cmsStatusD04.json) (public domain unless otherwise indicated, may be copied (Caltrans, conditions of use), fetched 2026-12-24); [Closed Circuit Television cameras, district 4, Caltrans](https://cwwp2.dot.ca.gov/data/d4/cctv/cctvStatusD04.json) (public domain unless otherwise indicated, may be copied (Caltrans, conditions of use), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number at Caltrans |  |
| kind | message sign, camera |  |
| x | metres east |  |
| z | metres south |  |
| at | where, in the words of Caltrans |  |
| route | I-80, US-101, I-280 ... |  |
| toward | way the traffic goes that it is for: N, S, E, W | 96 % |
| mile | mile of the route within the county |  |
| works | true if it was in service |  |
| text | what the sign said, page by page and line by line | 17 % |
| textOf | day of that text | 17 % |
| off | metres to the nearest line of a freeway on the open map |  |

Gaps:
- Points of the cabinet or the post, not of the board; which side of the road follows from toward.
- No sizes and no kind of post.
- The green signs with the exits are in no list; numbers of the exits: fixtures, kind motorway junction.

### stops

Stops of all public transport with hours and calls per hour.

3,561 rows, key `id`; 4 outside. Made 2026-12-24.

Sources: [Muni: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-29 to 2027-01-15, fetched 2026-12-24); [BART: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-10 to 2027-01-10, fetched 2026-12-24); [Caltrain: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-01-31 to 2027-01-31, fetched 2026-12-24); [San Francisco Bay Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-03-09 to 2026-11-01, fetched 2026-12-24); [Golden Gate Transit: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-14 to 2026-12-12, fetched 2026-12-24); [Golden Gate Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-14 to 2026-12-12, fetched 2026-12-24); [SamTrans: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-23 to 2026-11-14, fetched 2026-12-24); [AC Transit: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-09 to 2027-04-03, fetched 2026-12-24); [Presidio Go: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-26 to null, fetched 2026-12-24); [Treasure Island Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-01-01 to 2026-12-31, fetched 2026-12-24); [Golden Gate Park Shuttle: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2025-12-29 to 2026-12-31, fetched 2026-12-24); [Mission Bay Shuttle: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-09-25 to 2027-02-12, fetched 2026-12-24); [Angel Island Tiburon Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2022-04-01 to 2026-12-31, fetched 2026-12-24); [Capitol Corridor: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-03-02 to 2027-01-03, fetched 2026-12-24); [Muni Stops, City and County of San Francisco (street, side, shelter)](https://data.sfgov.org/d/i28k-bkz6) (Public Domain Dedication and License).

| field | meaning | filled |
| --- | --- | ---: |
| id | agency and the number of the stop in its timetable (data/raw/gtfs/<agency>/) |  |
| agency | Muni, BART, Caltrain ... |  |
| name | name |  |
| kind | bus, trolleybus, light rail, streetcar, cable car, BART, train, ferry: what stops here most |  |
| x | metres east |  |
| z | metres south |  |
| heading | way the vehicle goes: N, NE ... (Muni) | 81 % |
| corner | before the crossing, after the crossing, middle of the block (Muni) | 80 % |
| street | street it runs on (Muni) | 90 % |
| cross | crossing street (Muni) | 88 % |
| shelter | true with a shelter (Muni) | 90 % |
| zone | bus zone, flag stop, island, bulb (Muni) | 45 % |
| station | station a platform belongs to | 1 % |
| platform | number of the platform | under 1 % |
| wheelchair | true if a wheelchair can board | 91 % |
| lines | lines that stop here, busiest first |  |
| first | first departure of an ordinary day, hours after midnight |  |
| last | last one; 25.5 is half past one at night |  |
| weekday | departures in each hour from 0 to 27 on an ordinary Tuesday to Thursday |  |
| saturday | the same on a Saturday | 97 % |
| sunday | the same on a Sunday | 96 % |

Gaps:
- The points are those of the timetable and rough: half of Muni's lie within 1.4 m of the curb line, on either side of it.
- Plans of autumn 2026. Ordinary days only; holidays and school days are in the timetable files.
- Three stops of the park shuttle are only right to 100 m.
- AC Transit, SamTrans and Golden Gate Transit only as far as they come into the city.

### lines

Lines of all public transport, each direction: hours, trips per hour, running time, vehicles, way on the map.

267 rows, key `id`; by sheet it also gives what comes in from the neighbours; 64 outside. Made 2026-12-24.

Sources: [Muni: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-29 to 2027-01-15, fetched 2026-12-24); [BART: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-10 to 2027-01-10, fetched 2026-12-24); [Caltrain: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-01-31 to 2027-01-31, fetched 2026-12-24); [San Francisco Bay Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-03-09 to 2026-11-01, fetched 2026-12-24); [Golden Gate Transit: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-14 to 2026-12-12, fetched 2026-12-24); [Golden Gate Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-14 to 2026-12-12, fetched 2026-12-24); [SamTrans: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-23 to 2026-11-14, fetched 2026-12-24); [AC Transit: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-08-09 to 2027-04-03, fetched 2026-12-24); [Presidio Go: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-06-26 to null, fetched 2026-12-24); [Treasure Island Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-01-01 to 2026-12-31, fetched 2026-12-24); [Golden Gate Park Shuttle: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2025-12-29 to 2026-12-31, fetched 2026-12-24); [Mission Bay Shuttle: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-09-25 to 2027-02-12, fetched 2026-12-24); [Angel Island Tiburon Ferry: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2022-04-01 to 2026-12-31, fetched 2026-12-24); [Capitol Corridor: Cal-ITP GTFS-Ingest Pipeline Dataset, California Department of Transportation](https://data.ca.gov/dataset/cal-itp-gtfs-ingest-pipeline-dataset) (Creative Commons Attribution, changed plan 2026-03-02 to 2027-01-03, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | agency, route and direction as in the timetable |  |
| agency | Muni, BART ... |  |
| number | what stands on the vehicle: 14, N, F, PH ... |  |
| name | name | 95 % |
| kind | bus, trolleybus, light rail, streetcar, cable car, BART, train, ferry |  |
| colour | colour of the line | 85 % |
| textColour | colour of the writing on it | 85 % |
| direction | 0 or 1 |  |
| to | what the sign on the vehicle says on most trips |  |
| trips | { weekday, saturday, sunday }: departures in each hour from 0 to 27 |  |
| times | { weekday ... }: [first departure, last arrival] in hours |  |
| minutes | { weekday ... }: running time from end to end by the hour of departure |  |
| vehicles | { weekday ... }: vehicles of this direction on the road at half past each hour |  |
| stops | ids of the stops on the usual way |  |
| after | minutes from the first stop to each stop, around noon |  |
| length | metres |  |
| variants | up to eight other ways: { to, weekday (trips), stops, minutes, length } |  |
| x | east of its start |  |
| z | south of its start |  |
| line | way of the usual trip [[x, z], ...] |  |

Gaps:
- The way of a trolleybus or bus is that of the operator, a few metres beside the lane.
- 30 of Muni's 3,829 pieces between stops are straight lines, because no published line covers them.
- For single trips, blocks (one vehicle's day) and holidays read data/raw/gtfs/<agency>/ (standard GTFS text files).

### riders

People who board: each Muni line by month, each operator by month.

104 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: [Average daily Muni boardings by route and month, SFMTA](https://www.sfmta.com/reports/average-daily-muni-boardings-route-and-month-pre-pandemic-present) (no licence stated; figures published by a public agency, fetched 2026-12-24); [National Transit Database, complete monthly ridership, Federal Transit Administration](https://data.transportation.gov/d/8bui-9xvu) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | muni and the line, or all and operator and vehicle |  |
| agency | Muni, BART, Caltrain ... |  |
| line | line as in lines; null for a whole operator | 80 % |
| name | name of the line | 80 % |
| kind | kind of line, or kind of vehicle |  |
| weekday | boardings on an average weekday, last 12 months | 54 % |
| saturday | the same on a Saturday | 48 % |
| sunday | the same on a Sunday | 48 % |
| before | the same in 2019 | 80 % |
| months | lines: month -> [weekday, saturday, sunday]; operators: month -> [boardings, vehicles at the busiest time, hours, miles] |  |
| month | operators: boardings in an average month, last 12 months | 19 % |
| monthBefore | the same in 2019 | 18 % |
| vehicles | vehicles on the road at the busiest time | 19 % |
| hours | hours vehicles carry passengers, a month | 19 % |
| kilometres | and their kilometres | 19 % |
| until | last month | 19 % |

Gaps:
- Boardings, not journeys: who changes lines counts twice.
- Cable cars and the historic streetcars stopped being counted by line in 2020; see the operator rows (cable car, streetcar).
- Riders by stop are not published.

### stations

BART stations: who enters and leaves in each hour, and where they go.

50 rows, key `id`; 41 outside. Made 2026-12-24.

Sources: [BART hourly origin and destination, 202609 (provisional)](https://ridership.bart.gov/data/hourly-od/index.html) (no licence stated; figures published by a public agency, fetched 2026-12-24); [BART hourly origin and destination, 202610 (provisional)](https://ridership.bart.gov/data/hourly-od/index.html) (no licence stated; figures published by a public agency, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | code of the station |  |
| name | name |  |
| x | metres east |  |
| z | metres south |  |
| city | true for the eight stations in San Francisco |  |
| entries | people entering on a Tuesday to Thursday |  |
| exits | people leaving on such a day |  |
| in | midweek (Tuesday to Thursday), monday, friday, saturday, sunday -> people entering in each hour from 0 to 27 (24 is midnight) |  |
| out | the same for people leaving |  |
| to | station -> people a midweek day who go there from here |  |
| from | station -> people a midweek day who come from there |  |

Gaps:
- September and October 2026, provisional figures; Labor Day and 12 October left out.
- People are counted in the hour they leave the system, so entries are 10 to 60 minutes late.
- No lists for Caltrain and the ferries by station (see riders for their months).

### traffic

How many vehicles pass: counts of 24 hours on the city's streets, yearly averages on the state's highways.

3,838 rows, key `id`; 1 outside. Made 2026-12-24.

Sources: [SFMTA Traffic Count Data 1993-2015](https://www.sfmta.com/sites/default/files/reports/2016/SFMTA%20Traffic%20Count%20Data%201993-2015%20with%20cover%20sheet.pdf) (no licence stated; figures published by a public agency, fetched 2026-12-24); [Annual Average Daily Traffic on state highways, Caltrans](https://data.ca.gov/dataset/annual-average-daily-traffic) (Creative Commons Attribution, Caltrans, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | segment and direction, or the number of the state's place |  |
| kind | street, highway |  |
| cnn | street segment, as in streets | 98 % |
| name | street or route |  |
| at | where on it |  |
| x | metres east |  |
| z | metres south |  |
| toward | way the vehicles go: N, S, E, W; both |  |
| along | true if they go in the direction of the line in streets; null where that contradicts a one-way street | 97 % |
| weekday | vehicles in 24 hours on a weekday (newest counts of one year); on highways the average of all days of the year | 99 % |
| saturday | the same on a Saturday | 6 % |
| sunday | the same on a Sunday | 5 % |
| am | vehicles in the busiest hour from 7 to 9 | 82 % |
| pm | in the busiest hour from 16 to 19; on highways in the busiest hour of all | 84 % |
| year | year of the newest count | 96 % |
| days | every single count as printed: [date, day 1 Monday to 7 Sunday, vehicles, am, pm, mark]; mark four: the sum of the day is four times too high and is used divided by four; mark odd: not used | 98 % |
| mile | post mile of the state | 1 % |
| back | highway before this place: day, month (busiest), hour (busiest) | 1 % |
| ahead | highway after it | 1 % |

Gaps:
- Counts of 1993 to 2015 on 2,488 of the 14,203 street segments. Nothing newer is published as a list.
- 680 of 7,419 counts could not be placed (parks, ramps, misspelled corners).
- 143 counts of 2014 are printed four times too high (the busiest hour would be 2 in 100 of the day); see mark in days.
- The table names streets and corners only; the segment was found from them. Counts of single lanes and ramps are left out.
- That am and pm are the busiest hour, not the sum of the hours, follows from their size (6 to 8 of 100 of the day); the table does not say it.
- The state does not write the year of its averages on the layer.

### rides

Rides with Uber, Lyft and taxis: where they begin and end, by hour.

981 rows, key `taz`; by sheet it also gives what comes in from the neighbours; 3 outside. Made 2026-12-24.

Sources: [TNCs Today: rides with Uber and Lyft in autumn 2016, San Francisco County Transportation Authority](https://github.com/sfcta/tncstoday) (no licence stated; San Francisco County Transportation Authority, fetched 2026-12-24); [Taxi Trips, April and May 2024, SFMTA](https://data.sf.gov/d/m8hk-2ipk) (Open Data Commons Public Domain Dedication and License, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| taz | number of the traffic zone |  |
| hood | neighborhood |  |
| x | metres east |  |
| z | metres south |  |
| area | square metres |  |
| pickups | Uber and Lyft rides that begin on a Tuesday to Thursday |  |
| dropoffs | and that end |  |
| in | midweek, monday, friday, saturday, sunday -> beginnings in each hour from 0 to 23 |  |
| out | the same for ends |  |
| taxiPickups | taxi rides that begin on an average day |  |
| taxiDropoffs | and that end |  |
| shape | outline of the zone |  |

Gaps:
- Uber and Lyft: autumn 2016, worked out by the county from where free cars vanished and came back in the two apps, a lower bound by its own words; nothing newer is published by zone. Rides within the city only.
- Taxis: April and May 2024; their hours for the whole city are in about('rides').taxiByHour.
- Driverless taxis are missing.

### cars

Registered cars by post code: how many, how old, which make, which fuel.

54 rows, key `zip`, kept for the whole city or by district. Made 2026-12-24.

Sources: [Vehicle Fuel Type Count by Zip Code, California Department of Motor Vehicles](https://data.ca.gov/dataset/vehicle-fuel-type-count-by-zip-code) (no licence stated; California Department of Motor Vehicles on the state's open data portal, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| zip | post code |  |
| x | metres east | 50 % |
| z | metres south | 50 % |
| total | vehicles |  |
| light | cars, vans and pickups |  |
| heavy | trucks and buses |  |
| fuel | petrol, hybrid, plug-in hybrid, electric, diesel, other -> light vehicles |  |
| makes | make -> light vehicles |  |
| years | year of the model -> light vehicles (<2012 for all older ones) |  |
| electric | make -> electric cars |  |

Gaps:
- Where the owner lives or has a post box, not where the car stands: 94188 is only post boxes, rental and company cars are counted at the company.
- The make is hidden ("other") where ten cars or fewer share post code, make, year and fuel.
- No models and no colours.

### bikes

Bicycles counted at crossings in the evening rush hour, and the city's automatic counters.

101 rows, key `id`. Made 2026-12-24.

Sources: [Bike Volume - Manual Counts](https://data.sf.gov/d/v4v2-5x7s) (Open Data Commons Public Domain Dedication and License, changed 2024-01-18, fetched 2026-12-24); [Bicycle Loop Counters](https://data.sf.gov/d/7j2t-hunp) (Open Data Commons Public Domain Dedication and License, changed 2026-12-19, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | number of the place |  |
| name | crossing or street |  |
| x | metres east |  |
| z | metres south |  |
| kind | by hand, counter |  |
| years | year -> bicycles in the evening count (by hand) | 88 % |
| cnn | street segment (counters) | 11 % |

Gaps:
- By hand on one evening a year, 2006 to 2017, 16:30 to 18:30; before most of today's protected lanes.
- What the automatic counters count is shown only on a web page of the operator, not as a list.

### totals

Published totals to compare the living city with: people, ways, riders, cars, parking, where people are at each hour.

122 rows, key `id`, kept for the whole city or by district. Made 2026-12-24.

Sources: worked out from the other sets, see source and url of each row (no licence stated).

| field | meaning | filled |
| --- | --- | ---: |
| id | topic, what, who, when |  |
| topic | people, work, way to work, all ways, riders, traffic, rides, cars, parking, days, school, visitors |  |
| what | what is counted |  |
| value | number; null when the row holds a list | 69 % |
| unit | of what |  |
| when | year or months |  |
| who | of whom | 68 % |
| source | who publishes it |  |
| url | where |  |
| set | set it was worked out from | 96 % |
| by | list: hour, bracket or way -> number | 30 % |

Gaps:
- Years differ: 2015 to 2026. Numbers before 2020 describe the city before the pandemic.
- Rows of topic days are people of 15 and more in all cities of the country; sleep and washing have no place in the survey and count as at home.

### laser

Laser scan of 2023 as grids of heights.

6 sheets: I3, J3, K3, L3, J4, K4. One object for a sheet.

Sources: [USGS 3DEP laser scan CA_SanFrancisco_1_B23, flown in 2023](https://registry.opendata.aws/usgs-lidar/) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| x0 | west edge |  |
| z0 | north edge |  |
| x1 | east edge |  |
| z1 | south edge |  |
| res | metres a cell, 0.25 |  |
| W | cells across |  |
| H | cells down; cell i = row * W + column, row 0 in the north |  |
| top | highest return, metres above sea level |  |
| p80 | height below which 80 in 100 returns lie: closer to roofs under wires and leaves |  |
| ground | returns the survey calls ground |  |
| multi | share of returns from pulses with several echoes (leaves), 255 is all |  |
| fine | cell size and count of the two grids of light: 0.1 m |  |
| int | how strongly the ground sends back infrared light: paint, asphalt, concrete; 0 is no return |  |
| int1 | the same from pulses that touched nothing on their way |  |
| points | returns on the sheet |  |
| perM2 | returns a square metre |  |
| empty | share of cells without a return of their own, filled from their neighbours (water) |  |

Gaps:
- Only the sheets around the first area; the tool makes any other: node tools/data/laser.mjs <sheet>, about two minutes.
- Cars, people and boats of the day of the flight are in top.
- K3 was made by another session and has no int1.
- Roofs against the heights of 2010 in `buildings`: middle difference -0.03 to -0.07 m on five sheets, half of the houses within 0.2 to 0.6 m; larger ones are pitched roofs, new houses and towers.

### aerial

Aerial photographs of single sheets, colour and infrared.

118 sheets: E1, J1, M1, N1, O1, N2, O2, E3, F3, G3, H3, I3, J3, K3, L3, N3, O3, C4, D4, E4, F4, G4, H4, I4, J4, K4, L4, M4, B5, C5, D5, E5, F5, G5, H5, I5, J5, K5, L5, M5, B6, C6, D6, E6, F6, G6, H6, I6, J6, K6, L6, M6, B7, C7, D7, E7, F7, G7, H7, I7, J7, K7, L7, M7, N7, B8, C8, D8, E8, F8, G8, H8, I8, J8, K8, L8, M8, N8, C9, D9, E9, F9, G9, H9, I9, J9, K9, L9, M9, N9, O9, C10, D10, E10, F10, G10, H10, I10, J10, K10, L10, M10, N10, O10, C11, D11, E11, F11, G11, H11, I11, J11, K11, L11, M11, N11, K12, L12. One object for a sheet.

Sources: [USGS National Map, NAIP aerial photographs](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPImagery/ImageServer) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| x0 | west edge |  |
| z0 | north edge |  |
| x1 | east edge |  |
| z1 | south edge |  |
| res | metres a pixel, 0.4 (J3 0.3) |  |
| W | pixels across |  |
| H | pixels down |  |
| colour | file of the picture (png) |  |
| infrared | file of the picture with near-infrared, red, green: plants are bright red |  |
| day | day they were taken |  |
| photographs | names of the photographs the picture is joined from |  |
| move | [east, south] metres to add to a place read off the picture to be in the frame of the laser scan, measured on paint and grass for I3, J3, K3, L3, J4 and K4 (0.04 to 0.5 m); null on the other sheets: not measured |  |

Gaps:
- The photographs have 0.6 m a pixel by nature; finer pixels are interpolated.
- Tall houses lean, because each photograph is taken from one point: roofs lie off their footprints, only the ground is right (to about 0.2 m after `move`).
- Taken in May 2022, a year before the laser scan: houses and trees of the time between differ.
- The whole city in 1.9 m a pixel: data/work/raster/naip_city.png and nir_city.png.

### terrain

Bare ground without houses and trees, 1 m.

118 sheets: E1, J1, M1, N1, O1, N2, O2, E3, F3, G3, H3, I3, J3, K3, L3, N3, O3, C4, D4, E4, F4, G4, H4, I4, J4, K4, L4, M4, B5, C5, D5, E5, F5, G5, H5, I5, J5, K5, L5, M5, B6, C6, D6, E6, F6, G6, H6, I6, J6, K6, L6, M6, B7, C7, D7, E7, F7, G7, H7, I7, J7, K7, L7, M7, N7, B8, C8, D8, E8, F8, G8, H8, I8, J8, K8, L8, M8, N8, C9, D9, E9, F9, G9, H9, I9, J9, K9, L9, M9, N9, O9, C10, D10, E10, F10, G10, H10, I10, J10, K10, L10, M10, N10, O10, C11, D11, E11, F11, G11, H11, I11, J11, K11, L11, M11, N11, K12, L12. One object for a sheet.

Sources: [USGS 3DEP elevation, 1 m](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer) (public domain (work of the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| x0 | west edge, 10 m outside the sheet |  |
| z0 | north edge |  |
| x1 | east edge |  |
| z1 | south edge |  |
| res | metres a cell, 1 |  |
| W | cells across |  |
| H | cells down |  |
| height | metres above sea level |  |

Gaps:
- Under houses the ground is interpolated.
- Overpasses are cut out, tunnels are not in it.
- Piers are water here; their decks (about 4 m) are in the ground of the laser grids. On land both agree: middle difference 0.00 to 0.01 m, in J4 and K4 nine of ten places within 0.05 m.

### photos

Freely licensed photographs: Wikimedia Commons, and the survey of historic buildings in the Library of Congress. The most useful of a sheet come first.

28,034 rows, key `id`; 334 outside. Made 2026-12-24.

Sources: [Wikimedia Commons, pictures with coordinates in San Francisco](https://commons.wikimedia.org/) (each picture its own, in field licence, fetched 2026-12-24); [Historic American Buildings Survey, Library of Congress](https://www.loc.gov/collections/historic-american-buildings-landscapes-and-engineering-records/) (public domain (made for the United States government), fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | c and the page number at Commons, l and the number of the survey |  |
| source | Commons or Library of Congress |  |
| x | metres east |  |
| z | metres south |  |
| stands | camera: the place is where the photographer stood; object: what is shown; name: only the place of that name |  |
| heading | direction the camera looks, degrees clockwise from north | 30 % |
| headingFrom | told by the photographer, or worked out from the two places | 30 % |
| object | [x, z] of what is shown, if told as well | 2 % |
| date | day, month or year | 98 % |
| dated | taken, or only the day it was put up | 98 % |
| kind | street, inside, view (from afar), air, event, thing (food, animals, details), drawing (also old views); worked out from words, so sometimes wrong |  |
| shows | names of houses, parks, shops and other things in it |  |
| streets | streets named |  |
| addresses | addresses named |  |
| houses | keys of these houses |  |
| tags | cable car, victorian, mural, sign, door, stairs, night, old, measured drawings ... |  |
| good | featured, quality, valued: chosen by the people of Commons | 1 % |
| licence | licence |  |
| credit | true if the author must be named |  |
| w | pixels across | 99 % |
| h | pixels down | 99 % |
| pictures | photographs behind the link (a survey has many) |  |
| use | points for usefulness; the list is sorted by them |  |
| link | page with the picture, its author and its licence |  |

Gaps:
- The author must be named wherever credit is true: the name stands on the page behind the link, not here, because names of persons are kept out of all sets.
- Places are as good as the photographers told them: 5 to 30 m, some are wrong by a block.
- Crowded at sights, thin in the south and west; for ordinary streets take the set views.
- At most 20 pictures from each square of 40 m are listed.

### views

Street photographs every few metres, taken from cars and bicycles: KartaView and Panoramax.

156,318 rows, key `id`; 1,696 outside. Made 2026-12-24.

Sources: [KartaView, street photographs](https://kartaview.org/) (CC BY-SA 4.0, fetched 2026-12-24); [Panoramax, street photographs](https://panoramax.xyz/) (as given with each photograph, fetched 2026-12-24).

| field | meaning | filled |
| --- | --- | ---: |
| id | k and the number at KartaView, p and the number at Panoramax |  |
| source | KartaView or Panoramax |  |
| x | metres east |  |
| z | metres south |  |
| heading | direction the camera looks, degrees clockwise from north; for a round picture that of its middle |  |
| headingFrom | told by the camera, or the way it moved: two in three drives of KartaView tell one fixed direction whatever the car did, and their cameras look ahead |  |
| field | angle of view; 360 is all around | 1 % |
| date | day |  |
| time | hour and minute in San Francisco |  |
| light | day, dusk or night by the height of the sun; night pictures are often black |  |
| accuracy | metres, as the telephone told it | 98 % |
| w | pixels across |  |
| h | pixels down |  |
| licence | licence; the author must be named |  |
| drive | the drive it belongs to |  |
| link | page with the picture |  |
| picture | the picture itself |  |
| street | street it stands on | 93 % |
| cnn | its segment in streets | 93 % |

Gaps:
- Of every square of 12 m and each of eight directions the two newest are listed, no more; those by day come first.
- Most cameras look along the street, so fronts are seen at an angle.
- Many were taken in 2016: shops, trees and cars have changed since.
- Some drives were made with the telephone upside down: turn their pictures round.
- Photographs told to be more than 20 m off, or where faces and number plates were not blurred, are left out.
<!-- /sets -->

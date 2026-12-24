// What each set of public data holds. Read by index.mjs (about), make.mjs (which script makes it) and docs.mjs (docs/work/data.md). Words only, no code.
// title, has: field -> meaning, gaps: what is missing or weak, maker: tools/data/sets/<maker>.mjs, key: the field that names one thing, reaches: load() by sheet also gives what comes in from other sheets.
const PLACE = { x: 'metres east', z: 'metres south' };
export const TOLD = {
  blocks: {
    title: 'Census blocks of 2020 with their outline and counts of people, homes and households', maker: 'census', key: 'block',
    has: { block: '15 digits: state, county, tract, block', group: 'block group (first 12 digits)', tract: 'tract (first 11)', ...PLACE, land: 'm² of land', water: 'm² of water', people: 'residents on 1 April 2020', homes: 'housing units', lived: 'of them occupied', shape: 'outline, cut off at the shore', 'H3 … P20': 'whole census tables as lists of numbers; about(\'blocks\').tables names title and columns: H3 occupancy, H4 tenure, H5 vacancy, H9 household size, H12 tenure by size, H13 tenure by age, P3 race, P4 and P5 origin, P12 sex by age, P14 children by year, P16 household type, P18 group quarters, P20 own children' },
    gaps: ['The bureau adds noise to every number of a single block to protect people (differential privacy): a block can have people without homes, or odd ages. Sums over a tract are good, single blocks are a hint.', 'It is April 2020, the first weeks of the pandemic; students and office people had partly left.'],
  },
  acs: {
    title: 'American Community Survey 2020 to 2024 by block group, tract and for the whole county', maker: 'census', key: 'area', reaches: true,
    has: { area: 'number of the block group (12 digits), tract (11) or county (5)', kind: 'group, tract or county', ...PLACE, est: 'table -> list of estimates, for example est.B19001', moe: 'the same with the margin of error (90 in 100)' },
    gaps: ['A sample over five years: block groups have wide margins, use tracts or fit to several tables at once.', 'Tables that the bureau does not publish by block group exist only on tract rows; about(\'acs\').tables[t].groups tells how many groups have a table.', 'Incomes above 250,000 dollars and rents above 3,500 are only known as "more than".'],
  },
  households: {
    title: 'Real households without names, each with its people: census microdata 2020 to 2024 for San Francisco', maker: 'people', key: 'id',
    has: { id: 'serial number', area: 'one of the city\'s microdata areas (about 100,000 people each)', weight: 'how many households of the city this one stands for', people: 'size', type: '1 home, 2 institution, 3 other group quarters', members: 'the people, each with a weight of its own, relation, age, work, job, way to work, hour of leaving, language and so on', '…': 'every other field is explained in about(\'households\').told and its codes in .codes (keys like tenure or members.job)' },
    gaps: ['A home can only be placed in its area, not on a block. By sheet you get all households of the areas the sheet touches.', 'Very high incomes, rents and values are cut off by the bureau.', 'The years 2020 and 2021 with much work from home are mixed in; members.way 11 is worked from home.'],
  },
  flows: {
    title: 'Home block to work block for everybody who lives or works in the city (LODES 8, 2024)', maker: 'jobs', key: 'id',
    has: { id: 'home > work', home: 'home block', work: 'work block', n: 'jobs', age: '[29 or younger, 30 to 54, 55 or older]', pay: '[1,250 dollars a month or less, up to 3,333, more]', field: '[goods, trade and transport, other services]', x: 'home, metres east (also outside the map)', z: 'home, metres south', workX: 'work place', workZ: 'work place', homeTown: 'town of the home, or "another state"', homeCounty: 'county number, 075 is San Francisco', workTown: 'town of the work place', workCounty: 'county number' },
    gaps: ['A person with two jobs counts twice. Self-employed people are not in it (about one worker in ten).', 'The work block is where the employer files the job: people of a firm with many places, home workers and building crews are put at an address where they may never be.', 'Home blocks are partly synthetic, to protect people. Sums over tracts are good.', 'By sheet: everybody who lives there, and those from outside the city who work there; add reach: true for people of other sheets who work there.'],
  },
  jobs: {
    title: 'Jobs by block of the work place: sector, pay, age, schooling, size and age of the firm (LODES 8, 2024)', maker: 'jobs', key: 'block',
    has: { block: 'work block', ...PLACE, n: 'jobs', sector: '20 numbers, one per sector; about(\'jobs\').codes.sector names them', age: '3 numbers', pay: '3 numbers', race: '6 numbers', hispanic: '[no, yes]', school: '4 numbers, only people of 30 or older', sex: '[male, female]', firmAge: '5 numbers', firmSize: '5 numbers' },
    gaps: ['Same limits as flows. Jobs of large employers with many places pile up at one address (city hall, hospitals, head offices).'],
  },
  workers: {
    title: 'Workers by block of their home (LODES 8, 2024)', maker: 'jobs', key: 'block',
    has: { block: 'home block', ...PLACE, n: 'jobs held', sector: '20 numbers as in jobs', age: '3 numbers', pay: '3 numbers', race: '6 numbers', hispanic: '[no, yes]', school: '4 numbers', sex: '[male, female]' },
    gaps: ['Same limits as flows.'],
  },
  lots: {
    title: 'Every lot of the city with its outline, zoning, floor area by use and the assessor\'s rows of all parcels on it', maker: 'city', key: 'lot',
    has: { lot: 'number of the piece of land (block and lot); condominiums share it', ...PLACE, area: 'm² of land, measured on the outline', street: 'street of its address', from: 'house number', to: 'last house number if there are several', zone: 'zoning code', zoneName: 'zoning in words', hood: 'one of 41 neighborhoods', homes: 'dwellings, from the land use map of the Planning Department', beds: 'places in dormitories, nursing homes, shelters', 'culture, medical, office, shops, industry, hotel': 'm² of floor of each kind', lodging: 'sro (room hotel), senior living, student housing, group housing', flag: 'garage, car park or open space', project: 'name of a large building project', together: 'the numbers above hold for all these lots together', parcels: 'list of { parcel, unit, class, use, year, stories, units, rooms, bedrooms, bathrooms, area, basement, build, lived }, one for each condominium; what nobody filled in is left out; meaning as in roll', shape: 'outline' },
    gaps: ['Homes and floor areas are written on one lot only when several belong together (field together).', 'Rooms, bedrooms and baths are missing for many large apartment houses; about(\'lots\').known counts what is filled in for J3 and for the city.'],
  },
  roll: {
    title: 'The assessor\'s roll of 2025, one row per parcel', maker: 'city', key: 'parcel',
    has: { parcel: 'number', lot: 'piece of land it stands on', ...PLACE, from: 'house number', to: 'last house number', street: 'street', unit: 'flat', class: 'property class, about(\'roll\').codes.class', use: 'use code, .codes.use', year: 'year built', stories: 'floors as the assessor counts them', units: 'homes', rooms: 'rooms', bedrooms: 'bedrooms', bathrooms: 'bathrooms', area: 'm² of floor', basement: 'm² of basement', lotArea: 'm² of land', build: 'wood, masonry, concrete, steel or metal', zoning: 'zoning code', exempt: 'why it is partly free of tax: home owner, church, college ...', lived: 'true if the owner claims it as own home', sold: 'month of the last sale', landValue: 'dollars', houseValue: 'dollars', otherValue: 'dollars of fixtures and equipment', quarter: 'neighborhood of the assessor' },
    gaps: ['A nought on the roll means "not filled in" and is null here. Bedrooms are filled in for half of all parcels.', 'Floors: the assessor counts floors lived on, not the garage below. A typical Sunset house has 1.', 'The year 1900 stands for "old, records burnt in 1906" on 14,628 parcels.', 'Depth and frontage of the lots are left out: the city\'s file cuts them to two digits before the point (137.5 becomes 37.5). Measure on lots.shape.', 'Values are taxed values: they rise at most 2 in 100 a year after a sale, so a house that was sold long ago looks cheap.', 'Land of the city, the state and the Presidio is not on the roll or has no figures.'],
  },
  buildings: {
    title: 'House outlines tied to lots, homes, floor area by use and the assessor\'s figures', maker: 'city', key: 'key',
    has: { key: 'the project\'s key of a house: survey number × 8 (part 0)', id: 'number in the city\'s outline map', ...PLACE, lot: 'lot it stands on', also: 'further lots under the same outline', main: 'true for the main houses of a lot, null for sheds and annexes', share: 'its part of the bulk of all main houses on the lot; figures of the lot are split by it', homes: 'dwellings', beds: 'places in dormitories and homes', 'culture, medical, office, shops, industry, hotel': 'm² of floor of each kind', lodging: 'sro, senior living, student housing, group housing', flag: 'garage or car park', class: 'property class', year: 'year built', stories: 'floors as the assessor counts them', units: 'homes on the roll', floor: 'm² of floor on the roll', parcels: 'parcels (condominiums) in it', lived: 'homes whose owner lives there', build: 'wood, masonry, concrete, steel, metal', area: 'm² of ground covered', height: 'm above ground, middle of the roof, laser scan of 2010', ground: 'm above sea', shape: 'outline, moved as the project does it (1.0 east, 0.5 south)' },
    gaps: ['Outlines are from 2010 with few additions: about(\'buildings\').lotsWithoutOutline lots have homes but no house here (new towers, Mission Bay, Hunters Point). OpenStreetMap has most of them.', 'Where several houses stand on one lot the split of homes is a rule (bulk), not a count.'],
  },
  addresses: {
    title: 'Every address with its flats, the house it belongs to and its street segment', maker: 'city', key: 'address',
    has: { address: 'number in the city\'s address system', number: 'house number', suffix: 'A, 1/2 ...', street: 'street', ...PLACE, building: 'key of the house', lot: 'lot', units: 'names of the flats, offices and shops with a number of their own', segment: 'street segment (cnn), as in streets', zip: 'post code', hood: 'one of 41 neighborhoods', name: 'name of the building if it has one' },
    gaps: ['The point lies on the lot, not at the door.', 'Flats are complete for new buildings; many old houses have none written down although they have several.'],
  },
};

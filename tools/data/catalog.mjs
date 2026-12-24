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
};

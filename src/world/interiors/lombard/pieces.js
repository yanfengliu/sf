// What only the flat over Lombard Street has: builders like those in ../pieces.js, each in a file of its own beside this one.
import { BOOKS } from './books.js';
import { BUTCHER } from './butcher.js';
import { ENTRY } from './entry.js';
import { FRIDGE } from './fridge.js';
import { MARKS } from './marks.js';
import { RANGE } from './range.js';
import { SEATS } from './seats.js';
import { SOFA } from './sofa.js';
import { SUPPER } from './supper.js';
import { TEATIME } from './teatime.js';
import { TILES } from './tiles.js';

export const FLAT = { ...BOOKS, ...BUTCHER, ...ENTRY, ...FRIDGE, ...MARKS, ...RANGE, ...SEATS, ...SOFA, ...SUPPER, ...TEATIME, ...TILES };

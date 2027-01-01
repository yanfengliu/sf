// What only the flat over Lombard Street has: builders like those in ../pieces.js, each in a file of its own beside this one.
import { BOOKS } from './books.js';
import { ENTRY } from './entry.js';
import { SEATS } from './seats.js';
import { SOFA } from './sofa.js';
import { SUPPER } from './supper.js';
import { TEATIME } from './teatime.js';

export const FLAT = { ...BOOKS, ...ENTRY, ...SEATS, ...SOFA, ...SUPPER, ...TEATIME };

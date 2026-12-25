// How fast somebody walks: everybody has a pace of their own, the old and the small are slower. The page works it out again from the class (src/world/life/bodies.js), so that it does not have to be written down for everybody.
//   slowOf(age, hard) → class: 0 … 8 by age (3: from 10 to 15), 16 more when walking is hard for them      pace(seed, id, class, guest) → how much longer than usual their ways take
import { roll, bell } from './rand.js';
const AGES = [4, 7, 10, 16, 60, 70, 78, 85], HOME = [1.15, 1.4, 1.22, 0.98, 0.98, 1.07, 1.2, 1.38, 1.6], AWAY = [1.15, 1.4, 1.22, 1, 1, 1.08, 1.2, 1.36, 1.36]; // who looks around walks a little slower than who has to be somewhere
export const slowOf = (age, hard = false) => { let i = 0; while (i < AGES.length && age >= AGES[i]) i++; return i + (hard ? 16 : 0); };
export const pace = (seed, id, slow, guest = false) => (guest ? bell(roll(seed, 'legs', id), 1.06, 0.07, 0.92, 1.25) * AWAY[slow % 16] : bell(roll(seed, 'legs', id), 1, 0.07, 0.86, 1.18) * HOME[slow % 16]) * (slow > 15 ? 1.3 : 1);

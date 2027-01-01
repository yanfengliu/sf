// The bookcases of the flat and what stands in them. Backs and covers of the books lie on prints.webp (tools/bake/interiors/prints.mjs).
import { LIVING } from './plan.js';
export const BOOKS = {};
export function furnish(h) { h.L.close.push({ kind: 'prints', room: LIVING, at: [3000, 3000], n: [0, 1] }); } // the two sheets of pictures, fetched when the living room comes near

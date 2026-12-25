// Builds what people ride or push; the parts are in cycle/. Near by the pieces that move are leaves (see `loose` in cycle.facts.js), from 90 metres on everything is one piece.
import { bicycle } from './cycle/bicycle.js';
import { ebike } from './cycle/ebike.js';
import { scooter } from './cycle/scooter.js';

const MAKE = { bicycle, ebike, scooter };
export function build(name, lod) { return { wheel: null, leaves: [], fold: null, pole: null, ...MAKE[name](lod) }; }

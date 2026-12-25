// Builds what people ride or push; the parts are in cycle/. Near by the pieces that move are leaves (see `loose` in cycle.facts.js), from 90 metres on everything is one piece.
import { bicycle } from './cycle/bicycle.js';
import { ebike } from './cycle/ebike.js';

const MAKE = { bicycle, ebike };
export function build(name, lod) { return { wheel: null, leaves: [], fold: null, pole: null, ...MAKE[name](lod) }; }

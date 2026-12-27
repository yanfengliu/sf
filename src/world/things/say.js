// What a click on a lamp, a hydrant, a signal or a bus stop says besides its name.
import { KINDS } from './kinds.js'; import { spoken } from '../../app/select.js';

const FED = { hydrant_low: 'Fed by the drinking water mains', hydrant_high: 'High-pressure mains for fires only,\nfed from the Jones Street Tank', hydrant_high_red: 'High-pressure mains for fires only,\nfed from the Ashbury Tank', hydrant_high_black: 'High-pressure mains for fires only,\nfed from the Twin Peaks Reservoir' };
const LOCKED = { bicycle: 'Locked to the rack', bicycle_rent: 'Rented by the minute, locked to a public rack', scooter_rent: 'Rented by the minute, locked to a public rack' };
const LAMP = { light_hyde: 'Cobra-head lamp on a steel pole', light_painted: 'Cobra-head lamp on a painted pole', light_straight: 'Lamp on a straight arm', light_lombard: 'Lamp on a decorated arm', lamp_concrete: 'Lamp on a concrete pole', lamp_twin: 'Two lamps over the middle of the road', lamp_lantern: 'Lantern on a post', lamp_acorn: 'Acorn lamp', lamp_acorn_bay: 'Acorn lamp', lamp_tear: 'Teardrop lamp', lamp_tear2: 'Two teardrop lamps', lamp_bay: 'Two teardrop lamps of the Embarcadero', lamp_globes: 'Three globes, first lit in 1916', lamp_dragon: 'Chinatown lamp with two dragons, 1925', lamp_lot: 'Lamp at the edge of a parking lot', lamp_lot2: 'Two lamps between the rows of a parking lot' };
const LINES = { pole_light: 'Carries a street lamp, power and telephone lines', pole_plain: 'Carries power and telephone lines', pole_transformer: 'The can brings the voltage down for the houses around' };
const and = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;

// sf.town: whose houses know the street they stand on.
export function tell(T, H, sf) {
  const { D } = T, A = Object.fromEntries(Object.entries(H.data).map(([k, d]) => [k, d.array])), names = new Map(), cross = new Map(), stops = new Map(), kind = i => KINDS[D[i * 8 + 4]].name, put = (m, k, w) => { const l = m.get(k); if (!l) m.set(k, [w]); else if (!l.includes(w)) l.push(w); };
  A.nameA.forEach((p, i) => { const w = H.words[A.nameW[i]]; put(names, p, w); if (/^signal/.test(kind(p))) put(cross, D[p * 8 + 5] >> 1, w); }); A.stopA.forEach((p, i) => stops.set(p, H.words[A.stopW[i]].split(' ')));
  // The street of the nearest house.
  const street = i => { const x = D[i * 8], z = D[i * 8 + 2]; let best = null, bd = 34; for (const o of sf.town.outlines(x - 34, z - 34, 68)) { let d = 1e9; for (let j = 0, k = o.p.length - 1; j < o.p.length; k = j++) { const [ax, az] = o.p[k], [bx, bz] = o.p[j], ux = bx - ax, uz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * ux + (z - az) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(ax + ux * t - x, az + uz * t - z)); } if (d < bd) { const n = sf.town.record(o.town).name; if (n) { bd = d; best = n; } } } return best ? spoken(best.replace(/^[\d-]+[A-Z]?\s+/, '')) : ''; };
  return i => {
    const k = kind(i), more = D[i * 8 + 5]; if (/^(signal|walk)/.test(k)) { const n = cross.get(more >> 1), p = T.signals?.plan.list[more >> 1]; return [n ? and(n) : street(i), p ? `${p.round} seconds from green to green` : ''].filter(Boolean).join('\n'); }
    if (names.has(i)) return and(names.get(i)); if (k === 'stop_pole' || k === 'shelter') { let s = stops.get(i); if (!s) for (const [d, j] of T.around(D[i * 8], D[i * 8 + 1] + 1.5, D[i * 8 + 2], 16)) if (d < 16 && stops.has(j)) { s = stops.get(j); break; } if (s) return (/[a-z]{3}/.test(s.join('')) ? s.join(' ') : `Line${s.length > 1 ? 's' : ''} ${and(s)}`) + `\n${street(i)}`; }
    return [FED[k] ?? LAMP[k] ?? LINES[k] ?? LOCKED[k] ?? '', street(i)].filter(Boolean).join('\n');
  };
}

// From a written address or a point to the house it belongs to. Built on the sets addresses and buildings.
import { load } from './index.mjs'; import { Finder, place, tidy } from './kit.mjs';
const KIND = { STREET: 'ST', STR: 'ST', AVENUE: 'AVE', AV: 'AVE', BOULEVARD: 'BLVD', BLV: 'BLVD', BL: 'BLVD', DRIVE: 'DR', ROAD: 'RD', PLACE: 'PL', TERRACE: 'TER', TERR: 'TER', TE: 'TER', COURT: 'CT', LANE: 'LN', HIGHWAY: 'HWY', PLAZA: 'PLZ', CIRCLE: 'CIR', CR: 'CIR', ALLEY: 'ALY', AL: 'ALY', WY: 'WAY', HL: 'HILL', LOOP: 'LOOP', ROW: 'ROW', SQUARE: 'SQ', CTR: 'CENTER', PK: 'PARK' }, KINDS = new Set([...Object.values(KIND), 'WALK', 'PATH', 'STWY', 'RAMP']);
const UNIT = /^(STE|SUITE|SUIT|UNIT|APT|APARTMENT|FL|FLR|FLOOR|RM|ROOM|BSMT|BLDG|BUILDING|PIER|SPC|SPACE|DEPT|LOBBY|#.*|NO|LEVEL|LVL|PMB|BOX|STALL|OFC|OFFICE|REAR|FRONT|GRND|GROUND|MEZZ|PH)$/;
// "2500 Mission St 2nd Flr" -> { number: 2500, street: 'MISSION ST', name: 'MISSION', unit: '2ND FLR' }
export function parse(text) {
  const w = (tidy(text) ?? '').toUpperCase().replace(/[.,]/g, ' ').replace(/#\s*/g, '#').replace(/^(\d+)\s*-\s*\d+(?=\s)/, '$1').split(/\s+/).filter(Boolean), m = /^(\d+)(?:-\d+)?([A-Z]|1\/2)?$/.exec(w[0] ?? ''); if (!m) return null; let i = 1; if (/^[A-F]$|^1\/2$/.test(w[i] ?? '') && w.length > i + 2) i++;
  const name = []; let kind = null; for (; i < w.length; i++) { const q = KIND[w[i]] ?? w[i]; if (name.length && KINDS.has(q) && !(q === 'ST' && name.length === 0)) { kind = q; i++; break; } if (name.length && UNIT.test(w[i])) break; name.push(w[i] === 'SAINT' ? 'ST' : w[i].replace(/^0+(?=\d)/, '')); } if (!name.length) return null;
  const unit = w.slice(i).filter(q => !/^(STE|SUITE|SUIT|UNIT|APT|APARTMENT|NO)$/.test(q)).join(' ').replace(/^#/, '') || null; return { number: +m[1], suffix: m[2] ?? null, name: name.join(' '), kind, street: name.join(' ') + (kind ? ' ' + kind : ''), unit };
}
export function places() {
  const A = load('addresses'), B = load('buildings'), byKey = new Map(B.map(b => [b.key, b])), find = new Finder(B), exact = new Map(), loose = new Map(), add = (m, k, a) => { const l = m.get(k); if (l) l.push(a); else m.set(k, [a]); };
  for (const a of A) { const p = parse(`${a.number} ${a.street}`); if (!p) continue; add(exact, p.number + ' ' + p.street, a); add(loose, p.number + ' ' + p.name, a); }
  // A point from the source decides between equal addresses and stands in when the address is unknown.
  return (text, lon = null, lat = null) => {
    const p = parse(text), at = lon !== null && lat !== null && Number.isFinite(+lon) ? place(lon, lat) : null, near = l => at && l.length > 1 ? l.reduce((m, a) => Math.hypot(a.x - at[0], a.z - at[1]) < Math.hypot(m.x - at[0], m.z - at[1]) ? a : m) : l[0];
    let a = null, how = null; if (p) { const l = exact.get(p.number + ' ' + p.street) ?? loose.get(p.number + ' ' + p.name); if (l) { a = near(l); how = 'address'; } }
    if (a && at && Math.hypot(a.x - at[0], a.z - at[1]) > 400) { a = null; how = null; } let b = a ? byKey.get(a.building) ?? null : null; if (!a && at) { b = find.near(at[0], at[1], 12); how = b ? 'point' : 'place only'; }
    return { how, number: p?.number ?? null, street: a?.street ?? null, unit: p?.unit ?? null, address: a?.address ?? null, building: b?.key ?? null, lot: a?.lot ?? b?.lot ?? null, x: a ? a.x : at?.[0] ?? null, z: a ? a.z : at?.[1] ?? null, hood: a?.hood ?? null, zip: a?.zip ?? null, house: b, segment: a?.segment ?? null };
  };
}

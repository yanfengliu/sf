// People: everybody who is out near the camera (residents.js) and the riders on the cable cars, all in the bodies of one crowd.
import { createCrowd, CLIPS } from '../assets/folk.js';
import { GROUND } from '../heights.js';
import { Clear } from '../clear.js';
import { load } from '../load.js';
import { residents } from './residents.js';

const hyp = Math.hypot, rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export async function folk(sf, engine, { steps, cable = [] }) {
  // Steps need exact treads underfoot, so the crooked block has a finer height grid (steps) than the rest.
  const foot = (x, z) => { const k = steps.kind(x, z); if (k === GROUND.STAIR) { const i = Math.floor((x - steps.box[0]) / steps.res), j = Math.floor((z - steps.box[1]) / steps.res); return steps.h[j * steps.W + i]; } return sf.groundAt(x, z); };
  const [crowd, free] = await Promise.all([createCrowd(engine, { ground: foot }), load('clear.bin', 'clear').then(g => new Clear(g), () => new Clear({ box: [0, 0], res: 1, W: 0, H: 0 }))]), R = rng(77), grown = crowd.A.people.filter(p => !p.it.child).map(p => p.id), last = [], who = () => { let id = grown[0]; for (let i = 0; i < 12; i++) { id = grown[Math.floor(R() * grown.length)]; if (!last.includes(id)) break; } last.push(id); if (last.length > 22) last.shift(); return id; };
  crowd.space = (x, z) => free.at(x, z);
  // ---- riders on the cable cars
  for (const car of cable) { const A = car.actor, M = car.matrix; const ride = r => { const sit = r.pose === 'sit'; crowd.addPassenger({ variant: who(), clip: sit ? (R() < 0.2 ? 'sitphone' : 'sit') : CLIPS[r.pose] ? r.pose : r.hold?.length ? 'hold' : 'look', matrix: M, x: r.p[0], y: r.p[1], z: r.p[2], heading: r.heading, pole: r.hold?.[0] ?? null, drop: sit ? r.p[1] - r.floor : undefined, phase: R() * 40 }); };
    for (const r of A.seats) if (R() < (r.place === 'bench' ? 0.9 : 0.6)) ride(r); for (const r of A.standing) if (/gripman|conductor/.test(r.place) || R() < (r.place === 'board' ? 0.5 : 0.45)) ride(r); }
  { const c = engine.camera.position.clone(); let t = sf.clock - 16 / 60; for (const car of cable.slice(0, 2)) { const e = car.matrix.elements; engine.camera.position.set(e[12] + 3, e[13] + 2, e[14]); for (let k = 0; k < 4; k++) crowd.update(1 / 60, t += 1 / 60); } engine.camera.position.copy(c); } // a dry run up to this very moment: motion unpacked and code warmed up before the first picture
  const out = crowd.residents = await residents(sf, engine, crowd, foot), step = crowd.update.bind(crowd); crowd.update = (dt, clock) => { out.update(dt, clock); step(dt, clock); }; const calm = crowd.settle.bind(crowd); crowd.settle = async first => { if (!first) { const sharp = crowd.A.sharpen(true); /* the poses of people who sit come only after this has been asked for: waiting for them first would never end */ await out.settle(); await sharp; } return calm(first); };
  // ---- picking
  crowd.find = p => { let b = null, bd = 0.62; for (const q of crowd.riders) { const d = hyp(p.x - q.x, p.z - q.z); if (d < bd && p.y > q.y - 0.7 && p.y < q.y + 2.1) { bd = d; b = q; } } if (!b) return out.find(p); return { near: 0.05, title: 'Cable car rider', text: 'Powell–Hyde line', top: [b.x, b.y + 2.1, b.z], y0: b.y, y1: b.y + 2, round: [b.x, b.z, 0.46], follow: o => { const s = b.clip?.startsWith('sit') ? 1.2 : b.b.H; o.round = [b.x, b.z, 0.46]; o.y0 = b.y - (b.clip?.startsWith('sit') ? 0.5 : -0.04); o.y1 = b.y + s + 0.1; o.top = [b.x, b.y + s + 0.3, b.z]; } }; };
  console.log('[sf] people', crowd.riders.length, 'riding'); return crowd;
}

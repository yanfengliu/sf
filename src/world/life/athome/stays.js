// The stays of everybody in a house as one list of numbers, so that sending a tower full of people from the helper to the page costs nothing. One line a stay, FIELDS numbers: see pack().
import { DOING } from './doing.js';
export const FIELDS = 14, F = { FROM: 0, UNTIL: 1, DO: 2, ROOM: 3, PLACE: 4, CLIP: 5, HEADING: 6, SEAT: 7, LIGHT: 8, X: 9, Y: 10, Z: 11, ON: 12, GROUP: 13 };

// S: what settle() in link.js answers, shape: the function there. → { people, stays, clips, ons, guests }: clips and ons are the names of the poses and the sizes they need, each kept once
// guests: whoever is somewhere just once that day, as in a restaurant, where hundreds come and go: { first, from, until, look, tall, age, sex, home, p: a number each, looks: names of the bodies }. The stay of number k is line first + k; the page makes somebody of them only while they are there. null: there are none
export function pack(S, shape) {
  const once1 = (h, x) => h.many && x.stays.length === 1, G = [], people = [], clips = [], ons = [], at = new Map(), n = S.homes.reduce((s, h) => s + h.people.reduce((s, x) => s + x.stays.length, 0), 0), stays = new Float64Array(n * FIELDS), once = (l, v, k) => { if (!at.has(k)) { at.set(k, l.length); l.push(v); } return at.get(k); }; let o = 0;
  const write = (h, x, e) => { const q = shape(h, x, e); stays.set([e.from, e.until, e.do, q.room, q.place ?? -1, q.clip ? once(clips, q.clip, q.clip) : -1, q.heading, q.seat, q.light, q.x ?? 0, q.y ?? 0, q.z ?? 0, q.clip ? once(ons, { ...q.on, kind: q.kind }, q.kind + JSON.stringify(q.on)) : -1, e.group ?? 0], o); o += FIELDS; };
  for (const h of S.homes) for (const x of h.people) {
    if (once1(h, x)) { if (x.stays[0].clip) G.push([h, x]); continue; } // who found no seat is not to be seen
    people.push({ p: x.p, look: x.look ?? null, tall: x.tall, age: x.age, sex: x.sex, guest: !!x.guest, home: h.id, mate: x.mate >= 0 ? h.people[x.mate]?.p ?? -1 : -1, first: o / FIELDS, n: x.stays.length });
    for (const e of x.stays) write(h, x, e);
  }
  let guests = null; if (G.length) { const m = G.length, looks = [], num = (T, f) => T.from(G, ([h, x]) => f(x, h)); guests = { first: o / FIELDS, looks, from: num(Float32Array, x => x.stays[0].from), until: num(Float32Array, x => x.stays[0].until), look: num(Uint8Array, x => once(looks, x.look, 'b' + x.look)), tall: num(Uint8Array, x => x.tall ?? 180), age: num(Uint8Array, x => x.age), sex: num(Uint8Array, x => x.sex), home: num(Int32Array, (x, h) => h.id), p: num(Float64Array, x => x.p) }; void m; for (const [h, x] of G) write(h, x, x.stays[0]); }
  return { people, stays: o < stays.length ? stays.slice(0, o) : stays, clips, ons, guests };
}

// Line s of what pack() made, as the drawing wants it: { person, home, room, place, act, clip, heading, seat, light, x, y, z, on, kind, from, until, group }
export function line(H, q, s) {
  const A = H.stays, o = s * FIELDS, c = A[o + F.CLIP], { kind, ...on } = H.ons[A[o + F.ON]] ?? {};
  return { person: q.id ?? q.p, home: q.home, room: A[o + F.ROOM], place: A[o + F.PLACE] < 0 ? null : A[o + F.PLACE], act: DOING[A[o + F.DO]], clip: c < 0 ? null : H.clips[c], heading: A[o + F.HEADING], seat: A[o + F.SEAT], light: A[o + F.LIGHT], x: A[o + F.X], y: A[o + F.Y], z: A[o + F.Z], on, kind, from: A[o], until: A[o + F.UNTIL], group: A[o + F.GROUP] };
}

// The stay somebody is at home for at second T, as a line, or -1: they are out. was: the line it was before, where the search begins.
export function now(H, q, T, was = -1) {
  const A = H.stays, end = q.first + q.n; let s = was >= q.first && was < end && A[was * FIELDS] <= T ? was : q.first; for (; s < end; s++) { const o = s * FIELDS; if (A[o] > T) return -1; if (A[o + F.UNTIL] > T) return s; } return -1;
}

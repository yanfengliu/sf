// Who somebody is and what their whole day looks like, put together again from the page files (tools/bake/life/cards.mjs, days.mjs): numbers there, sentences here. Used by the helper (near.worker.js) when somebody is clicked or followed.
//   const C = new Cards(get)            get(file) → the items of a file under world/life/, or null when there is none
//   await C.card(id, day)               { id, name, age, text, what: 'barista', home, work, family: [id …], units … }, null when nothing is known
//      home   { x, z, door: [x, z, heading], at: 'Filbert Street, Russian Hill' } or { town: 'Oakland' }      heading: where the door looks, atan2(east, south), as people have it
//      work   { x, z, door, name: 'Caffe Trieste', what: 'barista', at } or { town, name, what } or null; the home for whoever works there, the camp or nursery of a child
//   await C.space(ids, x, z, day, T)   [x, z]: where a car of one of these people stands along the curb near a point at T; null when it stands in none of the spaces
//   await C.owner(x, z, day, T)         { id, from, until, kind }: whose car stands along the curb at a point (within 2.5 m) at T, since when, until when (seconds after 04:00), and why there: 0 home, 1 work, 2 a visit; null when nobody knows
//   await C.day(id, day)                [{ t, end, text, bare, now, why, way, note, act, means, lines, from, to }], t and end in seconds after 04:00; from, to: the place { x, z, door, name, at, place | town | home | work }, of a way where it leads
//                                       bare: the text without who is with them, with: how many of the household or party that are, mates: their numbers; names: everybody named in it, spots: every place, of a ride the first and the last one; means: how they got there (MEANS in src/life/short.js), lines: 'the 45 bus' …; .off why they do not work, .camp the camp or nursery of a child
import { a as article, describe, kin } from '../../life/card.js'; import { MEANS } from '../../life/short.js'; import { boxOf, sheetAt, sheetsNear } from '../sheets.js'; import { Often, Read, Said, Tables, day as lines512 } from './squeeze.js';
const PER = 512, TAU = Math.PI * 2, DAY = 86400, minutes = m => m < 100 ? `${Math.max(1, m)} min` : `${Math.floor(m / 60)} h${m % 60 > 4 ? ` ${m % 60} min` : ''}`, arrays = it => { const o = { ...it }; delete o.data; for (const [k, d] of Object.entries(it.data)) o[k] = d.array ?? d; return o; };

export class Cards {
  constructor(get) { this.get = get; this.kept = new Map(); }
  #file(f, make) { let p = this.kept.get(f); if (p) { this.kept.delete(f); this.kept.set(f, p); return p; } p = this.get(f).then(items => items && make(items)).catch(e => { this.kept.delete(f); /* try again the next time */ console.warn('[sf] life:', e.message); return null; }); this.kept.set(f, p); if (this.kept.size > 48) for (const k of this.kept.keys()) if (k !== 'names.bin') { this.kept.delete(k); break; } return p; }
  names() { return this.#file('names.bin', items => arrays(items[0])); }
  // ---- places
  said(N, i) { return N.places[i] || article(N.kinds[N.pk[i]]) + this.on(N, N.ps[i]); }
  on(N, c) { return N.corners[c] ? ' on ' + N.corners[c] : ''; }
  at(N, corner, hood) { return [N.streets[N.cs[corner]], N.hoods[hood]].filter(Boolean).join(', '); }
  place(N, i) { const x = N.px[i * 2] / 2, z = N.px[i * 2 + 1] / 2; return { x, z, door: [x + N.pd[i * 2] / 2, z + N.pd[i * 2 + 1] / 2, N.pa[i] / 256 * TAU], name: N.places[i] || N.kinds[N.pk[i]], at: this.at(N, N.ps[i], N.ph[i]), ...(N.po?.[i] && { open: true }) }; }

  // ---- people: 512 to a file, by household
  #block(k) { return this.#file(`cards/${k}.bin`, items => { const H = arrays(items[0]), Q = arrays(items[1]), unit = new Uint16Array(Q.pa.length), from = []; let r = 0; for (let u = 0; u < H.hn.length; u++) { from.push(r); unit.fill(u, r, r += H.hn[u]); } return { H, Q, unit, from, first: Q.first, n: Q.pa.length }; }); }
  #guests(k, day) { return this.#file(`cards/${day}/${k}.bin`, items => arrays(items[0])); }
  #work(N, Q, r) { const w = Q.pw[r], j = Q.pj[r]; return w ? N.works[w - 1].replace('\x01', () => this.said(N, j)).replace('\x02', () => this.on(N, N.ps[j])).replace('\x03', () => N.towns[j]) : ''; }
  // One row of a file as card.js wants it.
  #row(N, B, r) { const Q = B.Q, b = Q.po[r]; return { id: B.first + r, name: N.first[Q.pn[r]], age: Q.pa[r], sex: Q.ps[r] & 3, wed: !!(Q.ps[r] & 4), rel: Q.pr[r], work: this.#work(N, Q, r), from: b ? N.born[b - 1].replace('\x01', 1900 + Q.py[r]) : '' }; }
  // Somebody and everybody who lives with them, also when the household goes on in the next file.
  async #home(N, id) {
    const B = await this.#block(id >> 9); if (!B || id - B.first >= B.n) return null; const u = B.unit[id - B.first], H = B.H, all = []; if (H.hk[u] === 0) { if (u === 0 && H.before) { const A = await this.#block((id >> 9) - 1); if (A) for (let r = A.n - H.before; r < A.n; r++) all.push(this.#row(N, A, r)); } for (let r = B.from[u]; r < B.from[u] + H.hn[u]; r++) all.push(this.#row(N, B, r)); if (u === H.hn.length - 1 && H.after) { const A = await this.#block((id >> 9) + 1); if (A) for (let r = 0; r < H.after; r++) all.push(this.#row(N, A, r)); } } else all.push(this.#row(N, B, id - B.first)); return { B, u, H, all, me: all.find(q => q.id === id) };
  }
  async card(id, day) {
    const N = await this.names(); if (!N) return null; if (id >= (this.people ?? Infinity)) return this.#visitor(N, id, day); const o = await this.#home(N, id); if (!o) return null; const { B, u, H, all, me } = o, kind = H.hk[u], x = H.hx[u * 2] / 2, z = H.hx[u * 2 + 1] / 2, r = id - B.first, Q = B.Q, w = Q.pw[r], j = Q.pj[r];
    const home = kind === 2 ? { town: H.hf[u] === 255 ? '' : N.towns[H.hf[u]] } : { x, z, door: [x + H.hd[u * 2] / 2, z + H.hd[u * 2 + 1] / 2, H.ha[u] / 256 * TAU], at: this.at(N, H.hc[u], H.hh[u]) }, words = kind === 2 ? home : kind === 1 ? { hall: N.halls[H.hf[u]] + this.on(N, H.hc[u]) } : { flat: N.flats[H.hf[u] >> 1] + this.on(N, H.hc[u]), rented: !!(H.hf[u] & 1), dog: H.hw[u] ? N.dogs[H.hw[u] - 1] : '' };
    const said = w ? N.works[w - 1] : '', what = said.split(/ at (?=an? |the |\x01)|,? works (?:on their own account )?from home| in private homes/)[0], firm = / at an? ([^,\x01-\x03]*?)(?: in )?(?:[\x02\x03]|$)/.exec(said)?.[1]; let work = null; if (said.includes('\x03')) work = { town: N.towns[j], name: firm ?? '', what }; else if (j !== 65535) { work = { ...this.place(N, j), place: j, what }; if (firm) work.name = firm; } else if (/from home/.test(said) && kind < 2) work = { ...home, name: 'at home', what };
    return { id, name: me.name, age: me.age, text: describe(me, all, words).text, kin: q => { const x = all.find(o => o.id === q); return x ? kin(me, x) : ''; }, what, home: kind === 2 && !home.town ? { town: 'outside the Bay Area' } : home, work, firm: this.#firm(N, Q, r), family: all.filter(q => q.id !== id).map(q => q.id), ids: all.map(q => q.id), called: all.map(q => q.name), car: H.hv[u] ? { model: N.models[H.hv[u] - 1], paint: H.hp[u], many: H.hm[u] } : null };
  }
  #firm(N, Q, r) { return / at (.*)$/.exec(this.#work(N, Q, r))?.[1] ?? ''; }
  async #visitor(N, id, day) {
    const B = await this.#guests(id >> 9, day), r = id - (B?.first ?? 0), text = B?.texts[r]; if (!text) return null; const first = id - B.vf[r], ids = Array.from({ length: B.vn[r] }, (_, i) => first + i), called = await Promise.all(ids.map(async q => { const A = q >> 9 === id >> 9 ? B : await this.#guests(q >> 9, day); return /^[^,]*/.exec(A?.texts[q - A.first] ?? '')[0]; })), from = B.from[B.vt[r]], hotel = B.vh[r] ? { ...this.place(N, B.vh[r] - 1), place: B.vh[r] - 1 } : null;
    return { id, name: called[id - first], age: +/, (\d+)/.exec(text)?.[1] || 0, text, kin: () => '', what: '', home: hotel ?? { town: from }, from, work: null, firm: '', family: ids.filter(q => q !== id), ids, called, car: null, visitor: true };
  }

  // ---- cars along the curbs, by sheet
  // The curbs of a sheet with whoever leaves a car there that day.
  #curbs(n, day) { return this.#file(`parked/${day}/${n}.bin`, items => { const C = arrays(items[0]), f = C.from = new Uint32Array(C.pn.length + 1); C.pn.forEach((v, i) => { f[i + 1] = f[i] + v; }); return C; }); }
  // Where a car of these people stands along the curb at T, not far from a point: [x, z], or null when it has no space there (it is in a garage).
  async space(ids, x, z, day, T, reach = 620) {
    const s = T / 600; let best = null, low = reach; for (const n of new Set(sheetsNear(x, z, reach))) { const C = await this.#curbs(n, day); if (!C) continue; const [x0, z0] = boxOf(n); for (let i = 0; i < C.pn.length; i++) for (let k = C.from[i]; k < C.from[i + 1]; k++) if (s >= C.pa[k] && s < C.pb[k] && ids.includes(C.po[k])) { const a = C.px[i] / 10 + x0, b = C.pz[i] / 10 + z0, d = Math.hypot(a - x, b - z); if (d < low) { low = d; best = [a, b]; } } } return best;
  }
  async owner(x, z, day, T) {
    const n = sheetAt(x, z), C = n && await this.#curbs(n, day); if (!C) return null; const [x0, z0] = boxOf(n); let best = -1, low = 2.5; for (let i = 0; i < C.pn.length; i++) { const d = Math.hypot(C.px[i] / 10 + x0 - x, C.pz[i] / 10 + z0 - z); if (d < low) { low = d; best = i; } }
    if (best >= 0) for (let k = C.from[best]; k < C.from[best + 1]; k++) if (C.pa[k] * 600 <= T && T < C.pb[k] * 600) return { id: C.po[k], from: C.pa[k] * 600, until: C.pb[k] * 600, kind: C.pk[k] }; return null;
  }

  // ---- days
  #list(day) { return this.#file(`days/${day}.bin`, items => { const L = arrays(items[0]); return Object.assign(L, { said: new Said(L.list), T: Tables.open(items[1].data), at: { places: new Often(L.places) } }); }); }
  #days(k, day) { return this.#file(`days/${day}/${k}.bin`, async items => { const L = await this.#list(day); if (!L) return null; const { b, own, first } = arrays(items[0]), D = lines512(new Read(b, L.T), { own, first }, L.said, L.at), n = D.dn.length, from = D.from = new Uint32Array(n + 1); for (let i = 0; i < n; i++) from[i + 1] = from[i] + D.dn[i]; D.at = {}; return D; }); }
  // Where in the other lists the numbers of line i begin: they stand there in the order of the lines.
  #count(L, D) { if (D.marks) return D.marks; const n = D.dn.length, M = D.marks = new Uint32Array((n + 1) * 11), c = new Uint32Array(11), sum = new Map(), of = no => { let h = sum.get(no); if (!h) { h = [0, 0, 0, 0, 0, 0]; for (const t of this.#types(L, D, no)) { const k = 'NFPSCLD'.indexOf(t); if (k >= 0) h[k < 3 ? k : k < 5 ? 3 : k - 1]++; } sum.set(no, h); } return h; }; for (let p = 0; p < n; p++) { M.set(c, p * 11); for (let i = D.from[p]; i < D.from[p + 1]; i++) { const r = D.dr[i], h = of(D.dp[i]); c[r ? 9 : 8]++; if (r === 3) c[0]++; else if (r === 5) c[1]++; else if (r === 4) c[2]++; for (let k = 0; k < 6; k++) c[k < 5 ? 3 + k : 10] += h[k]; } } M.set(c, n * 11); return M; }
  #text(L, D, no) { return no < L.list.length ? L.list[no] : D.own[no - L.list.length]; }
  #types(L, D, no) { const s = this.#text(L, D, no); return s.slice(2, s.indexOf('|', 2)); }
  async day(id, day, who = null) {
    const [N, L, D, me] = await Promise.all([this.names(), this.#list(day), this.#days(id >> 9, day), who ?? this.card(id, day)]); if (!N || !L || !D || !me) return null; const p = id - D.first, n = D.dn[p]; if (!n) return []; const c = this.#count(L, D).slice(p * 11, p * 11 + 11), out = []; let camp = null; for (let i = 0; i < D.dk.length; i += 2) if (D.dk[i] === p) camp = D.dk[i + 1]; let t = 0, here = { ...me.home, name: 'home', home: true };
    for (let i = D.from[p]; i < D.from[p + 1]; i++) {
      const s = this.#text(L, D, D.dp[i]), code = s.charCodeAt(1) - 48, note = s[0] === '2', way = s[0] === '1', [types, then = '', now = '', why = ''] = [s.slice(2, s.indexOf('|', 2)), ...s.slice(s.indexOf('|', 2) + 1).split('|')], r = D.dr[i], lines = [], with_ = [], from = here; let to = here, place = -1; t += r ? D.dt[c[9]++] * 60 : D.d5[c[8]++] * 300;
      if (r === 1) to = { ...me.home, name: 'home', home: true }; else if (r === 2) { to = me.work ? { ...me.work, work: true } : {}; } else if (r === 3) { place = D.dq[c[0]++]; to = { ...this.place(N, place), place, said: this.said(N, place) }; } else if (r === 5) { const w = D.dw[c[1]++]; to = { town: w === 255 ? 'out of town' : N.towns[w] }; } else if (r === 4) { const k = c[2]++, x = D.dx[k * 2] / 2, z = D.dx[k * 2 + 1] / 2; to = { x, z, door: [x + D.dy[k * 2] / 2, z + D.dy[k * 2 + 1] / 2, D.da[k] / 256 * TAU], name: '', at: N.streets[N.cs[D.dc[k]]] ?? '', corner: N.corners[D.dc[k]] }; } else if (r === 6) to = {};
      const word = {}; [...types].forEach((q, k) => { const h = String.fromCharCode(k + 1); word[h] = q === 'A' ? to.place >= 0 ? this.said(N, to.place) : to.name ?? '' : q === 'W' ? me.firm : q === 'N' ? (with_.push(me.ids[D.sn[c[3]]]), me.called[D.sn[c[3]++]] ?? '') : q === 'F' ? N.first[D.sf[c[4]++]] : q === 'P' ? this.said(N, D.sp[c[5]++]) : q === 'S' ? L.stops[D.ss[c[6]++]] : q === 'C' ? N.corners[D.ss[c[6]++]] : q === 'L' ? (lines.push(L.lines[D.sl[c[7]]]), L.lines[D.sl[c[7]++]]) : q === 'D' ? minutes(D.sd[c[10]++]) : q === 'Q' ? to.corner ?? '' : q === 'H' ? me.home?.town ?? '' : '\x7f'; });
      const those = l => [...types].flatMap((q, k) => l.includes(q) ? [word[String.fromCharCode(k + 1)]] : []), mates = [...types].map((q, k) => q === 'N' ? String.fromCharCode(k + 1) : '').join(''), bare = mates ? then.replace(new RegExp(` with (?:[${mates}](?:, | and )?)+(?= \\(|$)`), '') : then, fill = s => s.replace(/[\x01-\x1f]/g, h => word[h] ?? h); out.push({ t, end: 0, text: fill(then), bare: fill(bare), with: then.length > bare.length ? mates.length : 0, now: fill(now), why: way ? '' : fill(why), vehicle: way ? why : '', mates: then.length > bare.length ? with_ : [], names: those('NF'), spots: those('APC'), way, note, act: way ? -1 : code, means: way ? code : 0, lines, from, to }); if (!note) here = to;
    }
    let end = DAY; for (let i = out.length - 1; i >= 0; i--) { const q = out[i]; q.end = q.note ? q.t : end; if (!q.note) end = q.t; const m = `(${minutes(Math.round((q.end - q.t) / 60))})`; q.text = q.text.replace('\x7f', m); q.bare = q.bare.replace('\x7f', m); q.now = q.now.replace('\x7f', m); } out.off = L.off[(D.df[p] || 0)] ?? ''; out.camp = camp === null ? null : { ...this.place(N, camp), what: '' }; return out;
  }
}

// The city as the simulation sees it: people, homes, places, ways between them. Opened from the files of tools/bake/life; nothing in here changes during a day.
//   A place where one can be has one number, a "loc": a row of places, a home, a hall (dormitory, nursing home), a gate to the outside, a building where work is done, or somewhere out of town.
import { unpack } from '../world/pack.js'; import { Walk, Drive } from './net.js'; import { Transit } from './transit.js'; import { KINDS, WARE, says, whom, plain, dear } from './kinds.js'; import { hash, roll } from './rand.js'; import { nameOf, ORIGIN } from './origins.js'; import { GATES, TOWN, townOf, longer } from './gates.js'; import { slow, bridge } from './lines.js'; import { roster } from './roster.js'; import { NEED } from './needs.js'; import { tradeOf } from './trades.js';
const HOOD = { 'Lincoln Park / Ft. Miley': 'Lincoln Park', 'Laurel Heights / Jordan Park': 'Laurel Heights', 'Downtown / Union Square': 'Union Square', 'Aquatic Park / Ft. Mason': 'Aquatic Park', 'Fishermans Wharf': 'Fisherman’s Wharf', 'St. Marys Park': 'St. Mary’s Park', 'Candlestick Point SRA': 'Candlestick Point', 'Presidio National Park': 'Presidio', 'Haight Ashbury': 'Haight-Ashbury' }; // what people call these neighborhoods
export const AT = { HOME: 1e5, HALL: 5e5, GATE: 6e5, SITE: 7e5, STOP: 8.8e5, AWAY: 9e5, FAR: 900999, ROOM: 2e6 }; // where each kind of loc begins; AWAY + number in TOWN, FAR: beyond them; ROOM + place * 1024 + number: a hotel room
export const locKind = l => l < AT.HOME ? 'place' : l < AT.HALL ? 'home' : l < AT.GATE ? 'hall' : l < AT.SITE ? 'gate' : l < AT.STOP ? 'site' : l < AT.AWAY ? 'stop' : l < AT.ROOM ? 'away' : 'room';
export const homeLoc = h => AT.HOME + h, roomLoc = (place, n) => AT.ROOM + place * 1024 + n, roomPlace = l => Math.floor((l - AT.ROOM) / 1024);
const HANDS = new Set(['kitchen', 'serve', 'clean', 'garden', 'salon', 'fun', 'shop', 'guard', 'rescue', 'medic', 'care', 'haul', 'make', 'fix', 'build', 'post', 'drive', 'army', 'sea']), PAPER = new Set([3245, 3515, 3646]); // therapists by video, records and transcripts
export class World {
  static async open(files, seed = 1) { const [life, jobs, walk, transit, drive] = await Promise.all(['life', 'jobs', 'walk', 'transit', 'drive'].map(async n => unpack(await files(n)))); return new World(life, jobs, walk, transit, drive, seed); }
  constructor(life, jobs, walk, transit, drive, seed) {
    this.seed = seed; this.walk = new Walk(walk); this.transit = new Transit(transit, this.walk); this.drive = new Drive(drive); const get = (items, name) => { const it = items.find(i => i.name === name), o = { ...it }; for (const [k, v] of Object.entries(it.data)) o[k] = v.array; delete o.data; return o; };
    this.r = get(life, 'people'); this.f = get(life, 'families'); const homes = get(life, 'homes'), halls = get(life, 'halls'); this.house = get(life, 'houses'); this.place = get(life, 'places'); const known = get(life, 'known'), names = get(life, 'names'); this.names = names.list.map(n => n && /""|`/.test(n) ? n.replace(/"{2,}/g, '"').replace(/`/g, '’') : n); this.hoods = names.hoods.map(n => HOOD[n] ?? n); this.customs = life.find(i => i.name === 'customs')?.list ?? []; this.blocks = names.bxz.length / 2; this.bxz = names.bxz; this.bmid = names.bmid;
    this.known = known; this.prices = new Map((known.prices ?? []).map(q => [q[0], q])); this.nNeeds = known.needs.length; this.needAt = Object.fromEntries(NEED.map((n, i) => [n, known.needs.indexOf(n)])); this.kinds = this.place.kinds; this.nPlaces = this.place.pkind.length; this.nHomes = homes.rec.length; this.homeRec = homes.rec; this.homeHouse = homes.house; this.halls = halls; const jb = get(jobs, 'jobs'), cm = get(jobs, 'commuters'), vi = get(jobs, 'visits');
    // Numbers of people: residents home by home, then the halls, then commuters. Visitors of the day come after (sim).
    const first = this.first = new Uint32Array(this.nHomes + 1); for (let i = 0; i < this.nHomes; i++) first[i + 1] = first[i] + this.f.np[homes.rec[i]]; this.inHomes = first[this.nHomes]; this.nResidents = this.inHomes + halls.hallrec.length; this.nPeople = this.nResidents + cm.rec.length; this.commuters = cm; this.visits = vi;
    const rec = this.rec = new Uint16Array(this.nPeople), homeOf = this.homeOf = new Int32Array(this.nPeople).fill(-1); for (let i = 0; i < this.nHomes; i++) { const a = this.f.first[homes.rec[i]]; for (let k = first[i]; k < first[i + 1]; k++) { rec[k] = a + k - first[i]; homeOf[k] = i; } } rec.set(halls.hallrec, this.inHomes); const local = life[0].local; for (let i = 0; i < cm.rec.length; i++) rec[this.nResidents + i] = 0; this.local = local;
    this.job = new Int32Array(this.nPeople).fill(-1); this.pos = new Int16Array(this.nPeople).fill(-1); this.job.set(jb.place); this.pos.set(jb.pos); this.job.set(cm.place, this.nResidents); this.pos.set(cm.pos, this.nResidents); this.#commuterRecords(cm.rec);
    // Who works where, who comes to which home. Everybody by workplace, with or without a post on its roster:
    const wf = this.wfirst = new Uint32Array(this.nPlaces + 1); for (let p = 0; p < this.nPeople; p++) if (this.job[p] >= 0) wf[this.job[p] + 1]++; for (let i = 0; i < this.nPlaces; i++) wf[i + 1] += wf[i]; { const at = wf.slice(); this.wlist = new Uint32Array(wf[this.nPlaces]); for (let p = 0; p < this.nPeople; p++) if (this.job[p] >= 0) this.wlist[at[this.job[p]]++] = p; }
    this.staff = new Map(); for (let p = 0; p < this.nPeople; p++) if (this.pos[p] >= 0) { const l = this.staff.get(this.job[p]); if (l) l.push(p); else this.staff.set(this.job[p], [p]); } this.visitsOf = new Map(); this.visitsTo = new Map(); for (let i = 0; i < vi.who.length; i++) { for (const [m, k] of [[this.visitsOf, vi.who[i]], [this.visitsTo, vi.home[i]]]) { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } }
    this.ages = new Uint8Array(this.nPeople); this.byWay = new Uint8Array(this.nPeople); this.rosters = new Map(); this.junctions = new Map(); this.gates = GATES.map(g => { const e = this.walk.near(g.x, g.z, null, 400); return { ...g, spot: e.edge * 256 + Math.round(e.t * 255) }; }); this.bySpot = new Map();
    // Alamo Square's old map point is in the dog run. Use the path up
    // the east lawn for a walk or a picnic. A route and its standing
    // places must finish together, including with the older place table.
    const park = this.names.indexOf('Alamo Square'), i = park < 0 ? -1 : this.place.pname.indexOf(park);
    if (i >= 0 && this.kind(i) === 'sight' && this.place.pxz[2 * i] < -1300) {
      const x = -1212, z = 2844, e = this.walk.near(x, z, null, 20);
      if (e) {
        this.place.pxz[2 * i] = x; this.place.pxz[2 * i + 1] = z;
        this.place.pdoor[i] = e.edge * 256 + Math.round(e.t * 255);
      }
    }
  }
  #commuterRecords(rows) { // rows of the person table of outside.json: their families stand together in life.bin in the order of the household table, so look the row up once
    const n = this.r.age.length - this.local; if (this.r.outrow) { for (let i = 0; i < rows.length; i++) this.rec[this.nResidents + i] = this.r.outrow[rows[i]]; } else for (let i = 0; i < rows.length; i++) this.rec[this.nResidents + i] = this.local + rows[i] % n;
  }
  // ---- people
  isResident(p) { return p < this.nResidents; }
  isCommuter(p) { return p >= this.nResidents && p < this.nPeople; }
  members(h) { const o = []; for (let k = this.first[h]; k < this.first[h + 1]; k++) o.push(k); return o; }
  get(p, col) { return this.r[col][this.rec[p]]; }
  // Work that needs hands, or people in front of one, is not done at home, whatever was told in the years when much was closed.
  #hands(p) { const o = this.get(p, 'occ'); return HANDS.has(tradeOf(o).group) && !PAPER.has(o) || o >= 2300 && o < 2350 || o === 2545 || o === 2555 || o === 5400 || o === 5160 || o === 5410; }
  // How somebody gets to work. The records are of 2020 to 2024, when 30 of 100 worked at home; in 2024 alone it was 20. So four of ten who have a desk in the city go there again, by the way that suits the distance.
  way(p) { let w = this.byWay[p]; if (w) return w - 1; w = this.get(p, 'way'); const j = this.job[p]; if (w === 11 && j >= 0 && (this.#hands(p) || roll(this.seed, 'back in the office', p) < 0.42)) { const h = this.homeOf[p], s = h >= 0 ? this.onFoot(homeLoc(h), j) : 9e9, u = roll(this.seed, 'gets there', p); w = s < 1500 ? 10 : s < 3000 && u < 0.12 ? 9 : h >= 0 && this.f.cars[this.homeRec[h]] > 0 && u > 0.62 ? 1 : 2; } this.byWay[p] = w + 1; return w; }
  // The streets somebody takes on foot: near enough the shortest way, but each has streets they like better, and others for the way back. → the pieces of Walk.path
  path(p, a, b) { const A = this.spot(a), B = this.spot(b); return A < 0 || B < 0 ? null : this.walk.path(A, B, p * 2 + 1 + (a < b ? 1 : 0)); }
  // The same record stands for several families: grown-ups differ by up to three years.
  age(p) { let a = this.ages[p]; if (!a) this.ages[p] = a = this.#age(p) + 1; return a - 1; }
  #age(p) { const a = this.r.age[this.rec[p]]; if (a < 26 || a > 88) return a; const h = this.homeOf[p], d = Math.floor(roll(this.seed, 'age', h < 0 ? p + 1e6 : h) * 7) - 3; return a >= 62 && a <= 68 ? a : Math.max(25, a + d); }
  sex(p) { return this.r.sex[this.rec[p]]; }
  origin(p) { return this.r.origin[this.rec[p]]; }
  name(p) { const h = this.homeOf[p], n = nameOf(this.origin(p), this.sex(p), this.age(p), this.r.abroad[this.rec[p]], roll(this.seed, 'name', p)); if (h < 0) return n; for (let k = this.first[h]; k < p; k++) if (this.sex(k) === this.sex(p)) { let t = 0, m = n; while (this.name(k) === m && t < 6) m = nameOf(this.origin(p), this.sex(p), this.age(p), this.r.abroad[this.rec[p]], roll(this.seed, 'name again', p, ++t)); if (m !== n) return m; } return n; }
  // ---- places
  workers(i) { return this.wlist.subarray(this.wfirst[i], this.wfirst[i + 1]); }
  kind(i) { return this.kinds[this.place.pkind[i]]; }
  hours(i) { return this.mended.get(i) ?? this.place.hours[this.place.phours[i]]; }
  // Hours that the map has wrong, of places where nobody works: a roster goes by the hours, so all others are mended in tools/bake/life/known.json before the jobs are made.
  get mended() { return this.right ??= new Map(Array.from({ length: this.nPlaces }, (_, i) => i).filter(i => this.kind(i) === 'sight' && this.placeName(i) === 'Alamo Square').map(i => [i, 'Mo-Su 05:00-24:00'])); }
  // The boards of a fitness trail stand on the map as parks: TOUCH TOES, SIT & REACH.
  board(i) { return this.kind(i) === 'park' && /^[^a-z]{6,}$/.test(this.names[this.place.pname[i]] ?? ''); }
  placeName(i) { if (this.board(i)) return ''; const name = this.names[this.place.pname[i]]; if (!name && this.kind(i) === 'sight' && Math.hypot(this.place.pxz[2 * i] + 5020.8, this.place.pxz[2 * i + 1] + 994.2) < 2) return 'the waterfront at Fort Point'; return name; }
  // The kind of hall. Under one heading the census counts shelters, group homes, houses of the church, rooms of people who work, and crews that live on their boats. Who earns a living there has a room in a residential hotel, clergy one in a rectory; in a small house without work it is a group home; at the Wharf it is a boat.
  hallKind(i) { const k = this.halls.kinds[this.halls.hallkind[i]]; return k !== 'shelter' ? k : (this.other ??= this.#others())[i]; }
  #others() { const { hallkind, hallhouse } = this.halls, many = new Map(); for (const h of hallhouse) many.set(h, (many.get(h) ?? 0) + 1); return Array.from(hallkind, (_, i) => { const p = this.inHomes + i, [x, z] = this.xz(AT.HALL + i), job = this.job[p] !== -1, occ = this.get(p, 'occ'); return x > -420 && x < 620 && z < -590 ? 'boat' : job && (occ === 2040 || occ === 2050 || occ === 2060) ? 'rectory' : job && this.get(p, 'income') > 25000 ? 'sro' : many.get(hallhouse[i]) <= 24 ? 'group' : 'shelter'; }); }
  ware(i) { return (this.wares ??= [])[i] ??= says(this.placeName(i), this.kind(i), WARE[this.place.pware?.[i] ?? 0]); } // what a general shop sells: books, tools, ... or '' when nobody knows
  suits(i, l) { const f = (this.whoms ??= [])[i] ??= whom(this.placeName(i)); return !f || l.some(([sex, age]) => f === 3 ? age < 13 : age > 12 && sex === f); } // a clothes shop for these people, each [sex, age]?
  plain(i) { return (this.plains ??= [])[i] ??= plain(this.placeName(i)); }
  dear(i) { return (this.dears ??= [])[i] ??= /^(clothes|jewels|things)$/.test(this.kind(i)) && dear(this.placeName(i)); }
  dull(i) { return /^(adult|service|glasses|bridal|showroom|food|odd|car|print|pet)$/.test(this.ware(i)); } // nobody goes in there only to look around
  roster(i) { let r = this.rosters.get(i); if (!r) this.rosters.set(i, r = roster({ id: i, kind: this.kind(i), hours: this.hours(i), size: this.place.psize[i] })); return r; }
  seats(i) { return this.place.pseats[i] || Math.max(1, Math.round((KINDS[this.kind(i)].seats ?? 20) * this.place.psize[i])); }
  // Places of a need that a block knows, best first.
  near(block, need) { const k = block * this.nNeeds + this.needAt[need], a = this.known.kfirst[k], b = this.known.kfirst[k + 1], l = this.known.kplace.subarray(a, b); return need === 'sight' && l.some(i => this.skipWalk.has(i)) ? l.filter(i => !this.skipWalk.has(i)) : l; }
  // Ordinary walks use the park once. The district and the view of the houses are the same lawn at Alamo Square. Tickets and gates also rule out a casual walk.
  get skipWalk() { return this.shut ??= new Set(Array.from({ length: this.nPlaces }, (_, i) => i).filter(i => /^(Japanese Tea Garden|Fort Point|Painted Ladies|Alamo Square Historic District)$/.test(this.placeName(i) ?? ''))); }
  blockOf(loc) { const k = locKind(loc); if (k === 'place') { const b = this.place.pblock[loc]; if (b >= 0) return b; const h = this.place.phouse[loc]; return h >= 0 ? this.house.hblock[h] : this.#blockAt(loc); } if (k === 'home') return this.house.hblock[this.homeHouse[loc - AT.HOME]]; if (k === 'hall') return this.house.hblock[this.halls.hallhouse[loc - AT.HALL]]; if (k === 'site') return this.house.hblock[loc - AT.SITE]; if (k === 'room') { if (!(loc >= AT.ROOM)) throw new Error('no such place: ' + loc); return this.blockOf(roomPlace(loc)); } return this.#blockAt(loc); }
  #blockAt(loc) { if (!this.blockCache) this.blockCache = new Map(); let b = this.blockCache.get(loc); if (b !== undefined) return b; const [x, z] = this.xz(loc); let d = 1e12; for (let i = 0; i < this.blocks; i++) { if (this.bmid[i] < 0) continue; const e = (this.bxz[i * 2] - x) ** 2 + (this.bxz[i * 2 + 1] - z) ** 2; if (e < d) { d = e; b = i; } } this.blockCache.set(loc, b); return b; }
  xz(l) { const k = locKind(l); if (k === 'place') return [this.place.pxz[l * 2], this.place.pxz[l * 2 + 1]]; if (k === 'home') { const h = this.homeHouse[l - AT.HOME]; return [this.house.hxz[h * 2], this.house.hxz[h * 2 + 1]]; } if (k === 'hall') { const h = this.halls.hallhouse[l - AT.HALL]; return [this.house.hxz[h * 2], this.house.hxz[h * 2 + 1]]; } if (k === 'site') return [this.house.hxz[(l - AT.SITE) * 2], this.house.hxz[(l - AT.SITE) * 2 + 1]]; if (k === 'gate') return [this.gates[l - AT.GATE].x, this.gates[l - AT.GATE].z]; if (k === 'room') return this.xz(roomPlace(l)); if (k === 'stop') { const q = l - AT.STOP; return [this.transit.xz[q * 2], this.transit.xz[q * 2 + 1]]; } const t = l - AT.AWAY; return l === AT.FAR ? [9000, 14000] : [this.transit.txz[t * 2], this.transit.txz[t * 2 + 1]]; }
  // A station or landing outside the city: it has no corner on the walking net, only itself.
  outside(l) { return l >= AT.STOP && l < AT.AWAY && !!this.transit.out[l - AT.STOP]; }
  // The town such a station stands in.
  townAt(l) { if (!this.outside(l)) return l; const T = this.transit, q = l - AT.STOP; let best = 0, low = Infinity; for (let i = 0; i < TOWN.length; i++) { const d = Math.hypot(T.txz[i * 2] - T.xz[q * 2], T.txz[i * 2 + 1] - T.xz[q * 2 + 1]); if (d < low) { low = d; best = i; } } return AT.AWAY + best; }
  spot(l) { const k = locKind(l); if (k === 'stop' && this.transit.out[l - AT.STOP]) return -5001 - (l - AT.STOP); return k === 'place' ? this.place.pdoor[l] : k === 'home' ? this.house.hdoor[this.homeHouse[l - AT.HOME]] : k === 'hall' ? this.house.hdoor[this.halls.hallhouse[l - AT.HALL]] : k === 'site' ? this.house.hdoor[l - AT.SITE] : k === 'gate' ? this.gates[l - AT.GATE].spot : k === 'room' ? this.place.pdoor[roomPlace(l)] : k === 'stop' ? this.transit.spot[l - AT.STOP] : l === AT.FAR ? -1 - TOWN.length : -1 - (l - AT.AWAY); }
  hood(l) { const k = locKind(l); return k === 'place' ? this.place.phood[l] : k === 'home' ? this.house.hhood[this.homeHouse[l - AT.HOME]] : k === 'hall' ? this.house.hhood[this.halls.hallhouse[l - AT.HALL]] : k === 'site' ? this.house.hhood[l - AT.SITE] : k === 'room' ? this.place.phood[roomPlace(l)] : 255; }
  // ---- ways
  crow(a, b) { const [x, z] = this.xz(a), [u, w] = this.xz(b); return Math.hypot(x - u, z - w); }
  // Rough minutes to compare choices; exact ones follow with onFoot, byBus, byCar.
  rough(a, b, car) { if (a === b) return 0; const d = this.crow(a, b); if (car) return d * 1.4 / 420 + 7; const w = d * 1.28 / 78; return w < 16 ? w : Math.min(w, d * 1.3 / 235 + 11); }
  // On the walk of the Golden Gate Bridge no car stops.
  walkOnly(l) { if (!this.outThere) { this.outThere = new Set(); for (let i = 0; i < this.nPlaces; i++) if (this.kind(i) === 'spot' && /Golden Gate Bridge/.test(this.placeName(i) ?? '')) this.outThere.add(i); } return this.outThere.has(l); }
  onFoot(a, b) { if (a === b) return 0; const p = this.spot(a), q = this.spot(b); return p < 0 || q < 0 ? Infinity : this.walk.time(p, q); }
  byBus(a, b, t, weight) { if (a === AT.FAR || b === AT.FAR) return null; return this.transit.best(this.spot(a), this.spot(b), (240 + t / 60) % 1440, weight); }
  junction(l) { let j = this.junctions.get(l); if (j === undefined) { const [x, z] = this.xz(l), e = this.drive.near(x, z, null, 500); if (!e) j = -1; else { const a = this.drive.a[e.edge], b = this.drive.b[e.edge]; j = Math.hypot(this.drive.xz[a * 2] - x, this.drive.xz[a * 2 + 1] - z) < Math.hypot(this.drive.xz[b * 2] - x, this.drive.xz[b * 2 + 1] - z) ? a : b; } this.junctions.set(l, j); } return j; }
  // Seconds at the wheel. From and to other towns: over the bridge or road that suits, which gate(a, b) names.
  byCar(a, b, t) { a = this.townAt(a); b = this.townAt(b); const min = 240 + t / 60, A = a >= AT.AWAY && a < AT.ROOM, B = b >= AT.AWAY && b < AT.ROOM; if (A && B) return a === b ? 600 : a === AT.FAR || b === AT.FAR ? 5400 : this.#across(a, b, min); if (A || B) { const g = this.gate(A ? a : b, A ? b : a), far = (A ? a : b) === AT.FAR ? 75 : TOWN[(A ? a : b) - AT.AWAY].minutes; return g < 0 ? Infinity : far * 60 * Math.max(0.95, slow(min) ** 1.6) + bridge(TOWN[(A ? a : b) - AT.AWAY]?.county, B, this.free, min) - this.gates[g].less + (A ? this.#drive(this.mouth(g, false), this.junction(b), min) : this.#drive(this.junction(a), this.mouth(g, true), min)); } return this.#drive(this.junction(a), this.junction(b), min); }
  #drive(s, e, min) { return s < 0 || e < 0 ? Infinity : this.drive.time(s, e) * 1.18 * slow(min) + 40; }
  // The road by which people of a town come to a place: the quickest, give or take what one of them happens to know about it.
  gate(away, loc) { const town = away === AT.FAR ? -1 : away - AT.AWAY, j = this.junction(loc); let best = Infinity, r = -1; if (j < 0) return r; for (let i = 0; i < this.gates.length; i++) { const g = this.gates[i]; if (g.way !== 'car') continue; const more = longer(town, g.key); if (more === Infinity) continue; const d = this.drive.time(this.mouth(i, false), j) + more + 200 * roll(this.seed, 'road into town', away, loc, i); if (d < best) { best = d; r = i; } } return r; }
  // The junction where a road from outside begins on the map (out: where the way out of the city ends).
  mouth(i, out) { const g = this.gates[i], m = g.mouths ??= this.#mouths(g); return m[out ? 1 : 0]; }
  #mouths(g) { const D = this.drive, best = [-1, -1], low = [400, 400]; for (let e = 0; e < D.m; e++) { if (D.kind[e] > g.rank) continue; const on = D.out[e] !== 65535, back = D.back[e] !== 65535; for (const [v, leaves, comes] of [[D.a[e], on, back], [D.b[e], back, on]]) for (const [k, ok, c] of [[0, leaves, g.in], [1, comes, g.out]]) { if (!ok) continue; const d = Math.hypot(D.xz[v * 2] - c[0], D.xz[v * 2 + 1] - c[1]); if (d < low[k]) { low[k] = d; best[k] = v; } } } if (best[0] < 0 || best[1] < 0) throw Error('no road at ' + g.name); return best; }
  // From one town to another through the city: [gate in, gate out, seconds between them on a quiet road], null where nobody would drive through.
  through(a, b) {
    const key = a * 4096 + b - AT.AWAY, t = l => l === AT.FAR ? -1 : l - AT.AWAY; this.throughs ??= new Map(); let r = this.throughs.get(key); if (r !== undefined) return r; r = null; const cars = this.gates.map((g, i) => i).filter(i => this.gates[i].way === 'car'), pen = l => cars.map(i => longer(t(l), this.gates[i].key)), A = pen(a), B = pen(b); if (!cars.some((_, i) => A[i] < 300 && B[i] < 300)) { let best = Infinity; // whoever comes by the same road goes there without the city
      cars.forEach((i, x) => cars.forEach((o, y) => { if (i === o || A[x] === Infinity || B[y] === Infinity) return; const s = this.drive.time(this.mouth(i, false), this.mouth(o, true)), d = s + A[x] + B[y] + 200 * roll(this.seed, 'road through town', key, i, o); if (s < Infinity && d < best) { best = d; r = [i, o, s]; } })); }
    this.throughs.set(key, r); return r;
  }
  #across(a, b, min) { const m = l => TOWN[l - AT.AWAY].minutes, q = this.through(a, b); return !q ? (m(a) + m(b)) * 50 : (m(a) + m(b)) * 60 * Math.max(0.95, slow(min) ** 1.6) + bridge(TOWN[a - AT.AWAY].county, false, this.free, min) + bridge(TOWN[b - AT.AWAY].county, true, this.free, min) - this.gates[q[0]].less - this.gates[q[1]].less + q[2] * 1.18 * slow(min) + 40; }
  // How hard it is to find a free space along the curb around a place: seconds of circling on average. Dense blocks with shops are worst, late evenings on the hills too.
  // Cents for having left a car at l from t0 to t1: garages downtown and at the Wharf, meters in the shopping streets from nine to six except on Sundays, nothing among the houses. u: the luck of whoever parks (a space at work, a street without meters).
  parkFee(l, t0, t1, sunday, u) {
    const [x, z] = this.xz(l), h = Math.max(0.5, (t1 - t0) / 3600), down = Math.hypot(x - 1500, z - 1500), wharf = x > -250 && x < 900 && z < -560; if (down < 1300 || wharf) return u < 0.12 && down >= 1300 ? 0 : Math.round(Math.min(down < 1300 ? 42 : 38, h > 5 && t0 < 5.6 * 3600 ? 28 : 8 * h)) * 100; if (h > 4 && down < 2600) return u < 0.35 ? 0 : 2400;
    if (sunday || h > 4 || u > (down < 2600 ? 0.75 : 0.4)) return 0; return Math.round(Math.max(0, Math.min(t1, 14 * 3600) - Math.max(t0, 5 * 3600)) / 900) * (down < 2600 ? 100 : 70);
  }
  parking(l, t) { const [x, z] = this.xz(l), down = Math.hypot(x - 1500, z - 1500), h = 4 + t / 3600, base = down < 1300 ? 540 : down < 2600 ? 380 : down < 4500 ? 210 : 90; return base * (h > 18.5 && h < 26 ? 1.25 : h > 9 ? 1 : 0.7); }
  chance(what, a = 0, b = 0, c = 0) { return roll(this.seed, what, a, b, c); }
  hash(what, a = 0, b = 0, c = 0) { return hash(this.seed, what, a, b, c); }
  // Where a commuter lives.
  town(p) { const i = p - this.nResidents, t = townOf(this.commuters.county[i], roll(this.seed, 'town', p)); return t < 0 ? AT.FAR : AT.AWAY + t; }
  originName(p) { return ORIGIN[this.origin(p)]; }
}

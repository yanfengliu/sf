// The city as the simulation sees it: people, homes, places, ways between them. Opened from the files of tools/bake/life; nothing in here changes during a day.
//   A place where one can be has one number, a "loc": a row of places, a home, a hall (dormitory, nursing home), a gate to the outside, a building where work is done, or somewhere out of town.
import { unpack } from '../world/pack.js'; import { Walk, Drive } from './net.js'; import { Transit } from './transit.js'; import { KINDS } from './kinds.js'; import { hash, roll } from './rand.js'; import { nameOf, ORIGIN } from './origins.js'; import { GATES, townOf } from './gates.js'; import { slow } from './lines.js'; import { roster } from './roster.js'; import { NEED } from './needs.js';
export const AT = { HOME: 1e5, HALL: 5e5, GATE: 6e5, SITE: 7e5, AWAY: 9e5, ROOM: 2e6 }; // where each kind of loc begins; ROOM + place * 1024 + number: a hotel room
export const locKind = l => l < AT.HOME ? 'place' : l < AT.HALL ? 'home' : l < AT.GATE ? 'hall' : l < AT.SITE ? 'gate' : l < AT.AWAY ? 'site' : l < AT.ROOM ? 'away' : 'room';
export const homeLoc = h => AT.HOME + h, roomLoc = (place, n) => AT.ROOM + place * 1024 + n, roomPlace = l => Math.floor((l - AT.ROOM) / 1024);
export class World {
  static async open(files, seed = 1) { const [life, jobs, walk, transit, drive] = await Promise.all(['life', 'jobs', 'walk', 'transit', 'drive'].map(async n => unpack(await files(n)))); return new World(life, jobs, walk, transit, drive, seed); }
  constructor(life, jobs, walk, transit, drive, seed) {
    this.seed = seed; this.walk = new Walk(walk); this.transit = new Transit(transit, this.walk); this.drive = new Drive(drive); const get = (items, name) => { const it = items.find(i => i.name === name), o = { ...it }; for (const [k, v] of Object.entries(it.data)) o[k] = v.array; delete o.data; return o; };
    this.r = get(life, 'people'); this.f = get(life, 'families'); const homes = get(life, 'homes'), halls = get(life, 'halls'); this.house = get(life, 'houses'); this.place = get(life, 'places'); const known = get(life, 'known'), names = get(life, 'names'); this.names = names.list; this.hoods = names.hoods; this.blocks = names.bxz.length / 2; this.bxz = names.bxz; this.bmid = names.bmid;
    this.known = known; this.nNeeds = known.needs.length; this.needAt = Object.fromEntries(NEED.map((n, i) => [n, known.needs.indexOf(n)])); this.kinds = this.place.kinds; this.nPlaces = this.place.pkind.length; this.nHomes = homes.rec.length; this.homeRec = homes.rec; this.homeHouse = homes.house; this.halls = halls; const jb = get(jobs, 'jobs'), cm = get(jobs, 'commuters'), vi = get(jobs, 'visits');
    // Numbers of people: residents home by home, then the halls, then commuters. Visitors of the day come after (sim).
    const first = this.first = new Uint32Array(this.nHomes + 1); for (let i = 0; i < this.nHomes; i++) first[i + 1] = first[i] + this.f.np[homes.rec[i]]; this.inHomes = first[this.nHomes]; this.nResidents = this.inHomes + halls.hallrec.length; this.nPeople = this.nResidents + cm.rec.length; this.commuters = cm; this.visits = vi;
    const rec = this.rec = new Uint16Array(this.nPeople), homeOf = this.homeOf = new Int32Array(this.nPeople).fill(-1); for (let i = 0; i < this.nHomes; i++) { const a = this.f.first[homes.rec[i]]; for (let k = first[i]; k < first[i + 1]; k++) { rec[k] = a + k - first[i]; homeOf[k] = i; } } rec.set(halls.hallrec, this.inHomes); const local = life[0].local; for (let i = 0; i < cm.rec.length; i++) rec[this.nResidents + i] = 0; this.local = local;
    this.job = new Int32Array(this.nPeople).fill(-1); this.pos = new Int16Array(this.nPeople).fill(-1); this.job.set(jb.place); this.pos.set(jb.pos); this.job.set(cm.place, this.nResidents); this.pos.set(cm.pos, this.nResidents); this.#commuterRecords(cm.rec);
    // Who works where, who comes to which home.
    this.staff = new Map(); for (let p = 0; p < this.nPeople; p++) if (this.pos[p] >= 0) { const l = this.staff.get(this.job[p]); if (l) l.push(p); else this.staff.set(this.job[p], [p]); } this.visitsOf = new Map(); this.visitsTo = new Map(); for (let i = 0; i < vi.who.length; i++) { for (const [m, k] of [[this.visitsOf, vi.who[i]], [this.visitsTo, vi.home[i]]]) { const l = m.get(k); if (l) l.push(i); else m.set(k, [i]); } }
    this.rosters = new Map(); this.junctions = new Map(); this.gates = GATES.map(g => { const e = this.walk.near(g.x, g.z, null, 400); return { ...g, spot: e.edge * 256 + Math.round(e.t * 255) }; }); this.bySpot = new Map();
  }
  #commuterRecords(rows) { // rows of the person table of outside.json: their families stand together in life.bin in the order of the household table, so look the row up once
    const n = this.r.age.length - this.local; if (this.r.outrow) { for (let i = 0; i < rows.length; i++) this.rec[this.nResidents + i] = this.r.outrow[rows[i]]; } else for (let i = 0; i < rows.length; i++) this.rec[this.nResidents + i] = this.local + rows[i] % n;
  }
  // ---- people
  isResident(p) { return p < this.nResidents; }
  isCommuter(p) { return p >= this.nResidents && p < this.nPeople; }
  members(h) { const o = []; for (let k = this.first[h]; k < this.first[h + 1]; k++) o.push(k); return o; }
  get(p, col) { return this.r[col][this.rec[p]]; }
  // The same record stands for several families: grown-ups differ by up to three years.
  age(p) { const a = this.r.age[this.rec[p]]; if (a < 26 || a > 88) return a; const h = this.homeOf[p], d = Math.floor(roll(this.seed, 'age', h < 0 ? p + 1e6 : h) * 7) - 3; return a >= 62 && a <= 68 ? a : Math.max(25, a + d); }
  sex(p) { return this.r.sex[this.rec[p]]; }
  origin(p) { return this.r.origin[this.rec[p]]; }
  name(p) { const h = this.homeOf[p], n = nameOf(this.origin(p), this.sex(p), this.age(p), this.r.abroad[this.rec[p]], roll(this.seed, 'name', p)); if (h < 0) return n; for (let k = this.first[h]; k < p; k++) if (this.sex(k) === this.sex(p)) { let t = 0, m = n; while (this.name(k) === m && t < 6) m = nameOf(this.origin(p), this.sex(p), this.age(p), this.r.abroad[this.rec[p]], roll(this.seed, 'name again', p, ++t)); if (m !== n) return m; } return n; }
  // ---- places
  kind(i) { return this.kinds[this.place.pkind[i]]; }
  hours(i) { return this.place.hours[this.place.phours[i]]; }
  placeName(i) { return this.names[this.place.pname[i]]; }
  roster(i) { let r = this.rosters.get(i); if (!r) this.rosters.set(i, r = roster({ id: i, kind: this.kind(i), hours: this.hours(i), size: this.place.psize[i] })); return r; }
  seats(i) { return this.place.pseats[i] || Math.max(1, Math.round((KINDS[this.kind(i)].seats ?? 20) * this.place.psize[i])); }
  // Places of a need that a block knows, best first.
  near(block, need) { const k = block * this.nNeeds + this.needAt[need], a = this.known.kfirst[k], b = this.known.kfirst[k + 1]; return this.known.kplace.subarray(a, b); }
  blockOf(loc) { const k = locKind(loc); if (k === 'place') { const b = this.place.pblock[loc]; if (b >= 0) return b; const h = this.place.phouse[loc]; return h >= 0 ? this.house.hblock[h] : this.#blockAt(loc); } if (k === 'home') return this.house.hblock[this.homeHouse[loc - AT.HOME]]; if (k === 'hall') return this.house.hblock[this.halls.hallhouse[loc - AT.HALL]]; if (k === 'site') return this.house.hblock[loc - AT.SITE]; if (k === 'room') return this.blockOf(roomPlace(loc)); return this.#blockAt(loc); }
  #blockAt(loc) { if (!this.blockCache) this.blockCache = new Map(); let b = this.blockCache.get(loc); if (b !== undefined) return b; const [x, z] = this.xz(loc); let d = 1e12; for (let i = 0; i < this.blocks; i++) { if (this.bmid[i] < 0) continue; const e = (this.bxz[i * 2] - x) ** 2 + (this.bxz[i * 2 + 1] - z) ** 2; if (e < d) { d = e; b = i; } } this.blockCache.set(loc, b); return b; }
  xz(l) { const k = locKind(l); if (k === 'place') return [this.place.pxz[l * 2], this.place.pxz[l * 2 + 1]]; if (k === 'home') { const h = this.homeHouse[l - AT.HOME]; return [this.house.hxz[h * 2], this.house.hxz[h * 2 + 1]]; } if (k === 'hall') { const h = this.halls.hallhouse[l - AT.HALL]; return [this.house.hxz[h * 2], this.house.hxz[h * 2 + 1]]; } if (k === 'site') return [this.house.hxz[(l - AT.SITE) * 2], this.house.hxz[(l - AT.SITE) * 2 + 1]]; if (k === 'gate') return [this.gates[l - AT.GATE].x, this.gates[l - AT.GATE].z]; if (k === 'room') return this.xz(roomPlace(l)); return [0, 0]; }
  spot(l) { const k = locKind(l); return k === 'place' ? this.place.pdoor[l] : k === 'home' ? this.house.hdoor[this.homeHouse[l - AT.HOME]] : k === 'hall' ? this.house.hdoor[this.halls.hallhouse[l - AT.HALL]] : k === 'site' ? this.house.hdoor[l - AT.SITE] : k === 'gate' ? this.gates[l - AT.GATE].spot : k === 'room' ? this.place.pdoor[roomPlace(l)] : -1; }
  hood(l) { const k = locKind(l); return k === 'place' ? this.place.phood[l] : k === 'home' ? this.house.hhood[this.homeHouse[l - AT.HOME]] : k === 'hall' ? this.house.hhood[this.halls.hallhouse[l - AT.HALL]] : k === 'site' ? this.house.hhood[l - AT.SITE] : k === 'room' ? this.place.phood[roomPlace(l)] : 255; }
  // ---- ways
  crow(a, b) { const [x, z] = this.xz(a), [u, w] = this.xz(b); return Math.hypot(x - u, z - w); }
  // Rough minutes to compare choices; exact ones follow with onFoot, byBus, byCar.
  rough(a, b, car) { const d = this.crow(a, b); if (car) return d * 1.4 / 420 + 7; const w = d * 1.28 / 78; return w < 16 ? w : Math.min(w, d * 1.3 / 235 + 11); }
  onFoot(a, b) { return a === b ? 0 : this.walk.time(this.spot(a), this.spot(b)); }
  byBus(a, b, t, free, weight) { return this.transit.best(this.spot(a), this.spot(b), 240 + t / 60, free, weight); }
  junction(l) { let j = this.junctions.get(l); if (j === undefined) { const [x, z] = this.xz(l), e = this.drive.near(x, z, null, 500); if (!e) j = -1; else { const a = this.drive.a[e.edge], b = this.drive.b[e.edge]; j = Math.hypot(this.drive.xz[a * 2] - x, this.drive.xz[a * 2 + 1] - z) < Math.hypot(this.drive.xz[b * 2] - x, this.drive.xz[b * 2 + 1] - z) ? a : b; } this.junctions.set(l, j); } return j; }
  byCar(a, b, t) { const s = this.junction(a), e = this.junction(b); if (s < 0 || e < 0) return Infinity; return this.drive.time(s, e) * 1.18 * slow(240 + t / 60, 'car') + 40; }
  // How hard it is to find a free space along the curb around a place: seconds of circling on average. Dense blocks with shops are worst, late evenings on the hills too.
  parking(l, t) { const [x, z] = this.xz(l), down = Math.hypot(x - 1500, z - 1500), h = 4 + t / 3600, base = down < 1300 ? 540 : down < 2600 ? 380 : down < 4500 ? 210 : 90; return base * (h > 18.5 && h < 26 ? 1.25 : h > 9 ? 1 : 0.7); }
  chance(what, a = 0, b = 0, c = 0) { return roll(this.seed, what, a, b, c); }
  hash(what, a = 0, b = 0, c = 0) { return hash(this.seed, what, a, b, c); }
  town(p) { const i = p - this.nResidents; return townOf(this.commuters.county[i], roll(this.seed, 'town', p)); }
  originName(p) { return ORIGIN[this.origin(p)]; }
}

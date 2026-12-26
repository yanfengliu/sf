import { frame } from './frame.js';

// The panel of a person or a vehicle after a click: who that is, what they are doing and why, who is with them, their day, and buttons that take the camera along with them, to their home or to their work.
// The facts come from the helper of the residents (world/life/near.worker.js), asked once a second while the panel is open. Whatever it does not know leaves no gap.
//   const P = new Panel(sf, element)      P.show(item) after a click (null closes)      P.about(item): whether it gets a panel      P.wide(): how much of the picture the panel covers, less than nothing when it stands on the left      P.update() once a frame
const svg = d => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`, ICON = {
  follow: svg('<circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v4M12 17.5v4M2.500 12h4M17.500 12h4"/>'), look: svg('<circle cx="10.500" cy="10.500" r="6"/><path d="m15 15 5.500 5.500M10.500 8v5M8 10.500h5"/>'),
  home: svg('<path d="M4 11.200 12 4l8 7.200M6.200 9.600V20h11.600V9.600M10 20v-5.500h4V20"/>'), bed: svg('<path d="M3 18.500V6M3 15.500h18v3M21 15.500v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11.400" r="1.900"/>'),
  work: svg('<rect x="3.500" y="8" width="17" height="11.500" rx="1.800"/><path d="M9 8V5.600C9 4.700 9.600 4 10.500 4h3c.9 0 1.500.7 1.500 1.600V8M3.500 13h17"/>'), school: svg('<path d="M2.500 9.500 12 5l9.500 4.500L12 14zM6.500 11.600V16c1.600 1.500 3.400 2.200 5.500 2.200s3.900-.7 5.500-2.200v-4.400M21.500 9.500v5"/>'),
  driver: svg('<circle cx="12" cy="8" r="3.600"/><path d="M4.800 20c.7-4 3.500-6 7.200-6s6.500 2 7.200 6"/>'), goal: svg('<path d="M12 21s6.500-6.200 6.500-11.200a6.500 6.500 0 0 0-13 0C5.500 14.800 12 21 12 21z"/><circle cx="12" cy="9.800" r="2.300"/>'),
  car: svg('<path d="M4 16.500v-3.600l1.800-4.400c.3-.8 1-1.300 1.900-1.300h8.600c.9 0 1.600.5 1.900 1.300l1.800 4.400v3.600zM4.300 12.500h15.400"/><circle cx="7.500" cy="16.700" r="1.700"/><circle cx="16.500" cy="16.700" r="1.700"/>') };
const big = t => t && t[0].toUpperCase() + t.slice(1), stop = t => t && (/[.!?]$/.test(t) ? t : t + '.'), join = (...l) => l.filter(Boolean).map(t => stop(big(t.trim()))).join(' '), clock = s => { const m = Math.round(s / 60) + 240, h = Math.floor(m / 60) % 24; return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
// 'Gary, 62, truck driver at …' → 'Gary', '62', 'Truck driver at ….'
const parted = who => { const m = /^([^,.]+)(?:, (\d+))?[,.]?\s*(.*)$/s.exec(who ?? ''); return m ? [m[1], m[2], stop(big(m[3]))] : ['', undefined, '']; }, aged = (n, a) => a ? `${n}, ${a}` : n;
// Where a thing with an outline stands and which way it faces.
const placed = it => o => { if (it.follow && it.follow(it) === false || !it.ring) return false; const p = it.ring.p, x = (p[0][0] + p[2][0]) / 2, z = (p[0][1] + p[2][1]) / 2, dx = (p[0][0] + p[1][0]) / 2 - x, dz = (p[0][1] + p[1][1]) / 2 - z, l = Math.hypot(dx, dz) || 1; o.x = x; o.z = z; o.y = it.y0 - 0.05; o.dx = dx / l; o.dz = dz / l; return true; };
// Where a moving car is at this very moment. The cars themselves are only moved when the picture is drawn, after the camera has been set; a camera that took their last place would tremble behind them.
export const rolled = (C, b) => o => {
  const s = b.s, R = C.t.length / C.on.length, W = C.Q.length / C.t.length, { t, Q, clock: T } = C; if (C.item[s] !== b || C.a1[s] < T) return false; let h = C.head[s], c = C.many[s]; if (!c) return false; while (c > 1 && t[s * R + (h + 1) % R] <= T) { h = (h + 1) % R; c--; }
  const i = s * R + h, j = s * R + (h + 1) % R, u = c > 1 ? Math.min(1, Math.max(0, (T - t[i]) / (t[j] - t[i] || 1))) : 0, late = c > 1 ? 0 : Math.min(0.4, Math.max(0, T - t[i])), at = k => Q[i * W + k] + (c > 1 ? (Q[j * W + k] - Q[i * W + k]) * u : k < 4 ? C.speed[s * 4 + k] * late : 0), fx = at(0), fz = at(1), rx = at(2), rz = at(3), yf = at(4), yr = at(5), l = Math.hypot(rx - fx, rz - fz) || 1, m = C.models[C.kind[s]], k = (m.front + m.rear) / 2 / (m.rear - m.front || 1);
  o.x = (fx + rx) / 2 - (rx - fx) * k; o.z = (fz + rz) / 2 - (rz - fz) * k; o.y = (yf + yr) / 2 - (yr - yf) * k; o.dx = (fx - rx) / l; o.dz = (fz - rz) / l; return true;
};
const vehicle = (it, C) => { const p = it.ring.p, a = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]), b = Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]); return { sort: 'vehicle', L: Math.max(a, b), H: Math.min(30, it.y1 - it.y0), now: it.car && C ? rolled(C, it.car) : placed(it) }; };

export class Panel {
  constructor(sf, el) {
    Object.assign(this, { sf, el, waiting: new Map(), n: 0, one: null, asked: 0 }); el.innerHTML = '<button class="x" type="button" aria-label="Close">×</button><h2></h2><p class="who"></p><nav></nav><section class="now"><h3>Now</h3><p></p></section><section class="with"><h3></h3><div></div></section><section class="day"><h3>Today</h3><ol></ol></section>'; const q = s => el.querySelector(s); this.part = { name: q('h2'), who: q('.who'), nav: q('nav'), now: q('.now p'), with: q('.with'), names: q('.with div'), day: q('.day'), lines: q('.day ol') };
    q('.x').addEventListener('click', () => sf.select.clear()); for (const k of ['pointerdown', 'wheel']) el.addEventListener(k, ev => ev.stopPropagation(), { passive: true }); el.addEventListener('contextmenu', ev => ev.preventDefault());
  }
  get people() { return this.sf.dress?.people?.residents ?? null; }
  get open() { return !!this.one; }
  get camera() { return this.sf.controls?.follow; }
  about(it) { return !!it && (it.id !== undefined || !!it.car || !!it.bus || !!it.parked || !!it.follow && !!it.ring); }
  wide() { return this.open && innerWidth > 760 ? (this.el.offsetWidth + 18) * (this.left ? -1 : 1) : 0; }
  low() { return this.open && innerWidth <= 760 ? this.el.offsetHeight + 10 : 0; } // in a narrow window it lies along the bottom
  // It opens on the right, or on the left when it would hide whom it is about.
  aside(it) { const c = this.sf.engine.camera; if (it?.top) { const v = c.position.clone().set(it.top[0], it.top[1] - 1, it.top[2]).project(c), x = (v.x + 1) / 2 * innerWidth; this.left = v.z < 1 && x > innerWidth - this.el.offsetWidth - 60 && x < innerWidth + 40; } this.el.classList.toggle('left', !!this.left); }
  // A question to the helper; null when it does not answer. `where` and `parked` are asked only if it knows them.
  ask(m) {
    const R = this.people, W = R?.W, k = Object.keys(m)[0]; if (!W || (k === 'where' || k === 'parked') && !R.answers?.includes(k)) return Promise.resolve(null); if (this.W !== W) { this.W = W; W.addEventListener('message', ({ data: d }) => { const f = this.waiting.get(d.ask); if (f) { this.waiting.delete(d.ask); f(d.tell ?? d.where ?? d.near ?? null); } }); }
    return new Promise(ok => { const id = 'panel' + ++this.n; this.waiting.set(id, ok); W.postMessage({ ask: id, ...m }); setTimeout(() => { if (this.waiting.delete(id)) ok(null); }, 5000); });
  }

  // ---- opening and closing
  show(it) {
    if (!it) { this.close(); return; } const one = it.id !== undefined ? { kind: 'person', id: it.id, it } : it.car ? { kind: 'car', it, slot: it.car.slot, key: it.car.key } : it.bus ? { kind: 'bus', it, slot: it.bus.slot, key: it.bus.key } : it.parked ? { kind: 'parked', it } : { kind: 'other', it }, o = this.one;
    if (o && o.kind === one.kind && one.kind !== 'parked' && o.id === one.id && o.slot === one.slot && o.key === one.key && (one.kind !== 'other' || o.it.title === it.title)) { o.it = it; return; } this.camera?.stop(); this.begin(one);
  }
  begin(one) {
    Object.assign(this, { one, facts: null, told: undefined, dayKey: undefined, dayAt: undefined, rowKey: undefined, slot: undefined, asked: 0, hid: null }); const { it, kind } = one, P = this.part; P.name.textContent = it?.title?.trim() || ''; P.who.textContent = kind === 'person' || !it?.text || it.text === '…' ? '' : it.text; this.now(''); P.with.hidden = P.day.hidden = true; this.row(); this.el.scrollTop = 0; if (!this.shown) this.aside(it); this.shown = true; this.el.classList.add('on'); this.refresh();
  }
  close() { if (!this.one) return; this.one = null; this.shown = false; this.el.classList.remove('on'); this.camera?.stop(); }
  let() { this.row(); } // the camera has let go

  // ---- the facts
  update() { if (!this.one) return; if (performance.now() - this.asked > 1000) this.refresh(); if (this.camera?.on && this.camera.lost > 0.5) this.chase(); }
  async refresh() {
    this.asked = performance.now(); const one = this.one, { kind } = one, f = kind === 'person' ? await this.ask({ tell: one.id }) : kind === 'car' || kind === 'bus' ? await this.ask({ car: [one.slot, one.key] }) : kind === 'parked' ? await this.ask({ parked: one.it.parked }) : null; if (one !== this.one) return;
    if (f && (f.who || f.bus)) { this.facts = f; if (kind === 'person') this.person(f); else if (f.bus) this.bus(f); else this.car(f); } this.row();
  }
  now(text) { this.part.now.textContent = text; this.part.now.parentNode.hidden = !text; }
  person(f) { const [n, a, rest] = parted(f.who); this.part.name.textContent = f.title ?? aged(n, a); this.part.who.textContent = rest; this.now(join(f.what, f.why, this.hid)); this.names('With', f.others); this.day(f.day); }
  car(f) {
    const { it, kind } = this.one, parked = kind === 'parked', [n, a, rest] = parted(f.who); this.part.who.textContent = [parked && it.text ? stop(it.text) : '', `${parked ? 'Belongs to' : 'At the wheel:'} ${a ? `${n} (${a})` : n}.`, rest].filter(Boolean).join(' ');
    this.now(join(f.what, f.why, f.to?.at && !f.what?.includes(f.to.at) ? `To ${f.to.at}` : '', f.arrives ? `There at about ${clock(f.arrives)}` : '')); this.names('In the car', f.riders ?? f.others); this.day(f.day);
  }
  bus(f) {
    const b = f.bus, late = b.late === null || b.late === undefined ? '' : b.late > 90 ? `, ${Math.round(b.late / 60)} minute${b.late < 150 ? '' : 's'} late` : ', on time', n = b.aboard; this.part.who.textContent = [`Number ${b.number}.`, f.who ? `At the wheel: ${f.who.trim()}` : ''].filter(Boolean).join(' ');
    this.now(join(b.next ? `${b.stands ? 'Stands at' : b.last ? 'Last stop:' : 'Next stop:'} ${b.next}${late}` : 'Out of service', n === 1 ? 'One passenger' : `${n || 'No'} passengers`)); this.names('', []); this.day(f.stops?.map(s => ({ t: s.t, text: s.name, x: s.x, z: s.z })), 'Next stops');
  }
  // Companions: a click goes on to them.
  names(title, list) {
    const l = (list ?? []).map(o => typeof o === 'string' ? { text: o } : o).filter(o => o.text), key = l.map(o => o.text).join('|'), D = this.part.with; D.hidden = !l.length; if (key === this.told) return; this.told = key; D.firstChild.textContent = title;
    this.part.names.replaceChildren(...l.map(o => { const [n, a, rest] = parted(o.text), e = document.createElement(o.id === undefined && this.one.kind !== 'person' ? 'span' : 'button'); e.textContent = aged(n, a); if (rest) e.title = rest; if (e.tagName === 'BUTTON') { e.type = 'button'; e.addEventListener('click', () => this.go(o)); } return e; }));
  }
  async go(o) {
    let { id } = o; const one = this.one, R = this.people; if (id === undefined && one?.kind === 'person') { const s = this.slotOf(one.id), l = s < 0 ? [] : await this.ask({ near: [R.F.x[s], R.F.z[s], 30], most: 200 }) ?? []; for (const p of l.find(p => p.id === one.id)?.party ?? []) if (p !== one.id && (await this.ask({ tell: p }))?.who === o.text) { id = p; break; } } if (id === undefined || one !== this.one) return;
    const goes = this.camera?.on, f = o.facts ?? { who: o.text }; this.begin({ kind: 'person', id, it: null, seat: o.seat }); if (f.who) { this.facts = f; this.person(f); } this.mark(); this.row(); if (goes) this.follow();
  }
  // The day in lines, or the next stops of a bus. What happens now is marked; a click flies there.
  day(list, title = 'Today') {
    const D = this.part.day, L = this.part.lines, l = list ?? [], key = title + l.map(e => e.t + e.text).join('|'); D.hidden = !l.length; if (this.dayKey !== key) {
      this.dayKey = key; this.dayAt = undefined; D.firstChild.textContent = title; L.replaceChildren(...l.map(e => { const li = document.createElement('li'), b = document.createElement(e.x === undefined ? 'div' : 'button'), t = document.createElement('time'), s = document.createElement('span'); t.textContent = clock(e.t); s.textContent = big(e.text); b.append(t, s); if (e.x !== undefined) { b.type = 'button'; b.addEventListener('click', () => this.visit(e, e.name ?? '')); } li.append(b); return li; }));
    }
    const T = this.moment(); let at = -1; if (title === 'Today') l.forEach((e, i) => { if (e.t <= T && (e.end ?? l[i + 1]?.t ?? 1e9) > T) at = i; }); if (at === this.dayAt) return; this.dayAt = at; [...L.children].forEach((li, i) => li.classList.toggle('on', i === at)); if (at > 1) this.el.scrollTop = 0, L.scrollTop = Math.max(0, L.children[at].offsetTop - L.children[0].offsetTop - 34);
  }
  // Seconds after four in the morning.
  moment() { const b = this.people?.base; return b ? b.T + this.sf.clock - b.clock : ((this.sf.time + 20) % 24) * 3600; }

  // ---- the buttons
  row() {
    const { one, facts: f } = this; if (!one) return; const on = !!this.camera?.on, l = [], N = this.part.nav, add = (key, name, icon, act, off) => l.push({ key, name, icon, act, off }), place = (key, name, icon, p, title) => { if (p) add(key, p.town ?? name, p.icon ?? icon, () => this.visit(p, title, key === 'home' && !p.hotel ? 'home' : key === 'work' ? 'work' : null), p.town ? `${name} is in ${p.town}, outside the city` : ''); }, whose = one.kind === 'person' ? parted(f?.who)[0] : one.kind === 'bus' ? '' : parted(f?.who)[0];
    if (one.kind === 'parked') add('follow', 'Look closer', 'look', () => on ? this.camera.stop() : this.follow()); else add('follow', on ? 'Following' : 'Follow', 'follow', () => on ? this.camera.stop() : this.follow()); if (one.kind !== 'person' && f?.id !== undefined && f.id >= 0) add('driver', one.kind === 'parked' ? 'Owner' : 'Driver', 'driver', () => this.go({ id: f.id, facts: { who: f.who, what: f.what, why: f.why, others: f.riders ?? f.others }, seat: one.kind === 'parked' ? null : one }));
    place('goal', 'Destination', 'goal', f?.to, whose && `Where ${whose} is going`); place('home', f?.home?.hotel ? 'Hotel' : 'Home', f?.home?.hotel ? 'bed' : 'home', f?.home, f?.home?.hotel ? f.home.name ?? 'Hotel' : `Home of ${whose}`); place('work', f?.work?.school ? 'School' : 'Work', f?.work?.school ? 'school' : 'work', f?.work, f?.work?.name ?? (f?.work?.school ? 'School' : `${whose} works here`)); if (one.kind === 'person') place('car', 'Car', 'car', f?.car, `${whose}’s car`);
    const key = l.map(b => [b.key, b.name, b.off]).join(); if (key !== this.rowKey) { this.rowKey = key; N.replaceChildren(...l.map(b => { const e = document.createElement('button'), s = document.createElement('span'); e.type = 'button'; e.innerHTML = ICON[b.icon]; s.textContent = b.name; e.append(s); e.dataset.do = b.key; if (b.off) { e.disabled = true; e.title = b.off; } if (b.key === 'follow') e.setAttribute('aria-pressed', on); e.addEventListener('click', () => { e.act(); this.sf.controls?.el.focus({ preventScroll: true }); }); return e; })); } l.forEach((b, i) => { N.children[i].act = b.act; });
  }

  // ---- where the camera goes
  // The place of a person among those who are drawn, or -1 while they are inside, in a car or far away.
  slotOf(id) { const R = this.people, F = R?.F; if (!F) return -1; const up = s => R.who.get(s) === id && F.on[s] && F.a1[s] > F.clock && F.many[s] > 0; if (this.slot !== undefined && up(this.slot)) return this.slot; this.slot = undefined; const t = performance.now(); if (this.sought === id && t - this.soughtAt < 250) return -1; this.sought = id; this.soughtAt = t; for (const s of R.who.keys()) if (up(s)) return this.slot = s; return -1; }
  walker(id) { return { sort: 'person', now: o => { const F = this.people?.F, s = this.slotOf(id); if (s < 0) return false; o.x = F.x[s]; o.y = F.y[s]; o.z = F.z[s]; o.dx = Math.sin(F.yaw[s]); o.dz = Math.cos(F.yaw[s]); return true; } }; }
  follow() {
    const { one } = this, C = this.camera; if (!C || !one) return; this.mark(); this.hid = null; const roll = this.sf.dress?.traffic?.roll, inside = one.kind === 'person' && one.seat?.it?.ring && this.slotOf(one.id) < 0 /* at the wheel: the car they sit in */, who = inside ? vehicle(one.seat.it, roll) : one.kind === 'person' ? this.walker(one.id) : one.it.ring ? vehicle(one.it, roll) : null; if (!who || !C.start(who)) this.chase(true); this.row();
  }
  // They are not to be seen: in a car, on a bus, behind a door, or too far away. The helper knows where.
  async chase(go = false) {
    const one = this.one, t = performance.now(), id = one.kind === 'person' ? one.id : this.facts?.id; if (id === undefined || id < 0 || t - (this.chased ?? 0) < 700 && !go) return; this.chased = t; const w = await this.ask({ where: id }), C = this.camera; if (one !== this.one || !w || !go && !C.on) return; const D = this.sf.dress.traffic, start = who => { this.hid = null; C.start(who); this.row(); };
    if (w.car) { const b = D?.roll.item[w.car[0]]; if (b && (w.car[1] === undefined || b.key === w.car[1])) { const it = { ...D.roll.find({ x: b.x, y: b.y + 0.7, z: b.z }) }; if (it.car === b) start(vehicle(it, D.roll)); } }
    else if (w.bus) { const b = D?.fleet?.by?.get(w.bus[0]); const it = b && D.fleet.card?.(b); if (it) start(vehicle(it)); }
    else if (w.slot !== undefined) { if (this.slotOf(id) >= 0 && (C.who?.sort !== 'person' || C.lost > 0.5 || go)) { if (one.kind !== 'person') { this.begin({ kind: 'person', id, it: null }); this.mark(); } start(this.walker(id)); } }
    else if (w.in) { this.hid = [w.in.name && `Inside: ${w.in.name}`, w.until && `Until ${clock(w.until)}`].filter(Boolean).join('. '); if (go) this.visit(w.in, w.in.name ?? ''); }
    else if (w.at && go) this.sf.controls.flyTo({ at: [w.at[0] + 8, w.at[1] + 8], h: 5, look: [w.at[0], this.sf.groundAt(...w.at) + 1, w.at[1]], fov: 50 }, () => this.follow());
  }
  // The outline goes back to whom the panel is about.
  mark() { const { one } = this, S = this.sf.select; if (!one) return; if (one.kind === 'person') { const s = this.slotOf(one.id), F = this.people?.F; if (s < 0) { S.mark(one.seat?.it ?? null); return; } const it = this.people.find({ x: F.x[s], y: F.y[s] + 1, z: F.z[s] }); if (it?.id === one.id) { one.it = it; S.mark(it); } } else S.mark(one.it); }
  // To a house, a shop, an office, and outline it. The label names whose it is, never the number of the house.
  async visit(p, title, room = null) {
    const w = this.sf.inside?.walker; if (w && room && p.x !== undefined && await (room === 'home' ? w.homeAt(p.x, p.z, p.unit ?? 0) : w.workAt(p.x, p.z))) { this.sf.select.mark(null); this.row(); return; } // a house with rooms: in through its front door and up to them
    const c = this.sf.controls, S = this.sf.select; if (!c || p.x === undefined) return; const v = frame(this.sf, p), it = S.house?.(v.own); if (it) { it.text = [p.at, it.text].filter(Boolean).join('\n'); if (title) it.title = title; else if (!it.record.name) it.title = it.what; } S.mark(null); c.flyTo(v, () => { if (it && this.one) S.mark(it); }); this.row();
  }
}

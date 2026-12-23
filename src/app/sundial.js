// The bracket keys move the sun: [ back, ] on. A tap is ten minutes; held down, a day passes in about eight seconds.
const FIRST = 6.1, LAST = 20.35, TAP = 1 / 6, WAIT = 0.28, RATE = 1.8, EVERY = 0.05;
export class SunDial {
  constructor(sf, el) { Object.assign(this, { sf, el, hour: sf.time, held: 0, since: 0, dir: 0 }); }
  label() { const m = Math.round(this.hour * 60), h = Math.floor(m / 60); return `${(h + 11) % 12 + 1}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; }
  update(dt, keys) {
    const dir = (keys.has('BracketRight') ? 1 : 0) - (keys.has('BracketLeft') ? 1 : 0); this.since += dt;
    if (dir && dir !== this.dir) { this.hour = this.sf.time + dir * TAP; this.held = 0; this.set(); } else if (dir) { this.held += dt; if (this.held > WAIT) this.hour += dir * RATE * dt; if (this.held > WAIT && this.since > EVERY) this.set(); } else if (this.dir && Math.abs(this.hour - this.sf.time) > 1e-4) this.set();
    this.dir = dir;
  }
  set() { this.hour = Math.min(LAST, Math.max(FIRST, this.hour)); this.since = 0; this.sf.setTime(this.hour); this.el.textContent = this.label(); this.el.classList.add('on'); clearTimeout(this.off); this.off = setTimeout(() => this.el.classList.remove('on'), 1500); }
}

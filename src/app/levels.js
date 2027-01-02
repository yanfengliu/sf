import { Shutter } from '../engine/shutter.js';
// How good the picture is, in three steps that one switches between at any time: with the button at the bottom right, with L, or from the start with ?level=prototype, browse or film in the address. The page remembers the choice.
//   prototype  fast and rough, for trying out where a camera flies: half as many pixels each way, fine detail only close by. A film recorded at this level takes about as long as it plays
//   browse     for going about the city: as sharp as the card manages at an even pace
//   film       everything there is, as in a finished recording: every pixel, detail from two and a half times as far. Whoever stands still gets a photograph: added up from many moments, with traced rays
//   sf.levels.set('film')      sf.levels.now: one of LEVELS      sf.levels.apply(): after somebody else, a film, had the engine
export const LEVELS = [
  { id: 'prototype', name: 'Prototype', says: 'Fast and rough, to try out where a camera flies', scale: 0.5, finer: 0.5 },
  { id: 'browse', name: 'Browsing', says: 'For going about the city', scale: 0, finer: 1 },
  { id: 'film', name: 'Film', says: 'Everything there is. Stand still and the view becomes a photograph with ray tracing', scale: 1, finer: 2.5, moments: 32 },
];
const KEEP = 'sf.level', REST = 0.9, kept = () => { try { return localStorage.getItem(KEEP); } catch { return null; } }; // REST: seconds without a move before the photograph is taken
export const levelOf = id => LEVELS.find(l => l.id === id) ?? LEVELS[1];

export class Levels {
  constructor(sf, pacer, first = null) {
    Object.assign(this, { sf, pacer, now: levelOf(first ?? kept()), photo: new Photo(sf), rest: 0, held: false, was: new Float64Array(17) }); this.build(); this.apply();
    addEventListener('keydown', ev => { if (ev.code !== 'KeyL' || ev.repeat || ev.ctrlKey || ev.metaKey || ev.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(ev.target.tagName) || sf.film?.recording) return; this.set(LEVELS[(LEVELS.indexOf(this.now) + 1) % LEVELS.length].id); this.box.classList.add('shown'); clearTimeout(this.off); this.off = setTimeout(() => this.box.classList.remove('shown'), 2600); });
  }
  // The button says which level it is; it opens the three of them, each with a line on what it is for.
  build() {
    const box = this.box = document.createElement('div'), style = document.createElement('style'); box.id = 'levels'; style.textContent = `
#levels { position: fixed; right: 14px; bottom: 11px; z-index: 6; font-size: 13px; line-height: 1.35; display: flex; flex-direction: column; align-items: flex-end; } body.filming #levels { bottom: auto; top: 14px; } body.film #levels { opacity: 0; transition: opacity 0.25s; } body.film #levels:hover, body.film #levels:focus-within, #levels.shown { opacity: 1 !important; }
#levels button { font: inherit; color: inherit; border: 0; background: none; cursor: pointer; text-align: left; } #levels > button { padding: 2px 4px; opacity: 0.66; text-shadow: 0 1px 3px #000c; } #levels > button:hover, #levels.open > button { opacity: 1; } #levels button:focus-visible { outline: 2px solid #ffb84d; outline-offset: 1px; border-radius: 6px; }
#levels div { display: none; order: -1; width: 268px; margin-bottom: 8px; padding: 7px; border-radius: 14px; background: rgb(12 17 22 / 0.82); backdrop-filter: blur(14px); } body.filming #levels div { order: 1; margin: 8px 0 0; } #levels.open div, #levels.shown div { display: block; } #levels div button { display: block; width: 100%; padding: 8px 11px 9px; border-radius: 9px; } #levels div button:hover { background: #ffffff1a; } #levels b { display: block; font-size: 14.5px; font-weight: 600; } #levels div span { opacity: 0.78; }
#levels [aria-checked="true"] { color: #1b1e21; background: #ffb84d !important; } #photo { position: fixed; left: 50%; top: 22px; transform: translateX(-50%); padding: 6px 15px 7px; border-radius: 999px; background: rgb(12 17 22 / 0.55); backdrop-filter: blur(8px); font-size: 14px; pointer-events: none; opacity: 0; transition: opacity 0.3s; } #photo.on { opacity: 0.95; }`;
    document.head.append(style); const open = this.button = document.createElement('button'); open.type = 'button'; open.title = 'Picture quality (L)'; open.setAttribute('aria-haspopup', 'true'); const list = document.createElement('div'); list.setAttribute('role', 'radiogroup'); list.ariaLabel = 'Picture quality';
    for (const l of LEVELS) { const b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; b.dataset.id = l.id; b.setAttribute('role', 'radio'); n.textContent = l.name; s.textContent = l.says; b.append(n, s); b.addEventListener('click', () => { this.set(l.id); box.classList.remove('open'); document.activeElement?.blur(); }); list.append(b); }
    open.addEventListener('click', () => { box.classList.toggle('open'); box.classList.remove('shown'); }); for (const k of ['pointerdown', 'wheel', 'keydown']) box.addEventListener(k, ev => { if (k === 'keydown' && ev.code === 'Escape') box.classList.remove('open'); if (k !== 'keydown' || ev.code !== 'KeyL') ev.stopPropagation(); }, { passive: true }); addEventListener('pointerdown', () => box.classList.remove('open'), true); box.append(open, list); const note = this.note = document.createElement('div'); note.id = 'photo'; document.getElementById('ui')?.append(box); document.body.append(note);
  }
  set(id) { this.now = levelOf(id); try { localStorage.setItem(KEEP, this.now.id); } catch { /* no room in this browser */ } this.wake(); this.apply(); this.sf.film?.refit?.(); }
  apply() {
    const { now: l, sf } = this; for (const b of this.box.querySelectorAll('[data-id]')) b.setAttribute('aria-checked', String(b.dataset.id === l.id)); this.button.textContent = `Quality: ${l.name.toLowerCase()}`;
    sf.engine.finer = l.finer; sf.haste = l.finer === 1 ? 0 : 1 / l.finer; this.pacer.hold(l.scale || null); // haste: things count as so many times farther away (world/buildings/near.js)
  }
  // The photograph makes way for the city again.
  wake() { this.rest = 0; if (this.held || this.photo.busy) this.photo.stop(); this.held = false; this.say(''); }
  say(text) { this.note.textContent = text || this.note.textContent; this.note.classList.toggle('on', !!text); }
  // Called for every picture of the page, after the camera has moved. True: the view is a photograph, or is becoming one, and nobody else draws.
  still(dt) {
    const c = this.sf.engine.camera; if (!this.now.moments || this.sf.controls.keys.size) { if (this.held || this.photo.busy) this.wake(); return false; }
    const a = this.was, m = c.matrixWorld.elements; c.updateMatrixWorld(); let moved = Math.abs(a[16] - c.fov) > 1e-4; for (let i = 0; i < 16; i++) { if (Math.abs(a[i] - m[i]) > (i > 11 ? 2e-3 : 2e-5)) moved = true; a[i] = m[i]; } a[16] = c.fov; if (moved || this.sf.controls.follow?.on) { this.wake(); return false; }
    if (this.held || this.photo.busy) return true; if ((this.rest += dt) < REST) return false; this.held = true; this.photo.take(this.now.moments, (k, n) => { if (this.held) this.say(k < n ? `Developing ${Math.round(100 * k / n)} %` : ''); }).catch(e => { console.error('[sf] photograph', e); this.wake(); this.rest = -1e9; }); return true;
  }
}

// One finished picture of a view that stands still: the city stops for it, as it does for a shutter.
class Photo {
  constructor(sf) { Object.assign(this, { sf, turn: 0, busy: false, tracer: null }); }
  async take(n, say) {
    const { sf } = this, e = sf.engine, mine = ++this.turn, here = () => this.turn === mine, nap = (ms = 0) => new Promise(ok => setTimeout(ok, ms)); this.busy = true; say(0, n);
    try {
      const [{ gather }, { Tracer }] = await Promise.all([import('./film/clock.js'), import('../engine/rays/film.js')]); if (!here()) return; const view = { e, sf, F: { rays: 1 }, size: [e.w, e.h], place() {}, watch() {} }, q = { length: 1, dial: { rays: () => 1 } };
      await gather(sf, 8000); if (!here()) return; await nap(); this.tracer ??= new Tracer(view, () => gather(sf, 3000)); this.tracer.film = view; this.tracer.q = null; await this.tracer.at(q, 0.5); if (!here()) return;
      const film = new Shutter(n); film.open(n, 1 / 60, 0.5); e.shutter = film; for (let k = 0; k < n; k++) { const dt = 0.5 / 60 / n; sf.clock += dt; sf.tick?.(dt, sf.clock); e.render(1 / 60 / n, sf.clock); say(k + 1, n); await nap(); if (!here()) return; }
    } finally { if (here()) { this.busy = false; this.bare(); } }
  }
  // Everything back as the page needs it. The last picture stays on the screen until somebody draws again.
  bare() { const e = this.sf.engine; e.shutter?.dispose(); e.shutter = null; this.tracer?.off(); }
  stop() { this.turn++; this.busy = false; this.bare(); this.tracer?.dispose(); this.tracer = null; this.sf.engine.first = true; }
}

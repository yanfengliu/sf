import './navigation.css';
import { streetMap, district, floorPlan, planOf, unitAt, useOf, drawFloor, drawCity } from './map.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const icon = path => '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + path + '"/></svg>';
const key = s => '<kbd>' + s + '</kbd>';
const list = rows => '<dl>' + rows.map(([name, ...keys]) => '<dt>' + name + '</dt><dd>' + keys.map(key).join(' ') + '</dd>').join('') + '</dl>';
const template = views => `
  <div class="scene" role="button" tabindex="0" aria-label="Enlarge map">
    <canvas aria-hidden="true"></canvas>
    <div class="pin" hidden></div>
    <div class="you"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1 21 22 12 18 3 22Z" fill="#ffbb4d" stroke="#131d2c" stroke-linejoin="round" stroke-width="2.2"/><path d="M6 18 12 5 12 16Z" fill="#ffe2a0"/></svg></div>
    <span class="north">N<svg width="11" height="13" viewBox="0 0 12 14" aria-hidden="true"><path d="M6 0 12 14 6 10 0 14Z" fill="#fff"/><path d="M6 0 12 14 6 10" fill="#96adb9"/></svg></span>
    <span class="scale"></span>
    <div class="tools" hidden>
      <button type="button" data-act="fit"><span>City</span></button>
      <button type="button" data-act="center" aria-label="Center on me" title="Center on me">${icon('M12 2v3m10 7h-3m-7 10v-3M2 12h3 M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0')}</button>
      <button type="button" data-act="out" aria-label="Zoom map out">−</button>
      <button type="button" data-act="in" aria-label="Zoom map in">+</button>
    </div>
  </div>
  <div class="where"><b></b><i></i><span>San Francisco</span></div>
  <div class="guide" hidden><span></span><button type="button" data-act="fly" hidden>Fly here</button><button type="button" data-act="unit" hidden></button></div>
  <div class="keys" hidden>
    <h2>Getting around</h2>
    ${list([['Move','W','A','S','D'],['Turn','←','→'],['Move forward or back','↑','↓'],['Walk or fly','F'],['Run or fly faster','Shift'],['First or third person on foot','C'],['Fly up or down','E','Q'],['Close a panel or go outside','Esc']])}
    <h2>Look around</h2>
    ${list([['Select a person, car or building','Click'],['Look around','Right drag'],['Pan','Middle drag'],['Zoom','Wheel'],['Change the time','[',']'],['Map','M'],['Controls','?'],['Film tools','V']])}
    <h2>Visit a viewpoint</h2>
    <div class="places">${views.slice(0, 9).map((v, i) => '<button type="button" data-place="' + i + '">' + key(i + 1) + v.name + '</button>').join('')}</div>
    <p>Touch to select. Drag to turn, use two fingers to pan or pinch to zoom.</p>
  </div>
  <div class="toggle">
    <button type="button" data-act="map" aria-expanded="false" aria-keyshortcuts="M">Map ${key('M')}</button>
    <button type="button" data-act="keys" aria-expanded="false" aria-keyshortcuts="Shift+/ H"><span class="short">Keys</span><span class="full">Controls</span> ${key('?')}</button>
    <button type="button" data-act="fold" class="fold"></button>
  </div>`;

export class Navigator {
  constructor(sf) {
    this.sf = sf;
    const root = this.root = document.createElement('aside');
    root.id = 'navigator'; root.setAttribute('aria-label', 'Navigation');
    root.innerHTML = template(sf.controls.views);
    const get = s => root.querySelector(s);
    this.scene = get('.scene'); this.canvas = get('canvas');
    this.you = get('.you'); this.pin = get('.pin'); this.north = get('.north');
    this.ctx = this.canvas.getContext('2d', { alpha: false });
    this.keys = get('.keys'); this.where = get('.where');
    this.guide = get('.guide'); this.tools = get('.tools'); this.scale = get('.scale');
    this.label = get('.where span'); this.level = get('.where b'); this.unit = get('.where i');
    this.map = get('[data-act="map"]'); this.help = get('[data-act="keys"]');
    this.fold = get('.fold'); this.nextUnit = get('[data-act="unit"]');
    document.getElementById('ui').append(root);
    this.mode = ''; this.reset(); this.show('');
    new ResizeObserver(() => { this.view = null; }).observe(this.scene);
    root.addEventListener('click', ev => {
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.place !== undefined) {
        this.close(); sf.controls.flyTo(sf.controls.views[+b.dataset.place]);
      } else this.action(b.dataset.act);
    });
    const dismiss = () => { if (this.mode) this.close(); };
    sf.controls.el.addEventListener('pointerdown', dismiss);
    document.getElementById('out')?.addEventListener('click', dismiss);
    // Register before Exit, so Escape can close the map without leaving a building.
    window.addEventListener('keydown', e => this.keydown(e), { capture: true });
    this.pointers();
  }

  keydown(e) {
    if (this.sf.film?.on || e.ctrlKey || e.altKey || e.metaKey || e.target.closest?.('input,textarea,select,[contenteditable]')) return;
    let action;
    if (e.code === 'KeyM') action = 'map';
    else if (e.key === '?' || e.code === 'Slash' || e.code === 'KeyH') action = 'keys';
    else if (e.code === 'Escape' && this.mode) action = 'close';
    else if (this.mode === 'map' && /^(Equal|Minus|NumpadAdd|NumpadSubtract)$/.test(e.code)) action = /Equal|Add/.test(e.code) ? 'in' : 'out';
    else if (this.root.contains(e.target) && /^(Space|Enter)$/.test(e.code)) {
      e.stopImmediatePropagation();
      if (e.target === this.scene) { e.preventDefault(); if (!e.repeat) this.action('map'); }
      return;
    } else {
      if (this.mode && /^(Digit|Numpad[1-9]|KeyV)/.test(e.code)) this.close();
      return;
    }
    e.preventDefault(); e.stopImmediatePropagation();
    if (!e.repeat || action === 'in' || action === 'out') this.action(action);
  }

  close() { this.show(''); this.sf.controls.el.focus({ preventScroll: true }); }
  reset() { this.focus = this.zoom = this.target = this.drag = this.view = this.inspect = this.detail = null; }
  // A single apartment may already span the entire floor. In that
  // case let the same button focus on the room under the player.
  detailOf(id) {
    const homes = this.plan?.units, unit = homes?.get(id);
    if (unit && (homes.size > 1 || id !== this.room?.home)) return unit;
    if (this.room?.loops && this.plan?.rooms.length > 1) return { label: 'room', rooms: [this.room], margin: 2 };
  }
  select(id, closeUp) {
    this.reset();
    if (id != null && id !== this.room?.home) this.inspect = id;
    const area = closeUp && this.detailOf(id ?? this.room?.home);
    if (!area) return;
    this.detail = planOf(area);
    // Keep the approach to the doorway visible on a room close-up.
    if (area.margin && this.detail) {
      this.detail.w += 2 * area.margin;
      this.detail.h += 2 * area.margin;
    }
  }
  show(mode) {
    this.mode = mode;
    this.scene.setAttribute('role', mode === 'map' ? 'group' : 'button');
    this.scene.tabIndex = mode === 'map' ? -1 : 0;
    this.reset();
    const small = !mode && this.folded;
    this.root.classList.toggle('expanded', !!mode);
    this.scene.hidden = this.where.hidden = !!small || mode === 'keys';
    this.keys.hidden = mode !== 'keys';
    this.guide.hidden = this.tools.hidden = mode !== 'map';
    this.fold.innerHTML = icon(mode ? 'M6 6l12 12M18 6 6 18' : small ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6');
    this.fold.setAttribute('aria-label', mode ? 'Close' : small ? 'Show minimap' : 'Hide minimap');
    this.map.setAttribute('aria-expanded', mode === 'map');
    this.help.setAttribute('aria-expanded', mode === 'keys');
    this.map.firstChild.nodeValue = this.plan ? 'Plan ' : 'Map ';
    if (mode === 'keys') this.keys.scrollTop = 0;
    this.scene.setAttribute('aria-label', mode === 'map' ? 'Map, drag to pan or scroll to zoom' : 'Enlarge map');
    this.describe();
    this.next = 0;
  }
  describe() {
    this.guide.querySelector('[data-act="fly"]').hidden = !this.target;
    const homes = this.plan?.units, view = homes?.get(this.inspect ?? this.room?.home);
    const area = this.detailOf(this.inspect ?? this.room?.home);
    this.tools.querySelector('span').textContent = this.detail ? 'Full floor' : area ? 'Fit ' + area.label : this.plan ? 'Fit' : 'City';
    const guide = this.guide.querySelector('span');
    this.nextUnit.hidden = true;
    if (homes) {
      const ids = [...homes.keys()];
      const active = ids.indexOf(this.inspect ?? this.room?.home);
      if (ids.length > 1 || active < 0 || this.inspect != null) {
        const next = this.inspect != null && active === ids.length - 1 && !homes.has(this.room?.home)
          ? null : ids[(active + 1) % ids.length];
        this.nextId = next;
        this.nextUnit.textContent = next == null || next === this.room?.home ? 'Back to me' : 'View ' + homes.get(next).label;
        this.nextUnit.hidden = false;
      }
      if (view) {
        const rooms = (n, name) => n ? n + ' ' + name + (n === 1 ? '' : 's') : '';
        const layout = view.studio && !view.beds ? 'Studio' : rooms(view.beds, 'bedroom');
        const detail = [layout, rooms(view.baths, 'bath'), rooms(view.wcs, 'WC')].filter(Boolean);
        guide.textContent = [view.label, ...detail].join(' · ');
      } else guide.textContent = 'Shared area · ' + homes.size + (homes.size === 1 ? ' apartment' : ' apartments');
      this.scene.setAttribute('aria-label', this.mode === 'map' ? 'Select an apartment or zoom in' : 'Enlarge floor plan');
      return;
    }
    guide.textContent = this.plan
      ? (this.plan.gates.length ? 'Green marks exits. Blue marks stairs.' : 'Blue marks stairs. Use Go outside to leave.')
      : this.target ? district(this.city, ...this.target, true) || 'Selected location' : 'Drag to pan. Choose a spot to fly there.';
  }
  action(a) {
    if (a === 'close' || a === this.mode || a === 'fold' && this.mode) { this.close(); return; }
    if (a === 'fold') { this.folded = !this.folded; this.show(''); }
    else if (a === 'map' || a === 'keys') this.show(a);
    else if (a === 'unit' && !this.nextUnit.hidden) {
      this.select(this.nextId, this.detail);
    } else if (a === 'fit' && this.plan) {
      this.select(this.inspect ?? this.room?.home, !this.detail);
    } else if (a === 'center' || a === 'fit') {
      this.reset();
      if (a === 'fit' && !this.plan) {
        this.focus = [-1610, 3540];
        this.zoom = Math.min(this.scene.clientWidth / 15500, this.scene.clientHeight / 15900);
      }
    } else if (a === 'fly' && this.target) {
      const [x, z] = this.target, y = this.sf.groundAt(x, z);
      this.close();
      const roof = this.sf.solids?.inside(x, z)?.top ?? y;
      const eye = Math.max(this.sf.groundAt(x, z + 95), this.sf.solids?.inside(x, z + 95)?.top ?? y);
      this.sf.controls.flyTo({ at: [x, z + 95], y: Math.max(y + 215, roof + 95, eye + 28), look: [x, y, z], fov: 54 });
    } else if (a === 'in' || a === 'out') this.magnify(a === 'in' ? 1.7 : 1 / 1.7);
    this.next = 0; this.describe();
  }

  pointers() {
    const s = this.scene;
    const offset = e => {
      const rect = s.getBoundingClientRect();
      return [e.clientX - rect.left - rect.width / 2, e.clientY - rect.top - rect.height / 2];
    };
    s.addEventListener('wheel', e => {
      if (this.mode !== 'map') return;
      e.preventDefault();
      this.magnify(Math.exp(clamp(-e.deltaY * (e.deltaMode ? .09 : .003), -.7, .7)), ...offset(e));
    }, { passive: false });
    s.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('button') || !this.view || this.drag) return;
      const v = this.view;
      this.drag = { id: e.pointerId, from: offset(e), x: v.x, z: v.z, scale: v.scale, moved: false };
      s.setPointerCapture(e.pointerId);
    });
    s.addEventListener('pointermove', e => {
      const d = this.drag;
      if (!d || e.pointerId !== d.id || !this.mode) return;
      const [a, b] = offset(e), dx = a - d.from[0], dz = b - d.from[1];
      if (!d.moved && Math.abs(dx) + Math.abs(dz) < 5) return;
      d.moved = true;
      this.pan(d.x - dx / d.scale, d.z - dz / d.scale);
    });
    s.addEventListener('lostpointercapture', e => { if (e.pointerId === this.drag?.id) this.drag = null; });
    s.addEventListener('pointerup', e => {
      const d = this.drag;
      if (e.pointerId !== d?.id) return;
      this.drag = null;
      if (!this.mode) this.show('map');
      else if (!d.moved && this.plan?.units) {
        const [a, b] = offset(e);
        const id = unitAt(this.plan, d.x + a / d.scale, d.z + b / d.scale);
        const selected = id === this.inspect || id === this.room?.home ? null : id;
        if (this.detail) this.select(selected ?? this.room?.home, true);
        else this.inspect = selected;
        this.view = null; this.describe(); this.next = 0;
      } else if (!d.moved && !this.plan) {
        const [a, b] = offset(e), x = d.x + a / d.scale, z = d.z + b / d.scale;
        this.target = x < -9700 || z < -3500 || x > 5760 || z > 12000 ? null : [x, z];
        this.describe(); this.next = 0;
      }
    });
  }
  pan(x, z) {
    const p = this.plan;
    this.focus = p ? [clamp(x, p.x - p.w / 2, p.x + p.w / 2), clamp(z, p.z - p.h / 2, p.z + p.h / 2)]
      : [clamp(x, -9700, 5760), clamp(z, -3500, 12000)];
    this.view = null; this.next = 0;
  }
  magnify(k, a = 0, b = 0) {
    const v = this.view ?? this.drawn;
    if (!v) return;
    const s = this.zoom || v.scale;
    this.zoom = clamp(s * k, this.plan ? this.fit * .75 : .009, this.plan ? 165 : 3.2);
    if (this.focus || a || b) {
      const [x, z] = this.focus || [v.x, v.z];
      this.pan(x + a * (1 / s - 1 / this.zoom), z + b * (1 / s - 1 / this.zoom));
    }
    this.view = null; this.next = 0;
  }

  update(now) {
    if (now < this.next || this.sf.film?.on) return;
    this.next = now + 1000 / 65;
    const sf = this.sf;
    if (!this.loading) {
      this.loading = true;
      fetch('/world/atlas.bin').then(r => {
        if (!r.ok) throw Error('Map unavailable');
        return r.arrayBuffer();
      }).then(streetMap).then(city => {
        this.city = city; this.view = null; this.check = 0;
      }).catch(() => { this.label.textContent = 'Map unavailable'; });
    }
    const c = sf.controls, p = c.cam.position, q = c.cam.quaternion;
    const h = sf.exit.h, w = sf.inside?.walker;
    const hall = !h && sf.exit.hall?.plan;
    const r = h && (w?.h === h && h.rooms?.get(w.room) || sf.inside.here?.h === h && sf.inside.here);
    const house = h || hall || null;
    const floor = r ? r.k : h && h === this.house ? this.floor : null;
    if (house !== this.house || this.floor !== floor) {
      this.house = house; this.floor = floor; this.room = null;
      this.plan = hall ? planOf(hall) : h && floor != null ? floorPlan(h, floor) : null;
      this.check = 0;
      this.level.textContent = this.plan?.floor ?? ''; this.unit.textContent = '';
      this.show(this.mode);
    }
    if (this.plan) {
      if (r && this.room !== r) {
        this.label.textContent = useOf(r);
        const changed = this.room?.home !== r.home;
        if (changed) this.inspect = null;
        this.room = r; this.view = null;
        if (this.detail && changed) this.reset();
        else if (this.detail && this.inspect == null && !this.detail.rooms.includes(r)) this.select(r.home, true);
        this.unit.textContent = this.plan.units?.get(r.home)?.label ?? '';
        this.describe();
      } else if (hall && !this.room) { this.label.textContent = hall.name; this.room = hall; }
    } else if (this.city && !(now < this.check)) {
      this.check = now + 500;
      const name = district(this.city, p.x, p.z) || 'San Francisco Bay';
      if (this.label.textContent !== name) this.label.textContent = name;
    }
    if (this.scene.hidden || !this.plan && !this.city) return;
    const yaw = Math.atan2(-2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
    const big = this.mode === 'map';
    if (!this.plan && !big) {
      const band = c.height > 900 ? 4 : c.height > 320 ? 3 : c.height > 100 ? 2 : c.height > 24 ? 1 : 0;
      if (this.band !== band) { this.band = band; this.view = null; }
    }
    let v = this.view;
    if (v && !this.plan && !this.focus &&
        Math.max(Math.abs(p.x - v.x), Math.abs(p.z - v.z)) * v.scale > v.pad - 3) v = null;
    if (!v) {
      const width = this.scene.clientWidth, height = this.scene.clientHeight;
      if (!width || !height) return;
      const pad = this.plan || this.focus ? 0 : big ? 48 : 29;
      const dpr = Math.min(devicePixelRatio, 2);
      const w = width + 2 * pad, h = height + 2 * pad;
      const canvas = this.canvas;
      const a = Math.round(w * dpr), b = Math.round(h * dpr);
      if (canvas.width !== a || canvas.height !== b) {
        canvas.width = a; canvas.height = b;
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      }
      const frame = this.detail || this.plan;
      const [x, z] = this.focus || (frame ? [frame.x, frame.z] : [p.x, p.z]);
      const tools = big && height > 165 ? 45 : 0;
      const fit = box => Math.min((width - (big ? 36 : 21)) / box.w, (height - tools - (big ? 28 : 18)) / box.h, 165);
      this.fit = this.plan ? fit(this.plan) : 0;
      const fitted = this.detail ? Math.max(this.fit, fit(frame)) : this.fit;
      const scale = this.zoom || (this.plan ? fitted : big ? .55 : [.62, .36, .18, .085, .04][this.band]);
      this.drawn = this.view = v = { w, h, x, z: big && this.plan && !this.focus ? z + (tools / 2) / scale : z, scale, pad, dpr };
      const len = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find(n => n * scale >= 34);
      this.scale.hidden = !big || !len || len * scale > Math.min(100, width - 225);
      if (big && len) {
        this.scale.style.width = len * scale + 'px';
        this.scale.textContent = len >= 1000 ? len / 1000 + ' km' : len + ' m';
      }
      // Keep labels and fixture symbols out from under the controls.
      if (this.plan && big) v.avoid = [this.tools, this.north, this.scale].filter(el => !el.hidden).map(el => {
        const a = el.offsetWidth / 2, b = el.offsetHeight / 2;
        return [el.offsetLeft + a, el.offsetTop + b, a + 2, b + 2];
      });
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (this.plan) drawFloor(this.ctx, this.plan, v, big, this.room, this.inspect);
      else drawCity(this.ctx, this.city, v, big);
      this.lastX = this.lastZ = this.lastYaw = NaN;
    }
    const cx = v.w / 2 - v.pad, cz = v.h / 2 - v.pad;
    const dx = Math.round((p.x - v.x) * v.scale * 2) / 2, dz = Math.round((p.z - v.z) * v.scale * 2) / 2;
    const t = Math.round(yaw * 180 / Math.PI);
    if (dx !== this.lastX || dz !== this.lastZ || t !== this.lastYaw || this.lastPin !== this.target) {
      const sx = v.pad ? dx : 0, sz = v.pad ? dz : 0;
      this.canvas.style.transform = 'translate(' + (-v.pad - sx) + 'px,' + (-v.pad - sz) + 'px)';
      this.you.style.transform = 'translate(' + (cx + dx - sx) + 'px,' + (cz + dz - sz) + 'px) rotate(' + t + 'deg)';
      this.pin.hidden = !this.target;
      if (this.target) {
        const x = cx + (this.target[0] - v.x) * v.scale - sx, z = cz + (this.target[1] - v.z) * v.scale - sz;
        this.pin.style.transform = 'translate(' + x + 'px,' + z + 'px)';
      }
      this.lastX = dx; this.lastZ = dz; this.lastYaw = t; this.lastPin = this.target;
    }
  }
}

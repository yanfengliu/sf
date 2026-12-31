import * as THREE from 'three';
import { zoomOf } from '../world/buildings/near.js';
// Shared by the city page and the asset stage: solar position, timekeeping, and the capture hook used by tools/shot.mjs.
export function sunAt(hour, day = 266) { const lat = 37.802 * Math.PI / 180, B = 2 * Math.PI * (day - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B), dec = 23.45 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + day) / 365), st = hour + (4 * (-122.419 + 105) + eot) / 60, H = (st - 12) * 15 * Math.PI / 180; const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(-Math.sin(H), Math.tan(dec) * Math.cos(lat) - Math.sin(lat) * Math.cos(H)); return new THREE.Vector3(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)); }
// Where the moon stands in 2026, to about a third of a degree (after the short formula of the Astronomical Almanac), and how strong its light is as a share of the sun's: the full moon gives a quarter of a lux, a half moon a tenth of that.
const D = Math.PI / 180, sin = v => Math.sin(v * D), cos = v => Math.cos(v * D);
export function moonAt(hour, day = 266) {
  const d = 9496.5 + day - 1 + (hour + 7) / 24, T = d / 36525, lon = 218.32 + 481267.881 * T + 6.29 * sin(135.0 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T) + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T), lat = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  const v = (l, b) => [cos(b) * cos(l), 0.9175 * cos(b) * sin(l) - 0.3978 * sin(b), 0.3978 * cos(b) * sin(l) + 0.9175 * sin(b)], m = v(lon, lat), g = 357.528 + 0.9856003 * d, s = v(280.460 + 0.9856474 * d + 1.915 * sin(g) + 0.020 * sin(2 * g), 0), off = 180 - Math.acos(Math.max(-1, Math.min(1, m[0] * s[0] + m[1] * s[1] + m[2] * s[2]))) / D;
  const H = 280.46061837 + 360.98564736629 * d - 122.419 - Math.atan2(m[1], m[0]) / D, el0 = Math.asin(0.6129 * m[2] + 0.7902 * Math.hypot(m[0], m[1]) * cos(H)), el = el0 - 0.95 * D * Math.cos(el0), k = Math.hypot(m[0], m[1]), east = -k * sin(H), north = m[2] * 0.7902 - k * cos(H) * 0.6129, f = Math.cos(el) / Math.max(1e-6, Math.hypot(east, north));
  return { dir: new THREE.Vector3(east * f, Math.sin(el), -north * f), share: 2.0e-6 * 10 ** (-0.4 * (0.026 * off + 4e-9 * off ** 4)), off, days: d, turn: (280.46061837 + 360.98564736629 * d - 122.419) % 360 };
}
export function runtime(sf, e, { views, still }) {
  sf.engine = e; sf.time = 10.4; sf.day ??= 179; sf.setTime = (h, day = sf.day) => { sf.time = h; sf.day = day; e.sky.setSun(sunAt(h, day), moonAt(h, day)); e.bounce?.relight(still ? 3 : 0); e.afar.relight(still); sf.fog?.clock(h); sf.onTime?.(h); }; sf.groundAt ??= () => 0;
  sf.setView = v => { v = typeof v === 'string' ? views[v] : v; const c = e.camera, y = v.y ?? sf.groundAt(v.at[0], v.at[1]) + (v.h ?? 1.7); c.position.set(v.at[0], y, v.at[1]); c.fov = v.fov || 50; c.up.set(0, 1, 0); c.lookAt(...v.look); e.reset(); sf.controls?.sync(); };
  sf.resize = () => { const [w, h, k] = sf.frame ?? [innerWidth, innerHeight]; e.resize(w, h, k ?? (still ? 1 : Math.min(devicePixelRatio, 2))); }; /* frame: the shape of a film (film/index.js) */ addEventListener('resize', sf.resize); sf.resize();
  const zoom = () => zoomOf(e.camera.fov), eye = () => sf.eye ?? e.camera.position; /* sf.eye: a film knows where its camera will be in a moment and what its long lens shows, see world/buildings/near.js */ sf.settle = async first => { await Promise.all(e.baking ?? []); if (!first) await sf.sheets?.settle(eye(), zoom()); await sf.homes?.settle(eye(), zoom()); await sf.town?.settle(eye(), zoom()); if (!first) await sf.dress?.shores?.horizon(e.camera.position, true); await sf.dress?.landmarks?.settle?.(first); await (sf.crowd ?? sf.dress?.people)?.settle?.(first); if (!first) await sf.photos?.sharpen(true); }; sf.stream = () => { sf.sheets.update(eye(), zoom()); sf.homes.update(eye(), zoom()); sf.town.update(eye(), zoom()); sf.dress?.shores?.horizon(e.camera.position); sf.photos.flush(); };
  sf.clock = 100; sf.step = (n = 1, dt = 1 / 60) => { for (let i = 0; i < n; i++) { sf.clock += dt; sf.tick?.(dt, sf.clock); e.render(dt, sf.clock); } };
  // A settled frame at a fixed moment. `at` sets the simulation clock, `frames` how long history accumulates.
  sf.still = async j => {
    for (const k of ['pos', 'look']) if (j[k]?.[1]?.up !== undefined) j[k][1] = sf.groundAt(j[k][0], j[k][2]) + j[k][1].up; // so many metres above the ground
    if (j.pos) sf.setView({ at: [j.pos[0], j.pos[2]], y: j.pos[1], look: j.look, fov: j.fov || 50 }); else sf.setView(j.view); if (j.fov) e.camera.fov = j.fov; if (j.turn) e.camera.quaternion.set(...j.turn); // turn: the exact attitude of a photo's camera
    if (j.time != null || j.day != null) sf.setTime(j.time ?? sf.time, j.day ?? sf.day); e.debug = j.debug || 0; await sf.settle?.();
    const n = j.frames || 40; sf.clock = (j.clock ?? 100) - n / 60; e.reset(); sf.step(n); await new Promise(r => requestAnimationFrame(r)); sf.step(1, 1e-6);
    return { y: +e.camera.position.y.toFixed(1), calls: e.r.info.render.calls, Mtris: +(e.r.info.render.triangles / 1e6).toFixed(2) };
  };
  // GPU cost of a frame, measured with a blocking readback so queued work is included.
  sf.bench = (n = 30) => { const gl = e.r.getContext(), px = new Uint8Array(4), sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); sf.step(3); sync(); const t = performance.now(); sf.step(n); sync(); return +((performance.now() - t) / n).toFixed(2); };
}

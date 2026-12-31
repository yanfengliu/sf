// What a bird sees, as its eye mirrors it: a round picture of everything about its head, taken once from the place of the eye while nobody looks. The cornea is a ball, so the whole city stands in it, upright and small, the far things at its rim.
//   const S = new Sights(sf);   await S.take({ at, out, hour, day })      at: the middle of the eye, out: the way it looks. Without an hour in the light of the moment.
// The same picture says from where the light comes there: six colours, from east, west, above, below, south, north (six). The sky of the engine is the same everywhere; under a tree at dawn it is not.
//   It resolves with null, and nothing is kept, when somebody let go of all pictures meanwhile (dispose) or when stop.now, handed in with the rest, is set: both are looked at after every wait and between two of the six directions.
//   S.near(at) → the picture that belongs to this place and hour: { tex, M, six, share } or null. share: 1 within a metre and a quarter of an hour, 0 from six metres or forty minutes on.
// The six directions are drawn by the engine itself, one after the other on the canvas of the page and with everything that belongs to a picture, then laid into one round map: the middle of the map is what the eye looks at, a place q (−1 … 1) in it is a place on the cornea, seen from straight ahead. So the map is finest where the lens comes nearest.
import * as THREE from 'three';
import { GAIN, Pass, SHLIGHT, compiled, rt } from '../../engine/common.js';

const FACES = [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, -1]], { hypot, abs, min, max, sin, cos, atan2 } = Math, soft = (a, b, v) => { v = min(1, max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };

const GLOW = 0.60, NIGHT = -0.06 /* so low the sun stands when lamps are lit */, LAMP = [-0.10, 0.26, 0.0115] /* a lamp high up before the eye: its place on the map and its size. It is the last light the eye shows before the lids meet */;

export class Sights {
  constructor(sf) {
    this.sf = sf; this.list = []; this.pass = new Pass(/* glsl */`uniform sampler2D tIn; uniform mat3 uFace; uniform float uGain, uCap; uniform vec4 uLamp; in vec2 vUv; out vec4 o;
void main() { vec3 c = vec3(0.0); float size = fwidth(vUv.x) * 2.0; for (int i = 0; i < 16; i++) { vec2 q = vUv * 2.0 - 1.0 + (vec2(i & 3, i >> 2) - 1.5) * 0.25 * size; float l = length(q); if (l > 0.9995) q *= 0.9995 / l; float z = sqrt(max(1.0 - dot(q, q), 0.0)); vec3 d = uFace * (2.0 * z * vec3(q, z) - vec3(0.0, 0.0, 1.0)), a = abs(d); // d: seen from the camera, z behind it
    if (d.z < 0.0 && a.z >= a.x && a.z > a.y) c += min(textureLod(tIn, d.xy / a.z * 0.5 + 0.5, 0.0).rgb / uGain, vec3(uCap)); }
  c /= 16.0; if (uLamp.w > 0.0) { vec2 q = vUv * 2.0 - 1.0 - uLamp.xy; float d = dot(q, q) / (uLamp.z * uLamp.z); c += vec3(1.0, 0.60, 0.25) * uLamp.w * (exp(-d) + 0.012 * exp(-d / 30.0)); }
  o = vec4(c, 1.0); }`, { tIn: null, uLamp: { value: new THREE.Vector4() }, uFace: { value: new THREE.Matrix3() }, uGain: 1, uCap: 1.5 /* the sun itself is drawn by the eye, sharp and with its shade: here it would be there twice */ }, { name: 'sight', blending: THREE.AdditiveBlending });
    // Every piece of the round map stands for the same share of all directions, so the light on a side is the mean over the map. On the whole it is about as bright as the engine's sky, for the whole picture is balanced for that; what differs is colour and side
    this.six = new Pass(SHLIGHT + GAIN + /* glsl */`uniform sampler2D tIn; uniform mat3 uBack; in vec2 vUv; out vec4 o; const vec3 SIDE[6] = vec3[6](vec3(1.0, 0.0, 0.0), vec3(-1.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0), vec3(0.0, -1.0, 0.0), vec3(0.0, 0.0, 1.0), vec3(0.0, 0.0, -1.0));
void main() { vec3 c[6]; for (int k = 0; k < 6; k++) c[k] = vec3(0.0); float n = 0.0, here = 0.0, sky = 0.0;
  for (int a = 0; a < 32; a++) for (int b = 0; b < 32; b++) { vec2 q = (vec2(a, b) + 0.5) / 16.0 - 1.0; float l = dot(q, q); if (l > 1.0) continue; n += 1.0; float z = sqrt(1.0 - l); vec3 d = uBack * (2.0 * z * vec3(q, z) - vec3(0.0, 0.0, 1.0)), s = textureLod(tIn, q * 0.5 + 0.5, 6.0).rgb; for (int k = 0; k < 6; k++) c[k] += s * max(dot(d, SIDE[k]), 0.0); }
  for (int k = 0; k < 6; k++) { c[k] *= 4.0 / n; here += lum(c[k]) * uGain; sky += lum(skyIrr(SIDE[k])); }
  o = vec4(c[int(gl_FragCoord.x)] * clamp(pow(sky / max(here, 1e-9), 0.85), 0.6, 4.0), 1.0); }`, { tIn: null, uBack: { value: new THREE.Matrix3() }, uGain: 1, uSH: sf.engine.ambient.uSH }, { name: 'light of a place' });
  }
  async take({ at, out, hour, day, stop, size = 3072, frames = 16 }) {
    const { sf } = this, e = sf.engine, c = e.camera, lamp = this.pass.uniforms.uLamp.value.set(0, 0, 0, 0), V = THREE.Vector3, over = () => this.gone || stop?.now; await compiled(e.r, this.pass, this.six); if (over()) return null;
    const was = { p: c.position.clone(), q: c.quaternion.clone(), fov: c.fov, aspect: c.aspect, near: c.near, macro: e.macro, shutter: e.shutter, hour: sf.time, day: sf.day, eye: sf.eye, view: c.view && { ...c.view }, debug: e.debug, jitter: e.jitter };
    const Z = new V(...out).normalize(), X = new V(0, 1, 0).cross(Z).normalize(), Y = new V().crossVectors(Z, X), M = new THREE.Matrix3().set(X.x, X.y, X.z, Y.x, Y.y, Y.z, Z.x, Z.y, Z.z) /* the city → the map */, back = M.clone().transpose(), tex = rt(size, size, { mips: true }), six = rt(6, 1, { filter: THREE.NearestFilter }); let kept = false, sun = null;
    const stand = () => { e.macro = null; e.shutter = null; e.debug = 0; e.jitter = true; sf.eye = undefined; if (c.view?.enabled) c.clearViewOffset(); c.position.set(...at); c.near = 0.02; c.fov = 90; c.aspect = 1; if (sun) e.sky.setSun(sun.clone()); };
    try {
      stand(); c.updateProjectionMatrix(); this.taking = true; const light = hour !== undefined || day !== undefined; if (light) { sf.setTime(hour ?? sf.time, day ?? sf.day); const s = e.sky.sun, turn = this.glow(s, Z); if (turn) e.sky.setSun(sun = new V(s.x * cos(turn) - s.z * sin(turn), s.y, s.x * sin(turn) + s.z * cos(turn))); if (s.y < NIGHT) lamp.set(...LAMP, 60 / max(e.sky.gain, 1e-3)); } await sf.settle?.(); if (over()) return null; if (light) { e.bounce?.relight(3); e.afar.relight(true); }
      const clear = e.r.autoClear, m = new THREE.Matrix4(), O = new V(), to = new V(), up = new V(); e.r.setRenderTarget(tex); e.r.setClearColor(0, 0); e.r.clear(true, false, false);
      for (const f of FACES) {
        if (f !== FACES[0]) { await new Promise(ok => setTimeout(ok)); if (over()) return null; stand(); } // a click gets its turn between two of them
        to.set(...f).applyMatrix3(back); up.set(...f[1] ? [0, 0, -f[1]] : [0, 1, 0]).applyMatrix3(back); m.lookAt(O.set(0, 0, 0), to, up); c.quaternion.setFromRotationMatrix(m); c.updateProjectionMatrix(); e.reset(); for (let i = 0; i < frames; i++) e.render(1 / 60, sf.clock);
        const u = this.pass.uniforms; u.tIn.value = e.hist[e.frameNo & 1].texture; u.uGain.value = e.sky.gain; u.uFace.value.setFromMatrix4(m).transpose().multiply(back); e.r.autoClear = false; this.pass.render(e.r, tex); lamp.w = 0; e.r.autoClear = clear;
      }
      this.pass.uniforms.tIn.value = null; { const u = this.six.uniforms; u.tIn.value = tex.texture; u.uGain.value = e.sky.gain; u.uBack.value.copy(back); this.six.render(e.r, six); u.tIn.value = null; } kept = true; const sight = { at: [...at], M, tex: tex.texture, target: tex, six, hour: sf.time, day: sf.day }; this.list.push(sight); if (this.list.length > 4) this.drop(this.list.shift()); return sight;
    } finally {
      if (!kept) this.drop({ target: tex, six }); this.taking = false; e.debug = was.debug; e.jitter = was.jitter;
      if (!this.gone) { /* whoever closed the film in the meantime has put camera and hour where they want them */ e.macro = was.macro; e.shutter = was.shutter; sf.eye = was.eye; c.position.copy(was.p); c.quaternion.copy(was.q); c.fov = was.fov; c.aspect = was.aspect; c.near = was.near; if (was.view?.enabled) { const v = was.view; c.setViewOffset(v.fullWidth, v.fullHeight, v.offsetX, v.offsetY, v.width, v.height); } c.updateProjectionMatrix(); if (sun || sf.time !== was.hour || sf.day !== was.day) { sf.setTime(was.hour, was.day); e.bounce?.relight(3); e.afar.relight(true); } }
      e.r.setRenderTarget(null); e.reset();
    }
  }
  // By how much the glow of dawn and dusk is turned for this picture alone (radians, 0 if it stands well). It lies along one side of the sky only, often behind an eye, and then the eye would look out into the night while the whole picture round it is golden: so it comes round as far as GLOW from where the eye looks, and runs as a strip over pupil and iris.
  glow(sun, out) { if (sun.y < -0.22 || sun.y > 0.14) return 0; const d = atan2(sun.z, sun.x) - atan2(out.z, out.x), w = atan2(sin(d), cos(d)); return abs(w) > GLOW ? (w < 0 ? -GLOW : GLOW) - w : 0; }
  share(s, [x, y, z]) { const h = abs(s.hour - this.sf.time), d = hypot(s.at[0] - x, s.at[1] - y, s.at[2] - z); return (1 - soft(1, 6, d)) * (1 - soft(0.25, 0.7, min(h, 24 - h))); }
  near(at) { let best = null, most = 0; for (const s of this.list) { const k = this.share(s, at); if (k > most) { most = k; best = s; } } return best; }
  // Frees them all, about 100 MB each. One that is just being taken goes as well: whoever waits for it gets null
  dispose() { this.gone = true; for (const s of this.list.splice(0)) this.drop(s); for (const p of [this.pass, this.six]) { p.material.dispose(); Pass.all.delete(p); } }
  drop(s) { s.target.dispose(); s.six.dispose(); }
}

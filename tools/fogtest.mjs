// The fog of a film (src/engine/fog) and what changed with it, without a browser and without a card: node tools/fogtest.mjs
// Every shader is read as a driver would read it, the same second gives the same fog, and the lamps of the Golden Gate Bridge come on in a row in both languages.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
globalThis.document ??= { createElement: () => ({ getContext: () => null, style: {} }), createElementNS: () => ({ style: {} }) }; globalThis.window ??= globalThis; globalThis.self ??= globalThis;
// Stars, halos, small lamps, streams of cars and shore lights keep their shaders to themselves: here they hand them out.
const KEPT = ['engine/stars.js', 'engine/lamps.halo.js', 'engine/lamps.small.js', 'world/things/night/streams.js', 'world/things/shorelights.js'];
registerHooks({ load(url, context, next) { const r = next(url, context); return KEPT.some(f => url.endsWith('/src/' + f)) ? { ...r, source: Buffer.from(r.source).toString() + '\nexport const shaders = { VERT, FRAG };' } : r; } });
const THREE = await import('three'), { check, run } = await import('../src/world/assets/yards/glsl.mjs'), { COMMON, GAIN } = await import('../src/engine/common.js'), { VIEW } = await import('../src/engine/renderer.js'), { Sky } = await import('../src/engine/sky.js'), { FilmFog } = await import('../src/engine/fog/film.js'), { lay } = await import('../src/engine/fog/light.js'), { MAP, hills, stream } = await import('../src/engine/fog/flow.js'), { PHOTOCELL, cellOf } = await import('../src/engine/lamps.table.js'), { GG, LG } = await import('../src/world/assets/landmarks/bridge/plan.js');

// 1. Shaders.
const v = value => ({ value }), r = { setRenderTarget() {}, render() {}, clear() {}, getContext: () => ({}), compile: () => new Set(), compileAsync: async () => {} }, sky = new Sky(r), bank = { way: new Uint8Array(4), field: { W: 2, H: 2, x0: 0, z0: 0, res: 1e5 }, u: { uFog: v(new THREE.Vector4()) } };
const fog = new FilmFog({ r, sky, skyU: sky.u, view: { uCam: v(0), uProj: v(0), uRes: v(0) }, g: {}, ambient: { uSH: v([]) }, shutter: null }, bank); await fog.ready(() => 0).catch(e => { if (!fog.pOver || !fog.base) throw e; }); // the driver is missing, the rest is there
let n = 0; for (const p of [fog.pBed, fog.pRoof, fog.pMarch, fog.pSo, fog.pOver, ...fog.light.passes]) { const m = p.material, c = check(m.fragmentShader, { stage: 'fragment', defines: m.defines }); assert.deepEqual(c.errors, [], m.name); assert(c.samplers <= 16, `${m.name} reads ${c.samplers} textures`); n++; }
for (const f of KEPT) { const { shaders: { VERT, FRAG } } = await import('../src/' + f), frag = COMMON + VIEW + (/stars|halo/.test(f) ? GAIN : '') + FRAG; assert.deepEqual(check(VERT, { stage: 'vertex' }).errors, [], f); assert.deepEqual(check(frag, { stage: 'fragment' }).errors, [], f); assert.equal(frag.match(/uniform vec4 uFogLayer/g).length, 1, f); n += 2; }

// 2. The stream parts before a hill, closes behind it and runs faster beside it, and it is the same whenever it is asked for.
const hill = (x, z) => 260 * Math.exp(-((x + 6900) ** 2 + (z + 1500) ** 2) / 9e4), way = (x, z) => Math.max(0, x + 9000), a = stream(hill, way), b = stream(hill, way); assert.deepEqual(a.base, b.base); assert.deepEqual(a.past, b.past);
const at = (x, z) => (Math.floor((z - MAP.z) / MAP.cell) * MAP.w + Math.floor((x - MAP.x) / MAP.cell)) * 4, north = (x, z) => -a.base[at(x, z) + 1], speed = (x, z) => Math.hypot(a.base[at(x, z)], a.base[at(x, z) + 1]); assert(north(-7250, -1750) > 0.3 && north(-7250, -1250) < -0.3, 'the fog does not part before the hill'); assert(north(-6550, -1750) < -0.3 && north(-6550, -1250) > 0.3, 'the fog does not close behind the hill'); assert(speed(-6900, -2050) > 1.1 * speed(-8600, -1500), 'the fog does not hurry past the hill'); assert(a.base.every(Number.isFinite) && a.past.every(Number.isFinite));
{ const h = hills(a.base, new THREE.Vector3(-0.995, 0.052, 0.08)), o = at(-6500, -1470), free = at(-7300, -1500); assert(h[o] > a.base[o + 2] + 100 && h[o + 1] > 3, 'behind the hill lies no shade'); assert(h[free] < a.base[free + 2], 'before the hill lies shade'); }

// 3. Where it is laid: the bridge has its fixed place, a shot elsewhere gets one before the lens, and a hair's breadth changes nothing.
assert.deepEqual(lay([-6138, 197, -2852], [-5275, 117, -2354]), lay([-6118, 188, -2884], [-5255, 108, -2386])); const shore = lay([-8327, 9.9, 2493], [-8337, 6.4, 2393]); assert.deepEqual(shore, lay([-8326.9, 9.9, 2493.1], [-8337, 6.4, 2393.1])); assert(shore.near[1] < 2493 && shore.near[1] + 236 * 8 > 2493 && shore.map[1] + MAP.h * MAP.cell > 2600 && shore.map[1] < -4000);

// 4. The lamps of the bridge: one after the other, from the city to Marin, and the glass of a lamp burns when its light does.
const glass = COMMON + PHOTOCELL + 'uniform vec2 uFoot; out vec4 o; void main() { o = vec4(lampOn(uFoot)); }', burns = (x, z, uDusk) => Object.values(run(glass, { stage: 'fragment', uniforms: { uFoot: [x, z], uDusk } }).run({ gl_FragCoord: [0.5, 0.5, 0, 1], vUv: [0, 0] }))[0][0]; let last = 0;
for (let s = -440; s < LG + 440; s += 183) for (const t of [8, -8]) { const x = GG.X(s, t), z = GG.Z(s, t), when = cellOf(x, z); assert(when < last - (t > 0 ? 0.05 : -0.001), 'the lamps of the bridge are out of their row'); last = when; assert(burns(x, z, when - 0.12) > 0.98 && burns(x, z, when + 0.12) < 0.02); }
for (const [x, z] of [[-3000.25, 1000.5], [0, 0], [1234.5, -678.25]]) assert(burns(x, z, cellOf(x, z) - 0.12) > 0.98 && burns(x, z, cellOf(x, z) + 0.12) < 0.02);
console.log(`The fog of a film: ${n} shaders read, the stream goes round hills, and the lamps of the bridge burn one after the other.`); process.exit(0);

import * as THREE from 'three';
// Every program the page is going to need, asked for as soon as there is something to draw with: the graphics driver then works on all of them side by side while the city is still on its way.
// Two materials with the same text share one program in three.js, so when the real ones turn up, theirs is already there. The list is public/world/shaders.bin, recorded by tools/shaders.mjs.
// A shader that is missing from it, or has changed since, is simply built when it is first drawn.
// want: which of them by name; those for dissolves wait until the first picture is up.
export function ahead(engine, { lines, list }, want = () => true) {
  const text = a => a.map(i => lines[i]).join('\n'), geo = new THREE.BufferGeometry(), scene = new THREE.Scene(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3));
  const mats = list.filter(q => want(q.n)).map(({ n, d, v, f }) => { const m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, name: n, vertexShader: text(v), fragmentShader: text(f), defines: d }); scene.add(new THREE.Mesh(geo, m)); return m; }), of = m => engine.r.properties.get(m).currentProgram;
  const done = engine.r.compileAsync(scene, engine.camera); return { done, unused: () => mats.filter(m => of(m)?.usedTimes === 1).map(m => m.name), let() { for (const m of mats) m.dispose(); } };
}
// For the tool that writes the list: notes the text of every program three.js builds from now on.
export function record() { const seen = new Map(); THREE.Material.prototype.onBeforeCompile = function (p) { seen.set(JSON.stringify([this.defines ?? {}, p.vertexShader, p.fragmentShader]), this.name); }; return () => [...seen].map(([k, n]) => { const [d, v, f] = JSON.parse(k); return { n, d, v, f }; }); }

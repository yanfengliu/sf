// A name on every other stern, painted from one sheet of forty-eight invented names. It rides with its boat.
import * as THREE from 'three';
import { gMaterial } from '../../../src/engine/materials.js';
import { SWAY } from '../../../src/world/assets/waterfront/material.js';
import { SEA } from './layout.js';
export const NAMES = ['Second Wind', 'Kestrel', 'Windward', 'Sea Glass', 'Halcyon', 'Blue Moon', 'Osprey', 'Solstice', 'Wanderlust', 'Tern', 'Sirocco', 'Fair Winds', 'Lady Fog', 'Petrel', 'Serenity', 'Mischief', 'Aurora', 'Sandpiper', 'Free Spirit', 'Tidewater', 'Nimbus', 'Zephyr', 'Curlew', 'Sunday', 'Restless', 'Cormorant', 'Gallivant', 'Moonraker', 'Harbor Rat', 'Islander', 'Pelican', 'Corsair', 'Daydream', 'Skylark', 'Marigold', 'Andromeda', 'Tsunami', 'La Brisa', 'Merganser', 'Endeavor', 'Quicksilver', 'Escapade', 'Lucky Penny', 'Estrella', 'Northern Star', 'Puffin', 'Old Salt', 'Reverie'];
let sheet = null;
function atlas() {
  if (sheet) return sheet; const c = document.createElement('canvas'), H = 32; c.width = 256; c.height = H * NAMES.length; const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
  NAMES.forEach((s, i) => { const [fill, edge] = [['#1c2a4a', '#f2efe6'], ['#f4f0e4', '#1a2238'], ['#d9b45a', '#1c1a16'], ['#7a2326', '#f2efe6']][(i * 7 + (i >> 2)) % 4]; x.font = `${i % 3 ? 'italic ' : ''}bold ${i % 2 ? 25 : 23}px ${i % 3 === 0 ? 'Georgia, serif' : i % 3 === 1 ? '"Times New Roman", serif' : 'Verdana, sans-serif'}`; x.strokeStyle = edge; x.lineWidth = 4; x.strokeText(s, 128, i * H + H / 2 + 1, 248); x.fillStyle = fill; x.fillText(s, 128, i * H + H / 2 + 1, 248); });
  sheet = new THREE.CanvasTexture(c); sheet.flipY = false; sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 8; return sheet;
}
// list: [{ x, z, yaw (the boat), q: [z of the stern, height, width, how far the stern leans out per metre of height], name }]
export function names(engine, list) {
  const n = list.length, iO = new Float32Array(n * 4), iQ = new Float32Array(n * 4), iN = new Float32Array(n), box = new THREE.Box3();
  list.forEach((l, i) => { iO.set([l.x, l.z, l.yaw, l.q[3]], i * 4); iQ.set([l.q[0], l.q[1], l.q[2], l.name % NAMES.length], i * 4); iN[i] = 0; box.expandByPoint(new THREE.Vector3(l.x, SEA, l.z)); });
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('iO', new THREE.InstancedBufferAttribute(iO, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(iQ, 4)); g.instanceCount = n;
  box.expandByScalar(9); g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
  const m = gMaterial({ name: 'boat-names', side: THREE.DoubleSide, uniforms: { tNames: { value: atlas() } }, vert: /* glsl */`in vec3 position; in vec4 iO, iQ; ${SWAY} out vec2 vUv;
void main() { float s = sin(iO.z), c = cos(iO.z), dy = position.y * iQ.z * 0.062; vec3 l = vec3(position.x * iQ.z * 0.5, iQ.y + dy, iQ.x + dy * iO.w + 0.018), p = vec3(iO.x + c * l.x + s * l.z, ${SEA.toFixed(2)} + l.y, iO.y - s * l.x + c * l.z), o = vec3(iO.x, ${SEA.toFixed(2)}, iO.y), rt = vec3(c, 0, -s), bk = vec3(s, 0, c);
  vUv = vec2(position.x * 0.5 + 0.5, (iQ.w + 0.5 - position.y * 0.5) / ${NAMES.length}.0); emit(swayed(p, o, rt, bk, uTime), swayed(p, o, rt, bk, uPrevTime), bk); }`, frag: /* glsl */`in vec2 vUv; uniform sampler2D tNames; void main() { vec4 t = texture(tNames, vUv); if (t.a < 0.45) discard; writeG(t.rgb, normalize(vN), 0.35, 0.0, 0.0, 0.0, 1.0); }` });
  const mesh = new THREE.Mesh(g, m.main); mesh.matrixAutoUpdate = false; engine.opaque.add(mesh); return mesh;
}

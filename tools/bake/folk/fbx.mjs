// Reads an FBX file in Node: three's loader with just enough of a browser around it to skip the pictures.
import fs from 'node:fs'; import * as THREE from 'three';
const fake = () => ({ addEventListener() {}, removeEventListener() {}, style: {}, set src(v) {}, get src() { return ''; } });
globalThis.document ??= { createElementNS: fake, createElement: fake }; globalThis.window ??= globalThis; globalThis.self ??= globalThis;
const { FBXLoader } = await import('three/examples/jsm/loaders/FBXLoader.js');
export function readFbx(file) { const b = fs.readFileSync(file), w = console.warn; console.warn = () => {}; const o = new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); console.warn = w; o.updateMatrixWorld(true); return o; }
export { THREE };

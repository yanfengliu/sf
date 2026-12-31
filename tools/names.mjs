// Finds what `node --check` does not see: a name nobody declared, and one that is used before its own `const` has run. Both only fail at run time, and in a page that draws every frame they fail sixty times a second.
// Finds as well a file that is not UTF-8. Node and the page of the work read it all the same, with a wrong character in it, but the site can no longer be built.
//   node tools/names.mjs [file ...]     without files: everything the page and the bakes are made of
// The publish runs it over the code that goes out (tools/site.mjs).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { parseAst } from 'vite';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const KNOWN = new Set(('undefined NaN Infinity globalThis Object Array String Number Boolean BigInt Symbol Function Math JSON Date RegExp Error TypeError RangeError SyntaxError EvalError ReferenceError AggregateError Map Set WeakMap WeakSet WeakRef FinalizationRegistry Promise Proxy Reflect Intl Atomics ArrayBuffer SharedArrayBuffer DataView Int8Array Uint8Array Uint8ClampedArray Int16Array Uint16Array Int32Array Uint32Array Float16Array Float32Array Float64Array BigInt64Array BigUint64Array parseInt parseFloat isNaN isFinite encodeURIComponent decodeURIComponent encodeURI decodeURI escape unescape eval '
  + 'console setTimeout clearTimeout setInterval clearInterval queueMicrotask structuredClone fetch URL URLSearchParams TextEncoder TextDecoder AbortController AbortSignal Blob File FormData Headers Request Response performance crypto atob btoa WebAssembly ReadableStream WritableStream TransformStream CompressionStream DecompressionStream MessageChannel MessagePort BroadcastChannel Event EventTarget CustomEvent MessageEvent DOMException '
  + 'window document self location navigator history screen innerWidth innerHeight outerWidth outerHeight devicePixelRatio localStorage sessionStorage indexedDB caches requestAnimationFrame cancelAnimationFrame requestIdleCallback cancelIdleCallback getComputedStyle matchMedia addEventListener removeEventListener dispatchEvent postMessage onmessage close importScripts Worker SharedWorker Image ImageData ImageBitmap createImageBitmap OffscreenCanvas VideoEncoder VideoFrame Path2D FontFace HTMLElement HTMLCanvasElement HTMLImageElement Element Node Document DocumentFragment CanvasRenderingContext2D WebGL2RenderingContext WebGLRenderingContext ResizeObserver IntersectionObserver MutationObserver PerformanceObserver PointerEvent MouseEvent KeyboardEvent WheelEvent TouchEvent XMLHttpRequest FileReader DOMParser alert confirm prompt open isSecureContext visualViewport scheduler reportError CSS origin scrollX scrollY '
  + 'process Buffer global require module exports __dirname __filename setImmediate clearImmediate').split(' '));
const FN = /^(FunctionDeclaration|FunctionExpression|ArrowFunctionExpression)$/, kids = function* (n) { for (const k in n) { const v = n[k]; if (k === 'parent') continue; if (Array.isArray(v)) { for (const q of v) if (q?.type) yield q; } else if (v?.type) yield v; } };

export function names(code, file = '') {
  let away = 0; const ast = parseAst(code), out = [], line = at => code.slice(0, at).split('\n').length, say = (n, what) => out.push(`${file}:${line(n.start)} ${n.name} ${what}`);
  const bound = (p, f) => { if (!p) return; if (p.type === 'Identifier') f(p); else if (p.type === 'ObjectPattern') p.properties.forEach(q => bound(q.type === 'RestElement' ? q.argument : q.value, f)); else if (p.type === 'ArrayPattern') p.elements.forEach(q => bound(q, f)); else if (p.type === 'AssignmentPattern') bound(p.left, f); else if (p.type === 'RestElement') bound(p.argument, f); };
  const scope = (up, fn = false) => ({ up, fn, has: new Map() }); // name -> where it begins to exist, 0 for what is hoisted
  const vars = (n, s) => { if (FN.test(n.type) || n.type === 'StaticBlock' || /^Class/.test(n.type)) return; if (n.type === 'VariableDeclaration' && n.kind === 'var') for (const d of n.declarations) bound(d.id, q => s.has.set(q.name, 0)); for (const k of kids(n)) vars(k, s); };
  const lexical = (list, s) => { for (let n of list) { if (/^Export(Named|Default)Declaration$/.test(n.type)) n = n.declaration ?? n; if (n.type === 'VariableDeclaration' && n.kind !== 'var') for (const d of n.declarations) bound(d.id, q => s.has.set(q.name, d.id.type === 'Identifier' ? d.end : q.end)); /* names taken out of an object exist one after the other */ else if (n.type === 'FunctionDeclaration' && n.id) s.has.set(n.id.name, 0); else if (n.type === 'ClassDeclaration' && n.id) s.has.set(n.id.name, n.end); else if (n.type === 'ImportDeclaration') for (const q of n.specifiers) s.has.set(q.local.name, 0); } };
  const use = (n, s) => { let same = true; for (let c = s; c; c = c.up) { const at = c.has.get(n.name); if (at !== undefined) { if (same && at > n.start) say(n, 'is used before it is declared'); return; } if (c.fn) same = false; } if (!KNOWN.has(n.name) && !away && !(n.name === 'sf' && file.startsWith('tools/'))) say(n, 'is not declared anywhere'); };
  const inside = (p, s) => { if (!p || p.type === 'Identifier') return; if (p.type === 'AssignmentPattern') { visit(p.right, s); inside(p.left, s); } else if (p.type === 'ObjectPattern') for (const q of p.properties) { if (q.computed) visit(q.key, s); inside(q.type === 'RestElement' ? q.argument : q.value, s); } else if (p.type === 'ArrayPattern') p.elements.forEach(q => inside(q, s)); else if (p.type === 'RestElement') inside(p.argument, s); else visit(p, s); }; // defaults and computed keys of a pattern
  const target = (p, s) => { bound(p, q => use(q, s)); inside(p, s); };
  function visit(n, s) {
    if (!n) return; const t = n.type;
    if (t === 'Identifier') return use(n, s);
    if (t === 'MemberExpression') { visit(n.object, s); if (n.computed) visit(n.property, s); return; }
    if (t === 'Property' || t === 'MethodDefinition' || t === 'PropertyDefinition' || t === 'AccessorProperty') { if (n.computed) visit(n.key, s); if (t === 'PropertyDefinition' && n.value) { visit(n.value, scope(s, true)); return; } visit(n.value, s); return; }
    if (t === 'VariableDeclaration') { for (const d of n.declarations) { inside(d.id, s); visit(d.init, s); } return; }
    if (FN.test(t)) { const f = scope(s, true); if (t === 'FunctionExpression' && n.id) f.has.set(n.id.name, 0); if (t !== 'ArrowFunctionExpression') f.has.set('arguments', 0); for (const p of n.params) bound(p, q => f.has.set(q.name, 0)); for (const p of n.params) inside(p, f); if (n.body.type === 'BlockStatement') { vars(n.body, f); const b = scope(f); lexical(n.body.body, b); for (const q of n.body.body) visit(q, b); } else visit(n.body, f); return; }
    if (t === 'ClassDeclaration' || t === 'ClassExpression') { const c = scope(s); if (n.id) c.has.set(n.id.name, 0); visit(n.superClass, s); for (const q of n.body.body) visit(q, c); return; }
    if (t === 'BlockStatement' || t === 'StaticBlock') { const b = scope(s, t === 'StaticBlock'); if (t === 'StaticBlock') for (const q of n.body) vars(q, b); lexical(n.body, b); for (const q of n.body) visit(q, b); return; }
    if (t === 'SwitchStatement') { visit(n.discriminant, s); const b = scope(s); for (const c of n.cases) lexical(c.consequent, b); for (const c of n.cases) { visit(c.test, b); c.consequent.forEach(q => visit(q, b)); } return; }
    if (t === 'ForStatement') { const b = scope(s); if (n.init) lexical([n.init], b); visit(n.init, b); visit(n.test, b); visit(n.update, b); visit(n.body, b); return; }
    if (t === 'ForOfStatement' || t === 'ForInStatement') { const b = scope(s); if (n.left.type === 'VariableDeclaration') { visit(n.right, s); for (const d of n.left.declarations) bound(d.id, q => b.has.set(q.name, 0)); for (const d of n.left.declarations) inside(d.id, b); } else { visit(n.right, s); target(n.left, s); } visit(n.body, b); return; }
    if (t === 'CatchClause') { const b = scope(s); bound(n.param, q => b.has.set(q.name, 0)); inside(n.param, b); visit(n.body, b); return; }
    if (t === 'AssignmentExpression') { if (n.left.type === 'MemberExpression') visit(n.left, s); else target(n.left, s); visit(n.right, s); return; }
    if (t === 'LabeledStatement') return visit(n.body, s); if (t === 'BreakStatement' || t === 'ContinueStatement' || t === 'MetaProperty' || t === 'ImportDeclaration' || t === 'ExportAllDeclaration') return;
    if (t === 'ExportNamedDeclaration') { if (n.declaration) visit(n.declaration, s); else if (!n.source) for (const q of n.specifiers) if (q.local.type === 'Identifier') use({ ...q.local, start: Infinity }, s); return; }
    if (t === 'CallExpression' && n.callee.type === 'MemberExpression' && /^(evaluate|evaluateHandle|waitForFunction|addInitScript)$/.test(n.callee.property.name)) { visit(n.callee, s); away++; for (const q of n.arguments) visit(q, s); away--; return; } // runs in the page, with the page's names
    if (t === 'UnaryExpression' && n.operator === 'typeof' && n.argument.type === 'Identifier') return;
    for (const k of kids(n)) visit(k, s);
  }
  const top = scope(null, true); lexical(ast.body, top); for (const n of ast.body) vars(n, top); for (const n of ast.body) visit(n, top); return out;
}

// For the build of the site: stops it when something is found.
export const checkNames = () => ({ name: 'names', transform: { order: 'pre', handler(code, id) { const f = path.relative(ROOT, id.split('?')[0]).replaceAll('\\', '/'); if (!/^(src|regions)\/.*\.js$/.test(f)) return null; const l = names(code, f); if (l.length) throw new Error(l.join('\n')); return null; } } });

const strict = new TextDecoder('utf-8', { fatal: true });
export const read = p => { const b = fs.readFileSync(p); try { return strict.decode(b); } catch { let n = 0, at = b.indexOf(10); const good = to => { try { strict.decode(b.subarray(0, to)); return true; } catch { return false; } }; while (at >= 0 && good(at)) { n++; at = b.indexOf(10, at + 1); } throw new Error(`is not written in UTF-8, first in line ${n + 1}`); } };

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const walk = function* (d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { if (f.name === 'node_modules' || f.name[0] === '.') continue; const p = path.join(d, f.name); if (f.isDirectory()) yield* walk(p); else if (/\.m?js$/.test(f.name)) yield p; } };
  const given = process.argv.slice(2), list = given.length ? given.map(f => path.resolve(f)) : ['src', 'regions', 'tools'].flatMap(d => [...walk(path.join(ROOT, d))]); let bad = 0, n = 0;
  for (const p of list) { n++; const f = path.relative(ROOT, p).replaceAll('\\', '/'); let l; try { l = names(read(p), f); } catch (e) { l = [`${f} ${e.message.split('\n')[0]}`]; } for (const q of l) { console.log(q); bad++; } }
  console.log(`${n} files, ${bad} found`); process.exit(bad ? 1 : 0);
}

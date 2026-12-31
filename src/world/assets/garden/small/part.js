// How the parts of small life come into the city and leave it again: ./blooms.js, ./foliage.js, ./dew.js, ./bee/draw.js, ../../trees/perch.js, ../../trees/roost.js.
//   await stand(part, worker, what, name)       lets the worker build `what` away from the page and gives it to part.open(). If anything goes wrong, nothing of the part stays behind
//   drop(engine, part, { meshes, geos, maps })  takes a part out of the pictures and off the graphics card. geos, maps: geometries that no mesh shows just now, and pictures
const ask = (w, what, name) => new Promise((ok, no) => { w.onerror = e => { w.terminate(); no(new Error(`${name}: ${e.message}`)); }; w.onmessage = ({ data }) => { w.terminate(); console.log(`[sf] ${name}: built in`, Math.round(data.ms), 'ms'); ok(data); }; w.postMessage(what); });
export async function stand(part, worker, what, name) { try { return await part.open(await ask(worker, what, name)); } catch (e) { part.leave(); throw e; } }

// How far a part has come, 0 to 1: at once, unless somebody stands there already. part.since: the second of the city's clock from which it comes
export const grown = (part, t) => part.since === undefined ? 1 : Math.min(1, Math.abs(t - part.since) / 1.4);

export function drop(engine, part, { meshes = [], geos = [], maps = [] }) {
  part.on = false; const i = engine.sets?.indexOf(part) ?? -1; if (i >= 0) engine.sets.splice(i, 1); const G = new Set(geos), M = new Set(), gl = engine.r?.getContext(); for (const o of meshes) { o.removeFromParent(); G.add(o.geometry); M.add(o.material); }
  for (const g of G) { const all = [g.index, ...Object.values(g.attributes)]; g.dispose(); for (const b of all) if (b?.isGLBufferAttribute) gl.deleteBuffer(b.buffer); } // what came with trickle() is ours to delete: three.js only knows of it once it has been drawn
  for (const m of M) m.dispose(); for (const t of maps) t?.dispose();
}

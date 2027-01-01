// One helper of sound.mjs: makes the layers it is asked for, one after the other.
import { parentPort, workerData } from 'node:worker_threads'; import { FILES } from './levels.mjs'; import { sceneOf } from './scene.mjs'; import { powers } from './loud.mjs';
const { film, table, world } = workerData, S = await sceneOf(film, new Float64Array(table)); S.W = world;
parentPort.on('message', async ({ name }) => { const t0 = performance.now(); try { const make = (await import(`./layers/${FILES[name] ?? name}.mjs`))[name]; if (!make) throw new Error(`nobody makes "${name}"`); const { L, R } = await make(S); parentPort.postMessage({ name, L, R, P: powers({ L, R }), took: performance.now() - t0 }, [L.buffer, R.buffer]); } catch (e) { parentPort.postMessage({ name, error: e.stack ?? String(e) }); } });
parentPort.postMessage({ ready: true });

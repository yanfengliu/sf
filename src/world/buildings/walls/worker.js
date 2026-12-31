// Builds single houses again for the lens that is near them and takes their walls apart (cut.js), off the main thread. { job, r }: the record of a house, sent by the page. Nothing is loaded here and nothing kept from one house to the next.
import { marker } from '../../regions.js';
import { wallsOf } from './house.js';

onmessage = async ({ data: d }) => {
  try {
    const mark = await marker(), w = wallsOf(mark(d.r) ?? d.r); postMessage({ job: d.job, w }, Object.values(w.parts).flatMap(p => p ? Object.values(p).filter(ArrayBuffer.isView).map(a => a.buffer) : []));
  } catch (e) { postMessage({ job: d.job, error: String(e?.stack || e) }); }
};

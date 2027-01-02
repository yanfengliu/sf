// Turns finished pictures into a video file, in the browser and without any other program. H.264 first, because everything plays it; what a browser cannot do is left to the next one in the list.
import { Mp4 } from './mp4.js';

const LEVELS = [[108000, 0x1f], [216000, 0x20], [245760, 0x28], [522240, 0x2a], [983040, 0x33], [2073600, 0x34], [4177920, 0x3c], [8355840, 0x3d]]; // how many blocks of 16 by 16 a second each level of H.264 allows. Too low a level and the browser refuses: then the film comes out in H.265, which Windows alone does not play
const hex = n => n.toString(16).padStart(2, '0');
export function codecs(w, h, fps) { const blocks = Math.ceil(w / 16) * Math.ceil(h / 16) * fps, level = (LEVELS.find(l => l[0] >= blocks) ?? LEVELS.at(-1))[1]; return [`avc1.6400${hex(level)}`, `avc1.4d00${hex(level)}`, 'hvc1.1.6.L156.B0', 'vp09.00.52.08', 'av01.0.13M.08']; }
// Millions of bits a second that keep leaves, water and film grain clean.
export const rateFor = (w, h, fps) => Math.round(Math.min(240, 0.20 * w * h * fps / 1e6 * (fps > 40 ? 0.85 : 1)));

export class Recorder {
  // rate: millions of bits a second
  static async open({ width, height, fps, rate = rateFor(width, height, fps) }) {
    if (typeof VideoEncoder === 'undefined') throw new Error('This browser cannot write videos. Chrome and Edge can.'); let config = null; const list = codecs(width, height, fps);
    search: for (const codec of list) for (const hardwareAcceleration of ['no-preference', 'prefer-software']) { const c = { codec, width, height, bitrate: rate * 1e6, bitrateMode: 'variable', framerate: fps, latencyMode: 'quality', hardwareAcceleration, ...(codec.startsWith('avc') ? { avc: { format: 'avc' } } : {}) }; try { if ((await VideoEncoder.isConfigSupported(c)).supported) { config = c; break search; } } catch { /* this one does not know that format */ } }
    if (!config) throw new Error(`No video format of this browser takes pictures of ${width} by ${height}.`); return new Recorder(config, fps);
  }
  constructor(config, fps) { this.config = config; this.fps = fps; this.n = 0; this.failed = null; this.file = new Mp4({ width: config.width, height: config.height, fps }); this.coder = new VideoEncoder({ output: (c, m) => this.file.add(c, m), error: e => { this.failed = e; } }); this.coder.configure(config); }
  // canvas: has to hold the picture at this very moment, so this is called right after it is drawn.
  add(canvas) { if (this.failed) throw this.failed; const us = 1e6 / this.fps, f = new VideoFrame(canvas, { timestamp: Math.round(this.n * us), duration: Math.round(us), alpha: 'discard' }); this.coder.encode(f, { keyFrame: this.n % Math.round(this.fps) === 0 }); f.close(); this.n++; }
  async room() { while (this.coder.encodeQueueSize > 3 && !this.failed) await new Promise(ok => setTimeout(ok, 2)); if (this.failed) throw this.failed; }
  async close() { await this.coder.flush(); if (this.failed) throw this.failed; this.coder.close(); return this.file.blob(); }
  cancel() { try { this.coder.close(); } catch { /* already gone */ } this.file = null; }
}
export function save(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }

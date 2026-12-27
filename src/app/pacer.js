// Keeps motion even. Measures what a frame really costs and picks the best plan that fits: every display refresh at full sharpness, then every refresh
// at a slightly lower internal resolution, then every second refresh (on fast displays), and only then anything blurrier.
export class Pacer {
  constructor(engine) {
    this.e = engine; const gl = this.gl = engine.r.getContext(); this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.free = []; this.wait = []; this.gpu = 0; this.refresh = 1000 / 60; this.every = 1; this.tick = 0; this.last = 0; this.deltas = []; this.changed = 0; this.first = 0; /* when the first picture was drawn */ this.cpu = 0;
  }
  // Called on each display refresh. True when this one should draw.
  due(now) {
    if (this.last) { const d = now - this.last; if (d > 2 && d < 60) { this.deltas.push(d); if (this.deltas.length > 90) this.deltas.shift(); if (this.deltas.length % 30 === 0) { const s = [...this.deltas].sort((a, b) => a - b); this.refresh = s[Math.floor(s.length * 0.2)]; } } } this.last = now; return ++this.tick % this.every === 0;
  }
  begin() { this.t0 = performance.now(); if (!this.ext || this.wait.length > 4) { this.q = null; return; } this.q = this.free.pop() || this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.q); }
  end(now) {
    this.first ||= now;
    this.cpu += (performance.now() - this.t0 - this.cpu) * 0.05; if (this.q) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.wait.push(this.q); }
    while (this.wait.length && this.gl.getQueryParameter(this.wait[0], this.gl.QUERY_RESULT_AVAILABLE)) { const q = this.wait.shift(); if (!this.gl.getParameter(this.ext.GPU_DISJOINT_EXT)) { const ms = this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 400) this.took(ms); } this.free.push(q); }
    if (!this.gpu || (this.list?.length ?? 0) < 12 || now - this.changed < 1500 || now - this.first < 2500) return; // the first seconds are not typical: shaders and buffers are still being used for the first time
    const young = now - this.first < 25000 ? 1.6 : 1; /* for a while the rest of the city is still being sent to the graphics card: that is no reason for a blurrier picture, unless it is far too slow */ const cur = [this.every, this.e.scale], keep = this.plan(0.95, young), want = this.plan(0.80, young), better = (a, b) => a[0] < b[0] || (a[0] === b[0] && a[1] > b[1] + 0.01);
    const next = better(cur, keep) ? this.plan(0.88, young) : better(want, cur) && (want[0] < cur[0] || want[1] > cur[1] + 0.09 || want[1] === 1) ? want : cur; if (next === cur || (next[0] === cur[0] && next[1] === cur[1])) return;
    this.every = next[0]; this.changed = now; if (next[1] !== cur[1]) this.rescale(next[1], now);
  }
  // What a frame usually costs: of the last 48 the one that 40 % stay below. A single frame that sends a lot to the graphics card, or waits for a shader, says nothing about the next.
  took(ms) { const L = this.list ??= []; L.push(ms); if (L.length > 48) L.shift(); if (L.length < 12 && this.gpu) return; this.gpu = [...L].sort((a, b) => a - b)[Math.floor(L.length * 0.4)]; }
  // Best [refreshes per frame, resolution scale] whose cost stays below `share` of the time there is. About 60% of a frame's cost follows the number of pixels.
  plan(share, patience = 1) {
    const T = this.refresh, slow = Math.max(1, Math.round(16.8 / T)), px = this.e.scale ** 2; for (const [n, least] of slow > 1 ? [[1, 0.75], [slow, 0.55]] : [[1, 0.55]]) { const room = n * T * share * (n === slow ? patience : 1); if (this.cpu > room && n < slow) continue; /* a busy script gets more time, never a blurrier picture: that would not help it */ const s = Math.sqrt(Math.max(0, (room / this.gpu - 0.4) / 0.6 * px)); if (s >= least) return [n, Math.min(1, Math.floor(s * 20) / 20)]; } return [slow, 0.55];
  }
  rescale(s, now) { this.list = []; this.e.scale = s; this.changed = now + 1500; this.e.resize(this.e.cssW, this.e.cssH, this.e.dpr); }
}

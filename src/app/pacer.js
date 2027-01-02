// Pace drawing against display callbacks. Keep a whole number of callbacks
// per picture so intervals stay even on a fixed-refresh display.
const slowest = ms => Math.max(1, Math.floor(17.1 / ms));
export class Pacer {
  constructor(engine) {
    this.e = engine; const gl = this.gl = engine.r.getContext(); this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.free = []; this.wait = []; this.gpu = 0; this.refresh = 1000 / 60; this.every = 1; this.elapsed = Infinity; this.last = 0; this.deltas = []; this.list = []; this.displayCount = 0; this.gpuCount = 0;
    this.order = new Float64Array(90); this.different = 0; this.period = 0; this.frames = 0; this.changed = 0; this.first = 0; /* when the first picture was drawn */ this.cpu = 0;
    this.drawn = performance.now();
  }
  // Seconds since the last picture, measured from registration on the
  // first callback. A pending callback can predate registration. Ignore it
  // and count skipped refreshes towards the next picture. Bound tab resumes.
  advance(now) {
    if (!(now > this.drawn && now > this.last) || !this.due(now)) return 0;
    const dt = Math.min(.1, (now - this.drawn) / 1000);
    this.drawn = now;
    return dt;
  }
  // Called on each display refresh. True when this one should draw.
  due(now) {
    const d = now - this.last;
    if (this.last && d > 2 && d < 60) {
      const n = ++this.displayCount;
      this.deltas[(n - 1) % 90] = d;
      // A slower display gives a row of similar intervals. A busy
      // renderer can miss alternating numbers of callbacks instead.
      if (d <= 1.45 * this.refresh) this.different = 0;
      else {
        if (Math.abs(d - this.period) > Math.max(1, d * .07)) this.different = 0;
        this.period += (d - this.period) / ++this.different;
      }
      if (this.different === 12) {
        this.displayCount = this.deltas.length = this.different = 0;
        this.refresh = this.period;
        this.every = Math.min(this.every, slowest(this.refresh));
      } else if (n % 30 === 0) {
        // On a busy screen single refreshes can be less than a fifth
        // of all intervals. Keep the usual estimate for ordinary jitter.
        const usual = this.percentile(this.deltas, .2);
        const short = this.order[Math.floor(this.deltas.length * .05)];
        const next = usual > 1.45 * short ? short : usual;
        // Requiring a steady run above for a slower screen matters
        // when every single callback in the sample is late. Preserve
        // the drawing interval until plan() has measured the new load.
        if (next < 1.45 * this.refresh) {
          this.every = Math.min(slowest(next), Math.max(1, Math.round(this.refresh * this.every / next)));
          this.refresh = next;
        }
      }
    }
    this.last = now;
    // Measure from the last picture, including missed callbacks. This
    // still works on the first refresh after moving a window. Leave
    // room for a rounded or slightly early timestamp, never catch up.
    this.elapsed += d;
    // A burst of very short callbacks can underestimate the display
    // period. Never wait out a second callback once 15 ms have elapsed.
    if (this.elapsed < Math.min(15, (this.every - .2) * this.refresh)) return false;
    this.elapsed = 0;
    return true;
  }
  percentile(list, fraction) {
    const a = this.order;
    if (a.length > list.length) a.fill(Infinity, list.length);
    a.set(list); a.sort();
    return a[Math.floor(list.length * fraction)];
  }
  begin() { this.t0 = performance.now(); if (!this.ext || this.wait.length > 4) { this.q = null; return; } this.q = this.free.pop() || this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, this.q); }
  end(now) {
    this.first ||= now;
    this.cpu += (performance.now() - this.t0 - this.cpu) * 0.05; if (this.q) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.wait.push(this.q); }
    while (this.wait.length && this.gl.getQueryParameter(this.wait[0], this.gl.QUERY_RESULT_AVAILABLE)) { const q = this.wait.shift(); if (!this.gl.getParameter(this.ext.GPU_DISJOINT_EXT)) { const ms = this.gl.getQueryParameter(q, this.gl.QUERY_RESULT) / 1e6; if (ms > 0 && ms < 400) this.took(ms); } this.free.push(q); }
    if (++this.frames % 8 || (this.ext && (!this.gpu || this.list.length < 12)) || now - this.changed < 1500 || now - this.first < 2500) return; // the first seconds are not typical: shaders and buffers are still being used for the first time
    // Allow the first background uploads time to finish at the slowest
    // cadence. Judge the current frame at its actual scale. A faster
    // option at a lower resolution can otherwise hide an overrun.
    const patience = now - this.first < 25000 ? 1.6 : 1;
    const atLimit = this.every === slowest(this.refresh);
    const budget = this.every * this.refresh * .95 * (atLimit ? patience : 1);
    const late = this.gpu > budget || !atLimit && this.cpu > budget;
    const [every, scale] = this.plan(late ? .88 : .8, patience);
    if (every === this.every && scale === this.e.scale) return;
    const sharper = scale === 1 || scale > this.e.scale + .09;
    if (!late && (every > this.every || every === this.every && !sharper)) return;
    this.every = every; this.changed = now;
    if (scale !== this.e.scale) this.rescale(scale, now);
  }
  // What a frame usually costs: of the last 48 the one that 40 % stay below. A single frame that sends a lot to the graphics card, or waits for a shader, says nothing about the next.
  took(ms) {
    const n = this.gpuCount++;
    this.list[n % 48] = ms;
    if (!n || n >= 11 && (n + 1) % 4 === 0) this.gpu = this.percentile(this.list, .4);
  }
  // A level of quality can fix how many of its pixels a picture has each way (levels.js): then only how often one is drawn follows the card. null: both do again.
  hold(scale) { if ((this.fixed ?? null) === scale) return; this.fixed = scale; this.rescale(scale ?? 1, performance.now()); }
  // Best [refreshes per frame, resolution scale] whose cost stays below `share` of the time there is. About 60% of a frame's cost follows the number of pixels.
  plan(share, patience = 1) {
    const T = this.refresh, slow = slowest(T);
    if (this.fixed) { let n = 1; while (n < slow && Math.max(this.cpu, this.gpu) > n * T * share) n++; return [n, this.fixed]; }
    // Native cost estimated from the actual render scale. CPU-only
    // pressure can't be fixed by reducing the number of pixels.
    const full = this.gpu / (.4 + .6 * this.e.scale ** 2);
    for (let n = 1; n <= slow; n++) {
      const room = n * T * share * (n === slow ? patience : 1);
      if (this.cpu > room && n < slow) continue;
      if (!full || full <= room) return [n, 1];
      const scale = Math.sqrt(Math.max(0, (room / full - .4) / .6));
      if (scale >= .75 || n === slow) return [n, Math.max(.55, Math.floor(scale * 20) / 20)];
    }
  }
  rescale(s, now) { this.list.length = 0; this.gpuCount = 0; this.e.scale = s; this.changed = now + 1500; this.e.resize(this.e.cssW, this.e.cssH, this.e.dpr); }
}

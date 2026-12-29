// Flat vec4 arrays read up to a separate count (or gl_InstanceID).
// Keep the writer's full buffer, and reuse a view for each length sent
// to WebGL. Three inspects the first element, so skip an empty upload.
export class UniformRows {
  constructor(limit, width) {
    this.data = new Float32Array(limit * width);
    this.width = width;
    this.views = [this.data.subarray(0, 0)];
    this.uniform = { value: this.views[0], needsUpdate: false };
  }
  use(n) {
    const end = n * this.width;
    if (!Number.isInteger(n) || n < 0 || end > this.data.length) throw new RangeError('Uniform row count');
    this.uniform.value = this.views[n] ??= this.data.subarray(0, end);
    this.uniform.needsUpdate = n > 0;
    return n;
  }
}

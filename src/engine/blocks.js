// Packs 4 x 4 pixels the way graphics cards keep pictures (BC7, mode 6): one line through colour space for the block, sixteen steps along it.
// Shader text to stand inside main(): takes the pixels in `vec4 A[16]` (0..255, alpha last) and their mean in `vec4 m`, leaves the block in `uvec4 o`.
export const LINE = /* glsl */`mat4 C = mat4(0.0); for (int i = 0; i < 16; i++) { vec4 d = A[i] - m; C += outerProduct(d, d); } vec4 v = C[0] + vec4(0.01, 0.01, 0.01, 0.0); if (C[1][1] > C[0][0] && C[1][1] >= C[2][2] && C[1][1] >= C[3][3]) v = C[1]; else if (C[3][3] > C[0][0] && C[3][3] > C[2][2]) v = C[3]; else if (C[2][2] > C[0][0]) v = C[2];
  for (int k = 0; k < 3; k++) { v = C * v; float l = length(v); v = l > 0.0 ? v / l : vec4(0.0); } float lo = 1e9, hi = -1e9; for (int i = 0; i < 16; i++) { float t = dot(A[i] - m, v); lo = min(lo, t); hi = max(hi, t); } float cut = (hi - lo) / 64.0; lo += cut; hi -= cut;
  bool solid = m.a > 254.5; uint P = solid ? 1u : 0u; vec4 e = clamp(floor((m + v * lo - float(P)) * 0.5 + 0.5), 0.0, 127.0), f = clamp(floor((m + v * hi - float(P)) * 0.5 + 0.5), 0.0, 127.0); if (solid) { e.a = 127.0; f.a = 127.0; }
  vec4 E = e * 2.0 + float(P), D = f * 2.0 + float(P) - E; float l = 15.0 / max(dot(D, D), 1.0); uint W[16]; for (int i = 0; i < 16; i++) W[i] = uint(clamp(floor(dot(A[i] - E, D) * l + 0.5), 0.0, 15.0)); uvec4 a = uvec4(e), b = uvec4(f); if (W[0] > 7u) { for (int i = 0; i < 16; i++) W[i] = 15u - W[i]; uvec4 t = a; a = b; b = t; }
  // 7 bits of mode, eight 7-bit ends, two shared low bits, sixteen steps (the first with three bits)
  uint x2 = P | W[0] << 1, x3 = 0u; for (int i = 1; i < 8; i++) x2 |= W[i] << (i * 4); for (int i = 8; i < 16; i++) x3 |= W[i] << ((i - 8) * 4); o = uvec4(64u | a.x << 7 | b.x << 14 | a.y << 21 | (b.y & 15u) << 28, b.y >> 4 | a.z << 3 | b.z << 10 | a.w << 17 | b.w << 24 | P << 31, x2, x3);`;

// A slow link in a picture worker can also stop the page's graphics queue.
// Submit all the programs before asking the driver about any one of them.
export async function packPrograms(gl, vertex, ...fragments) {
  const parallel = gl.getExtension('KHR_parallel_shader_compile');
  const programs = fragments.map(fragment => {
    const p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text); gl.compileShader(shader); gl.attachShader(p, shader);
    }
    gl.linkProgram(p); return p;
  });
  if (parallel) {
    gl.flush();
    while (programs.some(p => gl.getProgramParameter(p, parallel.COMPLETION_STATUS_KHR) === false)) {
      if (gl.isContextLost()) throw new Error('lost graphics context while preparing pictures');
      await new Promise(ok => setTimeout(ok, 8));
    }
  }
  for (const p of programs) if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || gl.getAttachedShaders(p)?.map(h => gl.getShaderInfoLog(h)).join(' ') || 'packing program');
  }
  return programs;
}

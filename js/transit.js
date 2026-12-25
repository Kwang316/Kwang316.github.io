// Full-screen transitions drawn in a shader of their own, laid over whatever is on screen.
// Four styles, each borrowed from biology: a synapse firing, a cell dividing, a scan, an iris.
const FRAG = `precision highp float;
uniform vec2 uRes; uniform vec2 uO; uniform float uP; uniform float uT; uniform int uK;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++) { v += a * n(p); p *= 2.03; a *= .5; } return v; }
void main(){
  vec2 uv = gl_FragCoord.xy / uRes, asp = vec2(uRes.x / uRes.y, 1.), p = uv * asp, o = uO * asp;
  float d, edge;
  float cover = clamp(uP, 0., 1.), reveal = clamp(uP - 1., 0., 1.);
  float R = length(asp) * 1.15;
  if (uK == 0) {        // synapse: a branching front races out from the click
    vec2 q = p - o; float a = atan(q.y, q.x);
    float dend = fbm(vec2(a * 3.5, length(q) * 4. - uT * .8)) * .55 + pow(abs(sin(a * 7. + fbm(q * 3.) * 4.)), 18.) * .35;
    d = length(q) - dend * .35;
  } else if (uK == 1) { // mitosis: two daughter cells pinch apart and fill the screen
    float s = .08 + cover * .9 * (1. - reveal);
    vec2 c1 = o + vec2(-s, 0.), c2 = o + vec2(s, 0.);
    float d1 = length(p - c1), d2 = length(p - c2), k = .25;
    float hh = clamp(.5 + .5 * (d2 - d1) / k, 0., 1.); d = mix(d2, d1, hh) - k * hh * (1. - hh);
    d -= fbm(p * 6. + uT * .4) * .06;
  } else if (uK == 2) { // scan: a holographic bar sweeps down and dissolves the page
    d = (1. - uv.y) * 1.3 + fbm(p * 9. + vec2(0., uT)) * .25 - .1;
    R = 1.55;
  } else {              // iris: a ring with chromatic fringes closing to a point
    d = length(p - o) + fbm(p * 4.) * .04;
  }
  float r = (reveal > 0.) ? R * (1. - reveal) * 1.05 : R * cover * 1.05;
  float m = reveal > 0. ? smoothstep(r + .02, r - .02, d) : smoothstep(r + .02, r - .02, d);
  if (uK == 3 && reveal > 0.) m = smoothstep(r - .02, r + .02, length(p - o)) < .5 ? 1. : 0.;
  edge = exp(-abs(d - r) * 38.) * (1. - step(1.999, uP));
  // the inside: near-black with a faint holographic grid and scanlines
  vec2 g = abs(fract(p * 14.) - .5); float grid = (1. - smoothstep(.0, .04, min(g.x, g.y))) * .06;
  float scan = .02 * sin(gl_FragCoord.y * 1.4 + uT * 4.);
  vec3 inside = vec3(.043, .016, .02) + vec3(1., .3, .3) * (grid + scan) + vec3(.35, .05, .06) * (1. - length(uv - .5)) * .5;
  vec3 hot = mix(vec3(1., .35, .37), vec3(1., .95, .8), exp(-abs(d - r) * 90.));
  if (uK == 3) hot = vec3(1., .3, .35) * exp(-abs(d - r - .012) * 60.) + vec3(1., .9, .7) * exp(-abs(d - r) * 60.) + vec3(.6, .2, .9) * exp(-abs(d - r + .012) * 60.);
  vec3 col = inside * m + hot * edge * 1.6;
  float alpha = max(m, edge * .95);
  gl_FragColor = vec4(col, alpha);
}`;
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';

let gl, prog, canvas, U = {}, busy = false, label;
function init() {
  if (gl !== undefined) return !!gl;
  canvas = document.createElement('canvas'); canvas.className = 'transit'; canvas.setAttribute('aria-hidden', 'true'); document.body.appendChild(canvas);
  label = document.createElement('div'); label.className = 'transit-label'; label.setAttribute('aria-hidden', 'true'); document.body.appendChild(label);
  gl = canvas.getContext('webgl', { premultipliedAlpha: false, alpha: true, preserveDrawingBuffer: true }) || null; if (!gl) return false;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  try { prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG)); gl.linkProgram(prog); } catch (e) { console.warn('transit shader', e); gl = null; return false; }
  gl.useProgram(prog); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  ['uRes', 'uO', 'uP', 'uT', 'uK'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  return true;
}
const STYLES = { synapse: 0, mitosis: 1, scan: 2, iris: 3 };
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

/** Cover the screen, run `mid` while it is covered, then uncover. Returns a promise. */
export function transit(style = 'synapse', { x = innerWidth / 2, y = innerHeight / 2, text = '', dur = 1.5, mid, startCovered = false } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (busy) return Promise.resolve(mid && mid());
  if (reduce || !init()) { document.documentElement.classList.remove('arriving'); return Promise.resolve(mid && mid()); }
  busy = true; const d = Math.min(devicePixelRatio, 1.5);
  canvas.width = innerWidth * d; canvas.height = innerHeight * d; gl.viewport(0, 0, canvas.width, canvas.height); canvas.dataset.live = '1';
  gl.uniform2f(U.uRes, canvas.width, canvas.height); gl.uniform2f(U.uO, x / innerWidth, 1 - y / innerHeight); gl.uniform1i(U.uK, STYLES[style] ?? 0);
  label.textContent = text; const half = dur / 2 * 1000; const t0 = performance.now() - (startCovered ? half : 0);
  return new Promise(res => {
    let midDone = false, holdUntil = 0;
    const frame = () => { const now = performance.now();
      let e = now - t0, P;
      if (e < half) P = ease(e / half);
      else { if (!midDone) { midDone = true; label.dataset.live = text ? '1' : ''; const r = mid && mid(); holdUntil = now + (text ? 520 : 140); Promise.resolve(r).then(() => {}); } if (now < holdUntil) P = 1; else { const k = Math.min(1, (now - holdUntil) / half); P = 1 + ease(k); if (k > .15) label.dataset.live = ''; } }
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.uniform1f(U.uP, P); gl.uniform1f(U.uT, e / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (P < 1.999) requestAnimationFrame(frame); else { canvas.dataset.live = ''; busy = false; res(); }
    };
    requestAnimationFrame(frame);
  });
}
/** Only the second half: used right after a page load, so the cover from the previous page lifts. */
export function reveal(style = 'mitosis', opts = {}) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !init()) return Promise.resolve();
  return transit(style, { ...opts, dur: opts.dur || 1.6, startCovered: true, mid: () => document.documentElement.classList.remove('arriving') });
}
window.__transit = transit;

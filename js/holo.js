// Holographic body tour. One continuous camera take through a holographic human body
// (real BodyParts3D anatomy, CC BY 4.0). A signal travels organ to organ; at each organ
// the camera finds a piece of Kevin's work, projected beside it as a hologram.
import * as THREE from 'three';
import { EffectComposer } from './vendor/addons/postprocessing/EffectComposer.js';
import { RenderPass } from './vendor/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from './vendor/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from './vendor/addons/postprocessing/OutputPass.js';
import { $, $$, prefs, sfx, clamp, lerp, isTouch } from './core.js';

const A = 'assets/notochord/';
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- layers of the body ---------- */
const LAYERS = {
  skin: { c: '#d0313a', o: .07, p: 2.4, label: 'Skin' },
  skeleton: { c: '#f1e6d0', o: .14, p: 2.2, label: 'Skeleton' },
  nerves: { c: '#ffd27a', o: .2, p: 1.8, label: 'Nerves' },
  arteries: { c: '#ff3b3b', o: .17, p: 1.8, label: 'Vessels' },
  veins: { c: '#a8327f', o: .13, p: 1.8, label: 'Vessels' },
  airways: { c: '#f2a29c', o: .16, p: 1.8, label: 'Organs' },
  heart: { c: '#ff5d6c', o: .2, p: 1.8, label: 'Organs' },
  gut: { c: '#ffae63', o: .14, p: 2.0, label: 'Organs' },
  senses: { c: '#e08aa6', o: .16, p: 1.8, label: 'Organs' },
  organs: { c: '#d2c295', o: .14, p: 1.8, label: 'Organs' }
};
const HL = { lens: '#ff7a7a', heartwall: '#ff6b8f', aorta: '#ff4f6e', liver: '#ffae63', smallint: '#ffc27a', femur: '#fff1e0', hippo: '#ffd27a', brain: '#ffd27a', spine: '#ffb347', bronchi: '#f2a29c' };

/* ---------- the stops: organ, work, words ---------- */
const STOPS = [
  { hl: 'lens', organ: 'Lens of the eye', sys: 'Sensory', open: '#vision', k: 'The vision', t: 'One engine, many lenses', s: 'Five kinds of knowledge, five ways to see them.', side: 1 },
  { hl: 'heartwall', organ: 'Heart and bronchial tree', sys: 'Cardiopulmonary', open: '#game', k: '01 · Game', t: 'Clinical Descent: Ward 5B', s: 'Every lecture becomes a patient.', side: -1, panel: 'ward' },
  { hl: 'aorta', organ: 'Aorta', sys: 'Arterial', open: '#films', k: '02 · Story films', t: 'Notochord Originals 3D', s: 'A story you know, wiped onto the biology underneath.', side: 1, panel: 'wipe' },
  { hl: 'liver', organ: 'Liver', sys: 'Digestive', open: '#map', k: '03 · Map', t: 'Biochem Block 3 Map', s: 'A whole block of biochemistry, drawn inside one cell.', side: -1, panel: 'map' },
  { hl: 'smallint', organ: 'Small intestine', sys: 'Digestive', open: '#shorts', k: '04 · Shorts', t: 'Biochem Shorts', s: 'Episode 1.1 starts right here: the greasy blob.', side: 1, panel: 'shorts' },
  { hl: 'femur', organ: 'Femur · bone marrow', sys: 'Skeletal', open: '#tours', k: '05 · 3D tours', t: 'Every lecture, one body', s: 'Each lecture is a stop at the place it happens.', side: -1, panel: 'tours' },
  { hl: 'hippo', organ: 'Hippocampus', sys: 'Nervous', open: '#sync', k: '06 · Open source', t: 'Notochord Sync', s: 'Spaced review, synced into the student\'s own Anki.', side: 1, panel: 'sync' },
  { hl: 'brain', organ: 'Cerebrum', sys: 'Nervous', open: '#beyond-src', k: 'Next', t: 'Beyond medicine', s: 'Homeric Greek and biostatistics, on the same engine.', side: -1, panel: 'beyond' }
];

/* ---------- canvas-painted screens ---------- */
function paint(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const serif = '"Source Serif 4", Georgia, serif', sans = 'Inter, system-ui, sans-serif', mono = '"JetBrains Mono", monospace';
const wardTex = () => paint(1600, 1000, (g, W, H) => {
  const bg = g.createRadialGradient(W * .7, H * .1, 50, W * .6, H * .5, W * .9); bg.addColorStop(0, '#2a5560'); bg.addColorStop(.5, '#17343e'); bg.addColorStop(1, '#0b1d24'); g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = '#aeece022'; g.lineWidth = 2; for (let i = -20; i < 40; i++) { g.beginPath(); g.moveTo(W / 2 + i * 40, H * .55); g.lineTo(W / 2 + i * 160, H); g.stroke(); }
  g.fillStyle = '#cfeee6'; g.beginPath(); g.roundRect(W * .37, H * .5, W * .3, H * .12, 18); g.fill();
  g.fillStyle = '#081a20'; g.strokeStyle = '#aeece066'; g.beginPath(); g.roundRect(W * .7, H * .22, W * .15, H * .17, 10); g.fill(); g.stroke();
  g.strokeStyle = '#7ff5c8'; g.lineWidth = 4; g.beginPath(); const mx = W * .7, my = H * .32; g.moveTo(mx + 10, my); g.lineTo(mx + 70, my); g.lineTo(mx + 85, my - 20); g.lineTo(mx + 100, my + 30); g.lineTo(mx + 112, my - 60); g.lineTo(mx + 128, my + 20); g.lineTo(mx + 140, my); g.lineTo(mx + 230, my); g.stroke();
  g.fillStyle = '#103540ee'; g.strokeStyle = '#e1fff133'; g.beginPath(); g.roundRect(W * .05, H * .22, W * .3, H * .27, 18); g.fill(); g.stroke();
  g.fillStyle = '#aeece0'; g.font = `700 22px ${sans}`; g.fillText('BED 3 · ADMISSION', W * .08, H * .29);
  g.fillStyle = '#eff9f6'; g.font = `500 40px ${sans}`; g.fillText('Short of breath since', W * .08, H * .36); g.fillText('this morning.', W * .08, H * .41);
  g.fillStyle = '#eff9f6'; g.font = `600 30px ${sans}`; g.fillText('CLINICAL DESCENT', W * .05, H * .1); g.font = `500 20px ${mono}`; g.fillStyle = '#c0dbd7'; g.fillText('WARD 5B', W * .05, H * .14); g.fillText('PHASE 2 · EXAMINE', W * .8, H * .1);
  g.fillStyle = '#f2fffb'; g.font = `italic 600 150px ${serif}`; g.textAlign = 'right'; g.fillText('Ward 5B', W * .95, H * .82);
});
const syncTex = () => paint(1600, 1000, (g, W, H) => {
  g.fillStyle = '#fbf9f4'; g.fillRect(0, 0, W, H);
  g.fillStyle = '#1c1815'; g.font = `600 52px ${sans}`; g.fillText('Notochord Sync', 90, 130); g.fillStyle = '#6f665d'; g.font = `500 32px ${mono}`; g.fillText('Anki add-on', W - 330, 130);
  ['Biochemistry', 'Physiology', 'Neuroscience', 'Cell Biology'].forEach((d, i) => { const y = 200 + i * 150; g.strokeStyle = '#e2d9ca'; g.lineWidth = 3; g.fillStyle = '#fff'; g.beginPath(); g.roundRect(90, y, W - 180, 112, 22); g.fill(); g.stroke(); g.fillStyle = '#3b352f'; g.font = `500 38px ${mono}`; g.fillText('MSMHS Block 3::' + d, 130, y + 70); g.fillStyle = '#2f8f5b'; g.fillText('synced', W - 300, y + 70); });
  g.fillStyle = '#8c1515'; g.beginPath(); g.roundRect(90, 840, W - 180, 18, 9); g.fill();
});
const statsTex = () => paint(1200, 750, (g, W, H) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.lineWidth = 6;
  const curve = (sx, col, dash) => { g.setLineDash(dash); g.strokeStyle = col; g.beginPath(); for (let x = 0; x <= W; x += 4) { const u = (x - sx) / 150; const y = H * .82 - Math.exp(-u * u / 2) * H * .6; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); };
  curve(W * .42, '#1c1815', []); curve(W * .58, '#8c1515', [18, 16]); g.setLineDash([]);
  g.fillStyle = '#6f665d'; g.font = `500 40px ${mono}`; g.fillText('H₀', W * .4, H * .14); g.fillStyle = '#8c1515'; g.fillText('H₁', W * .56, H * .14);
});

/* ---------- shaders ---------- */
const holoVert = `
varying vec3 vN; varying vec3 vW; varying vec3 vV;
void main(){ vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vV = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }`;
const holoFrag = `
uniform vec3 uColor; uniform float uOpacity, uPow, uTime, uScan, uDim, uBoost, uHead; uniform vec3 uFocus; uniform float uFocusR;
varying vec3 vN; varying vec3 vW; varying vec3 vV;
void main(){
  if (vW.y > uScan + .002) discard;
  float f = pow(1. - abs(dot(normalize(vN), normalize(vV))), uPow);
  // fine scanlines, faded out wherever they would be thinner than a pixel (that aliasing reads as flicker)
  float ph = vW.y * 900.; float lines = mix(.78 + .22 * sin(ph - uTime * 2.4), .78, clamp(fwidth(ph) / 2.5, 0., 1.));
  float front = smoothstep(.03, 0., abs(vW.y - uScan)) * step(uScan, 1.79);
  float d = length(vW - uFocus);
  float near = uFocusR > 0. ? smoothstep(uFocusR * 1.6, uFocusR * .4, d) : 0.;
  float cd = length(cameraPosition - vW);
  float a = (.025 + f * 1.0) * lines * uOpacity * smoothstep(.04, .22, cd);
  a *= mix(1. - uDim * .82, 1. + uBoost, near) * (1. - uHead * smoothstep(1.5, 1.62, vW.y));
  vec3 col = uColor * (1. + near * uBoost * .6) + vec3(1.,.55,.5) * front * 2.;
  gl_FragColor = vec4(col * a + vec3(1.,.45,.4) * front * .9, 1.);
}`;
const panelFrag = `
uniform sampler2D map; uniform float uReveal, uTime, uOpacity; uniform vec3 uTint; uniform vec2 uRepeat, uOffset;
varying vec2 vUv;
void main(){
  if (vUv.y > uReveal) discard;
  vec2 uv = vUv * uRepeat + uOffset;
  vec3 c = texture2D(map, uv).rgb;
  float edge = smoothstep(.0, .012, vUv.x) * smoothstep(1., .988, vUv.x) * smoothstep(.0, .018, vUv.y) * smoothstep(1., .982, vUv.y);
  float sp = vUv.y * 600.; float scan = mix(.93 + .07 * sin(sp - uTime * 6.), .93, clamp(fwidth(sp) / 2.5, 0., 1.));
  float front = smoothstep(.04, 0., uReveal - vUv.y) * step(uReveal, .999);
  c = c * .5 * scan + uTint * (1. - edge) * .5 + uTint * front * 1.2;
  gl_FragColor = vec4(c * uOpacity, uOpacity * uOpacity);
  #include <colorspace_fragment>
}`;

export async function initHolo() {
  const root = document.documentElement;
  const canvas = document.createElement('canvas'); canvas.id = 'film'; document.body.prepend(canvas);
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch (e) { return false; }
  const DPR = Math.min(devicePixelRatio, isTouch ? 1.5 : 1.75);
  renderer.setPixelRatio(DPR); renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#0b0405');
  const camera = new THREE.PerspectiveCamera(36, 1, .005, 60);

  /* ---- UI shell first, so the page never sits blank ---- */
  const ui = document.createElement('div'); ui.className = 'holo-ui';
  ui.innerHTML = `
    <div class="h-vignette"></div><div class="h-scanlines"></div>
    <svg class="h-lines" id="hLines"></svg>
    <div class="h-top"><span class="h-dot"></span><span id="hSys">Signal flight</span><b id="hStop">Holographic body tour</b></div>
    <div class="h-readout" id="hRead">X +000.0  Y 0000.0  Z +000.0 mm</div>
    <div class="h-layers" id="hLayers"></div>
    <div class="h-title on" id="hOpen"><span class="eyebrow">Kevin Wang · Learning design</span><h1>Every kind of knowledge deserves its <em>own</em> way to be taught.</h1><p class="cue" id="hCue">Materializing anatomy <b id="hPct">0%</b></p></div>
    <div class="h-tag" id="hTag"><i></i><span id="hTagT"></span></div>
    <div class="h-card" id="hCard"><span class="k" id="hK"></span><b id="hT"></b><span class="s" id="hS"></span><button class="open" id="hOpenWork">Open the work ↗</button><button class="more" id="hMore"></button></div>
    <button class="h-atlas-btn" id="hAtlasBtn"><i></i>Body of work <b id="hAtlasN"></b></button>
    <div class="h-title end" id="hReveal"><p>Before there is a spine, there is a notochord: the first line an embryo lays down. Everything above was built along one.</p></div>
    <div class="h-title end" id="hEnd"><span class="eyebrow">Kevin Wang · Master of Medical Science, Touro University California</span><h2>Want to build a course pack together?</h2>
      <div class="end-actions"><button class="btn primary" id="endAtlas">Explore all the work</button><a class="btn" href="https://github.com/Kwang316" target="_blank" rel="noopener">Find me on GitHub →</a><button class="btn" id="endFull">Full portfolio</button><button class="btn" id="endReplay">Fly again ↺</button></div></div>
    <div class="h-mini" id="hMini"><canvas id="hMiniC" width="200" height="300"></canvas><span id="hMiniL">Anterior · front</span></div>
    <nav class="h-chapters" id="hChapters" aria-label="Stops"></nav>
    <div class="h-credit">Anatomy: BodyParts3D, © DBCLS, CC BY 4.0</div>`;
  document.body.appendChild(ui);
  const drawer = document.createElement('aside'); drawer.className = 'film-drawer'; drawer.id = 'drawer'; drawer.setAttribute('aria-hidden', 'true');
  drawer.innerHTML = '<button class="d-x" id="dX" aria-label="Close">×</button><div class="d-body" id="dBody"></div>'; document.body.appendChild(drawer);

  /* ---- load the body ---- */
  const man = await (await fetch('assets/body/body.json')).json();
  const res = await fetch('assets/body/body.b64.txt');
  const total = +res.headers.get('content-length') || 5830592; const reader = res.body.getReader(); const parts = []; let got = 0;
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; $('#hPct').textContent = Math.min(99, Math.round(got / total * 100)) + '%'; }
  const raw = new Uint8Array(got); { let o = 0; parts.forEach(p => { raw.set(p, o); o += p.length; }); }
  // the geometry ships as base64 text so any static host serves it
  const str = atob(new TextDecoder().decode(raw).trim()); const bin = new Uint8Array(str.length); for (let i = 0; i < str.length; i++) bin[i] = str.charCodeAt(i);
  const lo = man.lo, hi = man.hi, buf = bin.buffer;
  const geos = {};
  man.meshes.forEach(m => {
    const q = new Uint16Array(buf, m.pos, m.vc * 3), p = new Float32Array(m.vc * 3);
    for (let i = 0; i < m.vc * 3; i++) { const a = i % 3; p[i] = lo[a] + q[i] / 65535 * (hi[a] - lo[a]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setIndex(new THREE.BufferAttribute(m.big ? new Uint32Array(buf, m.idx, m.ic) : new Uint16Array(buf, m.idx, m.ic), 1));
    g.computeVertexNormals(); geos[m.name] = { g, m };
  });

  const U = { uTime: { value: 0 }, uScan: { value: -.1 }, uFocus: { value: V(0, 1, 0) }, uFocusR: { value: 0 }, uDim: { value: 0 } };
  const holoMat = (color, opacity, pow, boost = .55, head = 0) => new THREE.ShaderMaterial({
    vertexShader: holoVert, fragmentShader: holoFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { ...U, uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uPow: { value: pow }, uBoost: { value: boost }, uHead: { value: head } }
  });
  const body = new THREE.Group(); scene.add(body);
  const layerMeshes = {};
  Object.entries(LAYERS).forEach(([k, L]) => { const mesh = new THREE.Mesh(geos[k].g, holoMat(L.c, L.o, L.p, .55, k === 'nerves' ? .6 : k === 'senses' ? .35 : 0)); mesh.userData.label = L.label; body.add(mesh); layerMeshes[k] = mesh; });
  const hls = {};
  Object.entries(HL).forEach(([k, c]) => { const mesh = new THREE.Mesh(geos['hl_' + k].g, holoMat(c, 0, 1.4, 0)); mesh.renderOrder = 2; body.add(mesh); hls[k] = mesh; });
  const center = k => { const m = geos['hl_' + k].m; return V(...m.center); };
  const ANCH = { lens: V(.032, 1.597, .06), heartwall: center('heartwall'), aorta: V(0, 1.12, -.01), liver: center('liver'), smallint: center('smallint'), femur: V(.095, .7, -.02), hippo: center('hippo'), brain: V(0, 1.68, -.01), spine: center('spine') };

  // the projector: a holographic platform under the feet
  { const ring = (r, w, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r, r + w, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, .26, .24).multiplyScalar(o), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); m.rotation.x = -Math.PI / 2; m.position.y = -.002; scene.add(m); return m; };
    ring(.42, .004, 2.5); ring(.5, .0025, 1.4); ring(.62, .002, .9); ring(.8, .0015, .6);
    const grid = new THREE.PolarGridHelper(1.6, 24, 12, 96, 0x4a1214, 0x2a0a0c); grid.position.y = -.004; scene.add(grid);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.42, .44, 1.9, 64, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 vUv; void main(){ float a=pow(1.-vUv.y,3.)*.10; gl_FragColor=vec4(vec3(1.,.22,.2)*a,1.); }' }));
    beam.position.y = .95; scene.add(beam); }

  // dust in the projector light
  { const n = isTouch ? 700 : 1600, g = new THREE.BufferGeometry(), p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const r = Math.sqrt(Math.random()) * 1.4, a = Math.random() * 7; p[i * 3] = Math.cos(a) * r; p[i * 3 + 1] = Math.random() * 2.2; p[i * 3 + 2] = Math.sin(a) * r; }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const dot = paint(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, '#fff'); r.addColorStop(.35, '#ffb3a888'); r.addColorStop(1, '#0000'); x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ map: dot, size: .012, transparent: true, opacity: .6, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb3a8 })); pts.userData.dust = true; scene.add(pts); }

  /* ---- the signal route, organ to organ ---- */
  const route = new THREE.CatmullRomCurve3([
    V(0, 1.95, .3), V(.032, 1.62, .12), ANCH.lens, V(.03, 1.5, .02), V(.03, 1.42, .02), ANCH.heartwall, V(-.01, 1.25, .0), ANCH.aorta, V(-.04, 1.17, .03), ANCH.liver,
    V(.0, 1.08, .06), ANCH.smallint, V(.07, .92, .02), V(.09, .82, -.01), ANCH.femur, V(.09, .55, -.02), V(.05, .82, -.08), V(0, .98, -.09), V(0, 1.2, -.07), V(0, 1.45, -.06), ANCH.hippo, V(0, 1.7, .0), ANCH.brain, V(0, 1.86, .02)
  ], false, 'centripetal', .5);
  const routeT = p => { let best = 0, bd = 1e9; route.points.forEach((q, i) => { const d = q.distanceTo(p); if (d < bd) { bd = d; best = i; } }); return best / (route.points.length - 1); };
  const trailGeo = new THREE.TubeGeometry(route, 900, .0022, 8);
  const trailMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, .62, .55), toneMapped: false, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const trail = new THREE.Mesh(trailGeo, trailMat); trail.renderOrder = 3; scene.add(trail);
  const head = new THREE.Sprite(new THREE.SpriteMaterial({ map: paint(128, 128, x => { const r = x.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, '#ffffff'); r.addColorStop(.18, '#fff2c8'); r.addColorStop(.45, '#ffb35a66'); r.addColorStop(1, '#0000'); x.fillStyle = r; x.fillRect(0, 0, 128, 128); }), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, toneMapped: false, color: new THREE.Color(1.3, 1.1, .9) }));
  head.scale.setScalar(.05); head.renderOrder = 5; scene.add(head);
  const sparks = Array.from({ length: 18 }, () => { const s = head.clone(); s.material = head.material.clone(); s.scale.setScalar(.012); s.userData.l = Math.random(); scene.add(s); return s; });

  /* ---- holographic panels: the work, projected beside each organ ---- */
  const loader = new THREE.TextureLoader();
  const tex = src => { const t = loader.load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const panels = [], clickables = [];
  function holoPanel(map, w, h, tint = '#ff5a5f', mat) {
    const m = mat || new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: panelFrag,
      uniforms: { map: { value: map }, uReveal: { value: 0 }, uTime: U.uTime, uOpacity: { value: 0 }, uTint: { value: new THREE.Color(tint) }, uRepeat: { value: new THREE.Vector2(1, 1) }, uOffset: { value: new THREE.Vector2(0, 0) } } });
    Object.assign(m, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w * 1.04, h * 1.06)), new THREE.LineBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false }));
    mesh.add(frame); mesh.userData.frame = frame; mesh.renderOrder = 4; return mesh;
  }
  const W = .36;
  const mkWipe = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
    uniforms: { a: { value: tex(A + 'originals-reef.webp') }, b: { value: tex(A + 'originals-biology.webp') }, x: { value: .5 }, uReveal: { value: 0 }, uOpacity: { value: 0 }, uTime: U.uTime },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'uniform sampler2D a,b; uniform float x,uReveal,uOpacity,uTime; varying vec2 vUv; void main(){ if(vUv.y>uReveal) discard; vec3 c=.5*mix(texture2D(a,vUv).rgb,texture2D(b,vUv).rgb,smoothstep(x-.002,x+.002,vUv.x)); c+=vec3(1.,.5,.25)*exp(-pow((vUv.x-x)*120.,2.))*1.5; float sp=vUv.y*600.; c*=mix(.9+.08*sin(sp-uTime*6.),.9,clamp(fwidth(sp)/2.5,0.,1.)); gl_FragColor=vec4(c*uOpacity,uOpacity*uOpacity);\n#include <colorspace_fragment>\n}' });
  const vids = [];
  const vidTex = f => { const v = document.createElement('video'); v.src = A + f; v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto'; v.play().catch(() => {}); vids.push(v); const t = new THREE.VideoTexture(v); t.colorSpace = THREE.SRGBColorSpace; return t; };
  ['pointerdown', 'scroll', 'keydown'].forEach(ev => addEventListener(ev, () => vids.forEach(v => v.paused && v.play().catch(() => {})), { once: true, passive: true }));

  STOPS.forEach((s, i) => {
    const g = new THREE.Group(); g.userData = { i, open: s.open, items: [] };
    const add = (mesh, x, y, z = 0, ry = 0) => { mesh.position.set(x, y, z); mesh.rotation.y = ry; g.add(mesh); g.userData.items.push(mesh); };
    if (i === 0) {
      // five lenses as five floating holographic rings
      ['#ff6a5c', '#ffb547', '#7ae0b8', '#7fb2ff', '#d58cff'].forEach((c, k) => { const r = new THREE.Mesh(new THREE.TorusGeometry(.028, .0018, 8, 64), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.4), transparent: true, opacity: 0, toneMapped: false, blending: THREE.AdditiveBlending })); add(r, (k - 2) * .075, Math.sin(k) * .01); r.userData.ring = true; });
    } else if (s.panel === 'shorts') {
      add(holoPanel(vidTex('short-e11.mp4'), .14, .25, '#ffae63'), -.16, 0, 0, .25);
      add(holoPanel(vidTex('short-pick-one.mp4'), .14, .25, '#ffae63'), 0, .02, .03);
      add(holoPanel(tex(A + 'short-e32.webp'), .14, .25, '#ffae63'), .16, 0, 0, -.25);
    } else if (s.panel === 'wipe') add(holoPanel(null, W, W / 1.6, '#ff4f6e', mkWipe()), 0, 0);
    else if (s.panel === 'tours') { add(holoPanel(tex(A + 'body-tour-marrow.webp'), W, W / 1.6, '#fff1e0'), 0, 0); add(holoPanel(tex(A + 'body-tour-physiology.webp'), .17, .106, '#fff1e0'), -.24, -.14, -.04, .4); add(holoPanel(tex(A + 'body-tour-neuro.webp'), .17, .106, '#fff1e0'), .24, -.14, -.04, -.4); }
    else if (s.panel === 'beyond') { add(holoPanel(tex(A + 'greek.webp'), .28, .175, '#ffd27a'), -.12, .03); add(holoPanel(statsTex(), .2, .125, '#ffd27a'), .2, -.07, .03, -.3); }
    else { const map = s.panel === 'ward' ? wardTex() : s.panel === 'sync' ? syncTex() : tex(A + 'biochem-map.webp'); add(holoPanel(map, W, s.panel === 'map' ? W / 1.6 : W / 1.6, HL[s.hl]), 0, 0); }
    scene.add(g); panels.push(g); clickables.push(g);
  });

  /* ---- the camera script: one take, a different move at every organ ---- */
  const S = []; const shot = (p, l, o = {}) => S.push({ p, l, f: o.f || 36, r: o.r || 0, cap: o.cap, stop: o.stop });
  const AN = i => ANCH[STOPS[i].hl];
  shot(V(0, 1.0, 4.2), V(0, .92, 0), { f: 34 });                                  // the whole body on its projector
  shot(V(1.7, 1.5, 2.6), V(0, 1.2, 0), { f: 34 });                               // circle round toward the head
  // 0 EYES: crane up to the face, then settle eye-level with the lens and its five rings
  shot(V(.5, 1.66, .7), V(.02, 1.6, .06), { f: 38 });
  shot(V(.02, 1.62, .52), V(.01, 1.63, .1), { f: 36, cap: 0, stop: 0 });
  shot(V(-.35, 1.58, .4), V(.0, 1.55, .05), { f: 40 });
  // 1 HEART: chase the signal down the neck, then orbit the heart and lungs
  shot(V(-.2, 1.46, .36), V(.02, 1.32, .02), { f: 46 });
  shot(V(-.5, 1.34, .42), AN(1), { f: 38, cap: 1, stop: 1 });
  shot(V(-.48, 1.36, -.2), V(.0, 1.3, .0), { f: 42 });
  // 2 AORTA: a vertical dolly down its length from behind, then swing round to the panel
  shot(V(.18, 1.32, -.42), V(0, 1.2, -.01), { f: 40, r: .08 });
  shot(V(.52, 1.13, .34), AN(2), { f: 38, cap: 2, stop: 2 });
  // 3 LIVER: low angle, looking up from beneath, then a dolly zoom
  shot(V(-.2, .92, .5), V(-.03, 1.18, .03), { f: 50 });
  shot(V(-.5, 1.16, .42), AN(3), { f: 34, cap: 3, stop: 3 });
  shot(V(-.9, 1.2, .9), AN(3), { f: 22 });
  // 4 SMALL INTESTINE: straight down from above, spinning as it descends
  shot(V(.05, 1.5, .2), V(.02, 1.02, .05), { f: 44, r: -.4 });
  shot(V(.46, 1.05, .45), AN(4), { f: 38, cap: 4, stop: 4 });
  // 5 FEMUR: crane down the thigh, a dutch angle that levels as the tours appear
  shot(V(.5, .92, .3), V(.09, .7, 0), { f: 42, r: .22 });
  shot(V(-.2, .74, .52), AN(5), { f: 38, cap: 5, stop: 5 });
  shot(V(.1, .5, .5), V(.09, .75, 0), { f: 48, r: -.12 });
  // 6 HIPPOCAMPUS: race up the spine from behind, then over the head
  shot(V(0, .8, -.5), V(0, 1.1, -.08), { f: 54 });
  shot(V(0, 1.35, -.42), V(0, 1.6, -.05), { f: 56 });
  shot(V(.5, 1.68, .3), AN(6), { f: 38, cap: 6, stop: 6 });
  // 7 CEREBRUM: overhead, then an orbit round the brain
  shot(V(.05, 2.1, .1), V(0, 1.66, 0), { f: 42 });
  shot(V(-.5, 1.75, .32), AN(7), { f: 38, cap: 7, stop: 7 });
  shot(V(-.55, 1.7, -.4), V(0, 1.64, 0), { f: 40 });
  // finale: pull out, side-on, and light the spine
  shot(V(-2.4, 1.2, -1.1), V(0, 1.05, -.05), { f: 34, cap: 'reveal' });
  shot(V(-2.6, 1.05, 2.8), V(0, .92, 0), { f: 34, cap: 'end' });
  const camC = new THREE.CatmullRomCurve3(S.map(s => s.p), false, 'centripetal', .5);
  const lookC = new THREE.CatmullRomCurve3(S.map(s => s.l), false, 'centripetal', .5);
  const lensC = new THREE.CatmullRomCurve3(S.map(s => V(s.f, s.r * 100, 0)), false, 'catmullrom', .5);
  const N = S.length;
  // frame each piece of work from the camera's own point of view at its stop: the organ sits
  // at the centre, the work floats to its right, the words sit on the left
  S.forEach(sh => {
    if (typeof sh.stop !== 'number') return; const i = sh.stop, g = panels[i];
    const fwd = sh.l.clone().sub(sh.p).normalize(), right = fwd.clone().cross(V(0, 1, 0)).normalize(), up = right.clone().cross(fwd).normalize();
    const dist = Math.min(.8, sh.p.distanceTo(sh.l) * .82), wide = innerWidth / innerHeight > 1.2;
    g.position.copy(sh.p).addScaledVector(fwd, dist).addScaledVector(right, i === 0 ? 0 : (wide ? .2 : 0) * dist / .8).addScaledVector(up, i === 0 ? .07 : wide ? .015 : -.09);
    g.scale.setScalar(dist / .8 * (STOPS[i].panel === 'shorts' ? .82 : 1)); g.lookAt(sh.p);
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints([AN(i).clone(), g.position.clone().addScaledVector(right, -.17 * dist / .8)]), new THREE.LineBasicMaterial({ color: new THREE.Color(HL[STOPS[i].hl]).multiplyScalar(2), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, toneMapped: false }));
    scene.add(line); g.userData.line = line;
  });
  // the signal reaches each organ exactly when the camera arrives at it
  const kT = S.map(() => null); kT[0] = 0; S.forEach((s, k) => { if (typeof s.stop === 'number') kT[k] = routeT(AN(s.stop)); }); kT[N - 2] = kT[N - 1] = 1;
  for (let k = 0; k < N; k++) if (kT[k] === null) { let a = k - 1, b = k + 1; while (kT[b] === null) b++; kT[k] = kT[a] + (kT[b] - kT[a]) * (k - a) / (b - a); }
  const signalT = kf => { const a = Math.floor(kf), b = Math.min(N - 1, a + 1), f = kf - a; return kT[a] + (kT[b] - kT[a]) * f; };

  /* ---- scroll track + chapters + minimap + layers ---- */
  const track = document.createElement('div'); track.id = 'filmTrack'; track.style.height = (N - 1) * 80 + 100 + 'vh'; document.body.appendChild(track);
  const capKs = S.map((s, k) => ({ k, s })).filter(x => typeof x.s.stop === 'number');
  $('#hChapters').innerHTML = capKs.map(x => `<a href="#" data-k="${x.k}"><i></i><span>${STOPS[x.s.stop].organ}</span></a>`).join('');
  const scrollToK = k => { const max = document.documentElement.scrollHeight - innerHeight; scrollTo({ top: k / (N - 1) * max, behavior: prefs.reduce ? 'auto' : 'smooth' }); };
  $('#hChapters').addEventListener('click', e => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); scrollToK(+a.dataset.k); sfx('click'); });
  $('#endReplay').onclick = () => scrollTo({ top: 0, behavior: 'smooth' });
  $('#endAtlas').onclick = () => setAtlas(true);
  $('#endFull').onclick = () => document.dispatchEvent(new Event('film-classic'));
  // layer toggles
  const groupsL = {}; Object.entries(layerMeshes).forEach(([k, m]) => { (groupsL[m.userData.label] = groupsL[m.userData.label] || []).push(m); });
  $('#hLayers').innerHTML = Object.keys(groupsL).map(n => `<button class="on" data-l="${n}">${n}</button>`).join('');
  $('#hLayers').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; b.classList.toggle('on'); groupsL[b.dataset.l].forEach(m => m.visible = b.classList.contains('on')); sfx('click'); });
  // minimap: the body's silhouette from the front, drawn once from the skin
  const mc = $('#hMiniC'), mg = mc.getContext('2d');
  const mini = document.createElement('canvas'); mini.width = 200; mini.height = 300; { const g = mini.getContext('2d'); const pos = geos.skin.g.attributes.position.array; g.fillStyle = 'rgba(220,60,60,.1)'; for (let i = 0; i < pos.length; i += 9) { g.fillRect(100 + pos[i] * 150, 290 - pos[i + 1] * 160, 1.2, 1.2); }
    const sk = geos.skeleton.g.attributes.position.array; g.fillStyle = 'rgba(241,230,208,.16)'; for (let i = 0; i < sk.length; i += 12) g.fillRect(100 + sk[i] * 150, 290 - sk[i + 1] * 160, 1, 1);
    g.strokeStyle = 'rgba(255,210,122,.35)'; g.lineWidth = 1; g.beginPath(); route.getPoints(200).forEach((p, i) => i ? g.lineTo(100 + p.x * 150, 290 - p.y * 160) : g.moveTo(100 + p.x * 150, 290 - p.y * 160)); g.stroke(); }
  $('#hMini').addEventListener('click', e => { const r = mc.getBoundingClientRect(), y = (e.clientY - r.top) / r.height * 300; let best = capKs[0], bd = 1e9; capKs.forEach(x => { const d = Math.abs(290 - AN(x.s.stop).y * 160 - y); if (d < bd) { bd = d; best = x; } }); scrollToK(best.k); });

  /* ---- drawer with the full project ---- */
  let held = null, holder = null;
  function openWork(sel) {
    const el = sel === '#beyond-src' ? $('.wip-grid') : sel === '#vision' ? $('#vision .wrap') : $(sel); if (!el) return;
    holder = document.createComment('held'); el.before(holder); held = el; $('#dBody').appendChild(el);
    el.classList.add('in'); $$('.reveal, .split', el).forEach(r => r.classList.add('in'));
    drawer.classList.add('on'); drawer.setAttribute('aria-hidden', 'false'); root.classList.add('drawer-open'); sfx('open'); $('#dX').focus();
  }
  function closeWork() { if (!held) return; holder.replaceWith(held); held = null; drawer.classList.remove('on'); drawer.setAttribute('aria-hidden', 'true'); root.classList.remove('drawer-open'); sfx('close'); }
  $('#dX').onclick = closeWork; addEventListener('keydown', e => { if (e.key === 'Escape') closeWork(); });
  let openSel = null; $('#hOpenWork').onclick = () => openSel && openWork(openSel);


  /* ---- the body of work: every teaching artifact, placed on its body system ---- */
  const atlas = await fetch('assets/atlas.json').then(r => r.json()).catch(() => null);
  const av = document.createElement('div'); av.className = 'h-atlas'; av.id = 'hAtlas'; av.setAttribute('aria-hidden', 'true');
  av.innerHTML = '<div class="ha-spots" id="haSpots"></div><nav class="ha-index" id="haIndex" aria-label="Body systems"></nav><section class="ha-panel" id="haPanel" aria-live="polite"></section><button class="ha-x" id="haX">← Back to the tour</button>';
  document.body.appendChild(av);
  let atlasOn = false, atlasSel = null, atlasYaw = .5; const ap = V(0, 1.2, 3.2), al = V(0, .9, 0);
  const skinP = geos.skin.g.attributes.position.array;
  const snap = v => { let b = 0, bd = 1e9; for (let i = 0; i < skinP.length; i += 3) { const dx = skinP[i] - v.x, dy = skinP[i + 1] - v.y, dz = skinP[i + 2] - v.z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; b = i; } } return V(skinP[b], skinP[b + 1], skinP[b + 2]); };
  const SYS_AT = { brain: ANCH.brain, senses: ANCH.lens, heart: ANCH.heartwall, lungs: V(-.085, 1.34, .02), liver: ANCH.liver, gut: ANCH.smallint, blood: ANCH.femur, muscle: snap(V(-.1, .56, .1)), cells: snap(V(-.3, .86, .02)), whole: snap(V(0, 1.02, .16)) };
  const SYS_HL = { brain: 'brain', senses: 'lens', heart: 'heartwall', lungs: 'bronchi', liver: 'liver', gut: 'smallint', blood: 'femur', muscle: 'femur', whole: 'spine' };
  const ORDER = ['brain', 'senses', 'heart', 'lungs', 'liver', 'gut', 'blood', 'muscle', 'cells', 'whole'];
  const BLURB = {
    brain: 'Neuroanatomy, lesions and pathways, from a single neuron with its glia to the whole neuraxis.',
    senses: 'The special senses, practised as an exam would ask them.',
    heart: 'The cardiac cycle you can run, the ECG you can build, and a STEMI case taught one piece at a time.',
    lungs: 'Mechanics, gas exchange and the control of breathing, flown through and then drilled.',
    liver: 'Metabolism told as stories, mapped inside one cell, filmed as Shorts and then practised.',
    gut: 'Digestive histology and physiology, lecture by lecture.',
    blood: 'Marrow, blood cells and the lymphoid organs, taken apart in 3D.',
    muscle: 'Contraction from the sarcomere up, plus the head start on osteopathic principles.',
    cells: 'Cells, genes and molecules: the foundations every organ is built from.',
    whole: 'Whole-body physiology: every lecture placed on one body, then mapped and practised.',
    engine: 'The tools every piece above is built with: a tutor engine, exam prep, the game, and open-source sync.',
    data: 'Statistics you can play with, research methods, and talks on AI in medicine.',
    design: 'Courses designed backward from the end exam, for subjects well beyond medicine.',
    humanities: 'The same engine on Homer, on reading a new script, and on a proof.'
  };
  const GLYPH = { '3d': '◈', video: '▶', story: '✦', map: '⌖', tutor: '◎', qbank: '?', brief: '✎', framework: '▦', guide: '≡', system: '⇄', talk: '◉' };
  const KNOTE = {
    '3d': 'Explore the anatomy in space: rotate it, take it apart, fly through it.',
    video: 'Build-style Shorts, storyboards and narrated or live-drawn lessons.',
    story: 'A lecture retold as one continuous story, each plot beat carrying one fact.',
    map: 'A whole topic on one page, every connection drawn.',
    tutor: 'Step-by-step tutors, simulators and guided lectures.',
    qbank: 'Retrieval practice: question banks, image drills and occlusion, every option explained.',
    brief: 'What the platform is for, who it serves and how it is built.',
    framework: 'Objectives and skills laid out from the end exam backward.',
    guide: 'Study guides, ledgers and references the other tools are built from.',
    system: 'How the tools connect to Claude, ChatGPT and a student\'s own Anki.',
    talk: 'Team-based learning and journal club presentations.'
  };
  const KORDER = ['3d', 'story', 'video', 'map', 'tutor', 'qbank', 'talk', 'system', 'brief', 'framework', 'guide'];
  const KN = atlas ? Object.fromEntries(atlas.kinds.map(k => [k.id, k.name])) : {};
  const NAME = atlas ? Object.fromEntries([...atlas.systems, ...atlas.beyond].map(x => [x.id, x.name])) : {};
  const itemsOf = id => atlas.items.filter(i => i.sys === id || i.beyond === id);
  const esc = t => t.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  if (atlas) {
    $('#hAtlasN').textContent = atlas.items.length;
    const row = id => `<button data-s="${id}"><span>${NAME[id]}</span><b>${itemsOf(id).length}</b></button>`;
    $('#haIndex').innerHTML = `<h4>On the body</h4>${ORDER.map(row).join('')}<h4>Beyond the body</h4>${atlas.beyond.map(b => row(b.id)).join('')}`;
    $('#haSpots').innerHTML = ORDER.map(id => `<button data-s="${id}" aria-label="${NAME[id]}"><i></i><span>${NAME[id]} <b>${itemsOf(id).length}</b></span></button>`).join('');
  } else $('#hAtlasBtn').hidden = true;
  function renderAtlas(id) {
    const P = $('#haPanel');
    if (!id) {
      document.dispatchEvent(new CustomEvent('atlas-render', { detail: { id: null, panel: P } }));
      P.innerHTML = `<span class="eyebrow">Body of work</span><h3>${atlas.items.length} pieces of teaching, each on the system it teaches.</h3><p>Pick a glowing point on the body, or a system from the list. Work that does not live in one organ, the engine, the research and the courses beyond medicine, follows after the body.</p>
        <div class="ha-sum">${[...ORDER, ...atlas.beyond.map(b => b.id)].map(x => `<button data-s="${x}"><b>${itemsOf(x).length}</b><span>${NAME[x]}</span></button>`).join('')}</div><p class="ha-note">Course questions, lecture slides and faculty material stay private. These cards show what was designed, not the course content.</p>`;
      return;
    }
    const all = itemsOf(id), onBody = ORDER.includes(id), groups = KORDER.map(k => [k, all.filter(i => i.kind === k)]).filter(g => g[1].length);
    P.innerHTML = `<span class="eyebrow">${onBody ? 'On the body' : 'Beyond the body'} · ${all.length} ${all.length === 1 ? 'piece' : 'pieces'}</span><h3>${NAME[id]}</h3><p>${BLURB[id] || ''}</p>` +
      groups.map(([k, list]) => `<article class="ha-g"><header><span class="gl">${GLYPH[k] || '·'}</span><div><b>${KN[k]}</b><small>${list.length} · ${KNOTE[k] || ''}</small></div></header><ul>${list.map((i, n) => `<li${n >= 6 ? ' class="x"' : ''}>${esc(i.t)}${i.type ? `<em>${i.type}</em>` : ''}</li>`).join('')}</ul>${list.length > 6 ? `<button class="ha-more">Show all ${list.length}</button>` : ''}</article>`).join('') +
      `<p class="ha-note">Course questions, lecture slides and faculty material stay private. These cards show what was designed, not the course content.</p>`;
    P.scrollTop = 0;
    document.dispatchEvent(new CustomEvent('atlas-render', { detail: { id, panel: P } }));
  }
  function pickAtlas(id) {
    atlasSel = id || null; renderAtlas(atlasSel); sfx('click');
    $$('#haIndex button, #haSpots button').forEach(b => b.classList.toggle('on', b.dataset.s === atlasSel));
    av.classList.toggle('beyond', !!atlasSel && !ORDER.includes(atlasSel));
  }
  let tourScroll = 0;
  function setAtlas(on, id) {
    if (!atlas || on === atlasOn) { if (on) pickAtlas(id); return; }
    const swap = () => {
      atlasOn = on; root.classList.toggle('atlas', on); av.setAttribute('aria-hidden', on ? 'false' : 'true');
      if (on) { tourScroll = scrollY; document.body.style.overflow = 'hidden'; atlasYaw = .5; ap.set(1.3, 1.3, 2.9); al.set(0, .9, 0); pickAtlas(id); }
      else { document.body.style.overflow = ''; scrollTo(0, tourScroll); camera.clearViewOffset(); }
    };
    sfx(on ? 'open' : 'close');
    // a synapse fires from wherever the visitor clicked and covers the switch
    if (window.__transit) { const e = window.__lastPointer; window.__transit(on ? 'synapse' : 'iris', { x: e ? e.clientX : innerWidth / 2, y: e ? e.clientY : innerHeight / 2, text: on ? 'BODY OF WORK' : 'BACK TO THE TOUR', dur: 1.4, mid: swap }); return; }
    canvas.style.opacity = 0; setTimeout(() => { swap(); canvas.style.opacity = 1; }, prefs.reduce ? 0 : 260);
  }
  $('#hAtlasBtn').onclick = () => setAtlas(true);
  $('#haX').onclick = () => setAtlas(false);
  av.addEventListener('click', e => {
    const b = e.target.closest('[data-s]'); if (b) { pickAtlas(b.dataset.s === atlasSel ? null : b.dataset.s); return; }
    const m = e.target.closest('.ha-more'); if (m) { m.parentElement.classList.add('open'); m.remove(); }
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && atlasOn && !held) setAtlas(false); });
  const STOP_SYS = { lens: 'engine', heartwall: 'heart', aorta: 'heart', liver: 'liver', smallint: 'gut', femur: 'whole', hippo: 'brain', brain: 'humanities' };
  let moreSys = null; $('#hMore').onclick = () => moreSys && setAtlas(true, moreSys);
  function atlasFrame(dt, t) {
    const ez = 1 - Math.exp(-dt * 3), onBody = atlasSel && ORDER.includes(atlasSel);
    if (!onBody) atlasYaw += dt * (prefs.reduce ? 0 : .12); else atlasYaw = lerp(atlasYaw, Math.round(atlasYaw / (Math.PI * 2)) * Math.PI * 2 + (atlasSel === 'lungs' || atlasSel === 'muscle' || atlasSel === 'cells' ? -.35 : .3), ez);
    const look = onBody ? SYS_AT[atlasSel] : V(0, .9, 0), dist = onBody ? (atlasSel === 'whole' ? 2.2 : atlasSel === 'brain' || atlasSel === 'senses' ? .75 : 1.05) : 3.1;
    const dm = innerWidth / innerHeight < 1 ? 1.35 : 1; al.lerp(look, ez); ap.lerp(V(look.x + Math.sin(atlasYaw) * dist * dm, look.y + dist * dm * .14, look.z + Math.cos(atlasYaw) * dist * dm), ez);
    camera.position.copy(ap); camera.lookAt(al); camera.fov = innerWidth / innerHeight < 1 ? 50 : 34;
    body.rotation.y = 0; U.uScan.value = 2;
    const fk = onBody ? atlasSel : null;
    U.uDim.value = lerp(U.uDim.value, fk ? .75 : 0, ez); if (fk) { U.uFocus.value.lerp(SYS_AT[fk], ez); U.uFocusR.value = lerp(U.uFocusR.value, fk === 'whole' ? .5 : fk === 'brain' || fk === 'senses' ? .05 : .12, ez); } else U.uFocusR.value = lerp(U.uFocusR.value, 0, ez);
    Object.entries(hls).forEach(([key, m]) => { m.material.uniforms.uOpacity.value = lerp(m.material.uniforms.uOpacity.value, fk && SYS_HL[fk] === key ? (key === 'brain' ? .1 : key === 'lens' ? .3 : .6) : 0, ez); });
    panels.forEach(g => { g.visible = false; }); head.visible = false; sparks.forEach(s => s.visible = false);
    // centre the body in the space between the index and the panel
    const W = innerWidth, H = innerHeight, wide = W > 900, shift = wide ? W / 2 - (230 + (W - Math.min(470, W * .36))) / 2 : 0;
    camera.clearViewOffset(); if (shift) camera.setViewOffset(W, H, shift, 0, W, H); else if (!wide) camera.setViewOffset(W, H, 0, H * .13, W, H); camera.updateProjectionMatrix();
    $$('#haSpots button').forEach(b => { const [x, y, z] = proj(SYS_AT[b.dataset.s]); b.style.transform = `translate(${x}px, ${y}px)`; b.style.visibility = z < 1 ? '' : 'hidden'; });
    svg.innerHTML = '';
    scene.children.forEach(o => { if (o.userData.dust) o.rotation.y = t * .02; });
  }

  /* ---- post ---- */
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .6, .5, .8); composer.addPass(bloom); composer.addPass(new OutputPass());
  function size() { renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight); composer.setPixelRatio(DPR); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); }
  addEventListener('resize', size); size();

  /* ---- input ---- */
  const mouse = new THREE.Vector2(-9, -9), ray = new THREE.Raycaster(); let mx = 0, my = 0, hover = null;
  addEventListener('pointermove', e => { mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); mx = mouse.x; my = mouse.y; });
  canvas.addEventListener('click', () => { if (hover) openWork(hover.userData.open); });

  /* ---- frame ---- */
  const svg = $('#hLines'), tag = $('#hTag'), card = $('#hCard');
  const proj = v => { const p = v.clone().project(camera); return [(p.x + 1) / 2 * innerWidth, (1 - p.y) / 2 * innerHeight, p.z]; };
  let cur = 0, last = performance.now(), born = performance.now(), viewShift = 0, lastStop = -2;
  const cp = V(0, 0, 0), cl = V(0, 0, 0), sig = V(0, 0, 0);
  const show = (el, on) => el.classList.toggle('on', on);
  renderer.setAnimationLoop(now => {
    const dt = clamp((now - last) / 1000, 0, .1); last = now; U.uTime.value = now / 1000;
    if (root.classList.contains('drawer-open')) { composer.render(); return; }
    if (atlasOn) { atlasFrame(dt, now / 1000); composer.render(); return; }
    head.visible = true; sparks.forEach(s => s.visible = true);
    // the body materializes, feet to crown
    const age = (now - born) / 1000; U.uScan.value = prefs.reduce ? 2 : Math.min(2, -.05 + age * .55);
    if (age > 3.6) $('#hCue').innerHTML = 'Scroll to follow the signal';
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight), target = clamp(scrollY / max, 0, 1);
    cur += (target - cur) * (prefs.reduce ? 1 : 1 - Math.exp(-dt * 2.4));
    const k = cur * (N - 1), t = now / 1000, ez = 1 - Math.exp(-dt * 4.5), ez2 = 1 - Math.exp(-dt * 7);
    camC.getPoint(cur, cp); lookC.getPoint(cur, cl); const lv = lensC.getPoint(cur);
    if (!prefs.reduce) { cp.x += Math.sin(t * .5) * .004 + mx * .025; cp.y += Math.sin(t * .37) * .003 + my * .016; }
    camera.position.copy(cp); camera.lookAt(cl); camera.rotateZ(lv.y / 100);
    const asp = innerWidth / innerHeight; camera.fov = lv.x * (asp < 1 ? 1.6 : asp < 1.3 ? 1.22 : 1);
    if (k < 1.2) body.rotation.y = prefs.reduce ? 0 : Math.sin(t * .15) * .25 * (1 - k / 1.2); else body.rotation.y = 0;
    // which stop are we at?
    const near = Math.round(k), atStop = Math.abs(k - near) < .45 && typeof S[near].stop === 'number' ? S[near].stop : -1;
    // signal
    const st = clamp(signalT(k), 0, 1); route.getPoint(st, sig); head.position.copy(sig); head.scale.setScalar(.045 + Math.sin(t * 6) * .006);
    trailGeo.setDrawRange(0, Math.floor(st * trailGeo.index.count / 6) * 6);
    sparks.forEach(s => { s.userData.l -= dt * 1.4; if (s.userData.l < 0) { s.userData.l = 1; route.getPoint(clamp(st - Math.random() * .02, 0, 1), s.position); s.position.x += (Math.random() - .5) * .01; } s.material.opacity = s.userData.l; });
    // focus the organ we are at; dim the rest
    const focusKey = atStop >= 0 ? STOPS[atStop].hl : (S[near].cap === 'reveal' || k > N - 2.2) ? 'spine' : null;
    U.uDim.value = lerp(U.uDim.value, focusKey ? .9 : 0, ez);
    if (focusKey) { U.uFocus.value.lerp(ANCH[focusKey], ez2); U.uFocusR.value = lerp(U.uFocusR.value, focusKey === 'spine' ? .3 : .09, ez2); } else U.uFocusR.value = lerp(U.uFocusR.value, 0, ez2);
    Object.entries(hls).forEach(([key, m]) => { const want = key === focusKey ? (key === 'spine' ? .8 + Math.sin(t * 3) * .2 : key === 'brain' || key === 'hippo' ? .32 : .7) : key === 'bronchi' && focusKey === 'heartwall' ? .5 : 0; m.material.uniforms.uOpacity.value = lerp(m.material.uniforms.uOpacity.value, want, ez); });
    // panels materialize when their stop comes into range
    panels.forEach((g, i) => {
      const kk = capKs[i].k, d = Math.abs(k - kk), on = d < 1.25;
      g.userData.items.forEach(m => { const u = m.material.uniforms; if (u) { u.uReveal.value = lerp(u.uReveal.value, on ? 1.001 : 0, ez); u.uOpacity.value = lerp(u.uOpacity.value, on ? 1 : 0, ez); if (u.x) u.x.value = .5 + Math.sin(t * .7) * .38; } else { m.material.opacity = lerp(m.material.opacity, on ? 1 : 0, ez); m.rotation.y = t * .6; m.rotation.x = t * .3 + m.position.x * 10; } if (m.userData.frame) m.userData.frame.material.opacity = lerp(m.userData.frame.material.opacity, on ? .9 : 0, ez); });
      g.userData.line.material.opacity = lerp(g.userData.line.material.opacity, on ? .8 : 0, ez);
      g.visible = d < 1.6;
    });
    // HUD: stop, tag on the organ, card for the work
    if (atStop !== lastStop) {
      lastStop = atStop; show(card, false); show(tag, false);
      if (atStop >= 0) { const s = STOPS[atStop]; setTimeout(() => { $('#hK').textContent = s.k; $('#hT').textContent = s.t; $('#hS').textContent = s.s; $('#hTagT').textContent = s.organ; openSel = s.open; moreSys = atlas ? STOP_SYS[s.hl] : null; $('#hMore').hidden = !moreSys; if (moreSys) $('#hMore').textContent = `All ${itemsOf(moreSys).length} pieces · ${NAME[moreSys]} →`; show(card, true); show(tag, true); }, 180); $('#hSys').textContent = s.sys + ' system'; $('#hStop').textContent = s.organ; sfx('pop'); }
      else { $('#hSys').textContent = 'Signal flight'; $('#hStop').textContent = k < 1.5 ? 'Holographic body tour' : k > N - 2.6 ? 'Vertebral column' : 'In transit'; }
      $$('#hChapters a').forEach(a => a.classList.toggle('on', +a.dataset.k === near && atStop >= 0));
    }
    let lines = '';
    if (atStop >= 0) {
      const [ox, oy] = proj(ANCH[STOPS[atStop].hl]); tag.style.transform = `translate(${ox}px, ${oy}px)`;
      const cr = card.getBoundingClientRect(); const [px, py] = proj(panels[atStop].position);
      lines += `<circle cx="${ox}" cy="${oy}" r="5" class="c"/><circle cx="${ox}" cy="${oy}" r="${10 + Math.sin(t * 4) * 3}" class="c2"/>`;
      lines += `<path d="M${cr.right} ${cr.top + 20} L${cr.right + 40} ${cr.top + 20} L${px} ${py}" class="l"/>`;
    }
    svg.innerHTML = lines;
    show($('#hOpen'), k < .5); show($('#hReveal'), S[near].cap === 'reveal' && Math.abs(k - near) < .5); show($('#hEnd'), k > N - 1.4);
    viewShift = 0;
    camera.clearViewOffset(); if (viewShift > 1) camera.setViewOffset(innerWidth, innerHeight, -viewShift, 0, innerWidth, innerHeight);
    camera.updateProjectionMatrix();
    $('#hRead').textContent = `X ${(sig.x * 1000 >= 0 ? '+' : '') + (sig.x * 1000).toFixed(1).padStart(6, '0')}  Y ${(sig.y * 1000).toFixed(1).padStart(6, '0')}  Z ${(sig.z * 1000 >= 0 ? '+' : '') + (sig.z * 1000).toFixed(1).padStart(6, '0')} mm`;
    // minimap
    mg.clearRect(0, 0, 200, 300); mg.drawImage(mini, 0, 0); mg.strokeStyle = '#ff5a5f'; mg.lineWidth = 1.6; mg.beginPath(); route.getPoints(160).slice(0, Math.max(1, Math.floor(st * 160))).forEach((p, i) => i ? mg.lineTo(100 + p.x * 150, 290 - p.y * 160) : mg.moveTo(100 + p.x * 150, 290 - p.y * 160)); mg.stroke();
    mg.fillStyle = '#fff2c8'; mg.beginPath(); mg.arc(100 + sig.x * 150, 290 - sig.y * 160, 4 + Math.sin(t * 6), 0, 7); mg.fill();
    // hover a projected piece of work
    ray.setFromCamera(mouse, camera); const hit = ray.intersectObjects(clickables.filter(c => c.visible), true)[0]; let h = null; if (hit) { let o = hit.object; while (o && !clickables.includes(o)) o = o.parent; h = o; }
    if (h !== hover) { hover = h; canvas.style.cursor = h ? 'pointer' : ''; const lab = $('#cursorLabel'), ring = $('#cursorRing'); if (lab) { lab.textContent = h ? 'Open' : ''; ring.classList.toggle('big', !!h); } }
    scene.children.forEach(o => { if (o.userData.dust) o.rotation.y = t * .02; });
    composer.render();
  });
  window.__holoN = N; window.__holoDbg = { panels, camera, scene };
  return true;
}

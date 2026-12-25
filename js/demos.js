// Live, content-free previews of each modality: every one is drawn in code, so no course
// slides or questions ever reach the page. One function per signature modality.
const RED = '#ff5a5f', GOLD = '#fff2c8', ROSE = '#f2a29c', DIM = 'rgba(255,90,95,.18)', PLUM = '#c0499a';
const TAU = Math.PI * 2;
const ease = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

export const MODALITY = {
  brain: { name: 'Section atlas with lesion tracing', how: 'Pathways run through real brainstem levels. Drop a lesion and watch which tracts go dark downstream, then name the deficit.', draw: brain },
  senses: { name: 'Exam prep with an honest predicted score', how: 'Objectives become questions; mastery bars only rise with practice, and a calibrated score says how ready you are.', draw: senses },
  heart: { name: 'A heart you can run', how: 'The cardiac cycle as a live simulator: pressures, volumes, valves and the ECG move together, so every phase can be paused and pulled apart.', draw: heart },
  lungs: { name: 'Descents: fly into the alveolus', how: 'A first-person dive down the airway, one generation of branching at a time, stopping where gas actually crosses.', draw: lungs },
  liver: { name: 'Story worlds and build-style Shorts', how: 'Metabolism retold as one continuous story where each plot beat carries one fact, then cut into 60-second "If you... But... So you..." films.', draw: liver },
  gut: { name: 'Narrated lectures that build like slides', how: 'Each slide assembles piece by piece with a voice, highlights follow the words, and every new term is quizzed before moving on.', draw: gut },
  blood: { name: '3D teardowns', how: 'Organs come apart in layers: capsule, cortex, medulla, sinus. Every layer is a stop with a recall question.', draw: blood },
  muscle: { name: 'Contraction, from the sarcomere up', how: 'Filaments slide, bands shorten and calcium switches it on, then a tracing trainer has you draw the pathway yourself.', draw: muscle },
  cells: { name: 'Genome descent', how: 'Into the nucleus and down the helix: replication, repair and expression taught at the scale they happen.', draw: cells },
  whole: { name: 'Every lecture on one body', how: 'A whole block placed as stops on one anatomical body, with a tutor at every stop that shares one progress record.', draw: whole },
  engine: { name: 'One engine underneath', how: 'Objectives, a tutor, spaced review and open-source sync to a student\'s own Anki, shared by every tool above.', draw: engine },
  data: { name: 'Statistics you can play with', how: 'Draw samples, watch intervals land or miss, and feel why 95% means what it means before the formula arrives.', draw: data },
  design: { name: 'Backward design, from the end exam', how: 'Each course starts from its final exam, then branches down to the skills and first principles beneath it.', draw: design },
  humanities: { name: 'The same engine on Homer', how: 'Two lines of the Odyssey a day, heard in meter, built word by word, parsed and scanned.', draw: humanities }
};

export function mountDemo(canvas, id, opts = {}) {
  const m = MODALITY[id]; if (!m || !canvas) return () => {};
  const ctx = canvas.getContext('2d'); let raf = 0, visible = true, t0 = performance.now(), alive = true;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); canvas.width = Math.max(1, r.width * d); canvas.height = Math.max(1, r.height * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !raf) loop(); }, { rootMargin: '100px' }); io.observe(canvas);
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  function loop() {
    raf = 0; if (!alive) return;
    const r = canvas.getBoundingClientRect(), t = reduce ? 2.5 : (performance.now() - t0) / 1000;
    ctx.clearRect(0, 0, r.width, r.height); ctx.save(); m.draw(ctx, r.width, r.height, t, opts); ctx.restore();
    if (visible && !reduce) raf = requestAnimationFrame(loop);
  }
  loop();
  return () => { alive = false; cancelAnimationFrame(raf); io.disconnect(); ro.disconnect(); };
}

/* ---------- helpers ---------- */
const glow = (ctx, c, b) => { ctx.shadowColor = c; ctx.shadowBlur = b; };
const label = (ctx, s, x, y, c = 'rgba(255,242,200,.75)', size = 10) => { ctx.shadowBlur = 0; ctx.font = `600 ${size}px "JetBrains Mono", ui-monospace, monospace`; ctx.fillStyle = c; ctx.fillText(s, x, y); };
function grid(ctx, w, h, s = 24) { ctx.strokeStyle = 'rgba(255,90,95,.06)'; ctx.lineWidth = 1; ctx.beginPath(); for (let x = 0; x < w; x += s) { ctx.moveTo(x + .5, 0); ctx.lineTo(x + .5, h); } for (let y = 0; y < h; y += s) { ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); } ctx.stroke(); }

/* ---------- brain: a brainstem section with tracts and a lesion ---------- */
function brain(ctx, w, h, t) {
  grid(ctx, w, h); const cx = w / 2, cy = h / 2, s = Math.min(w, h) / 2.4;
  ctx.lineWidth = 1.5; glow(ctx, RED, 12); ctx.strokeStyle = RED;
  ctx.beginPath(); for (let a = 0; a <= TAU + .01; a += .05) { const r = s * (1 + .12 * Math.cos(2 * a) - .05 * Math.cos(4 * a)) * (a > Math.PI ? .82 : 1); const x = cx + Math.cos(a) * r * 1.15, y = cy + Math.sin(a) * r * .78; a ? ctx.lineTo(x, y) : ctx.moveTo(x, y); } ctx.stroke();
  const lesionAt = (t % 6) / 6, hit = lesionAt > .45;
  const tracts = [[-.55, -.1, ROSE, 'CST'], [.55, -.1, ROSE, 'CST'], [-.25, .3, GOLD, 'ML'], [.25, .3, GOLD, 'ML'], [-.75, .35, PLUM, 'STT'], [.75, .35, PLUM, 'STT']];
  tracts.forEach(([x, y, c, n], i) => {
    const dead = hit && i % 2 === 0 && i < 4; const px = cx + x * s, py = cy + y * s;
    glow(ctx, c, dead ? 0 : 16); ctx.fillStyle = dead ? 'rgba(120,60,60,.4)' : c; ctx.globalAlpha = dead ? .5 : .85 + .15 * Math.sin(t * 3 + i);
    ctx.beginPath(); ctx.ellipse(px, py, s * .13, s * .08, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; label(ctx, n, px - 10, py + s * .2, dead ? 'rgba(255,242,200,.25)' : undefined);
    // a pulse travelling down the tract, off the slice and into the body
    if (!dead) { const k = (t * .7 + i * .17) % 1; ctx.fillStyle = GOLD; glow(ctx, GOLD, 10); ctx.beginPath(); ctx.arc(px, py + k * (h - py), 2, 0, TAU); ctx.fill(); }
  });
  const lx = cx - .45 * s, ly = cy + .05 * s, r = s * .32 * ease(Math.min(1, Math.max(0, (lesionAt - .3) * 5)));
  if (r > 1) { ctx.strokeStyle = GOLD; glow(ctx, GOLD, 18); ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(lx, ly, r, 0, TAU); ctx.stroke(); ctx.setLineDash([]); label(ctx, 'LESION', lx - 22, ly - r - 8, GOLD); }
  if (hit) label(ctx, '→ contralateral weakness, lost vibration sense', 12, h - 14, ROSE, 10.5);
}

/* ---------- senses: mastery bars and a calibrated score ---------- */
function senses(ctx, w, h, t) {
  grid(ctx, w, h); const n = 7, bw = (w * .55) / n;
  for (let i = 0; i < n; i++) { const v = Math.min(1, .2 + ((t * .25 + i * .13) % 1.2)); const x = 18 + i * bw, bh = (h - 70) * v; ctx.fillStyle = DIM; ctx.fillRect(x, 30, bw - 6, h - 70); glow(ctx, RED, 10); ctx.fillStyle = v > .85 ? GOLD : RED; ctx.fillRect(x, 30 + (h - 70) - bh, bw - 6, bh); label(ctx, 'O' + (i + 1), x, h - 22, 'rgba(255,242,200,.5)', 9); }
  const cx = w * .8, cy = h * .58, R = Math.min(w * .17, h * .38), sc = .62 + .3 * (.5 + .5 * Math.sin(t * .6));
  ctx.lineWidth = 8; ctx.strokeStyle = DIM; glow(ctx, RED, 0); ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, TAU); ctx.stroke();
  glow(ctx, RED, 16); ctx.strokeStyle = RED; ctx.beginPath(); ctx.arc(cx, cy, R, Math.PI, Math.PI + Math.PI * sc); ctx.stroke(); ctx.lineWidth = 1;
  ctx.shadowBlur = 0; ctx.font = `600 ${R * .5}px "Source Serif 4", Georgia, serif`; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.fillText(Math.round(60 + sc * 38) + '%', cx, cy - 4); ctx.textAlign = 'left'; label(ctx, 'PREDICTED', cx - 28, cy + 16);
}

/* ---------- heart: pressure–volume loop and ECG ---------- */
function heart(ctx, w, h, t) {
  grid(ctx, w, h); const per = 1.6, ph = (t % per) / per, ox = 30, oy = h * .62, W = w * .42, H = h * .5;
  const pv = u => { // a schematic PV loop: filling, isovolumic contraction, ejection, relaxation
    if (u < .35) { const k = u / .35; return [.25 + .55 * k, .12 + .05 * k * k]; }
    if (u < .45) { const k = (u - .35) / .1; return [.8, .17 + .6 * k]; }
    if (u < .8) { const k = (u - .45) / .35; return [.8 - .55 * k, .77 + .15 * Math.sin(k * Math.PI) - .1 * k]; }
    const k = (u - .8) / .2; return [.25, .67 - .55 * k];
  };
  ctx.strokeStyle = DIM; ctx.lineWidth = 1; ctx.beginPath(); for (let u = 0; u <= 1.001; u += .01) { const [x, y] = pv(u); const X = ox + x * W, Y = oy - y * H; u ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
  glow(ctx, RED, 14); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); for (let u = 0; u <= ph; u += .005) { const [x, y] = pv(u); const X = ox + x * W, Y = oy - y * H; u ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke();
  const [px, py] = pv(ph); ctx.fillStyle = GOLD; glow(ctx, GOLD, 18); ctx.beginPath(); ctx.arc(ox + px * W, oy - py * H, 4, 0, TAU); ctx.fill();
  label(ctx, ph < .35 ? 'FILLING' : ph < .45 ? 'ISOVOLUMIC CONTRACTION' : ph < .8 ? 'EJECTION' : 'ISOVOLUMIC RELAXATION', ox, 22, GOLD);
  label(ctx, 'VOLUME →', ox + W - 50, oy + 16, 'rgba(255,242,200,.4)', 9);
  // ECG across the right half, synced to the same clock
  const ex = w * .52, ew = w * .44, ey = h * .5;
  const ecg = u => { u = ((u % 1) + 1) % 1; if (u > .3 && u < .36) return -Math.sin((u - .3) / .06 * Math.PI) * .12; if (u > .4 && u < .43) return .1; if (u > .43 && u < .46) return -1; if (u > .46 && u < .49) return .25; if (u > .6 && u < .72) return -Math.sin((u - .6) / .12 * Math.PI) * .25; return 0; };
  glow(ctx, ROSE, 10); ctx.strokeStyle = ROSE; ctx.lineWidth = 1.6; ctx.beginPath();
  for (let i = 0; i <= 200; i++) { const u = i / 200, X = ex + u * ew, Y = ey + ecg(u * 2 + t / per - .5) * h * .25; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); } ctx.stroke(); label(ctx, 'ECG', ex, ey - h * .32);
}

/* ---------- lungs: a dive down the branching airway ---------- */
function lungs(ctx, w, h, t) {
  const cx = w / 2, cy = h / 2, n = 14;
  for (let i = n; i > 0; i--) {
    const z = ((i - (t * 1.4) % 1) / n), sc = 1 / (z * z + .02) * .05, r = Math.min(w, h) * sc;
    if (r > w * 1.6) continue; const a = Math.min(1, (1 - z) * 1.4);
    ctx.globalAlpha = a; ctx.lineWidth = 1 + (1 - z) * 2; glow(ctx, RED, 14); ctx.strokeStyle = i % 3 ? RED : ROSE;
    const sway = Math.sin(t * .8 + i) * 8 * (1 - z);
    ctx.beginPath(); ctx.ellipse(cx + sway, cy, r * 1.1, r * .8, 0, 0, TAU); ctx.stroke();
    // the fork into two daughter airways, every generation
    if (r < w * .5 && r > 12) { ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(255,242,200,.25)'; ctx.beginPath(); ctx.ellipse(cx + sway - r * .45, cy + r * .1, r * .4, r * .32, -.3, 0, TAU); ctx.ellipse(cx + sway + r * .45, cy + r * .1, r * .4, r * .32, .3, 0, TAU); ctx.stroke(); }
  }
  ctx.globalAlpha = 1; label(ctx, 'GEN ' + String(Math.floor(t * 1.4) % 23 + 1).padStart(2, '0') + ' / 23', 14, 22, GOLD); label(ctx, 'O₂ →  ← CO₂', w - 104, h - 14, ROSE);
  for (let i = 0; i < 26; i++) { const k = (t * .4 + i * .37) % 1, a = i * 2.4; ctx.fillStyle = i % 2 ? GOLD : ROSE; ctx.globalAlpha = 1 - k; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * k * w * .55, cy + Math.sin(a) * k * h * .55, 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
}

/* ---------- liver: a filmstrip of story beats paired with terms ---------- */
function liver(ctx, w, h, t) {
  grid(ctx, w, h); const fw = Math.min(170, w * .36), fh = fw * 1.5, gap = 18, off = (t * 40) % (fw + gap), y = (h - fh) / 2;
  const beats = [['IF YOU…', 'starve for a day'], ['BUT…', 'glycogen runs out'], ['SO YOU…', 'burn fat in the liver'], ['BUT…', 'the brain can\'t use it'], ['SO YOU…', 'make ketone bodies']];
  for (let i = -1; i < Math.ceil(w / (fw + gap)) + 1; i++) {
    const x = i * (fw + gap) - off + 10, k = ((i + Math.floor(t * 40 / (fw + gap))) % beats.length + beats.length) % beats.length, b = beats[k];
    ctx.shadowBlur = 0; ctx.fillStyle = '#1c0b0d'; ctx.fillRect(x, y, fw, fh); ctx.strokeStyle = 'rgba(255,90,95,.45)'; ctx.strokeRect(x + .5, y + .5, fw - 1, fh - 1);
    for (let p = 0; p < 6; p++) { ctx.fillStyle = 'rgba(255,242,200,.25)'; ctx.fillRect(x + 6, y + 8 + p * fh / 6, 6, 8); ctx.fillRect(x + fw - 12, y + 8 + p * fh / 6, 6, 8); }
    const cx = x + fw / 2, cy = y + fh * .42; glow(ctx, RED, 14); ctx.strokeStyle = k % 2 ? ROSE : RED; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, fw * .2 + Math.sin(t * 2 + i) * 3, 0, TAU); ctx.stroke(); ctx.lineWidth = 1;
    ctx.fillStyle = GOLD; glow(ctx, GOLD, 10); ctx.beginPath(); ctx.arc(cx + Math.cos(t * 1.5 + i) * fw * .2, cy + Math.sin(t * 1.5 + i) * fw * .2, 3.5, 0, TAU); ctx.fill();
    label(ctx, b[0], x + 18, y + fh * .74, RED, 11); ctx.shadowBlur = 0; ctx.font = '400 italic 13px "Source Serif 4", Georgia, serif'; ctx.fillStyle = '#f6e6da'; ctx.fillText(b[1], x + 18, y + fh * .74 + 18);
  }
}

/* ---------- gut: a slide that builds with a voice ---------- */
function gut(ctx, w, h, t) {
  const p = (t % 7) / 7, sx = w * .08, sy = h * .1, sw = w * .84, sh = h * .66;
  ctx.fillStyle = '#1c0b0d'; ctx.fillRect(sx, sy, sw, sh); ctx.strokeStyle = 'rgba(255,90,95,.4)'; ctx.strokeRect(sx + .5, sy + .5, sw - 1, sh - 1);
  const rows = 5; for (let i = 0; i < rows; i++) { const on = p > i / (rows + 1); const y = sy + 26 + i * (sh - 40) / rows; ctx.fillStyle = on ? 'rgba(246,230,218,.85)' : 'rgba(246,230,218,.1)'; const len = sw * (.35 + .4 * ((i * 37) % 10) / 10); ctx.fillRect(sx + 22, y, len * (on ? Math.min(1, (p - i / (rows + 1)) * 8) : 1), 6);
    if (on && Math.floor(p * (rows + 1)) === i + 1) { glow(ctx, GOLD, 14); ctx.fillStyle = 'rgba(255,242,200,.35)'; ctx.fillRect(sx + 18, y - 5, len + 8, 16); ctx.shadowBlur = 0; } }
  // villi drawn as the figure on the slide
  ctx.strokeStyle = ROSE; glow(ctx, ROSE, 10); ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 7; i++) { const x = sx + sw * .62 + i * sw * .045, b = sy + sh - 20, tall = sh * .45 * Math.min(1, Math.max(0, p * 2 - .2 - i * .05)); ctx.moveTo(x - 6, b); ctx.quadraticCurveTo(x - 6, b - tall, x, b - tall); ctx.quadraticCurveTo(x + 6, b - tall, x + 6, b); } ctx.stroke(); ctx.lineWidth = 1;
  // captions and a waveform for the voice
  const words = ['the', 'villi', 'multiply', 'surface', 'area', 'for', 'absorption'], k = Math.floor(p * words.length * 1.2);
  ctx.shadowBlur = 0; ctx.font = '500 13px Inter, system-ui, sans-serif'; let x = sx; words.forEach((wd, i) => { ctx.fillStyle = i <= k ? (i === k ? GOLD : '#f6e6da') : 'rgba(246,230,218,.3)'; ctx.fillText(wd, x, h * .86); x += ctx.measureText(wd + ' ').width; });
  ctx.strokeStyle = RED; glow(ctx, RED, 8); ctx.beginPath(); for (let i = 0; i < 60; i++) { const X = w * .62 + i * (w * .3) / 60, a = Math.sin(i * .9 + t * 12) * Math.sin(i * .13 + t * 2) * 9; ctx.moveTo(X, h * .85 - a); ctx.lineTo(X, h * .85 + a); } ctx.stroke();
}

/* ---------- blood: an exploded teardown of a lymph node ---------- */
function blood(ctx, w, h, t) {
  grid(ctx, w, h); const cx = w / 2, cy = h / 2 + 6, R = Math.min(w, h) * .3, ex = .5 + .5 * Math.sin(t * .7), names = ['CAPSULE', 'CORTEX', 'PARACORTEX', 'MEDULLA'];
  for (let i = 0; i < 4; i++) {
    const off = ex * (i - 1.5) * R * .55, r = R * (1 - i * .2), rot = t * .2 + i;
    ctx.save(); ctx.translate(cx + off * .9, cy - off * .35);
    glow(ctx, i % 2 ? ROSE : RED, 14); ctx.strokeStyle = i % 2 ? ROSE : RED; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.ellipse(0, 0, r, r * .62, -.2, 0, TAU); ctx.stroke();
    ctx.globalAlpha = .35; for (let k = 0; k < 10; k++) { const a = rot + k * TAU / 10; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .7, Math.sin(a) * r * .44, 2.2, 0, TAU); ctx.fillStyle = i === 1 ? GOLD : ROSE; ctx.fill(); } ctx.globalAlpha = 1;
    ctx.restore(); if (ex > .55) label(ctx, names[i], cx + off * .9 + r * .7, cy - off * .35 - r * .55, 'rgba(255,242,200,' + (ex - .5) * 1.6 + ')', 9);
  }
  label(ctx, 'EXPLODE ' + Math.round(ex * 100) + '%', 14, 22, GOLD);
}

/* ---------- muscle: a sarcomere contracting ---------- */
function muscle(ctx, w, h, t) {
  grid(ctx, w, h); const c = .5 + .5 * Math.sin(t * 1.6), cy = h / 2, L = w * (.36 - .1 * c), cx = w / 2;
  [-1, 1].forEach(sd => { glow(ctx, GOLD, 14); ctx.strokeStyle = GOLD; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx + sd * L, cy - h * .32); ctx.lineTo(cx + sd * L, cy + h * .32); ctx.stroke(); });
  ctx.lineWidth = 2; for (let r = 0; r < 6; r++) { const y = cy - h * .25 + r * h * .1;
    glow(ctx, ROSE, 8); ctx.strokeStyle = ROSE; [-1, 1].forEach(sd => { ctx.beginPath(); ctx.moveTo(cx + sd * L, y); ctx.lineTo(cx + sd * (L - w * .2), y); ctx.stroke(); });
    if (r < 5) { glow(ctx, RED, 10); ctx.strokeStyle = RED; ctx.lineWidth = 4; const yy = y + h * .05; ctx.beginPath(); ctx.moveTo(cx - w * .15, yy); ctx.lineTo(cx + w * .15, yy); ctx.stroke(); ctx.lineWidth = 2;
      for (let k = -5; k <= 5; k++) { if (!k) continue; const x = cx + k * w * .027, s = Math.sin(t * 6 + k) * 3 * c; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x + Math.sign(k) * (4 + s), yy - 6); ctx.stroke(); } } }
  ctx.lineWidth = 1; for (let i = 0; i < 18; i++) { ctx.globalAlpha = c; ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(w * .1 + ((i * 53 + t * 30) % (w * .8)), cy + Math.sin(i * 7.3) * h * .38, 1.6, 0, TAU); ctx.fill(); } ctx.globalAlpha = 1;
  label(ctx, 'Ca²⁺ ' + (c > .5 ? 'HIGH' : 'LOW'), 14, 22, GOLD); label(ctx, 'Z      SARCOMERE ' + Math.round(2.2 + .5 * (1 - c) * 10) / 10 + ' µm      Z', cx - 112, h - 14, 'rgba(255,242,200,.5)', 9);
}

/* ---------- cells: a double helix unzipping ---------- */
function cells(ctx, w, h, t) {
  grid(ctx, w, h); const cy = h / 2, A = h * .26, fork = w * (.35 + .25 * Math.sin(t * .4));
  for (let i = 0; i < 46; i++) {
    const x = (i / 45) * w, ph = i * .45 + t * 1.6, open = x > fork ? Math.min(1, (x - fork) / (w * .18)) : 0;
    const y1 = cy + Math.sin(ph) * A + open * -A * .9, y2 = cy - Math.sin(ph) * A + open * A * .9, z = Math.cos(ph);
    if (!open) { ctx.strokeStyle = 'rgba(255,242,200,' + (.15 + .35 * (z + 1) / 2) + ')'; ctx.lineWidth = 2; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x, y2); ctx.stroke(); }
    glow(ctx, RED, 12); ctx.fillStyle = z > 0 ? RED : '#8c2a2e'; ctx.beginPath(); ctx.arc(x, y1, 3.2, 0, TAU); ctx.fill();
    glow(ctx, ROSE, 12); ctx.fillStyle = z < 0 ? ROSE : '#7a3e4a'; ctx.beginPath(); ctx.arc(x, y2, 3.2, 0, TAU); ctx.fill();
    if (open > .6 && i % 2) { ctx.fillStyle = GOLD; glow(ctx, GOLD, 10); ctx.beginPath(); ctx.arc(x, y1 + 10, 2, 0, TAU); ctx.arc(x, y2 - 10, 2, 0, TAU); ctx.fill(); }
  }
  glow(ctx, GOLD, 20); ctx.strokeStyle = GOLD; ctx.setLineDash([3, 5]); ctx.beginPath(); ctx.moveTo(fork, 10); ctx.lineTo(fork, h - 10); ctx.stroke(); ctx.setLineDash([]); label(ctx, 'REPLICATION FORK', fork + 8, 22, GOLD);
}

/* ---------- whole: a route of stops over a body silhouette ---------- */
function whole(ctx, w, h, t) {
  const cx = w / 2, s = h / 1.9, top = h * .06;
  const body = [[0, 0], [.09, .02], [.11, .11], [.07, .19], [.2, .24], [.28, .5], [.24, .52], [.16, .3], [.14, .55], [.13, .95], [.05, .95], [.03, .58], [0, .56]];
  ctx.strokeStyle = DIM; ctx.lineWidth = 1.3; glow(ctx, RED, 8); ctx.beginPath(); body.forEach(([x, y], i) => { const X = cx + x * s * 1.6, Y = top + y * s * 1.8; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); }); for (let i = body.length - 1; i >= 0; i--) ctx.lineTo(cx - body[i][0] * s * 1.6, top + body[i][1] * s * 1.8); ctx.stroke();
  const stops = [[0, .06], [.05, .2], [-.06, .27], [.06, .36], [-.04, .45], [0, .56], [.09, .75], [-.09, .88]].map(([x, y]) => [cx + x * s * 1.6, top + y * s * 1.8]);
  const p = (t * .18) % 1, seg = p * (stops.length - 1), k = Math.floor(seg), f = seg - k;
  glow(ctx, RED, 14); ctx.strokeStyle = RED; ctx.lineWidth = 2; ctx.beginPath(); stops.slice(0, k + 1).forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); const [ax, ay] = stops[k], [bx, by] = stops[Math.min(k + 1, stops.length - 1)]; ctx.lineTo(ax + (bx - ax) * f, ay + (by - ay) * f); ctx.stroke();
  stops.forEach(([x, y], i) => { const on = i <= k; glow(ctx, on ? GOLD : RED, on ? 16 : 0); ctx.fillStyle = on ? GOLD : '#3b1a1c'; ctx.beginPath(); ctx.arc(x, y, on ? 4.5 : 3, 0, TAU); ctx.fill(); if (i === k) label(ctx, 'STOP ' + (i + 1) + '  ·  TUTOR', x + 12, y + 4, GOLD); });
}

/* ---------- engine: a graph of tools around one core ---------- */
function engine(ctx, w, h, t) {
  grid(ctx, w, h); const cx = w / 2, cy = h / 2, R = Math.min(w, h) * .36, n = 9;
  const names = ['MAPS', 'TOURS', 'STORIES', 'SHORTS', 'TUTOR', 'QBANK', 'ANKI', 'GAME', 'SIM'];
  for (let i = 0; i < n; i++) { const a = i * TAU / n + t * .15, x = cx + Math.cos(a) * R * 1.25, y = cy + Math.sin(a) * R * .85;
    ctx.strokeStyle = 'rgba(255,90,95,.3)'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
    const k = (t * .8 + i / n) % 1; ctx.fillStyle = GOLD; glow(ctx, GOLD, 10); ctx.beginPath(); ctx.arc(cx + (x - cx) * k, cy + (y - cy) * k, 2, 0, TAU); ctx.fill();
    glow(ctx, RED, 12); ctx.strokeStyle = RED; ctx.beginPath(); ctx.arc(x, y, 6, 0, TAU); ctx.stroke(); label(ctx, names[i], x + 10, y + 4, 'rgba(255,242,200,.7)', 9); }
  glow(ctx, RED, 26); ctx.fillStyle = RED; ctx.beginPath(); ctx.arc(cx, cy, 14 + Math.sin(t * 3) * 2, 0, TAU); ctx.fill(); label(ctx, 'ENGINE', cx - 21, cy + 32, GOLD);
}

/* ---------- data: confidence intervals landing or missing ---------- */
function data(ctx, w, h, t) {
  grid(ctx, w, h); const mx = w * .5, rows = 16, step = (h - 40) / rows, shown = Math.floor(t * 3) % (rows + 6);
  glow(ctx, GOLD, 12); ctx.strokeStyle = GOLD; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.moveTo(mx, 10); ctx.lineTo(mx, h - 20); ctx.stroke(); ctx.setLineDash([]); label(ctx, 'TRUE μ', mx + 6, 20, GOLD);
  let hits = 0;
  for (let i = 0; i < Math.min(rows, shown); i++) { const seed = Math.sin(i * 12.9898 + Math.floor(t * 3 / (rows + 6)) * 78.2) * 43758.5, r = seed - Math.floor(seed), m = mx + (r - .5) * w * .34, half = w * .11, miss = Math.abs(m - mx) > half;
    if (!miss) hits++; const y = 30 + i * step; glow(ctx, miss ? ROSE : RED, 8); ctx.strokeStyle = miss ? ROSE : RED; ctx.lineWidth = miss ? 1 : 2; ctx.beginPath(); ctx.moveTo(m - half, y); ctx.lineTo(m + half, y); ctx.stroke(); ctx.lineWidth = 1; ctx.fillStyle = miss ? ROSE : '#fff'; ctx.beginPath(); ctx.arc(m, y, 2.5, 0, TAU); ctx.fill(); }
  label(ctx, `${hits} / ${Math.min(rows, shown)} CAPTURE μ`, 14, h - 8, ROSE);
}

/* ---------- design: a tree from the exam down to first principles ---------- */
function design(ctx, w, h, t) {
  grid(ctx, w, h); const levels = [1, 3, 6, 10], names = ['END EXAM', 'UNITS', 'SKILLS', 'FIRST PRINCIPLES'], grow = (t * .35) % 1.4;
  const pos = (l, i) => [w * (i + 1) / (levels[l] + 1), 26 + l * (h - 56) / 3];
  for (let l = 0; l < levels.length; l++) { const on = grow > l * .3;
    for (let i = 0; i < levels[l]; i++) { const [x, y] = pos(l, i);
      if (l && on) { const pi = Math.floor(i * levels[l - 1] / levels[l]), [px, py] = pos(l - 1, pi), k = Math.min(1, (grow - l * .3) * 4); ctx.strokeStyle = 'rgba(255,90,95,.45)'; ctx.shadowBlur = 0; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + (x - px) * k, py + (y - py) * k); ctx.stroke(); }
      if (on) { glow(ctx, l ? RED : GOLD, 14); ctx.fillStyle = l ? RED : GOLD; ctx.beginPath(); ctx.arc(x, y, l ? 4 : 7, 0, TAU); ctx.fill(); } }
    label(ctx, names[l], 10, 30 + l * (h - 56) / 3 + 14, on ? 'rgba(255,242,200,.6)' : 'rgba(255,242,200,.15)', 8.5); }
}

/* ---------- humanities: a line of Homer scanned in meter ---------- */
function humanities(ctx, w, h, t) {
  grid(ctx, w, h); const words = ['ἄνδρα', 'μοι', 'ἔννεπε,', 'Μοῦσα,', 'πολύτροπον,', 'ὃς', 'μάλα', 'πολλὰ'];
  const size = Math.min(30, w / 16); ctx.font = `400 ${size}px "Source Serif 4", Georgia, serif`; let tot = 0; const ws = words.map(x => { const m = ctx.measureText(x + ' ').width; tot += m; return m; });
  const beat = Math.floor(t * 2) % 12; let x = (w - tot) / 2; const y = h * .48;
  words.forEach((wd, i) => { ctx.shadowBlur = i === Math.floor(beat * words.length / 12) ? 14 : 0; ctx.shadowColor = GOLD; ctx.fillStyle = i === Math.floor(beat * words.length / 12) ? GOLD : '#f6e6da'; ctx.fillText(wd, x, y); x += ws[i]; });
  const feet = '— ∪ ∪ | — ∪ ∪ | — — | — ∪ ∪ | — ∪ ∪ | — —'.split(' '); ctx.font = `600 ${size * .55}px "JetBrains Mono", monospace`; let fx = (w - feet.length * size * .48) / 2;
  feet.forEach((f, i) => { const on = i <= beat * feet.length / 12; ctx.shadowBlur = on ? 10 : 0; ctx.shadowColor = RED; ctx.fillStyle = on ? RED : 'rgba(255,90,95,.25)'; ctx.fillText(f, fx, y + size * 1.3); fx += size * .48; });
  label(ctx, 'ODYSSEY 1.1 · DACTYLIC HEXAMETER', 14, 22, GOLD);
}

// Shared helpers: selectors, storage, sound, toasts, discovery, mastery, confetti.
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const isTouch = matchMedia('(hover: none)').matches;

export const store = {
  get(k, d) { try { const v = localStorage.getItem('kw-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('kw-' + k, JSON.stringify(v)); } catch (e) {} }
};

export const prefs = {
  reduce: store.get('reduce', matchMedia('(prefers-reduced-motion: reduce)').matches),
  sound: store.get('sound', false),
  cursor: store.get('cursor', true),
  trail: store.get('trail', false),
  grain: store.get('grain', true),
  contrast: store.get('contrast', false),
  readable: store.get('readable', false),
  ambient: store.get('ambient', false),
  font: store.get('font', 100)
};
export function setPref(k, v) { prefs[k] = v; store.set(k, v); document.dispatchEvent(new CustomEvent('pref', { detail: { k, v } })); }

/* ---------- Sound: synthesized with WebAudio, slightly different pitch every time ---------- */
let ctx = null;
function ac() { if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } } return ctx; }
export function sfx(type = 'click') {
  if (!prefs.sound) return;
  const a = ac(); if (!a) return;
  if (a.state === 'suspended') a.resume();
  const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
  const jitter = 1 + (Math.random() - .5) * .12;
  const map = {
    click: ['triangle', 660, 520, .05, .08],
    hover: ['sine', 980, 980, .02, .04],
    ok: ['sine', 660, 990, .09, .22],
    no: ['sawtooth', 220, 150, .05, .18],
    open: ['triangle', 440, 760, .06, .16],
    close: ['triangle', 700, 380, .05, .12],
    pop: ['sine', 520, 1200, .07, .12],
    type: ['square', 1400, 1400, .015, .03]
  };
  const [w, f1, f2, vol, dur] = map[type] || map.click;
  o.type = w; o.frequency.setValueAtTime(f1 * jitter, t); o.frequency.exponentialRampToValueAtTime(f2 * jitter, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + .02);
  if (type === 'ok') { setTimeout(() => sfxTone(1320 * jitter, .05, .18), 90); }
}
function sfxTone(f, vol, dur) { const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur); }

let beatTimer = null;
export function ambient(on) {
  clearInterval(beatTimer); beatTimer = null;
  if (!on || !prefs.sound) return;
  const beat = () => { const a = ac(); if (!a) return; [0, .18].forEach((d, i) => { const t = a.currentTime + d, o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(i ? 50 : 58, t); o.frequency.exponentialRampToValueAtTime(30, t + .15); g.gain.setValueAtTime(i ? .12 : .18, t); g.gain.exponentialRampToValueAtTime(.0001, t + .22); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .25); }); };
  beat(); beatTimer = setInterval(beat, 1000);
}

/* ---------- Toasts ---------- */
export function toast(html, ms = 2600) {
  const box = $('#toasts'); if (!box) return;
  const el = document.createElement('div'); el.className = 'toast'; el.innerHTML = html; box.appendChild(el);
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 320); }, ms);
}
export function say(text) { const l = $('#live'); if (l) { l.textContent = ''; setTimeout(() => l.textContent = text, 30); } }

/* ---------- Discovery and mastery ---------- */
const found = new Set(store.get('found', []));
const listeners = [];
export function onDiscover(fn) { listeners.push(fn); }
export function discovered() { return found; }
export function discover(id, quiet = false) {
  if (found.has(id)) return;
  found.add(id); store.set('found', [...found]);
  listeners.forEach(fn => fn(id, quiet));
}

/* Mastery: sections visited + learning tools used */
const mastery = { sections: new Set(), checks: new Set() };
let sectionTotal = 1;
export function setSectionTotal(n) { sectionTotal = n; }
export function visitSection(id) { if (!mastery.sections.has(id)) { mastery.sections.add(id); updateMastery(); } }
export function check(id) { if (!mastery.checks.has(id)) { mastery.checks.add(id); updateMastery(); } }
export function masteryPct() {
  const s = mastery.sections.size / sectionTotal, c = mastery.checks.size / 6;
  return Math.round(clamp(s * 60 + c * 40, 0, 100));
}
const mListeners = [];
export function onMastery(fn) { mListeners.push(fn); }
function updateMastery() { const p = masteryPct(); mListeners.forEach(fn => fn(p)); }

/* ---------- Confetti ---------- */
export function confetti(x = innerWidth / 2, y = innerHeight / 2, n = 120) {
  if (prefs.reduce) return;
  const c = $('#confetti'); const g = c.getContext('2d');
  c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; g.scale(devicePixelRatio, devicePixelRatio);
  const cols = ['#8c1515', '#e9a23b', '#2c7a4b', '#1f5fa8', '#f3e3df', '#e0524f'];
  const ps = Array.from({ length: n }, () => ({ x, y, vx: (Math.random() - .5) * 12, vy: -Math.random() * 13 - 3, r: Math.random() * 6 + 3, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4 }));
  let f = 0;
  (function tick() {
    g.clearRect(0, 0, innerWidth, innerHeight);
    ps.forEach(p => { p.vy += .35; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore(); });
    if (++f < 140) requestAnimationFrame(tick); else g.clearRect(0, 0, innerWidth, innerHeight);
  })();
}

/* Smooth scroll to an element, then flash it (deep-link feedback) */
let navigator_ = null;
export function setNavigator(fn) { navigator_ = fn; }
export function goTo(target, flash = true) {
  if (navigator_) { navigator_(target); return; }
  const el = typeof target === 'string' ? $(target) : target; if (!el) return;
  el.scrollIntoView({ behavior: prefs.reduce ? 'auto' : 'smooth', block: 'start' });
  if (flash) { const f = el.querySelector('.section-head, h3') || el; setTimeout(() => { f.classList.remove('flash-target'); void f.offsetWidth; f.classList.add('flash-target'); }, 500); }
}

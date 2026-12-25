// Interface layer: loader, cursor, scroll effects, nav, and the project demos.
import { $, $$, clamp, lerp, prefs, sfx, toast, discover, visitSection, setSectionTotal, check, goTo, isTouch, confetti, say } from './core.js';

/* ---------- Loader: counts real image loading ---------- */
export function initLoader(done) {
  const el = $('#loader'), num = $('#loaderNum'), bones = $$('.loader-spine i');
  const imgs = $$('img').filter(i => i.loading !== 'lazy');
  let loaded = 0, shown = 0;
  const total = Math.max(1, imgs.length + 1);
  const bump = () => loaded++;
  imgs.forEach(i => i.complete ? bump() : (i.addEventListener('load', bump, { once: true }), i.addEventListener('error', bump, { once: true })));
  document.fonts && document.fonts.ready.then(bump); if (!document.fonts) bump();
  const start = performance.now();
  (function tick() {
    const goal = Math.min(100, (loaded / total) * 100, (performance.now() - start) / 9);
    shown = lerp(shown, goal, .18); if (goal >= 100 && shown > 99.2) shown = 100;
    num.textContent = Math.round(shown);
    bones.forEach((b, i) => b.classList.toggle('on', shown / 100 * bones.length > i));
    const timedOut = performance.now() - start > 3500;
    if (shown >= 100 || timedOut || prefs.reduce) { el.classList.add('done'); discover('loader', true); done(); return; }
    requestAnimationFrame(tick);
  })();
}

/* ---------- Cursor: dot, ring, labels, trail ---------- */
export function initCursor() {
  if (isTouch) return;
  const dot = $('#cursorDot'), ring = $('#cursorRing'), lab = $('#cursorLabel');
  const apply = () => document.documentElement.classList.toggle('has-cursor', prefs.cursor);
  apply(); document.addEventListener('pref', e => { if (e.detail.k === 'cursor') apply(); });
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.transform = `translate(${x}px,${y}px)`; }, { passive: true });
  addEventListener('pointerdown', () => ring.classList.add('press'));
  addEventListener('pointerup', () => ring.classList.remove('press'));
  document.addEventListener('pointerover', e => {
    const t = e.target.closest('a, button, [data-cursor], input[type=range], canvas, [data-zoom], .note');
    const word = t && (t.dataset.cursor || (t.matches('[data-zoom]') ? 'Zoom' : t.matches('.note') ? 'Drag' : t.id === 'spine' ? 'Spin' : ''));
    ring.classList.toggle('big', !!t);
    lab.textContent = word || '';
    if (word) discover('cursorLabel', true);
  });
  (function loop() { rx = lerp(rx, x, .18); ry = lerp(ry, y, .18); ring.style.transform = `translate(${rx}px,${ry}px)`; requestAnimationFrame(loop); })();
  discover('cursor', true);

  // sparkle trail (opt-in)
  const c = $('#trail'), g = c.getContext('2d'); let parts = [];
  const size = () => { c.width = innerWidth * devicePixelRatio; c.height = innerHeight * devicePixelRatio; g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); };
  size(); addEventListener('resize', size);
  addEventListener('pointermove', e => { if (!prefs.trail || prefs.reduce) return; for (let i = 0; i < 2; i++) parts.push({ x: e.clientX, y: e.clientY, vx: (Math.random() - .5) * 1.6, vy: (Math.random() - .5) * 1.6 - .4, l: 1, h: Math.random() < .5 ? '#8c1515' : '#e9a23b' }); });
  (function draw() {
    if (parts.length || prefs.trail) { g.clearRect(0, 0, innerWidth, innerHeight); parts = parts.filter(p => (p.l -= .03) > 0); parts.forEach(p => { p.x += p.vx; p.y += p.vy; g.globalAlpha = p.l; g.fillStyle = p.h; g.beginPath(); g.arc(p.x, p.y, 2.4 * p.l + .5, 0, 7); g.fill(); }); }
    requestAnimationFrame(draw);
  })();
}

/* ---------- Magnetic buttons + ripple ---------- */
export function initButtons() {
  if (!isTouch) $$('.magnetic').forEach(b => {
    b.addEventListener('pointermove', e => { if (prefs.reduce) return; const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .25}px,${(e.clientY - r.top - r.height / 2) * .35}px)`; discover('magnetic', true); });
    b.addEventListener('pointerleave', () => b.style.transform = '');
  });
  document.addEventListener('click', e => {
    const b = e.target.closest('.btn'); if (!b) return;
    const r = b.getBoundingClientRect(), s = Math.max(r.width, r.height), sp = document.createElement('span');
    sp.className = 'ripple'; sp.style.cssText = `width:${s}px;height:${s}px;left:${e.clientX - r.left - s / 2}px;top:${e.clientY - r.top - s / 2}px`;
    b.appendChild(sp); setTimeout(() => sp.remove(), 650); sfx('click'); discover('ripple', true);
  });
  $$('a, button').forEach(a => a.addEventListener('pointerenter', () => sfx('hover')));
}

/* ---------- Scroll: progress, nav hide, scrollspy, rail, velocity skew, kinetic, totop ---------- */
export function initScroll() {
  const bar = $('#progressBar'), nav = $('#nav'), totop = $('#totop'), ring = $('#totopRing');
  const sections = $$('main section[id]');
  setSectionTotal(sections.length);
  // rail
  const rail = $('#rail');
  sections.forEach(s => { const a = document.createElement('a'); a.href = '#' + s.id; a.innerHTML = `<span>${s.dataset.title || s.id}</span>`; a.setAttribute('aria-label', s.dataset.title || s.id); rail.appendChild(a); });
  const railLinks = $$('a', rail), navLinks = $$('.nav-links a');
  let lastY = scrollY, vel = 0, skew = 0;
  const medias = $$('.feature .media');
  const kin = $('.kinetic');
  function onScroll() {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? y / max : 0;
    bar.style.transform = `scaleX(${p})`;
    nav.classList.toggle('scrolled', y > 8);
    if (y > lastY + 6 && y > 300) { nav.classList.add('hide'); discover('navHide', true); } else if (y < lastY - 6) nav.classList.remove('hide');
    vel = y - lastY; lastY = y;
    totop.classList.toggle('on', y > 700); ring.style.strokeDashoffset = 106.8 * (1 - p);
    if (kin) { const r = kin.parentElement.getBoundingClientRect(); kin.style.transform = `translateX(${-(innerHeight - r.top) * .35}px)`; if (r.top < innerHeight && r.bottom > 0) discover('kinetic', true); }
    if (p > .02) discover('progress', true);
  }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  (function skewLoop() {
    skew = lerp(skew, clamp(vel * .06, -4, 4), .1); vel *= .85;
    if (!prefs.reduce && Math.abs(skew) > .02) { medias.forEach(m => m.style.transform = `skewY(${skew * .5}deg)`); if (Math.abs(skew) > 1) discover('velocity', true); }
    requestAnimationFrame(skewLoop);
  })();
  $('.marquee').addEventListener('pointerenter', () => discover('marquee'));
  totop.addEventListener('click', () => { scrollTo({ top: 0, behavior: prefs.reduce ? 'auto' : 'smooth' }); discover('totop'); });

  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const id = e.target.id; visitSection(id);
    railLinks.forEach(a => a.classList.toggle('on', a.hash === '#' + id));
    navLinks.forEach(a => a.classList.toggle('active', a.hash === '#' + id));
    if (railLinks.some(a => a.classList.contains('on'))) discover('scrollspy', true);
  }), { rootMargin: '-45% 0px -50% 0px' });
  if (!document.documentElement.classList.contains('journey')) sections.forEach(s => spy.observe(s));
  rail.addEventListener('click', () => discover('rail'));
}

/* ---------- Reveal, split text, counters, svg draw, anchors ---------- */
export function initReveal() {
  // split headings into lines (by words, then grouped by measured line)
  $$('.split').forEach(h => {
    const words = h.innerHTML.split(/(\s+)/);
    h.innerHTML = words.map(w => /^\s+$/.test(w) ? w : `<span class="ln"><span>${w}</span></span>`).join('');
  });
  // anchor links on section headings
  $$('section[id] h2').forEach(h => { const s = h.closest('section'); const a = document.createElement('a'); a.className = 'anchor-link'; a.href = '#' + s.id; a.textContent = '#'; a.setAttribute('aria-label', 'Copy link to this section'); a.addEventListener('click', e => { e.preventDefault(); const url = location.href.split('#')[0] + '#' + s.id; navigator.clipboard?.writeText(url).then(() => toast('Link to <b>' + (s.dataset.title || s.id) + '</b> copied')); history.replaceState(null, '', '#' + s.id); discover('anchors'); }); h.appendChild(a); });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return; const el = e.target; el.classList.add('in'); io.unobserve(el);
    if (el.classList.contains('split')) discover('split', true);
    discover('reveal', true);
    $$('.count', el).forEach(countUp);
    if ($('.draw-svg', el)) discover('svgDraw', true);
  }), { rootMargin: '0px 0px -8% 0px' });
  $$('.reveal, .split, .bento, .wip-grid').forEach(el => io.observe(el));
  // stagger the split words
  $$('.split').forEach(h => $$('.ln > span', h).forEach((s, i) => s.style.transitionDelay = (i * 45) + 'ms'));
}
function countUp(el) {
  const to = +el.dataset.to, t0 = performance.now(), d = prefs.reduce ? 1 : 1400;
  (function step(t) { const k = clamp((t - t0) / d, 0, 1), e = 1 - Math.pow(1 - k, 3); el.textContent = Math.round(to * e); if (k < 1) requestAnimationFrame(step); })(t0);
  discover('counters', true); discover('bento', true);
}

/* ---------- Hero text: scramble, rotator, variable weight, brand hop, parallax ---------- */
export function initHeroText() {
  const h = $('#heroTitle');
  // wrap words for weight hover, preserving <em>
  const html = h.innerHTML;
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  const finalText = tmp.textContent;
  const wrap = (node) => [...node.childNodes].map(n => n.nodeType === 3 ? n.textContent.split(/(\s+)/).map(w => /^\s*$/.test(w) ? w : `<span class="w">${w}</span>`).join('') : `<em><span class="w">${n.textContent}</span></em>`).join('');
  const wrapped = wrap(tmp);
  if (!prefs.reduce) {
    const chars = '!<>-_\\/[]{}=+*^?#ΑΒΓΔΘΛΞΠΣΦΨΩ';
    let frame = 0; const len = finalText.length;
    (function scramble() {
      const revealed = Math.floor(frame * 1.4);
      h.innerHTML = finalText.split('').map((c, i) => i < revealed || c === ' ' ? c : `<span class="scramble-ch">${chars[Math.random() * chars.length | 0]}</span>`).join('');
      frame++;
      if (revealed < len) requestAnimationFrame(scramble); else { h.innerHTML = wrapped; discover('scramble', true); hookWeights(); }
    })();
  } else { h.innerHTML = wrapped; hookWeights(); }
  function hookWeights() { $$('.w', h).forEach(w => w.addEventListener('pointerenter', () => discover('wght'))); }

  const words = ['walked through', 'played', 'built', 'watched as a story', 'drawn from memory', 'spaced out over weeks'];
  const rot = $('#rotWord'); let i = 0;
  setInterval(() => { if (prefs.reduce) return; rot.classList.add('out'); setTimeout(() => { i = (i + 1) % words.length; rot.textContent = words[i]; rot.classList.remove('out'); discover('rotator', true); }, 300); }, 2400);

  const name = $('#brandName'); name.innerHTML = name.textContent.split('').map((c, i) => `<span style="transition-delay:${i * 25}ms">${c === ' ' ? '&nbsp;' : c}</span>`).join('');
  $('.brand').addEventListener('pointerenter', () => discover('brandHop'));

  const stack = $('#heroStack');
  if (!isTouch) addEventListener('pointermove', e => {
    if (prefs.reduce || scrollY > innerHeight) return;
    const nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
    $$('[data-depth]', stack).forEach(el => { const d = +el.dataset.depth; el.style.translate = `${-nx * d}px ${-ny * d}px`; });
    discover('parallax', true);
  }, { passive: true });
}

/* ---------- 3D tilt + glare ---------- */
export function initTilt() {
  if (isTouch) return;
  $$('.tilt, .tiltable').forEach(c => {
    if (c.classList.contains('tilt')) { const g = document.createElement('i'); g.className = 'glare'; c.appendChild(g); }
    c.addEventListener('pointermove', e => {
      if (prefs.reduce) return;
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      c.style.transform = `perspective(900px) rotateX(${(.5 - y) * 10}deg) rotateY(${(x - .5) * 12}deg)`;
      c.style.setProperty('--gx', x * 100 + '%'); c.style.setProperty('--gy', y * 100 + '%');
      discover(c.classList.contains('tiltable') ? 'phoneTilt' : 'tilt', true);
    });
    c.addEventListener('pointerleave', () => c.style.transform = '');
  });
}

/* ---------- Lightbox ---------- */
export function initLightbox() {
  const lb = $('#lightbox'), img = $('#lbImg'), cap = $('#lbCap');
  let list = [], idx = 0;
  const open = (src, alt) => {
    list = $$('[data-zoom]').map(i => ({ src: i.currentSrc || i.src, alt: i.alt }));
    idx = Math.max(0, list.findIndex(l => l.src.endsWith(src.split('/').pop())));
    if (idx < 0 || !list[idx]) { list = [{ src, alt }]; idx = 0; }
    show(); lb.hidden = false; sfx('open'); discover('lightbox'); $('#lbClose').focus();
  };
  const show = () => { img.classList.remove('z'); img.src = list[idx].src; img.alt = list[idx].alt; cap.textContent = list[idx].alt; };
  document.addEventListener('click', e => {
    const z = e.target.closest('[data-zoom]'); if (z) { open(z.currentSrc || z.src, z.alt); return; }
    const zs = e.target.closest('[data-zoom-src]'); if (zs) open(zs.dataset.zoomSrc, zs.textContent);
  });
  const close = () => { lb.hidden = true; sfx('close'); };
  $('#lbClose').onclick = close;
  $('#lbPrev').onclick = () => { idx = (idx - 1 + list.length) % list.length; show(); };
  $('#lbNext').onclick = () => { idx = (idx + 1) % list.length; show(); };
  img.onclick = () => img.classList.toggle('z');
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => { if (lb.hidden) return; if (e.key === 'ArrowLeft') $('#lbPrev').click(); if (e.key === 'ArrowRight') $('#lbNext').click(); });
  return { open };
}

/* ---------- Ward: playable loop + live ECG ---------- */
export function initWard() {
  const steps = [
    ['PHASE 1 · HISTORY', 'Short of breath since this morning. Find out why.'],
    ['PHASE 2 · EXAMINE', 'Use the bedside tools to examine the patient.'],
    ['PHASE 3 · INVESTIGATE', 'Order the tests that would narrow it down.'],
    ['PHASE 4 · PRESCRIBE', 'Decide on a plan, then follow it to the cell.'],
    ['PHASE 5 · WARD ROUND', 'Present the case. The round is graded.']
  ];
  const phase = $('#hudPhase'), t = $('#missionT'), bar = $('#missionBar'), ward = $('#ward');
  let hr = 112, done = 0;
  $$('#wardTools button').forEach(b => b.addEventListener('click', () => {
    const p = +b.dataset.p;
    $$('#wardTools button').forEach(x => x.classList.toggle('on', x === b));
    phase.textContent = steps[p - 1][0]; t.style.opacity = 0; setTimeout(() => { t.textContent = steps[p - 1][1]; t.style.opacity = 1; }, 200);
    bar.style.width = (p / 5 * 100) + '%'; done = Math.max(done, p); hr = Math.max(78, 112 - p * 7);
    sfx(p === 5 ? 'ok' : 'click'); discover('ward');
    ward.classList.remove('grade');
    if (p === 5) { setTimeout(() => ward.classList.add('grade'), 400); check('ward'); setTimeout(() => ward.classList.remove('grade'), 2600); }
  }));
  // ECG
  const c = $('#ecg'), g = c.getContext('2d'), W = c.width, H = c.height; let x = 0, last = H * .6, phaseT = 0;
  const hrEl = $('#hrNum');
  let vis = false; new IntersectionObserver(es => vis = es[0].isIntersecting).observe(c);
  function beat(u) { // u in [0,1) along one cardiac cycle
    if (u < .08) return Math.sin(u / .08 * Math.PI) * -6;               // P
    if (u < .14) return 0;
    if (u < .16) return 8;                                                // Q
    if (u < .19) return -70;                                              // R
    if (u < .22) return 18;                                               // S
    if (u < .34) return 0;
    if (u < .48) return Math.sin((u - .34) / .14 * Math.PI) * -14;       // T
    return 0;
  }
  (function draw() {
    requestAnimationFrame(draw); if (!vis) return;
    for (let s = 0; s < 2; s++) {
      phaseT += 1 / 120;
      g.fillStyle = '#081a20'; g.fillRect(x, 0, 14, H);
      const y = H * .62 + beat((phaseT * hr / 60) % 1);
      g.strokeStyle = '#7ff5c8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, last); g.lineTo(x + 1, y); g.stroke();
      last = y; x = (x + 1) % W;
    }
    hrEl.textContent = 'HR ' + Math.round(hr + Math.sin(performance.now() / 900) * 2);
  })();
  discover('ecg', true);
}

/* ---------- Map hotspots ---------- */
export function initHotspots() {
  const box = $('#mapShot'); let tip = null;
  $$('.hs', box).forEach(h => h.addEventListener('click', e => {
    e.stopPropagation(); tip?.remove();
    tip = document.createElement('div'); tip.className = 'hs-tip'; tip.textContent = h.dataset.tip;
    tip.style.left = h.style.left; tip.style.top = `calc(${h.style.top} + 18px)`;
    box.appendChild(tip); sfx('pop'); discover('hotspots'); say(h.dataset.tip);
  }));
  document.addEventListener('click', () => { tip?.remove(); tip = null; });
}

/* ---------- Videos: play in view; reel pauses to ask ---------- */
export function initVideos() {
  const vids = $$('video');
  const io = new IntersectionObserver(es => es.forEach(e => { const v = e.target; if (e.isIntersecting && !prefs.reduce && !v.dataset.hold) { v.play().catch(() => {}); discover('inview', true); } else v.pause(); }), { threshold: .35 });
  vids.forEach(v => io.observe(v));
  const reel = $('#reel video'), q = $('#reelQ'); let asked = false;
  reel.addEventListener('timeupdate', () => {
    if (asked || reel.currentTime < 2.2) return;
    asked = true; reel.pause(); reel.dataset.hold = '1'; q.hidden = false; sfx('open');
  });
  $$('button', q).forEach(b => b.addEventListener('click', () => {
    const ok = !!b.dataset.ok; b.classList.add(ok ? 'ok' : 'no'); sfx(ok ? 'ok' : 'no');
    if (ok) { discover('reel'); check('reel'); setTimeout(() => { q.hidden = true; delete reel.dataset.hold; reel.play().catch(() => {}); setTimeout(() => asked = false, 8000); }, 700); }
  }));
}

/* ---------- Story / biology wipe ---------- */
export function initWipe() {
  const w = $('#wipe'), r = $('#wipeRange');
  const set = v => w.style.setProperty('--x', v + '%');
  r.addEventListener('input', () => { set(r.value); discover('wipe'); });
  // idle sweep until touched
  let touched = false; r.addEventListener('pointerdown', () => touched = true);
  let t0 = performance.now(); let vis = false; new IntersectionObserver(es => vis = es[0].isIntersecting).observe(w);
  (function sweep(t) { if (!touched && vis && !prefs.reduce) { const v = 50 + Math.sin((t - t0) / 1400) * 30; set(v); r.value = v; } if (!touched) requestAnimationFrame(sweep); })(t0);
}

/* ---------- Sync demo ---------- */
export function initSync() {
  const btn = $('#syncBtn'), meter = $('#syncMeter'), pending = $('.sync .row.pending');
  btn.addEventListener('click', () => {
    let p = 0; btn.disabled = true; meter.style.width = '0%';
    const iv = setInterval(() => { p += 4 + Math.random() * 9; meter.style.width = Math.min(100, p) + '%'; if (p >= 100) { clearInterval(iv); pending.classList.remove('pending'); pending.querySelector('em').textContent = 'synced'; $$('.sync .row').forEach((r, i) => setTimeout(() => { r.classList.add('flash-ok'); setTimeout(() => r.classList.remove('flash-ok'), 600); }, i * 90)); btn.textContent = 'All synced'; sfx('ok'); discover('sync'); toast('<b>4 decks</b> synced into Anki'); } }, 90);
  });
}

/* ---------- Gallery ring ---------- */
export function initRing() {
  const ring = $('#ring'), stage = $('#ringStage');
  const shots = [
    ['assets/notochord/originals-reef.webp', 'Originals 3D: the reef'], ['assets/notochord/biochem-map.webp', 'Biochem Block 3 Map'], ['assets/notochord/body-tour-marrow.webp', 'Body tour: bone marrow'],
    ['assets/notochord/greek.webp', 'Notochord Homer'], ['assets/notochord/originals-library.webp', 'Originals library'], ['assets/notochord/originals-biology.webp', 'Originals: the biology'],
    ['assets/notochord/body-tour-physiology.webp', 'Physiology body tour'], ['assets/notochord/body-tour-neuro.webp', 'Neuro body tour']
  ];
  const n = shots.length, R = innerWidth < 760 ? 300 : 430;
  shots.forEach(([src, alt], i) => { const f = document.createElement('figure'); f.style.transform = `rotateY(${i * 360 / n}deg) translateZ(${R}px)`; f.innerHTML = `<img src="${src}" alt="${alt}" loading="lazy" data-zoom><figcaption>${alt}</figcaption>`; ring.appendChild(f); });
  let a = 0, v = 0, drag = false, lx = 0, moved = 0;
  stage.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; moved = 0; });
  addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx; v = dx * .25; a += v; lx = e.clientX; moved += Math.abs(dx); if (moved > 10) discover('ring'); });
  addEventListener('pointerup', () => drag = false);
  stage.addEventListener('click', e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); } }, true);
  stage.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') { v = -6; discover('ring'); } if (e.key === 'ArrowRight') { v = 6; discover('ring'); } });
  let vis = false; new IntersectionObserver(es => vis = es[0].isIntersecting).observe(stage);
  (function spin() { requestAnimationFrame(spin); if (!vis) return; if (!drag) { v *= .95; a += v + (prefs.reduce ? 0 : .08); } ring.style.transform = `translateZ(-${R}px) rotateY(${a}deg)`; })();
}

/* ---------- Sticky notes board ---------- */
export function initBoard() {
  const board = $('#board');
  $$('.note', board).forEach(n => {
    let sx, sy, ox, oy;
    n.addEventListener('pointerdown', e => { n.setPointerCapture(e.pointerId); n.classList.add('drag'); sx = e.clientX; sy = e.clientY; ox = n.offsetLeft; oy = n.offsetTop; sfx('pop'); });
    n.addEventListener('pointermove', e => { if (!n.classList.contains('drag')) return; const bw = board.clientWidth - n.offsetWidth, bh = board.clientHeight - n.offsetHeight; n.style.left = clamp(ox + e.clientX - sx, 0, bw) + 'px'; n.style.top = clamp(oy + e.clientY - sy, 0, bh) + 'px'; n.style.setProperty('--r', ((e.clientX - sx) * .05) + 'deg'); discover('board'); });
    n.addEventListener('pointerup', () => { n.classList.remove('drag'); n.style.setProperty('--r', ((Math.random() - .5) * 8) + 'deg'); });
  });
  // stacking process cards: index offsets
  $$('.sc').forEach((c, i) => c.style.setProperty('--i', i));
  const st = $('.stack-cards');
  new IntersectionObserver(es => { if (es[0].isIntersecting) discover('stack', true); }, { threshold: .4 }).observe(st);
}

/* ---------- Timeline path draws on scroll ---------- */
export function initTimeline() {
  const path = $('#tlPath'), tl = $('#timeline'), items = $$('.tl', tl);
  path.setAttribute('pathLength', '1');
  document.addEventListener('scroll', () => {
    const r = tl.getBoundingClientRect(), k = clamp((innerHeight * .75 - r.top) / r.height, 0, 1);
    path.style.strokeDashoffset = 1 - k;
    items.forEach(it => { const ir = it.getBoundingClientRect(); it.classList.toggle('lit', ir.top < innerHeight * .75); });
    if (k > .3) discover('timeline', true);
  }, { passive: true, capture: true });
}

/* ---------- Spotlight + gradient mesh ---------- */
export function initAmbience() {
  const spot = $('#spot');
  spot.addEventListener('pointermove', e => { const r = spot.getBoundingClientRect(); spot.style.setProperty('--sx', (e.clientX - r.left) + 'px'); spot.style.setProperty('--sy', (e.clientY - r.top) + 'px'); spot.style.setProperty('--so', 1); discover('spotlight', true); });
  spot.addEventListener('pointerleave', () => spot.style.setProperty('--so', 0));

  const c = $('#mesh'), g = c.getContext('2d'); let vis = false; new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) discover('mesh', true); }).observe(c);
  const blobs = [['#8c1515', .2, .3], ['#e9a23b', .8, .4], ['#1f5fa8', .5, .8], ['#e0524f', .3, .9]];
  (function draw(t) {
    requestAnimationFrame(draw); if (!vis) return;
    const w = c.width = c.clientWidth / 2, h = c.height = c.clientHeight / 2; g.clearRect(0, 0, w, h);
    blobs.forEach(([col, bx, by], i) => { const x = (bx + Math.sin(t / 3000 + i) * .15) * w, y = (by + Math.cos(t / 3700 + i * 2) * .15) * h, r = Math.max(w, h) * .45; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col + '55'); gr.addColorStop(1, col + '00'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  })(0);

  // clock + ticker
  const clock = $('#clock');
  const tick = () => { clock.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', timeZone: 'America/Los_Angeles' }).format(new Date()); };
  tick(); setInterval(tick, 1000); discover('clock', true);
  const items = ['a unified learning engine', 'Clinical Descent in Unreal Engine 5', 'a Physiology Block 3 Shorts series', 'Notochord Homer', 'Notochord Biostats'];
  let i = 0; const nb = $('#nowBuilding');
  setInterval(() => { nb.style.opacity = 0; setTimeout(() => { i = (i + 1) % items.length; nb.textContent = items[i]; nb.style.opacity = 1; discover('ticker', true); }, 300); }, 3200);
}

/* ---------- Mobile menu ---------- */
export function initMenu() {
  const b = $('#burgerBtn'), m = $('#menu');
  const set = open => { b.setAttribute('aria-expanded', open); m.classList.toggle('open', open); m.setAttribute('aria-hidden', !open); if (open) discover('menu'); };
  b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
  $$('a', m).forEach(a => a.addEventListener('click', () => set(false)));
}

/* ---------- Tab title + favicon ---------- */
export function initTab(getPct) {
  const title = document.title;
  document.addEventListener('visibilitychange', () => { if (document.hidden) document.title = 'Come back: spaced review is due ✦'; else { document.title = title; discover('tabTitle', true); } });
  const link = $('#favicon'), c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  return pct => {
    g.clearRect(0, 0, 64, 64); g.fillStyle = '#8c1515'; g.beginPath(); g.roundRect ? g.roundRect(0, 0, 64, 64, 16) : g.rect(0, 0, 64, 64); g.fill();
    g.strokeStyle = '#ffffff44'; g.lineWidth = 6; g.beginPath(); g.arc(32, 32, 24, 0, 7); g.stroke();
    g.strokeStyle = '#fff'; g.beginPath(); g.arc(32, 32, 24, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct / 100); g.stroke();
    g.fillStyle = '#fff'; g.font = '700 26px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('K', 32, 34);
    link.href = c.toDataURL(); if (pct > 0) discover('favicon', true);
  };
}

export function deepLinkFlash() {
  if (location.hash && location.hash.length > 1) setTimeout(() => { goTo(location.hash); discover('deepFlash', true); }, 900);
  addEventListener('hashchange', () => discover('deepFlash', true));
}

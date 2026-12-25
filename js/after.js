// Everything around the holographic tour: the transitions between views, the organ-system
// modalities, the full catalog, the influences, and the parallax on the full portfolio.
// The tour and its body are not touched from here; this module only listens and adds.
import { transit, reveal } from './transit.js';
import { MODALITY, mountDemo } from './demos.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ORDER = ['brain', 'senses', 'heart', 'lungs', 'liver', 'gut', 'blood', 'muscle', 'cells', 'whole'];
const BEYOND = ['engine', 'data', 'design', 'humanities'];
const GLYPH = { '3d': '◈', video: '▶', story: '✦', map: '⌖', tutor: '◎', qbank: '?', brief: '✎', framework: '▦', guide: '≡', system: '⇄', talk: '◉' };
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let atlas = null;
const loadAtlas = () => atlas ? Promise.resolve(atlas) : fetch('assets/atlas.json').then(r => r.json()).then(a => (atlas = a)).catch(() => null);

/* ---------- arriving from the other view: lift the cover ---------- */
export function arrive() {
  let style = null; try { style = sessionStorage.getItem('kw-arrive'); sessionStorage.removeItem('kw-arrive'); } catch (e) {}
  if (style) reveal(style, { text: '' }); else root.classList.remove('arriving');
}
/** Switch between the tour and the full portfolio behind a full-screen transition. */
export function switchMode(m, setStore, e) {
  const style = m === 'classic' ? 'mitosis' : 'iris';
  const go = () => { setStore(m); try { sessionStorage.setItem('kw-arrive', style); } catch (e) {} location.hash = ''; scrollTo(0, 0); location.reload(); return new Promise(() => {}); };
  transit(style, { x: e?.clientX ?? innerWidth / 2, y: e?.clientY ?? innerHeight / 2, text: m === 'classic' ? 'THE FULL PORTFOLIO' : 'THE HOLOGRAPHIC TOUR', dur: 1.5, mid: go });
}

/* ---------- film mode: the Body of work gets each system's signature modality ---------- */
export function initFilmExtras() {
  let stop = null;
  document.addEventListener('atlas-render', e => {
    const { id, panel } = e.detail; if (stop) { stop(); stop = null; }
    const m = MODALITY[id]; if (!m || !panel) return;
    const box = document.createElement('div'); box.className = 'ha-spot';
    box.innerHTML = `<span class="k">Signature modality</span><b>${esc(m.name)}</b><canvas></canvas><p>${esc(m.how)}</p>`;
    const after = panel.querySelector(':scope > p'); (after || panel.firstChild).after(box);
    stop = mountDemo(box.querySelector('canvas'), id);
  });
}

/* ---------- classic mode: the full portfolio ---------- */
export async function initClassicExtras() {
  await loadAtlas();
  buildSystems(); buildCatalog(); ghosts(); parallax(); sectionEntrances(); velocity();
}

function itemsOf(id) { return atlas ? atlas.items.filter(i => i.sys === id || i.beyond === id) : []; }
function nameOf(id) { const all = atlas ? [...atlas.systems, ...atlas.beyond] : []; return (all.find(x => x.id === id) || {}).name || id; }
function kindName(k) { return atlas ? (atlas.kinds.find(x => x.id === k) || {}).name || k : k; }

/* Ten systems and four more, each a panel in a pinned horizontal run with layered parallax. */
function buildSystems() {
  const track = $('#sysTrack'); if (!track) return;
  const ids = [...ORDER, ...BEYOND];
  track.innerHTML = ids.map((id, n) => {
    const m = MODALITY[id], items = itemsOf(id), kinds = {}; items.forEach(i => kinds[i.kind] = (kinds[i.kind] || 0) + 1);
    const chips = Object.entries(kinds).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, c]) => `<span>${GLYPH[k] || '·'} ${c} ${esc(kindName(k).split(',')[0].toLowerCase())}</span>`).join('');
    return `<article class="sys-panel" data-id="${id}">
      <div class="sys-ghost" data-px="-.35" aria-hidden="true">${esc(nameOf(id).split(',')[0])}</div>
      <div class="sys-copy" data-px=".06">
        <span class="sys-n">${String(n + 1).padStart(2, '0')} / ${ids.length} · ${ORDER.includes(id) ? 'On the body' : 'Beyond the body'}</span>
        <h3>${esc(nameOf(id))}</h3>
        <p class="sys-mod">${esc(m.name)}</p>
        <p class="sys-how">${esc(m.how)}</p>
        <div class="sys-chips">${chips}</div>
        <button class="btn magnetic sys-go" data-id="${id}">Browse all ${items.length} ${items.length === 1 ? 'piece' : 'pieces'} <span class="arr">→</span></button>
      </div>
      <figure class="sys-stage" data-px="-.05"><canvas aria-label="${esc(m.name)}, a live preview drawn in code" role="img"></canvas>
        <figcaption data-px=".25"><i></i>LIVE PREVIEW · DRAWN IN CODE, NO COURSE CONTENT</figcaption></figure>
    </article>`;
  }).join('');
  $$('.sys-panel', track).forEach(p => mountDemo($('canvas', p), p.dataset.id));
  track.addEventListener('click', e => { const b = e.target.closest('.sys-go'); if (!b) return; filterCatalog(b.dataset.id); transit('scan', { text: nameOf(b.dataset.id).toUpperCase(), dur: 1.2, mid: () => $('#catalog').scrollIntoView({ behavior: 'instant', block: 'start' }) }); });
  const pin = $('#sysPin'), bar = $('#sysBar'), dots = $('#sysDots');
  dots.innerHTML = ids.map((id, i) => `<button data-i="${i}" aria-label="${esc(nameOf(id))}"></button>`).join('');
  dots.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const r = pin.getBoundingClientRect(), total = pin.offsetHeight - innerHeight; scrollTo({ top: scrollY + r.top + total * (+b.dataset.i / (ids.length - 1)), behavior: 'smooth' }); });
  const horizontal = () => innerWidth > 900 && !reduce;
  const size = () => { pin.style.height = horizontal() ? (ids.length * 82 + 40) + 'vh' : ''; root.classList.toggle('sys-h', horizontal()); };
  size(); addEventListener('resize', size);
  let cur = 0;
  const tick = () => {
    requestAnimationFrame(tick); if (!horizontal()) { track.style.transform = ''; return; }
    const r = pin.getBoundingClientRect(), total = pin.offsetHeight - innerHeight, p = Math.min(1, Math.max(0, -r.top / total));
    cur += (p - cur) * .12; const max = track.scrollWidth - innerWidth;
    track.style.transform = `translate3d(${-cur * max}px,0,0)`; bar.style.transform = `scaleX(${cur})`;
    const active = Math.round(cur * (ids.length - 1)); $$('button', dots).forEach((d, i) => d.classList.toggle('on', i === active));
    // layered parallax: each layer drifts by its own factor relative to the panel's offset from centre
    $$('.sys-panel', track).forEach(pn => { const b = pn.getBoundingClientRect(), off = (b.left + b.width / 2 - innerWidth / 2) / innerWidth;
      $$('[data-px]', pn).forEach(el => { el.style.transform = `translate3d(${off * +el.dataset.px * innerWidth * .5}px,0,0)`; });
      pn.style.setProperty('--focus', Math.max(0, 1 - Math.abs(off) * 1.6).toFixed(3)); });
  };
  tick();
}

/* Every piece of work, filterable by system, by kind and by words, re-laid out with FLIP. */
let catState = { sys: 'all', kind: 'all', q: '', all: false };
function buildCatalog() {
  const grid = $('#catGrid'); if (!grid || !atlas) return;
  const ids = [...ORDER, ...BEYOND];
  $('#catSys').innerHTML = `<button data-s="all" class="on">All <b>${atlas.items.length}</b></button>` + ids.map(id => `<button data-s="${id}">${esc(nameOf(id).split(',')[0])} <b>${itemsOf(id).length}</b></button>`).join('');
  const kinds = [...new Set(atlas.items.map(i => i.kind))];
  $('#catKind').innerHTML = `<button data-k="all" class="on">Every kind</button>` + kinds.map(k => `<button data-k="${k}">${GLYPH[k] || '·'} ${esc(kindName(k).split(',')[0])}</button>`).join('');
  grid.innerHTML = atlas.items.map((it, i) => { const sys = it.sys || it.beyond; return `<article class="cat-card" data-i="${i}" data-s="${sys}" data-k="${it.kind}" data-t="${esc(it.t.toLowerCase())}"><span class="gl">${GLYPH[it.kind] || '·'}</span><div><b>${esc(it.t)}</b><small>${esc(nameOf(sys).split(',')[0])} · ${esc(kindName(it.kind).split(',')[0])}${it.type ? ' · ' + esc(it.type) : ''}</small></div></article>`; }).join('');
  $('#catSys').addEventListener('click', e => { const b = e.target.closest('button'); if (b) filterCatalog(b.dataset.s); });
  $('#catKind').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; catState.kind = b.dataset.k; $$('#catKind button').forEach(x => x.classList.toggle('on', x === b)); applyCatalog(); });
  $('#catQ').addEventListener('input', e => { catState.q = e.target.value.trim().toLowerCase(); applyCatalog(); });
  $('#catMore').addEventListener('click', () => { catState.all = true; applyCatalog(); });
  applyCatalog(true);
}
function filterCatalog(id) { catState.sys = id; catState.all = id !== 'all'; $$('#catSys button').forEach(x => x.classList.toggle('on', x.dataset.s === id)); applyCatalog(); }
function applyCatalog(first) {
  const cards = $$('.cat-card'); const before = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
  let shown = 0, match = 0;
  cards.forEach(c => { const ok = (catState.sys === 'all' || c.dataset.s === catState.sys) && (catState.kind === 'all' || c.dataset.k === catState.kind) && (!catState.q || c.dataset.t.includes(catState.q));
    if (ok) match++; const vis = ok && (catState.all || shown < 48); if (vis) shown++; c.hidden = !vis; });
  $('#catCount').textContent = `${match} ${match === 1 ? 'piece' : 'pieces'}`;
  $('#catMore').hidden = shown >= match; $('#catMore').textContent = `Show all ${match}`;
  if (first || reduce) return;
  cards.forEach(c => { if (c.hidden) return; const a = before.get(c), b = c.getBoundingClientRect();
    if (!a.width) { c.animate([{ opacity: 0, transform: 'translateY(18px) scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.2,1)', delay: Math.random() * 120 }); return; }
    const dx = a.left - b.left, dy = a.top - b.top; if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.2,1)' }); });
}

/* A giant outlined title behind every section, drifting slower than the page. */
function ghosts() {
  $$('main > .section[data-title]').forEach(s => { if ($('.ghost', s)) return; const g = document.createElement('div'); g.className = 'ghost'; g.setAttribute('aria-hidden', 'true'); g.dataset.speed = '-.28'; g.textContent = s.dataset.title; s.prepend(g); });
  $$('.section-head').forEach(h => { if (!h.dataset.speed) { h.dataset.speed = '.05'; h.dataset.max = '28'; h.dataset.wide = '1'; } });
  const hc = $('.hero-copy'), hs = $('#heroStack'); if (hc) { hc.dataset.speed = '.18'; hc.dataset.max = '90'; hc.dataset.wide = '1'; } if (hs) { hs.dataset.speed = '-.1'; hs.dataset.max = '70'; hs.dataset.wide = '1'; }
}
/* Scroll parallax for anything with data-speed: the further from centre, the more it drifts. */
function parallax() {
  if (reduce) return; let els = $$('[data-speed]');
  const tick = () => { requestAnimationFrame(tick); const vh = innerHeight;
    const wide = innerWidth > 900;
    for (const el of els) { if (el.dataset.wide && !wide) { el.style.translate = ''; continue; } const r = el.parentElement.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) continue;
      const off = (Math.min(r.top + vh * .5, r.top + r.height / 2) - vh / 2), m = +(el.dataset.max || 9999), y = Math.max(-m, Math.min(m, off * +el.dataset.speed)); el.style.translate = `0 ${y.toFixed(1)}px`; } };
  tick(); addEventListener('resize', () => { els = $$('[data-speed]'); });
}
/* Each section arrives with a scan line and its heading decrypting into place. */
function sectionEntrances() {
  const chars = '▲◆◈▦≡⌖01ΛΣΩ';
  const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const s = e.target; io.unobserve(s); s.classList.add('entered');
    const eb = $('.eyebrow', s); if (eb && !reduce) { const final = eb.textContent; let f = 0; const id = setInterval(() => { f++; eb.textContent = final.split('').map((c, i) => i < f * 1.5 || c === ' ' ? c : chars[(i + f) % chars.length]).join(''); if (f * 1.5 >= final.length) { clearInterval(id); eb.textContent = final; } }, 28); } }), { threshold: .18 });
  $$('main > .section').forEach(s => io.observe(s));
}
/* Scroll velocity bends the ghosts and the marquee a little, like inertia. */
function velocity() {
  if (reduce) return; let last = scrollY, v = 0;
  const tick = () => { requestAnimationFrame(tick); const d = scrollY - last; last = scrollY; v += (d - v) * .15; root.style.setProperty('--vel', Math.max(-1, Math.min(1, v / 40)).toFixed(3)); };
  tick();
}

/* Influence cards light up under the pointer. */
addEventListener('pointermove', e => { const a = e.target.closest && e.target.closest('.inf'); if (!a) return; const r = a.getBoundingClientRect(); a.style.setProperty('--mx', (e.clientX - r.left) + 'px'); a.style.setProperty('--my', (e.clientY - r.top) + 'px'); });

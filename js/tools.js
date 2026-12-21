// Power tools: theme, sound, settings, palette, terminal, tour, reviewer, X-ray, shortcuts, easter eggs.
import { $, $$, prefs, setPref, sfx, toast, discover, discovered, goTo, confetti, ambient, store, say, masteryPct } from './core.js';
import { FEATURES } from './features.js';

const overlays = ['palette', 'terminal', 'help', 'settings', 'reviewer', 'lightbox'];
let lastFocus = null;
function open(id) { lastFocus = document.activeElement; $('#' + id).hidden = false; sfx('open'); }
function close(id) { const el = $('#' + id); if (el.hidden) return; el.hidden = true; sfx('close'); lastFocus?.focus?.(); }
function closeAll() { overlays.forEach(close); }
overlays.forEach(id => { const el = $('#' + id); el && el.addEventListener('click', e => { if (e.target === el) close(id); }); });

/* ---------- Theme with circular reveal ---------- */
export function toggleTheme(e) {
  const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  const apply = () => { document.documentElement.setAttribute('data-theme', next); store.set('theme', next); try { localStorage.setItem('kw-theme', next); } catch (er) {} $('meta[name=theme-color]').content = next === 'dark' ? '#14110f' : '#f6f2ea'; document.dispatchEvent(new Event('themechange')); };
  const b = $('#themeBtn').getBoundingClientRect(); const x = e?.clientX || b.left + b.width / 2, y = e?.clientY || b.top + b.height / 2;
  if (document.startViewTransition && !prefs.reduce) {
    const t = document.startViewTransition(apply);
    t.ready.then(() => { const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)); document.documentElement.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 650, easing: 'cubic-bezier(.7,0,.2,1)', pseudoElement: '::view-transition-new(root)' }); }).catch(() => {});
  } else apply();
  sfx('click'); discover('theme'); discover('themeMemory', true);
}

/* ---------- Sound ---------- */
export function toggleSound() {
  setPref('sound', !prefs.sound); $('#soundBtn').setAttribute('aria-pressed', prefs.sound);
  if (prefs.sound) { sfx('ok'); toast('Sound <b>on</b>. Every click sounds a little different.'); discover('sound'); } else toast('Sound off');
  ambient(prefs.ambient);
}

/* ---------- Settings ---------- */
function applyPrefs() {
  const h = document.documentElement;
  h.classList.toggle('reduce', prefs.reduce); h.classList.toggle('no-grain', !prefs.grain);
  h.classList.toggle('contrast', prefs.contrast); h.classList.toggle('readable', prefs.readable);
  h.style.fontSize = prefs.font + '%';
}
export function initSettings() {
  const map = { setMotion: 'reduce', setCursor: 'cursor', setTrail: 'trail', setGrain: 'grain', setContrast: 'contrast', setReadable: 'readable', setAmbient: 'ambient' };
  const feat = { reduce: 'reduce', trail: 'trail', contrast: 'contrast', readable: 'readable', ambient: 'ambient' };
  Object.entries(map).forEach(([id, k]) => { const el = $('#' + id); el.checked = prefs[k]; el.addEventListener('change', () => { setPref(k, el.checked); applyPrefs(); sfx('click'); if (feat[k]) discover(feat[k]); if (k === 'ambient') { ambient(el.checked); if (el.checked && !prefs.sound) toast('Turn sound on to hear it'); } }); });
  $('#fontUp').onclick = () => { setPref('font', Math.min(130, prefs.font + 10)); applyPrefs(); discover('readable'); };
  $('#fontDown').onclick = () => { setPref('font', Math.max(80, prefs.font - 10)); applyPrefs(); discover('readable'); };
  $('#settingsBtn').onclick = () => { open('settings'); discover('settings'); $('#setMotion').focus(); };
  $('#setClose').onclick = () => close('settings');
  const mt = $('#modeToggle'); if (mt) { mt.textContent = 'Watch the portfolio as a film'; mt.onclick = () => { store.set('mode', 'film'); location.hash = ''; location.reload(); }; }
  applyPrefs();
  $('#soundBtn').setAttribute('aria-pressed', prefs.sound);
  $('#soundBtn').onclick = toggleSound;
  $('#themeBtn').onclick = toggleTheme;
}

/* ---------- Reviewer summary + print ---------- */
export function openReviewer() { open('reviewer'); discover('reviewer'); $('#revClose').focus(); }
export function initReviewer() {
  $('#reviewerBtn').onclick = openReviewer;
  $('#revClose').onclick = () => close('reviewer');
  $('#revPrint').onclick = () => { document.documentElement.classList.add('print-summary'); discover('pdf'); setTimeout(() => print(), 50); };
  addEventListener('afterprint', () => document.documentElement.classList.remove('print-summary'));
}

/* ---------- Share ---------- */
export function initShare() {
  $('#shareBtn').onclick = async () => {
    const data = { title: document.title, text: 'Kevin Wang, learning design portfolio', url: location.href.split('#')[0] };
    discover('share');
    if (navigator.share) { try { await navigator.share(data); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(data.url); toast('Link <b>copied</b>'); } catch (e) { toast(data.url); }
  };
}

/* ---------- Narrated tour ---------- */
const STOPS = [
  ['#hero', 'Hi, I\'m Kevin. This portfolio argues one idea: every kind of knowledge deserves its own way to be taught.'],
  ['#engine', 'The engine has five layers. The real course goes in, a lens is chosen for each concept, then come retrieval, structure and feedback.'],
  ['#chooser', 'The lens follows the knowledge, not a learning style. Spatial ideas get 3D, processes get play, mechanisms get stories.'],
  ['#morph', 'Here is one idea through four lenses: a map, a story film, a build-style Short, and a recall card.'],
  ['#try', 'This page practices what it preaches, so you can test yourself right here. Your score can only go up.'],
  ['#game', 'The work starts with a 3D clinical ward game, where each lecture becomes a patient.'],
  ['#films', 'Fifteen story films let a scan line wipe between a familiar plot and the biology underneath.'],
  ['#tours', 'In the 3D body tours, every lecture is a stop in one body.'],
  ['#path', 'Next, I am merging hundreds of these tools into one engine, with course packs any teacher can fill.'],
  ['#contact', 'Thanks for listening. Press the question mark key any time to see what else this page can do.']
];
let tourI = -1, tourOn = false, tourPaused = false, tourTimer = null;
function tourShow() {
  $$('.tour-focus').forEach(e => e.classList.remove('tour-focus'));
  if (tourI >= STOPS.length) return endTour();
  const [sel, text] = STOPS[tourI], el = $(sel);
  goTo(el, false); el.classList.add('tour-focus');
  $('#tourCap').textContent = text; $('#tourProg').style.width = ((tourI + 1) / STOPS.length * 100) + '%';
  speechSynthesis?.cancel?.(); clearTimeout(tourTimer);
  const advance = () => { if (tourOn && !tourPaused) { tourI++; tourShow(); } };
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance(text); u.rate = 1.02; u.pitch = 1;
    const v = speechSynthesis.getVoices().find(v => /en-US/.test(v.lang) && /Natural|Google|Samantha|Alex/.test(v.name)) || speechSynthesis.getVoices().find(v => /^en/.test(v.lang)); if (v) u.voice = v;
    let ended = false; u.onend = () => { ended = true; tourTimer = setTimeout(advance, 700); };
    speechSynthesis.speak(u);
    tourTimer = setTimeout(() => { if (!ended) advance(); }, text.split(' ').length * 420 + 2500);
  } else tourTimer = setTimeout(advance, text.split(' ').length * 380 + 1500);
  discover('captions', true);
}
export function startTour() { tourOn = true; tourPaused = false; tourI = 0; $('#tourbar').hidden = false; $('#tourPlay').innerHTML = '&#10073;&#10073;'; discover('tour'); tourShow(); }
function endTour() { tourOn = false; speechSynthesis?.cancel?.(); clearTimeout(tourTimer); $('#tourbar').hidden = true; $$('.tour-focus').forEach(e => e.classList.remove('tour-focus')); }
function pauseTour() { if (!tourOn) return startTour(); tourPaused = !tourPaused; $('#tourPlay').innerHTML = tourPaused ? '&#9654;' : '&#10073;&#10073;'; if (tourPaused) { speechSynthesis?.pause?.(); clearTimeout(tourTimer); } else { speechSynthesis?.resume?.(); tourShow(); } }
export function initTour() {
  $('#tourBtn').onclick = startTour; $('#tourStop').onclick = endTour; $('#tourPlay').onclick = pauseTour;
  $('#tourNext').onclick = () => { tourI++; tourShow(); };
  speechSynthesis?.getVoices?.();
}

/* ---------- X-ray + Under the hood ---------- */
let xray = false;
export function toggleXray() {
  xray = !xray; document.documentElement.classList.toggle('xray', xray);
  $('#xrayBtn').textContent = xray ? 'Turn off X-ray' : 'Turn on X-ray';
  $$('.xray-tag').forEach(t => t.remove()); $$('[data-x]').forEach(e => e.removeAttribute('data-x'));
  if (xray) { placeXray(); toast('X-ray on. Every labeled box is a feature from the list.'); discover('xray'); }
  sfx('click');
}
function placeXray() {
  $$('.xray-tag').forEach(t => t.remove()); $$('[data-x]').forEach(e => e.removeAttribute('data-x'));
  if (!xray) return;
  {
    const stack = new Map();
    FEATURES.forEach(([id, name], i) => {
      const sel = FEATURES[i][4]; if (!sel) return;
      const el = $(sel); if (!el || !el.getClientRects().length) return;
      const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return; el.setAttribute('data-x', '');
      const k = Math.round(r.top + scrollY) + ':' + Math.round(r.left); const n = stack.get(k) || 0; stack.set(k, n + 1);
      const t = document.createElement('span'); t.className = 'xray-tag'; t.textContent = `${String(i + 1).padStart(2, '0')} ${name.length > 34 ? name.slice(0, 33) + '…' : name}`;
      t.style.position = 'fixed'; t.style.left = Math.max(4, Math.min(innerWidth - 220, r.left)) + 'px'; t.style.top = Math.max(70, r.top + 4 + n * 20) + 'px';
      document.body.appendChild(t);
    });
  }
}
let xrT = null; const xrLater = () => { if (!xray) return; clearTimeout(xrT); xrT = setTimeout(placeXray, 120); };
document.addEventListener('scroll', xrLater, { capture: true, passive: true }); document.addEventListener('station', xrLater);
export function renderHood() {
  const list = $('#hoodList'), q = ($('#hoodSearch').value || '').toLowerCase(), f = discovered();
  list.innerHTML = FEATURES.map(([id, name, insp, idea, sel, go], i) => {
    const hay = (name + insp + idea).toLowerCase(); if (q && !hay.includes(q)) return '';
    return `<li class="${f.has(id) ? 'found' : ''}" value="${i + 1}"><b>${name}</b>${go ? `<button data-go="${go}">try it</button>` : ''}<span class="meta">Inspired by <i>${insp}</i> · ${idea}</span></li>`;
  }).join('');
  $('#hoodCount').textContent = `You've found ${[...f].filter(id => FEATURES.some(x => x[0] === id)).length} of ${FEATURES.length}`;
}
export function initHood(run) {
  renderHood();
  $('#hoodSearch').addEventListener('input', renderHood);
  $('#xrayBtn').onclick = toggleXray;
  $('#hoodList').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) run(b.dataset.go); });
  addEventListener('resize', xrLater);
}

/* ---------- Command palette with fuzzy search ---------- */
function fuzzy(q, s) {
  if (!q) return { score: 1, html: s };
  const at = s.toLowerCase().indexOf(q.toLowerCase());
  if (at >= 0) return { score: 1000 - at, html: s.slice(0, at) + '<mark>' + s.slice(at, at + q.length) + '</mark>' + s.slice(at + q.length) };
  let qi = 0, html = '', score = 0, run = 0; const ql = q.toLowerCase();
  for (const ch of s) { if (qi < ql.length && ch.toLowerCase() === ql[qi]) { html += `<mark>${ch}</mark>`; qi++; run++; score += 1 + run; } else { html += ch; run = 0; } }
  return qi === ql.length ? { score, html } : null;
}
export function initPalette(run) {
  const items = [
    ...$$('main section[id]').filter(s => !s.id.startsWith('stop-')).map(s => ({ t: s.dataset.title || s.id, k: 'section', go: '#' + s.id, alt: s.id })),
    ...$$('.feature[id]').map(f => ({ t: $('h3', f).textContent, k: 'project', go: '#' + f.id, alt: f.id + ' ' + ($('.num', f)?.textContent || '') })),
    { t: 'Take the narrated tour', k: 'action', go: 'tour' }, { t: 'Reviewer summary', k: 'action', go: 'reviewer' },
    { t: 'Toggle dark mode', k: 'action', go: 'theme' }, { t: 'Toggle sound', k: 'action', go: 'sound' },
    { t: 'X-ray mode', k: 'action', go: 'xray' }, { t: 'Open terminal', k: 'action', go: 'terminal' },
    { t: 'Settings', k: 'action', go: 'settings' }, { t: 'Keyboard shortcuts', k: 'action', go: 'help' },
    { t: 'Save summary as PDF', k: 'action', go: 'pdf' }, { t: 'Share this portfolio', k: 'action', go: 'share' },
    { t: 'Back to top', k: 'action', go: '#top' }, { t: 'GitHub profile', k: 'link', go: 'https://github.com/Kwang316' }
  ];
  const inp = $('#palInput'), ul = $('#palList'); let shown = [], sel = 0;
  function render() {
    shown = items.map(it => ({ it, m: fuzzy(inp.value, it.t) || (it.alt && fuzzy(inp.value, it.alt) ? { score: 500, html: it.t } : null) })).filter(x => x.m).sort((a, b) => b.m.score - a.m.score);
    sel = Math.min(sel, shown.length - 1); if (sel < 0) sel = 0;
    ul.innerHTML = shown.map((x, i) => `<li role="option" class="${i === sel ? 'sel' : ''}" data-i="${i}"><span>${x.m.html}</span><small>${x.it.k}</small></li>`).join('') || '<li>No matches</li>';
    if (inp.value) discover('fuzzy');
  }
  const go = i => { const x = shown[i]; if (!x) return; close('palette'); run(x.it.go); };
  inp.addEventListener('input', () => { sel = 0; render(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { sel = Math.min(shown.length - 1, sel + 1); render(); e.preventDefault(); }
    if (e.key === 'ArrowUp') { sel = Math.max(0, sel - 1); render(); e.preventDefault(); }
    if (e.key === 'Enter') go(sel);
  });
  ul.addEventListener('click', e => { const li = e.target.closest('li[data-i]'); if (li) go(+li.dataset.i); });
  const show = () => { open('palette'); inp.value = ''; sel = 0; render(); inp.focus(); discover('palette'); };
  $('#paletteBtn').onclick = show;
  return show;
}

/* ---------- Terminal ---------- */
export function initTerminal(run) {
  const out = $('#termOut'), inp = $('#termInput'); const hist = []; let hi = 0;
  const print = (html, cls = '') => { out.insertAdjacentHTML('beforeend', `<div class="${cls}">${html}</div>`); out.scrollTop = out.scrollHeight; };
  const files = {
    'vision.txt': 'Every kind of knowledge deserves its own way to be taught.\nOne engine, many lenses: input, encoding lenses, retrieval, structure, feedback.',
    'about.txt': 'Kevin Wang. Master of Medical Science, Touro University California.\nB.S. Neurobiology, Physiology & Behavior, UC Davis. California EMT.\nMakes with JavaScript, Three.js, Python, Unreal Engine, Blender.',
    'principles.txt': '1. Start from the real target\n2. Reduce to first principles\n3. Pick the lens per concept\n4. Test it on a real learner'
  };
  const projects = $$('.feature[id]').map((f, i) => [i + 1, f.id, $('h3', f).textContent]);
  const cmds = {
    help: () => print('<span class="g">commands</span>  about  vision  projects  open &lt;n&gt;  lenses  ls  cat &lt;file&gt;\n          quiz  tour  theme  sound  xray  reviewer  whoami  date  history  clear  exit', ''),
    about: () => cmds.cat(['about.txt']), vision: () => cmds.cat(['vision.txt']),
    ls: () => print(Object.keys(files).join('   ') + '   projects/', 'g'),
    cat: ([f]) => files[f] ? print(files[f]) : print(`cat: ${f || ''}: no such file`, 'c'),
    projects: () => print(projects.map(([n, , t]) => `  ${n}  ${t}`).join('\n') + '\n<span class="m">type "open 3" to jump to one</span>'),
    open: ([n]) => { const p = projects.find(x => String(x[0]) === n || x[1] === n); if (!p) return print('open: which one? try "projects"', 'c'); print(`opening ${p[2]}...`, 'g'); setTimeout(() => { close('terminal'); run('#' + p[1]); }, 400); },
    lenses: () => print('spatial     → 3D body tours, cell maps\nprocedural  → a clinical game, worked walkthroughs\ncausal      → build-style Shorts, story films\nperceptual  → image occlusion\nfactual     → spaced retrieval in Anki'),
    quiz: () => { close('terminal'); run('#quiz'); }, tour: () => { close('terminal'); run('tour'); },
    theme: () => run('theme'), sound: () => run('sound'), xray: () => { close('terminal'); run('xray'); }, reviewer: () => { close('terminal'); run('reviewer'); },
    whoami: () => print('a visitor with ' + masteryPct() + '% mastery of this page'),
    date: () => print(new Date().toString()),
    history: () => print(hist.map((h, i) => `  ${i + 1}  ${h}`).join('\n')),
    clear: () => out.innerHTML = '', exit: () => close('terminal'),
    sudo: (a) => a.join(' ') === 'hire kevin' ? (print('[sudo] permission granted. Routing you to the contact section...', 'g'), setTimeout(() => { close('terminal'); run('#contact'); confetti(); }, 700)) : print('sudo: nice try', 'c'),
    echo: (a) => print(a.join(' ')), notochord: () => run('secret')
  };
  inp.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      const line = inp.value.trim(); inp.value = ''; if (!line) return;
      hist.push(line); hi = hist.length; print(`<span class="g">&gt;</span> ${line.replace(/</g, '&lt;')}`);
      const [c, ...a] = line.split(/\s+/); (cmds[c.toLowerCase()] || (() => print(`command not found: ${c}. type "help"`, 'c')))(a);
      sfx('type'); discover('terminal');
    } else if (e.key === 'ArrowUp') { hi = Math.max(0, hi - 1); inp.value = hist[hi] || ''; discover('termHistory'); e.preventDefault(); }
    else if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); inp.value = hist[hi] || ''; e.preventDefault(); }
    else if (e.key === 'Tab') { e.preventDefault(); const v = inp.value; const all = [...Object.keys(cmds), ...Object.keys(files).map(f => 'cat ' + f)]; const m = all.filter(c => c.startsWith(v)); if (m.length === 1) inp.value = m[0] + ' '; else if (m.length) print(m.join('  '), 'm'); discover('termHistory'); }
    else if (e.key === 'Escape') close('terminal');
  });
  const show = () => { open('terminal'); if (!out.innerHTML) print('Notochord shell 1.0. Type <span class="g">help</span> to see commands.', 'm'); inp.focus(); discover('terminal'); };
  $('#termBtn').onclick = show; $('#termClose').onclick = () => close('terminal');
  $('#terminal').addEventListener('click', e => { if (e.target.closest('.term-box')) inp.focus(); });
  return show;
}

/* ---------- Keyboard shortcuts + easter eggs ---------- */
export function initKeys(run, showPalette, showTerm) {
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kbuf = [], tbuf = '';
  document.addEventListener('keydown', e => {
    const typing = e.target.matches('input, textarea, [contenteditable]');
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); showPalette(); return; }
    if (e.key === 'Escape') { closeAll(); return; }
    kbuf = [...kbuf, e.key].slice(-10); if (kbuf.join() === KONAMI.join()) run('konami');
    if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
    tbuf = (tbuf + e.key.toLowerCase()).slice(-9); if (tbuf === 'notochord') run('secret');
    const anyOpen = overlays.some(id => !$('#' + id).hidden); if (anyOpen) return;
    const secs = $$('main section[id]');
    const curIdx = () => { let best = 0; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .4) best = i; }); return best; };
    const k = e.key;
    if (document.documentElement.classList.contains('film')) { if (k === 's') run('sound'); return; }
    if (k === 'j' || k === 'k') { const i = Math.max(0, Math.min(secs.length - 1, curIdx() + (k === 'j' ? 1 : -1))); goTo(secs[i], false); discover('shortcuts'); }
    else if (/^[1-9]$/.test(k)) { const s = secs[+k - 1]; if (s) { goTo(s, false); discover('shortcuts'); } }
    else if (k === '?') { open('help'); discover('help'); }
    else if (k === '`' || k === '~') { e.preventDefault(); showTerm(); }
    else if (k === 't') run('theme'); else if (k === 's') run('sound'); else if (k === 'x') run('xray');
    else if (k === 'p') run('tourToggle'); else if (k === 'r') run('reviewer');
  });
  console.log('%cHi, developer. 👋', 'font: 700 20px Georgia; color: #8c1515');
  console.log('%cThis page is hand-built with Three.js and vanilla JavaScript, no framework. Press ` on the page for a terminal, or Ctrl K for the command palette.', 'font: 13px Inter, sans-serif');
  discover('console', true);
}
export { closeAll, open, close, pauseTour };

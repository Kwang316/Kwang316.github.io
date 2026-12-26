// Entry point: wires every module together.
import { $, prefs, toast, discover, onDiscover, onMastery, goTo, confetti, sfx, ambient, discovered, isTouch, store } from './core.js';
import { FEATURES } from './features.js';
import * as UI from './ui.js';
import * as L from './learn.js';
import * as T from './tools.js';
import * as A from './after.js';
import { initTrailer } from './trailer.js';

const safe = (name, fn) => { try { fn(); } catch (e) { console.warn('[' + name + ']', e); } };

// One dispatcher for every "go" action: palette, terminal, hood list, shortcuts
let showPalette = () => {}, showTerm = () => {};
function run(go) {
  if (!go) return;
  if (go.startsWith('http')) { open(go, '_blank', 'noopener'); return; }
  if (go.startsWith('#')) { goTo(go); return; }
  switch (go) {
    case 'theme': T.toggleTheme(); break;
    case 'sound': T.toggleSound(); break;
    case 'xray': T.toggleXray(); goTo('#hero', false); break;
    case 'tour': T.startTour(); break;
    case 'tourToggle': T.pauseTour(); break;
    case 'reviewer': T.openReviewer(); break;
    case 'pdf': T.openReviewer(); $('#revPrint').click(); break;
    case 'share': $('#shareBtn').click(); break;
    case 'settings': $('#settingsBtn').click(); break;
    case 'help': T.open('help'); discover('help'); break;
    case 'palette': showPalette(); break;
    case 'terminal': showTerm(); break;
    case 'reload': location.reload(); break;
    case 'classic': $('#modeToggle').click(); break;
    case 'konami':
      document.dispatchEvent(new Event('spine-dance')); confetti(); sfx('ok'); goTo('#hero', false);
      toast('<b>↑↑↓↓←→←→BA</b> The spine is dancing.'); discover('konami'); break;
    case 'secret':
      document.body.classList.remove('notochord-glow'); void document.body.offsetWidth; document.body.classList.add('notochord-glow');
      document.dispatchEvent(new Event('spine-dance'));
      toast('<b>Notochord.</b> Your lecture. ∞ ways to study.'); discover('secret'); break;
    case 'konami-hint': break;
  }
}

// Discovery → toasts, hood list, milestones
let toastQ = [], toastBusy = false;
function flushToasts() { if (toastBusy || !toastQ.length) return; toastBusy = true; toast(toastQ.shift(), 2200); setTimeout(() => { toastBusy = false; flushToasts(); }, 1200); }
onDiscover((id, quiet) => {
  if (FILM) return;
  const i = FEATURES.findIndex(f => f[0] === id); if (i < 0) return;
  safe('hood', T.renderHood);
  const n = [...discovered()].filter(x => FEATURES.some(f => f[0] === x)).length;
  if (!quiet) { toastQ.push(`✦ Found <b>${n}</b> of ${FEATURES.length}: ${FEATURES[i][1]}`); flushToasts(); }
  const milestone = { 10: 'Curious', 25: 'Explorer', 50: 'Power user', 75: 'Completionist', [FEATURES.length]: 'You found everything' }[n];
  if (milestone) { toastQ.push(`🏅 Achievement: <b>${milestone}</b>`); flushToasts(); discover('achievements', true); if (n >= 50) confetti(); }
});

const setFavicon = UI.initTab();
onMastery(p => {
  $('#masteryPct').textContent = p; $('#masteryRing').style.strokeDashoffset = 94.2 * (1 - p / 100);
  setFavicon(p); discover('mastery', true);
  if (p === 100) { toast('🏅 <b>100% mastery</b> of this page. Thank you for exploring.'); confetti(); }
});

// Boot: journey mode restructures the page first, so every feature binds to the final layout
function filmWanted() {
  const m = store.get('mode', null); if (m === 'classic') return false;
  if (prefs.reduce) return false;
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; }
}
const FILM = filmWanted();
const setModeNow = m => { store.set('mode', m); location.hash = ''; scrollTo(0, 0); location.reload(); };
let lastPointer = null; addEventListener('pointerdown', e => { lastPointer = e; window.__lastPointer = e; }, true);
const setMode = m => { try { A.switchMode(m, v => store.set('mode', v), lastPointer); } catch (e) { setModeNow(m); } };
safe('arrive', A.arrive);
if (FILM) document.documentElement.classList.add('film');
safe('modeBtn', () => { const b = document.createElement('button'); b.className = 'icon-btn mode-btn'; b.id = 'classicBtn'; b.textContent = FILM ? 'Full portfolio' : 'Watch the film'; b.title = FILM ? 'Read everything on a classic page' : 'Watch the portfolio as a cinematic tour'; b.onclick = () => { discover('classic'); setMode(FILM ? 'classic' : 'film'); }; $('.nav-tools').prepend(b); });
document.addEventListener('film-classic', () => setMode('classic'));
safe('reveal', UI.initReveal);
safe('heroText', UI.initHeroText);
safe('settings', T.initSettings);
safe('cursor', UI.initCursor);
safe('buttons', UI.initButtons);
safe('scroll', UI.initScroll);
safe('tilt', UI.initTilt);
safe('lightbox', UI.initLightbox);
safe('ward', UI.initWard);
safe('hotspots', UI.initHotspots);
safe('videos', UI.initVideos);
safe('trailer', initTrailer);
safe('wipe', UI.initWipe);
safe('sync', UI.initSync);
safe('ring', UI.initRing);
safe('board', UI.initBoard);
safe('timeline', UI.initTimeline);
safe('ambience', UI.initAmbience);
safe('menu', UI.initMenu);
safe('engine', L.initEngine);
safe('chooser', L.initChooser);
safe('morph', L.initMorph);
safe('recall', L.initRecall);
safe('quiz', L.initQuiz);
safe('cards', L.initCards);
safe('filters', L.initFilters);
safe('pad', L.initPad);
safe('graph', L.initGraph);
safe('reviewer', T.initReviewer);
safe('share', T.initShare);
safe('tour', T.initTour);
safe('palette', () => { showPalette = T.initPalette(run); });
safe('terminal', () => { showTerm = T.initTerminal(run); });
safe('keys', () => T.initKeys(run, () => showPalette(), () => showTerm()));
safe('hood', () => T.initHood(run));
safe('stat', () => { const s = $('.bento .wide b'); if (s) s.dataset.to = FEATURES.length; const h = $('#hood h2 .ln:first-child > span'); });
safe('deeplink', UI.deepLinkFlash);
discover('skip', true);
ambient(prefs.ambient);

// 3D last, after the loader, so first paint is fast
UI.initLoader(() => {
  if (FILM) { safe('filmExtras', A.initFilmExtras); import('./holo.js').then(F => F.initHolo()).then(ok => { if (ok === false) setModeNow('classic'); }).catch(e => { console.warn('film unavailable', e); }); }
  else A.initClassicExtras().catch(e => console.warn('extras', e));
  import('./scene.js').then(S => { if (!FILM) safe('spine', S.initSpine); safe('cell', S.initCell); }).catch(e => console.warn('3D unavailable', e));
});

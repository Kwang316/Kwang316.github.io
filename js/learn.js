// The learning tools: engine, lens picker, morph, recall, quiz, spaced cards, filters, draw pad, graph.
import { $, $$, clamp, prefs, sfx, toast, discover, check, store, confetti, goTo, isTouch, say } from './core.js';

/* ---------- Engine layers ---------- */
export function initEngine() {
  const more = $('#layerMore');
  $$('.layer').forEach(l => l.addEventListener('click', () => {
    $$('.layer').forEach(x => x.classList.toggle('on', x === l));
    more.textContent = l.dataset.more; sfx('pop'); discover('layers');
  }));
  new IntersectionObserver(es => { if (es[0].isIntersecting) discover('engine', true); }, { threshold: .5 }).observe($('#engine'));
}

/* ---------- Lens picker ---------- */
const LENSES = {
  spatial: ['3D body tours and maps drawn inside the cell', 'Spatial knowledge is about where things are and how they connect, so the learner should move through it.', '#tours', 'See the 3D tours'],
  procedural: ['A clinical game and worked walkthroughs', 'A procedure is a chain of decisions. You learn it by making the decisions and getting feedback.', '#game', 'See Clinical Descent'],
  causal: ['Build-style Shorts and story films', 'To explain why a system is built a certain way, show the problem first, then the part that solves it.', '#shorts', 'See the Shorts'],
  perceptual: ['Image occlusion on the original lecture images', 'Recognizing a structure in a real image takes practice on the real images, with labels hidden.', '#map', 'See the map'],
  factual: ['Spaced retrieval in the learner\'s own Anki', 'Details last for years only when they are retrieved again and again, spaced further apart each time.', '#sync', 'See Notochord Sync']
};
export function initChooser() {
  const out = $('#chooserA'), rows = $$('.lens-row[data-kind]');
  function pick(kind, user) {
    const [big, why, href, cta] = LENSES[kind];
    $$('#chooser [role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.kind === kind));
    out.classList.remove('swap'); void out.offsetWidth; out.classList.add('swap');
    out.innerHTML = `<span class="eyebrow">The lens</span><div class="big">${big}</div><p class="why">${why}</p><a class="link" href="${href}">${cta} &rarr;</a>`;
    rows.forEach(r => r.classList.toggle('hl', r.dataset.kind === kind));
    if (user) { sfx('pop'); discover('chooser'); discover('lensHL'); check('chooser'); }
  }
  $$('#chooser [role=tab]').forEach(b => b.addEventListener('click', () => pick(b.dataset.kind, true)));
  pick('spatial', false);
}

/* ---------- Morph: one idea, four lenses ---------- */
export function initMorph() {
  const tabs = $$('#morph [role=tab]'), panes = $$('.morph-pane');
  tabs.forEach(t => t.addEventListener('click', () => {
    tabs.forEach(x => x.setAttribute('aria-selected', x === t));
    panes.forEach(p => { const on = p.dataset.i === t.dataset.i; p.classList.toggle('on', on); const v = $('video', p); if (v) on ? v.play().catch(() => {}) : v.pause(); });
    sfx('click'); discover('morph');
  }));
  const card = $('#miniCard');
  const flip = () => { card.classList.toggle('flipped'); sfx('pop'); discover('miniCard'); };
  card.addEventListener('click', flip); card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
}

/* ---------- Free recall ---------- */
const IDEAS = [
  ['The format should follow the kind of knowledge', ['format', 'follow', 'kind of knowledge', 'type of knowledge', 'match', 'fit', 'depend', 'concept']],
  ['Five kinds: spatial, procedural, causal, perceptual, factual', ['spatial', 'procedur', 'causal', 'perceptual', 'factual']],
  ['One engine with many lenses', ['engine', 'unif', 'merge', 'one tool', 'platform', 'lens']],
  ['Not "learning styles"', ['learning style', 'styles']],
  ['Retrieval: free recall first, then questions', ['recall', 'retriev', 'question', 'quiz', 'test']],
  ['Spaced review and mastery per concept', ['space', 'spacing', 'review', 'mastery', 'anki', 'repetition']],
  ['Starts from the real course objectives', ['objective', 'lecture', 'slide', 'exam', 'course']],
  ['Personalize the story, examples and art', ['story', 'art', 'personal', 'example', 'world']]
];
export function initRecall() {
  const list = $('#recallIdeas'), best = new Set(store.get('recall', []));
  const render = (reveal) => {
    list.innerHTML = IDEAS.map(([t], i) => `<li class="${best.has(i) ? 'hit' : reveal ? 'reveal-miss' : ''}">${best.has(i) || reveal ? t : 'Key idea ' + (i + 1)}</li>`).join('');
    $('#recallScore').textContent = `${best.size} of ${IDEAS.length} ideas recalled` + (best.size ? ' · your best so far' : '');
  };
  render(false);
  $('#recallCheck').addEventListener('click', () => {
    const txt = $('#recallText').value.toLowerCase();
    if (txt.trim().length < 3) { toast('Type anything you remember first. Even a word helps.'); return; }
    const before = best.size;
    IDEAS.forEach(([, keys], i) => { if (keys.some(k => txt.includes(k))) best.add(i); });
    store.set('recall', [...best]); render(true);
    const gained = best.size - before;
    sfx(gained ? 'ok' : 'click'); say(`${best.size} of ${IDEAS.length} ideas recalled`);
    toast(gained ? `You brought back <b>${gained}</b> new idea${gained > 1 ? 's' : ''}` : 'The missed ideas are shown now. Try again later; spacing helps.');
    discover('recall'); check('recall');
  });
}

/* ---------- Retrieval check: score only rises; 3 tries then it teaches through another lens ---------- */
const QS = [
  { q: 'In my engine, what decides which lens a concept gets?', o: ['The kind of knowledge the concept is', 'The learner\'s preferred learning style', 'The order of the lectures', 'Whichever is quickest to build'], a: 0,
    why: 'The lens follows the knowledge: spatial ideas go to 3D, processes to play, mechanisms to build-style stories, details to spaced recall.',
    lens: 'Picture it as a table instead: <b>Spatial</b> → 3D tour · <b>Procedural</b> → game · <b>Causal</b> → Shorts and films · <b>Perceptual</b> → image occlusion · <b>Factual</b> → Anki.' },
  { q: 'What does my tutor do after three wrong tries?', o: ['Lowers your score so you try harder', 'Teaches the answer and brings it back later', 'Skips the question for good', 'Locks the next stop until you pass'], a: 1,
    why: 'The tutor never lowers a score. After three tries it teaches the answer, then brings it back later for another try.',
    lens: 'As a story: a good coach doesn\'t bench you for missing a shot. They show you the form, then pass you the ball again tomorrow.' },
  { q: 'When does the reel version of a Biochem Short ask its question?', o: ['Only at the end of the episode', 'Before the video starts', 'At the exact moment the answer is taught', 'In a separate quiz the next day'], a: 2,
    why: 'The reel pauses at the moment an idea lands and asks the official block question, so retrieval happens while the idea is fresh.',
    lens: 'See it instead of reading it: scroll to the first phone in the Shorts project. It pauses itself a couple of seconds in and asks.' }
];
export function initQuiz() {
  const body = $('#quizBody'), prog = $('#quizProg'), pips = $('#quizPips');
  const state = QS.map(() => ({ tries: 0, done: false, ok: false }));
  let cur = 0, score = 0;
  function renderPips() { pips.innerHTML = state.map((s, i) => `<i class="${s.ok ? 'ok' : i === cur ? 'cur' : ''}"></i>`).join(''); prog.textContent = `Score ${score} of ${QS.length} · it only goes up`; }
  function show() {
    const Q = QS[cur], S = state[cur];
    body.innerHTML = `<div class="qq">${Q.q}</div>` + Q.o.map((o, i) => `<button class="opt" data-i="${i}">${o}</button>`).join('');
    $$('.opt', body).forEach(b => b.addEventListener('click', () => answer(+b.dataset.i, b)));
    renderPips();
  }
  function answer(i, btn) {
    const Q = QS[cur], S = state[cur]; if (S.done) return;
    S.tries++;
    if (i === Q.a) {
      btn.classList.add('ok'); S.done = true; S.ok = S.tries <= 3; score += 1; sfx('ok');
      body.insertAdjacentHTML('beforeend', `<div class="why">${Q.why}</div>`); next();
      discover('quiz');
    } else {
      btn.classList.add('no'); btn.disabled = true; sfx('no');
      if (S.tries === 1) { body.insertAdjacentHTML('beforeend', `<div class="why"><b>Not quite.</b> ${Q.lens}</div>`); discover('relens'); }
      if (S.tries >= 3) {
        S.done = true; const right = $$('.opt', body)[Q.a]; right.classList.add('ok');
        body.insertAdjacentHTML('beforeend', `<div class="why"><b>Here's the answer.</b> ${Q.why} It will come back later.</div>`);
        discover('noLower'); QS.push(Q); state.push({ tries: 0, done: false, ok: false }); next();
      } else if (S.tries === 2) discover('noLower');
    }
    renderPips();
  }
  function next() {
    const btn = document.createElement('button'); btn.className = 'btn sm'; btn.style.marginTop = '6px';
    const last = cur === QS.length - 1; btn.textContent = last ? 'Finish' : 'Next question'; body.appendChild(btn);
    btn.addEventListener('click', () => {
      if (last) { body.innerHTML = `<div class="qq">Done. ${score} correct, and nothing was taken away along the way.</div><p class="small muted">That rule is the one my tutors follow: effort is never punished.</p>`; renderPips(); const r = $('#quiz').getBoundingClientRect(); confetti(r.left + r.width / 2, r.top + 60); discover('confetti', true); check('quiz'); return; }
      cur++; show();
    });
  }
  show();
}

/* ---------- Spaced flashcards (SM-2 style) ---------- */
const CARDS = [
  ['What is the testing effect?', 'Retrieving something from memory strengthens it more than rereading it does.'],
  ['Why space reviews apart?', 'A little forgetting between reviews makes each retrieval harder, and harder retrieval lasts longer.'],
  ['What is dual coding?', 'Pairing words with a matching picture or diagram, so the idea is stored two ways.'],
  ['What is a worked example?', 'A fully solved problem, studied step by step before you solve one on your own.'],
  ['What does "the lens follows the knowledge" mean?', 'Pick the format (3D, game, story, spaced recall) by what the concept is, not by a learner\'s supposed style.']
];
function fmt(min) { if (min < 60) return Math.round(min) + 'm'; if (min < 1440) return Math.round(min / 60) + 'h'; return Math.round(min / 1440) + 'd'; }
export function initCards() {
  let sched = store.get('cards', CARDS.map(() => ({ ease: 2.5, ivl: 0, due: 0, reps: 0 })));
  const flash = $('#flash'), front = $('#fFront'), back = $('#fBack'), grades = $('#grades'), meta = $('#flashMeta');
  let cur = -1, rated = 0;
  const preview = (s) => { const base = Math.max(1, s.ivl); return [1, s.reps ? base * 1.2 * 1440 : 10, s.reps ? base * s.ease * 1440 : 1440, s.reps ? base * s.ease * 1.3 * 1440 : 4 * 1440]; };
  function nextCard(force) {
    const now = Date.now();
    const due = sched.map((s, i) => [s.due, i]).filter(([d]) => force || d <= now).sort((a, b) => a[0] - b[0]);
    flash.classList.remove('show'); grades.hidden = true;
    if (!due.length) {
      const soon = Math.min(...sched.map(s => s.due));
      cur = -1; front.innerHTML = `All caught up.<br><small class="muted">Next card due in ${fmt((soon - now) / 60000)}.</small>`; back.textContent = '';
      meta.innerHTML = 'Your schedule is saved in this browser. <button class="btn sm" id="practice">Practice anyway</button>';
      $('#practice').onclick = () => nextCard(true); return;
    }
    cur = due[0][1]; front.textContent = CARDS[cur][0]; back.textContent = CARDS[cur][1];
    meta.textContent = `${due.length} card${due.length > 1 ? 's' : ''} due. Space or click to reveal.`;
  }
  function reveal() { if (cur < 0 || flash.classList.contains('show')) return; flash.classList.add('show'); grades.hidden = false; sfx('pop'); const p = preview(sched[cur]); $$('#grades small').forEach((s, i) => s.textContent = fmt(p[i])); }
  function rate(g) {
    const s = sched[cur], now = Date.now(); const p = preview(s);
    if (g === 0) { s.reps = 0; s.ease = Math.max(1.3, s.ease - .2); s.ivl = 0; }
    else { s.reps++; s.ease = clamp(s.ease + [0, -.15, 0, .15][g], 1.3, 3); s.ivl = p[g] / 1440; }
    s.due = now + p[g] * 60000; store.set('cards', sched); rated++; sfx(g ? 'ok' : 'no');
    discover('flash'); if (rated >= 2) discover('persist', true); if (rated >= 3) check('cards');
    nextCard(false);
  }
  flash.addEventListener('click', reveal);
  flash.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); reveal(); } });
  $$('#grades button').forEach(b => b.addEventListener('click', () => rate(+b.dataset.g)));
  nextCard(false);
}

/* ---------- Filters + index hover preview ---------- */
export function initFilters() {
  const btns = $$('.filters button'), items = $$('#indexList li'), feats = $$('.feature[data-lens]');
  btns.forEach(b => b.addEventListener('click', () => {
    const f = b.dataset.f; btns.forEach(x => x.classList.toggle('on', x === b));
    items.forEach(i => i.classList.toggle('off', f !== 'all' && i.dataset.lens !== f));
    feats.forEach(i => i.classList.toggle('dim', f !== 'all' && i.dataset.lens !== f));
    sfx('click'); discover('filters');
  }));
  if (isTouch) return;
  const pv = $('#hoverPreview'), img = $('img', pv);
  $$('#indexList a').forEach(a => {
    a.addEventListener('pointerenter', () => { if (!a.dataset.img) return; img.src = a.dataset.img; pv.classList.add('on'); discover('indexPreview'); });
    a.addEventListener('pointerleave', () => pv.classList.remove('on'));
    a.addEventListener('pointermove', e => { pv.style.transform = `translate(${e.clientX + 24}px, ${e.clientY - 80}px)`; });
  });
}

/* ---------- Draw pad ---------- */
export function initPad() {
  const c = $('#padCanvas'), g = c.getContext('2d'), img = $('#padImg');
  let strokes = [], cur = null, color = '#8c1515', size = 4;
  const ink = () => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
  function fit() { const r = c.getBoundingClientRect(); c.width = r.width * devicePixelRatio; c.height = r.height * devicePixelRatio; redraw(); }
  function redraw() {
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const W = c.width, H = c.height;
    strokes.forEach(s => { g.strokeStyle = s.c === 'ink' ? ink() : s.c; g.lineWidth = s.w * devicePixelRatio; g.lineCap = g.lineJoin = 'round'; g.beginPath(); s.p.forEach(([x, y], i) => i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)); g.stroke(); });
  }
  new ResizeObserver(fit).observe(c);
  const pt = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  c.addEventListener('pointerdown', e => { c.setPointerCapture(e.pointerId); cur = { c: color, w: size, p: [pt(e)] }; strokes.push(cur); });
  c.addEventListener('pointermove', e => { if (!cur) return; cur.p.push(pt(e)); redraw(); });
  c.addEventListener('pointerup', () => { if (cur && cur.p.length > 2) { discover('draw'); if (strokes.length > 3) check('draw'); } cur = null; });
  $$('.sw').forEach(s => s.addEventListener('click', () => { $$('.sw').forEach(x => x.classList.toggle('on', x === s)); color = s.dataset.c; discover('undo'); }));
  $('#penSize').addEventListener('input', e => size = +e.target.value);
  $('#padUndo').addEventListener('click', () => { strokes.pop(); redraw(); discover('undo'); });
  $('#padClear').addEventListener('click', () => { strokes = []; redraw(); });
  $('#padReveal').addEventListener('input', e => { img.style.opacity = e.target.value / 100; discover('overlay'); });
  document.addEventListener('themechange', redraw);
}

/* ---------- Knowledge graph ---------- */
export function initGraph() {
  const c = $('#graphCanvas'), g = c.getContext('2d');
  const K = ['Spatial', 'Procedural', 'Causal', 'Perceptual', 'Factual'];
  const L = ['3D body tour', 'Cell map', 'Clinical game', 'Worked walkthrough', 'Build-style Short', 'Story film', 'Image occlusion', 'Spaced retrieval', 'Free recall'];
  const P = ['Clinical Descent', 'Biochem Map', 'Biochem Shorts', 'Originals 3D', 'Body tours', 'Notochord Sync', 'Notochord Greek', 'Notochord Biostats'];
  const nodes = [...K.map(n => ({ n, t: 1 })), ...L.map(n => ({ n, t: 2 })), ...P.map(n => ({ n, t: 3 }))];
  const id = n => nodes.findIndex(x => x.n === n);
  const E = [['Spatial', '3D body tour'], ['Spatial', 'Cell map'], ['Procedural', 'Clinical game'], ['Procedural', 'Worked walkthrough'], ['Causal', 'Build-style Short'], ['Causal', 'Story film'], ['Perceptual', 'Image occlusion'], ['Factual', 'Spaced retrieval'], ['Factual', 'Free recall'],
    ['Clinical game', 'Clinical Descent'], ['Cell map', 'Biochem Map'], ['Free recall', 'Biochem Map'], ['Build-style Short', 'Biochem Shorts'], ['Story film', 'Originals 3D'], ['3D body tour', 'Body tours'], ['Free recall', 'Body tours'], ['Spaced retrieval', 'Notochord Sync'],
    ['Free recall', 'Notochord Greek'], ['Spaced retrieval', 'Notochord Greek'], ['Worked walkthrough', 'Notochord Biostats'], ['Build-style Short', 'Notochord Biostats']].map(([a, b]) => [id(a), id(b)]);
  let W = 0, H = 0;
  function fit() { const r = c.getBoundingClientRect(); W = r.width; H = r.height; c.width = W * devicePixelRatio; c.height = H * devicePixelRatio; g.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
  new ResizeObserver(fit).observe(c); fit();
  nodes.forEach((n, i) => { n.x = W / 2 + (n.t - 2) * W * .28 + (Math.random() - .5) * 60; n.y = H / 2 + (Math.random() - .5) * H * .6; n.vx = n.vy = 0; });
  let drag = null, hover = null, vis = false;
  new IntersectionObserver(es => vis = es[0].isIntersecting).observe(c);
  const at = e => { const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; return nodes.find(n => (n.x - x) ** 2 + (n.y - y) ** 2 < 18 ** 2); };
  c.addEventListener('pointerdown', e => { drag = at(e); if (drag) { c.setPointerCapture(e.pointerId); sfx('pop'); } });
  c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); if (drag) { drag.x = e.clientX - r.left; drag.y = e.clientY - r.top; drag.vx = drag.vy = 0; discover('graph'); } const h = at(e); if (h !== hover) { hover = h; if (h) discover('graphHover'); } c.style.cursor = h ? 'grab' : ''; });
  c.addEventListener('pointerup', () => drag = null);
  c.addEventListener('pointerleave', () => hover = null);
  const col = { 1: '#8c1515', 2: '#e9a23b', 3: '#1f5fa8' };
  (function step() {
    requestAnimationFrame(step); if (!vis) return;
    const still = prefs.reduce;
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j]; let dx = a.x - b.x, dy = a.y - b.y, d2 = dx * dx + dy * dy + .01; const f = 5200 / d2; const d = Math.sqrt(d2);
      a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f;
    }
    E.forEach(([i, j]) => { const a = nodes[i], b = nodes[j]; const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - 105) * .01; a.vx += dx / d * f; a.vy += dy / d * f; b.vx -= dx / d * f; b.vy -= dy / d * f; });
    nodes.forEach(n => { n.vx += (W / 2 + (n.t - 2) * W * .3 - n.x) * .006; n.vy += (H / 2 - n.y) * .005; if (n !== drag) { n.x += n.vx * (still ? .3 : 1); n.y += n.vy * (still ? .3 : 1); } n.vx *= .82; n.vy *= .82; n.x = clamp(n.x, 30, W - 30); n.y = clamp(n.y, 24, H - 40); });
    const nb = new Set(); if (hover) { const hi = nodes.indexOf(hover); nb.add(hi); E.forEach(([i, j]) => { if (i === hi) nb.add(j); if (j === hi) nb.add(i); }); }
    const cs = getComputedStyle(document.documentElement), ink = cs.getPropertyValue('--ink').trim(), line = cs.getPropertyValue('--line').trim(), muted = cs.getPropertyValue('--muted').trim();
    g.clearRect(0, 0, W, H);
    E.forEach(([i, j]) => { const a = nodes[i], b = nodes[j], on = hover && nb.has(i) && nb.has(j); g.strokeStyle = on ? col[1] : line; g.lineWidth = on ? 2.2 : 1.2; g.beginPath(); g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.stroke(); });
    nodes.forEach((n, i) => {
      const dim = hover && !nb.has(i); g.globalAlpha = dim ? .25 : 1;
      g.fillStyle = col[n.t]; g.beginPath(); g.arc(n.x, n.y, n.t === 1 ? 11 : n.t === 2 ? 8 : 9, 0, 7); g.fill();
      g.fillStyle = n.t === 1 ? ink : muted; g.font = `${n.t === 1 ? 600 : 500} ${n.t === 1 ? 14 : 12.5}px Inter, system-ui, sans-serif`; g.textAlign = 'center'; g.fillText(n.n, n.x, n.y + (n.t === 1 ? 28 : 24));
      g.globalAlpha = 1;
    });
  })();
}

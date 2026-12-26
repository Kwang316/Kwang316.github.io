// The trailer right after the opening screen: muted autoplay in view, sound on request.
import { $, prefs } from './core.js';

export function initTrailer() {
  const sec = $('#trailer'); if (!sec) return;
  const v = $('video', sec), b = $('.tr-sound', sec);
  let stopped = prefs.reduce, inView = false;
  const load = () => { if (v.dataset.on) return; v.dataset.on = '1'; v.src = matchMedia('(max-width: 720px)').matches ? v.dataset.small : v.dataset.src; };
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { load(); near.disconnect(); } }, { rootMargin: '100% 0px' });
  near.observe(sec);
  new IntersectionObserver(es => { const e = es[es.length - 1]; inView = e.isIntersecting; if (inView) { load(); if (!stopped) v.play().catch(() => {}); } else v.pause(); }, { threshold: .3 }).observe($('.tr-box', sec));
  b.addEventListener('click', () => {
    load(); if (v.muted) { v.muted = false; v.controls = true; v.currentTime = 0; stopped = false; v.play().catch(() => {}); b.hidden = true; }
  });
  v.addEventListener('volumechange', () => { b.hidden = !v.muted; });
  v.addEventListener('pause', () => { if (inView && !v.ended) stopped = true; });
  v.addEventListener('play', () => { stopped = false; });
}

// In the default view the page body is hidden, so the trailer moves out in front of the tour's scroll track.
export function placeTrailer(track) { const s = $('#trailer'); if (s) track.before(s); }
export function trailerCovers() { const s = $('#trailer .tr-stage'); if (!s) return false; const r = s.getBoundingClientRect(); return r.top <= 0 && r.bottom >= innerHeight; }

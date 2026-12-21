// Three.js scenes: the notochord hero and the explorable cell.
import * as THREE from './vendor/three.module.min.js';
import { $, prefs, sfx, discover, goTo, clamp, lerp, isTouch } from './core.js';

const PROJECTS = [
  { i: 3, name: '01 · Clinical Descent', href: '#game' },
  { i: 6, name: '02 · Biochem Map', href: '#map' },
  { i: 9, name: '03 · Biochem Shorts', href: '#shorts' },
  { i: 12, name: '04 · Story films', href: '#films' },
  { i: 15, name: '05 · 3D body tours', href: '#tours' },
  { i: 18, name: '06 · Notochord Sync', href: '#sync' },
  { i: 21, name: 'The vision', href: '#vision' }
];

function themeColors() {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    dark,
    bone: new THREE.Color(dark ? '#d9cbb8' : '#efe4d3'),
    disc: new THREE.Color(dark ? '#7f5f57' : '#d8b4a8'),
    accent: new THREE.Color(dark ? '#e0524f' : '#8c1515'),
    particle: new THREE.Color(dark ? '#e0524f' : '#8c1515')
  };
}

/* ======================= HERO SPINE ======================= */
export function initSpine() {
  const canvas = $('#spine'); if (!canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { canvas.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, .1, 100);
  camera.position.set(0, 0, 15);

  // Lights, tinted by the visitor's local time of day
  const hemi = new THREE.HemisphereLight(0xffffff, 0x442222, 1.1); scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffffff, 2.2); key.position.set(4, 6, 8); scene.add(key);
  const rim = new THREE.PointLight(0xff6a4d, 30, 30); rim.position.set(-4, -2, 4); scene.add(rim);
  const h = new Date().getHours();
  const tint = h < 6 || h >= 20 ? 0x9fb4ff : h < 10 ? 0xffd2a8 : h < 17 ? 0xffffff : 0xffb37a;
  key.color.setHex(tint); discover('daylight', true);

  const C = themeColors();
  const root = new THREE.Group(); scene.add(root);
  const spine = new THREE.Group(); root.add(spine);

  // S-shaped curve, like a real vertebral column
  const N = 24;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 5.2, 0), new THREE.Vector3(.55, 3, .4), new THREE.Vector3(-.25, .6, -.2),
    new THREE.Vector3(-.6, -1.6, .3), new THREE.Vector3(.3, -3.6, -.1), new THREE.Vector3(.1, -5.4, .2)
  ]);
  // notochord core
  const core = new THREE.Mesh(new THREE.TubeGeometry(curve, 160, .09, 10), new THREE.MeshStandardMaterial({ color: C.accent, emissive: C.accent, emissiveIntensity: .9, roughness: .4 }));
  spine.add(core);

  const bodyGeo = new THREE.CylinderGeometry(.42, .46, .26, 28);
  const discGeo = new THREE.CylinderGeometry(.4, .4, .09, 24);
  const procGeo = new THREE.BoxGeometry(.12, .12, .62);
  const transGeo = new THREE.BoxGeometry(1.25, .1, .12);
  const verts = [];
  const projByIndex = new Map(PROJECTS.map(p => [p.i, p]));
  for (let i = 0; i < N; i++) {
    const t = (i + .5) / N, p = curve.getPointAt(t), tan = curve.getTangentAt(t);
    const proj = projByIndex.get(i);
    const mat = new THREE.MeshStandardMaterial({ color: proj ? C.accent : C.bone, roughness: .55, metalness: .05, emissive: proj ? C.accent : new THREE.Color(0), emissiveIntensity: proj ? .35 : 0 });
    const v = new THREE.Group();
    const body = new THREE.Mesh(bodyGeo, mat); v.add(body);
    const sp = new THREE.Mesh(procGeo, mat); sp.position.set(0, -.02, -.5); sp.rotation.x = -.35; v.add(sp);
    const tr = new THREE.Mesh(transGeo, mat); tr.position.set(0, 0, -.18); v.add(tr);
    v.position.copy(p);
    v.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan);
    const sc = .78 + .32 * Math.sin(t * Math.PI); v.scale.setScalar(sc);
    v.userData = { i, base: p.clone(), sc, proj, mat, wave: 0 };
    body.userData.v = v; sp.userData.v = v; tr.userData.v = v;
    spine.add(v); verts.push(v);
    if (i < N - 1) {
      const d = new THREE.Mesh(discGeo, new THREE.MeshStandardMaterial({ color: C.disc, roughness: .8 }));
      const tp = (i + 1) / N; d.position.copy(curve.getPointAt(tp));
      d.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), curve.getTangentAt(tp)); d.scale.setScalar(sc);
      d.userData.disc = true; spine.add(d);
    }
  }

  // Particle field: drifting "cells"
  const PN = isTouch ? 260 : 620;
  const pg = new THREE.BufferGeometry(), pos = new Float32Array(PN * 3), spd = new Float32Array(PN);
  for (let i = 0; i < PN; i++) { pos[i * 3] = (Math.random() - .5) * 22; pos[i * 3 + 1] = (Math.random() - .5) * 14; pos[i * 3 + 2] = (Math.random() - .5) * 10 - 2; spd[i] = .002 + Math.random() * .006; }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pm = new THREE.PointsMaterial({ color: C.particle, size: .05, transparent: true, opacity: .55, depthWrite: false });
  const points = new THREE.Points(pg, pm); scene.add(points);

  // Layout: right column on desktop, centered and dimmer on phones
  let baseScale = .7;
  function layout() {
    const w = canvas.clientWidth, hgt = canvas.clientHeight; if (!w || !hgt) return;
    renderer.setSize(w, hgt, false); camera.aspect = w / hgt; camera.updateProjectionMatrix();
    const wide = w > 960;
    root.position.x = wide ? 3.0 * Math.min(1.25, camera.aspect / 1.6) : 1.15;
    baseScale = wide ? .7 : .52;
    canvas.style.opacity = wide ? 1 : .32;
  }
  new ResizeObserver(layout).observe(canvas); layout();

  // Interaction state
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2(-9, -9);
  let target = { x: 0, y: 0 }, rot = { x: 0, y: 0 }, spin = 0, spinV = 0, dragging = false, lastX = 0, moved = 0, hovered = null, scrollK = 0;
  const label = $('#spineLabel');

  canvas.addEventListener('pointermove', e => {
    const r = canvas.getBoundingClientRect();
    mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    target.x = mouse.y * .25; target.y = mouse.x * .45;
    if (dragging) { const dx = e.clientX - lastX; spinV = dx * .006; spin += spinV; lastX = e.clientX; moved += Math.abs(dx); if (moved > 6) discover('spineDrag'); }
    label.style.left = (e.clientX - r.left) + 'px'; label.style.top = (e.clientY - r.top) + 'px';
    discover('spineFollow', true);
  });
  canvas.addEventListener('pointerleave', () => { mouse.set(-9, -9); hovered = null; label.classList.remove('on'); });
  canvas.addEventListener('pointerdown', e => { dragging = true; lastX = e.clientX; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointerup', e => {
    dragging = false;
    if (moved < 6 && hovered && hovered.userData.proj) { sfx('open'); discover('spineClick'); goTo(hovered.userData.proj.href); }
  });

  // Phone tilt
  addEventListener('deviceorientation', e => { if (e.gamma == null) return; target.y = clamp(e.gamma / 45, -1, 1) * .5; target.x = clamp((e.beta - 45) / 45, -1, 1) * .25; discover('gyro', true); });

  addEventListener('scroll', () => { const hh = canvas.clientHeight || 1; scrollK = clamp(scrollY / hh, 0, 1.2); if (scrollK > .15) discover('spineScroll', true); }, { passive: true });

  let visible = true;
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(canvas);

  document.addEventListener('themechange', () => {
    const c = themeColors();
    verts.forEach(v => { v.userData.mat.color.copy(v.userData.proj ? c.accent : c.bone); if (v.userData.proj) v.userData.mat.emissive.copy(c.accent); });
    spine.children.forEach(m => { if (m.userData.disc) m.material.color.copy(c.disc); });
    core.material.color.copy(c.accent); core.material.emissive.copy(c.accent); pm.color.copy(c.particle);
  });

  let pulse = 0;
  document.addEventListener('spine-dance', () => { pulse = 1; });

  const clock = new THREE.Clock();
  function frame() {
    requestAnimationFrame(frame);
    if (!visible) return;
    const t = clock.getElapsedTime(), still = prefs.reduce;
    // hover
    ray.setFromCamera(mouse, camera);
    const hit = ray.intersectObjects(verts, true)[0];
    const hv = hit ? hit.object.userData.v : null;
    if (hv !== hovered) {
      hovered = hv;
      if (hv) { hv.userData.wave = 1; sfx('hover'); discover('spineHover'); if (hv.userData.proj) { label.textContent = hv.userData.proj.name; label.classList.add('on'); canvas.style.cursor = 'pointer'; } else { label.classList.remove('on'); canvas.style.cursor = 'grab'; } }
      else { label.classList.remove('on'); canvas.style.cursor = ''; }
    }
    // ripple outward from hovered vertebra
    verts.forEach(v => {
      const d = hovered ? Math.abs(v.userData.i - hovered.userData.i) : 99;
      const amp = hovered ? Math.max(0, 1 - d / 5) : 0;
      v.userData.wave = lerp(v.userData.wave, amp, .12);
      const wob = still ? 0 : Math.sin(t * 2 + v.userData.i * .5) * .03 + pulse * Math.sin(t * 14 + v.userData.i) * .25;
      v.position.x = v.userData.base.x + v.userData.wave * .35 + wob;
      v.scale.setScalar(v.userData.sc * (1 + v.userData.wave * .22));
      v.rotation.y = v.userData.wave * .6;
    });
    pulse *= .97;
    if (!dragging) { spinV *= .94; spin += spinV + (still ? 0 : .0016); }
    rot.x = lerp(rot.x, target.x, .05); rot.y = lerp(rot.y, target.y, .05);
    root.rotation.set(rot.x + scrollK * .5, spin + rot.y, scrollK * .35);
    root.position.y = scrollK * 2.2;
    root.scale.setScalar(baseScale);
    spine.scale.y = 1 + scrollK * .15;
    // particles
    const a = pg.attributes.position.array;
    if (!still) for (let i = 0; i < PN; i++) { a[i * 3 + 1] += spd[i]; if (a[i * 3 + 1] > 7) a[i * 3 + 1] = -7; }
    pg.attributes.position.needsUpdate = true;
    points.rotation.y = t * .02;
    core.material.emissiveIntensity = .7 + Math.sin(t * 2.2) * .25;
    renderer.render(scene, camera);
  }
  frame();
  discover('spine3d', true); discover('particles', true);
}

/* ======================= EXPLORABLE CELL ======================= */
export function initCell() {
  const canvas = $('#cellCanvas'); if (!canvas) return;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch (e) { $('#cellName').textContent = '3D needs WebGL, which this browser has turned off.'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 100); camera.position.set(0, 0, 9);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x553333, 1.3));
  const dl = new THREE.DirectionalLight(0xffffff, 2); dl.position.set(3, 5, 6); scene.add(dl);

  const cell = new THREE.Group(); scene.add(cell);
  const parts = [];
  function part(name, desc, mesh, dir) { mesh.userData = { name, desc, dir: dir || mesh.position.clone().normalize(), home: mesh.position.clone() }; cell.add(mesh); parts.push(mesh); mesh.traverse(m => { if (m.material) { m.material.transparent = true; } }); return mesh; }
  const std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: .55, ...o });

  part('Cell membrane', 'The boundary of the cell: a lipid bilayer that controls what gets in and out.', new THREE.Mesh(new THREE.SphereGeometry(2.6, 48, 32), std('#f2b8a8', { opacity: .18, side: THREE.DoubleSide, depthWrite: false })), new THREE.Vector3(0, 0, 0));
  const nuc = new THREE.Mesh(new THREE.SphereGeometry(.95, 40, 28), std('#7d4fa0')); nuc.position.set(-.3, .2, 0);
  part('Nucleus', 'Holds the DNA. Transcription happens here.', nuc, new THREE.Vector3(-1, .4, 0));
  const nl = new THREE.Mesh(new THREE.SphereGeometry(.32, 24, 16), std('#3b1f55')); nl.position.set(-.3, .5, .72);
  part('Nucleolus', 'Inside the nucleus, where ribosomal RNA is made.', nl, new THREE.Vector3(-.4, .6, 1));
  const mitoGeo = new THREE.CapsuleGeometry(.18, .6, 8, 16);
  [[1.3, .6, .4, .6], [1.1, -.9, -.3, -.4], [-1.3, -1, .6, 1.1], [.3, -1.5, .9, .2]].forEach(([x, y, z, r]) => {
    const m = new THREE.Mesh(mitoGeo, std('#d9682b')); m.position.set(x, y, z); m.rotation.z = r; part('Mitochondrion', 'Makes most of the cell\'s ATP. The TCA cycle and beta-oxidation run inside.', m);
  });
  const er = new THREE.Group(); er.position.set(.55, .55, -.4);
  for (let i = 0; i < 4; i++) { const tor = new THREE.Mesh(new THREE.TorusGeometry(1.25 + i * .16, .05, 8, 60, Math.PI * .7), std('#3d8fbf')); tor.rotation.z = -.2 + i * .05; tor.position.set(-.3, -.15, 0); er.add(tor); }
  part('Rough ER', 'Ribosome-studded membranes where secreted and membrane proteins are made.', er, new THREE.Vector3(1, .5, -.6));
  const golgi = new THREE.Group(); golgi.position.set(.7, -.6, .9);
  for (let i = 0; i < 4; i++) { const g = new THREE.Mesh(new THREE.TorusGeometry(.45 - i * .05, .06, 8, 40, Math.PI), std('#e0b13a')); g.position.y = i * .14; g.rotation.x = Math.PI / 2.6; golgi.add(g); }
  part('Golgi apparatus', 'Modifies, sorts and ships proteins from the ER.', golgi, new THREE.Vector3(.8, -.7, 1));
  [[-1.4, .9, .8], [1.6, -.2, -.9], [.2, 1.6, .7]].forEach(p => { const l = new THREE.Mesh(new THREE.SphereGeometry(.17, 16, 12), std('#2c7a4b')); l.position.set(...p); part('Lysosome', 'Breaks down worn-out parts and engulfed material with acid enzymes.', l); });

  function resize() { const w = canvas.clientWidth, h = canvas.clientHeight; if (!w) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(canvas); resize();

  let rx = .3, ry = 0, vx = 0, vy = .004, drag = false, lx = 0, ly = 0, moved = 0, iso = null, explode = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; lx = e.clientX; ly = e.clientY; moved = 0; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - lx, dy = e.clientY - ly; vy = dx * .006; vx = dy * .006; ry += vy; rx += vx; lx = e.clientX; ly = e.clientY; moved += Math.abs(dx) + Math.abs(dy); if (moved > 8) discover('cell3d'); });
  canvas.addEventListener('pointerup', e => {
    drag = false; if (moved > 6) return;
    const r = canvas.getBoundingClientRect(), m = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    const ray = new THREE.Raycaster(); ray.setFromCamera(m, camera);
    const hits = ray.intersectObjects(parts, true).filter(h => { let o = h.object; while (o && !parts.includes(o)) o = o.parent; return o && o.userData.name !== 'Cell membrane'; });
    if (!hits.length) return;
    let o = hits[0].object; while (!parts.includes(o)) o = o.parent;
    iso = iso && iso.userData.name === o.userData.name ? null : o; sfx('pop'); discover('isolate');
    $('#cellName').innerHTML = iso ? `<b>${o.userData.name}.</b> ${o.userData.desc}` : 'Drag to rotate. Click a part to isolate it.';
  });
  canvas.addEventListener('wheel', e => { e.preventDefault(); camera.position.z = clamp(camera.position.z + e.deltaY * .01, 5, 14); }, { passive: false });
  $('#explode').addEventListener('input', e => { explode = e.target.value / 100; discover('explode'); });
  $('#isoReset').addEventListener('click', () => { iso = null; $('#cellName').textContent = 'Drag to rotate. Click a part to isolate it.'; });

  let visible = false; new IntersectionObserver(es => visible = es[0].isIntersecting).observe(canvas);
  function frame() {
    requestAnimationFrame(frame); if (!visible) return;
    if (!drag) { vx *= .95; vy = lerp(vy, prefs.reduce ? 0 : .004, .02); rx += vx; ry += vy; }
    cell.rotation.set(rx, ry, 0);
    parts.forEach(p => {
      const target = p.userData.home.clone().add(p.userData.dir.clone().multiplyScalar(explode * 1.8));
      p.position.lerp(target, .12);
      const show = !iso || iso.userData.name === p.userData.name;
      const want = p.userData.name === 'Cell membrane' ? (iso ? .04 : .18 * (1 - explode * .7)) : (show ? 1 : .08);
      p.traverse(m => { if (m.material) m.material.opacity = lerp(m.material.opacity, want, .15); });
    });
    renderer.render(scene, camera);
  }
  frame();
}

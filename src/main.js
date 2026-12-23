import * as THREE from 'three';
import { GAME, ZONES, LENGTH, PATYA, LINES, zoneAt, halfAt } from './config.js';
import { bendU } from './bend.js';
import { Builder, meshes } from './builder.js';
import { paintSigns, signMat } from './signs.js';
import { makeWorld, rainMesh } from './world.js';
import { takeMesh, giveMesh } from './vehicles.js';
import { Game } from './game.js';
import { drawReceipt } from './receipt.js';
import * as audio from './audio.js';

const $ = (id) => document.getElementById(id);
const q = new URLSearchParams(location.search);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const touch = matchMedia('(pointer: coarse)').matches || q.has('touch');
if (touch) document.body.classList.add('touch');
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } } };

let renderer, scene, cam, world, hero, rain, sun, amb, game, mode = 'menu', dots, sparks, last = 0, acc = 0, shake = 0, clock = 0, overAt = 0, quality = 2, slow = 0, fps = 60;
const live = new Map(), walkers = new Map(), chaiM = [], holeM = [];
const env = { a: new THREE.Color(), b: new THREE.Color(), sun: new THREE.Color(), rain: 0 };
const bits = [];

async function boot() {
  try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
  catch { $('load').innerHTML = '<p id="err">This browser could not start 3D graphics. Please try Chrome, Safari or Edge with hardware acceleration switched on.</p>'; return; }
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene = new THREE.Scene(); scene.fog = new THREE.Fog('#fff', 70, 215); cam = new THREE.PerspectiveCamera(60, 1, .3, 460); scene.add(cam);
  amb = new THREE.HemisphereLight('#dcebff', '#b08a62', 1.5); scene.add(amb);
  sun = new THREE.DirectionalLight('#fff', 3); sun.castShadow = true; sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048); sun.shadow.normalBias = .05; sun.shadow.bias = -.0006;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 46, bottom: -18, near: 1, far: 110 }); scene.add(sun, sun.target);
  await paintSigns(); world = makeWorld(scene); hero = takeMesh('hero'); scene.add(hero); rain = rainMesh(); cam.add(rain);
  sparks = new THREE.InstancedMesh(new THREE.BoxGeometry(.13, .13, .13), new THREE.MeshBasicMaterial(), 70); sparks.frustumCulled = false; sparks.instanceMatrix.setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < 70; i++) sparks.setColorAt(i, new THREE.Color('#fff')); scene.add(sparks);
  ZONES.slice(0, -1).forEach((z) => { const s = document.createElement('s'); s.style.left = z.end / LENGTH * 100 + '%'; s.dataset.s = z.end; $('route').insertBefore(s, $('route').querySelector('em')); });
  $('how').innerHTML = touch ? 'Arrows steer. Honk at slow traffic. Grab chai for extra time.' : '<kbd>←</kbd> <kbd>→</kbd> steer &nbsp; <kbd>↓</kbd> brake &nbsp; <kbd>Space</kbd> horn';
  best(); resize(); addEventListener('resize', resize); controls(); menu(); $('load').hidden = true;
  if (!q.has('hold')) requestAnimationFrame(frame);
}
const best = () => { const b = +store.get('prr-best') || 0; $('best').textContent = b ? `Your best fare: ₹${b}` : ''; return b; };

function resize() {
  const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, quality === 2 ? 2 : quality === 1 ? 1.4 : 1)); renderer.setSize(w, h, false); cam.aspect = w / h;
  cam.base = cam.aspect < 1 ? Math.min(80, 2 * Math.atan(Math.tan(24 * Math.PI / 180) / cam.aspect) * 180 / Math.PI) : 56; cam.updateProjectionMatrix();
}

// ---------- starting, ending
function fresh(seed) {
  for (const m of live.values()) { scene.remove(m); giveMesh(m); } live.clear(); for (const m of walkers.values()) { scene.remove(m); giveMesh(m); } walkers.clear();
  for (const m of chaiM) { scene.remove(m); giveMesh(m); } chaiM.length = 0; for (const m of holeM) { scene.remove(m); m.children.forEach((c) => c.geometry.dispose()); } holeM.length = 0;
  game = new Game(seed, world.pillars, event);
  for (const c of game.chai) { const m = takeMesh('chai'); m.position.set(c.x, .5, -c.s); scene.add(m); chaiM.push(m); }
  const b = new Builder(); for (const h of game.holes) { const wet = zoneAt(h.s).rain, n = 7; for (let i = 0; i < n; i++) { const a = i / n * 6.283; b.cyl(.24, .3, .05, h.x + Math.cos(a) * h.r, 0, -h.s + Math.sin(a) * h.r * 1.1, '#8a7a66', { seg: 5 }); } b.cyl(h.r, h.r, .02, h.x, .004, -h.s, '#1f1b18', { seg: 9 }); b.cyl(h.r * .74, h.r * .74, .02, h.x + .05, .014, -h.s + .05, wet ? '#8fb0bd' : '#3b2f25', { seg: 9 }); }
  const m = meshes(b.geos(), signMat, { cast: false }); scene.add(m); holeM.push(m);
  shake = 0; cam.pos = null; snapEnv = true; patyaI = 0; lateSaid = lowSaid = false; bits.length = 0;
}
function menu() { mode = 'menu'; fresh(7); game.p.s = 24; for (let i = 0; i < 90; i++) { game.bot(); game.step(1 / 60); } game.time = 1e9; game.silent = true; $('menu').hidden = false; $('hud').hidden = true; $('over').hidden = true; }
function play() { audio.initAudio(); mode = 'play'; fresh((Math.random() * 1e9) | 0); $('menu').hidden = $('over').hidden = true; $('hud').hidden = false; $('pops').textContent = ''; $('patya').classList.remove('on'); keys.clear(); held.clear(); $('play').blur(); say(rnd(LINES.start), 3.5); }
function finish() {
  mode = 'over'; const f = game.endFare, was = +store.get('prr-best') || 0; if (f > was) store.set('prr-best', f); best();
  const cv = drawReceipt(game, Math.max(f, was)); $('receipt').src = cv.toDataURL('image/png'); $('receipt').alt = `Receipt: fare ${f} rupees, ${game.near} close cuts, ${game.crashes} crashes`; $('hud').hidden = true; $('over').hidden = false; $('again').focus({ preventScroll: true });
  cv.toBlob((blob) => { const file = new File([blob], 'pune-rickshaw-rush.png', { type: 'image/png' }); const ok = navigator.canShare?.({ files: [file] }); $('share').hidden = !ok; $('share').onclick = () => navigator.share({ files: [file], text: `My Pune rickshaw fare: ₹${f}. Can you beat it?` }).catch(() => {}); });
}

// ---------- what the game tells us
const rnd = (a) => a[Math.floor(Math.random() * a.length)];
let sayT = 0, snapEnv = true, patyaI = 0, patyaT = 0, zoneT = 0, lateSaid, lowSaid, lastNear = 0;
function say(t, d = 2.4) { $('say').textContent = t; $('say').classList.add('on'); sayT = d; }
function pop(t, cls = '') { const e = document.createElement('span'); e.textContent = t; e.className = cls; const P = $('pops'); P.prepend(e); while (P.children.length > 2) P.lastChild.remove(); setTimeout(() => e.remove(), 1000); }
function burst(x, y, z, n, colors, up = 4) { for (let i = 0; i < n; i++) bits.push({ x, y, z, vx: (Math.random() - .5) * 7, vy: Math.random() * up + 1, vz: (Math.random() - .5) * 5 - game.p.v * .5, t: .5 + Math.random() * .5, c: rnd(colors), k: .5 + Math.random() }); }
function event(k, d) {
  if (mode !== 'play') return; const p = game.p;
  if (k === 'crash' || k === 'scrape' || k === 'cow') { const big = k !== 'scrape'; shake = big ? .55 : .25; audio.sfx.crash(); if (k === 'cow') audio.sfx.moo(); burst(p.x, .8, -p.s - 1.4, big ? 16 : 8, ['#ffd23f', '#ff8a00', '#fff']); pop(k === 'cow' ? 'Gau mata!' : big ? 'Dhadaam!' : 'Scratch!', 'bad'); if (big || Math.random() < .5) say(rnd(k === 'cow' ? LINES.cow : LINES.crash)); navigator.vibrate?.(big ? 90 : 35); }
  if (k === 'pothole') { shake = .4; audio.sfx.thud(); pop('Khadda!', 'bad'); say(rnd(LINES.pothole)); burst(p.x, .2, -p.s, 10, env.rain > .5 ? ['#b9d3de', '#8fb0bd'] : ['#8a7a66', '#5b4d3e'], 3); navigator.vibrate?.(50); }
  if (k === 'breaker') { if (d.big) { shake = .45; audio.sfx.thud(); pop('Udaan!', 'bad'); say(rnd(LINES.breaker)); } else pop('Smooth', 'good'); }
  if (k === 'near') { audio.sfx.near(); pop(d.combo > 1 ? `Kay cut! x${d.combo}` : 'Kay cut! +₹5', 'good'); if (clock - lastNear > 6) { lastNear = clock; say(rnd(LINES.near), 1.6); } }
  if (k === 'chai') { audio.sfx.chai(); pop(`Cutting chai! +${GAME.chaiTime} s`, 'good'); if (Math.random() < .5) say(rnd(LINES.chai), 1.8); burst(d.x, 1, -d.s, 8, ['#c9772b', '#ffe0b0']); }
  if (k === 'horn') audio.sfx.horn(); if (k === 'honkspam') say(rnd(LINES.honk)); if (k === 'jam') say(rnd(LINES.jam), 3); if (k === 'green') pop('Signal green!', 'good'); if (k === 'leap') audio.sfx.other(0, 700);
  if (k === 'zone') { const z = $('zone'); z.querySelector('b').textContent = d.mr; z.querySelector('span').textContent = d.name; z.classList.add('on'); zoneT = 2; if (d.rain) setTimeout(() => mode === 'play' && say(rnd(LINES.rain)), 1600); }
  if (k === 'end') { overAt = d === 'win' ? 1.7 : 1.1; d === 'win' ? audio.sfx.win() : audio.sfx.lose(); pop(d === 'win' ? 'Pohochlo!' : d === 'late' ? 'Too late!' : 'Passenger left!', d === 'win' ? 'good' : 'bad'); if (d === 'win') burst(p.x, 2, -p.s - 4, 40, ['#ffc21a', '#ff8a00', '#1f8a4c', '#fff', '#e4578f'], 9); }
}

// ---------- controls
const keys = new Set(), held = new Set();
function controls() {
  const map = { ArrowLeft: 'L', KeyA: 'L', ArrowRight: 'R', KeyD: 'R', ArrowDown: 'B', KeyS: 'B', Space: 'H' };
  addEventListener('keydown', (e) => { const k = map[e.code]; if (mode !== 'play') { return; } if (k) { e.preventDefault(); if (k === 'H') { if (!e.repeat) game.honk(); } else keys.add(k); } if (e.code === 'KeyH' && !e.repeat) $('hud').style.opacity = $('hud').style.opacity === '0' ? 1 : 0; });
  addEventListener('keyup', (e) => keys.delete(map[e.code])); addEventListener('blur', () => { keys.clear(); held.clear(); });
  for (const [id, k] of [['bL', 'L'], ['bR', 'R'], ['bB', 'B'], ['bH', 'H']]) { const b = $(id); const up = () => { held.delete(k); b.classList.remove('on'); }; b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* fine */ } b.classList.add('on'); if (k === 'H') game.honk(); else held.add(k); }); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
  $('play').onclick = play; $('again').onclick = play;
  let m = store.get('prr-mute') === '1'; const paint = () => { $('waves').style.display = m ? 'none' : ''; $('mute').style.opacity = m ? .6 : 1; audio.setMuted(m); }; paint(); $('mute').onclick = () => { m = !m; store.set('prr-mute', m ? '1' : '0'); paint(); $('mute').blur(); };
  document.addEventListener('visibilitychange', () => audio.suspend(document.hidden));
}

// ---------- frame
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; if (document.hidden) return; tick(dt); adapt(dt);
}
function adapt(dt) { // drop detail quietly on slower phones
  if (!dt) return; fps += (1 / dt - fps) * .04; slow = fps < 42 ? slow + dt : Math.max(0, slow - dt); if (slow > 2.5 && quality > 0) { quality--; slow = 0; fps = 60; if (quality === 0) { renderer.shadowMap.enabled = false; sun.castShadow = false; scene.traverse((o) => { if (o.material) o.material.needsUpdate = true; }); } resize(); }
}
function tick(dt) {
  clock += dt; acc = Math.min(acc + dt, .1); const H = 1 / 60;
  while (acc >= H) {
    acc -= H;
    if (mode === 'menu') { game.bot(); game.mood = 100; if (game.p.s > LENGTH - 60 || game.state === 'done') { fresh(7); game.p.s = 24; game.time = 1e9; } }
    else if (q.has('bot') && mode === 'play') game.bot(); else { const on = (k) => keys.has(k) || held.has(k); game.input.steer = (on('R') ? 1 : 0) - (on('L') ? 1 : 0); game.input.brake = on('B'); }
    game.step(H);
  }
  if (mode === 'play') { hud(dt); if (game.state === 'done' && (overAt -= dt) < 0) finish(); }
  draw(dt); const going = mode === 'play' && game.state === 'drive'; audio.engine(game.p.v, mode === 'play', mode === 'play' ? env.rain : 0); audio.groove(going, going ? Math.max(0, 1 - game.time / 25) : 0);
  if (going && Math.random() < dt * .7) audio.sfx.other(Math.random() * 1.6 - .8, 320 + Math.random() * 300);
}
let lastSec = 0;
function hud(dt) {
  const p = game.p, g = game; $('fare').textContent = '₹' + (g.endFare ?? g.fare()); const sec = Math.ceil(g.time); $('time').textContent = sec; $('timebox').classList.toggle('hot', sec <= 15);
  if (sec !== lastSec) { lastSec = sec; if (sec <= 10 && sec > 0 && g.state === 'drive') audio.sfx.tick(); } $('speed').textContent = Math.round(p.v * GAME.kmhFactor);
  $('route').style.setProperty('--p', Math.min(100, p.s / LENGTH * 100) + '%'); $('route').querySelectorAll('s').forEach((e) => e.classList.toggle('on', p.s > +e.dataset.s));
  const m = g.mood / 100; $('moodbar').style.transform = `scaleX(${m})`; $('moodbar').style.background = m > .6 ? '#2fae62' : m > .3 ? '#ffc21a' : '#e2422b'; $('mouth').setAttribute('d', `M13 ${31 - 3 * m}q9 ${(m - .45) * 15} 18 0`);
  if ((sayT -= dt) < 0) $('say').classList.remove('on'); if ((zoneT -= dt) < 0) $('zone').classList.remove('on'); if ((patyaT -= dt) < 0) $('patya').classList.remove('on');
  if (PATYA[patyaI] && p.s > PATYA[patyaI].s - 34) { const t = PATYA[patyaI++]; $('patya').querySelector('b').textContent = t.mr.join(' '); $('patya').querySelector('span').textContent = t.en; $('patya').classList.add('on'); patyaT = 4; }
  if (!lateSaid && g.time < 20) { lateSaid = true; say(rnd(LINES.late)); } if (!lowSaid && g.mood < 28) { lowSaid = true; say(rnd(LINES.low)); }
}
const tmpC = new THREE.Color(), MX = new THREE.Matrix4(), QT = new THREE.Quaternion(), VP = new THREE.Vector3(), VS = new THREE.Vector3();
function draw(dt) {
  const p = game.p, t = clock, z = zoneAt(Math.min(p.s + 15, LENGTH - 1)), k = snapEnv ? 1 : Math.min(1, dt * .9); snapEnv = false;
  env.a.lerp(tmpC.set(z.sky[0]), k); env.b.lerp(tmpC.set(z.sky[1]), k); env.sun.lerp(tmpC.set(z.sun), k); env.rain += (z.rain - env.rain) * k; sun.intensity += (z.sunI - sun.intensity) * k; amb.intensity += (z.amb - amb.intensity) * k; sun.color.copy(env.sun);
  scene.fog.color.copy(env.b); world.skyU.a.value.copy(env.a); world.skyU.b.value.copy(env.b); world.hills.material.color.copy(env.b).lerp(tmpC.set('#5f7f86'), .34); scene.fog.near = 70 - env.rain * 35; scene.fog.far = 215 - env.rain * 40;
  bendU.value.set(Math.sin(p.s * .0072) * .00105 + Math.sin(p.s * .0031 + 2) * .0006, -.00022 + Math.sin(p.s * .0055 + 1) * .00026);
  // hero
  const bob = Math.sin(t * 38) * .008 * (p.v > 1 ? 1 : 2); hero.position.set(p.x, p.y + bob, -p.s); hero.rotation.set(p.vy * .02 + (game.input.brake ? -.03 : 0), -p.vx * .028, -p.vx * .016 + Math.sin(t * 31) * .004); hero.children.forEach((m) => { m.visible = true; });
  // traffic
  const seen = new Set();
  for (const c of game.cars) { seen.add(c.id); let m = live.get(c.id); if (!m) { m = takeMesh(c.type, c.k); live.set(c.id, m); scene.add(m); } const j = c.type === 'cow' ? Math.sin(t * 1.3) * .02 : c.shrug && game.t - c.shrug < .5 ? Math.sin(t * 40) * .03 : 0; m.position.set(c.x, Math.abs(Math.sin(t * 9 + c.ph)) * .012 * (c.v > 1 ? 1 : 0), -c.s); m.rotation.set(0, (c.type === 'cow' ? 1.25 : 0) + (c.wrong || c.v < -.1 ? Math.PI : 0) - c.vx * (c.type === 'scooter' ? .07 : .04) + j, c.type === 'scooter' ? -c.vx * .06 : 0); m.visible = c.s < p.s + 215; }
  for (const [id, m] of live) if (!seen.has(id)) { scene.remove(m); giveMesh(m); live.delete(id); }
  for (const w of game.walkers) { const d = w.s - p.s, on = d > -14 && d < 120; let m = walkers.get(w.id); if (on && !m) { m = takeMesh('walker', w.k); walkers.set(w.id, m); scene.add(m); } if (!on) { if (m) { scene.remove(m); giveMesh(m); walkers.delete(w.id); } continue; } const mv = w.go && !w.done; m.position.set(w.x, w.y + (w.leap ? Math.max(0, Math.sin(w.jump * 7)) * .7 : mv ? Math.abs(Math.sin(t * 9)) * .07 : 0), -w.s); m.rotation.set(0, w.dir > 0 ? -Math.PI / 2 : Math.PI / 2, w.leap ? .35 : mv ? Math.sin(t * 9) * .05 : 0); }
  game.chai.forEach((c, i) => { const m = chaiM[i]; m.visible = !c.got && c.s < p.s + 170 && c.s > p.s - 10; m.rotation.y = t * 2.4; m.position.y = .55 + Math.sin(t * 3 + i) * .14; });
  // exhaust and debris
  if (mode !== 'over' && p.v > 1 && Math.random() < dt * 14) bits.push({ x: p.x - .4, y: .35, z: -p.s + 1.4, vx: -.4, vy: .9, vz: -p.v * .5, t: .45, c: env.rain > .5 ? '#c4d6de' : '#b8ada0', k: .9 });
  for (let i = 0; i < 70; i++) { const b = bits[i]; if (!b) { MX.makeScale(0, 0, 0); sparks.setMatrixAt(i, MX); continue; } b.t -= dt; b.vy -= 9 * dt; b.x += b.vx * dt; b.y = Math.max(.05, b.y + b.vy * dt); b.z += b.vz * dt; const s = Math.max(0, Math.min(1, b.t * 3)) * b.k; MX.compose(VP.set(b.x, b.y, b.z), QT.setFromAxisAngle(VS.set(0, 1, 0), b.t * 9), VS.set(s, s, s)); sparks.setMatrixAt(i, MX); sparks.setColorAt(i, tmpC.set(b.c)); }
  for (let i = bits.length - 1; i >= 0; i--) if (bits[i].t <= 0 || i > 69) bits.splice(i, 1); sparks.instanceMatrix.needsUpdate = true; if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;
  // camera
  shake = Math.max(0, shake - dt * 1.3); const S = calm ? 0 : shake, port = cam.aspect < 1, back = port ? 7.6 : 6.9, high = port ? 4.5 : 3.7; let tx = p.x * (port ? .93 : .8), ty = high, tz = -p.s + back, look = -p.s - 13;
  if (mode === 'menu') { const a = .5 + Math.sin(t * .22) * .3; tx = p.x + Math.sin(a) * 7; tz = -p.s + Math.cos(a) * (port ? 9 : 7); ty = 2.7 + Math.sin(t * .17) * .5; look = -p.s - .5; }
  if (!cam.pos) cam.pos = new THREE.Vector3(tx, ty, tz); cam.pos.x += (tx - cam.pos.x) * Math.min(1, dt * 7); cam.pos.y += (ty + p.y * .3 - cam.pos.y) * Math.min(1, dt * 5); cam.pos.z = tz;
  cam.position.set(cam.pos.x + Math.sin(t * 47) * S * .35, cam.pos.y + Math.sin(t * 61) * S * .3, cam.pos.z); cam.lookAt(mode === 'menu' ? p.x : port ? p.x * .5 + cam.pos.x * .45 : p.x * .6 + cam.pos.x * .2, mode === 'menu' ? (port ? 1.6 : 1.35) : 1.25, look); cam.rotation.z -= p.vx * .0022; if (mode === 'menu' && !port) cam.rotateY(.2);
  const fov = cam.base + (calm || mode === 'menu' ? 0 : p.v / GAME.maxSpeed * 7); if (Math.abs(fov - cam.fov) > .05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 4); cam.updateProjectionMatrix(); }
  world.sky.position.copy(cam.position); world.hills.position.set(cam.position.x, 0, cam.position.z); world.update(p.s, t, scene.fog.far + 15);
  sun.position.set(p.x * .2 - 24, 40, -p.s + 14); sun.target.position.set(p.x * .2, 0, -p.s - 12);
  rain.material.opacity = env.rain * .5; rain.visible = env.rain > .02; if (rain.visible) rain.userData.fall(t, p.v * .03);
  renderer.render(scene, cam);
}

// For testing and balancing: node tools can drive the page through this.
window.__prr = { tick, play, get game() { return game; }, get info() { return renderer.info.render; }, get mode() { return mode; }, jump(s) { game.p.s = s; game.cars = game.cars.filter((c) => c.s > s + 20 || c.type === 'cow'); for (let i = 0; i < 60; i++) game.spawn(); snapEnv = true; cam.pos = null; }, sim(seed, skill = 1, log) { const g = new Game(seed, world.pillars); while (g.state === 'drive') { g.bot(skill); g.step(1 / 60); if (log) log(g); } return { r: g.result, left: +g.time.toFixed(1), s: Math.round(g.p.s), crashes: g.crashes, near: g.near, chai: g.chais, holes: g.potholesHit, mood: Math.round(g.mood), fare: g.endFare }; } };
boot();

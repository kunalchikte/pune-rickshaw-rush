// Builds the city along the route, in 40 metre slices.
import * as THREE from 'three';
import { Builder, meshes, rng, glowMat } from './builder.js';
import { ZONES, LENGTH, PATYA, JAM_AT, zoneAt, halfAt } from './config.js';
import { rects, signMat, COUNTS } from './signs.js';
import { person } from './vehicles.js';

const SLICE = 40;
const WALLS = ['#e8b26a', '#dd8a6a', '#8fb8a8', '#e9d9a8', '#c98fa0', '#9cb4d4', '#e6c7a0', '#b7c98d'];

export function makeWorld(scene) {
  const R = rng(411001), r = (a, b) => a + R() * (b - a), pick = (a) => a[Math.floor(R() * a.length)], int = (n) => Math.floor(R() * n);
  const slices = []; const B = [];
  const from = -40, count = Math.ceil((LENGTH + 260 - from) / SLICE);
  for (let i = 0; i < count; i++) B.push(new Builder());
  const at = (s) => B[Math.max(0, Math.min(count - 1, Math.floor((s - from) / SLICE)))];

  // ---- ground, kerbs, road paint
  for (let i = 0; i < count; i++) {
    const b = B[i], s0 = from + i * SLICE;
    for (let k = 0; k < 8; k++) {
      const s = s0 + k * 5 + 2.5, h = halfAt(s), z = -s, id = zoneAt(s).id;
      const ground = { swargate: '#b89a72', peth: '#a98763', fc: '#8f9a5e', uni: '#97a05f', hinjewadi: '#7f8f63' }[id];
      b.box(120, .1, 5.02, 0, -.3, z, ground);
      b.box(h * 2, .1, 5.02, 0, -.1, z, id === 'peth' ? '#57504a' : id === 'hinjewadi' ? '#3a3e42' : '#4a4846');
      for (const e of [-1, 1]) {
        b.box(3.4, .16, 5.02, e * (h + 1.9), 0, z, k % 2 ? '#b9ab95' : '#c4b7a2');
        for (let q = 0; q < 2; q++) b.box(.24, .2, 2.5, e * (h + .12), 0, z - 1.25 + q * 2.5, q ? '#f2c230' : '#1d1a17');
      }
      if (k % 2 === 0) {
        const L = zoneAt(s).lanes;
        for (let j = 0; j < L.length - 1; j++) { const x = (L[j] + L[j + 1]) / 2; if (!(id === 'uni' && j === 1)) b.quad(.13, 3, x, .006, z, '#e9e2cf', { rx: -Math.PI / 2 }); }
      }
    }
  }

  // ---- pieces. Local space: front face looks towards +z, the road.
  const window_ = (b, x, y, z, w = 1, h = 1.2) => { b.box(w + .2, h + .2, .08, x, y - .1, z, '#f4ead6'); b.quad(w, h, x, y + h / 2, z + .05, pick(['#2a3b44', '#35505a', '#2a3b44', '#ffd98a'])); };
  const shopfront = (b, x, w, z, kind) => {
    const open = R() < .8;
    b.box(w - .3, 2.5, .1, x, 0, z, open ? '#2b2018' : '#8d9a9c');
    if (open) { for (let i = 0; i < 6; i++) b.box(.42, .34, .3, x - w * .32 + (i % 3) * w * .3, .55 + Math.floor(i / 3) * .8, z + .12, pick(['#e4b02c', '#c43d2f', '#3f8f5b', '#e8e0cc', '#3a77b3'])); b.box(w - .4, .5, .5, x, 0, z + .3, pick(['#7d5a37', '#b9b2a2', '#356a5b'])); }
    else for (let i = 0; i < 6; i++) b.box(w - .3, .04, .13, x, .2 + i * .4, z, '#73807f');
    const key = kind + int(COUNTS[kind]); b.sign(rects[key], w - .2, (w - .2) * .22, x, 3.05, z + .16);
    if (R() < .65) { const c = pick(['#d9331f', '#1f7a4a', '#2c6cc0', '#e9a51c']); for (let i = 0; i < 6; i++) b.box((w - .2) / 6, .06, 1.3, x - (w - .2) / 2 + (i + .5) * (w - .2) / 6, 2.45, z + .7, i % 2 ? '#fbf3e0' : c, { rx: .35 }); }
  };
  const flats = (b, w, d, n, kind = 'shop') => {
    const c = pick(WALLS), H = 3.5 + n * 3; b.box(w, H, d, 0, 0, 0, c); b.box(w + .3, .3, d + .3, 0, H, 0, '#efe4cc'); b.box(w + .1, .22, d + .1, 0, 3.45, 0, '#efe4cc');
    const shops = Math.max(1, Math.round(w / 4.2)); for (let i = 0; i < shops; i++) shopfront(b, -w / 2 + (i + .5) * w / shops, w / shops, d / 2 + .02, kind);
    const cols = Math.max(2, Math.floor(w / 2.6));
    for (let f = 0; f < n; f++) for (let i = 0; i < cols; i++) {
      const x = -w / 2 + (i + .5) * w / cols, y = 3.5 + f * 3 + .95;
      window_(b, x, y, d / 2 + .02);
      if ((i + f) % 3 === 0) { b.box(w / cols - .3, .12, .95, x, y - .55, d / 2 + .5, '#efe4cc'); b.box(w / cols - .3, .6, .06, x, y - .45, d / 2 + .95, pick(['#6d8f8a', '#a8563a', '#d8c9a4'])); if (R() < .6) for (let q = 0; q < 3; q++) b.box(.36, .5, .03, x - .55 + q * .5, y - .3, d / 2 + 1.02, pick(['#e4578f', '#ffd23f', '#3b8fd0', '#fff', '#d9331f'])); }
      else if (R() < .3) b.box(.7, .45, .4, x + .2, y - .6, d / 2 + .25, '#e5e5e0');
    }
    for (let f = 0; f < n; f++) for (const e of [-1, 1]) for (let q = 0; q < 2; q++) b.box(.06, 1.2, 1, e * w / 2, 4.4 + f * 3, -d / 4 + q * d / 2, '#2a3b44');
    const tx = r(-w / 3, w / 3); b.cyl(.75, .8, 1.3, tx, H + .5, 0, '#1d1b1a', { seg: 10 }); b.box(1.2, .5, 1.2, tx, H + .1, 0, '#b9ab95');
  };
  const wada = (b, w, d) => {
    const wood = '#5d3318', c = pick(['#d9b98a', '#c9a071', '#e3c79c', '#b98d63']);
    b.box(w, .9, d, 0, 0, 0, '#6f665c'); b.box(w, 5.6, d, 0, .9, 0, c);
    const n = Math.max(3, Math.round(w / 2.2)); for (let i = 0; i <= n; i++) b.box(.24, 3, .26, -w / 2 + i * w / n, 0, d / 2 + 1.0, wood);
    b.box(w + .2, .28, 1.5, 0, 3, d / 2 + .6, wood); for (let i = 0; i < n * 4; i++) b.box(.07, .8, .07, -w / 2 + (i + .5) * w / (n * 4), 3.28, d / 2 + 1.2, '#7d4a24'); b.box(w, .1, .12, 0, 4.05, d / 2 + 1.2, wood);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + .5) * w / n; b.box(1.1, 1.9, .1, x, 3.6, d / 2 + .03, wood); b.box(.42, 1.6, .06, x - .24, 3.75, d / 2 + .08, '#2f6f63'); b.box(.42, 1.6, .06, x + .24, 3.75, d / 2 + .08, '#2f6f63'); if (i % 2) b.box(1.3, 2.3, .1, x, .3, d / 2 + .03, '#3a2110'); }
    b.taper(w + 1.2, 2.2, d + 3, w + .4, .4, 0, 6.4, 0, '#a8482b'); for (let i = 1; i < 4; i++) b.box(w + 1.2 - i * .2, .1, d + 3 - i * (d + 2.6) / 4, 0, 6.4 + i * .55, 0, '#8e3a22');
    if (R() < .7) b.sign(rects['shop' + int(COUNTS.shop)], 3.4, .75, 0, 2.62, d / 2 + 1.18);
  };
  const cafe = (b, w, d) => {
    const c = pick(['#e8c27a', '#7fb0a2', '#e79b7a', '#f0e2bd', '#9fb7cf']); b.box(w, 7, d, 0, 0, 0, c); b.box(w + .3, .35, d + .3, 0, 7, 0, '#fff5df');
    b.box(w - 1, 2.6, .1, 0, .1, d / 2 + .02, '#33261b'); for (let i = 0; i < 4; i++) b.quad((w - 1.6) / 4, 2.1, -w / 2 + .8 + (i + .5) * (w - 1.6) / 4, 1.4, d / 2 + .09, i % 2 ? '#ffdf9a' : '#ffcf7a', { layer: 'glow' });
    const k = pick(['#d9331f', '#1f7a4a', '#d9762a']); for (let i = 0; i < 10; i++) b.box(w / 10, .07, 1.9, -w / 2 + (i + .5) * w / 10, 2.75, d / 2 + .95, i % 2 ? '#fff5df' : k, { rx: .3 });
    b.sign(rects['cafe' + int(COUNTS.cafe)], Math.min(w - .5, 5.4), 1.18, 0, 4.05, d / 2 + .1); for (let i = 0; i < 3; i++) window_(b, -w / 3 + i * w / 3, 5.1, d / 2 + .02, 1.3, 1.3);
    for (let i = 0; i < 9; i++) b.ball(.09, -w / 2 + i * w / 8, 3.1 - Math.sin(i / 8 * Math.PI) * .3 + .25, d / 2 + 2, '#ffe9a8', { layer: 'glow' });
    for (let i = 0; i < 2; i++) { const x = -w / 4 + i * w / 2; b.cyl(.5, .5, .07, x, .8, d / 2 + 2.6, '#8a5a2c', { seg: 10 }); b.cyl(.05, .05, .8, x, 0, d / 2 + 2.6, '#333'); person(b, x - .75, d / 2 + 2.6, pick(['#e4578f', '#3b6fb5', '#fff']), '#333', { sit: true, y: .45, k: int(3) }); person(b, x + .75, d / 2 + 2.6, pick(['#4c9a5a', '#f2a51f']), '#333', { sit: true, y: .45, k: int(3) }); }
  };
  const tower = (b, w, d, n, name) => {
    const g = pick([['#3f7f9c', '#5aa0b8'], ['#4a8f8a', '#6ab3aa'], ['#50749c', '#7097bd']]), H = n * 3.4; b.box(w, H, d, 0, 0, 0, g[0]);
    for (let f = 0; f <= n; f++) b.box(w + .2, .38, d + .2, 0, f * 3.4 - .1, 0, '#dfe6e4');
    const c = Math.floor(w / 2.4); for (let f = 0; f < n; f++) for (let i = 0; i < c; i++) if (R() < .42) b.quad(w / c - .25, 2.7, -w / 2 + (i + .5) * w / c, f * 3.4 + 1.8, d / 2 + .04, R() < .25 ? '#fff0b8' : g[1], R() < .25 ? { layer: 'glow' } : {});
    for (let i = 1; i < c; i++) b.box(.1, H, .16, -w / 2 + i * w / c, 0, d / 2, '#dfe6e4');
    b.box(w * .5, 1.6, d * .5, 0, H, 0, '#aeb9b8'); if (name !== undefined) { b.box(9.4, 1.7, .2, 0, H + .3, d / 2, '#0e2a3c'); b.sign(rects['office' + name], 9, 1.5, 0, H + 1.15, d / 2 + .12); }
    b.box(5, .3, 3, 0, 3.4, d / 2 + 1.5, '#dfe6e4'); b.quad(4, 3, 0, 1.6, d / 2 + .06, '#fff0b8', { layer: 'glow' });
  };
  const tree = (b, x, z, k = 1) => { const g = pick(['#3f7d36', '#4f9040', '#5f9d3d', '#2f6d3c']); b.cyl(.16 * k, .28 * k, 3 * k, x, 0, z, '#6d4a2c', { seg: 6 }); for (let i = 0; i < 4; i++) b.ball(r(1.1, 1.7) * k, x + r(-1, 1) * k, (3.2 + r(0, 1.5)) * k, z + r(-1, 1) * k, i % 2 ? g : '#6aa845', { sy: .82, ry: r(0, 3) }); };
  const tapri = (b) => { b.box(2.6, 1, 1.1, 0, 0, 0, '#2c6cc0'); b.box(2.7, .08, 1.3, 0, 1, 0, '#d8c9a4'); for (const e of [-1, 1]) for (const f of [-1, 1]) b.box(.07, 2.5, .07, e * 1.3, 0, f * .8, '#555'); b.box(3.1, .07, 2.3, 0, 2.5, .2, '#2f7fc4', { rx: .13 }); b.cyl(.2, .26, .34, -.6, 1.06, 0, '#b8bcc0', { seg: 10 }); for (let i = 0; i < 4; i++) b.cyl(.06, .05, .14, .1 + i * .2, 1.06, .2, '#c9772b'); b.sign(rects.shop0, 2.5, .5, 0, 2.3, 1.2); person(b, 0, -.8, '#f0ead8', '#555', { k: 1 }); person(b, -1.0, 1.5, '#3b6fb5', '#333', { k: 0, bag: '#333' }); person(b, .9, 1.7, '#e4578f', '#334', { k: 2 }); };

  // ---- fill both sides of the road
  let office = 0;
  for (const side of [-1, 1]) {
    let s = -30;
    while (s < LENGTH + 200) {
      const Z = zoneAt(Math.min(s, LENGTH - 1)).id, h = halfAt(s), edge = h + 3.7, ry = -side * Math.PI / 2;
      const place = (w, d, fn, gap = .6, back = 0) => { const m = s + w / 2; at(m).at(side * (edge + back + d / 2), 0, -m, ry, fn); s += w + gap; };
      if (Z === 'swargate') {
        if (side === 1 && s > 40 && s < 60) place(46, 12, (b) => { b.box(46, .5, 13, 0, 5.4, 0, '#e8dcc0'); b.box(46, .9, .3, 0, 5.0, 6.5, '#b3180c'); b.sign(rects.stand, 11, 2, 0, 6.9, 6.4); b.box(11.4, 2.3, .2, 0, 5.75, 6.25, '#b3180c'); for (let i = 0; i < 8; i++) b.box(.5, 5.4, .5, -21 + i * 6, 0, 5.4, '#d9c9a2'); b.box(46, 5.4, .3, 0, 0, -6, '#c9b68c'); for (let i = 0; i < 14; i++) person(b, r(-20, 20), r(3, 5), pick(['#e4578f', '#f0ead8', '#3b6fb5', '#f2a51f']), '#334', { k: int(3), bag: i % 2 ? '#a8432b' : 0 }); });
        else if (R() < .16) place(5, 3, tapri, 1);
        else { const w = r(8, 14), n = 2 + int(4); place(w, 9, (b) => flats(b, w, 9, n)); }
      } else if (Z === 'peth') {
        if (side === 1 && s > 610 && s < 650) place(64, 10, shaniwarWada, 2, 1.5);
        else if (R() < .72) { const w = r(8, 13); place(w, 7, (b) => wada(b, w, 7), .3, 1); }
        else { const w = r(7, 10); place(w, 8, (b) => flats(b, w, 8, 2)); }
      } else if (Z === 'fc') {
        if (R() < .62) { const w = r(8, 11); place(w, 8, (b) => cafe(b, w, 8), 1.2, 2.2); } else { const w = r(9, 14); place(w, 9, (b) => flats(b, w, 9, 2 + int(3), 'cafe'), 1, 1); }
      } else if (Z === 'uni') {
        const w = r(9, 15); if (R() < .45) place(w, 8, (b) => { b.box(w, 1.5, .4, 0, 0, 3.6, '#7a6a58'); b.box(w, .2, .6, 0, 1.5, 3.6, '#9b8a74'); for (let i = 0; i < 4; i++) tree(b, -w / 2 + (i + .5) * w / 4, r(-4, 1), r(1.2, 1.7)); }, 0); else place(w, 10, (b) => flats(b, w, 10, 3 + int(4)), 1, 1);
      } else {
        const w = r(17, 25), n = 6 + int(8), nm = office++ % 5; place(w, 14, (b) => { tower(b, w, 14, n, nm); b.box(w + 3, 1.1, .25, 0, 0, 12, '#c9d2cf'); for (let i = 0; i < 4; i++) tree(b, -w / 2 + (i + .5) * w / 4, 10.4, .85); }, 4, 6);
      }
    }
    // second row for depth
    for (let q = -20; q < LENGTH + 200; q += r(16, 26)) { const Z = zoneAt(Math.min(q, LENGTH - 1)).id, H = Z === 'hinjewadi' ? r(24, 60) : Z === 'peth' ? r(8, 13) : r(12, 26), w = r(10, 18), x = side * (Z === 'hinjewadi' ? r(44, 56) : r(28, 40)), b = at(q); const c = Z === 'hinjewadi' ? pick(['#6d96a8', '#83a9ad', '#7088a6']) : pick(WALLS); b.box(w, H, w, x, 0, -q, c); for (let f = 1; f * 3.2 < H; f++) b.box(w + .1, .9, w + .1, x, f * 3.2 - 1.4, -q, Z === 'hinjewadi' ? '#4c7488' : '#5b5a58'); }
    // street furniture
    for (let q = 8; q < LENGTH + 80; q += 26) {
      const h = halfAt(q), Z = zoneAt(Math.min(q, LENGTH - 1)).id, b = at(q), x = side * (h + .75);
      if (Z === 'fc') { tree(b, side * (h + 2.1), -q, 1.55); tree(b, side * (h + 2.1), -q - 13, 1.35); }
      else if (Z === 'hinjewadi' || Z === 'uni') { b.box(.14, 7, .14, x, 0, -q, '#8b9496'); b.box(2, .1, .14, x - side * 1, 7, -q, '#8b9496'); b.box(.8, .08, .26, x - side * 1.8, 6.94, -q, '#fff0b8', { layer: 'glow' }); if (Z === 'uni') tree(b, side * (h + 2.4), -q - 12, 1.2); }
      else { b.box(.2, 7.4, .2, x, 0, -q, '#8d8375'); b.box(1.7, .12, .12, x, 6.7, -q, '#5b5146'); for (const w of [-.7, 0, .7]) b.box(.035, .035, 26, x + w, 6.72 - .12 * Math.abs(w), -q - 13, '#221d18'); if (R() < .5) b.box(.5, .7, .4, x, 4.6, -q, '#5d6a63'); }
      for (let k = 0; k < 2; k++) if (R() < .75) person(b, side * (h + r(1.3, 3)), -q - r(3, 22), pick(['#e4578f', '#f0ead8', '#3b6fb5', '#f2a51f', '#4c9a5a', '#7d3f98']), pick(['#33384a', '#6b2a4a', '#d9d2c0']), { k: int(3), y: .16, bag: R() < .4 ? '#a8432b' : 0, cap: R() < .15 ? '#fff' : 0 });
    }
  }

  function shaniwarWada(b) {
    const st = '#9c7f5c', st2 = '#84694b';
    b.box(64, 8.4, 6, 0, 0, 0, st); for (let i = 0; i < 26; i++) b.box(1.3, .9, 6.2, -31 + i * 2.48, 8.4, 0, st2); for (let k = 0; k < 5; k++) b.box(64.1, .1, 6.1, 0, 1.4 + k * 1.5, 0, st2);
    for (const x of [-30, -8.5, 8.5, 30]) { b.cyl(3.1, 3.7, 10, x, 0, 2.2, st, { seg: 8 }); b.cyl(3.4, 3.4, .5, x, 8.2, 2.2, st2, { seg: 8 }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; b.box(1, .9, .8, x + Math.cos(a) * 2.8, 10, 2.2 + Math.sin(a) * 2.8, st2, { ry: -a }); } }
    b.box(11, 11, 1.4, 0, 0, 3.4, st); b.box(5.4, 6.2, .3, 0, 0, 4.1, '#1f130b'); b.cyl(2.7, 2.7, .3, 0, 6.05, 4.1, '#1f130b', { rx: Math.PI / 2, seg: 16 });
    for (const e of [-1, 1]) { b.box(2.5, 6.4, .2, e * 1.3, 0, 4.3, '#5d3318'); for (let i = 0; i < 12; i++) b.cyl(.02, .1, .32, e * (.5 + (i % 3) * .75), .9 + Math.floor(i / 3) * 1.4, 4.5, '#c8a04a', { rx: Math.PI / 2, seg: 5 }); }
    b.box(12, .4, 4, 0, 11, 2.4, '#5d3318'); for (let i = 0; i < 6; i++) b.box(.3, 2.4, .3, -5.5 + i * 2.2, 11.4, 4, '#5d3318'); b.taper(13, 1.5, 5, 11, 1, 0, 13.8, 2.4, '#8e3a22');
    b.box(.12, 6, .12, 0, 15, 2.4, '#4a3a2c'); b.taper(2.6, 1.5, .06, 2.0, .06, 1.35, 19.2, 2.4, '#ff7a00');
  }

  // ---- marigold strings over the old city
  for (let s = 410; s < 750; s += 34) { const b = at(s), h = halfAt(s) + 1; for (let i = 0; i <= 26; i++) { const t = i / 26; b.ball(.17, -h + t * 2 * h, 6.6 - Math.sin(t * Math.PI) * 1.2, -s, i % 2 ? '#ff8a00' : '#ffd000'); } }

  // ---- metro viaduct through University Chowk
  const pillars = [], z3 = ZONES[2].end, z4 = ZONES[3].end;
  for (let s = z3 + 24; s < z4 - 10; s += 38) if (s < JAM_AT - 66 || s > JAM_AT + 22) { const b = at(s); b.cyl(.62, .7, 8, 0, 0, -s, '#c3c0b6', { seg: 10 }); b.taper(1.6, 1.4, 1.6, 6.4, 2, 0, 8, -s, '#c3c0b6'); for (let k = 0; k < 4; k++) b.cyl(.72, .72, .3, 0, .2 + k * .6, -s, k % 2 ? '#17120d' : '#ffc21a', { seg: 10 }); pillars.push(s); }
  for (let s = z3 + 8; s < z4; s += 8) { const b = at(s); b.box(7, .8, 8.05, 0, 9.4, -s, '#d2cfc4'); for (const e of [-1, 1]) b.box(.2, 1, 8.05, e * 3.4, 10.2, -s, '#7d3f98'); }
  { const b = at(JAM_AT); const g = -JAM_AT - 5; for (const e of [-1, 1]) b.box(.22, 6.6, .22, e * 7.6, 0, g, '#444'); b.box(15.4, .24, .24, 0, 6.5, g, '#444'); for (const x of [-4.6, 4.6]) { b.box(.62, 1.7, .4, x, 4.8, g + .1, '#17120d'); b.ball(.2, x, 6.1, g + .34, '#ff2a1a', { d: 1, layer: 'glow' }); b.ball(.2, x, 5.62, g + .34, '#4a3a10', { d: 1 }); b.ball(.2, x, 5.12, g + .34, '#0f3a1c', { d: 1 }); } for (let i = 0; i < 12; i++) b.quad(.7, 3, -6.5 + i * 1.18, .008, g + 2.4, '#f4efe0', { rx: -Math.PI / 2 }); }

  // ---- patya, zone boards, speed breakers, finish
  PATYA.forEach((p, i) => { const b = at(p.s), e = i % 2 ? 1 : -1, x = e * (halfAt(p.s) + 1.9); b.box(.14, 3, .14, x - 1.6, 0, -p.s, '#5d3318'); b.box(.14, 3, .14, x + 1.6, 0, -p.s, '#5d3318'); b.box(4.7, 2.2, .1, x, 2.5, -p.s - .08, '#17120d'); b.sign(rects['patya' + i], 4.5, 2.0, x, 3.6, -p.s); });
  ZONES.forEach((z, i) => { const s = i ? ZONES[i - 1].end + 14 : 26, b = at(s), h = halfAt(s) + .7; for (const e of [-1, 1]) b.box(.3, 7.6, .3, e * h, 0, -s, '#6f7a78'); b.box(h * 2, .3, .3, 0, 7.4, -s, '#6f7a78'); if (z.id !== 'uni') { b.box(8.2, 2.7, .12, 0, 5.4, -s - .1, '#0b4d2b'); b.sign(rects['zone' + i], 8, 2.42, 0, 6.75, -s); } else { b.sign(rects['zone' + i], 6, 1.82, -4, 6.2, -s + .2); } });
  for (const z of ZONES) for (const s of z.breakers) { const b = at(s), h = halfAt(s); for (let i = 0; i < 16; i++) b.taper(h * 2 / 16, .15, 1.5, h * 2 / 16, .5, -h + (i + .5) * h * 2 / 16, 0, -s, i % 2 ? '#ffc21a' : '#17120d'); const q = s - 26, x = halfAt(q) + 1.3; at(q).box(.1, 2.4, .1, x, 0, -q, '#777'); at(q).sign(rects.slow, 2, .75, x, 2.6, -q + .06); }
  { const s = LENGTH, b = at(s), h = halfAt(s) + 1.4; for (const e of [-1, 1]) { b.box(1.8, 9, 1.8, e * h, 0, -s, '#dfe6e4'); b.box(1.9, .6, 1.9, e * h, 6, -s, '#3f7f9c'); } b.box(h * 2 + 1.8, 2.6, 1.4, 0, 8.4, -s, '#0e2a3c'); b.sign(rects.itpark, 13, 2.17, 0, 9.7, -s + .72); for (let i = 0; i < 28; i++) b.box(.5, .02, .5, -6.75 + (i % 14) * 1 + (i > 13 ? .5 : 0), .01, -s + (i > 13 ? .5 : 0), '#fff'); }

  B.forEach((b, i) => { const g = meshes(b.geos(), signMat, { cast: true }); g.userData.s = from + i * SLICE; scene.add(g); slices.push(g); });

  // ---- a metro train that slides over the chowk
  const tb = new Builder(); for (let c = 0; c < 3; c++) { const z = c * 11.4; tb.box(2.7, 2.7, 11, 0, 0, z, '#eef0f2'); tb.box(2.74, .9, 10.6, 0, 1.2, z, '#22303a'); tb.box(2.76, .3, 11, 0, .5, z, '#7d3f98'); tb.box(2.5, .2, 10.6, 0, 2.7, z, '#c9ced2'); }
  tb.box(1.8, .3, .1, 0, .6, -5.55, '#fff4cf', { layer: 'glow' });
  const train = meshes(tb.geos(), signMat, { cast: false }); train.position.y = 10.4; scene.add(train);

  // ---- sky, with Sinhgad-like hills on the horizon
  const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 24, 12), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 a,b;varying vec3 v;void main(){float t=smoothstep(-.02,.42,v.y);gl_FragColor=vec4(mix(b,a,t),1.);\n#include <colorspace_fragment>\n}' }));
  sky.renderOrder = -2; sky.frustumCulled = false; scene.add(sky);
  const hp = [], N = 60; for (let i = 0; i < N; i++) { const a0 = i / N * 6.283, a1 = (i + 1) / N * 6.283, H = (k) => 26 + 16 * Math.sin(k * 1.3) + 12 * Math.sin(k * 2.9 + 1) + (k % N === 47 ? 14 : 0); const p = (a, y) => [Math.cos(a) * 390, y, Math.sin(a) * 390]; const A = p(a0, -30), Bb = p(a1, -30), Cc = p(a1, H((i + 1) % N)), D = p(a0, H(i)); hp.push(...A, ...Bb, ...Cc, ...A, ...Cc, ...D); }
  const hg = new THREE.BufferGeometry(); hg.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
  const hills = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false, depthWrite: false })); hills.renderOrder = -1; hills.frustumCulled = false; scene.add(hills);

  return {
    pillars, sky, hills, skyU, train,
    update(s, t, far) {
      for (const g of slices) g.visible = g.userData.s + SLICE > s - 14 && g.userData.s < s + far;
      train.position.z = -(ZONES[2].end - 60 + ((t * 24) % 520)); train.visible = s > 960 && s < 1560 && -train.position.z > ZONES[2].end + 40 && -train.position.z < ZONES[3].end;
    },
  };
}

export function rainMesh() {
  const n = 420, p = new Float32Array(n * 6), R = rng(5);
  for (let i = 0; i < n; i++) { const x = (R() - .5) * 26, y = R() * 16 - 6, z = -1.5 - R() * 24; p.set([x, y, z, x + .03, y + .55, z], i * 6); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#dcecf5', transparent: true, opacity: 0, fog: false, depthWrite: false }));
  m.frustumCulled = false; const base = p.slice();
  m.userData.fall = (t, slant) => { for (let i = 0; i < n; i++) { const y = ((base[i * 6 + 1] + 6 - t * 24) % 16 + 16) % 16 - 6; p[i * 6 + 1] = y; p[i * 6 + 4] = y + .55; p[i * 6 + 5] = base[i * 6 + 5] - slant; } g.attributes.position.needsUpdate = true; };
  return m;
}

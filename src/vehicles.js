// Every vehicle, person and animal. All models face -z and sit on y = 0.
import { Builder, meshes } from './builder.js';
import { rects, signMat } from './signs.js';

const SKIN = ['#b97b4b', '#8f5a34', '#d19a6a'], HAIR = '#1a120d';
const pick = (a, i) => a[i % a.length];

export function person(b, x, z, shirt, trousers, o = {}) {
  const s = SKIN[(o.k || 0) % 3], y = o.y || 0;
  if (!o.sit) { b.box(.15, .78, .18, x - .1, y, z, trousers); b.box(.15, .78, .18, x + .1, y, z, trousers); }
  const h = y + (o.sit ? 0 : .76);
  b.taper(.46, .6, .26, .38, .24, x, h, z, shirt);
  b.box(.12, .5, .14, x - .29, h + .06, z, shirt, { rx: o.arms || 0 }); b.box(.12, .5, .14, x + .29, h + .06, z, shirt, { rx: o.arms || 0 });
  b.ball(.17, x, h + .79, z, s, { d: 1 });
  if (o.scarf) { b.ball(.2, x, h + .8, z + .01, o.scarf, { d: 1 }); b.box(.27, .07, .1, x, h + .79, z - .16, '#222'); }
  else if (o.helmet) { b.ball(.22, x, h + .83, z, o.helmet, { d: 1 }); b.box(.28, .1, .1, x, h + .78, z - .17, '#223'); }
  else if (o.cap) { b.cyl(.13, .18, .14, x, h + .87, z, o.cap); }
  else b.ball(.18, x, h + .85, z + .04, HAIR, { d: 1, sy: .8 });
  if (o.bag) b.box(.34, .42, .18, x, h + .1, z + .22, o.bag);
}

function rickshaw(b, o = {}) {
  const Y = '#ffbd12', K = '#1b1713';
  b.box(1.28, .16, 2.35, 0, .34, .05, '#2a2520');
  // front nose and mudguard
  b.taper(1.12, .62, .5, 1.0, .3, 0, .42, -1.02, K, { shift: .12 });
  b.taper(.42, .36, .62, .3, .4, 0, .3, -1.34, Y);
  b.box(1.14, .07, .52, 0, .9, -1.0, Y);
  b.cyl(.13, .13, .1, 0, .62, -1.33, '#fff6d8', { rx: Math.PI / 2, layer: 'glow', seg: 10 });
  // windshield and posts
  b.box(1.16, .66, .04, 0, .98, -.92, '#a9d4e0', { rx: .12 });
  for (const s of [-1, 1]) {
    b.box(.06, .82, .06, s * .6, .95, -.9, K, { rx: .12 });
    b.box(.05, 1.0, .05, s * .65, .74, .12, K);
    b.box(.08, .5, .95, s * .64, .42, .72, K); b.box(.09, .08, 1.0, s * .645, .86, .72, Y);
    b.box(.07, .62, .5, s * .64, .94, .98, Y);
    b.box(.14, .1, .06, s * .52, .6, 1.24, '#ff3b22', { layer: 'glow' }); b.box(.09, .1, .06, s * .39, .6, 1.24, '#ffa51f', { layer: 'glow' });
    b.box(.05, .12, .16, s * .8, 1.12, -.86, K);
  }
  // back: lower panel, window frame
  b.box(1.32, .56, .09, 0, .4, 1.17, K); b.box(1.32, .07, .11, 0, .93, 1.17, Y);
  b.box(.24, .56, .08, -.54, .98, 1.17, Y); b.box(.24, .56, .08, .54, .98, 1.17, Y); b.box(1.32, .16, .08, 0, 1.5, 1.17, Y);
  b.box(1.36, .1, .16, 0, .26, 1.24, '#8d877b');
  // canopy, softly stepped so it reads as a rounded hood
  b.box(1.42, .1, 2.3, 0, 1.62, .12, Y); b.taper(1.42, .17, 2.3, 1.12, 1.95, 0, 1.72, .12, Y); b.taper(1.12, .06, 1.95, .8, 1.6, 0, 1.89, .12, '#ffd14a');
  b.box(1.44, .05, 2.32, 0, 1.6, .12, K);
  b.wheel(.27, .14, 0, .27, -1.34); b.wheel(.27, .15, -.6, .27, .78); b.wheel(.27, .15, .6, .27, .78);
  b.box(1.1, .12, .5, 0, .62, .72, '#7a1f1a'); b.box(1.1, .5, .1, 0, .7, 1.05, '#7a1f1a');
  person(b, 0, -.28, '#b59a63', '#444', { sit: true, y: .66, k: 1 });
  if (o.hero) {
    person(b, .16, .7, '#4f8fd6', '#333', { sit: true, y: .7, k: 0 });
    b.box(.36, .26, .1, -.3, .74, .62, '#33383f'); b.box(.3, .2, .02, -.3, .78, .56, '#9fe6ff', { layer: 'glow' });
    b.sign(rects.rick, 1.16, .25, 0, .77, 1.225); b.sign(rects.plate, .56, .17, 0, .53, 1.25);
    // marigold garland across the front and back
    for (let i = -5; i <= 5; i++) { b.ball(.055, i * .115, 1.52 - .1 * Math.cos(i / 5 * 1.5), 1.25, i % 2 ? '#ff8a00' : '#ffd000'); }
  } else b.sign(rects.plate, .52, .16, 0, .6, 1.225);
}

function car(b, i) {
  const c = pick(['#f3f1ea', '#c0281e', '#2f5fa8', '#9aa1a6', '#efe9da', '#5c2a63', '#2c6e6a'], i), suv = i % 3 === 1;
  const h = suv ? .74 : .6;
  b.taper(1.72, h, 3.7, 1.62, 3.6, 0, .3, 0, c); b.box(1.76, .2, 3.76, 0, .28, 0, '#25211d');
  b.taper(1.56, .56, 2.3, 1.26, 1.6, 0, .3 + h, .18, '#1d2a33'); b.box(1.28, .06, 1.62, 0, .85 + h, .18, c);
  for (const s of [-1, 1]) {
    b.box(.34, .14, .06, s * .62, .62, 1.86, '#ff3320', { layer: 'glow' }); b.box(.36, .15, .06, s * .6, .62, -1.86, '#fff4cf', { layer: 'glow' });
    b.box(.06, .5, .07, s * .72, .32 + h, .2, c); b.box(.16, .12, .1, s * .93, .4 + h, -.75, c);
    b.wheel(.31, .2, s * .78, .31, -1.18); b.wheel(.31, .2, s * .78, .31, 1.16);
  }
  b.sign(rects.plate, .5, .15, 0, .48, 1.895);
}

function scooter(b, i) {
  const c = pick(['#d9331f', '#3aa39c', '#f4f0e4', '#2c4f9e', '#f29a1f'], i);
  b.wheel(.25, .12, 0, .25, -.62); b.wheel(.25, .12, 0, .25, .56);
  b.box(.34, .1, .7, 0, .3, -.1, '#333'); b.taper(.44, .74, .16, .3, .1, 0, .36, -.5, c, { rx: -.12 });
  b.taper(.42, .42, .86, .32, .7, 0, .38, .42, c); b.box(.34, .1, .82, 0, .8, .38, '#1c1916');
  b.box(.62, .05, .06, 0, 1.1, -.46, '#222'); b.box(.2, .13, .08, 0, 1.0, -.56, '#fff4cf', { layer: 'glow' }); b.box(.22, .08, .04, 0, .62, .87, '#ff3320', { layer: 'glow' });
  const kit = [{ scarf: '#e4578f', k: 0 }, { helmet: '#f2f2f2', k: 1 }, { k: 1 }, { scarf: '#6fc3d8', k: 2 }, { helmet: '#d9331f', k: 0 }][i % 5];
  person(b, 0, .12, pick(['#efe2c0', '#3b6fb5', '#7d3f98', '#4c9a5a', '#d8d8d8'], i), '#2e3445', { sit: true, y: .86, arms: .9, ...kit, bag: i % 3 === 1 ? '#28384d' : 0 });
  for (const s of [-1, 1]) b.box(.15, .16, .5, s * .15, .78, -.12, '#2e3445');
  if (i % 5 === 2) { person(b, 0, .56, '#c43d6b', '#542', { sit: true, y: .88, k: 2 }); b.box(.5, .36, .3, 0, .38, -.24, '#c7a46a'); }
}

function bus(b, i) {
  const c = pick(['#c5281c', '#1f7a4a', '#c5281c'], i), c2 = '#f6ead0';
  b.box(2.42, 1.0, 9, 0, .5, 0, c); b.box(2.44, .16, 9.02, 0, 1.36, 0, c2); b.box(2.38, .95, 8.9, 0, 1.5, 0, '#1c2830'); b.box(2.42, .3, 9, 0, 2.42, 0, c); b.taper(2.42, .16, 9, 2.1, 8.6, 0, 2.72, 0, c2);
  for (const s of [-1, 1]) {
    for (let k = -4; k <= 4; k++) b.box(.05, .95, .12, s * 1.2, 1.5, k * 1.08, c2);
    b.box(.3, .3, .06, s * .98, .8, 4.52, '#ff3320', { layer: 'glow' }); b.box(.34, .24, .06, s * .9, .8, -4.52, '#fff4cf', { layer: 'glow' });
    b.wheel(.48, .3, s * 1.06, .48, -2.9); b.wheel(.48, .3, s * 1.06, .48, 2.7); b.box(.12, .5, .1, s * 1.36, 1.7, -4.5, '#222');
  }
  b.box(2.2, .8, .06, 0, 1.55, 4.47, '#2b3b45'); b.box(2.42, .2, .1, 0, .42, 4.5, '#17120d');
  b.sign(rects.bus, 1.9, .34, 0, 2.55, 4.53); b.sign(rects.plate, .7, .2, 0, .95, 4.53);
}

function truck(b, i) {
  const c = pick(['#ee7a14', '#2467ab', '#ee7a14'], i), t = pick(['#195f3a', '#e6c02a', '#8d1f5c'], i);
  b.box(2.0, .2, 5.6, 0, .55, 0, '#2a2520'); b.box(2.06, 1.35, 1.5, 0, .7, -2.0, c); b.taper(1.96, .62, 1.3, 1.8, 1.0, 0, 2.05, -1.95, '#1d2a33'); b.box(2.1, .16, 1.5, 0, 2.66, -2.0, t);
  b.box(2.1, 1.35, 3.7, 0, .78, .85, t); b.box(2.16, .14, 3.76, 0, 1.4, .85, '#ffd23f'); b.box(2.16, .12, 3.76, 0, 2.08, .85, c);
  for (let k = 0; k < 5; k++) b.ball(.5, -.7 + k * .35, 2.15, -.4 + (k * 1.7) % 2.6, ['#c9a566', '#d6b679'][k % 2]);
  for (const s of [-1, 1]) {
    b.box(.26, .2, .06, s * .85, .62, 2.74, '#ff3320', { layer: 'glow' }); b.wheel(.42, .28, s * .9, .42, -1.9); b.wheel(.42, .28, s * .9, .42, 1.6);
  }
  b.sign(rects.horn, 1.9, .4, 0, 1.76, 2.72); b.sign(rects.plate, .66, .19, 0, 1.06, 2.72);
}

function tanker(b) {
  b.box(2.0, .2, 5.8, 0, .55, 0, '#2a2520'); b.box(2.06, 1.3, 1.4, 0, .7, -2.1, '#2b78b8'); b.taper(1.96, .6, 1.2, 1.8, .9, 0, 2.0, -2.05, '#1d2a33');
  b.cyl(1.02, 1.02, 4.0, 0, -.28, .8, '#dfe6ea', { rx: Math.PI / 2, seg: 14 }); b.cyl(1.05, 1.05, .16, 0, 1.64, -.5, '#2b78b8', { rx: Math.PI / 2, seg: 14 }); b.cyl(1.05, 1.05, .16, 0, 1.64, 2.0, '#2b78b8', { rx: Math.PI / 2, seg: 14 });
  for (const s of [-1, 1]) { b.box(.26, .2, .06, s * .85, .62, 2.88, '#ff3320', { layer: 'glow' }); b.wheel(.42, .28, s * .9, .42, -2.0); b.wheel(.42, .28, s * .9, .42, 1.7); }
  b.box(.09, .5, .09, .5, .5, 2.9, '#6c7a80'); b.sign(rects.water, 1.5, .34, 0, 1.75, 2.83);
}

function cart(b, i) {
  b.box(1.3, .1, 2.0, 0, .82, -.2, '#8a5a2c'); for (const s of [-1, 1]) { b.wheel(.38, .07, s * .66, .38, -.75); b.wheel(.38, .07, s * .66, .38, .4); b.box(.05, .05, .7, s * .5, .9, 1.05, '#6d441e'); }
  const c = pick([['#f7d038', '#e8b91e'], ['#e8662a', '#f28a2e'], ['#5da33a', '#79bb46']], i);
  for (let k = 0; k < 20; k++) b.ball(.17, -.46 + (k % 5) * .23, 1.0 + (k % 3) * .07, -1.0 + Math.floor(k / 5) * .4, c[k % 2]);
  b.box(.05, 1.3, .05, 0, .9, -.2, '#555'); b.cyl(.08, 1.15, .4, 0, 2.15, -.2, pick(['#d9331f', '#2c6cc0', '#e9a51c'], i)); person(b, 0, 1.45, '#ece7da', '#7a7365', { cap: '#fff', k: 1, arms: .8 });
}

export function cow(b) {
  const w = '#efe6d6', d = '#a4754b';
  b.box(.74, .74, 1.6, 0, .72, 0, w); b.ball(.42, 0, 1.44, -.45, w, { d: 1, sy: .8 }); b.box(.76, .4, .6, 0, 1.0, .35, d);
  b.box(.36, .56, .5, 0, 1.12, -.98, w, { rx: -.5 }); b.box(.34, .36, .62, 0, 1.45, -1.3, w); b.box(.3, .22, .18, 0, 1.45, -1.66, '#d9a08a');
  for (const s of [-1, 1]) {
    b.box(.15, .76, .17, s * .25, 0, -.6, w); b.box(.15, .76, .17, s * .25, 0, .62, w); b.box(.15, .1, .17, s * .25, 0, -.6, '#3a2c20'); b.box(.15, .1, .17, s * .25, 0, .62, '#3a2c20');
    b.box(.26, .1, .12, s * .3, 1.68, -1.12, d); b.cyl(.02, .07, .34, s * .19, 1.78, -1.18, '#e2752a', { rz: -s * .4, seg: 6 }); b.box(.05, .06, .05, s * .175, 1.66, -1.4, '#111');
  }
  b.box(.07, .8, .07, 0, .62, .86, w); b.ball(.1, 0, .6, .87, '#4a3626');
  for (let i = 0; i < 7; i++) { const a = i / 6 * Math.PI; b.ball(.075, Math.cos(a) * .3, 1.42 - Math.sin(a) * .36, -.86, i % 2 ? '#ff8a00' : '#ffd000'); }
}

function walker(b, i) {
  person(b, 0, 0, pick(['#e4578f', '#f0ead8', '#3b6fb5', '#f2a51f', '#4c9a5a'], i), pick(['#33384a', '#6b2a4a', '#d9d2c0'], i), { k: i, bag: i % 2 ? '#a8432b' : 0, cap: i === 1 ? '#fff' : 0 });
}

function chai(b) {
  b.cyl(.34, .25, .72, 0, 0, 0, '#c9772b', { seg: 10, layer: 'glow' }); b.cyl(.37, .33, .2, 0, .66, 0, '#fff4dc', { seg: 10, layer: 'glow' }); b.cyl(.31, .31, .03, 0, .85, 0, '#e09a4c', { seg: 10, layer: 'glow' });
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; b.box(.05, .6, .05, Math.cos(a) * .31, .04, Math.sin(a) * .31, '#ffe0b0', { layer: 'glow' }); }
}

// hw / hl are half width and half length used for collisions.
export const TYPES = {
  car: { make: car, n: 7, hw: .86, hl: 1.88, v: [10, 14], yields: .55 },
  scooter: { make: scooter, n: 5, hw: .38, hl: .9, v: [12, 17], yields: .85, weave: .7 },
  rick: { make: (b) => rickshaw(b), n: 1, hw: .7, hl: 1.45, v: [9, 13], yields: .35 },
  bus: { make: bus, n: 2, hw: 1.22, hl: 4.5, v: [7, 9], yields: .1 },
  truck: { make: truck, n: 3, hw: 1.08, hl: 2.8, v: [7, 9], yields: .2 },
  tanker: { make: tanker, n: 1, hw: 1.05, hl: 2.9, v: [7, 9], yields: .15 },
  cart: { make: cart, n: 3, hw: .75, hl: 1.35, v: [1.2, 1.8], yields: 0 },
  cow: { make: cow, n: 1, hw: .5, hl: 1.45, v: [0, 0], yields: 0 },
  walker: { make: walker, n: 5, hw: .3, hl: .3, v: [0, 0], yields: 0 },
  chai: { make: chai, n: 1 },
  hero: { make: (b) => rickshaw(b, { hero: true }), n: 1, hw: .7, hl: 1.45 },
};

const geoCache = {}, pool = {};
export function takeMesh(type, i = 0) {
  const T = TYPES[type]; i %= T.n; const key = type + i;
  if (pool[key]?.length) { const m = pool[key].pop(); m.visible = true; return m; }
  if (!geoCache[key]) { const b = new Builder(); T.make(b, i); geoCache[key] = b.geos(); }
  const m = meshes(geoCache[key], signMat); m.userData.key = key; return m;
}
export function giveMesh(m) { m.visible = false; (pool[m.userData.key] ||= []).push(m); }

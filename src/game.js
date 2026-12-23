// The simulation: no drawing here, so a bot can play thousands of metres in a blink.
import { GAME, ZONES, LENGTH, JAM_AT, zoneAt, halfAt } from './config.js';
import { TYPES } from './vehicles.js';
import { rng } from './builder.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Game {
  constructor(seed, pillars, on = () => {}) {
    this.R = rng(seed); this.on = on; this.pillars = pillars;
    this.t = 0; this.time = GAME.timeLimit; this.state = 'drive';
    this.p = { x: 0, s: 0, v: 0, vx: 0, y: 0, vy: 0, bump: 0, hw: .66, hl: 1.4 };
    this.mood = 100; this.crashes = 0; this.near = 0; this.chais = 0; this.potholesHit = 0; this.safe = 0; this.combo = 0; this.comboT = 0; this.honks = []; this.honkCool = 0;
    this.cars = []; this.walkers = []; this.id = 0; this.spawnS = 70; this.jam = false; this.zone = null; this.maxV = 0;
    this.input = { steer: 0, brake: false };
    const r = (a, b) => a + this.R() * (b - a);
    this.holes = []; this.breakers = []; this.chai = [];
    let s0 = 60;
    for (const z of ZONES) {
      for (let i = 0; i < z.potholes; i++) { const s = r(s0, z.end - 25); if (Math.abs(s - JAM_AT) > 30) this.holes.push({ s, x: r(-z.half + 1.2, z.half - 1.2), r: r(.65, 1.1), hit: false }); }
      for (const s of z.breakers) this.breakers.push({ s, hit: false });
      s0 = z.end + 10;
    }
    for (let s = 150; s < LENGTH - 60; s += r(125, 175)) { const L = zoneAt(s).lanes; this.chai.push({ s, x: L[Math.floor(this.R() * L.length)], got: false }); }
    this.add('cow', 0, 655, -1.2, { v: 0, tv: 0 }); this.add('cow', 0, 1010, 3.6, { v: 0, tv: 0 });
    for (let s = 190; s < LENGTH - 40; s += r(80, 140)) { const e = this.R() < .5 ? -1 : 1; this.walkers.push({ id: this.id++, k: Math.floor(this.R() * 5), s, x: e * (halfAt(s) + .8), dir: -e, go: false, v: 0, jump: 0, y: .16 }); }
    this.add('bus', 0, 95, -5.1, { v: 0, tv: 0, waiting: true }); this.add('bus', 1, 215, -5.1, { v: 0, tv: 0, waiting: true });
  }
  add(type, k, s, x, o = {}) {
    const T = TYPES[type], v = T.v[0] + this.R() * (T.v[1] - T.v[0]);
    const c = { id: this.id++, type, k, s, x, tx: x, vx: 0, v, tv: v, hw: T.hw, hl: T.hl, ph: this.R() * 6, yields: this.R() < T.yields, passed: false, hit: 0, ...o };
    this.cars.push(c); return c;
  }
  clear(s, x, hw, hl, me, pad = 2.5) { return !this.cars.some((c) => c !== me && Math.abs(c.x - x) < c.hw + hw + .25 && Math.abs(c.s - s) < c.hl + hl + pad); }

  spawn() {
    const p = this.p, z = zoneAt(p.s + 130), ahead = this.cars.filter((c) => c.s > p.s && c.type !== 'cow').length;
    if (p.s + 150 > LENGTH - 30 || ahead >= z.traffic) return;
    if (p.s + 135 > JAM_AT - 70 && p.s + 135 < JAM_AT + 40) return;
    const total = Object.values(z.mix).reduce((a, b) => a + b, 0); let q = this.R() * total, type = 'car'; for (const [k, w] of Object.entries(z.mix)) { if ((q -= w) < 0) { type = k; break; } }
    const s = p.s + 125 + this.R() * 45, T = TYPES[type], L = zoneAt(s).lanes; let li = Math.floor(this.R() * L.length);
    if (type === 'cart') li = this.R() < .5 ? 0 : L.length - 1;
    // never build a wall: always leave one lane open around this spot
    const taken = new Set([li]); for (const c of this.cars) if (Math.abs(c.s - s) < 13) taken.add(L.reduce((b, x, i) => (Math.abs(x - c.x) < Math.abs(L[b] - c.x) ? i : b), 0));
    if (taken.size >= L.length || !this.clear(s, L[li], T.hw, T.hl, null, 6)) return;
    // Pune special: a scooter on the wrong side
    if (type === 'scooter' && p.s > 420 && this.R() < .2 && !this.cars.some((c) => c.wrong)) { this.add(type, Math.floor(this.R() * 5), s + 20, L[L.length - 1] + .7, { v: -8, tv: -8, wrong: true, tx: L[L.length - 1] + .7, yields: false }); return; }
    this.add(type, Math.floor(this.R() * 8), s, L[li]);
  }

  makeJam() {
    this.jam = true; const L = zoneAt(JAM_AT).lanes; this.cars = this.cars.filter((c) => c.s < JAM_AT - 78 || c.s > JAM_AT + 30);
    let gap = 1; const kinds = ['car', 'car', 'rick', 'car', 'bus', 'car', 'tanker'];
    for (let row = 0; row < 5; row++) {
      const s = JAM_AT - row * 12.5; gap = clamp(gap + (this.R() < .5 ? -1 : 1), 0, 3);
      L.forEach((x, i) => { if (i === gap) return; const type = row % 2 ? 'car' : kinds[Math.floor(this.R() * kinds.length)]; this.add(type, Math.floor(this.R() * 7), s + (type === 'bus' ? -1 : this.R() * 1.5), x, { v: 0, tv: 0, jam: true, yields: false }); });
    }
    this.on('jam');
  }

  honk() {
    if (this.state !== 'drive' || this.honkCool > 0) return; this.honkCool = .38; this.on('horn'); const p = this.p;
    this.honks = this.honks.filter((t) => this.t - t < 4); this.honks.push(this.t);
    if (this.honks.length > 4) { this.moodBy(-5); this.honks = []; this.on('honkspam'); }
    for (const c of this.cars) {
      const d = c.s - p.s; if (d < 1 || d > 34 || Math.abs(c.x - p.x) > c.hw + 1.5 || c.wrong) continue;
      if (!c.yields || c.jam || c.type === 'cow') { c.shrug = this.t; continue; }
      const L = zoneAt(c.s).lanes, side = c.x >= p.x ? 1 : -1, opts = L.filter((x) => Math.abs(x - c.x) > 1 && Math.abs(x - c.x) < 4.2).sort((a, b) => side * (b - a)); const to = opts.find((x) => this.clear(c.s, x, c.hw, c.hl, c, 1.5)); if (to !== undefined) { c.tx = to; c.quick = 1; }
    }
  }
  moodBy(d) { this.mood = clamp(this.mood + d, 0, 100); }

  hit(kind, dv, mood, c) {
    const p = this.p; if (this.safe > 0) return; this.safe = 1.1; this.crashes++; this.moodBy(-mood); this.combo = 0; this.on(kind, { c, dv });
  }

  step(dt) {
    const p = this.p; this.t += dt; if (this.state === 'done') { p.v = Math.max(0, p.v - 14 * dt); p.s += p.v * dt; p.x += (0 - p.x) * dt; p.vx *= .9; this.moveCars(dt); return; }
    this.time -= dt; this.safe -= dt; this.honkCool -= dt; this.comboT -= dt; if (this.comboT < 0) this.combo = 0;
    const z = zoneAt(p.s); if (z !== this.zone) { this.zone = z; this.on('zone', z); }
    if (!this.jam && p.s > JAM_AT - 190) this.makeJam();

    // --- driving
    const drag = p.v / GAME.maxSpeed;
    if (this.input.brake) p.v = Math.max(0, p.v - GAME.brake * dt); else p.v = Math.min(GAME.maxSpeed, p.v + GAME.accel * (1.12 - drag) * dt * (p.v < 8 ? 1.7 : 1));
    const grip = (.3 + .7 * Math.min(1, p.v / 13)) * (z.rain ? .92 : 1), want = this.input.steer * GAME.steer * grip; p.vx += (want - p.vx) * Math.min(1, dt * (z.rain ? 7 : 10));
    p.x += p.vx * dt; p.s += p.v * dt; this.maxV = Math.max(this.maxV, p.v);
    const edge = halfAt(p.s) - .75; if (Math.abs(p.x) > edge) { p.x = clamp(p.x, -edge, edge); p.vx *= .3; if (p.v > 15) p.v -= 9 * dt; }
    if (p.y > 0 || p.vy > 0) { p.vy -= 22 * dt; p.y = Math.max(0, p.y + p.vy * dt); if (p.y === 0) { p.vy = 0; } }

    // the signal turns green after a few seconds, so nobody is stuck at the chowk for ever
    if (this.jam && !this.green && p.s > JAM_AT - 95) { this.jamT = (this.jamT || 0) + dt; if (this.jamT > 7) { this.green = true; for (const c of this.cars) if (c.jam) { c.jam = false; c.tv = c.type === 'bus' || c.type === 'tanker' ? 8 : 10 + this.R() * 4; c.yields = this.R() < TYPES[c.type].yields; } this.on('green'); } }

    this.moveCars(dt); if (this.R() < dt * 9) this.spawn();

    // --- vehicles
    for (const c of this.cars) {
      const dx = c.x - p.x, ds = c.s - p.s, ox = c.hw + p.hw - Math.abs(dx), os = c.hl + p.hl - Math.abs(ds);
      if (ox > 0 && os > 0) {
        const rel = p.v - c.v;
        if (ox < .42 && os > .5) { p.x -= Math.sign(dx || 1) * ox; p.vx = -Math.sign(dx || 1) * 2.5; if (rel > 4) { p.v *= .86; this.hit('scrape', rel, 6, c); } }
        else if (ds > 0) {
          p.s = c.s - c.hl - p.hl - .02; const slam = rel > 4; p.v = Math.max(0, Math.min(p.v, Math.max(0, c.v))); if (slam) { p.v *= .5; this.hit(c.type === 'cow' ? 'cow' : 'crash', rel, c.type === 'cow' ? 8 : 13, c); }
          if (c.wrong) { c.v = c.tv = 0; c.tx = c.x + 2.5; c.wrong = false; c.passed = true; } else if (!c.jam && c.type !== 'cow') c.v += Math.min(4, rel * .25);
        } else if (!c.wrong) c.v = Math.min(c.v, p.v);
      }
      if (!c.passed && ds < -c.hl * .4) {
        c.passed = true; const gap = Math.abs(dx) - c.hw - p.hw, rel = p.v - c.v;
        if (gap < .95 && rel > 5 && this.safe <= 0) { this.near++; this.combo++; this.comboT = 5; this.moodBy(2); this.on('near', { c, combo: this.combo }); }
      }
    }
    for (const s of this.pillars) if (Math.abs(s - p.s) < .7 + p.hl && Math.abs(p.x) < .68 + p.hw) { const head = p.s < s && Math.abs(p.x) < .95; if (head) { p.s = s - .7 - p.hl; if (p.v > 4) this.hit('crash', p.v, 13); p.v = 0; } p.x += Math.sign((head && this.input.steer) || p.x || 1) * dt * 9; if (!head && p.v > 6) { this.hit('scrape', p.v, 6); p.v *= .9; } }

    // --- road surface
    for (const h of this.holes) if (!h.hit && Math.abs(h.s - p.s) < h.r + .5 && Math.abs(h.x - p.x) < h.r + .42 && p.y < .1) { h.hit = true; if (p.v > 7) { p.v *= .72; p.vy = 3.2; p.y = .02; this.potholesHit++; this.moodBy(-7); this.combo = 0; this.on('pothole', h); } }
    for (const b of this.breakers) if (!b.hit && p.s > b.s - 1.2) { b.hit = true; if (p.v > 14) { p.vy = 2.5 + p.v * .17; p.y = .02; p.v *= .85; this.moodBy(-8); this.on('breaker', { big: true }); } else { p.vy = 1.6; p.y = .02; this.moodBy(3); this.on('breaker', { big: false }); } }
    for (const c of this.chai) if (!c.got && Math.abs(c.s - p.s) < 1.7 && Math.abs(c.x - p.x) < 1.5) { c.got = true; this.chais++; this.time += GAME.chaiTime; this.moodBy(10); this.on('chai', c); }
    if (this.mood > 0) this.moodBy(dt * .35);   // at zero the passenger has already decided

    if (p.s >= LENGTH) this.end('win'); else if (this.mood <= 0) this.end('quit'); else if (this.time <= 0) { this.time = 0; this.end('late'); }
  }

  moveCars(dt) {
    const p = this.p, cars = this.cars;
    for (const c of cars) {
      if (c.waiting && c.s - p.s < 52) { c.waiting = false; c.tv = 7.5; c.tx = -1.7; }
      let tv = c.tv;
      if (!c.wrong) for (const o of cars) { if (o === c || o.wrong) continue; const d = o.s - c.s; if (d > 0 && d < 24 && Math.abs(o.x - c.x) < o.hw + c.hw + .15) { const g = d - o.hl - c.hl; if (g < 7) tv = Math.min(tv, Math.max(0, o.v + (g - 3) * .8)); } }
      const dp = p.s - c.s; if (!c.wrong && dp > 0 && dp < 14 && Math.abs(p.x - c.x) < p.hw + c.hw + .3) tv = Math.min(tv, Math.max(0, p.v - 1 + (dp - 5) * .5));
      c.v += clamp(tv - c.v, -14 * dt, 4.5 * dt); c.s += c.v * dt;
      if (!c.jam && !c.wrong && c.tv > 0) {
        const L = zoneAt(c.s).lanes, half = halfAt(c.s) - c.hw - .2;
        if (Math.abs(c.tx) > half || (L.length === 3) !== !!c.n3) { c.n3 = L.length === 3; c.tx = L.reduce((b, x) => (Math.abs(x - c.x) < Math.abs(b - c.x) ? x : b), L[0]); }
        if (tv < c.tv - 2 && this.R() < dt * 1.1 && c.type !== 'cart' && Math.abs(c.s - p.s) > 9) { const to = L.filter((x) => Math.abs(x - c.x) > 1.5 && Math.abs(x - c.x) < 4.2).find((x) => this.clear(c.s, x, c.hw, c.hl, c, 5)); if (to !== undefined) c.tx = to; }
      }
      const weave = c.type === 'scooter' && !c.wrong && c.v > 4 ? Math.sin(this.t * 1.1 + c.ph) * .7 : 0, max = c.quick ? 5.5 : 2.6, want = clamp((c.tx + weave - c.x) * 2.4, -max, max) * (c.v === 0 && !c.quick ? .3 : 1);
      c.vx += (want - c.vx) * Math.min(1, dt * 6); if (!c.jam && c.type !== 'cow') c.x += c.vx * dt; if (c.quick && Math.abs(c.tx - c.x) < .3) c.quick = 0;
    }
    this.cars = cars.filter((c) => c.s > p.s - 26 && c.s < p.s + 230 || c.type === 'cow' && c.s > p.s || c.waiting);
    for (const w of this.walkers) {
      const d = w.s - p.s; if (d > 70 || d < -20) continue; const h = halfAt(w.s) + .8;
      if (!w.go && d < 46 && d > 0) w.go = true; if (!w.go || w.done) continue;
      const danger = d > -1 && d < Math.max(7, p.v * .55) && Math.abs(w.x + w.dir * 1.2 - p.x) < 2.2;
      if (danger && !w.leap) { w.leap = true; w.dir = w.x > p.x ? 1 : -1; w.jump = 0; this.on('leap', w); }
      w.v = w.leap ? 8.5 : 1.7; if (w.leap) w.jump += dt; w.x += w.dir * w.v * dt; w.y = Math.abs(w.x) > h - .8 ? .16 : 0;
      if (Math.abs(w.x) >= h + .2) { w.x = clamp(w.x, -h - .2, h + .2); w.done = true; w.leap = false; }
    }
  }

  fare() { const b = GAME.baseFare * Math.min(1, this.p.s / LENGTH); return Math.max(0, Math.round(b + this.near * 5 + this.chais * 10 - this.crashes * 8 + (this.result === 'win' ? this.time * 3 + this.mood : 0))); }
  end(result) { if (this.state !== 'drive') return; this.state = 'done'; this.result = result; this.endFare = this.fare(); this.on('end', result); }

  // A decent driver. Used for the title screen and for balancing the clock.
  bot(skill = 1) {
    const p = this.p, h = halfAt(p.s + 10) - .9; let best = 0, bc = 1e9; const look = 14 + p.v * 1.5 * skill;
    for (let x = -h; x <= h + .01; x += h / 7) {
      let cost = Math.abs(x - p.x) * .5 + Math.abs(x) * .05;
      const threat = (s, cx, hw, hl, v, w) => { const d = s - p.s - hl; if (d < -hl * 2 - 2) return; const rel = Math.max(.5, p.v - v), tt = Math.max(0, d) / rel; if (d > look && tt > 2.2) return; const cxx = cx, g = Math.abs(cxx - x) - hw - .8; if (g < 0) cost += w * (1 + 3 / (.35 + tt)); else if (g < .4) cost += w * .15; const lo = Math.min(p.x, x), hi = Math.max(p.x, x); if (d < 5 && cxx + hw + .7 > lo && cxx - hw - .7 < hi && g > 0 && Math.sign(cxx - p.x) === Math.sign(x - p.x)) cost += w * 4; };
      for (const c of this.cars) threat(c.s, c.x + c.vx * .4, c.hw, c.hl, c.v, 20);
      for (const s of this.pillars) threat(s, 0, .75, .7, 0, 25);
      for (const q of this.holes) if (!q.hit) threat(q.s, q.x, q.r - .2, .5, 0, 5 * skill);
      for (const c of this.chai) if (!c.got && c.s > p.s && c.s - p.s < 40) cost += Math.abs(c.x - x) > 1.2 ? 4 : 0;
      if (cost < bc) { bc = cost; best = x; }
    }
    const b = this.breakers.find((q) => !q.hit && q.s - p.s < 17 && q.s > p.s);
    this.input.steer = clamp((best - p.x) * 1.3, -1, 1); this.input.brake = (bc > 62 && p.v > 9) || (!!b && p.v > 13.4);
    if (bc > 40 && this.R() < .03) this.honk();
  }
}

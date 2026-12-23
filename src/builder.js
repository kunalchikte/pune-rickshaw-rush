// A tiny model kit. Everything in the game is assembled from coloured primitives
// and merged, so there are no model files to download.
import * as THREE from 'three';
import { bend } from './bend.js';

const flat = (g) => { const n = g.index ? g.toNonIndexed() : g; n.computeVertexNormals(); return n; };
const cache = new Map();
const prim = (key, make) => { if (!cache.has(key)) cache.set(key, flat(make())); return cache.get(key); };
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
const V = new THREE.Vector3(), N3 = new THREE.Matrix3(), C = new THREE.Color();

export const solidMat = bend(new THREE.MeshLambertMaterial({ vertexColors: true }));
export const glowMat = bend(new THREE.MeshBasicMaterial({ vertexColors: true }));

export class Builder {
  constructor() {
    this.L = { solid: { p: [], n: [], c: [] }, glow: { p: [], n: [], c: [] }, sign: { p: [], n: [], c: [], uv: [] } };
    this.stack = [new THREE.Matrix4()];
  }
  get top() { return this.stack[this.stack.length - 1]; }
  at(x, y, z, ry, fn) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z).premultiply(this.top);
    this.stack.push(m); fn(this); this.stack.pop(); return this;
  }
  add(geo, x, y, z, sx, sy, sz, color, o = {}) {
    const L = this.L[o.layer || 'solid'];
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(o.rx || 0, o.ry || 0, o.rz || 0)), S.set(sx, sy, sz)).premultiply(this.top);
    N3.getNormalMatrix(M);
    C.set(color);
    const pos = geo.attributes.position, nor = geo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      V.fromBufferAttribute(pos, i).applyMatrix4(M); L.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(nor, i).applyMatrix3(N3).normalize(); L.n.push(V.x, V.y, V.z);
      L.c.push(C.r, C.g, C.b);
    }
    if (o.uv) { const [a, b, c, d] = o.uv; L.uv.push(a, d, a, b, c, d, a, b, c, b, c, d); }
    return this;
  }
  // y is the BOTTOM of boxes, tapers and cylinders: easier to stack things.
  box(w, h, d, x, y, z, color, o) { return this.add(prim('box', () => new THREE.BoxGeometry(1, 1, 1)), x, y + h / 2, z, w, h, d, color, o); }
  taper(w, h, d, tw, td, x, y, z, color, o = {}) {
    const k = `t${(tw / w).toFixed(2)},${(td / d).toFixed(2)},${(o.shift || 0)}`;
    return this.add(prim(k, () => {
      const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
      for (let i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * tw / w); p.setZ(i, p.getZ(i) * td / d + (o.shift || 0)); }
      return g;
    }), x, y + h / 2, z, w, h, d, color, o);
  }
  cyl(rt, rb, h, x, y, z, color, o = {}) {
    const n = o.seg || 8, r = Math.max(rt, rb);
    return this.add(prim(`c${(rt / r).toFixed(2)},${(rb / r).toFixed(2)},${n}`, () => new THREE.CylinderGeometry(rt / r, rb / r, 1, n)), x, y + h / 2, z, r, h, r, color, o);
  }
  wheel(r, w, x, y, z) {
    this.cyl(r, r, w, x, y - w / 2, z, '#15130f', { rz: Math.PI / 2, seg: 12 });
    return this.cyl(r * .5, r * .5, w + .03, x, y - w / 2 - .015, z, '#b9b4a8', { rz: Math.PI / 2, seg: 8 });
  }
  ball(r, x, y, z, color, o = {}) { return this.add(prim('b' + (o.d || 0), () => new THREE.IcosahedronGeometry(1, o.d || 0)), x, y, z, r * (o.sx || 1), r * (o.sy || 1), r * (o.sz || 1), color, o); }
  // Quads face +z.
  quad(w, h, x, y, z, color, o) { return this.add(prim('q', () => new THREE.PlaneGeometry(1, 1)), x, y, z, w, h, 1, color, o); }
  sign(rect, w, h, x, y, z, o = {}) { return this.quad(w, h, x, y, z, '#fff', { ...o, layer: 'sign', uv: rect }); }

  geos() {
    const out = {};
    for (const [k, L] of Object.entries(this.L)) {
      if (!L.p.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(L.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(L.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(L.c, 3));
      if (L.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2));
      out[k] = g;
    }
    return out;
  }
}

export function meshes(geos, signMat, { cast = true, receive = true } = {}) {
  const g = new THREE.Group();
  for (const [k, geo] of Object.entries(geos)) {
    const m = new THREE.Mesh(geo, k === 'solid' ? solidMat : k === 'glow' ? glowMat : signMat);
    m.castShadow = cast && k === 'solid'; m.receiveShadow = receive && k === 'solid';
    m.frustumCulled = false; g.add(m);
  }
  return g;
}

export const rng = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

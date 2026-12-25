// Merges many small coloured solids into a single geometry for the uber material.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { P } from './materials.js';

const cache = new Map();
const g = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
export const sph = (a = 20, b = 13) => g(`s${a},${b}`, () => new THREE.SphereGeometry(1, a, b));
export const hemi = () => g('h', () => new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2));
export const cyl = (t = 1, b = 1, s = 20, open = false) => g(`c${t},${b},${s},${open}`, () => new THREE.CylinderGeometry(t, b, 1, s, 1, open));
export const cone = (s = 20) => g(`k${s}`, () => new THREE.ConeGeometry(1, 1, s));
export const box = (w, h, d, r = 0.02) => g(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, r > 0.03 ? 2 : 1, Math.min(r, w / 2.01, h / 2.01, d / 2.01)));
export const torus = (r, t, arc = Math.PI * 2) => g(`t${r},${t},${arc}`, () => new THREE.TorusGeometry(r, t, 10, 32, arc));
export const lathe = (pts, s = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), s);
export const tube = (pts, r, n = 24, s = 10, taper = 0) => {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), t = new THREE.TubeGeometry(c, n, r, s);
  if (taper) { // shrink rings toward the end
    const p = t.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
    for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const k = 1 - taper * i / n; for (let j = 0; j <= s; j++) { const o = i * (s + 1) + j; v.fromBufferAttribute(p, o).sub(q).multiplyScalar(k).add(q); p.setXYZ(o, v.x, v.y, v.z); } }
    t.computeVertexNormals();
  }
  return t;
};
export const plate = (pts, d, bevel = 0.03) => {
  const s = new THREE.Shape(); pts.forEach((p, i) => (i ? s.lineTo(...p) : s.moveTo(...p))); s.closePath();
  const e = new THREE.ExtrudeGeometry(s, { depth: d, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 10 }); e.translate(0, 0, -d / 2); return e;
};

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), N3 = new THREE.Matrix3(), v = new THREE.Vector3(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
export class B {
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.u = []; this.ix = []; }
  // o: r roughness, m metal, e emissive, p pattern name, at, rot, s (number or [x,y,z]), uv scale
  add(geo, color, { r = 0.6, m = 0, e = 0, p = 'plain', at = [0, 0, 0], rot = [0, 0, 0], s = 1, uv = [1, 1], order = 'XYZ' } = {}) {
    const a = geo.attributes, base = this.p.length / 3; C.set(color);
    S.set(...(Array.isArray(s) ? s : [s, s, s])); M.compose(V.set(...at), Q.setFromEuler(E.set(rot[0], rot[1], rot[2], order)), S); N3.getNormalMatrix(M);
    for (let i = 0; i < a.position.count; i++) {
      v.fromBufferAttribute(a.position, i).applyMatrix4(M); this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(a.normal, i).applyMatrix3(N3).normalize(); this.n.push(v.x, v.y, v.z);
      this.c.push(C.r, C.g, C.b); this.m.push(m, r, e, P[p]); this.u.push(a.uv ? a.uv.getX(i) * uv[0] : 0, a.uv ? a.uv.getY(i) * uv[1] : 0);
    }
    const flip = M.determinant() < 0, ix = geo.index, n = ix ? ix.count : a.position.count;
    for (let i = 0; i < n; i += 3) { const x = ix ? ix.getX(i) : i, y = ix ? ix.getX(i + 1) : i + 1, z = ix ? ix.getX(i + 2) : i + 2; flip ? this.ix.push(base + x, base + z, base + y) : this.ix.push(base + x, base + y, base + z); }
    return this;
  }
  build() {
    const o = new THREE.BufferGeometry(), f = (k, a, n) => o.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('aMat', this.m, 4); f('uv', this.u, 2); o.setIndex(this.ix); o.computeBoundingSphere(); return o;
  }
}
export const candy = (b, pts, r, o = {}) => b.add(tube(pts, r, o.n || 30, 12), 0xffffff, { p: 'candy', r: 0.16, uv: [o.k || 7, 1], ...o });
export const HOOK = (h, w) => [[0, 0, 0], [0, h * 0.4, 0], [0, h * 0.72, 0], [w * 0.12, h * 0.92, 0], [w * 0.5, h, 0], [w * 0.88, h * 0.92, 0], [w, h * 0.76, 0]];
export function bow(b, at, s, color, rot = [0, 0, 0]) {
  const o = { r: 0.3, m: 0.3 }, [x, y, z] = at;
  for (const k of [-1, 1]) b.add(torus(0.5, 0.13), color, { ...o, at: [x + k * 0.5 * s, y + 0.12 * s, z], rot: [rot[0], rot[1], k * 0.35], s: [s, s * 0.6, s * 1.6] });
  b.add(sph(12, 8), color, { ...o, at: [x, y + 0.08 * s, z], s: 0.24 * s });
}

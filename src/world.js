// Turns a level description into meshes: geometry, baked light, probe map, props, doors.
import * as THREE from 'three';
import { CS } from './grid.js';
import { SCALE } from './textures.js';
import { U, levelMaterial, uberMaterial, needleMaterial, glowMaterial, skyMaterial } from './materials.js';
import { B, box, sph, torus, tube, bow, candy } from './geo.js';
import { PROPS } from './props.js';

const mats = {}, lvl = n => (mats[n] ||= levelMaterial(n));
export const shared = { uber: null, needle: {}, glow: [] };
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const tick = () => new Promise(r => setTimeout(r));
export const MOON = new THREE.Vector3(0.4, 0.55, -0.6).normalize();

export async function buildWorld(L, progress = () => {}) {
  const g = L.grid, group = new THREE.Group(), flames = [], glows = [], colliders = [], flicker = [], animated = [];
  shared.uber ||= uberMaterial(); const uber = shared.uber;
  // ---- props first: they contribute lights and colliders
  const byKind = {};
  for (const p of L.props) (byKind[p.kind + (p.w ? `${p.w}x${p.h}` : '')] ||= []).push(p);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), s3 = new THREE.Vector3(), col = new THREE.Color();
  for (const list of Object.values(byKind)) {
    const b = new B(), info = PROPS[list[0].kind](b, list[0]), geo = b.build();
    const im = new THREE.InstancedMesh(geo, uber, list.length); im.castShadow = im.receiveShadow = true;
    let nm = null;
    if (info.needles) { const k = info.snow ? 1.3 : 0.35; shared.needle[k] ||= needleMaterial(k); nm = new THREE.InstancedMesh(info.needles, shared.needle[k], list.length); nm.castShadow = nm.receiveShadow = true; }
    list.forEach((p, i) => {
      const x = p.x * CS, z = p.z * CS, y = p.y ?? g.f[g.cellAt(x, z)], s = p.s || 1, rot = p.rot ?? (info.needles ? i * 2.1 : 0);
      m4.compose(v.set(x, y, z), q.setFromAxisAngle(up, rot), s3.setScalar(s)); im.setMatrixAt(i, m4); nm?.setMatrixAt(i, m4);
      const at = (a, b2, c) => new THREE.Vector3(a, b2, c).applyMatrix4(m4);
      for (const f of info.flames || []) flames.push([at(f[0], f[1], f[2]), f[3] * s, f[4] * s, f[5] ?? 0xffffff, 1]);
      for (const f of info.glows || []) glows.push([at(f[0], f[1], f[2]), f[3] * s, f[3] * s, f[4], f[5]]);
      if (info.light) { const l = info.light, w = at(l[0], l[1], l[2]), k = Math.min(s, 2); L.lights.push({ wx: w.x, wy: w.y, wz: w.z, color: l[3], power: l[4] * k, radius: l[5] * k }); if (info.flick) flicker.push({ p: w, color: l[3] }); }
      if (p.big) for (let a = 0; a < 6; a++) L.lights.push({ wx: x + Math.cos(a * 1.047) * 5, wy: y + 1.6, wz: z + Math.sin(a * 1.047) * 5, color: [[1, 0.3, 0.2], [1, 0.7, 0.3], [0.3, 1, 0.4], [0.35, 0.6, 1]][a % 4], power: 1.5, radius: 8 });
      if (info.r) colliders.push({ x, z, r: info.r * s, y, h: info.h * s });
    });
    im.computeBoundingSphere(); nm?.computeBoundingSphere(); group.add(im); if (nm) group.add(nm);
  }
  progress(0.05); await tick();
  // ---- fairy lights along flagged walls
  const bulbs = [], wires = new B(), BC = [[1, 0.12, 0.06], [1, 0.62, 0.12], [0.1, 1, 0.25], [0.15, 0.45, 1]]; let edge = 0;
  for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) {
    const i = g.i(x, z); if (g.solid[i] || !g.string[i]) continue;
    for (const [a, b] of DIRS) {
      const j = g.i(x + a, z + b); if (!g.solid[j]) continue;
      const y = g.f[i] + Math.min(g.sky[i] ? 3.4 : g.c[i] - g.f[i] - 0.35, 4), cx = (x + 0.5 + a * 0.46) * CS, cz = (z + 0.5 + b * 0.46) * CS, tx = Math.abs(b), tz = Math.abs(a), pts = [];
      const P = t => [cx + tx * t * CS, y - 0.28 * (1 - 4 * t * t), cz + tz * t * CS];
      for (let k = 0; k <= 6; k++) pts.push(P(k / 6 - 0.5)); wires.add(tube(pts, 0.011, 8, 4), 0x0c2414, { r: 0.7 });
      for (let k = 0; k < 6; k++) { const p = P((k + 0.5) / 6 - 0.5), c = BC[(k + (x + z) * 6) % 4]; bulbs.push([p, c]); if (k % 2 === 0) glows.push([new THREE.Vector3(p[0], p[1] - 0.05, p[2]), 0.55, 0.55, new THREE.Color(...c), 0.45]); }
      if (edge++ % 2 === 0) L.lights.push({ wx: cx - a * 0.5, wy: y - 0.35, wz: cz - b * 0.5, color: BC[(edge >> 1) % 4], power: 0.62, radius: 4.6 });
    }
  }
  if (bulbs.length) {
    const b = new B(); b.add(sph(8, 6), 0xffffff, { e: 4, r: 0.3, at: [0, -0.05, 0], s: [0.032, 0.05, 0.032] });
    const im = new THREE.InstancedMesh(b.build(), uber, bulbs.length); bulbs.forEach(([p, c], i) => { im.setMatrixAt(i, m4.makeTranslation(...p)); im.setColorAt(i, col.setRGB(...c)); }); im.computeBoundingSphere(); group.add(im);
    group.add(new THREE.Mesh(wires.build(), uber));
  }
  // ---- light baking
  const lights = L.lights.map(l => ({ x: l.wx ?? l.x * CS, y: l.wy ?? g.f[g.cellAt(l.x * CS, l.z * CS)] + l.y, z: l.wz ?? l.z * CS, c: l.color, p: l.power, R: l.radius }));
  const RAYS = []; for (let i = 0; i < 9; i++) { const u = (i + 0.5) / 9, r = Math.sqrt(u), a = i * 2.39996; RAYS.push([r * Math.cos(a), Math.sqrt(1 - u), r * Math.sin(a)]); }
  const out = new Float32Array(7), amb = L.ambient, sk = L.skyLight;
  const J = [[0.12, 0.05, 0.1], [-0.13, -0.05, 0.04]];
  const lightAt = (x, y, z, nx, ny, nz, near) => {
    let r = 0, gr = 0, b = 0, dx = 0, dy = 0, dz = 0, occ = 0, sky = 0;
    const tx = ny ? 1 : -nz, tz = ny ? 0 : nx; // tangent; bitangent below
    const bx = ny ? 0 : 0, by = ny ? 0 : 1, bz = ny ? 1 : 0;
    for (const [a, n, c] of RAYS) {
      const ex = tx * a + nx * n + bx * c, ey = ny * n + by * c, ez = tz * a + nz * n + bz * c, h = g.ray(x, y, z, ex, ey, ez, 9);
      if (h) occ += Math.max(0, 1 - h.t / 2.2); else if (ey > 0.05) sky++;
    }
    const ao = 1 - occ / RAYS.length * 0.95, sf = sky / RAYS.length;
    for (const l of near) {
      const ax = l.x - x, ay = l.y - y, az = l.z - z, d2 = ax * ax + ay * ay + az * az; if (d2 > l.R * l.R) continue;
      const d = Math.sqrt(d2) || 1e-3, w = 1 - d2 / (l.R * l.R), at = l.p * w * w * 2.4 / (1 + d2 * 0.32), nl = (ax * nx + ay * ny + az * nz) / d;
      let k = 0.09;
      if (nl > 0) { let vis = 0; for (const [e, f, h] of J) if (g.clear(x, y, z, l.x + e, l.y + f, l.z + h)) vis += 0.5; k += nl * vis; if (!vis) k = 0.05; }
      k *= at; r += l.c[0] * k; gr += l.c[1] * k; b += l.c[2] * k;
      const lum = k * (l.c[0] * 0.3 + l.c[1] * 0.6 + l.c[2] * 0.1) / d; dx += ax * lum; dy += ay * lum; dz += az * lum;
    }
    const tot = r * 0.3 + gr * 0.6 + b * 0.1 + amb[1] * ao + sf * sk[1]; dy += sf * sk[1] * 0.6;
    out[0] = r * (0.45 + 0.55 * ao) + amb[0] * ao + sf * sk[0]; out[1] = gr * (0.45 + 0.55 * ao) + amb[1] * ao + sf * sk[1]; out[2] = b * (0.45 + 0.55 * ao) + amb[2] * ao + sf * sk[2];
    out[3] = ao; out[4] = dx / tot; out[5] = dy / tot; out[6] = dz / tot; return out;
  };
  const nearLights = (x, y, z, pad) => lights.filter(l => (l.x - x) ** 2 + (l.y - y) ** 2 + (l.z - z) ** 2 < (l.R + pad) ** 2);
  const bufs = new Map(), newBuf = mat => ({ mat, p: [], n: [], u: [], l: [], d: [], ix: [] });
  const patch = (buf, ox, oy, oz, U_, V_, n, lu, lv, uv) => {
    const nu = Math.max(1, Math.round(lu / 0.5)), nv = Math.max(1, Math.round(lv / 0.55)), base = buf.p.length / 3;
    const mx = ox + U_[0] * lu / 2 + V_[0] * lv / 2, my = oy + V_[1] * lv / 2, mz = oz + U_[2] * lu / 2 + V_[2] * lv / 2, near = nearLights(mx, my, mz, Math.hypot(lu, lv) / 2);
    for (let b = 0; b <= nv; b++) for (let a = 0; a <= nu; a++) {
      const s = a / nu * lu, t = b / nv * lv, x = ox + U_[0] * s + V_[0] * t, y = oy + V_[1] * t, z = oz + U_[2] * s + V_[2] * t, k = 0.03;
      const o = lightAt(x + (mx - x) * k + n[0] * 0.04, y + (my - y) * k + n[1] * 0.04, z + (mz - z) * k + n[2] * 0.04, ...n, near);
      let ct = 1; if (n[1] > 0) for (const c of colliders) { const d = Math.hypot(c.x - x, c.z - z) - c.r * 0.8; if (d < 0.7 && Math.abs(c.y - y) < 0.3) ct = Math.min(ct, 0.45 + 0.55 * Math.max(0, d / 0.7)); }
      buf.p.push(x, y, z); buf.n.push(...n); buf.u.push(...uv(x, y, z)); buf.l.push(o[0] * ct, o[1] * ct, o[2] * ct, o[3] * ct); buf.d.push(o[4], o[5], o[6]);
    }
    for (let b = 0; b < nv; b++) for (let a = 0; a < nu; a++) { const i = base + b * (nu + 1) + a, w = nu + 1; (a + b) & 1 ? buf.ix.push(i, i + 1, i + w, i + 1, i + w + 1, i + w) : buf.ix.push(i, i + 1, i + w + 1, i, i + w + 1, i + w); }
  };
  const bufFor = (mat, x, z) => { const k = `${mat}|${x >> 4}|${z >> 4}`; if (!bufs.has(k)) bufs.set(k, newBuf(mat)); return bufs.get(k); };
  const wall = (buf, x, z, a, b, y0, y1) => { // face on the boundary toward (a,b), looking back into the cell
    if (y1 - y0 < 0.01) return; const n = [-a, 0, -b], u = [n[2], 0, -n[0]], S = SCALE[buf.mat];
    const ex = (x + 0.5 + a * 0.5) * CS, ez = (z + 0.5 + b * 0.5) * CS;
    patch(buf, ex - u[0] * CS / 2, y0, ez - u[2] * CS / 2, u, [0, 1, 0], n, CS, y1 - y0, (px, py, pz) => [(px * u[0] + pz * u[2]) / S, py / S]);
  };
  const flat = (buf, x, z, y, upw) => { const S = SCALE[buf.mat]; upw ? patch(buf, x * CS, y, (z + 1) * CS, [1, 0, 0], [0, 0, -1], [0, 1, 0], CS, CS, (a, b, c) => [a / S, -c / S]) : patch(buf, x * CS, y, z * CS, [1, 0, 0], [0, 0, 1], [0, -1, 0], CS, CS, (a, b, c) => [a / S, c / S]); };
  const capTex = L.sky === 'ember' ? 'hell' : 'snow';
  const nearSky = (x, z) => { for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) if (g.inside(x + a, z + b)) { const i = g.i(x + a, z + b); if (!g.solid[i] && g.sky[i]) return true; } return false; };
  let last = performance.now();
  for (let z = 0; z < g.h; z++) {
    for (let x = 0; x < g.w; x++) {
      const i = g.i(x, z), open = !g.solid[i];
      if (open) {
        flat(bufFor(g.floorT[i], x, z), x, z, g.f[i], true); if (!g.sky[i]) flat(bufFor(g.ceilT[i], x, z), x, z, g.c[i], false);
        for (const [a, b] of DIRS) {
          const j = g.i(x + a, z + b), topI = g.sky[i] ? 0 : g.c[i];
          if (g.solid[j]) wall(bufFor(g.face[j] || g.wall[i], x, z), x, z, a, b, g.f[i], g.sky[i] ? g.top[j] : topI);
          else {
            if (g.f[j] > g.f[i]) wall(bufFor(g.stepT[j] || g.wall[i], x, z), x, z, a, b, g.f[i], g.f[j]);
            if (!g.sky[j]) { const hi = g.sky[i] ? g.top[j] : g.c[i]; if (hi > g.c[j]) wall(bufFor(g.sky[i] && g.wall[j] === 'logs' ? 'logs' : g.wall[i], x, z), x, z, a, b, g.c[j], hi); }
          }
        }
      }
      if ((g.solid[i] || !g.sky[i]) && nearSky(x, z)) {
        flat(bufFor(capTex, x, z), x, z, g.top[i], true);
        for (const [a, b] of DIRS) if (g.inside(x + a, z + b)) { const j = g.i(x + a, z + b); if ((g.solid[j] || !g.sky[j]) && g.top[j] > g.top[i] + 0.01) wall(bufFor(g.face[j] || (L.sky === 'ember' ? 'hell' : 'cliff'), x, z), x, z, a, b, g.top[i], g.top[j]); }
      }
    }
    if (performance.now() - last > 60) { progress(0.05 + 0.75 * z / g.h); await tick(); last = performance.now(); }
  }
  const mesh = b => {
    const o = new THREE.BufferGeometry(), f = (k, a, n) => o.setAttribute(k, new THREE.Float32BufferAttribute(a, n));
    f('position', b.p, 3); f('normal', b.n, 3); f('uv', b.u, 2); f('aLight', b.l, 4); f('aDir', b.d, 3); o.setIndex(b.ix); o.computeBoundingSphere();
    const me = new THREE.Mesh(o, lvl(b.mat)); me.receiveShadow = true; me.castShadow = b.mat !== 'lava' && b.mat !== 'cocoa'; return me;
  };
  let nt = 0;
  for (const b of bufs.values()) { group.add(mesh(b)); if (++nt % 4 === 0) { progress(0.8 + 0.12 * nt / bufs.size); await tick(); } }
  // ---- doors
  for (const D of g.doors) {
    const w = (D.axis === 'x' ? D.h : D.w) * CS, h = D.c - D.f, cx = (D.x + D.w / 2) * CS, cz = (D.z + D.h / 2) * CS;
    if (D.secret) {
      const b = newBuf(g.wall[D.cells[0]]);
      for (const s of [-1, 1]) for (const i of D.cells) wall(b, i % g.w - (D.axis === 'x' ? s : 0), ((i / g.w) | 0) - (D.axis === 'z' ? s : 0), D.axis === 'x' ? s : 0, D.axis === 'z' ? s : 0, D.f, D.c);
      D.mesh = mesh(b); D.sink = true; group.add(D.mesh); continue;
    }
    const b = new B(), key = { red: 0xd01018, green: 0x10a040 }[D.key], base = key || 0x6a3a1c, W_ = { p: 'wood', r: 0.55 }, n = Math.round(w / 0.33);
    for (let i = 0; i < n; i++) b.add(box(w / n - 0.012, h, 0.2, 0.015), key ? (D.key === 'red' ? 0x7a0c12 : 0x0b4a22) : base, { ...W_, at: [-w / 2 + (i + 0.5) * w / n, h / 2, 0] });
    for (const y of [0.16, h - 0.16]) b.add(box(w, 0.2, 0.28, 0.02), 0x2a2420, { r: 0.45, m: 0.85, at: [0, y, 0] });
    for (const s of [-1, 1]) {
      const z = s * 0.17, R = s < 0 ? [0, Math.PI, 0] : [0, 0, 0];
      b.add(torus(0.42, 0.1), 0x1a5a2a, { p: 'fur', r: 0.85, at: [0, h * 0.58, z], rot: R }); for (let i = 0; i < 10; i++) b.add(sph(10, 8), i % 2 ? 0xd0141e : 0xffc850, { r: 0.15, m: i % 2 ? 0 : 0.9, at: [Math.cos(i * 0.628) * 0.42, h * 0.58 + Math.sin(i * 0.628) * 0.42, z + s * 0.09], s: 0.05 });
      bow(b, [0, h * 0.58 - 0.42, z + s * 0.1], 0.3, 0xd0141e, R);
      candy(b, [[-w / 2 + 0.07, 0, z], [-w / 2 + 0.07, h, z]], 0.06, { k: 9 }); candy(b, [[w / 2 - 0.07, 0, z], [w / 2 - 0.07, h, z]], 0.06, { k: 9 });
      if (key) for (const x of [-0.8, 0.8]) if (w > 2.5) b.add(sph(16, 12), key, { e: 2.6, r: 0.2, at: [x, h * 0.58, z], s: [0.13, 0.13, 0.06] }).add(torus(0.15, 0.025), 0xffc850, { r: 0.2, m: 1, at: [x, h * 0.58, z] });
    }
    const mat = uberMaterial(); mat.fx.uClipY.value = D.c + 0.02;
    D.mesh = new THREE.Mesh(b.build(), mat); D.mesh.position.set(cx, D.f, cz); D.mesh.rotation.y = D.axis === 'x' ? Math.PI / 2 : 0; D.mesh.receiveShadow = true; group.add(D.mesh);
  }
  // ---- probe map
  {
    const K = 2, w = g.w * K, h = g.h * K, A = new Float32Array(w * h * 4), Dd = new Float32Array(w * h * 4), ok = new Uint8Array(w * h);
    for (let z = 0; z < h; z++) for (let x = 0; x < w; x++) {
      const px = (x + 0.5) * CS / K, pz = (z + 0.5) * CS / K, i = g.cellAt(px, pz); if (g.solid[i]) continue;
      const y = g.f[i] + 1.1, o = lightAt(px, y, pz, 0, 1, 0, []), k = (z * w + x) * 4; let r = o[0], gg = o[1], b = o[2], dx = 0, dy = 0.35 * o[1], dz = 0;
      for (const l of nearLights(px, y, pz, 0)) { const ax = l.x - px, ay = l.y - y, az = l.z - pz, d2 = ax * ax + ay * ay + az * az, d = Math.sqrt(d2) + 1e-3, e = 1 - d2 / (l.R * l.R), at = l.p * e * e * 2 / (1 + d2 * 0.32) * (g.clear(px, y, pz, l.x, l.y, l.z) ? 0.62 : 0.07); r += l.c[0] * at; gg += l.c[1] * at; b += l.c[2] * at; const lm = at * (l.c[0] * 0.3 + l.c[1] * 0.6 + l.c[2] * 0.1) / d; dx += ax * lm; dy += ay * lm; dz += az * lm; }
      const t = r * 0.3 + gg * 0.6 + b * 0.1 + 1e-4; A.set([r, gg, b, g.sky[i]], k); Dd.set([dx / t, dy / t, dz / t, 1], k); ok[z * w + x] = 1;
    }
    for (let pass = 0; pass < 2; pass++) { const src = ok.slice(); for (let z = 1; z < h - 1; z++) for (let x = 1; x < w - 1; x++) { const i = z * w + x; if (src[i]) continue; let n = 0; const a = [0, 0, 0, 0, 0, 0]; for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) { const j = i + b * w + c; if (src[j]) { n++; for (let e = 0; e < 3; e++) { a[e] += A[j * 4 + e]; a[e + 3] += Dd[j * 4 + e]; } } } if (n) { ok[i] = 1; for (let e = 0; e < 3; e++) { A[i * 4 + e] = a[e] / n; Dd[i * 4 + e] = a[e + 3] / n; } } } }
    const tx = a => { const H = new Uint16Array(a.length); for (let i = 0; i < a.length; i++) H[i] = THREE.DataUtils.toHalfFloat(a[i]); const t = new THREE.DataTexture(H, w, h, THREE.RGBAFormat, THREE.HalfFloatType); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
    U.uProbe.value.dispose(); U.uProbeD.value.dispose(); U.uProbe.value = tx(A); U.uProbeD.value = tx(Dd); U.uPS.value.set(g.w * CS, g.h * CS);
    L.probe = (x, z) => { const a = Math.min(w - 1, Math.max(0, (x / CS * K) | 0)), b = Math.min(h - 1, Math.max(0, (z / CS * K) | 0)), k = (b * w + a) * 4; return [A[k], A[k + 1], A[k + 2]]; };
  }
  progress(0.95); await tick();
  // ---- flames, glows, shafts
  if (L.snow) for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) { const i = g.i(x, z); if (L.name === 'The Workshop' && !g.solid[i] && g.sky[i] && x > 17 && x < 26 && (x + z) % 3 === 0) glows.push([new THREE.Vector3((x + 0.5) * CS, 0, (z + 0.5) * CS), 2.6, 8, 0x3a5a90, 0.13, 2]); }
  const quad = new THREE.PlaneGeometry(1, 1);
  [[0, glows.filter(f => !f[5])], [1, flames], [2, glows.filter(f => f[5] === 2)]].forEach(([k, list]) => {
    if (!list.length) return; const im = new THREE.InstancedMesh(quad, (shared.glow[k] ||= glowMaterial(k)), list.length);
    list.forEach((f, i) => { im.setMatrixAt(i, m4.compose(f[0], q.identity(), s3.set(f[1], f[2], 1))); im.setColorAt(i, (f[3].isColor ? col.copy(f[3]) : col.set(f[3])).multiplyScalar(f[4])); }); im.frustumCulled = false; im.renderOrder = 5; group.add(im);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 24), skyMaterial(L.sky)); sky.frustumCulled = false; sky.renderOrder = -10; group.add(sky);
  // nav: cells filled by large props
  const blocked = new Uint8Array(g.w * g.h);
  for (const c of colliders) for (let z = 0; z < g.h; z++) for (let x = 0; x < g.w; x++) if (Math.hypot((x + 0.5) * CS - c.x, (z + 0.5) * CS - c.z) < c.r + 0.25) blocked[g.i(x, z)] = 1;
  progress(1);
  return { group, colliders, flicker, blocked, sky, lights: lights.length, dispose() { group.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); sky.material.dispose(); for (const D of g.doors) if (!D.sink) D.mesh.material.dispose(); } };
}

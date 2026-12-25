// Scenery. Each entry builds one geometry that is then instanced around the level.
// Returned extras: r/h collider, light, flames [x,y,z,w,h], glows [x,y,z,size,colour], needles.
import * as THREE from 'three';
import { B, sph, hemi, cyl, cone, box, torus, lathe, tube, plate, candy, HOOK, bow } from './geo.js';

const GOLD = { r: 0.22, m: 1 }, IRON = { r: 0.55, m: 0.7 };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function present(b, x, y, z, w, h, d, c, rib, rot = 0) {
  const q = (dx, dz) => [x + dx * Math.cos(rot) + dz * Math.sin(rot), z - dx * Math.sin(rot) + dz * Math.cos(rot)];
  b.add(box(w, h, d, 0.02), c, { r: 0.32, at: [x, y + h / 2, z], rot: [0, rot, 0] });
  b.add(box(w * 0.18, h + 0.012, d + 0.012, 0.01), rib, { r: 0.25, m: 0.5, at: [x, y + h / 2, z], rot: [0, rot, 0] });
  b.add(box(w + 0.012, h + 0.012, d * 0.18, 0.01), rib, { r: 0.25, m: 0.5, at: [x, y + h / 2, z], rot: [0, rot, 0] });
  const [a, c2] = q(0, 0); bow(b, [a, y + h, c2], w * 0.45, rib, [0, rot, 0]);
}

// Needle cards: tiers of drooping, slightly bent branches.
function needles(H, W, tiers, seed) {
  const pos = [], nor = [], uv = [], col = [], ix = [], rnd = rng(seed);
  for (let t = 0; t < tiers; t++) {
    const k = t / (tiers - 1), y0 = H * (0.13 + 0.8 * Math.pow(k, 0.92)), L = W * (1.06 - k * 0.94) + 0.1, n = Math.round(13 - k * 7);
    for (let i = 0; i < n; i++) {
      const a = (i + rnd() * 0.5) / n * Math.PI * 2 + t * 1.9, l = L * (0.82 + rnd() * 0.32), wd = l * 0.36 + 0.06, dr = 0.28 + rnd() * 0.2 - k * 0.35, ca = Math.cos(a), sa = Math.sin(a), sh = 0.5 + rnd() * 0.3, b0 = pos.length / 3;
      for (let s = 0; s <= 3; s++) for (const e of [-1, 0, 1]) {
        const u = s / 3, r = u * l, y = y0 + 0.12 * L - dr * r - u * u * 0.12 * l - Math.abs(e) * wd * 0.35;
        pos.push(ca * r - sa * e * wd, y, sa * r + ca * e * wd); nor.push(ca * 0.5, 0.75, sa * 0.5); uv.push(e * 0.5 + 0.5, u);
        const c = sh * (0.35 + 0.95 * u); col.push(c, c, c);
      }
      for (let s = 0; s < 3; s++) for (let e = 0; e < 2; e++) { const q = b0 + s * 3 + e; ix.push(q, q + 1, q + 3, q + 1, q + 4, q + 3); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); return g;
}
const starPts = (R, r) => Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });

function flameSet(b, y = 0) { for (const [x, z, r] of [[-0.25, 0, 0.2], [0.22, 0.04, -0.3], [0, -0.05, 1.4]]) b.add(cyl(0.07, 0.08, 10), 0x3a2010, { p: 'ember', r: 0.9, at: [x, y + 0.1, z], rot: [Math.PI / 2, 0, r + Math.PI / 2], s: [1, 0.8, 1] }); }

export const PROPS = {
  tree(b) { // decorated
    const H = 3.1, W = 1.25, rnd = rng(9), cs = [0xc9101c, 0xe8b23a, 0x1d5fd0, 0xd8dde6, 0x9b1fb0, 0x18a04a];
    b.add(cyl(0.5, 1, 12), 0x4a2c16, { p: 'wood', at: [0, H * 0.42, 0], s: [0.13, H * 0.84, 0.13] });
    b.add(cyl(1, 0.8, 24), 0xa01018, { r: 0.4, at: [0, 0.14, 0], s: [0.36, 0.28, 0.36] }).add(torus(0.36, 0.03), 0xffc850, { ...GOLD, at: [0, 0.27, 0], rot: [Math.PI / 2, 0, 0] });
    const glows = [];
    for (let i = 0; i < 74; i++) {
      const k = Math.pow((i + 0.5) / 74, 1.25), y = H * (0.16 + 0.76 * k), r = (W * (1 - k * 0.93)) * 0.9 + 0.05, a = i * 2.39996, x = Math.cos(a) * r, z = Math.sin(a) * r, c = cs[i % 6], s = 0.055 + rnd() * 0.035;
      if (i % 2) { b.add(sph(14, 10), c, { r: 0.12, m: 0.75, at: [x, y - 0.1, z], s }).add(cyl(1, 1, 8), 0xffd070, { ...GOLD, at: [x, y - 0.1 + s, z], s: [0.02, 0.03, 0.02] }); }
      else { const q = [0xff3020, 0xffb040, 0x30ff60, 0x40a0ff][(i / 2) % 4]; b.add(sph(8, 6), q, { e: 5, at: [x, y, z], s: 0.03 }); glows.push([x, y, z, 0.3, q, 0.4]); }
    }
    for (let k = 0; k < 6; k++) { // garland
      const pts = []; for (let i = 0; i <= 14; i++) { const t = (k + i / 14) / 6.2, a = t * 38, r = W * (1 - t * 0.93) * 0.88 + 0.05; pts.push([Math.cos(a) * r, H * (0.15 + 0.77 * t) - 0.04 * Math.sin(i * 1.4), Math.sin(a) * r]); }
      b.add(tube(pts, 0.022, 50, 5), 0xffcf60, GOLD);
    }
    b.add(plate(starPts(0.27, 0.115), 0.05, 0.03), 0xffc030, { r: 0.2, m: 0.6, e: 2.4, at: [0, H + 0.12, 0] });
    glows.push([0, H + 0.12, 0, 1.9, 0xffb040, 0.7]);
    return { r: 0.75, h: 3, needles: needles(H, W, 15, 5), glows, light: [0, 1.6, 0, [1, 0.6, 0.3], 1.1, 6.5] };
  },
  pine(b) {
    b.add(cyl(0.4, 1, 12), 0x3a2414, { p: 'wood', r: 0.9, at: [0, 2.1, 0], s: [0.2, 4.2, 0.2] }).add(sph(), 0xe8f0ff, { p: 'snow', r: 0.8, at: [0, -0.03, 0], s: [0.75, 0.16, 0.75] });
    return { r: 0.45, h: 4, needles: needles(4.8, 1.55, 15, 21), snow: true };
  },
  gifts(b) {
    present(b, 0, 0, 0, 0.6, 0.42, 0.5, 0xa80c18, 0xffcf60, 0.3); present(b, -0.52, 0, 0.26, 0.36, 0.34, 0.36, 0x0d5a2c, 0xe8e2d0, 0.9);
    present(b, 0.48, 0, 0.3, 0.34, 0.22, 0.44, 0x1a3f9a, 0xd8dde6, -0.4); present(b, 0.02, 0.44, 0, 0.3, 0.26, 0.28, 0xd9c9a4, 0xb01020, 0.8);
    return { r: 0.62, h: 0.8 };
  },
  lamp(b) {
    b.add(lathe([[0.2, 0], [0.2, 0.08], [0.13, 0.13], [0.09, 0.4], [0.05, 0.5], [0.045, 2.2], [0.09, 2.26], [0.05, 2.32]]), 0x15221c, { ...IRON });
    const g = []; for (let i = 0; i <= 40; i++) { const a = i * 0.75; g.push([Math.cos(a) * 0.065, 0.5 + i * 0.042, Math.sin(a) * 0.065]); }
    b.add(tube(g, 0.022, 160, 6), 0x9d0d16, { r: 0.35 });
    b.add(cyl(0.2, 0.13, 6), 0xffb050, { e: 3.6, at: [0, 2.52, 0], s: [0.85, 0.36, 0.85] });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; b.add(cyl(1, 1, 6), 0x15221c, { ...IRON, at: [Math.sin(a) * 0.15, 2.52, Math.cos(a) * 0.15], rot: [Math.cos(a) * 0.17, 0, -Math.sin(a) * 0.17], s: [0.012, 0.4, 0.012] }); }
    b.add(cone(6), 0x15221c, { ...IRON, at: [0, 2.8, 0], s: [0.26, 0.22, 0.26] }).add(hemi(), 0xeef4ff, { p: 'snow', r: 0.8, at: [0, 2.76, 0], s: [0.2, 0.15, 0.2] }).add(sph(), 0xffc850, { ...GOLD, at: [0, 2.95, 0], s: 0.035 });
    bow(b, [0, 2.05, 0.09], 0.24, 0xc0101a); for (const s of [-1, 1]) b.add(box(0.07, 0.3, 0.02), 0xc0101a, { r: 0.35, at: [s * 0.06, 1.9, 0.1], rot: [0, 0, s * 0.2] });
    return { r: 0.24, h: 2.9, glows: [[0, 2.52, 0, 1.9, 0xff9838, 0.8]], light: [0, 2.45, 0, [1, 0.58, 0.24], 1.7, 9.5] };
  },
  lantern(b) {
    b.add(box(0.3, 0.05, 0.3), 0x2a2018, IRON).add(cyl(1, 1, 12), 0xf5e6c8, { e: 0.6, at: [0, 0.15, 0], s: [0.07, 0.24, 0.07] }).add(box(0.32, 0.05, 0.32), 0x2a2018, { ...IRON, at: [0, 0.5, 0] }).add(cone(4), 0x2a2018, { ...IRON, at: [0, 0.6, 0], s: [0.22, 0.16, 0.22], rot: [0, Math.PI / 4, 0] }).add(torus(0.08, 0.012), 0xd0a050, { ...GOLD, at: [0, 0.74, 0] });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.add(box(0.025, 0.46, 0.025), 0x2a2018, { ...IRON, at: [x * 0.13, 0.27, z * 0.13] });
    return { r: 0.2, h: 0.7, flames: [[0, 0.24, 0, 0.12, 0.24]], glows: [[0, 0.34, 0, 1.3, 0xff8a30, 0.8]], light: [0, 0.55, 0, [1, 0.5, 0.18], 1.1, 6] };
  },
  fireplace(b) { // back against z=0, opening toward +z
    const st = { p: 'stone', r: 0.85 };
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(box(0.44, 0.36, 0.6, 0.06), [0x5c5550, 0x4c4745, 0x67605a][(i + (s > 0 ? 1 : 0)) % 3], { ...st, at: [s * 0.86, 0.18 + i * 0.36, 0], rot: [0, i * 0.03 * s, 0] });
    b.add(box(2.2, 0.32, 0.62, 0.06), 0x5a5350, { ...st, at: [0, 1.58, 0] }).add(box(2.6, 0.13, 0.82, 0.03), 0x4a2814, { p: 'wood', r: 0.55, at: [0, 1.81, 0.06] }).add(box(1.4, 1.5, 0.1), 0x0c0806, { p: 'stone', r: 1, at: [0, 0.75, -0.24] }).add(box(2.4, 0.1, 1, 0.03), 0x3d3836, { ...st, at: [0, 0.03, 0.15] });
    b.add(box(1.7, 1.9, 0.46, 0.05), 0x5a5350, { ...st, at: [0, 2.8, -0.06] });
    for (let i = 0; i < 4; i++) { const x = -0.8 + i * 0.53, c = i % 2 ? 0x0f6a30 : 0xb5101c; b.add(box(0.2, 0.36, 0.09, 0.04), c, { p: 'knit', r: 0.9, at: [x, 1.52, 0.42] }).add(box(0.32, 0.17, 0.09, 0.04), c, { p: 'knit', r: 0.9, at: [x + 0.07, 1.32, 0.42] }).add(box(0.24, 0.12, 0.12, 0.04), 0xf2efe6, { p: 'fur', r: 0.95, at: [x, 1.7, 0.42] }); }
    b.add(torus(0.42, 0.1), 0x1b4a26, { p: 'fur', r: 0.8, at: [0, 2.75, 0.24] }); for (let i = 0; i < 9; i++) b.add(sph(10, 8), 0xc4141e, { r: 0.15, at: [Math.cos(i * 0.7) * 0.42, 2.75 + Math.sin(i * 0.7) * 0.42, 0.34], s: 0.04 }); bow(b, [0, 2.36, 0.35], 0.28, 0xc4141e);
    for (const x of [-0.95, 0.95]) b.add(cyl(1, 1, 10), 0xf5ecd8, { r: 0.5, e: 0.25, at: [x, 2.0, 0.15], s: [0.045, 0.26, 0.045] });
    flameSet(b, 0.12);
    return { r: 0.85, h: 3, flames: [[0, 0.16, 0, 1.15, 1.25], [-0.25, 0.16, 0.06, 0.7, 0.8], [0.28, 0.16, 0.06, 0.6, 0.7], [-0.95, 2.1, 0.15, 0.09, 0.2], [0.95, 2.1, 0.15, 0.09, 0.2]], glows: [[0, 0.7, 0.3, 2.6, 0xff6a1c, 0.6]], light: [0, 0.9, 0.95, [1, 0.42, 0.12], 2.5, 10], flick: 1 };
  },
  sign(b) {
    b.add(box(1.9, 0.5, 0.07), 0x5a3218, { p: 'wood', r: 0.6, at: [0, 3.35, 0] }); candy(b, [[-1, 3.62, 0.03], [0, 3.66, 0.03], [1, 3.62, 0.03]], 0.04); candy(b, [[-1, 3.08, 0.03], [0, 3.05, 0.03], [1, 3.08, 0.03]], 0.04);
    for (let i = 0; i < 5; i++) b.add(plate(starPts(0.13, 0.055), 0.02, 0.012), 0xffc850, { ...GOLD, at: [-0.7 + i * 0.35, 3.35, 0.05] });
    return {};
  },
  bench(b) {
    const w = { p: 'wood', r: 0.6 };
    b.add(box(2, 0.1, 0.85, 0.03), 0x7a4a24, { ...w, at: [0, 0.92, 0] }); for (const x of [-0.85, 0.85]) for (const z of [-0.32, 0.32]) b.add(box(0.13, 0.9, 0.13), 0x5a3418, { ...w, at: [x, 0.45, z] }); b.add(box(1.8, 0.07, 0.65), 0x6a3e1e, { ...w, at: [0, 0.3, 0] });
    b.add(box(0.3, 0.2, 0.2), 0xb01018, { r: 0.4, at: [-0.6, 1.07, 0.05] }); for (const x of [-0.7, -0.5]) for (const z of [-0.06, 0.16]) b.add(cyl(1, 1, 14), 0xffc850, { ...GOLD, at: [x, 1.02, z], rot: [Math.PI / 2, 0, 0], s: [0.055, 0.03, 0.055] });
    b.add(cyl(1, 1, 14), 0x15502a, { r: 0.4, at: [-0.44, 1.12, 0.05], rot: [0, 0, Math.PI / 2], s: [0.07, 0.2, 0.07] });
    b.add(cyl(0.02, 0.02, 8), 0x9a6a3a, { ...w, at: [0.1, 1, 0.1], rot: [Math.PI / 2, 0, 0.6], s: [1, 0.42, 1] }).add(box(0.2, 0.08, 0.08), 0x8a8f98, { ...IRON, r: 0.3, at: [0.22, 1.01, -0.07], rot: [0, 0.6, 0] });
    b.add(sph(), 0x9a6034, { p: 'fur', r: 0.95, at: [0.65, 1.1, 0], s: [0.13, 0.15, 0.11] }).add(sph(), 0x9a6034, { p: 'fur', r: 0.95, at: [0.65, 1.32, 0.01], s: 0.1 }); for (const s of [-1, 1]) b.add(sph(10, 8), 0x9a6034, { p: 'fur', at: [0.65 + s * 0.08, 1.41, 0], s: 0.04 }).add(sph(8, 6), 0x050505, { r: 0.1, at: [0.65 + s * 0.035, 1.34, 0.095], s: 0.014 });
    present(b, 0.2, 0.33, 0, 0.42, 0.3, 0.36, 0x0d5a2c, 0xe8c060, 0.2);
    return { r: 0.85, h: 1.1 };
  },
  shelf(b) {
    const w = { p: 'wood', r: 0.6 }, rnd = rng(31), cs = [0xb5101c, 0x15703a, 0xe8b23a, 0x2456b8, 0xe8e2d6];
    b.add(box(2, 2.3, 0.06), 0x4a2c16, { ...w, at: [0, 1.15, -0.25] }); for (const x of [-1, 1]) b.add(box(0.08, 2.4, 0.56), 0x6a3e1e, { ...w, at: [x, 1.2, 0] }); for (let i = 0; i < 4; i++) b.add(box(2, 0.06, 0.54), 0x6a3e1e, { ...w, at: [0, 0.12 + i * 0.74, 0] });
    for (let i = 0; i < 3; i++) for (let j = 0; j < 5; j++) {
      const x = -0.78 + j * 0.39, y = 0.15 + i * 0.74, c = cs[(rnd() * 5) | 0], k = (rnd() * 4) | 0;
      if (k === 0) present(b, x, y, 0, 0.28, 0.22 + rnd() * 0.15, 0.28, c, 0xffd070, rnd());
      else if (k === 1) b.add(sph(), c, { r: 0.25, at: [x, y + 0.14, 0], s: 0.14 }).add(torus(0.141, 0.012), 0xffffff, { at: [x, y + 0.14, 0], rot: [1, 0.5, 0] });
      else if (k === 2) { b.add(cyl(1, 1, 14), c, { r: 0.4, at: [x, y + 0.14, 0], s: [0.08, 0.18, 0.08] }).add(sph(), 0xe8b890, { at: [x, y + 0.29, 0], s: 0.065 }).add(cyl(1, 1, 14), 0x111111, { r: 0.4, at: [x, y + 0.39, 0], s: [0.07, 0.12, 0.07] }); }
      else b.add(cyl(1, 1, 20), c, { r: 0.4, at: [x, y + 0.13, 0], s: [0.13, 0.2, 0.13] }).add(cyl(1, 1, 20), 0xf0e8d8, { at: [x, y + 0.235, 0], s: [0.12, 0.02, 0.12] });
    }
    return { r: 0.7, h: 2.3 };
  },
  statue(b) { // nutcracker sentinel
    const g = { ...GOLD };
    b.add(box(0.9, 0.24, 0.9, 0.04), 0x0c4224, { r: 0.3, at: [0, 0.12, 0] }).add(box(0.94, 0.05, 0.94), 0xffc850, { ...g, at: [0, 0.25, 0] });
    for (const s of [-1, 1]) {
      b.add(cyl(0.12, 0.11, 18), 0x0a0a0d, { r: 0.18, at: [s * 0.16, 0.6, 0], s: [1, 0.66, 1] }).add(sph(), 0x0a0a0d, { r: 0.18, at: [s * 0.16, 0.32, 0.08], s: [0.12, 0.08, 0.2] }).add(cyl(0.13, 0.12, 18), 0xe8e4da, { r: 0.35, at: [s * 0.16, 1.05, 0], s: [1, 0.3, 1] });
      b.add(cyl(0.085, 0.085, 14), 0xaa0d18, { r: 0.25, at: [s * 0.44, 1.52, 0], s: [1, 0.62, 1] }).add(sph(), 0xffc850, { ...g, at: [s * 0.42, 1.86, 0], s: [0.17, 0.09, 0.15] }).add(sph(), 0xe8b890, { at: [s * 0.44, 1.18, 0], s: 0.085 });
      b.add(sph(), 0xf4f0e8, { r: 0.2, at: [s * 0.09, 2.17, 0.17], s: 0.05 }).add(sph(), 0x101820, { r: 0.1, at: [s * 0.09, 2.17, 0.21], s: 0.025 });
    }
    b.add(cyl(0.34, 0.28, 24), 0xaa0d18, { r: 0.25, at: [0, 1.54, 0], s: [1, 0.72, 0.8] }).add(cyl(0.3, 0.3, 24), 0xffc850, { ...g, at: [0, 1.2, 0], s: [1, 0.08, 0.82] });
    for (let i = 0; i < 4; i++) b.add(sph(10, 8), 0xffc850, { ...g, at: [0, 1.32 + i * 0.14, 0.255], s: 0.028 }).add(box(0.36, 0.025, 0.02), 0xffc850, { ...g, at: [0, 1.32 + i * 0.14, 0.245] });
    b.add(cyl(0.21, 0.2, 24), 0xe8b890, { r: 0.35, at: [0, 2.1, 0], s: [1, 0.42, 1] }).add(cyl(0.24, 0.22, 24), 0x0a0a0d, { r: 0.25, at: [0, 2.56, 0], s: [1, 0.52, 1] }).add(torus(0.225, 0.025), 0xffc850, { ...g, at: [0, 2.33, 0], rot: [Math.PI / 2, 0, 0] }).add(plate(starPts(0.12, 0.05), 0.02, 0.01), 0xffc850, { ...g, at: [0, 2.56, 0.24] });
    b.add(box(0.2, 0.09, 0.1), 0xfdfaf0, { r: 0.2, at: [0, 2.0, 0.17] }).add(box(0.24, 0.26, 0.12, 0.05), 0xf0ede4, { p: 'fur', r: 0.9, at: [0, 1.83, 0.18] }).add(sph(), 0xf0ede4, { p: 'fur', at: [0, 2.075, 0.2], s: [0.15, 0.035, 0.05] }).add(sph(), 0xe8b890, { at: [0, 2.13, 0.22], s: 0.035 });
    b.add(cyl(0.02, 0.025, 10), 0xffc850, { ...g, at: [0.5, 1.35, 0.14], s: [1, 2.1, 1] }).add(sph(), 0xc4141e, { r: 0.15, at: [0.5, 2.45, 0.14], s: 0.07 });
    return { r: 0.52, h: 2.8 };
  },
  crate(b) {
    const w = { p: 'wood', r: 0.75 }; b.add(box(1, 1, 1, 0.02), 0x7a4e28, { ...w, at: [0, 0.5, 0] });
    for (const s of [-1, 1]) for (const t of [-1, 1]) b.add(box(0.12, 1.04, 0.12), 0x5a3418, { ...w, at: [s * 0.48, 0.5, t * 0.48] }).add(box(1.04, 0.12, 0.12), 0x5a3418, { ...w, at: [0, 0.5 + s * 0.47, t * 0.48] }).add(box(0.12, 0.12, 1.04), 0x5a3418, { ...w, at: [s * 0.48, 0.5 + t * 0.47, 0] });
    for (let i = 0; i < 9; i++) b.add(sph(14, 10), [0xc4141e, 0xffc850, 0x15703a][i % 3], { r: 0.14, m: 0.7, at: [(i % 3 - 1) * 0.26, 1.02 + (i % 2) * 0.05, ((i / 3 | 0) - 1) * 0.26], s: 0.13 });
    return { r: 0.62, h: 1.1 };
  },
  snowpile(b) { b.add(sph(), 0xe8f0ff, { p: 'snow', r: 0.8, s: [1.1, 0.75, 0.9] }).add(sph(), 0xe8f0ff, { p: 'snow', r: 0.8, at: [0.8, 0, 0.4], s: [0.7, 0.42, 0.6] }).add(sph(), 0xe8f0ff, { p: 'snow', r: 0.8, at: [-0.7, 0, 0.35], s: [0.6, 0.5, 0.6] }); return { r: 0.95, h: 0.7 }; },
  vat(b) {
    b.add(lathe([[0.62, 0], [0.86, 0.12], [0.9, 1.4], [0.96, 1.46], [0.9, 1.52], [0.82, 1.46], [0.8, 1.3]], 32), 0x9a4a22, { r: 0.28, m: 0.95 }).add(cyl(1, 1, 32), 0x3a1a0a, { r: 0.15, e: 0.35, at: [0, 1.36, 0], s: [0.82, 0.02, 0.82] });
    for (const y of [0.3, 0.8, 1.3]) b.add(torus(0.895, 0.03), 0xd8a040, { ...GOLD, at: [0, y, 0], rot: [Math.PI / 2, 0, 0] }); for (let i = 0; i < 12; i++) b.add(sph(8, 6), 0xd8a040, { ...GOLD, at: [Math.cos(i * 0.524) * 0.9, 0.8, Math.sin(i * 0.524) * 0.9], s: 0.05 });
    b.add(tube([[0, 4.9, 0.5], [0, 3, 0.5], [0, 2.4, 0.4], [0, 2.1, 0.15], [0, 1.9, 0]], 0.13, 24, 14), 0x7a3a1c, { r: 0.3, m: 0.95 }); for (let i = 0; i < 7; i++) b.add(box(0.17, 0.13, 0.17, 0.04), 0xf5efe6, { r: 0.8, at: [Math.cos(i * 2.4) * 0.5 * (i / 7 + 0.2), 1.39, Math.sin(i * 2.4) * 0.6 * (i / 7 + 0.2)], rot: [0, i, 0.1] });
    return { r: 1, h: 1.5, light: [0, 1.9, 0, [1, 0.5, 0.2], 0.7, 5] };
  },
  sleigh(b) {
    const red = { r: 0.22, m: 0.15 }; b.add(plate([[-1.2, 0.5], [0.9, 0.5], [1.2, 0.75], [1.25, 1.2], [0.95, 1.05], [0.5, 0.95], [-0.5, 0.95], [-0.8, 1.55], [-1.35, 1.65], [-1.4, 1]], 1.1, 0.05), 0xa00c16, red);
    for (const z of [-0.5, 0.5]) { b.add(tube([[-1.5, 0.15, z], [0, 0.08, z], [1.2, 0.1, z], [1.75, 0.35, z], [1.8, 0.75, z], [1.55, 0.85, z]], 0.045, 40, 8), 0xffc850, GOLD); for (const x of [-0.9, 0, 0.9]) b.add(cyl(0.03, 0.03, 8), 0xffc850, { ...GOLD, at: [x, 0.32, z], s: [1, 0.45, 1] }); b.add(tube([[-1.4, 1.68, z * 1.2], [-0.8, 1.6, z * 1.2], [-0.45, 0.98, z * 1.2], [0.5, 0.98, z * 1.2], [1.25, 1.24, z * 1.2]], 0.035, 30, 8), 0xffc850, GOLD); }
    b.add(sph(), 0x5a3a1c, { p: 'knit', r: 0.95, at: [-0.2, 1.25, 0], s: [0.6, 0.65, 0.5] }); present(b, 0.55, 0.95, 0.1, 0.5, 0.4, 0.45, 0x0d5a2c, 0xffd070, 0.4); present(b, -0.75, 1.35, -0.1, 0.4, 0.4, 0.4, 0xd9c9a4, 0xb01020, 0.2);
    return { r: 1.35, h: 1.6 };
  },
  roof(b, { w, h }) { // pitched, snow-laden; w,h in cells
    const W = w * 2 + 0.9, D = h * 2 + 0.9, H = Math.min(W, D) * 0.34, long = W >= D, L = long ? W : D, S = long ? D : W, a = Math.atan2(H, S / 2), sl = Math.hypot(H, S / 2), ry = long ? 0 : Math.PI / 2;
    const r = (x, y, z) => (long ? [x, y, z] : [z, y, -x]);
    for (const s of [-1, 1]) {
      const e = new THREE.Euler(s * a, ry, 0, 'YXZ'), q = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromEuler(e)), R = [q.x, q.y, q.z];
      b.add(box(L, 0.14, sl + 0.25, 0.03), 0x4a2a16, { p: 'wood', r: 0.8, at: r(0, H / 2 - 0.02, s * S / 4), rot: R }).add(box(L + 0.06, 0.34, sl + 0.2, 0.16), 0xe6eeff, { p: 'snow', r: 0.8, at: r(0, H / 2 + 0.2, s * S / 4), rot: R });
      for (let i = 0; i < L * 2.2; i++) { const x = -L / 2 + 0.25 + i / 2.2, l = 0.2 + 0.35 * Math.abs(Math.sin(i * 7.3)); b.add(cone(7), 0xbfe0ff, { r: 0.06, at: r(x, -0.18 - l / 2, s * (S / 2 + 0.05)), rot: [Math.PI, 0, 0], s: [0.045, l, 0.045] }); }
      b.add(plate([[-S / 2, 0], [S / 2, 0], [0, H]], 0.12, 0.01), 0x553018, { p: 'wood', r: 0.8, at: r(s * (L / 2 - 0.42), 0, 0), rot: [0, ry + Math.PI / 2, 0] });
    }
    b.add(box(0.9, 2.2, 0.9, 0.05), 0x5a4a44, { p: 'stone', r: 0.9, at: r(L * 0.28, H * 0.9, S * 0.16) }).add(box(1.05, 0.22, 1.05, 0.1), 0xe6eeff, { p: 'snow', at: r(L * 0.28, H * 0.9 + 1.15, S * 0.16) });
    return {};
  },
  icicle(b) { for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.13 * i ** 0.7, l = 2.4 - i * 0.22; b.add(cone(6), 0x9fd4ff, { r: 0.05, e: 0.06, at: [Math.cos(a) * r, l / 2 - 0.1, Math.sin(a) * r], rot: [Math.sin(a) * 0.22, a, -Math.cos(a) * 0.22], s: [0.24 - i * 0.012, l, 0.24 - i * 0.012] }); } return { r: 0.65, h: 2 }; },
  brazier(b) {
    for (let i = 0; i < 3; i++) { const a = i * 2.094; b.add(tube([[Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], [Math.cos(a) * 0.16, 0.45, Math.sin(a) * 0.16], [Math.cos(a) * 0.32, 0.95, Math.sin(a) * 0.32]], 0.035, 12, 7), 0x1c1614, IRON); }
    b.add(lathe([[0.02, 0.72], [0.3, 0.78], [0.42, 0.95], [0.46, 1.05], [0.4, 1.02], [0.1, 0.9]]), 0x241a16, IRON); for (let i = 0; i < 7; i++) b.add(sph(8, 6), 0x1a0c08, { p: 'ember', r: 0.9, at: [Math.cos(i * 2.4) * 0.22, 1, Math.sin(i * 2.4) * 0.22], s: 0.13 });
    return { r: 0.42, h: 1.1, flames: [[0, 0.98, 0, 0.85, 1.1], [0.08, 0.98, 0.05, 0.5, 0.75]], glows: [[0, 1.35, 0, 2.1, 0xff5a18, 0.6]], light: [0, 1.6, 0, [1, 0.38, 0.1], 2.1, 9.5], flick: 1 };
  },
  throne(b) {
    const d = { p: 'stone', r: 0.7 }; b.add(box(2.6, 0.5, 1.6, 0.05), 0x2a2020, { ...d, at: [0, 0.25, 0] }).add(box(2, 0.6, 1.3, 0.08), 0x7a0c14, { p: 'knit', r: 0.9, at: [0, 0.8, 0.1] }).add(box(2.2, 3.8, 0.4, 0.08), 0x2a2020, { ...d, at: [0, 2.3, -0.6] }); for (const s of [-1, 1]) { b.add(box(0.4, 1.4, 1.4, 0.08), 0x2a2020, { ...d, at: [s * 1.15, 1, 0] }).add(sph(), 0xd8d0c0, { r: 0.6, at: [s * 1.15, 1.85, 0.5], s: [0.22, 0.25, 0.26] }); b.add(tube([[s * 0.9, 4, -0.6], [s * 1.6, 4.8, -0.6], [s * 1.5, 5.7, -0.4], [s * 0.9, 6.1, -0.2]], 0.24, 28, 12, 0.93), 0x1c1512, { p: 'wood', r: 0.5 }); }
    candy(b, [[-1, 4.25, -0.4], [0, 4.7, -0.4], [1, 4.25, -0.4]], 0.09); return { r: 1.4, h: 4 };
  },
  deadtree(b) {
    const w = { p: 'ember', r: 0.9 }; b.add(tube([[0, -0.1, 0], [0.1, 1, 0.05], [-0.08, 2, 0.1], [0.12, 3.3, 0]], 0.24, 20, 10, 0.8), 0x1a1110, w);
    for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 1.1 + i * 0.25, l = 1.5 - i * 0.12; b.add(tube([[0, y, 0], [Math.cos(a) * l * 0.5, y + 0.35, Math.sin(a) * l * 0.5], [Math.cos(a + 0.3) * l, y + 0.5 + (i % 3) * 0.2, Math.sin(a + 0.3) * l]], 0.075, 10, 6, 0.9), 0x1a1110, { p: 'wood', r: 0.9 }); if (i % 2) b.add(sph(12, 8), 0x7a0a10, { r: 0.15, m: 0.8, at: [Math.cos(a + 0.3) * l, y + 0.3 + (i % 3) * 0.2, Math.sin(a + 0.3) * l], s: 0.1 }); }
    return { r: 0.35, h: 3 };
  },
  exit(b) { // magic chimney, opening toward +z
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) b.add(box(0.55, 0.42, 0.7, 0.07), i % 2 ? 0x55504e : 0x454140, { p: 'stone', r: 0.85, at: [s * 1.12, 0.21 + i * 0.42, 0] }); b.add(box(2.9, 0.5, 0.8, 0.08), 0x55504e, { p: 'stone', r: 0.85, at: [0, 2.75, 0] }).add(box(3.2, 0.16, 1, 0.04), 0x4a2814, { p: 'wood', at: [0, 3.05, 0.05] }).add(box(1.8, 2.6, 0.08), 0x02140a, { e: 0.6, at: [0, 1.3, -0.3] });
    candy(b, [[-0.95, 0, 0.42], [-0.95, 1.6, 0.42], [-0.6, 2.35, 0.42], [0, 2.55, 0.42], [0.6, 2.35, 0.42], [0.95, 1.6, 0.42], [0.95, 0, 0.42]], 0.075, { k: 14, n: 60 }); bow(b, [0, 2.75, 0.48], 0.6, 0xc4141e); b.add(plate(starPts(0.3, 0.13), 0.05, 0.03), 0xffc030, { ...GOLD, e: 2, at: [0, 3.45, 0.1] });
    return { flames: [[0, 0, 0, 1.9, 2.5, 0x20ff70], [-0.4, 0, 0.08, 1.1, 1.7, 0x40ffa0], [0.45, 0, 0.08, 1.1, 1.5, 0x20ff60]], glows: [[0, 1.2, 0.4, 4.5, 0x18ff60, 0.55]], light: [0, 1.4, 1.2, [0.15, 1, 0.4], 3, 11], flick: 1 };
  },
};

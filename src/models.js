// Enemies, weapons, pickups and projectiles, all sculpted from primitives.
// Enemies are a map of part -> [geometry, pivot]; +z is forward, feet at y=0.
import { B, sph, hemi, cyl, cone, box, torus, lathe, tube, plate, candy, HOOK, bow } from './geo.js';
import { present } from './props.js';

const GOLD = { r: 0.22, m: 1 }, STEEL = { r: 0.3, m: 1 }, IRON = { r: 0.45, m: 0.9 };
const part = (pivot, f) => { const b = new B(); f(b); return [b.build(), pivot]; };
const eyes = (b, x, y, z, r, c, e = 4) => { for (const s of [-1, 1]) b.add(sph(12, 8), 0x080404, { r: 0.3, at: [s * x, y, z - r * 0.3], s: r * 1.5 }).add(sph(12, 8), c, { e, r: 0.2, at: [s * x, y, z + r * 0.55], s: r }); };
const teeth = (b, y, z, w, n, h, c = 0xf4ecd8, up = false, curve = 0) => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n * 2 - 1; b.add(cone(6), c, { r: 0.25, at: [t * w, y, z - t * t * curve], rot: [up ? 0 : Math.PI, 0, 0], s: [w / n * 0.95, h, w / n * 0.8] }); } };
const limbs = f => ({ l: part(f.L, b => f.draw(b, -1)), r: part(f.R, b => f.draw(b, 1)) });

function ginger() {
  const D = 0x8a4a1c, dough = { p: 'cookie', r: 0.85 }, ice = { r: 0.4, p: 'plain' }, I = 0xfaf4ea;
  const line = (b, pts, r = 0.016) => b.add(tube(pts, r, 24, 6), I, ice);
  const arms = limbs({ L: [-0.3, 1.0, 0], R: [0.3, 1.0, 0], draw(b, s) {
    b.add(sph(), D, { ...dough, at: [s * 0.16, -0.1, 0], rot: [0, 0, s * 0.62], s: [0.25, 0.13, 0.115] }).add(sph(), D, { ...dough, at: [s * 0.33, -0.23, 0], s: [0.135, 0.135, 0.115] });
    line(b, [[s * 0.22, -0.02, 0.1], [s * 0.26, -0.14, 0.125], [s * 0.22, -0.26, 0.09]]);
    if (s > 0) { candy(b, [[0.34, -0.55, 0.12], [0.34, -0.2, 0.14], [0.34, 0.3, 0.14], [0.34, 0.52, 0.18], [0.34, 0.6, 0.32], [0.34, 0.5, 0.44]], 0.035); b.add(cone(10), 0xf5efe6, { r: 0.1, at: [0.34, -0.72, 0.105], rot: [Math.PI, 0, 0], s: [0.036, 0.36, 0.036] }); }
  } });
  const legs = limbs({ L: [-0.15, 0.55, 0], R: [0.15, 0.55, 0], draw(b, s) {
    b.add(sph(), D, { ...dough, at: [s * 0.03, -0.2, 0], s: [0.165, 0.3, 0.125] }).add(sph(), D, { ...dough, at: [s * 0.05, -0.42, 0.02], s: [0.175, 0.13, 0.15] }); line(b, [[s * 0.05 - 0.15, -0.33, 0.07], [s * 0.05, -0.36, 0.14], [s * 0.05 + 0.15, -0.33, 0.07]]);
  } });
  return {
    body: part([0, 0.55, 0], b => {
      b.add(sph(), D, { ...dough, at: [0, 0.22, 0], s: [0.33, 0.38, 0.15] }); for (let i = 0; i < 3; i++) b.add(hemi(), [0xd0101c, 0x18a048, 0xe8a820][i], { r: 0.12, at: [0, 0.08 + i * 0.15, 0.135], rot: [Math.PI / 2, 0, 0], s: [0.05, 0.05, 0.05] });
      b.add(plate([[-0.02, 0.09], [0.2, 0.17], [0.2, 0.01]], 0.05, 0.015), 0xb0101c, { r: 0.4, at: [0, 0.42, 0.13] }).add(plate([[0.02, 0.09], [-0.2, 0.17], [-0.2, 0.01]], 0.05, 0.015), 0xb0101c, { r: 0.4, at: [0, 0.42, 0.13] });
    }),
    head: part([0, 1.08, 0], b => {
      b.add(sph(32, 20), D, { ...dough, at: [0, 0.24, 0], s: [0.32, 0.3, 0.16] }); line(b, Array.from({ length: 21 }, (_, i) => { const a = i * 0.3142 * 1; return [Math.cos(a) * 0.29 * (1 + 0.04 * Math.sin(i * 3)), 0.24 + Math.sin(a) * 0.27, 0.06]; }), 0.018); eyes(b, 0.12, 0.3, 0.125, 0.036, 0xff2a10, 2.6);
      for (const s of [-1, 1]) line(b, [[s * 0.2, 0.43, 0.1], [s * 0.12, 0.38, 0.15], [s * 0.05, 0.35, 0.16]], 0.017); b.add(sph(), 0x1a0804, { r: 0.8, at: [0, 0.13, 0.115], s: [0.16, 0.055, 0.045] }); teeth(b, 0.15, 0.158, 0.13, 6, 0.055, I); teeth(b, 0.105, 0.155, 0.12, 5, 0.045, I, true);
      b.add(torus(0.03, 0.008, 4), 0x3a1606, { at: [0.26, 0.42, 0.06] }).add(sph(10, 8), 0x2a1004, { p: 'cookie', r: 1, at: [0.28, 0.43, 0.03], s: [0.075, 0.07, 0.15] });
    }),
    armL: arms.l, armR: arms.r, legL: legs.l, legR: legs.r,
  };
}
function elf() {
  const SK = 0x8fa06a, G = 0x0d5a28, cl = { p: 'knit', r: 0.9 };
  const arms = limbs({ L: [-0.19, 0.86, 0], R: [0.19, 0.86, 0], draw(b, s) {
    b.add(cyl(0.05, 0.075, 14), G, { ...cl, at: [s * 0.05, -0.15, 0.03], rot: [-0.2, 0, s * 0.3], s: [1, 0.34, 1] }).add(torus(0.062, 0.025), 0xf0ede4, { p: 'fur', at: [s * 0.1, -0.31, 0.06], rot: [Math.PI / 2, 0, 0] }).add(sph(), SK, { r: 0.55, at: [s * 0.11, -0.38, 0.07], s: 0.06 });
    for (let i = 0; i < 4; i++) b.add(cone(6), 0x20180f, { r: 0.3, at: [s * 0.11 + (i - 1.5) * 0.025, -0.46, 0.1], rot: [Math.PI - 0.3, 0, 0], s: [0.012, 0.09, 0.012] });
    if (s > 0) b.add(sph(16, 12), 0x30ff60, { e: 4, at: [0.11, -0.42, 0.18], s: 0.055 });
  } });
  const legs = limbs({ L: [-0.09, 0.44, 0], R: [0.09, 0.44, 0], draw(b) {
    b.add(cyl(0.055, 0.045, 14), 0xffffff, { p: 'candy', r: 0.7, uv: [0.01, 5], at: [0, -0.19, 0], s: [1, 0.36, 1] }).add(sph(), 0x5a1a10, { r: 0.35, at: [0, -0.39, 0.05], s: [0.07, 0.055, 0.14] }); b.add(tube([[0, -0.4, 0.15], [0, -0.38, 0.23], [0, -0.3, 0.26], [0, -0.26, 0.21]], 0.03, 12, 8, 0.6), 0x5a1a10, { r: 0.35 }).add(sph(10, 8), 0xffc850, { ...GOLD, at: [0, -0.255, 0.205], s: 0.026 });
  } });
  return {
    body: part([0, 0.42, 0], b => {
      b.add(lathe([[0.25, -0.06], [0.23, 0], [0.16, 0.16], [0.17, 0.3], [0.19, 0.42], [0.09, 0.5]]), G, cl).add(torus(0.17, 0.03), 0x22120a, { r: 0.4, at: [0, 0.17, 0], rot: [Math.PI / 2, 0, 0] }).add(box(0.1, 0.09, 0.03), 0xffc850, { ...GOLD, at: [0, 0.17, 0.185] });
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.add(cone(4), 0xb0101c, { ...cl, at: [Math.sin(a) * 0.15, 0.44, Math.cos(a) * 0.14], rot: [Math.PI - 0.5 * Math.cos(a), 0, 0.5 * Math.sin(a)], s: [0.06, 0.16, 0.03] }); } for (let i = 0; i < 2; i++) b.add(sph(10, 8), 0xffc850, { ...GOLD, at: [0, 0.27 + i * 0.08, 0.17], s: 0.02 });
    }),
    head: part([0, 0.92, 0], b => {
      b.add(sph(28, 18), SK, { r: 0.55, at: [0, 0.17, 0], s: [0.185, 0.19, 0.175] }).add(sph(), SK, { r: 0.55, at: [0, 0.05, 0.05], s: [0.12, 0.08, 0.12] }).add(cone(10), SK, { r: 0.5, at: [0, 0.14, 0.21], rot: [1.75, 0, 0], s: [0.035, 0.15, 0.035] });
      for (const s of [-1, 1]) b.add(cone(10), SK, { r: 0.55, at: [s * 0.27, 0.22, -0.02], rot: [0, 0, -s * 1.2], s: [0.06, 0.26, 0.025] }).add(box(0.09, 0.025, 0.03, 0.01), 0x2a2010, { p: 'fur', at: [s * 0.075, 0.255, 0.165], rot: [0, 0, s * 0.42] }); eyes(b, 0.07, 0.2, 0.15, 0.027, 0xffd020, 5);
      b.add(sph(), 0x140604, { at: [0, 0.055, 0.13], s: [0.1, 0.035, 0.05] }); teeth(b, 0.07, 0.172, 0.08, 7, 0.036, 0xe8dca0, false, 0.03); teeth(b, 0.035, 0.17, 0.07, 6, 0.032, 0xe8dca0, true, 0.03);
      b.add(tube([[0, 0.24, 0], [0, 0.42, -0.02], [0.04, 0.56, -0.08], [0.14, 0.62, -0.14], [0.22, 0.54, -0.17]], 0.19, 24, 16, 0.86), 0xb0101c, cl).add(torus(0.18, 0.04), 0xf0ede4, { p: 'fur', r: 0.95, at: [0, 0.27, -0.005], rot: [Math.PI / 2 - 0.12, 0, 0] }).add(sph(14, 10), 0xffc850, { ...GOLD, at: [0.225, 0.5, -0.17], s: 0.045 });
    }),
    armL: arms.l, armR: arms.r, legL: legs.l, legR: legs.r,
  };
}
function nut() {
  const RED = 0xa00c16, lac = { r: 0.22 };
  const arms = limbs({ L: [-0.34, 1.42, 0], R: [0.34, 1.42, 0], draw(b, s) {
    b.add(sph(), 0xffc850, { ...GOLD, at: [0, 0.03, 0], s: [0.14, 0.07, 0.13] }); for (let i = 0; i < 7; i++) b.add(cyl(1, 1, 6), 0xffc850, { ...GOLD, at: [Math.cos(i) * 0.1, -0.05, Math.sin(i) * 0.1], s: [0.012, 0.1, 0.012] });
    b.add(cyl(0.075, 0.07, 14), RED, { ...lac, at: [0, -0.18, 0.02], s: [1, 0.34, 1] }).add(cyl(0.07, 0.065, 14), RED, { ...lac, at: [0, -0.36, 0.14], rot: [-1.2, 0, 0], s: [1, 0.32, 1] }).add(torus(0.07, 0.018), 0xffc850, { ...GOLD, at: [0, -0.41, 0.27], rot: [0.35, 0, 0] }).add(sph(), 0xf0ede8, { r: 0.5, at: [0, -0.42, 0.33], s: 0.075 });
    if (s > 0) { b.add(cyl(0.024, 0.024, 12), 0x50555c, { ...STEEL, at: [-0.06, -0.33, 0.75], rot: [Math.PI / 2, 0, 0], s: [1, 1.0, 1] }).add(box(0.07, 0.1, 0.62, 0.03), 0x5a2c12, { p: 'wood', r: 0.4, at: [-0.06, -0.37, 0.42] }).add(box(0.06, 0.17, 0.3, 0.03), 0x5a2c12, { p: 'wood', r: 0.4, at: [-0.06, -0.43, 0.02], rot: [0.25, 0, 0] }).add(cyl(0.034, 0.024, 12), 0xffc850, { ...GOLD, at: [-0.06, -0.33, 1.25], rot: [Math.PI / 2, 0, 0], s: [1, 0.06, 1] }).add(cone(6), 0xc8d0d8, { ...STEEL, at: [-0.06, -0.38, 1.38], rot: [Math.PI / 2, 0, 0], s: [0.018, 0.32, 0.018] }); }
  } });
  const legs = limbs({ L: [-0.14, 0.86, 0], R: [0.14, 0.86, 0], draw(b) {
    b.add(cyl(0.115, 0.1, 18), 0xe8e4da, { ...lac, at: [0, -0.16, 0], s: [1, 0.36, 1] }).add(cyl(0.11, 0.09, 18), 0x08080b, { r: 0.12, at: [0, -0.52, 0], s: [1, 0.46, 1] }).add(torus(0.108, 0.018), 0xffc850, { ...GOLD, at: [0, -0.31, 0], rot: [Math.PI / 2, 0, 0] }).add(sph(), 0x08080b, { r: 0.12, at: [0, -0.79, 0.06], s: [0.1, 0.07, 0.18] });
  } });
  return {
    body: part([0, 0.86, 0], b => {
      b.add(cyl(0.3, 0.24, 28), RED, { ...lac, at: [0, 0.3, 0], s: [1, 0.68, 0.78] }).add(cyl(0.265, 0.29, 28), RED, { ...lac, at: [0, -0.06, 0], s: [1, 0.12, 0.8] }).add(cyl(0.258, 0.258, 28), 0xf0ede4, { r: 0.3, at: [0, 0.04, 0], s: [1, 0.08, 0.82] }).add(box(0.12, 0.1, 0.03), 0xffc850, { ...GOLD, at: [0, 0.04, 0.215] });
      for (let i = 0; i < 5; i++) { b.add(box(0.36 - i * 0.012, 0.022, 0.025), 0xffc850, { ...GOLD, at: [0, 0.14 + i * 0.095, 0.2 + i * 0.008] }); for (const s of [-1, 0, 1]) b.add(sph(10, 8), 0xffc850, { ...GOLD, at: [s * 0.16, 0.14 + i * 0.095, 0.21 + i * 0.008 - Math.abs(s) * 0.02], s: 0.022 }); } b.add(cyl(0.12, 0.2, 20), 0xffc850, { ...GOLD, at: [0, 0.65, 0], s: [1, 0.06, 1] });
    }),
    head: part([0, 1.52, 0], b => {
      b.add(cyl(0.19, 0.18, 28), 0xe0a880, { r: 0.28, at: [0, 0.22, 0], s: [1, 0.34, 1] }).add(cyl(0.215, 0.195, 28), 0x08080b, { p: 'fur', r: 0.85, at: [0, 0.64, 0], s: [1, 0.54, 1] }).add(cyl(0.21, 0.21, 28), 0xffc850, { ...GOLD, at: [0, 0.4, 0], s: [1, 0.06, 1] }).add(plate([[-0.09, 0], [0.09, 0], [0.09, 0.1], [0, 0.17], [-0.09, 0.1]], 0.02, 0.01), 0xffc850, { ...GOLD, at: [0, 0.55, 0.22] }).add(cyl(0.02, 0.05, 10), 0xd0101c, { p: 'fur', at: [0, 1.0, 0.1], s: [1, 0.24, 1] });
      eyes(b, 0.075, 0.28, 0.165, 0.032, 0xff3a10, 5); for (const s of [-1, 1]) b.add(box(0.11, 0.032, 0.04, 0.01), 0xeae6dc, { p: 'fur', at: [s * 0.08, 0.345, 0.185], rot: [0, 0, s * 0.35] }).add(tube([[0, 0.165, 0.2], [s * 0.08, 0.15, 0.2], [s * 0.15, 0.19, 0.16]], 0.022, 10, 8, 0.7), 0xeae6dc, { p: 'fur' }).add(box(0.06, 0.32, 0.2, 0.03), 0xeae6dc, { p: 'fur', r: 0.9, at: [s * 0.185, 0.2, -0.03] });
      b.add(sph(), 0xd89070, { r: 0.3, at: [0, 0.22, 0.2], s: [0.03, 0.04, 0.04] }).add(box(0.2, 0.1, 0.04), 0x120404, { at: [0, 0.09, 0.165] }); for (let i = 0; i < 6; i++) b.add(box(0.028, 0.05, 0.02, 0.005), 0xf8f2e0, { r: 0.2, at: [-0.0775 + i * 0.031, 0.125, 0.188] });
    }),
    jaw: part([0, 1.58, 0.06], b => { b.add(box(0.2, 0.09, 0.2, 0.02), 0xe0a880, { r: 0.28, at: [0, -0.01, 0.05] }); for (let i = 0; i < 6; i++) b.add(box(0.028, 0.045, 0.02, 0.005), 0xf8f2e0, { r: 0.2, at: [-0.0775 + i * 0.031, 0.05, 0.13] }); b.add(lathe([[0.02, -0.34], [0.07, -0.24], [0.1, -0.1], [0.08, 0]], 14), 0xeae6dc, { p: 'fur', r: 0.95, at: [0, 0.02, 0.1], s: [1, 1, 0.55] }); }),
    armL: arms.l, armR: arms.r, legL: legs.l, legR: legs.r,
  };
}
function snowman() {
  const sn = { p: 'snow', r: 0.75 }, W = 0xdfeaff;
  const arms = limbs({ L: [-0.42, 1.28, 0], R: [0.42, 1.28, 0], draw(b, s) {
    const tw = { p: 'wood', r: 0.9 }; b.add(tube([[0, 0, 0], [s * 0.28, 0.05, 0.12], [s * 0.42, -0.08, 0.4], [s * 0.4, 0, 0.66]], 0.045, 20, 7, 0.5), 0x3a2210, tw); for (const [x, y, z] of [[0.52, 0.12, 0.82], [0.4, 0.17, 0.86], [0.28, 0.08, 0.82], [0.44, -0.1, 0.84]]) b.add(tube([[s * 0.4, 0, 0.62], [s * (x + 0.4) / 2, y * 0.6, 0.72], [s * x, y, z]], 0.02, 8, 6, 0.8), 0x3a2210, tw);
    if (s > 0) b.add(sph(), 0xdff4ff, { ...sn, e: 0.5, at: [0.42, 0.12, 0.76], s: 0.15 });
  } });
  return {
    body: part([0, 0, 0], b => {
      b.add(sph(36, 24), W, { ...sn, at: [0, 0.52, 0], s: [0.68, 0.6, 0.66] }).add(sph(32, 22), W, { ...sn, at: [0, 1.2, 0], s: [0.5, 0.44, 0.48] }); for (let i = 0; i < 3; i++) b.add(sph(10, 8), 0x0c0808, { p: 'ember', r: 0.8, at: [0, 0.98 + i * 0.18, 0.47 - Math.abs(i - 1) * 0.035], s: 0.055 });
      for (let i = 0; i < 11; i++) { const a = i * 0.571; b.add(cone(6), 0xa8d8ff, { r: 0.05, at: [Math.sin(a) * 0.52, 0.8, Math.cos(a) * 0.5], rot: [Math.PI, 0, 0], s: [0.05, 0.22 + (i % 3) * 0.07, 0.05] }); }
      b.add(torus(0.29, 0.085), 0xa80c18, { p: 'knit', r: 0.95, at: [0, 1.56, 0], rot: [Math.PI / 2, 0, 0], s: [1, 1, 1.1] }).add(box(0.17, 0.56, 0.06, 0.025), 0xa80c18, { p: 'knit', r: 0.95, at: [0.2, 1.3, 0.42], rot: [-0.22, 0.2, 0.1] }).add(box(0.175, 0.08, 0.065, 0.02), 0x0d6a30, { p: 'knit', at: [0.21, 1.16, 0.455], rot: [-0.22, 0.2, 0.1] });
    }),
    head: part([0, 1.55, 0], b => {
      b.add(sph(30, 20), W, { ...sn, at: [0, 0.26, 0], s: [0.35, 0.33, 0.34] }); eyes(b, 0.13, 0.34, 0.28, 0.045, 0x40c8ff, 5); b.add(cone(14), 0xe8661a, { r: 0.55, p: 'wood', at: [0, 0.25, 0.52], rot: [Math.PI / 2, 0, 0], s: [0.06, 0.45, 0.06] });
      b.add(sph(), 0x06101c, { r: 0.8, at: [0, 0.1, 0.25], s: [0.21, 0.075, 0.1] }); teeth(b, 0.135, 0.34, 0.18, 8, 0.1, 0xc8ecff, false, 0.06); teeth(b, 0.055, 0.33, 0.16, 7, 0.08, 0xc8ecff, true, 0.06);
      for (const s of [-1, 1]) b.add(tube([[s * 0.06, 0.41, 0.33], [s * 0.15, 0.46, 0.3], [s * 0.24, 0.52, 0.22]], 0.022, 8, 6, 0.4), 0x2a1a10, { p: 'wood' });
      b.add(cyl(1, 1, 32), 0x0a0a0c, { r: 0.6, at: [0, 0.54, -0.02], rot: [-0.1, 0, 0.08], s: [0.42, 0.035, 0.42] }).add(cyl(0.29, 0.25, 32), 0x0a0a0c, { r: 0.6, at: [-0.02, 0.76, -0.04], rot: [-0.1, 0, 0.08], s: [1, 0.42, 1] }).add(cyl(0.262, 0.257, 32), 0xa80c18, { r: 0.4, at: [0, 0.61, -0.025], rot: [-0.1, 0, 0.08], s: [1, 0.09, 1] }).add(sph(), 0xe6eeff, { ...sn, at: [-0.03, 0.97, -0.05], s: [0.27, 0.05, 0.27] });
    }),
    armL: arms.l, armR: arms.r,
  };
}
function deer() {
  const F = 0x4a2c18, fur = { p: 'fur', r: 0.95 }, leg = (x, z) => part([x, 0.82, z], b => { b.add(sph(), F, { ...fur, at: [0, -0.08, 0], s: [0.12, 0.24, 0.16] }).add(cyl(0.055, 0.035, 12), 0x3a2212, { ...fur, at: [0, -0.42, z > 0 ? 0.02 : -0.04], s: [1, 0.55, 1] }).add(cyl(0.045, 0.07, 10), 0x0c0808, { r: 0.3, at: [0, -0.75, 0.01], s: [1, 0.14, 1.2] }).add(torus(0.045, 0.014), 0xffc850, { ...GOLD, at: [0, -0.62, 0], rot: [Math.PI / 2, 0, 0] }); });
  return {
    body: part([0, 0.82, 0], b => {
      b.add(sph(32, 22), F, { ...fur, at: [0, 0.2, 0], s: [0.29, 0.32, 0.62] }).add(sph(), F, { ...fur, at: [0, 0.26, 0.38], s: [0.27, 0.34, 0.32] }).add(sph(), 0xb8a890, { ...fur, at: [0, 0.18, 0.52], s: [0.2, 0.3, 0.24] }).add(sph(), 0xc8b8a0, { ...fur, at: [0, 0.36, -0.62], s: [0.08, 0.12, 0.1] });
      b.add(torus(0.315, 0.035), 0x9a0c16, { r: 0.45, at: [0, 0.2, 0.12], s: [0.95, 1.04, 1] }).add(torus(0.3, 0.035), 0x9a0c16, { r: 0.45, at: [0, 0.2, -0.22], s: [0.95, 1.04, 1] }); for (let i = 0; i < 9; i++) { const a = i / 8 * Math.PI; b.add(sph(12, 8), 0xffc850, { ...GOLD, at: [Math.cos(a) * 0.32, 0.2 + Math.sin(a) * 0.35, 0.12], s: 0.042 }); }
      for (let i = 0; i < 5; i++) b.add(cone(5), 0x20140c, { ...fur, at: [0, 0.54 - Math.abs(i - 2) * 0.01, 0.34 - i * 0.18], rot: [-0.5, 0, 0], s: [0.04, 0.17, 0.05] });
    }),
    head: part([0, 1.22, 0.5], b => {
      b.add(cyl(0.12, 0.19, 18), F, { ...fur, at: [0, 0.12, 0.05], rot: [0.55, 0, 0], s: [1, 0.55, 1] }).add(sph(), F, { ...fur, at: [0, 0.4, 0.22], s: [0.155, 0.16, 0.2] }).add(sph(), 0x5a3a22, { ...fur, at: [0, 0.32, 0.42], rot: [0.25, 0, 0], s: [0.1, 0.095, 0.21] }).add(sph(), 0xff1408, { e: 5, r: 0.15, at: [0, 0.32, 0.62], s: 0.07 });
      eyes(b, 0.11, 0.44, 0.35, 0.03, 0xff3a10, 5); b.add(sph(), 0x180404, { at: [0, 0.24, 0.44], s: [0.075, 0.035, 0.15] }); teeth(b, 0.265, 0.55, 0.06, 5, 0.06, 0xf0e4c0, false, 0.08); teeth(b, 0.215, 0.53, 0.05, 4, 0.05, 0xf0e4c0, true, 0.08);
      for (const s of [-1, 1]) { b.add(sph(), F, { ...fur, at: [s * 0.2, 0.46, 0.12], rot: [0, 0, s * 0.5], s: [0.11, 0.045, 0.06] }); const an = { p: 'wood', r: 0.5 }; b.add(tube([[s * 0.07, 0.53, 0.18], [s * 0.2, 0.75, 0.05], [s * 0.42, 0.9, 0.05], [s * 0.5, 1.15, 0.16]], 0.036, 20, 8, 0.75), 0xc8b088, an); for (const [x, y, z, X, Y, Z] of [[0.17, 0.7, 0.07, 0.16, 0.86, 0.34], [0.32, 0.84, 0.04, 0.3, 1.06, 0.18], [0.44, 0.95, 0.07, 0.64, 1.02, 0.2]]) b.add(tube([[s * x, y, z], [s * (x + X) / 2, (y + Y) / 2 - 0.03, (z + Z) / 2], [s * X, Y, Z]], 0.024, 8, 7, 0.85), 0xc8b088, an); }
    }),
    legL: leg(-0.17, 0.38), legR: leg(0.17, 0.38), hindL: leg(-0.17, -0.42), hindR: leg(0.17, -0.42),
  };
}
function krampus() {
  const F = 0x1e1310, fur = { p: 'fur', r: 0.95 }, SK = 0x5a1a14;
  const arms = limbs({ L: [-0.72, 2.75, 0.05], R: [0.72, 2.75, 0.05], draw(b, s) {
    b.add(sph(), F, { ...fur, s: [0.32, 0.32, 0.32] }).add(sph(), F, { ...fur, at: [s * 0.1, -0.42, 0.02], s: [0.2, 0.44, 0.21] }).add(sph(), SK, { r: 0.5, at: [s * 0.12, -0.98, 0.18], rot: [-0.45, 0, 0], s: [0.15, 0.42, 0.16] }).add(torus(0.17, 0.045), 0x3a3a3e, { ...IRON, at: [s * 0.12, -1.18, 0.27], rot: [1.15, 0, 0] }).add(sph(), SK, { r: 0.5, at: [s * 0.12, -1.42, 0.38], s: [0.17, 0.17, 0.13] });
    for (let i = 0; i < 4; i++) { const x = s * 0.12 + (i - 1.5) * 0.09; b.add(tube([[x, -1.5, 0.38], [x * 1.08, -1.68, 0.46], [x * 1.08, -1.82, 0.42]], 0.045, 8, 7, 0.4), SK, { r: 0.5 }).add(cone(8), 0x0a0808, { r: 0.2, at: [x * 1.08, -1.92, 0.4], rot: [Math.PI + 0.25, 0, 0], s: [0.03, 0.22, 0.03] }); }
    for (let i = 0; i < 6; i++) b.add(torus(0.055, 0.017), 0x55555c, { ...IRON, at: [s * 0.28, -1.22 - i * 0.085, 0.2], rot: [0, i % 2 * 1.57, 0], s: [0.75, 1, 1] });
    if (s > 0) for (let i = 0; i < 9; i++) b.add(tube([[0.12, -1.45, 0.5], [0.12 + Math.sin(i * 2.4) * 0.1, -1.35, 1.0], [0.12 + Math.sin(i * 2.4) * 0.26, -1.35 + Math.cos(i * 2.4) * 0.22, 1.6]], 0.022, 10, 5, 0.6), 0x3a2414, { p: 'wood', r: 0.9 });
  } });
  const legs = limbs({ L: [-0.32, 1.5, 0], R: [0.32, 1.5, 0], draw(b) { b.add(sph(), F, { ...fur, at: [0, -0.22, 0.08], rot: [-0.35, 0, 0], s: [0.3, 0.52, 0.34] }).add(sph(), F, { ...fur, at: [0, -0.76, -0.02], rot: [0.5, 0, 0], s: [0.17, 0.42, 0.19] }).add(cyl(0.1, 0.09, 12), F, { ...fur, at: [0, -1.14, -0.06], rot: [-0.2, 0, 0], s: [1, 0.44, 1] }).add(cyl(0.11, 0.19, 14), 0x080606, { r: 0.25, at: [0, -1.4, 0.0], s: [1, 0.2, 1.25] }); } });
  return {
    body: part([0, 1.5, 0], b => {
      b.add(sph(36, 24), F, { ...fur, at: [0, 0.95, 0], s: [0.78, 0.64, 0.5] }).add(sph(), F, { ...fur, at: [0, 0.3, 0], s: [0.54, 0.6, 0.42] }).add(sph(), SK, { r: 0.55, at: [0, 0.82, 0.22], s: [0.48, 0.44, 0.33] }); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.add(sph(), SK, { r: 0.5, at: [s * 0.12, 0.2 + i * 0.17, 0.36], s: [0.125, 0.09, 0.09] });
      b.add(torus(0.5, 0.09), 0x7a0a12, { p: 'knit', r: 0.9, at: [0, 0.02, 0], rot: [Math.PI / 2, 0, 0], s: [1, 0.85, 1.3] }).add(torus(0.52, 0.06), 0xe8e2d6, { ...fur, at: [0, -0.1, 0], rot: [Math.PI / 2, 0, 0], s: [1, 0.85, 1.2] }).add(box(0.24, 0.2, 0.07), 0xffc850, { ...GOLD, at: [0, 0.02, 0.48] }); for (let i = 0; i < 7; i++) b.add(box(0.2, 0.62, 0.03), 0x6a0a10, { p: 'knit', r: 0.95, at: [Math.sin(i * 0.9) * 0.48, -0.35, Math.cos(i * 0.9) * 0.4], rot: [0, i * 0.9, (i % 2 - 0.5) * 0.2] });
      for (let i = 0; i < 15; i++) { const t = i / 14; b.add(torus(0.07, 0.022), 0x4a4a50, { ...IRON, at: [-0.62 + t * 1.15, 1.35 - t * 1.1, 0.44 + Math.sin(t * 3.14) * 0.14], rot: [i % 2 * 1.57, 0, 0.75], s: [1.2, 0.8, 1] }); }
      b.add(lathe([[0.3, 0], [0.42, 0.1], [0.5, 1.05], [0.54, 1.12], [0.44, 1.1]], 18), 0x5a3a1c, { p: 'wood', r: 0.9, at: [0, 0.62, -0.78] }); present(b, 0.1, 1.55, -0.75, 0.4, 0.36, 0.36, 0x6a0a10, 0x8a7a3a, 0.4); present(b, -0.22, 1.5, -0.85, 0.3, 0.34, 0.3, 0x0a3a1c, 0x8a7a3a, 0.9);
    }),
    head: part([0, 2.9, 0.16], b => {
      b.add(sph(30, 20), SK, { r: 0.5, at: [0, 0.3, 0.06], s: [0.3, 0.36, 0.32] }).add(sph(), F, { ...fur, at: [0, 0.36, -0.08], s: [0.36, 0.42, 0.33] }).add(sph(), SK, { r: 0.5, at: [0, 0.12, 0.3], s: [0.2, 0.16, 0.2] }).add(sph(), SK, { r: 0.5, at: [0, 0.27, 0.43], s: [0.07, 0.09, 0.09] }); eyes(b, 0.13, 0.4, 0.33, 0.046, 0xffa010, 7);
      for (const s of [-1, 1]) {
        b.add(sph(), SK, { r: 0.5, at: [s * 0.13, 0.48, 0.33], rot: [0, 0, s * 0.5], s: [0.13, 0.05, 0.08] }).add(cone(10), SK, { r: 0.5, at: [s * 0.42, 0.34, 0], rot: [0, 0, -s * 1.3], s: [0.07, 0.34, 0.04] });
        const path = [[s * 0.18, 0.58, 0.05], [s * 0.38, 0.95, -0.02], [s * 0.72, 1.25, -0.2], [s * 0.86, 1.65, -0.25], [s * 0.66, 2.0, -0.05], [s * 0.5, 2.05, 0.15]]; b.add(tube(path, 0.125, 44, 14, 0.92), 0x2c2018, { p: 'wood', r: 0.4 }); for (let i = 0; i < 9; i++) { const t = i / 9, k = t * 5, a = Math.floor(k), f = k - a, q = path[a], w = path[Math.min(5, a + 1)]; b.add(torus(0.128 * (1 - t * 0.9), 0.02), 0x1a120e, { r: 0.5, at: [0, 1, 2].map(n => q[n] + (w[n] - q[n]) * f), rot: [Math.PI / 2, 0, -s * 0.6] }); }
        b.add(cone(8), 0xf0e2b8, { r: 0.25, at: [s * 0.13, 0.13, 0.46], rot: [0, 0, -s * 0.15], s: [0.03, 0.2, 0.03] });
      }
      b.add(sph(), 0x140202, { at: [0, 0.04, 0.4], s: [0.15, 0.07, 0.1] }); teeth(b, 0.075, 0.49, 0.12, 6, 0.08, 0xf0e2b8, false, 0.05); teeth(b, 0.0, 0.48, 0.11, 6, 0.06, 0xf0e2b8, true, 0.05); b.add(tube([[0, 0.03, 0.44], [0.02, -0.04, 0.6], [0.04, -0.22, 0.64], [-0.02, -0.42, 0.6], [0.03, -0.55, 0.68]], 0.055, 24, 8, 0.7), 0xc81428, { r: 0.15 });
      b.add(lathe([[0.02, -0.75], [0.08, -0.5], [0.17, -0.15], [0.2, 0.1]], 16), 0x14100e, { ...fur, at: [0, 0, 0.26], s: [1, 1, 0.55] });
    }),
    armL: arms.l, armR: arms.r, legL: legs.l, legR: legs.r,
  };
}
const EN = { ginger, elf, nut, snowman, deer, krampus }, ec = {};
export const enemyModel = t => (ec[t] ||= EN[t]());

// ---------------------------------------------------------------- weapons (camera space: -z forward)
const hand = (b, at, rot = [0, 0, 0]) => { // mitten with furred red sleeve running back toward the player
  const t = (x, y, z) => { const c = Math.cos(rot[1]), s = Math.sin(rot[1]); return [at[0] + x * c + z * s, at[1] + y, at[2] - x * s + z * c]; };
  b.add(sph(), 0x0d6a30, { p: 'knit', r: 0.95, at, rot, s: [0.05, 0.047, 0.066] }).add(sph(), 0x0d6a30, { p: 'knit', r: 0.95, at: t(-0.038, 0.028, -0.012), rot, s: [0.021, 0.024, 0.04] }).add(torus(0.05, 0.024), 0xf4f0e8, { p: 'fur', r: 0.95, at: t(0, -0.012, 0.075), rot });
  b.add(cyl(0.048, 0.11, 20), 0xa80c18, { p: 'knit', r: 0.95, at: t(0, -0.2, 0.47), rot: [0.38 - Math.PI / 2, rot[1], 0], order: 'YXZ', s: [1, 0.86, 1] });
};
const rod = (b, c, r0, r1, z0, z1, x, y, o) => b.add(cyl(r1, r0, 28), c, { ...o, at: [x, y, (z0 + z1) / 2], rot: [-Math.PI / 2, 0, 0], s: [1, Math.abs(z1 - z0), 1] });
const ring = (b, r, t, z, x, y, c = 0xffc850, o = GOLD) => b.add(torus(r, t), c, { ...o, at: [x, y, z] });
const WOOD = { p: 'wood', r: 0.38 };
const WM = {
  cane: b => { candy(b, HOOK(0.72, 0.17).map(([x, y]) => [-x, y - 0.12, -y * 0.25]), 0.03, { n: 50, k: 11 }); b.add(cone(12), 0xf8f0ea, { r: 0.08, at: [0, -0.2, 0.02], rot: [Math.PI - 0.1, 0, 0], s: [0.03, 0.16, 0.03] }); hand(b, [0, 0, 0.01]); },
  pistol: b => {
    rod(b, 0xffffff, 0.026, 0.026, 0.02, -0.26, 0, 0.055, { p: 'candy', r: 0.12, uv: [0.01, 5] }); rod(b, 0x0a0a0a, 0.014, 0.014, -0.25, -0.268, 0, 0.055, { r: 0.9 }); ring(b, 0.029, 0.008, -0.262, 0, 0.055); ring(b, 0.029, 0.007, -0.02, 0, 0.055);
    b.add(box(0.05, 0.06, 0.15, 0.014), 0x9a0c16, { r: 0.2, m: 0.35, at: [0, 0.046, 0.06] }).add(box(0.04, 0.14, 0.055, 0.016), 0x5a2c12, { ...WOOD, at: [0, -0.04, 0.095], rot: [0.28, 0, 0] }).add(sph(18, 12), 0xffffff, { p: 'candy', r: 0.1, uv: [6, 0.3], at: [0, 0.098, 0.05], s: [0.036, 0.03, 0.036] }).add(torus(0.028, 0.006), 0xffc850, { ...GOLD, at: [0, -0.002, 0.035], rot: [0, Math.PI / 2, 0] }).add(box(0.009, 0.018, 0.012, 0.003), 0xffc850, { ...GOLD, at: [0, 0.09, -0.25] }); hand(b, [0, -0.06, 0.11]);
  },
  shotgun: b => {
    for (const x of [-0.028, 0.028]) { rod(b, 0x2a2d33, 0.0265, 0.0265, 0.02, -0.52, x, 0.05, { ...STEEL, r: 0.25 }); rod(b, 0x050505, 0.019, 0.019, -0.5, -0.524, x, 0.05, { r: 1 }); ring(b, 0.027, 0.006, -0.515, x, 0.05); ring(b, 0.028, 0.005, -0.12, x, 0.05); }
    b.add(box(0.012, 0.012, 0.5, 0.004), 0xffc850, { ...GOLD, at: [0, 0.075, -0.25] }).add(box(0.088, 0.085, 0.17, 0.02), 0x0b4a24, { r: 0.22, m: 0.5, at: [0, 0.035, 0.1] }).add(box(0.055, 0.075, 0.27, 0.025), 0x5a2c12, { ...WOOD, at: [0, -0.02, 0.29], rot: [0.3, 0, 0] }); for (const s of [-1, 1]) b.add(plate([[-0.03, 0], [0, 0.03], [0.03, 0], [0, -0.03]], 0.004, 0.003), 0xffc850, { ...GOLD, at: [s * 0.047, 0.035, 0.1], rot: [0, Math.PI / 2, 0] }).add(sph(8, 6), 0xd0141e, { r: 0.1, at: [s * 0.054, 0.035, 0.1], s: 0.011 }); hand(b, [0, -0.045, 0.2]);
  },
  shotgunPump: b => { b.add(box(0.095, 0.055, 0.2, 0.024), 0x6a3416, { ...WOOD, at: [0, 0.008, -0.24] }); for (let i = 0; i < 5; i++) b.add(box(0.098, 0.05, 0.008, 0.003), 0x3a1a0a, { ...WOOD, at: [0, 0.008, -0.31 + i * 0.034] }); hand(b, [-0.05, -0.025, -0.23], [0, -0.55, 0]); },
  gatling: b => { b.add(box(0.12, 0.13, 0.26, 0.03), 0x9a0c16, { r: 0.2, m: 0.4, at: [0, 0.03, 0.12] }); ring(b, 0.075, 0.014, -0.02, 0, 0.04); ring(b, 0.075, 0.01, 0.2, 0, 0.04); b.add(box(0.14, 0.12, 0.13, 0.03), 0x0b4a24, { r: 0.3, m: 0.3, at: [-0.1, -0.05, 0.1] }); for (let i = 0; i < 7; i++) b.add(sph(14, 10), [0xffffff, 0xd0141e, 0x18a048][i % 3], { r: 0.1, p: i % 3 ? 'plain' : 'candy', uv: [5, 0.4], at: [-0.125 + (i % 3) * 0.035, 0.02 + (i > 3) * 0.02, 0.055 + (i % 4) * 0.032], s: 0.022 }); b.add(box(0.03, 0.1, 0.03, 0.01), 0x2a2d33, { ...STEEL, at: [0, 0.13, 0.12] }).add(box(0.036, 0.03, 0.15, 0.012), 0x5a2c12, { ...WOOD, at: [0, 0.18, 0.12] }); hand(b, [0.02, -0.06, 0.24]); hand(b, [-0.1, -0.12, 0.06], [0, -0.5, 0]); },
  gatlingBarrels: b => { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; rod(b, i % 2 ? 0xffffff : 0x3a3f46, 0.0165, 0.0165, 0, -0.46, Math.cos(a) * 0.045, Math.sin(a) * 0.045, i % 2 ? { p: 'candy', r: 0.12, uv: [0.01, 7] } : STEEL); } for (const z of [-0.14, -0.3, -0.45]) { b.add(cyl(1, 1, 24), 0xffc850, { ...GOLD, at: [0, 0, z], rot: [Math.PI / 2, 0, 0], s: [0.067, 0.018, 0.067] }); } rod(b, 0x2a2d33, 0.02, 0.02, 0, -0.44, 0, 0, STEEL); },
  launcher: b => { rod(b, 0x0c4a26, 0.078, 0.078, 0.2, -0.36, 0, 0.05, { r: 0.2, m: 0.45 }); rod(b, 0x030303, 0.066, 0.066, -0.35, -0.372, 0, 0.05, { r: 1 }); rod(b, 0xffc850, 0.08, 0.098, -0.33, -0.39, 0, 0.05, GOLD); for (const z of [0.16, 0.02, -0.14, -0.28]) ring(b, 0.08, 0.009, z, 0, 0.05); b.add(sph(20, 14), 0xd0141e, { r: 0.06, m: 0.7, at: [0, 0.05, -0.352], s: 0.058 }); const g = []; for (let i = 0; i <= 30; i++) { const a = i * 0.7; g.push([Math.cos(a) * 0.082, 0.05 + Math.sin(a) * 0.082, 0.14 - i * 0.014]); } b.add(tube(g, 0.006, 160, 5), 0xc0141e, { r: 0.25, m: 0.6 }).add(box(0.03, 0.05, 0.1, 0.01), 0x2a2d33, { ...STEEL, at: [0, 0.15, 0.06] }).add(box(0.045, 0.12, 0.05, 0.015), 0x5a2c12, { ...WOOD, at: [0, -0.07, 0.1], rot: [0.25, 0, 0] }); hand(b, [0, -0.08, 0.12]); hand(b, [-0.06, -0.035, -0.14], [0, -0.5, 0]); },
  bfg: b => { b.add(box(0.2, 0.17, 0.34, 0.05), 0x9a0c16, { r: 0.18, m: 0.45, at: [0, 0.02, 0.05] }).add(box(0.22, 0.04, 0.3, 0.015), 0xffc850, { ...GOLD, at: [0, 0.02, 0.05] }); rod(b, 0xe8ecf2, 0.09, 0.13, -0.1, -0.36, 0, 0.03, { r: 0.15, m: 0.9 }); ring(b, 0.13, 0.018, -0.36, 0, 0.03); ring(b, 0.1, 0.012, -0.16, 0, 0.03); for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.5708; b.add(cone(4), 0xffc850, { ...GOLD, at: [Math.cos(a) * 0.155, 0.03 + Math.sin(a) * 0.155, -0.36], rot: [0, 0, a - 1.5708], s: [0.035, 0.1, 0.02] }); } b.add(cyl(1, 1, 20), 0x18c850, { e: 0.9, at: [0, 0.12, 0.04], s: [0.05, 0.08, 0.05] }).add(hemi(), 0x18c850, { e: 0.9, at: [0, 0.16, 0.04], s: 0.05 }); b.add(torus(0.054, 0.01), 0xffc850, { ...GOLD, at: [0, 0.155, 0.04], rot: [Math.PI / 2, 0, 0] }); hand(b, [0.03, -0.1, 0.18]); hand(b, [-0.1, -0.06, -0.08], [0, -0.5, 0]); },
  bfgCore: b => { b.add(sph(20, 14), 0x30ff80, { e: 2, s: 0.07 }); for (let i = 0; i < 3; i++) b.add(torus(0.09, 0.006), 0xffe070, { e: 3, rot: [i, i * 1.3, 0] }); },
};
const wc = {};
export const weaponModel = k => { if (!wc[k]) { const b = new B(); WM[k](b); wc[k] = b.build(); } return wc[k]; };

// ---------------------------------------------------------------- pickups
const mug = (b, liquid) => { b.add(lathe([[0.02, 0], [0.12, 0], [0.13, 0.03], [0.13, 0.26], [0.115, 0.26], [0.11, 0.22]]), 0xb0101c, { r: 0.18 }).add(torus(0.075, 0.018), 0xb0101c, { r: 0.18, at: [0.15, 0.14, 0], s: [1, 1.1, 1] }).add(cyl(1, 1, 20), liquid, { r: 0.2, at: [0, 0.225, 0], s: [0.112, 0.01, 0.112] }); for (let i = 0; i < 4; i++) b.add(box(0.06, 0.05, 0.06, 0.018), 0xfaf6f0, { r: 0.8, at: [Math.cos(i * 1.7) * 0.05, 0.24, Math.sin(i * 1.7) * 0.05], rot: [0, i, 0.2] }); };
const cookie = (b, y, z, s = 1) => { b.add(sph(), 0xb87434, { p: 'cookie', r: 0.9, at: [0, y, z], s: [0.17 * s, 0.17 * s, 0.045] }); for (let i = 0; i < 8; i++) b.add(sph(8, 6), 0x2a1006, { r: 0.35, at: [Math.cos(i * 2.4) * 0.045 * Math.sqrt(i + 0.5) * s, y + Math.sin(i * 2.4) * 0.045 * Math.sqrt(i + 0.5) * s, z + 0.036], s: 0.024 }); };
const sweater = (b, c, z) => { b.add(plate([[-0.2, -0.26], [0.2, -0.26], [0.21, 0.08], [0.36, -0.12], [0.44, -0.02], [0.24, 0.27], [0.09, 0.27], [0, 0.2], [-0.09, 0.27], [-0.24, 0.27], [-0.44, -0.02], [-0.36, -0.12], [-0.21, 0.08]], 0.12, 0.035), c, { p: 'knit', r: 0.95, at: [0, 0.35, 0] }); for (const s of [-1, 1]) { b.add(box(0.44, 0.03, 0.01, 0.004), z, { p: 'knit', at: [0, 0.2, s * 0.1] }); for (let i = 0; i < 7; i++) b.add(box(0.05, 0.05, 0.01, 0.004), z, { p: 'knit', at: [-0.18 + i * 0.06, 0.3 + (i % 2) * 0.05, s * 0.1], rot: [0, 0, 0.785] }); } };
const bell = (b, c) => { b.add(lathe([[0.01, 0.3], [0.07, 0.29], [0.1, 0.2], [0.12, 0.1], [0.19, 0.01], [0.17, 0]], 28), c, { r: 0.15, m: 0.75, e: 0.7, at: [0, 0.15, 0] }).add(sph(), 0xffc850, { ...GOLD, at: [0, 0.14, 0], s: 0.05 }).add(torus(0.045, 0.014), 0xffc850, { ...GOLD, at: [0, 0.48, 0] }).add(torus(0.16, 0.012), 0xffc850, { ...GOLD, at: [0, 0.2, 0], rot: [Math.PI / 2, 0, 0], s: 0.95 }); bow(b, [0, 0.42, 0.04], 0.16, 0xffc850); };
const IM = {
  cookie: b => cookie(b, 0.3, 0), cocoaMug: b => mug(b, 0x3a1a0a),
  milk: b => { b.add(cyl(0.11, 0.09, 24), 0xfaf8f2, { r: 0.12, at: [-0.1, 0.2, 0], s: [1, 0.34, 1] }).add(cyl(0.004, 0.004, 6), 0xd0141e, { at: [-0.1, 0.4, 0] }); candy(b, [[-0.08, 0.1, 0], [-0.04, 0.5, 0], [0.04, 0.58, 0]], 0.012); cookie(b, 0.2, 0.05); b.add(cyl(1, 1, 28), 0xd8dde6, { r: 0.15, m: 0.6, at: [0, 0.02, 0], s: [0.34, 0.02, 0.26] }); },
  eggnog: b => { b.add(sph(28, 18), 0xffe8a0, { r: 0.08, e: 1.1, at: [0, 0.26, 0], s: 0.18 }).add(cyl(0.05, 0.06, 18), 0xffe8a0, { r: 0.08, e: 0.6, at: [0, 0.46, 0], s: [1, 0.14, 1] }).add(cyl(0.05, 0.045, 12), 0x8a5a30, { p: 'wood', at: [0, 0.55, 0], s: [1, 0.08, 1] }); bow(b, [0, 0.42, 0.06], 0.18, 0xd0141e); },
  sweater: b => sweater(b, 0x0d6a30, 0xf4f0e4), armor: b => sweater(b, 0xb0101c, 0xffd060),
  pistolAmmo: b => { b.add(cyl(0.13, 0.12, 24), 0xd8ecf4, { r: 0.06, m: 0.1, at: [0, 0.03, 0], s: [1, 0.05, 1] }); for (let i = 0; i < 22; i++) { const a = i * 2.4, q = 0.022 * Math.sqrt(i % 8 + 0.6) * 1.35; b.add(sph(14, 10), 0xffffff, { p: 'candy', r: 0.1, uv: [5, 0.4], at: [Math.cos(a) * q, 0.08 + (i >> 3) * 0.065, Math.sin(a) * q], rot: [i, i * 2, 0], s: 0.042 }); } b.add(torus(0.125, 0.012), 0xffc850, { ...GOLD, at: [0, 0.06, 0], rot: [Math.PI / 2, 0, 0] }); },
  shells: b => { for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * 0.17, y = 0.09 + (i >> 1) * 0.15, c = i % 3 ? 0xc0101c : 0x0d6a30; b.add(cyl(1, 1, 18), c, { r: 0.25, m: 0.4, at: [x, y, 0], rot: [Math.PI / 2, 0, 0], s: [0.07, 0.26, 0.07] }); for (const s of [-1, 1]) b.add(cyl(0.075, 0.03, 18), c, { r: 0.25, m: 0.4, at: [x, y, s * 0.19], rot: [s * Math.PI / 2, 0, 0], s: [1, 0.12, 1] }).add(torus(0.05, 0.014), 0xffc850, { ...GOLD, at: [x, y, s * 0.13] }); } },
  baubles: b => { for (let i = 0; i < 4; i++) { const p = i < 3 ? [Math.cos(i * 2.094) * 0.13, 0.11, Math.sin(i * 2.094) * 0.13] : [0, 0.29, 0], c = [0xd0141e, 0xffc030, 0x1a50c0, 0x18a048][i]; b.add(sph(24, 16), c, { r: 0.05, m: 0.8, at: p, s: 0.115 }).add(cyl(1, 1, 12), 0xffc850, { ...GOLD, at: [p[0], p[1] + 0.12, p[2]], s: [0.03, 0.04, 0.03] }); } },
  stardust: b => { b.add(cyl(0.12, 0.12, 24), 0x40ff90, { e: 1.8, r: 0.1, at: [0, 0.2, 0], s: [1, 0.28, 1] }); for (const y of [0.05, 0.35]) b.add(cyl(0.135, 0.135, 24), 0xffc850, { ...GOLD, at: [0, y, 0], s: [1, 0.05, 1] }); },
  red: b => bell(b, 0xe01020), green: b => bell(b, 0x10b048),
};
const GUNS = { shotgun: ['shotgun', 'shotgunPump'], gatling: ['gatling', 'gatlingBarrels'], launcher: ['launcher'], bfg: ['bfg', 'bfgCore'] };
const ic = {};
export function itemModel(k) {
  if (ic[k]) return ic[k];
  const b = new B();
  if (GUNS[k]) { // reuse viewmodels, without hands, turned side-on
    const S_ = 1.5;
    for (const w of GUNS[k]) { const t = new B(); WM[w](t); const off = w === 'gatlingBarrels' ? [0, 0.04, -0.02] : w === 'bfgCore' ? [0, 0.03, -0.34] : [0, 0, 0], base = b.p.length / 3; stripHands(t); for (let i = 0; i < t.p.length; i += 3) { const x = (t.p[i] + off[0]) * S_, y = (t.p[i + 1] + off[1]) * S_, z = (t.p[i + 2] + off[2]) * S_; b.p.push(z, y + 0.4, -x); b.n.push(t.n[i + 2], t.n[i + 1], -t.n[i]); } b.c.push(...t.c); b.m.push(...t.m); b.u.push(...t.u); for (const i of t.ix) b.ix.push(i + base); }

  } else IM[k](b);
  return (ic[k] = b.build());
}
// Mittens and sleeves are the only knitted or furred parts of a gun.
function stripHands(t) { const keep = []; for (let i = 0; i < t.ix.length; i += 3) { const p = t.m[t.ix[i] * 4 + 3]; if (p !== 1 && p !== 3) keep.push(t.ix[i], t.ix[i + 1], t.ix[i + 2]); } t.ix = keep; }

const PM = {
  dart: b => { b.add(sph(16, 12), 0x30ff60, { e: 5, s: 0.1 }); for (let i = 0; i < 5; i++) b.add(cone(6), 0xa0ffb0, { e: 4, rot: [i * 1.3, i * 2.1, 0], at: [0, 0, 0], s: [0.03, 0.34, 0.03] }); },
  snow: b => { b.add(sph(20, 14), 0xe8f4ff, { p: 'snow', e: 0.5, r: 0.7, s: 0.24 }); for (let i = 0; i < 8; i++) b.add(cone(6), 0x9fdcff, { r: 0.05, e: 0.8, rot: [i * 1.1, i * 2.3, i], s: [0.05, 0.62, 0.05] }); },
  coal: b => b.add(sph(18, 12), 0x140806, { p: 'ember', e: 0, r: 0.9, s: [0.3, 0.27, 0.32] }),
  bauble: b => b.add(sph(24, 16), 0xd0141e, { r: 0.05, m: 0.8, e: 0.25, s: 0.12 }).add(torus(0.121, 0.01), 0xffc850, { ...GOLD, e: 0.6 }).add(cyl(1, 1, 12), 0xffc850, { ...GOLD, at: [0, 0.13, 0], s: [0.035, 0.05, 0.035] }),
  star: b => { b.add(sph(20, 14), 0x60ffa0, { e: 6, s: 0.26 }); b.add(plate(Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 + Math.PI / 2, q = i % 2 ? 0.26 : 0.62; return [Math.cos(a) * q, Math.sin(a) * q]; }), 0.05, 0.03), 0xfff080, { e: 3.5 }); },
  barrel: b => { const g = 0x8a0c14; present(b, 0, 0, 0, 0.72, 0.82, 0.72, g, 0xffb020, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.add(sph(20, 14), 0xffe8a0, { e: 1.6, at: [Math.sin(a) * 0.365, 0.46, Math.cos(a) * 0.365], s: [i % 2 ? 0.02 : 0.16, 0.15, i % 2 ? 0.16 : 0.02] }); const t = (x, y, z) => [Math.cos(a) * x + Math.sin(a) * z, y, -Math.sin(a) * x + Math.cos(a) * z]; for (const s of [-1, 1]) b.add(sph(10, 8), 0x100404, { at: t(s * 0.06, 0.49, 0.385), s: 0.036 }); b.add(cone(4), 0x100404, { at: t(0, 0.42, 0.385), s: 0.022 }); for (let k = 0; k < 4; k++) b.add(box(0.02, 0.05, 0.01, 0.003), 0x100404, { at: t((k - 1.5) * 0.038, 0.355, 0.382), rot: [0, a, 0] }); } b.add(tube([[0, 1, 0], [0.03, 1.12, 0.02], [0.1, 1.17, 0]], 0.014, 10, 6), 0x3a2a1a, { r: 0.9 }).add(sph(10, 8), 0xff8020, { e: 6, at: [0.1, 1.17, 0], s: 0.028 }); },
  chunk: b => b.add(box(0.12, 0.1, 0.11, 0.03), 0xffffff, { r: 0.7, p: 'cookie' }),
};
const pc = {};
export const projModel = k => { if (!pc[k]) { const b = new B(); PM[k](b); pc[k] = b.build(); } return pc[k]; };

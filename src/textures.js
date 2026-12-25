// Procedural, tileable PBR textures: albedo, normal, and (emit, rough, metal) maps.
import * as THREE from 'three';

const SZ = 512;
const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
const mix = (a, b, t) => a + (b - a) * t;
const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };

const R = new Float32Array(65536);
{ let s = 1234567; for (let i = 0; i < 65536; i++) { s = (s * 1664525 + 1013904223) >>> 0; R[i] = s / 4294967296; } }
const h2 = (x, y, k = 0) => R[((x * 73 + y * 179 + k * 283) ^ (x * y * 31 + k * 7)) & 65535];
// Value noise with integer period p over u,v in [0,1)
function vn(u, v, p, k = 0, q = p) {
  const x = u * p, y = v * q, xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi; fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const x0 = ((xi % p) + p) % p, x1 = (x0 + 1) % p, y0 = ((yi % q) + q) % q, y1 = (y0 + 1) % q;
  return mix(mix(h2(x0, y0, k), h2(x1, y0, k), fx), mix(h2(x0, y1, k), h2(x1, y1, k), fx), fy);
}
const fbm = (u, v, p, o = 4, k = 0) => { let a = 0.5, s = 0; for (let i = 0; i < o; i++) { s += a * vn(u, v, p, k + i); p *= 2; a *= 0.5; } return s / (1 - Math.pow(0.5, o)); };
// Worley: returns [nearest, second nearest, cell id]
const W = [0, 0, 0];
function worley(u, v, p, k = 0) {
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y); let a = 9, b = 9, id = 0;
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
    const cx = (((xi + i) % p) + p) % p, cy = (((yi + j) % p) + p) % p;
    const d = Math.hypot(xi + i + 0.15 + 0.7 * h2(cx, cy, k) - x, yi + j + 0.15 + 0.7 * h2(cx, cy, k + 9) - y);
    if (d < a) { b = a; a = d; id = h2(cx, cy, k + 5); } else if (d < b) b = d;
  }
  W[0] = a; W[1] = b; W[2] = id; return W;
}
// o: r g b (sRGB 0..1), h height, ro roughness, me metal, em emissive
const set = (o, r, g, b, h, ro, me = 0, em = 0) => { o.r = r; o.g = g; o.b = b; o.h = h; o.ro = ro; o.me = me; o.em = em; };

function plank(o, u, v, n, base, gap = 0.012) {
  const row = Math.floor(v * n), fv = v * n - row, off = h2(row, 3) , uu = (u + off) % 1, seg = Math.floor(uu * 2), fu = uu * 2 - seg;
  const id = h2(row, seg, 11), g = vn(u, v, 4, 20 + row, 128) * 0.6 + vn(u, v, 8, 40 + row, 256) * 0.4;
  const ring = Math.abs(Math.sin((g * 5 + vn(u, v, 6, 3 + row, 24) * 5) * 3));
  const e = Math.min(ss(0, gap * n, fv), ss(0, gap * n, 1 - fv), ss(0, 0.01, fu), ss(0, 0.01, 1 - fu));
  const s = (0.62 + 0.5 * id) * (0.72 + 0.32 * g + 0.12 * ring) * (0.3 + 0.7 * e);
  const nail = ss(0.012, 0.006, Math.hypot((fu - 0.03) * 0.5, (fv - 0.5) / n));
  set(o, base[0] * s, base[1] * s, base[2] * s, e * 0.7 + g * 0.12 + ring * 0.05 + nail * 0.1, 0.52 + 0.25 * g + 0.2 * (1 - e) - nail * 0.2, nail);
}
function gift(o, u, v, A, B) {
  const x = Math.abs(u - 0.5), y = Math.abs(v - 0.5), rib = Math.max(ss(0.1, 0.09, x), ss(0.1, 0.09, y));
  const a = (u * 6) % 1 - 0.5, b = (v * 6) % 1 - 0.5, ang = Math.atan2(b, a), star = ss(0.25, 0.21, Math.hypot(a, b) * (1 + 0.45 * Math.cos(ang * 5)));
  const n = fbm(u, v, 8, 3), c = star ? mix(0, 1, star) : 0;
  const rim = ss(0, 0.012, Math.min(u, 1 - u, v, 1 - v));
  const col = [0, 1, 2].map(i => mix(mix(A[i], B[i], c * 0.8), [0.95, 0.72, 0.25][i], rib) * (0.8 + 0.25 * n) * (0.5 + 0.5 * rim));
  set(o, ...col, rib * 0.5 + n * 0.25 + rim * 0.3, rib ? 0.3 : 0.38 + n * 0.15, rib * 0.8);
}

const DEFS = {
  brick(o, u, v) {
    const R_ = 8, r = Math.floor(v * R_), fv = v * R_ - r, uu = u * 4 + (r % 2) * 0.5, c = Math.floor(uu) % 4, fu = uu - Math.floor(uu);
    const n = fbm(u, v, 16, 4), w = (n - 0.5) * 0.04, id = h2(c, r, 2);
    const e = Math.min(ss(0.02, 0.07, fu + w), ss(0.02, 0.07, 1 - fu + w), ss(0.05, 0.14, fv + w), ss(0.05, 0.14, 1 - fv + w));
    const k = 0.6 + 0.55 * id, frost = ss(0.6, 0.85, fbm(u, v, 6, 4, 30)) * 0.35;
    const m = [0.5, 0.47, 0.45].map(x => x * (0.5 + 0.5 * n)), b = [0.62 * k, 0.2 * k + 0.05 * id, 0.15 * k];
    set(o, ...[0, 1, 2].map(i => mix(mix(m[i], b[i] * (0.65 + 0.6 * n), e), [0.75, 0.8, 0.88][i], frost * (1 - e * 0.55))), e * 0.75 + n * 0.25, 0.86 - 0.12 * e);
  },
  planks(o, u, v) { plank(o, u, v, 6, [0.62, 0.37, 0.19]); },
  beams(o, u, v) { plank(o, u, v, 4, [0.4, 0.23, 0.12], 0.02); },
  wood(o, u, v) { // upright boards with a carved green rail
    plank(o, v, u, 7, [0.58, 0.32, 0.16]);
    const d = Math.abs(v - 0.5), rail = ss(0.09, 0.08, d);
    if (rail > 0) { const s = Math.sin(u * Math.PI * 16), z = ss(0.12, 0, Math.abs(d * 14 - 0.5 - s * 0.35) * 0.6); set(o, mix(0.1, 0.9, z), mix(0.33, 0.7, z), mix(0.17, 0.3, z), 0.9 + z * 0.2, 0.45); }
  },
  wrap(o, u, v) { // damask wallpaper over wainscot
    const n = fbm(u, v, 32, 3);
    if (v < 0.34) {
      const p = u * 4 % 1, y = v / 0.34, e = Math.min(p, 1 - p) * 0.5, f = Math.min(e, y * 0.7, (1 - y) * 0.7), inset = ss(0.08, 0.11, f), lip = ss(0.03, 0, Math.abs(f - 0.095));
      const g = vn(u, v, 16, 4, 128) * 0.3 + 0.75, top = ss(0.93, 0.95, y);
      set(o, ...[0.42, 0.2, 0.1].map(x => x * g * (0.72 + 0.35 * inset + 0.5 * lip + 0.3 * top)), 0.6 - 0.25 * inset + 0.2 * lip + top * 0.5, 0.42);
    } else {
      const gx = u * 5, gy = (v - 0.34) * 6 / 0.66 * 0.83, r = Math.floor(gy), a = ((gx + (r % 2) * 0.5) % 1) - 0.5, b = gy % 1 - 0.5, q = Math.hypot(a, b), an = Math.atan2(b, a);
      const flake = Math.max(ss(0.035, 0.015, Math.abs(Math.sin(an * 3)) * q) * ss(0.4, 0.36, q), ss(0.03, 0.01, Math.abs(q - 0.24 - 0.04 * Math.cos(an * 6))));
      const stripe = Math.floor(gx * 2) % 2 * 0.07;
      set(o, mix(0.5 + stripe, 0.95, flake) * (0.75 + n * 0.3), mix(0.05, 0.7, flake) * (0.75 + n * 0.3), mix(0.07, 0.3, flake) * (0.75 + n * 0.3), 0.3 + flake * 0.18 + n * 0.12, mix(0.78, 0.35, flake), flake * 0.85);
    }
  },
  checker(o, u, v) {
    const x = Math.floor(u * 4), y = Math.floor(v * 4), fu = u * 4 - x, fv = v * 4 - y, e = ss(0, 0.02, Math.min(fu, 1 - fu, fv, 1 - fv)), d = (x + y) % 2;
    const w = fbm(u, v, 4, 5, x + y * 4), vein = ss(0.06, 0, Math.abs(w - 0.5)) * 0.4 + ss(0.02, 0, Math.abs(fbm(u, v, 8, 4, 77) - 0.5)) * 0.3;
    const c = d ? [0.05, 0.2, 0.12] : [0.82, 0.78, 0.7];
    set(o, ...c.map((k, i) => mix(k * (0.8 + 0.4 * w), d ? [0.4, 0.55, 0.4][i] : 0.5, vein) * (0.35 + 0.65 * e)), e * 0.6 + w * 0.03, 0.16 + 0.2 * w + 0.5 * (1 - e));
  },
  candy(o, u, v) {
    const s = ((u + v) * 3) % 1, a = ss(0, 0.025, s) * ss(0.5, 0.475, s), t = ss(0.68, 0.7, s) * ss(0.78, 0.76, s) * 0.85, n = fbm(u, v, 6, 3), k = Math.max(a, t);
    set(o, mix(0.95, 0.78, k), mix(0.92, 0.03, k), mix(0.9, 0.06, k), 0.5 + 0.12 * a + n * 0.08, 0.14 + n * 0.12);
  },
  ginger(o, u, v) {
    const n = fbm(u, v, 24, 4), p = worley(u, v, 14)[0], cr = ss(0.12, 0.05, p) * 0.5;
    const y = v * 2 % 1, ice = ss(0.055, 0.035, Math.abs(y - 0.5 - 0.13 * Math.sin(u * Math.PI * 8)));
    const gx = u * 4 % 1 - 0.5, gy = y - 0.12, gd = Math.hypot(gx, gy), gum = ss(0.1, 0.085, gd), id = Math.floor(u * 4) % 3;
    const b = [0.62, 0.35, 0.15].map(x => x * (0.65 + 0.6 * n - cr)), G = [[0.85, 0.08, 0.1], [0.1, 0.65, 0.2], [0.95, 0.7, 0.1]][id];
    set(o, ...[0, 1, 2].map(i => mix(mix(b[i], 0.95, ice), G[i], gum)), 0.3 + n * 0.25 - cr * 0.3 + ice * 0.35 + gum * Math.sqrt(clamp(1 - gd * gd * 100)) * 0.7, mix(mix(0.85, 0.45, ice), 0.2, gum));
  },
  metal(o, u, v) {
    const x = u * 2 % 1, y = v * 2 % 1, id = h2(Math.floor(u * 2), Math.floor(v * 2), 6), n = fbm(u, v, 8, 5), f = Math.min(x, 1 - x, y, 1 - y), e = ss(0.006, 0.02, f);
    const rx = Math.min(x, 1 - x) - 0.06, ry = Math.min(y, 1 - y) - 0.06, riv = Math.max(0, 1 - Math.hypot(rx, ry) / 0.022), rust = ss(0.6, 0.78, n + (1 - e) * 0.2 + ss(0.1, 0, f) * 0.08);
    const scr = vn(u, v, 3, 9, 200) * 0.1, c = id > 0.24 ? [0.13, 0.31, 0.24] : [0.42, 0.1, 0.09];
    set(o, ...[0, 1, 2].map(i => mix(c[i] * (0.8 + scr + 0.35 * n), [0.36, 0.17, 0.08][i] * (0.5 + n), rust) * (0.35 + 0.65 * e)), e * 0.5 + Math.sqrt(riv) * 0.4 - rust * 0.08 + n * 0.05, mix(0.34 + scr, 0.88, rust), mix(0.22, 0.08, rust));
  },
  snow(o, u, v) {
    const a = fbm(u, v, 3, 5), b = fbm(u, v, 24, 3, 9), foot = ss(0.35, 0.2, worley(u, v, 5, 3)[0]) * ss(0.55, 0.65, W[2]);
    const k = 0.8 + 0.16 * a + 0.06 * b - foot * 0.1; set(o, k * 0.92, k * 0.96, k, a * 1.3 + b * 0.22 - foot * 0.35, 0.72 + b * 0.2);
  },
  ice(o, u, v) {
    const n = fbm(u, v, 4, 5), w = worley(u + n * 0.06, v + n * 0.05, 5), c1 = ss(0.035, 0, w[1] - w[0]), c2 = ss(0.02, 0, Math.abs(fbm(u, v, 5, 4, 60) - 0.5)) * 0.6, c = Math.max(c1, c2), fr = ss(0.55, 0.8, fbm(u, v, 7, 4, 33));
    set(o, mix(mix(0.12, 0.3, n), 0.85, Math.max(c * 0.75, fr * 0.7)), mix(mix(0.3, 0.55, n), 0.93, Math.max(c * 0.75, fr * 0.7)), mix(mix(0.48, 0.72, n), 1, Math.max(c * 0.75, fr * 0.7)), 0.5 - c * 0.25 + n * 0.25 + fr * 0.1, 0.07 + fr * 0.5 + c * 0.25);
  },
  cobble(o, u, v) {
    const n = fbm(u, v, 16, 4), w = worley(u + (n - 0.5) * 0.02, v, 8, 4), d = w[1] - w[0], e = ss(0.04, 0.24, d), id = w[2], k = (0.3 + 0.28 * id) * (0.7 + 0.5 * n), sn = (1 - ss(0.02, 0.2, d)) * ss(0.3, 0.6, fbm(u, v, 5, 3, 50)) ;
    set(o, mix(k * 0.98, 0.85, sn), mix(k, 0.9, sn), mix(k * 1.1, 0.97, sn), Math.sqrt(e) * 0.8 + n * 0.12 + sn * 0.15, mix(0.55 + 0.3 * n, 0.8, sn));
  },
  logs(o, u, v) {
    const r = Math.floor(v * 6), y = v * 6 - r - 0.5, cyl = Math.sqrt(clamp(1 - y * y * 3.9)), g = vn(u, v, 5, r, 96) * 0.6 + vn(u, v, 12, r + 9, 192) * 0.4, id = h2(r, 8), sn = ss(0.22, 0.42, y + (fbm(u, v, 10, 3) - 0.5) * 0.5);
    const k = (0.6 + 0.35 * id) * (0.55 + 0.6 * g) * (0.25 + 0.75 * cyl);
    set(o, mix(0.44 * k, 0.88, sn), mix(0.27 * k, 0.93, sn), mix(0.17 * k, 1, sn), cyl + g * 0.12 + sn * 0.12, 0.85);
  },
  cliff(o, u, v) {
    const n = fbm(u, v, 4, 6), w = worley(u + n * 0.15, v * 1 + n * 0.1, 4, 8), d = w[1] - w[0], id = w[2], h = id * 0.5 + n * 0.7 - ss(0.12, 0, d) * 0.3, sn = ss(0.58, 0.72, fbm(u, v, 6, 5, 21) + (n - 0.5) * 0.4);
    const k = (0.24 + 0.2 * id) * (0.55 + 0.8 * n) * (0.5 + 0.5 * ss(0, 0.1, d));
    set(o, mix(k * 0.92, 0.84, sn), mix(k, 0.9, sn), mix(k * 1.25, 0.99, sn), h + sn * 0.2, mix(0.78, 0.7, sn));
  },
  stone(o, u, v) {
    const r = Math.floor(v * 4), uu = u * 3 + (r % 2) * 0.5, c = Math.floor(uu) % 3, fu = uu - Math.floor(uu), fv = v * 4 - r, n = fbm(u, v, 12, 5), w = (n - 0.5) * 0.05;
    const e = Math.min(ss(0, 0.035, fu + w), ss(0, 0.035, 1 - fu + w), ss(0, 0.05, fv + w), ss(0, 0.05, 1 - fv + w)), id = h2(c, r, 12), k = (0.4 + 0.18 * id) * (0.6 + 0.7 * n) * (0.35 + 0.65 * e), cr = ss(0.012, 0, Math.abs(fbm(u, v, 5, 4, 90) - 0.5));
    set(o, k * 1.04, k * 0.98, k * 0.98, e * 0.7 + n * 0.3 - cr * 0.15, 0.6 + 0.3 * n);
  },
  hell(o, u, v) {
    const n = fbm(u, v, 5, 6), w = worley(u + n * 0.1, v + n * 0.1, 5, 14), d = w[1] - w[0], cr = ss(0.07, 0.01, d) * ss(0.54, 0.68, fbm(u, v, 3, 3, 40)), k = (0.24 + 0.16 * w[2]) * (0.5 + n);
    set(o, mix(k * 1.0, 1, cr), mix(k * 0.96, 0.3 + 0.3 * ss(0.04, 0, d), cr), mix(k * 1.04, 0.04, cr), n * 0.6 + ss(0, 0.2, d) * 0.6, 0.62 + 0.3 * n - 0.2 * w[2], 0, cr);
  },
  lava(o, u, v) {
    const n = fbm(u, v, 4, 5), w = worley(u + n * 0.2, v + n * 0.2, 4, 24), d = w[1] - w[0], crust = ss(0.08, 0.3, d) * ss(0.3, 0.55, n + 0.1), k = 1 - crust;
    set(o, mix(0.09, 1, k), mix(0.03, 0.28 + 0.4 * ss(0.12, 0, d), k), mix(0.02, 0.04, k), crust * 0.7 + n * 0.3, 0.7, 0, k);
  },
  cocoa(o, u, v) {
    const n = fbm(u, v, 3, 5), s = 0.5 + 0.5 * Math.sin((n * 7 + fbm(u, v, 2, 3, 70) * 5) * 3), w = worley(u, v, 9, 6), foam = ss(0.3, 0.22, w[0]) * ss(0.6, 0.7, w[2]);
    set(o, mix(mix(0.36, 0.66, s), 0.93, foam), mix(mix(0.17, 0.38, s), 0.86, foam), mix(mix(0.07, 0.17, s), 0.76, foam), n * 0.4 + s * 0.12 + foam * 0.4, mix(0.12, 0.5, foam), 0, mix(0.2, 0.45, s));
  },
  giftR(o, u, v) { gift(o, u, v, [0.62, 0.05, 0.08], [0.95, 0.85, 0.7]); },
  giftG(o, u, v) { gift(o, u, v, [0.04, 0.36, 0.17], [0.85, 0.12, 0.12]); },
};
export const SCALE = { brick: 2.4, planks: 2.6, beams: 3, wood: 2.4, wrap: 3, checker: 4, candy: 2, ginger: 2, metal: 3, snow: 6, ice: 7, cobble: 4, logs: 2.6, cliff: 5, stone: 3, hell: 4, lava: 5, cocoa: 5, giftR: 2, giftG: 2 };
const BUMP = { snow: 5, ice: 3, checker: 2, candy: 3, cliff: 9, hell: 8, wrap: 4, cocoa: 4, metal: 4 };

function dt(data, srgb, aniso) {
  const t = new THREE.DataTexture(data, SZ, SZ, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const cache = {};
export function texset(name, aniso = 8) {
  if (cache[name]) return cache[name];
  const n = SZ * SZ, A = new Uint8Array(n * 4), N = new Uint8Array(n * 4), M = new Uint8Array(n * 4), H = new Float32Array(n), o = {}, f = DEFS[name];
  for (let y = 0, i = 0; y < SZ; y++) for (let x = 0; x < SZ; x++, i++) {
    f(o, x / SZ, y / SZ); H[i] = o.h; const k = i * 4;
    A[k] = clamp(o.r) * 255; A[k + 1] = clamp(o.g) * 255; A[k + 2] = clamp(o.b) * 255; A[k + 3] = 255;
    M[k] = clamp(o.em) * 255; M[k + 1] = clamp(o.ro, 0.04) * 255; M[k + 2] = clamp(o.me) * 255; M[k + 3] = 255;
  }
  const b = BUMP[name] || 5;
  for (let y = 0; y < SZ; y++) for (let x = 0; x < SZ; x++) {
    const l = H[y * SZ + ((x + SZ - 1) & (SZ - 1))], r = H[y * SZ + ((x + 1) & (SZ - 1))], d = H[((y + SZ - 1) & (SZ - 1)) * SZ + x], u = H[((y + 1) & (SZ - 1)) * SZ + x];
    const nx = (l - r) * b, ny = (d - u) * b, q = 1 / Math.hypot(nx, ny, 1), k = (y * SZ + x) * 4;
    N[k] = (nx * q * 0.5 + 0.5) * 255; N[k + 1] = (ny * q * 0.5 + 0.5) * 255; N[k + 2] = (q * 0.5 + 0.5) * 255; N[k + 3] = 255;
  }
  return (cache[name] = { map: dt(A, true, aniso), normal: dt(N, false, aniso), orm: dt(M, false, aniso) });
}

// A snowy fir branch with alpha, for tree cards. Runs from bottom centre to top.
export function branchTexture(snow) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512; const g = c.getContext('2d');
  g.fillStyle = 'rgba(14,44,24,0)'; g.fillRect(0, 0, 256, 512); g.lineCap = 'round';
  let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const twig = (x, y, a, len, w) => {
    const X = x + Math.cos(a) * len, Y = y + Math.sin(a) * len;
    g.strokeStyle = '#3a2614'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke();
    const n = Math.floor(len / 1.7);
    for (let i = 0; i < n; i++) for (const sd of [-1, 1]) {
      const t = i / n, px = x + (X - x) * t, py = y + (Y - y) * t, L = (17 + rnd() * 9) * (1.1 - t * 0.5), b = a + sd * (0.55 + rnd() * 0.55), v = rnd();
      g.strokeStyle = `rgb(${16 + v * 30 | 0},${58 + v * 62 | 0},${30 + v * 26 | 0})`; g.lineWidth = 1.7 + rnd();
      g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * L, py + Math.sin(b) * L); g.stroke();
    }
    if (snow) for (let i = 0; i < n * 0.5; i++) { const t = rnd(); g.fillStyle = `rgba(232,240,255,${0.6 + rnd() * 0.4})`; g.beginPath(); g.ellipse(x + (X - x) * t + (rnd() - 0.5) * 10, y + (Y - y) * t + (rnd() - 0.5) * 10, 3 + rnd() * 5 * snow, 2 + rnd() * 4 * snow, a, 0, 7); g.fill(); }
  };
  for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) twig(128, 480 - i * 46, -Math.PI / 2 + sd * (0.95 - i * 0.035), 118 - i * 9, 3);
  twig(128, 508, -Math.PI / 2, 470, 7);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

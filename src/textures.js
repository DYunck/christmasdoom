// Uploads the generated PBR textures, building them in parallel workers where possible.
import * as THREE from 'three';
import { generate, SCALE } from './texgen.js';
export { SCALE };

export const texOpt = { size: 512, aniso: 8 };
function dt(data, srgb) {
  const s = Math.sqrt(data.length / 4), t = new THREE.DataTexture(data, s, s, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = texOpt.aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
const cache = {}, wrap = ({ A, N, M }) => ({ map: dt(A, true), normal: dt(N, false), orm: dt(M, false) });
export const texset = name => (cache[name] ||= wrap(generate(name, texOpt.size)));

// Fill the cache for these names. Anything a worker cannot do falls back to this thread.
export async function loadTextures(names, progress) {
  const todo = names.filter(n => !cache[n]), total = todo.length || 1; let done = 0; if (!todo.length) return progress(1);
  const run = () => new Promise(res => {
    let w; const quit = () => { w?.terminate(); res(); }, next = () => { const name = todo.shift(); if (!name) return quit(); cur = name; w.postMessage({ name, size: texOpt.size }); }; let cur = null;
    try { w = new Worker(new URL('./texworker.js', import.meta.url), { type: 'module' }); } catch { return res(); }
    w.onmessage = e => { cache[e.data.name] = wrap(e.data); progress(++done / total); next(); }; w.onerror = () => { if (cur) todo.push(cur); quit(); }; next();
  });
  await Promise.all(Array.from({ length: Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 2) - 1), todo.length) }, run));
  for (const n of names) if (!cache[n]) { texset(n); progress(Math.min(1, ++done / total)); await new Promise(r => setTimeout(r)); }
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

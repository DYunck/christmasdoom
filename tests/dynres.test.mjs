import test from 'node:test';
import assert from 'node:assert/strict';
import { DynRes, pixelRatio } from '../src/dynres.js';

const run = (d, n, frame) => { for (let i = 0; i < n; i++) d.update(frame(d.scale)); return d.scale; };
const gpu = full => s => Math.max(16.7, full * s * s); // cost follows pixel count, on a 60 Hz screen

test('phones draw sharply and tablets stay within budget', () => {
  assert.equal(pixelRatio(1, 390, 844, 3, true), 2);
  assert.ok(pixelRatio(1, 1024, 1366, 2, true) ** 2 * 1024 * 1366 <= 2.21e6);
  assert.equal(pixelRatio(1, 1920, 1080, 1, false), 1);
});
test('resolution recovers on a 60 Hz screen after a slow spell', () => {
  const d = new DynRes(); assert.ok(run(d, 8, gpu(60)) < 0.9); assert.equal(run(d, 80, gpu(10)), 1);
});
test('a 30 fps cap does not blur the picture for good', () => {
  const d = new DynRes(); let low = 0; run(d, 300, s => { if (s < 1) low++; return 33.3; }); assert.equal(d.scale === 1 || low < 90, true); assert.ok(low < 90, `low for ${low} of 300`);
});
test('a slow GPU settles at a lower resolution', () => {
  const d = new DynRes(); assert.ok(run(d, 60, gpu(40)) < 0.85); let bad = 0; run(d, 200, s => { const f = gpu(40)(s); if (f > 23) bad++; return f; }); assert.ok(bad < 30, `slow in ${bad} of 200`);
});

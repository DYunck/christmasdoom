import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, KEYS } from '../src/levels.js';
import { CS, Grid } from '../src/grid.js';

const reach = (g, start, keys, secrets = true) => {
  // Forward search: can we walk from a to b? (climb limited, dropping is fine)
  const seen = new Uint8Array(g.w * g.h), q = [start]; seen[start] = 1;
  for (const i of q) for (const d of [1, -1, g.w, -g.w]) {
    const j = i + d;
    if (seen[j] || g.solid[j] || g.f[j] > g.f[i] + 0.5) continue;
    const D = g.doors[g.door[j]];
    if (D && ((D.key && !keys.has(D.key)) || (D.secret && !secrets))) continue;
    seen[j] = 1; q.push(j);
  }
  return seen;
};
const at = (g, t) => g.cellAt(t.x * CS, t.z * CS);

LEVELS.forEach((make, n) => {
  const L = make(), g = L.grid, start = at(g, L.start);
  test(`${L.name}: border is closed and things sit in open cells`, () => {
    for (let x = 0; x < g.w; x++) for (let z = 0; z < g.h; z++)
      if (!x || !z || x === g.w - 1 || z === g.h - 1) assert.ok(g.solid[g.i(x, z)], `open border ${x},${z}`);
    assert.ok(!g.solid[start]);
    for (const t of L.things) assert.ok(!g.solid[at(g, t)] && g.door[at(g, t)] < 0, `${t.type} at ${t.x},${t.z} is in a wall or door`);
    for (const p of L.props) if (p.kind !== 'roof') assert.ok(!g.solid[at(g, p)], `${p.kind} at ${p.x},${p.z} is in a wall`);
  });
  test(`${L.name}: can be finished without secrets, and keys gate progress`, () => {
    const keys = new Set();
    for (let pass = 0; pass < 4; pass++) {
      const seen = reach(g, start, keys, false);
      for (const t of L.things) if (KEYS.includes(t.type) && seen[at(g, t)]) keys.add(t.type);
    }
    const goal = L.boss ? L.things.find(t => t.type === 'krampus') : L.exit;
    assert.ok(reach(g, start, keys, false)[at(g, goal)], 'goal unreachable');
    assert.ok(!reach(g, start, new Set())[at(g, goal)], 'goal reachable with no keys');
    const all = reach(g, start, keys);
    for (const t of L.things) assert.ok(all[at(g, t)], `${t.type} at ${t.x},${t.z} unreachable`);
  });
  test(`${L.name}: every secret counted`, () => {
    assert.equal(new Set([...g.secret].filter(s => s >= 0)).size, g.secrets);
  });
});

test('collision stops at walls and rays hit them', () => {
  const g = new Grid(6, 6); g.rect(1, 1, 4, 4, { f: 0, c: 3 });
  const e = { x: 5, y: 0, z: 5 };
  assert.ok(g.move(e, 40, 0, 0.4, 1.7));
  assert.ok(Math.abs(e.x - 9.6) < 0.01);
  const h = g.ray(5, 1, 5, 1, 0, 0, 50);
  assert.ok(Math.abs(h.t - 5) < 1e-6 && h.nx === -1);
  assert.equal(g.ray(5, 1, 5, 0, 1, 0, 50).ny, -1);
});

test('a level ray skimming a ledge at its own height stays finite', () => {
  const g = new Grid(8, 4); g.rect(1, 1, 6, 2, { f: 0, c: 4 }).rect(4, 1, 2, 2, { f: 1.6 });
  for (let a = 0; a < 6.28; a += 0.01) {
    const h = g.ray(5, 1.6, 4, Math.cos(a), 0, Math.sin(a), 40);
    assert.ok(h && Number.isFinite(h.t) && h.t >= 0);
  }
});

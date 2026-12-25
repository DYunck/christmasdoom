import test from 'node:test';
import assert from 'node:assert/strict';
import { SONGS, parse } from '../src/audio.js';

for (const [name, s] of Object.entries(SONGS)) test(`${name}: every note parses and melody length matches its chords`, () => {
  for (const [mel, roots] of s.parts) {
    const notes = parse(mel), len = notes.reduce((a, n) => a + n[1], 0);
    for (const [m, l] of notes) assert.ok(l > 0 && (m === null || (m > 30 && m < 100)), `${m}:${l}`);
    assert.equal(len, roots.split(' ').length * s.bar, 'bars');
    for (const r of roots.split(' ')) assert.match(r, /^(c|d|eb|e|f|f#|g|a|b)$/);
  }
});

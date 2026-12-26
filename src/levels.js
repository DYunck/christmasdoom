// Level layouts. Coordinates are grid cells (2 m each); +x is east, +z is south.
import { Grid } from './grid.js';

const col = { warm: [1, 0.62, 0.3], red: [1, 0.12, 0.08], green: [0.15, 1, 0.3], blue: [0.35, 0.6, 1], gold: [1, 0.72, 0.25], ember: [1, 0.32, 0.07] };

function common(name) {
  const things = [], props = [], lights = [];
  return {
    name, things, props, lights,
    t(type, x, z, o = {}) { things.push({ type, x, z, ...o }); },
    p(kind, x, z, o = {}) { props.push({ kind, x, z, ...o }); },
    l(x, y, z, c, power = 1, radius = 9) { lights.push({ x, y, z, color: col[c], power, radius }); },
  };
}

// ---------------------------------------------------------------- 1
function workshop() {
  const L = common('The Workshop');
  const g = L.grid = new Grid(46, 46, { wallTop: 7.8 });
  Object.assign(L, {
    intro: 'Krampus holds the North Pole. The toys have turned. Get in through the workshop floor.',
    song: 'gentlemen', start: { x: 21.9, z: 40.4, yaw: 0 },
    ambient: [0.11, 0.1, 0.13], skyLight: [0.16, 0.24, 0.42], moon: 2.6, fog: [0.016, 0.02, 0.04], fogD: 0.012, sky: 'aurora', snow: true,
  });
  // Foyer
  g.rect(18, 36, 8, 6, { f: 0, c: 4, wall: 'wrap', floor: 'checker', ceil: 'beams', string: 1 });
  g.addDoor(21, 35, 2, 1, { axis: 'z', c: 3, wall: 'wrap', floor: 'planks' });
  // Secret pantry
  g.addDoor(26, 38, 1, 1, { axis: 'x', c: 2.6, wall: 'wrap', floor: 'planks', secret: true });
  g.rect(27, 37, 4, 3, { f: 0, c: 3, wall: 'ginger', floor: 'planks', secret: 0 });
  // Assembly hall, skylight and north platform
  g.rect(12, 20, 20, 15, { f: 0, c: 7, wall: 'brick', floor: 'planks', ceil: 'beams', step: 'metal', string: 1 });
  g.rect(18, 26, 8, 5, { sky: true });
  g.rect(12, 20, 20, 3, { f: 1.6, floor: 'metal', step: 'brick' });
  for (let k = 0; k < 3; k++) g.rect(20, 23 + k, 4, 1, { f: 1.2 - k * 0.4, floor: 'planks', step: 'wrap' });
  for (const [x, z] of [[15, 25], [28, 25], [15, 31], [28, 31]]) g.block(x, z, 1, 1, { face: 'candy' });
  // West store room
  g.addDoor(11, 28, 1, 2, { axis: 'x', c: 3, wall: 'brick' });
  g.rect(2, 22, 9, 13, { f: 0, c: 4, wall: 'wood', floor: 'cobble', ceil: 'beams' });
  for (const [x, z, w, h, f] of [[4, 24, 2, 2, 1.7], [8, 24, 1, 3, 1.7], [4, 28, 1, 4, 1.7], [7, 30, 2, 1, 1.7], [7, 33, 2, 2, 0.45]]) g.rect(x, z, w, h, { f, step: 'giftR', floor: 'giftR' });
  for (const [x, z, w, h] of [[2, 26, 1, 1], [6, 28, 1, 1], [10, 32, 1, 1]]) g.rect(x, z, w, h, { f: 1.2, step: 'giftG', floor: 'giftG' });
  // Courtyard
  g.addDoor(6, 21, 1, 1, { axis: 'z', c: 2.8, wall: 'wood', floor: 'cobble' });
  g.rect(2, 8, 13, 13, { f: 0, sky: true, wall: 'logs', floor: 'snow', string: 1 });
  g.rect(8, 13, 3, 3, { f: 0.4, floor: 'cobble', step: 'cobble' });
  // East cocoa works
  g.addDoor(32, 28, 1, 2, { axis: 'x', c: 3.2, key: 'red', wall: 'brick' });
  g.rect(33, 20, 10, 15, { f: 0, c: 6, wall: 'metal', floor: 'metal', ceil: 'metal' });
  g.rect(35, 22, 6, 10, { f: -0.45, floor: 'cocoa', hurt: 1, step: 'metal' });
  g.rect(37, 26, 2, 2, { f: 0.4, hurt: 0, floor: 'metal' });
  g.rect(33, 26, 4, 1, { f: 0, hurt: 0, floor: 'metal' });
  // Toy vault and exit
  g.addDoor(21, 19, 2, 1, { axis: 'z', f: 1.6, c: 4.6, key: 'green', wall: 'brick', floor: 'metal' });
  g.rect(17, 7, 10, 12, { f: 1.6, c: 6.6, wall: 'wrap', floor: 'checker', ceil: 'beams', string: 1 });
  g.rect(20, 7, 4, 3, { f: 2.0, step: 'wood', floor: 'giftR' });
  g.rect(15, 12, 2, 2, { f: 3.1, c: 4.4, wall: 'brick', floor: 'planks' });
  for (const [x, z] of [[19, 13], [24, 13]]) g.block(x, z, 1, 1, { face: 'candy' });
  g.addDoor(27, 9, 1, 1, { axis: 'x', f: 1.6, c: 4.2, wall: 'wrap', floor: 'planks', secret: true });
  g.rect(28, 8, 4, 4, { f: 1.6, c: 4.6, wall: 'ginger', floor: 'checker', secret: 1 });
  g.secrets = 2;

  L.exit = { x: 22, z: 7.6 };
  L.p('exit', 22, 7.45, { rot: 0 });
  // dressing
  L.p('fireplace', 18.35, 39, { rot: Math.PI / 2 }); L.p('tree', 24.7, 37.3, { s: 0.85 });
  L.p('gifts', 24.4, 38.7); L.p('sign', 21.95, 36.12, { rot: 0 });
  for (const x of [15, 29]) for (const z of [23.6, 33]) L.p('lamp', x, z);
  L.p('bench', 14, 28.5, { rot: Math.PI / 2 }); L.p('bench', 30, 28.5, { rot: -Math.PI / 2 });
  L.p('bench', 18, 33.6, { rot: Math.PI }); L.p('bench', 26, 33.6, { rot: Math.PI });
  L.p('tree', 22, 28.5, { s: 1.55, star: true }); L.p('gifts', 20.7, 29.5); L.p('gifts', 23.2, 27.4, { rot: 1 });
  L.p('shelf', 13.5, 20.4); L.p('shelf', 16.5, 20.4); L.p('shelf', 27.5, 20.4); L.p('shelf', 30.5, 20.4);
  L.p('statue', 18.6, 20.8); L.p('statue', 25.4, 20.8);
  for (const [x, z] of [[3, 33.5], [9.5, 23], [5.5, 33]]) L.p('lantern', x, z);
  L.p('crate', 3, 23); L.p('crate', 9.6, 34.2);
  for (const [x, z, s] of [[3.6, 10, 1], [5, 17.5, 1.15], [12.7, 10, 1.2], [12.8, 18, 0.9], [8, 9.3, 0.8]]) L.p('pine', x, z, { s });
  L.p('lamp', 8.4, 13.4); L.p('lamp', 10.6, 15.6); L.p('snowpile', 3.3, 19.5); L.p('snowpile', 13.7, 14);
  L.p('vat', 41.9, 21.2); L.p('vat', 41.9, 33.6); L.p('vat', 33.9, 33.6);
  L.p('statue', 18.2, 17.5); L.p('statue', 25.8, 17.5); L.p('lamp', 19.5, 8.2); L.p('lamp', 24.5, 8.2);
  L.p('gifts', 18, 10); L.p('gifts', 25.8, 15); L.p('tree', 25.7, 11.7, { s: 0.9 }); L.p('bench', 18, 15, { rot: Math.PI / 2 });
  L.l(22, 3.3, 37.6, 'warm', 1.9, 10); L.l(29.5, 3, 38.5, 'gold', 1.3); L.l(30, 3.6, 10, 'green', 1.5);
  L.l(38, 1.2, 23, 'ember', 2, 11); L.l(38, 1.2, 30, 'ember', 2, 11); L.l(34, 4.5, 28.5, 'warm', 2.4, 13); L.l(41.5, 4.5, 27, 'gold', 2.6, 13); L.l(38, 4.6, 21.5, 'warm', 2, 12); L.l(38, 4.6, 33, 'gold', 2.2, 12); for (const [x, z] of [[33.7, 22.5], [42.3, 22.5], [33.7, 31], [42.3, 32.6]]) L.p('lamp', x, z);
  L.l(6.5, 3.4, 30.5, 'warm', 1.3); L.l(9.5, 3.4, 26.5, 'warm', 1.1); L.l(22, 5.8, 14, 'gold', 2.2, 13);
  L.l(16, 5.5, 27, 'warm', 1.6, 12); L.l(28, 5.5, 29, 'warm', 1.6, 12); L.l(22, 5.5, 21.5, 'red', 1.5, 10);

  L.t('pistolAmmo', 20, 38); L.t('cookie', 19.3, 40.6); L.t('cocoaMug', 23, 41); L.t('barrel', 24.9, 41.2);
  L.t('elf', 18, 30.5); L.t('elf', 26.2, 29.5); L.t('ginger', 22, 24.8, { hard: 1 }); L.t('ginger', 14, 32.3); L.t('ginger', 30, 32);
  L.t('elf', 15, 21.4); L.t('nut', 28.5, 21.5); L.t('nut', 22, 21, { hard: 1 });
  for (const [x, z] of [[13.2, 26], [30.8, 26], [30.8, 34], [12.8, 34.2]]) L.t('barrel', x, z);
  L.t('pistolAmmo', 13, 23.4); L.t('cookie', 31, 23.5); L.t('shells', 30.8, 21.4); L.t('milk', 13, 21.5);
  L.t('ginger', 3.4, 30); L.t('ginger', 9.5, 31); L.t('elf', 6.5, 26.6); L.t('elf', 3.3, 24.9, { hard: 1 }); L.t('ginger', 6.4, 32, { hard: 1 });
  L.t('cookie', 9.5, 29.2); L.t('pistolAmmo', 3, 28); L.t('milk', 2.6, 34.3); L.t('barrel', 9.6, 27.7);
  L.t('shotgun', 9.5, 14.5); L.t('shells', 8.6, 13.9); L.t('red', 3.6, 14.5); L.t('snowman', 4.6, 12.6); L.t('elf', 12, 12); L.t('ginger', 12.5, 16.4); L.t('elf', 6.5, 10.5, { hard: 1 });
  L.t('shells', 13.5, 9.2); L.t('cookie', 13.9, 19.8); L.t('sweater', 11.2, 9);
  L.t('nut', 34, 22); L.t('nut', 42, 28); L.t('elf', 41.8, 24.5); L.t('nut', 36, 33.4); L.t('snowman', 40, 33.4, { hard: 1 });
  L.t('green', 38, 27); L.t('milk', 42.3, 31); L.t('shells', 34, 20.8); L.t('shells', 42, 26); L.t('pistolAmmo', 33.6, 31.5); L.t('barrel', 34, 24.6); L.t('barrel', 38.5, 33.6);
  L.t('gatling', 22, 15); L.t('pistolAmmo', 21, 15.8); L.t('pistolAmmo', 23, 15.8);
  L.t('snowman', 18.4, 12); L.t('nut', 25.5, 9.5); L.t('nut', 18.4, 8.8); L.t('ginger', 21, 11); L.t('ginger', 23, 11); L.t('elf', 22, 9.7, { hard: 1 });
  L.t('milk', 17.6, 16); L.t('armor', 29.5, 38.5); L.t('shells', 30.4, 37.6); L.t('cookie', 28, 37.5); L.t('eggnog', 30, 10); L.t('shells', 31, 9); L.t('milk', 31, 11);
  return L;
}

// ---------------------------------------------------------------- 2
function village() {
  const L = common('Silent Night Village');
  const g = L.grid = new Grid(56, 56, { wallTop: 6 });
  Object.assign(L, {
    intro: 'All is calm. Nothing is bright. Something is moving between the cabins.',
    song: 'kings', start: { x: 27, z: 51.5, yaw: 0 },
    ambient: [0.06, 0.08, 0.14], skyLight: [0.16, 0.25, 0.46], moon: 3.4, fog: [0.03, 0.05, 0.1], fogD: 0.013, sky: 'aurora', snow: true,
  });
  const out = { f: 0, sky: true, wall: 'cliff', floor: 'snow' };
  g.rect(24, 46, 6, 8, out).rect(25, 40, 4, 6, { ...out, floor: 'cobble' });
  g.rect(13, 10, 28, 30, out);
  g.rect(20, 18, 14, 14, { floor: 'cobble' });
  g.rect(25, 32, 4, 8, { floor: 'cobble' });
  for (const [x, z, w, h] of [[13, 10, 5, 4], [37, 34, 4, 6], [13, 35, 4, 5]]) g.rect(x, z, w, h, { f: 0.4, step: 'snow' });
  const cabin = (x, z, w, h, inner = {}) => {
    g.block(x, z, w, h, { face: 'logs', top: 3.8 });
    g.rect(x + 1, z + 1, w - 2, h - 2, { f: 0.2, c: 3.2, top: 3.8, wall: 'wood', floor: 'planks', ceil: 'beams', step: 'wood', string: 1, ...inner });
    L.p('roof', x + w / 2, z + h / 2, { w, h, y: 3.8 });
    L.l(x + w / 2, 2.7, z + h / 2, 'warm', 1.9, 10);
  };
  cabin(14, 20, 6, 8); g.addDoor(19, 23, 1, 2, { axis: 'x', f: 0.2, c: 2.8, top: 3.8, wall: 'logs' });
  cabin(34, 12, 7, 7); g.addDoor(36, 18, 2, 1, { axis: 'z', f: 0.2, c: 2.8, top: 3.8, wall: 'logs' });
  cabin(31, 33, 6, 6); g.addDoor(31, 35, 1, 2, { axis: 'x', f: 0.2, c: 2.8, top: 3.8, wall: 'logs' });
  cabin(17, 33, 6, 6); g.addDoor(22, 35, 1, 2, { axis: 'x', f: 0.2, c: 2.8, top: 3.8, wall: 'logs' });
  // Frozen lake
  g.rect(10, 29, 3, 4, { ...out });
  g.rect(2, 20, 9, 22, { f: -0.4, sky: true, wall: 'ice', floor: 'ice', step: 'ice' });
  g.rect(3, 21, 3, 3, { f: 0, floor: 'snow' });
  g.rect(2, 14, 4, 4, { f: -0.4, c: 3, wall: 'ice', floor: 'ice', ceil: 'ice', secret: 0 });
  g.addDoor(3, 18, 1, 2, { axis: 'z', f: -0.4, c: 2.2, wall: 'ice', floor: 'ice', secret: true });
  // Chapel
  g.addDoor(41, 25, 1, 2, { axis: 'x', c: 3.6, key: 'red', wall: 'cliff', floor: 'cobble' });
  g.rect(42, 19, 11, 14, { f: 0, c: 8, wall: 'stone', floor: 'checker', ceil: 'beams', step: 'stone' });
  g.rect(50, 22, 3, 8, { f: 0.8, floor: 'giftR' }); g.rect(49, 23, 1, 6, { f: 0.4, floor: 'giftR' });
  for (const x of [44, 47]) for (const z of [21, 30]) g.block(x, z, 1, 1, { face: 'stone' });
  g.addDoor(46, 33, 1, 1, { axis: 'z', c: 2.6, wall: 'stone', floor: 'checker', secret: true });
  g.rect(44, 34, 5, 4, { f: 0, c: 3.4, wall: 'stone', floor: 'cobble', secret: 1 });
  // North gate
  g.addDoor(26, 9, 2, 1, { axis: 'z', c: 3.8, key: 'green', wall: 'cliff', floor: 'cobble' });
  g.rect(22, 2, 10, 7, { ...out, floor: 'cobble', string: 1 });
  g.secrets = 2;

  L.exit = { x: 27, z: 3 }; L.p('exit', 27, 2.6, { rot: 0 });
  L.p('tree', 27, 25, { s: 3, star: true, big: true });
  for (const [x, z, r] of [[24.4, 26.5, 0], [29.4, 23.6, 1], [28, 27.6, 2], [25.4, 22.6, 3]]) L.p('gifts', x, z, { rot: r });
  for (const [x, z] of [[21, 19], [33, 19], [21, 31], [33, 31], [25.3, 39.4], [28.7, 39.4], [25.3, 44], [28.7, 44], [10.6, 28.6], [24.5, 10.7], [29.5, 10.7], [40.3, 23.7], [40.3, 28.3], [24, 8], [30, 8]]) L.p('lamp', x, z);
  for (const [x, z, s] of [[14.4, 11.2, 1.3], [16.6, 12.6, 1], [14, 16.5, 1.1], [20, 11.3, 1.2], [32.6, 11, 1.1], [39.8, 20.7, 1], [38.4, 35.5, 1.3], [40, 38.4, 1.1], [39.6, 31, 1], [14.2, 38.6, 1.3], [15.8, 36, 1], [14, 31, 0.9], [24.5, 38.8, 0.9], [29.8, 38.9, 0.9], [25, 52.8, 1.2], [29, 52.9, 1.1], [24.7, 48, 1], [29.3, 49, 1.15], [23, 3.2, 1.1], [31, 3.2, 1.1], [4.5, 22.5, 1.1]]) L.p('pine', x, z, { s });
  L.p('sleigh', 23.2, 12.5, { rot: 0.7 }); L.p('snowpile', 38.6, 22.4); L.p('snowpile', 18.3, 16); L.p('snowpile', 24.8, 34);
  L.p('statue', 24.6, 11.5); L.p('statue', 29.4, 11.5);
  L.p('fireplace', 15.35, 24, { rot: Math.PI / 2 }); L.p('fireplace', 39.65, 15.5, { rot: -Math.PI / 2 }); L.p('fireplace', 35.65, 36, { rot: -Math.PI / 2 }); L.p('fireplace', 18.35, 36, { rot: Math.PI / 2 });
  L.p('bench', 17, 21.5); L.p('tree', 35.8, 13.8, { s: 0.7 }); L.p('bench', 34, 37.5, { rot: Math.PI }); L.p('shelf', 20, 34.4);
  L.p('statue', 51.8, 22.8); L.p('statue', 51.8, 29.2); L.p('tree', 43.2, 20.2, { s: 1.1 }); L.p('tree', 43.2, 31.8, { s: 1.1 });
  for (const z of [22.8, 25, 27, 29.2]) L.p('lantern', 48.4, z);
  for (const [x, z] of [[4, 27], [8.6, 38], [3, 40]]) L.p('icicle', x, z);
  L.l(51.5, 5, 26, 'red', 2.6, 13); L.l(46, 6, 26, 'gold', 2.4, 14); L.l(46.5, 2.6, 36, 'blue', 1.8); L.l(4, 1.6, 16, 'blue', 2.2);
  L.l(6, 2, 30, 'blue', 1.6, 12); L.l(7, 2, 38, 'blue', 1.4, 12);

  L.t('shells', 26, 49); L.t('cookie', 28, 47); L.t('pistolAmmo', 25.6, 42);
  L.t('elf', 27, 36.5); L.t('ginger', 24, 33); L.t('ginger', 29.8, 33.5);
  L.t('elf', 21, 28.8); L.t('elf', 33, 27); L.t('nut', 22, 19); L.t('nut', 32, 19.6); L.t('snowman', 27, 16); L.t('ginger', 30, 14); L.t('ginger', 23, 15, { hard: 1 });
  L.t('deer', 37, 29.5); L.t('deer', 17, 18, { hard: 1 }); L.t('deer', 39, 25.6);
  L.t('shells', 22.7, 24.5); L.t('milk', 31.4, 25.4); L.t('pistolAmmo', 27, 20.7); L.t('sweater', 15, 13.2); L.t('cookie', 39, 37);
  for (const [x, z] of [[20.8, 24.5], [30.4, 32.2], [23.6, 38.6], [34.6, 20.4]]) L.t('barrel', x, z);
  L.t('launcher', 16.8, 24); L.t('baubles', 16, 26.2); L.t('elf', 17.5, 26); L.t('elf', 17.6, 22, { hard: 1 });
  L.t('milk', 38.5, 14); L.t('nut', 37, 15); L.t('ginger', 38.6, 16.4); L.t('shells', 35.6, 16.6); L.t('baubles', 36.4, 13.6);
  L.t('armor', 34.5, 36); L.t('ginger', 33.4, 34.6); L.t('ginger', 33.6, 37); L.t('pistolAmmo', 32.8, 37.5);
  L.t('gatling', 20, 36); L.t('pistolAmmo', 19.6, 37.4); L.t('nut', 20.4, 34.8, { hard: 1 }); L.t('cookie', 21.4, 37.4);
  L.t('red', 4.5, 38.8); L.t('snowman', 5.6, 36.6); L.t('snowman', 8.4, 24.4); L.t('deer', 5, 31); L.t('elf', 9.6, 40.2, { hard: 1 }); L.t('shells', 9.4, 33.8); L.t('milk', 3.2, 34.5); L.t('baubles', 9.6, 21.4);
  L.t('bfg', 3.4, 15); L.t('stardust', 4.8, 15); L.t('stardust', 4.8, 16.6);
  L.t('nut', 45.5, 22.8); L.t('nut', 45.5, 29.2); L.t('nut', 50.8, 24.4); L.t('nut', 50.8, 27.6); L.t('snowman', 47.8, 26); L.t('deer', 51.6, 26, { hard: 1 });
  L.t('green', 52, 26); L.t('milk', 43, 24); L.t('shells', 43, 28.5); L.t('baubles', 48.6, 20); L.t('eggnog', 48.6, 32); L.t('stardust', 45, 36.5); L.t('armor', 47.6, 36.5); L.t('baubles', 45, 35);
  L.t('snowman', 24, 5.5); L.t('snowman', 30, 5.5); L.t('nut', 27, 4.6); L.t('elf', 28.5, 6.4, { hard: 1 }); L.t('milk', 22.8, 8.2); L.t('shells', 31, 8.2);
  return L;
}

// ---------------------------------------------------------------- 3
function hearth() {
  const L = common("Krampus' Hearth");
  const g = L.grid = new Grid(48, 50, { wallTop: 9 });
  Object.assign(L, {
    intro: 'The coal seams under the Pole are burning. He is waiting at the bottom of them.',
    song: 'carol', start: { x: 24.5, z: 46.4, yaw: 0 },
    ambient: [0.1, 0.085, 0.12], skyLight: [0.24, 0.15, 0.17], moon: 2.1, moonColor: 0xffb088, fog: [0.07, 0.022, 0.022], fogD: 0.011, haze: 0.008, sky: 'ember', embers: true,
  });
  const hell = { wall: 'hell', floor: 'stone', ceil: 'hell', step: 'hell' };
  g.rect(22, 43, 5, 5, { f: 0, c: 4, ...hell });
  g.addDoor(23, 42, 3, 1, { axis: 'z', c: 3.4, ...hell });
  g.rect(17, 30, 15, 12, { f: 0, c: 8, ...hell });
  g.rect(18, 32, 5, 8, { f: -0.45, floor: 'lava', hurt: 1 }); g.rect(26, 32, 5, 8, { f: -0.45, floor: 'lava', hurt: 1 });
  g.rect(20, 35, 1, 2, { f: 0, floor: 'stone', hurt: 0 }); g.rect(28, 35, 1, 2, { f: 0, floor: 'stone', hurt: 0 });
  // Side galleries
  g.addDoor(16, 35, 1, 2, { axis: 'x', c: 3, ...hell }); g.rect(6, 31, 10, 10, { f: 0, c: 5, ...hell, wall: 'stone' });
  for (const [x, z] of [[9, 34], [12, 34], [9, 37], [12, 37]]) g.block(x, z, 1, 1, { face: 'hell' });
  g.addDoor(32, 35, 1, 2, { axis: 'x', c: 3, ...hell }); g.rect(33, 31, 10, 10, { f: 0, c: 5, ...hell, wall: 'stone' });
  g.rect(35, 33, 6, 6, { f: -0.45, floor: 'lava', hurt: 1 }); g.rect(37, 35, 2, 2, { f: 0, hurt: 0, floor: 'stone' }); g.rect(33, 35, 4, 1, { f: 0, hurt: 0, floor: 'stone' });
  g.addDoor(5, 36, 1, 1, { axis: 'x', c: 2.6, ...hell, wall: 'stone', secret: true }); g.rect(2, 35, 3, 3, { f: 0, c: 3, ...hell, wall: 'ginger', secret: 0 });
  // Arena
  g.addDoor(23, 29, 3, 1, { axis: 'z', c: 4.2, key: 'red', ...hell });
  g.rect(9, 5, 31, 24, { f: 0, sky: true, ...hell });
  for (const [x, z, w, h] of [[9, 5, 4, 5], [36, 5, 4, 5], [9, 24, 5, 5], [35, 24, 5, 5]]) g.rect(x, z, w, h, { f: -0.45, floor: 'lava', hurt: 1 });
  g.rect(18, 5, 13, 6, { f: 0.4 }); g.rect(19, 5, 11, 5, { f: 0.8 }); g.rect(20, 5, 9, 4, { f: 1.2, floor: 'giftR' });
  for (const [x, z] of [[15, 12], [33, 12], [15, 21], [33, 21], [21, 16], [27, 16]]) g.block(x, z, 1, 1, { face: 'hell', top: 5 });
  g.secrets = 1;

  L.boss = true;
  for (const [x, z] of [[18, 31], [31, 31], [18, 41], [31, 41], [22.6, 43.6], [26.4, 43.6]]) L.p('brazier', x, z);
  for (const [x, z] of [[14.4, 11.4], [34.6, 11.4], [14.4, 22.6], [34.6, 22.6], [21.5, 28.3], [27.5, 28.3], [19.5, 10.4], [29.5, 10.4], [7, 32], [15, 32], [7, 40], [15, 40], [34, 32], [42, 32], [34, 40], [42, 40]]) L.p('brazier', x, z);
  L.p('throne', 24.5, 5.9); L.p('deadtree', 11, 14, { s: 1.4 }); L.p('deadtree', 38, 15, { s: 1.5, rot: 2 }); L.p('deadtree', 11.5, 20, { s: 1.2, rot: 4 }); L.p('deadtree', 38, 20.4, { s: 1.2, rot: 1 });
  L.p('gifts', 21.4, 6.6); L.p('gifts', 27.6, 6.6, { rot: 2 });
  for (const [x, z] of [[20.5, 33.4], [20.5, 38], [28.5, 33.4], [28.5, 38], [38, 34], [38, 38.4], [10, 7], [38, 7], [11, 26.5], [37.5, 26.5]]) L.l(x, 1.1, z, 'ember', 1.9, 10);
  L.l(3.5, 2.4, 36.5, 'gold', 1.6); L.l(24.5, 5, 9, 'gold', 2.6, 15); L.l(24.5, 3, 18.5, 'gold', 1.6, 12);

  L.t('shells', 23, 47.3); L.t('pistolAmmo', 26, 47.3); L.t('shotgun', 24.5, 44.4); L.t('milk', 22.7, 46);
  L.t('ginger', 24.5, 37); L.t('ginger', 23.6, 34); L.t('ginger', 25.4, 34); L.t('nut', 18.3, 31.3, { hard: 1 }); L.t('nut', 30.8, 31.3); L.t('deer', 24.5, 31.4); L.t('elf', 20.5, 36); L.t('elf', 28.5, 36);
  L.t('baubles', 17.5, 41.4); L.t('shells', 31.4, 41.4); L.t('cookie', 17.5, 33.6); L.t('cookie', 31.5, 33.6); L.t('barrel', 17.5, 38.7); L.t('barrel', 31.5, 38.7);
  L.t('snowman', 10.8, 32.4); L.t('snowman', 7.4, 36); L.t('deer', 11, 39.5); L.t('elf', 14.2, 38.8); L.t('launcher', 11, 36); L.t('baubles', 7, 33.6); L.t('milk', 7, 38.6); L.t('gatling', 13.8, 39.7); L.t('pistolAmmo', 14.6, 33.4); L.t('barrel', 14.4, 35);
  L.t('nut', 42, 34); L.t('nut', 42, 38); L.t('nut', 38, 32); L.t('elf', 38, 40.2); L.t('red', 38, 36); L.t('armor', 42.3, 36); L.t('shells', 36, 40.3); L.t('milk', 40, 40.3); L.t('stardust', 40, 31.7);
  L.t('bfg', 3.5, 36.5); L.t('stardust', 2.7, 35.6); L.t('stardust', 2.7, 37.4); L.t('eggnog', 4.3, 35.5);
  L.t('krampus', 24.5, 8);
  for (const [x, z] of [[16.5, 15], [32.5, 15], [16.5, 19], [32.5, 19]]) L.t('milk', x, z);
  for (const [x, z] of [[14.6, 17], [34.6, 17]]) L.t('baubles', x, z);
  for (const [x, z] of [[17, 26], [32, 26]]) L.t('shells', x, z);
  for (const [x, z] of [[19, 26], [30, 26]]) L.t('pistolAmmo', x, z);
  L.t('stardust', 24.5, 13); L.t('sweater', 24.5, 26); L.t('barrel', 22.5, 19); L.t('barrel', 26.6, 19); L.t('barrel', 17.6, 9.8); L.t('barrel', 31.6, 9.8);
  return L;
}

export const LEVELS = [workshop, village, hearth];
export const KEYS = ['red', 'green'];

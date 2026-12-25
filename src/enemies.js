// Enemy behaviour. Movement follows a breadth-first distance field centred on the player.
import * as THREE from 'three';
import { CS } from './grid.js';
import { enemyModel, projModel } from './models.js';
import { cloneUber } from './materials.js';
import { play } from './audio.js';

export const TYPES = {
  ginger: { hp: 45, r: 0.36, h: 1.6, speed: 5, dmg: 10, melee: 1.5, cd: 0.85, wind: 0.26, pain: 0.55, crumbs: [0x9a5a24, 0x6a3a14, 0xf6efe4], pts: 'Gingerbread fiend' },
  elf: { hp: 60, r: 0.36, h: 1.5, speed: 3.6, dmg: 12, range: 22, melee: 1.5, cd: 1.9, wind: 0.48, pain: 0.5, crumbs: [0x0d6a30, 0xb0101c, 0xffc850], pts: 'Rogue elf' },
  nut: { hp: 80, r: 0.42, h: 2.2, speed: 2.7, dmg: 11, range: 30, cd: 2.0, wind: 0.62, pain: 0.35, crumbs: [0xa00c16, 0xe8e4da, 0x7a4a24], pts: 'Nutcracker' },
  deer: { hp: 160, r: 0.6, h: 1.9, speed: 4.4, dmg: 22, melee: 2, cd: 1.6, wind: 0.6, pain: 0.2, crumbs: [0x5a3820, 0x3a2212, 0xffc850], pts: 'Hell-deer' },
  snowman: { hp: 260, r: 0.72, h: 2.3, speed: 1.9, dmg: 24, range: 26, melee: 2, cd: 2.5, wind: 0.75, pain: 0.1, crumbs: [0xe8f2ff, 0xc8dcf4], pts: 'Abominable snowman' },
  krampus: { hp: 2900, r: 1.05, h: 3.9, speed: 3.5, dmg: 30, melee: 3.4, cd: 1.5, wind: 0.6, pain: 0, crumbs: [0x2a1a14, 0x7a0a12, 0xff6010], pts: 'Krampus', boss: true },
};
const V = new THREE.Vector3(), turn = (a, b, m) => { let d = ((b - a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI; return a + Math.max(-m, Math.min(m, d)); };

export class Enemy {
  constructor(G, type, x, z, awake = false) {
    const T = this.T = TYPES[type]; Object.assign(this, { G, type, x, z, r: T.r, h: T.h, hp: T.hp, max: T.hp, vy: 0, yaw: Math.random() * 6.28, state: awake ? 'chase' : 'sleep', t: 0, cd: 0.6 + Math.random() * T.cd, walk: Math.random() * 9, flash: 0, look: Math.random() * 0.3, side: Math.random() < 0.5 ? 1 : -1, amp: 0, spawnT: awake ? 0.7 : 0, attack: 0, phase: 1, kx: 0, kz: 0 });
    this.y = G.grid.f[G.grid.cellAt(x, z)]; this.mat = cloneUber(); this.g = new THREE.Group(); this.parts = {}; const m = enemyModel(type);
    this.root = new THREE.Group(); this.g.add(this.root); for (const k in m) { const me = new THREE.Mesh(m[k][0], this.mat); me.position.set(...m[k][1]); me.castShadow = true; me.receiveShadow = true; me.userData.y0 = m[k][1][1]; this.root.add(me); this.parts[k] = me; }
    if (type === 'ginger') this.g.scale.setScalar(1.05); this.shadow = G.blob(T.r * 2.6); this.g.position.set(x, this.y, z); G.scene.add(this.g);
  }
  get alive() { return this.hp > 0; }
  wake(quiet) { if (this.state !== 'sleep') return; this.state = 'chase'; this.cd = 0.4 + Math.random() * 0.9; if (!quiet) play('a_' + this.type, this); }
  hurt(d, dx = 0, dz = 0, force = 1) {
    if (!this.alive || this.spawnT > 0.3) return; if (this.state === 'sleep') { d *= 1.4; this.wake(); } this.hp -= d; this.flash = 1; const k = 2.6 * force * Math.min(d / 30, 2.2) / (this.T.r * this.T.r * 8); this.kx += dx * k; this.kz += dz * k;
    if (this.hp <= 0) return this.die(dx, dz, d); if (Math.random() < this.T.pain * Math.min(1, d / 18) && this.state !== 'charge') { this.state = 'pain'; this.t = 0.32; }
    if (this.T.boss) { const p = this.hp < this.max * 0.34 ? 3 : this.hp < this.max * 0.67 ? 2 : 1; if (p > this.phase) { this.phase = p; this.state = 'roar'; this.t = 1.6; this.did = false; play('a_krampus'); } }
  }
  die(dx, dz, d) {
    const G = this.G, f = G.grid.f[G.grid.cellAt(this.x, this.z)] ?? 0; this.hp = 0; this.state = 'dead'; G.kills++; play('crumble', this); if (this.T.boss) play('a_krampus');
    const n = this.type === 'snowman' ? 60 : 30; G.fx.burst(this.x, this.y + this.h * 0.5, this.z, n, this.T.crumbs, { sp: 4.5, up: 2.5, s: 0.1, life: 1.3, g: 11, k: this.type === 'snowman' ? 0 : 1, floor: f, spread: this.r * 0.6 }); G.fx.confetti(this.x, this.y + this.h * 0.6, this.z, 12, f); if (this.type === 'snowman') G.fx.burst(this.x, this.y + 1, this.z, 20, 0xe8f2ff, { sp: 2, s: 0.8, life: 0.8, g: 0.5, a: 0.5, grow: 1 });
    this.g.updateMatrixWorld(true); const F = Math.min(d / 20, 3.5) + 1.2; let left = Object.keys(this.parts).length;
    for (const k in this.parts) { const p = this.parts[k]; p.matrixWorld.decompose(p.position, p.quaternion, p.scale); this.mat.fx.uFlash.value.w = 0; p.userData.done = () => { if (!--left) this.mat.dispose(); }; G.fx.chunk(p, new THREE.Vector3(dx * F * (0.6 + Math.random()) + (Math.random() - 0.5) * 3, 2.5 + Math.random() * 3.5, dz * F * (0.6 + Math.random()) + (Math.random() - 0.5) * 3), f, this.type === 'snowman' && k === 'body' ? 0.1 : 0.12 * this.T.h / 1.6); }
    G.scene.remove(this.g); this.shadow.visible = false; G.freeBlob(this.shadow); G.onKill(this);
  }
  eye() { return [this.x, this.y + this.h * 0.82, this.z]; }
  sees() { const p = this.G.player; return this.G.grid.clear(this.x, this.y + this.h * 0.8, this.z, p.x, p.y + 1.4, p.z); }
  step(dt, dirx, dirz, sp) { // move, refusing hazards and drops into them
    const g = this.G.grid, nx = this.x + dirx * (this.r + 0.4), nz = this.z + dirz * (this.r + 0.4), c = g.cellAt(nx, nz); if (c >= 0 && !g.solid[c] && g.hurt[c] && !this.T.boss) return true; const D = c >= 0 ? g.doors[g.door[c]] : null; if (D && !D.key && !D.secret && D.target === 0) this.G.openDoor(D);
    const hit = g.move(this, dirx * sp * dt, dirz * sp * dt, Math.min(this.r, 0.75), Math.min(this.h, 2.3)); this.moved = sp; return hit;
  }
  update(dt) {
    const G = this.G, p = G.player, T = this.T, g = G.grid, dx = p.x - this.x, dz = p.z - this.z, dist = Math.hypot(dx, dz), dy = p.y - this.y; this.moved = 0; this.t -= dt; this.cd -= dt; this.look -= dt; this.flash = Math.max(0, this.flash - dt * 7);
    if (this.look < 0) { this.look = 0.16 + Math.random() * 0.1; this.los = dist < 45 && this.sees(); if (this.state === 'sleep' && !G.cheat.notarget && p.hp > 0 && this.los && dist < 24) { const f = Math.sin(this.yaw) * dx + Math.cos(this.yaw) * dz; if (f > 0 || dist < 7) this.wake(); } }
    const face = Math.atan2(dx, dz), sp = T.speed * G.diff.speed;
    if (this.spawnT > 0) { this.spawnT -= dt; this.mat.fx.uDis.value = Math.max(0, this.spawnT / 0.7); }
    else if (p.hp <= 0 && this.state !== 'sleep') { this.state = 'chase'; this.amp *= 0.9; } else if (T.boss) this.boss(dt, dx, dz, dy, dist, face, sp);
    else switch (this.state) {
      case 'sleep': break;
      case 'pain': if (this.t < 0) this.state = 'chase'; break;
      case 'chase': {
        const melee = T.melee && dist < T.melee + 0.3 && Math.abs(dy) < 1.4;
        if (this.cd < 0 && this.los && (melee || (T.range && dist < T.range) || (this.type === 'deer' && dist < 17 && Math.abs(dy) < 1))) { this.state = 'wind'; this.t = T.wind / G.diff.speed; this.melee = melee; if (this.type === 'deer' && !melee) play('a_deer', this); break; }
        let mx = 0, mz = 0; if (this.los && Math.abs(dy) < 0.6 && dist < 14 && !this.stuck) { mx = dx / dist; mz = dz / dist; if (T.range && dist < 7) { mx *= -0.3; mz *= -0.3; } if (T.range) { mx += dz / dist * this.side * 0.9; mz -= dx / dist * this.side * 0.9; } } else [mx, mz] = this.path();
        const l = Math.hypot(mx, mz); if (l > 0.05 && !(T.melee && dist < T.melee * 0.75)) { mx /= l; mz /= l; this.yaw = turn(this.yaw, T.range && this.los ? face : Math.atan2(mx, mz), dt * 9); if (this.step(dt, mx, mz, sp)) { this.side *= -1; this.stuck = 0.7; } } else this.yaw = turn(this.yaw, face, dt * 9);
        if (this.stuck) this.stuck = Math.max(0, this.stuck - dt); break;
      }
      case 'wind': this.yaw = turn(this.yaw, face, dt * 8); if (this.t < 0) { this.attack = 1; this.cd = T.cd * (0.75 + Math.random() * 0.6) / G.diff.speed; this.fire(dx, dz, dy, dist); if (this.state === 'wind') { this.state = 'recover'; this.t = 0.28; } } break;
      case 'recover': if (this.t < 0) this.state = 'chase'; break;
      case 'charge': { this.yaw = Math.atan2(this.cx, this.cz); const hit = this.step(dt, this.cx, this.cz, 13.5); if ((this.hoof = (this.hoof || 0) - dt) < 0) { this.hoof = 0.13; play('hoof', this); G.fx.burst(this.x, this.y + 0.1, this.z, 3, 0xcfd8e8, { sp: 1.2, s: 0.35, life: 0.5, g: -0.3, a: 0.4 }); } if (dist < this.r + 1 && Math.abs(dy) < 1.5) { G.hurtPlayer(T.dmg, this, 9); this.state = 'recover'; this.t = 0.6; } else if (hit) { this.state = 'pain'; this.t = 0.95; play('land', this); G.shake(0.15); } else if (this.t < 0) this.state = 'chase'; break; }
    }
    // knockback, separation, gravity
    if (Math.abs(this.kx) + Math.abs(this.kz) > 0.05) { g.move(this, this.kx * dt, this.kz * dt, Math.min(this.r, 0.75), Math.min(this.h, 2.3)); const f = Math.exp(-7 * dt); this.kx *= f; this.kz *= f; }
    if (this.state !== 'sleep') { for (const o of G.enemies) if (o !== this && o.alive) { const ax = this.x - o.x, az = this.z - o.z, d = Math.hypot(ax, az), m = this.r + o.r; if (d < m && d > 0.01) g.move(this, ax / d * (m - d) * 0.4, az / d * (m - d) * 0.4, Math.min(this.r, 0.75), Math.min(this.h, 2.3)); } for (const c of G.world.colliders) { const ax = this.x - c.x, az = this.z - c.z, d = Math.hypot(ax, az), m = Math.min(this.r, 0.5) + c.r; if (d < m && d > 0.01) g.move(this, ax / d * (m - d), az / d * (m - d), Math.min(this.r, 0.75), Math.min(this.h, 2.3)); } }
    if (this.state !== 'leap') { const f = g.floorUnder(this.x, this.z, Math.min(this.r, 0.7), this.y); if (this.y > f + 0.02) { this.vy -= 22 * dt; this.y = Math.max(f, this.y + this.vy * dt); if (this.y === f) this.vy = 0; } else { this.y += (f - this.y) * Math.min(1, dt * 14); this.vy = 0; } }
    this.pose(dt, dist);
  }
  path() {
    const G = this.G, g = G.grid, i = g.cellAt(this.x, this.z); let best = -1, bd = G.flow[i] < 0 ? 1e9 : G.flow[i]; const x = i % g.w, z = (i / g.w) | 0;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { if (!a && !b) continue; const j = i + b * g.w + a; if (G.flow[j] < 0 || G.flow[j] >= bd || g.f[j] > g.f[i] + 0.52) continue; if (a && b && (G.flow[i + a] < 0 || G.flow[i + b * g.w] < 0)) continue; bd = G.flow[j]; best = j; }
    if (best < 0) return [0, 0]; return [((best % g.w) + 0.5) * CS - this.x, (((best / g.w) | 0) + 0.5) * CS - this.z];
  }
  muzzle(f, u, s) { const a = this.yaw; return [this.x + Math.sin(a) * f + Math.cos(a) * s, this.y + u, this.z + Math.cos(a) * f - Math.sin(a) * s]; }
  shoot(kind, from, speed, { dmg, spread = 0, lob = 0, splash = 0, r = 0.2, lead = 0.35 } = {}) { const G = this.G, p = G.player, d = Math.hypot(p.x - from[0], p.z - from[2]), t = d / speed, tx = p.x + p.vx * t * lead, tz = p.z + p.vz * t * lead, a = Math.atan2(tx - from[0], tz - from[2]) + spread, vy = (p.y + 1.1 - from[1]) / Math.max(t, 0.1) + (lob ? lob * t / 2 : 0); G.projectile({ kind, x: from[0], y: from[1], z: from[2], vx: Math.sin(a) * speed, vy: lob ? vy : Math.max(-speed, Math.min(speed, vy)), vz: Math.cos(a) * speed, g: lob, dmg, splash, r, foe: true }); }
  fire(dx, dz, dy, dist) {
    const G = this.G, T = this.T, dmg = T.dmg; if (this.melee) { if (dist < T.melee + 0.6 && Math.abs(dy) < 1.6) { G.hurtPlayer(dmg, this, 4); play('bite', this); } else play('cane', this); return; }
    if (this.type === 'elf') { play('dart', this); this.shoot('dart', this.muzzle(0.4, 0.95, -0.25), 13 * G.diff.speed, { dmg }); }
    if (this.type === 'snowman') { play('throw', this); this.shoot('snow', this.muzzle(0.9, 1.6, -0.4), 14, { dmg, lob: 9, splash: 2.4, r: 0.25 }); }
    if (this.type === 'nut') { const m = this.muzzle(1.45, 1.1, -0.28); play('musket', this); G.flash(m[0], m[1], m[2], 0xffa040, 9, 0.09); G.fx.burst(...m, 8, [0xffd080, 0xff8030], { sp: 2, s: 0.3, life: 0.12, g: 0, add: true, boost: 1.5 }); G.fx.burst(...m, 5, 0xa8a8b0, { sp: 0.9, s: 0.35, life: 0.8, g: -0.6, a: 0.35, grow: 0.6 });
      const p = G.player, sp = Math.hypot(p.vx, p.vz), ch = Math.max(0.18, 0.92 - dist * 0.017 - sp * 0.035); const e = Math.random() < ch ? 0 : 0.6 + Math.random() * 0.8, a = Math.random() * 6.28, tx = p.x + Math.cos(a) * e, ty = p.y + 1.2 + Math.sin(a) * e * 0.5, tz = p.z + Math.sin(a) * e; G.tracer(m, [tx, ty, tz]); if (!e) G.hurtPlayer(dmg, this, 2); else { const D = Math.hypot(tx - m[0], ty - m[1], tz - m[2]), q = [(tx - m[0]) / D, (ty - m[1]) / D, (tz - m[2]) / D], h = G.grid.ray(...m, ...q, 60); if (h) G.wallHit(m[0] + q[0] * h.t, m[1] + q[1] * h.t, m[2] + q[2] * h.t, h); } }
    if (this.type === 'deer') { this.state = 'charge'; this.t = 1.5; this.cx = dx / dist; this.cz = dz / dist; }
  }
  boss(dt, dx, dz, dy, dist, face, sp) {
    const G = this.G, g = G.grid; const hot = 1 + (this.phase - 1) * 0.28;
    switch (this.state) {
      case 'sleep': if (this.los && dist < 46) { this.wake(true); play('a_krampus'); this.state = 'roar'; this.t = 1.8; this.did = true; G.bossAwake(this); } break;
      case 'pain': this.state = 'chase'; break;
      case 'roar': this.yaw = turn(this.yaw, face, dt * 4); G.shake(0.05); if (this.t < 0) { this.state = 'chase'; this.cd = 0.3; if (!this.did) { this.did = true; const n = this.phase === 2 ? ['ginger', 'ginger', 'ginger', 'elf'] : ['ginger', 'ginger', 'deer', 'elf', 'elf']; n.forEach((k, i) => { const a = i / n.length * 6.28, x = 24.5 * CS + Math.sin(a) * 13, z = 17 * CS + Math.cos(a) * 9, c = g.cellAt(x, z); if (c >= 0 && !g.solid[c] && !g.hurt[c]) G.spawnFoe(k, x, z); }); } } break;
      case 'chase': {
        this.yaw = turn(this.yaw, face, dt * 5); if (dist > 3) { let [mx, mz] = this.los ? [dx, dz] : this.path(); const l = Math.hypot(mx, mz) || 1; if (this.step(dt, mx / l, mz / l, sp * hot) && this.los) this.step(dt, -mz / l * this.side, mx / l * this.side, sp); }
        if (this.cd < 0) { const o = dist < 4 ? ['swipe', 'swipe', 'leap'] : dist < 12 ? ['fan', 'leap', 'fan', 'rain'] : ['fan', 'rain', 'leap']; if (!this.los) o.splice(0, 9, 'rain', 'leap'); let a = o[(Math.random() * o.length) | 0]; if (a === this.last && a !== 'swipe') a = o[(o.indexOf(a) + 1) % o.length]; this.last = this.act = a; this.state = 'wind'; this.t = (a === 'swipe' ? 0.36 : a === 'leap' ? 0.6 : 0.62) / hot; if (a !== 'swipe') play('a_deer', this); } break;
      }
      case 'wind': this.yaw = turn(this.yaw, face, dt * 6); if (this.t < 0) { this.attack = 1; this.cd = 1.5 / hot; this.state = 'recover'; this.t = 0.4;
        if (this.act === 'swipe') { play('cane', this); if (dist < 4.4 && Math.abs(dy) < 2.4) { G.hurtPlayer(28, this, 13); play('bite', this); } }
        if (this.act === 'fan') { const n = 3 + this.phase * 2; for (let i = 0; i < n; i++) this.shoot('coal', this.muzzle(1.4, 2.7, 0), 15 + this.phase, { dmg: 15, spread: (i - (n - 1) / 2) * 0.13, splash: 1.8, r: 0.28 }); play('launcher', this); }
        if (this.act === 'rain') { for (let i = 0; i < 6 + this.phase * 3; i++) { const p = G.player, a = Math.random() * 6.28, q = i ? Math.sqrt(Math.random()) * 9 : 0; G.meteor(p.x + p.vx * 0.5 + Math.cos(a) * q, p.z + p.vz * 0.5 + Math.sin(a) * q, 0.9 + i * 0.13); } }
        if (this.act === 'leap') { this.state = 'leap'; const T = this.lt = 0.95; this.t = T; this.sx = this.x; this.sz = this.z; this.sy = this.y; const q = Math.max(0, dist - 1.6) / dist; let tx = this.x + dx * q, tz = this.z + dz * q; const c = g.cellAt(tx, tz); if (c < 0 || g.solid[c]) { tx = this.x; tz = this.z; } this.tx = tx; this.tz = tz; } } break;
      case 'leap': { const k = Math.min(1, 1 - this.t / this.lt); const e = { x: this.sx + (this.tx - this.sx) * k, z: this.sz + (this.tz - this.sz) * k }, c = g.cellAt(e.x, e.z); if (!g.solid[c]) { this.x = e.x; this.z = e.z; } const f = g.f[g.cellAt(this.x, this.z)]; this.y = this.sy + (f - this.sy) * k + Math.sin(k * Math.PI) * 5; if (k >= 1) { this.y = f; this.state = 'recover'; this.t = 0.75; play('slam', this); G.shake(0.7); for (let i = 0; i < 3; i++) G.fx.ring(this.x, f + 0.1 + i * 0.03, this.z, 9 + i, 0xff5018, 0.55 + i * 0.1); G.fx.burst(this.x, f + 0.2, this.z, 50, [0x5a4a44, 0xff7020], { sp: 9, up: 3, s: 0.2, life: 1, g: 12, floor: f }); if (dist < 8.5 && G.player.y < f + 0.45) G.hurtPlayer(Math.round(38 * (1 - dist / 11)), this, 12); } break; }
      case 'recover': if (this.t < 0) this.state = 'chase'; break;
    }
    const f = g.floorUnder(this.x, this.z, 0.6, this.y); if (this.state !== 'leap' && this.y < f) this.y = f;
  }
  pose(dt, dist) {
    const P = this.parts, m = this.moved, T = this.T, S = Math.sin, k = T.h / 1.7; this.amp += ((m ? Math.min(1, m / 4) : 0) - this.amp) * Math.min(1, dt * 9); this.walk += dt * (m ? 4 + m * 1.7 / k : 0); this.attack = Math.max(0, this.attack - dt * 3.4); const w = this.walk, a = this.amp, tm = this.G.time + this.side * 3 + this.max, wd = this.state === 'wind' ? Math.min(1, 1 - Math.max(this.t, 0) / (T.wind + 0.01)) : 0, at = this.attack, pn = this.state === 'pain' ? Math.max(0, this.t) * 1.6 : 0;
    this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = this.yaw; const R = this.root; R.rotation.set(-pn * 0.7, 0, 0); R.position.y = 0;
    const F = this.mat.fx.uFlash.value; F.set(1, 0.32, 0.2, this.flash * 0.55); if (wd && T.boss) F.set(1, 0.3, 0.05, wd * 0.25 * (0.5 + 0.5 * S(this.G.time * 40)));
    if (this.type === 'snowman') { const h = Math.abs(S(w * 0.75)) * a; R.position.y = h * 0.28; R.scale.set(1 + (1 - h) * 0.06 * a, 1 - (1 - h) * 0.1 * a, 1 + (1 - h) * 0.06 * a); P.head.rotation.set(-pn * 0.3 + S(tm * 1.4) * 0.05, S(tm * 0.8) * 0.12, S(tm) * 0.06); P.armR.rotation.x = -wd * 2.5 + at * 1.6 + S(tm * 1.5) * 0.1; P.armL.rotation.x = S(tm * 1.7) * 0.15 - wd * 0.6; }
    else if (this.type === 'deer') { const c = this.state === 'charge', g = c ? 1.05 : 0.65; for (const [n, o] of [['legL', 0], ['legR', c ? 0.5 : Math.PI], ['hindL', c ? 2.6 : Math.PI], ['hindR', c ? 3.1 : 0]]) P[n].rotation.x = S(w * 1.2 + o) * g * a; R.position.y = Math.abs(S(w * 1.2)) * 0.1 * a; R.rotation.x += c ? S(w * 1.2) * 0.07 : -wd * 0.16; P.head.rotation.set((c ? 0.75 : 0) + wd * 0.8 - at * 0.9 + S(tm * 1.6) * 0.05, S(tm * 0.7) * 0.15 * (1 - wd), 0); if (wd) P.legL.rotation.x = -0.4 - 0.5 * S(this.G.time * 18); }
    else {
      const s = S(w) * 0.75 * a; P.legL.rotation.x = s; P.legR.rotation.x = -s; R.position.y = Math.abs(S(w)) * 0.06 * k * a; R.rotation.z = S(w) * 0.05 * a; P.head.rotation.set(S(tm * 1.8) * 0.04 - pn * 0.5, S(tm * 0.9) * 0.14 * (1 - a), this.type === 'ginger' ? S(w) * 0.12 * a : 0);
      if (this.type === 'nut') { P.armR.rotation.set(-0.08 - wd * 0.12 - at * 0.35, 0, 0); P.armL.rotation.set(-0.25 - wd * 0.12 - at * 0.3, 0.55, 0); P.jaw.rotation.x = 0.12 + Math.abs(S(tm * 5)) * 0.22 * (this.state === 'sleep' ? 0 : 1) + at * 0.4; } else { P.armL.rotation.x = -s * 0.9 - wd * 0.4; P.armR.rotation.x = s * 0.9 - wd * 2.4 + at * 1.5; if (this.type === 'ginger' && !wd) P.armR.rotation.x -= 0.9 * a; P.armL.rotation.z = -S(tm * 1.9) * 0.05; P.armR.rotation.z = S(tm * 1.9) * 0.05; }
      if (T.boss) { if (this.state === 'roar') { P.armL.rotation.set(-0.5, 0, -1.3); P.armR.rotation.set(-0.5, 0, 1.3); P.head.rotation.x = -0.5 + S(this.G.time * 45) * 0.05; } if (this.state === 'leap') { P.armL.rotation.x = P.armR.rotation.x = -2.6; P.legL.rotation.x = P.legR.rotation.x = -0.6; } if (wd && this.act !== 'swipe') P.armL.rotation.x = -wd * 2.4; }
    }
    const f = this.G.grid.f[this.G.grid.cellAt(this.x, this.z)] ?? this.y; this.shadow.position.set(this.x, f + 0.03, this.z); if (this.type === 'krampus') this.G.bossHp(this);
  }
  dispose() { this.G.scene.remove(this.g); this.mat.dispose(); }
}

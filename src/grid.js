// The world is a grid of cells, each with its own floor and ceiling height.
// Everything here is plain data and maths: no rendering, so Node can test it.
export const CS = 2;            // cell size in metres
export const STEP = 0.5;        // tallest ledge you can walk up

export class Grid {
  constructor(w, h, { wallTop = 5 } = {}) {
    this.w = w; this.h = h; this.wallTop = wallTop;
    const n = w * h;
    this.solid = new Uint8Array(n).fill(1);
    this.f = new Float32Array(n);
    this.c = new Float32Array(n);
    this.top = new Float32Array(n).fill(wallTop);
    this.sky = new Uint8Array(n);
    this.hurt = new Uint8Array(n);
    this.secret = new Int16Array(n).fill(-1);
    this.string = new Uint8Array(n);
    this.door = new Int16Array(n).fill(-1);
    this.wall = new Array(n).fill('brick');
    this.floorT = new Array(n).fill('planks');
    this.ceilT = new Array(n).fill('beams');
    this.stepT = new Array(n).fill(null);
    this.face = new Array(n).fill(null);
    this.doors = [];
    this.secrets = 0;
  }
  i(x, z) { return z * this.w + x; }
  inside(x, z) { return x >= 0 && z >= 0 && x < this.w && z < this.h; }
  cellAt(px, pz) {
    const x = Math.floor(px / CS), z = Math.floor(pz / CS);
    return this.inside(x, z) ? this.i(x, z) : -1;
  }
  // Carve (or overwrite) a rectangle of open cells.
  rect(x, z, w, h, o = {}) {
    for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) {
      const i = this.i(a, b);
      if (this.solid[i]) { this.solid[i] = 0; this.sky[i] = 0; this.hurt[i] = 0; }
      if (o.f !== undefined) this.f[i] = o.f;
      if (o.c !== undefined) { this.c[i] = o.c; this.sky[i] = 0; this.top[i] = o.c + 0.8; }
      if (o.sky) { this.sky[i] = 1; this.c[i] = 60; }
      if (o.top !== undefined) this.top[i] = o.top;
      if (o.wall) this.wall[i] = o.wall;
      if (o.floor) this.floorT[i] = o.floor;
      if (o.ceil) this.ceilT[i] = o.ceil;
      if (o.step) this.stepT[i] = o.step;
      if (o.hurt !== undefined) this.hurt[i] = o.hurt;
      if (o.string !== undefined) this.string[i] = o.string ? 1 : 0;
      if (o.secret !== undefined) this.secret[i] = o.secret;
    }
    return this;
  }
  block(x, z, w, h, { face = null, top } = {}) {
    for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) {
      const i = this.i(a, b);
      this.solid[i] = 1; this.face[i] = face;
      if (top !== undefined) this.top[i] = top;
    }
    return this;
  }
  // axis 'x': you walk along x to pass through it.
  addDoor(x, z, w, h, { axis, key = null, f = 0, c = 3, secret = false, ...o } = {}) {
    this.rect(x, z, w, h, { f, c, ...o });
    const cells = [];
    for (let b = z; b < z + h; b++) for (let a = x; a < x + w; a++) {
      const i = this.i(a, b); this.door[i] = this.doors.length; cells.push(i);
    }
    this.doors.push({ x, z, w, h, axis, key, secret, f, c, cells, open: 0, target: 0, hold: 0, found: false });
    return this;
  }
  ceilEff(i) {
    const d = this.door[i];
    if (d < 0) return this.c[i];
    return this.f[i] + (this.c[i] - this.f[i]) * this.doors[d].open;
  }
  passable(i, y, height, step = STEP) {
    if (i < 0 || this.solid[i]) return false;
    if (this.f[i] > y + step) return false;
    return this.ceilEff(i) >= Math.max(y, this.f[i]) + height;
  }
  // Slide a circle through the grid one axis at a time. Returns true if it hit a wall.
  move(e, dx, dz, r, height, step = STEP) {
    let hit = false;
    const lim = CS * 0.45, steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / lim));
    for (let s = 0; s < steps; s++) {
      if (dx && this.axis(e, 'x', dx / steps, r, height, step)) hit = true;
      if (dz && this.axis(e, 'z', dz / steps, r, height, step)) hit = true;
    }
    return hit;
  }
  axis(e, ax, d, r, height, step) {
    const oth = ax === 'x' ? 'z' : 'x', q = r * 0.98;
    e[ax] += d;
    const lead = Math.floor((e[ax] + Math.sign(d) * r) / CS);
    const a = Math.floor((e[oth] - q) / CS), b = Math.floor((e[oth] + q) / CS);
    for (let k = a; k <= b; k++) {
      const x = ax === 'x' ? lead : k, z = ax === 'x' ? k : lead;
      if (!this.inside(x, z) || !this.passable(this.i(x, z), e.y, height, step)) {
        e[ax] = d > 0 ? lead * CS - r - 1e-4 : (lead + 1) * CS + r + 1e-4;
        return true;
      }
    }
    return false;
  }
  floorUnder(x, z, r, y, step = STEP) {
    let f = -Infinity;
    const q = r * 0.7;
    for (const [a, b] of [[0, 0], [q, 0], [-q, 0], [0, q], [0, -q]]) {
      const i = this.cellAt(x + a, z + b);
      if (i >= 0 && !this.solid[i] && this.f[i] <= y + step + 0.01 && this.f[i] > f) f = this.f[i];
    }
    return f === -Infinity ? y : f;
  }
  // March a ray through the cells. Returns null or {t, nx, ny, nz, cell, door}.
  ray(ox, oy, oz, dx, dy, dz, max) {
    let x = Math.floor(ox / CS), z = Math.floor(oz / CS);
    const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    const tdx = dx ? Math.abs(CS / dx) : Infinity, tdz = dz ? Math.abs(CS / dz) : Infinity;
    let tx = dx ? ((dx > 0 ? x + 1 : x) * CS - ox) / dx : Infinity;
    let tz = dz ? ((dz > 0 ? z + 1 : z) * CS - oz) / dz : Infinity;
    let t = 0, nx = 0, nz = 0;
    for (let n = 0; n < 300; n++) {
      if (!this.inside(x, z)) return null;
      const i = z * this.w + x, t1 = Math.min(tx, tz, max), y0 = oy + dy * t, y1 = oy + dy * t1;
      if (this.solid[i]) {
        const top = this.top[i];
        if (y0 < top) return { t, nx, ny: 0, nz, cell: i };
        if (dy < 0 && y1 < top) return { t: (top - oy) / dy, nx: 0, ny: 1, nz: 0, cell: i };
      } else {
        const f = this.f[i], c = this.c[i];
        if (!this.sky[i] && y0 > c) {
          const top = this.top[i];
          if (y0 < top) return { t, nx, ny: 0, nz, cell: i };
          if (dy < 0 && y1 < top) return { t: (top - oy) / dy, nx: 0, ny: 1, nz: 0, cell: i };
        } else {
          if (y0 < f - 1e-4) return { t, nx, ny: 0, nz, cell: i };
          const d = this.door[i];
          if (d >= 0) {
            const D = this.doors[d], ax = D.axis === 'x';
            const mid = ax ? ((x + 0.5) * CS - ox) / dx : ((z + 0.5) * CS - oz) / dz;
            if (mid >= t && mid <= t1 && oy + dy * mid > this.ceilEff(i)) {
              return { t: mid, nx: ax ? -sx : 0, ny: 0, nz: ax ? 0 : -sz, cell: i, door: D };
            }
          }
          if (dy < 0 && y1 < f) return { t: Math.max(t, (f - oy) / dy), nx: 0, ny: 1, nz: 0, cell: i };
          if (dy > 0 && !this.sky[i] && y1 > c) return { t: Math.max(t, (c - oy) / dy), nx: 0, ny: -1, nz: 0, cell: i };
        }
      }
      if (t1 >= max) return null;
      t = t1;
      if (tx < tz) { x += sx; tx += tdx; nx = -sx; nz = 0; } else { z += sz; tz += tdz; nx = 0; nz = -sz; }
    }
    return null;
  }
  clear(ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    return d < 1e-3 || !this.ray(ax, ay, az, dx / d, dy / d, dz / d, d - 0.01);
  }
  // Breadth-first distance field outward from a cell. `canOpen(door)` decides which doors count.
  // `from(a, b)` semantics: field[b] is the walking distance from b to the start.
  flow(start, out, { canOpen = () => true, step = STEP, blocked = null, maxDist = 1e9 } = {}) {
    out.fill(-1);
    if (start < 0) return out;
    const q = [start]; out[start] = 0;
    for (let h = 0; h < q.length; h++) {
      const i = q[h], x = i % this.w, z = (i / this.w) | 0;
      if (out[i] >= maxDist) continue;
      for (let k = 0; k < 4; k++) {
        const a = x + (k === 0) - (k === 1), b = z + (k === 2) - (k === 3);
        if (!this.inside(a, b)) continue;
        const j = this.i(a, b);
        if (out[j] >= 0 || this.solid[j] || (blocked && blocked[j])) continue;
        if (this.f[i] > this.f[j] + step + 0.01) continue; // j must be able to climb to i
        if (this.door[j] >= 0 && !canOpen(this.doors[this.door[j]])) continue;
        out[j] = out[i] + 1; q.push(j);
      }
    }
    return out;
  }
}

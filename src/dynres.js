// Picks the drawing resolution. Pure logic, so tests can drive it with simulated devices.

// Pixels drawn per CSS pixel at full scale. Phones have small, very dense screens, so they
// get a higher ratio, held to a pixel budget so tablets are not swamped.
export function pixelRatio(quality, w, h, dpr, touch) {
  if (!touch) return Math.min(dpr, [0.8, 1.15, 1.5, 2][quality]);
  return Math.min(dpr, [1.3, 2, 2.5, 3][quality], Math.sqrt([1.1e6, 2.2e6, 3.2e6, 5e6][quality] / (w * h)));
}

const SLOW = 23, FAST = 18.5, MIN = 0.6; // ms, ms, lowest scale
export class DynRes {
  constructor() { this.reset(); }
  reset() { this.scale = 1; this.slow = this.fast = this.steps = this.rest = 0; this.wait = 4; this.from = null; this.raised = false; }
  // Feed the average frame time of each window of about 1.4 s. Returns true when the scale changed.
  update(ms) {
    const old = this.scale;
    if (this.rest > 0) { this.rest--; return false; }
    if (this.from && ms < this.from.ms * 0.88) { this.from = null; this.steps = 0; } // fewer pixels helped
    if (ms > SLOW) {
      this.fast = 0;
      if (++this.slow > 1) {
        this.slow = 0;
        if (this.raised) this.wait = Math.min(64, this.wait * 2); // the last raise was too much: be slower to try again
        this.raised = false; this.from ||= { ms, scale: this.scale };
        // Three cuts with no gain means pixels are not the problem (a 30 fps cap, say), so give them back.
        if (this.steps >= 3 || (this.scale <= MIN && this.steps)) { this.scale = this.from.scale; this.from = null; this.steps = 0; this.rest = 40; }
        else { this.scale = Math.max(MIN, this.scale * 0.85); this.steps++; }
      }
    } else {
      this.slow = 0; this.fast = ms < FAST ? this.fast + 1 : 0;
      if (this.scale < 1 && this.fast >= this.wait) { this.scale = Math.min(1, this.scale * 1.12); this.fast = 0; this.raised = true; }
    }
    return this.scale !== old;
  }
}

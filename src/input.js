// Keyboard, mouse and touch. If pointer lock is refused (some embeds), plain mouse movement still looks.
export const keys = {}, look = { x: 0, y: 0 }, touch = { on: false, mx: 0, my: 0, fire: false, tap: false };
export const on = { press() {}, wheel() {}, lockLost() {} };
export const opt = { sens: 1, active: false };
const canvas = document.getElementById('view'); let locked = false, wasLocked = false, free = false;
export const isLocked = () => locked;
export function lock() {
  if (touch.on || locked) return; free = false;
  try { const p = canvas.requestPointerLock?.(); p?.catch?.(() => { free = true; }); if (!canvas.requestPointerLock) free = true; } catch { free = true; }
}
export const unlock = () => { if (locked) { wasLocked = false; document.exitPointerLock(); } };
document.addEventListener('pointerlockchange', () => { locked = document.pointerLockElement === canvas; if (locked) wasLocked = true; else if (wasLocked) { wasLocked = false; on.lockLost(); } });
document.addEventListener('pointerlockerror', () => { free = true; });
const down = (c, v) => { if (v && !keys[c]) on.press(c); keys[c] = v; };
addEventListener('keydown', e => { if (e.target.closest?.('input')) return; if (opt.active && !e.metaKey && !(e.ctrlKey && e.code !== 'ControlLeft')) { if (/^(Tab|Space|Arrow|Digit)/.test(e.code)) e.preventDefault(); } if (!e.repeat) down(e.code, true); });
addEventListener('keyup', e => { keys[e.code] = false; }); addEventListener('blur', () => { for (const k in keys) keys[k] = false; touch.fire = false; });
canvas.addEventListener('mousedown', e => { if (touch.on || !opt.active) return; if (!locked && !free) { lock(); return; } if (e.button === 0) touch.tap = true; down('Mouse' + e.button, true); });
addEventListener('mouseup', e => { keys['Mouse' + e.button] = false; }); canvas.addEventListener('contextmenu', e => e.preventDefault());
addEventListener('mousemove', e => { if (!opt.active || touch.on || !(locked || free)) return; if (Math.abs(e.movementX) > 400 || Math.abs(e.movementY) > 400) return; look.x += e.movementX * 0.0021 * opt.sens; look.y += e.movementY * 0.0021 * opt.sens; });
addEventListener('wheel', e => { if (opt.active) on.wheel(Math.sign(e.deltaY)); }, { passive: true });
// touch: left half is a floating stick, right half looks, buttons sit on top
const pad = document.getElementById('touch'), stick = document.getElementById('stick'), ids = {};
addEventListener('touchstart', () => { if (!touch.on) { touch.on = true; document.body.classList.add('touch'); } }, { passive: true, capture: true });
pad.addEventListener('touchstart', e => { e.preventDefault(); for (const t of e.changedTouches) { const b = t.target.closest('[data-k]')?.dataset.k; if (b) { ids[t.identifier] = { b, x: t.clientX, y: t.clientY }; if (b === 'fire') touch.fire = touch.tap = true; else on.press(b); if (b === 'Space') keys.Space = true; } else if (t.clientX < innerWidth * 0.42) { ids[t.identifier] = { s: 1, x: t.clientX, y: t.clientY }; stick.style.cssText = `display:block;left:${t.clientX}px;top:${t.clientY}px`; } else ids[t.identifier] = { l: 1, x: t.clientX, y: t.clientY }; } }, { passive: false });
pad.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { const q = ids[t.identifier]; if (!q) continue; if (q.s) { let x = (t.clientX - q.x) / 52, y = (t.clientY - q.y) / 52; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } touch.mx = x; touch.my = y; stick.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; } else { look.x += (t.clientX - q.x) * 0.0062 * opt.sens; look.y += (t.clientY - q.y) * 0.0045 * opt.sens; q.x = t.clientX; q.y = t.clientY; } } }, { passive: false });
const end = e => { for (const t of e.changedTouches) { const q = ids[t.identifier]; if (!q) continue; delete ids[t.identifier]; if (q.s) { touch.mx = touch.my = 0; stick.style.display = 'none'; stick.firstElementChild.style.transform = ''; } if (q.b === 'fire') touch.fire = false; if (q.b === 'Space') keys.Space = false; } };
pad.addEventListener('touchend', end); pad.addEventListener('touchcancel', end);

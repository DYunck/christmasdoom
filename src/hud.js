// DOM heads-up display, automap and the hero's portrait.
import { CS } from './grid.js';
const $ = id => document.getElementById(id), last = {};
const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
export const AMMO = { pep: 'Peppermints', crk: 'Crackers', bau: 'Baubles', sta: 'Stardust' };

export function hud(p, W, G) {
  const w = W[p.weapon]; set('ammo', w.ammo ? p.ammo[w.ammo] : '∞'); set('ammoName', w.ammo ? AMMO[w.ammo] : 'Sharp'); set('hp', Math.max(0, Math.ceil(p.hp))); set('armor', Math.ceil(p.armor)); set('weaponName', w.name);
  const cls = p.hp < 30 ? 'low' : ''; if (last.hpc !== cls) { last.hpc = cls; $('hp').className = cls; }
  const k = W.map((x, i) => (p.has[i] ? (i === p.weapon ? 2 : 1) : 0)).join(''); if (last.arms !== k) { last.arms = k; $('arms').innerHTML = W.map((x, i) => `<i class="s${k[i]}">${i + 1}</i>`).join(''); }
  for (const a in AMMO) set('n_' + a, `${p.ammo[a]}`); for (const c of ['red', 'green']) { const on = !!p.keys[c]; if (last['k' + c] !== on) { last['k' + c] = on; $('key_' + c).classList.toggle('on', on); } }
  face(p, G);
}
export function message(t, big = false) { const e = document.createElement('div'); e.textContent = t; if (big) e.className = 'big'; const m = $(big ? 'banner' : 'msgs'); if (big) m.replaceChildren(e); else { m.append(e); while (m.children.length > 4) m.firstChild.remove(); } setTimeout(() => e.remove(), big ? 3600 : 2600); }
export function boss(f) { $('boss').hidden = f === null; if (f !== null) $('bossBar').style.width = `${Math.max(0, f * 100)}%`; }
let ht = 0; export function hitmark(kill) { const c = $('cross'); c.classList.remove('hit', 'kill'); void c.offsetWidth; c.classList.add(kill ? 'kill' : 'hit'); clearTimeout(ht); ht = setTimeout(() => c.classList.remove('hit', 'kill'), 160); }
export function hurtFrom(a) { const e = document.createElement('b'); e.style.transform = `rotate(${a}rad)`; $('dirs').append(e); setTimeout(() => e.remove(), 700); }

let fk = '';
function face(p, G) { // a gruff Santa who takes damage as badly as you do
  const st = p.hp <= 0 ? 5 : p.hp > 80 ? 0 : p.hp > 60 ? 1 : p.hp > 40 ? 2 : p.hp > 20 ? 3 : 4, look = p.pain > 0 ? p.painSide : Math.round(Math.sin(G.time * 0.9) * 1.4), mood = p.hp <= 0 ? 'dead' : p.pain > 0 ? 'pain' : p.grin > 0 ? 'grin' : p.firing > 0.8 ? 'rage' : 'calm', blink = G.time % 3.7 < 0.12, k = [st, look, mood, blink, p.rage > 0].join();
  if (k === fk) return; fk = k; const g = $('face').getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 192, 192); g.setTransform(2, 0, 0, 2, 0, 0); const E = (x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, L = (c, w, ...q) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(q[0], q[1]); q.length === 6 ? g.quadraticCurveTo(...q.slice(2)) : g.lineTo(q[2], q[3]); g.stroke(); };
  const lx = look * 3; g.translate(48, 50); if (mood === 'dead') g.rotate(0.22); g.translate(-48, -50);
  E(48, 100, 40, 22, '#8d0b14'); E(48, 64, 31, 33, '#cfcac0'); E(48, 67, 29, 30, '#f2efe8'); for (let i = 0; i < 9; i++) E(22 + i * 6.5, 82 + Math.sin(i / 8 * 3.14) * 12, 6, 7, i % 2 ? '#e2ddd2' : '#fbf9f4');
  E(48 + lx * 0.5, 51, 24, 23, p.rage > 0 ? '#e0813c' : ['#e8a582', '#e6a07c', '#de9474', '#d08468', '#c0745c', '#a8948a'][st]); E(34 + lx, 59, 6, 4.5, '#e0705a66'); E(62 + lx, 59, 6, 4.5, '#e0705a66');
  g.fillStyle = '#b30f1a'; g.beginPath(); g.moveTo(21, 38); g.quadraticCurveTo(26, 2, 58, 5); g.quadraticCurveTo(86, 10, 85, 44); g.quadraticCurveTo(80, 27, 74, 36); g.closePath(); g.fill(); g.fillStyle = '#7e0a12'; g.beginPath(); g.moveTo(58, 5); g.quadraticCurveTo(86, 10, 85, 44); g.quadraticCurveTo(78, 22, 60, 14); g.fill(); E(85, 47, 6.5, 6.5, '#fbf9f4'); for (let i = 0; i < 9; i++) E(21 + i * 6.8, 36 - Math.sin(i / 8 * 3.14) * 5, 6, 5.5, i % 2 ? '#ebe6dc' : '#fff');
  const ey = 51; for (const s of [-1, 1]) { const x = 48 + s * 9.5 + lx; if (mood === 'dead') { L('#3a1c14', 2.4, x - 4, ey - 4, x + 4, ey + 4); L('#3a1c14', 2.4, x + 4, ey - 4, x - 4, ey + 4); } else if (blink || (mood === 'pain' && s === (look || 1))) L('#5a2c20', 2.4, x - 5, ey, x + 5, ey + 1); else { E(x, ey, 5, mood === 'rage' ? 3.2 : 4.2, st > 2 ? '#f3d3c8' : '#fff'); E(x + look * 1.4, ey, 2.3, 2.6, '#1c3a5c'); E(x + look * 1.4, ey, 1.1, 1.3, '#000'); } const t = mood === 'rage' || mood === 'grin' ? 4 : mood === 'pain' ? -2 : 1.6; L('#fbf9f4', 4.4, x - 6, ey - 7 - (s < 0 ? 0 : -t) + (s < 0 ? -1 : 0), x + 6, ey - 7 + (s < 0 ? t : 0)); }
  E(48 + lx * 1.5, 58, 5.2, 4.4, st > 1 ? '#c8503e' : '#dc7e64'); E(46.6 + lx * 1.5, 56.6, 1.6, 1.2, '#ffffff88'); E(40 + lx, 65, 10, 5, '#fff', -0.22); E(56 + lx, 65, 10, 5, '#fff', 0.22);
  if (mood === 'grin') { g.fillStyle = '#4a0c10'; g.beginPath(); g.ellipse(48 + lx, 69, 9, 6, 0, 0, 3.15); g.fill(); g.fillStyle = '#fff'; g.fillRect(41 + lx, 69, 14, 2.4); } else if (mood === 'pain' || mood === 'rage') { E(48 + lx, 72, 7, mood === 'pain' ? 5.5 : 3.6, '#4a0c10'); g.fillStyle = '#fff'; g.fillRect(43 + lx, 69, 10, 1.8); } else L('#7a3428', 2, 43 + lx, 71, 48 + lx, st > 2 ? 69 : 73, 53 + lx, 71);
  const B = '#a30d17'; if (st > 0) L(B, 1.8, 63 + lx, 46, 68 + lx, 54); if (st > 1) { L(B, 2.4, 44 + lx, 62, 44 + lx, 69); E(33 + lx, 54, 5.5, 4, '#6a2a6a66'); } if (st > 2) { L(B, 3, 32 + lx, 37, 34 + lx, 47); L(B, 2, 30 + lx, 62, 38 + lx, 60); } if (st > 3) { L(B, 3.2, 58 + lx, 36, 61 + lx, 60); E(62 + lx, 51, 7, 5.5, '#5a1a5a77'); L(B, 3, 50 + lx, 72, 51 + lx, 84); }
}
export function explore(G) { const g = G.grid, p = G.player, s = G.seen; for (let i = 0; i < 48; i++) { const a = i * 0.1309 + G.time, dx = Math.cos(a), dz = Math.sin(a), h = g.ray(p.x, p.y + 1.6, p.z, dx, 0, dz, 40), T = h ? h.t + 0.3 : 40; for (let t = 0; t < T; t += 0.9) { const c = g.cellAt(p.x + dx * t, p.z + dz * t); if (c >= 0) s[c] = 1; } } }
export function drawMap(G) {
  const c = $('map'), r = Math.min(devicePixelRatio, 2), W = c.clientWidth * r, H = c.clientHeight * r; if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'), g = G.grid, p = G.player, S = 13 * r; x.clearRect(0, 0, W, H); x.save(); x.translate(W / 2 - p.x / CS * S, H * 0.45 - p.z / CS * S);
  for (let z = 0; z < g.h; z++) for (let a = 0; a < g.w; a++) { const i = g.i(a, z); if (!G.seen[i] || g.solid[i]) continue; const d = g.doors[g.door[i]]; if (d?.secret && !d.found) continue; x.fillStyle = d && !(d.secret && !d.found) ? { red: '#e02030', green: '#20c058' }[d.key] || '#d8a040' : g.hurt[i] ? '#c2501c' : `rgba(190,215,240,${0.22 + g.f[i] * 0.09})`; x.fillRect(a * S, z * S, S + 0.5, S + 0.5); x.fillStyle = '#f4f7fb'; for (const [q, w, X, Y, A, B] of [[1, 0, 1, 0, 2, S], [-1, 0, 0, 0, 2, S], [0, 1, 0, 1, S, 2], [0, -1, 0, 0, S, 2]]) { const j = g.i(a + q, z + w); if (g.solid[j] || (g.doors[g.door[j]]?.secret && !g.doors[g.door[j]].found)) x.fillRect((a + X) * S - (X ? 1 : 0), (z + Y) * S - (Y ? 1 : 0), A * (q ? r : 1), B * (w ? r : 1)); } }
  if (G.seen[g.cellAt(G.L.exit?.x * CS, G.L.exit?.z * CS)]) { x.fillStyle = '#30ff80'; x.beginPath(); x.arc(G.L.exit.x * S, G.L.exit.z * S, S * 0.5, 0, 7); x.fill(); }
  x.translate(p.x / CS * S, p.z / CS * S); x.rotate(-p.yaw); x.fillStyle = '#ffd050'; x.beginPath(); x.moveTo(0, -S * 0.8); x.lineTo(S * 0.5, S * 0.55); x.lineTo(0, S * 0.25); x.lineTo(-S * 0.5, S * 0.55); x.fill(); x.restore();
}

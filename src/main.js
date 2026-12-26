import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { CS } from './grid.js';
import { LEVELS } from './levels.js';
import { buildWorld, MOON, shared } from './world.js';
import { U, uberMaterial, makeEnv, glowMaterial } from './materials.js';
import { loadTextures, texOpt } from './textures.js';
import { RealismPass } from './realism.js';
import { weaponModel, itemModel, projModel, enemyModel } from './models.js';
import { Enemy, TYPES } from './enemies.js';
import { FX, FinalShader } from './fx.js';
import { play, music, initAudio, setListener, setVolume, volumes, suspend } from './audio.js';
import * as H from './hud.js';
import * as In from './input.js';

const $ = id => document.getElementById(id), { keys, look, touch } = In, clamp = (x, a, b) => Math.max(a, Math.min(b, x)), rnd = (a = 1) => (Math.random() * 2 - 1) * a;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('xdoom.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('xdoom.' + k, JSON.stringify(v)); } catch { /* private mode */ } } };

const WEAPONS = [
  { name: 'Sharpened cane', model: 'cane', at: [0.3, -0.3, -0.78], rate: 0.4, melee: 48, snd: 'cane', kick: 0 },
  { name: 'Peppermint pistol', model: 'pistol', at: [0.2, -0.185, -0.66], ammo: 'pep', use: 1, rate: 0.23, dmg: 15, spread: 0.007, snd: 'pistol', kick: 0.05, muz: [0, 0.055, -0.3], size: 0.16 },
  { name: 'Cracker shotgun', model: 'shotgun', extra: 'shotgunPump', at: [0.17, -0.205, -0.62], ammo: 'crk', use: 1, rate: 0.88, dmg: 10, pellets: 10, spread: 0.05, snd: 'shotgun', kick: 0.17, muz: [0, 0.05, -0.56], size: 0.24 },
  { name: 'Jingle gatling', model: 'gatling', extra: 'gatlingBarrels', eat: [0, 0.04, -0.02], at: [0.18, -0.25, -0.74], ammo: 'pep', use: 1, rate: 0.078, dmg: 11, spread: 0.022, snd: 'gatling', kick: 0.03, muz: [0, 0.04, -0.52], size: 0.24 },
  { name: 'Bauble launcher', model: 'launcher', at: [0.21, -0.245, -0.72], ammo: 'bau', use: 1, rate: 0.72, snd: 'launcher', kick: 0.14, muz: [0, 0.05, -0.42], size: 0.22 },
  { name: 'B.F.G. (Big Festive Gun)', model: 'bfg', extra: 'bfgCore', eat: [0, 0.03, -0.34], at: [0.2, -0.27, -0.84], ammo: 'sta', use: 40, rate: 1.3, wind: 0.62, snd: 'bfg', kick: 0.28, muz: [0, 0.03, -0.44], size: 0.5 },
];
const DIFF = [{ name: 'Silent night', dmg: 0.5, speed: 0.85, hard: false }, { name: 'Naughty list', dmg: 1, speed: 1, hard: false }, { name: 'Krampusnacht', dmg: 1.4, speed: 1.2, hard: true }];
const MAXA = { pep: 300, crk: 60, bau: 40, sta: 160 };
const ITEMS = {
  cookie: ['Christmas cookie: +10 health', p => heal(p, 10, 100), 'heal', 0xffb060], cocoaMug: ['Hot cocoa: +15 health', p => heal(p, 15, 100), 'heal', 0xff9040], milk: ['Milk and cookies: +30 health', p => heal(p, 30, 100), 'heal', 0xfff0d0],
  eggnog: ['Eggnog! Quad damage', p => { p.rage = 25; heal(p, 100, 100); return true; }, 'power', 0xffd050], sweater: ['Knitted jumper: +50 armour', p => p.armor < 100 && (p.armor = Math.min(100, p.armor + 50), true), 'item', 0x30d060], armor: ['Ugly Christmas jumper: 150 armour', p => p.armor < 150 && (p.armor = 150, true), 'power', 0xff4040],
  pistolAmmo: ['Peppermints', p => ammo(p, 'pep', 25), 'ammo', 0xff6060], shells: ['Box of crackers', p => ammo(p, 'crk', 8), 'ammo', 0xff5040], baubles: ['Explosive baubles', p => ammo(p, 'bau', 5), 'ammo', 0xffc040], stardust: ['Stardust canister', p => ammo(p, 'sta', 40), 'ammo', 0x40ff90],
  shotgun: ['You got the cracker shotgun!', p => gun(p, 2, 'crk', 10), 'weapon', 0xffc050], gatling: ['You got the jingle gatling!', p => gun(p, 3, 'pep', 60), 'weapon', 0xffc050], launcher: ['You got the bauble launcher!', p => gun(p, 4, 'bau', 6), 'weapon', 0xffc050], bfg: ['You got the B.F.G. Big Festive Gun!', p => gun(p, 5, 'sta', 80), 'weapon', 0x40ff90],
  red: ['Red bell collected', p => (p.keys.red = true), 'key', 0xff2030], green: ['Green bell collected', p => (p.keys.green = true), 'key', 0x20ff60],
};
const heal = (p, n, m) => p.hp < m && (p.hp = Math.min(m, p.hp + n), true), ammo = (p, k, n) => p.ammo[k] < MAXA[k] && (p.ammo[k] = Math.min(MAXA[k], p.ammo[k] + n), true);
function gun(p, i, a, n) { const had = p.has[i], got = ammo(p, a, n); if (had && !got) return false; p.has[i] = true; if (!had) { p.want = i; p.grin = 2; } return true; }

// ---------------------------------------------------------------- renderer
const canvas = $('view'); let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch { $('loadText').textContent = 'This game needs WebGL 2, and this browser has it turned off.'; throw new Error('no webgl'); }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.6; renderer.info.autoReset = false;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(74, 1, 0.06, 160), vmScene = new THREE.Scene(), vmCam = new THREE.PerspectiveCamera(56, 1, 0.01, 10);
camera.rotation.order = 'YXZ'; scene.fog = new THREE.FogExp2(0, 0.01);
const moon = new THREE.DirectionalLight(0x9dbcf0, 3); moon.castShadow = true; moon.shadow.mapSize.set(2048, 2048); Object.assign(moon.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 110 }); moon.shadow.bias = -0.0006; moon.shadow.normalBias = 0.05; scene.add(moon, moon.target);
const pool = Array.from({ length: 6 }, () => { const l = new THREE.PointLight(0xffffff, 0, 12, 1.8); l.userData.t = 0; scene.add(l); return l; }), flick = [pool[4], pool[5]];
const vmLight = new THREE.PointLight(0xffa050, 0, 4, 1.5); vmLight.position.set(0.1, 0.05, -1); const vmMoon = new THREE.DirectionalLight(0xbcd0ff, 0.5); vmMoon.position.set(-1, 2, 1); vmScene.add(vmLight, vmMoon);
const uVM = { value: new THREE.Color(0.3, 0.3, 0.3) }, vmMat = uberMaterial({ viewmodel: true, uVM });
const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(renderer, rt), rp = new RealismPass(scene, camera), rv = new RenderPass(vmScene, vmCam), bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.5, 0.65, 0.95), final = new ShaderPass(FinalShader);
rv.clear = false; rv.clearDepth = true; composer.addPass(rp); composer.addPass(rv); composer.addPass(bloom); composer.addPass(new OutputPass()); composer.addPass(final); const FU = final.uniforms;
const fx = new FX(scene); let scale = store.get('scale', 1), quality = store.get('quality', matchMedia('(pointer:coarse)').matches ? 1 : 2);
const dprCap = () => Math.min(devicePixelRatio || 1, [0.8, 1.15, 1.5, 2][quality]);
function resize() { const w = innerWidth, h = innerHeight; if (!w || !h) return; const r = Math.max(0.35, dprCap() * scale); renderer.setPixelRatio(r); renderer.setSize(w, h, false); composer.setPixelRatio(r); composer.setSize(w, h); const a = w / h; camera.aspect = vmCam.aspect = a; camera.fov = a < 1 ? 84 : 74; vmCam.fov = a < 1 ? 78 : 56; camera.updateProjectionMatrix(); vmCam.updateProjectionMatrix(); const u = h * r / 2 / Math.tan(camera.fov * Math.PI / 360); fx.add_.mat.uniforms.uH.value = fx.alpha.mat.uniforms.uH.value = u; }
function applyQuality() { rp.level = Math.max(0, quality - 1); U.uDetail.value = quality > 1 ? 1 : 0; bloom.enabled = quality > 0; moon.castShadow = quality > 0; const s = [1024, 1024, 2048, 4096][quality]; if (moon.shadow.mapSize.x !== s) { moon.shadow.mapSize.set(s, s); moon.shadow.map?.dispose(); moon.shadow.map = null; } resize(); }
addEventListener('resize', resize); const envs = {};

// muzzle flash and ground shadows
const flashMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, s: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float a,s; uniform vec3 c; void main(){float r=length(v),t=atan(v.y,v.x)+s; float k=pow(abs(cos(t*2.5)),9.)*.75+.3+.15*cos(t*9.+s); float i=smoothstep(k,0.,r); gl_FragColor=vec4((c*i*2.4+vec3(1.,.9,.7)*pow(i,4.)*1.8)*a,1.);}' });
const flashMesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flashMat); flashMesh.renderOrder = 9; vmScene.add(flashMesh);
const blobMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; void main(){float a=1.-dot(v,v); if(a<0.)discard; gl_FragColor=vec4(0.,0.,0.,a*a*.62);}' }), blobG = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

// ---------------------------------------------------------------- game state
const G = {
  scene, fx, state: 'load', time: 0, enemies: [], items: [], shots: [], barrels: [], meteors: [], tracers: [], timers: [], player: null, level: 0, cheat: {}, diff: DIFF[1], kills: 0, trauma: 0,
  shake(a) { G.trauma = Math.min(1, G.trauma + a); },
  blob(s) { const m = new THREE.Mesh(blobG, blobMat); m.scale.setScalar(s); m.renderOrder = 1; scene.add(m); return m; }, freeBlob(m) { scene.remove(m); },
  flash(x, y, z, c, p = 12, t = 0.12) { let l = pool[0]; for (let i = 1; i < 4; i++) if (pool[i].userData.t < l.userData.t) l = pool[i]; l.position.set(x, y, z); l.color.set(c); l.userData.t = l.userData.d = t; l.userData.p = p * 4; },
  openDoor(D, by) { if (D.key && !G.player.keys[D.key]) { if (by) { H.message(`You need the ${D.key} bell to open this door`); play('locked'); } return; } if (D.secret && !by) return; if (D.target !== 1) { D.target = 1; play('door', { x: (D.x + D.w / 2) * CS, z: (D.z + D.h / 2) * CS }); if (D.secret && !D.found) { D.found = true; } } D.hold = D.secret || D.key ? 1e9 : 4; },
  projectile(o) { const m = new THREE.Mesh(projModel(o.kind), shared.uber); m.position.set(o.x, o.y, o.z); scene.add(m); G.shots.push({ life: 6, g: 0, tr: 0, ...o, m }); },
  tracer(a, b) { const v = new THREE.Vector3(...b).sub(V1.set(...a)), l = v.length(); if (l < 1.5) return; const m = new THREE.Mesh(tracerG, tracerM); m.position.set(...a).addScaledVector(v, 0.5); m.scale.set(0.012, 0.012, l); m.lookAt(b[0], b[1], b[2]); scene.add(m); G.tracers.push({ m, t: 0.05 }); },
  wallHit(x, y, z, h, s = 0.13) { const n = V2.set(h.nx, h.ny, h.nz); if (!h.door) fx.decal(x, y, z, n, s); fx.burst(x + n.x * 0.05, y + n.y * 0.05, z + n.z * 0.05, 5, [0xffd090, 0xffa040], { sp: 3, up: 0.6, s: 0.035, life: 0.35, g: 9, add: true, boost: 3 }); fx.burst(x + n.x * 0.08, y, z + n.z * 0.08, 2, 0x8a8480, { sp: 0.7, s: 0.22, life: 0.6, g: -0.4, a: 0.35, grow: 0.4 }); },
  hurtPlayer(d, src, push = 0) {
    const p = G.player; if (p.hp <= 0 || G.cheat.god || G.state !== 'play') return; d *= G.diff.dmg; if (p.armor > 0) { const a = Math.min(p.armor, d * (p.armor > 100 ? 0.5 : 0.36)); p.armor -= a; d -= a; } p.hp -= d; p.pain = 0.55; FU.uHurt.value = Math.min(1, FU.uHurt.value + d / 34); G.shake(Math.min(0.4, d / 70)); play('hurt');
    if (src) { const dx = src.x - p.x, dz = src.z - p.z, l = Math.hypot(dx, dz) || 1, a = Math.atan2(-dx, -dz) - p.yaw; H.hurtFrom(-a); p.painSide = Math.sin(a) > 0.3 ? -1 : Math.sin(a) < -0.3 ? 1 : 0; p.vx -= dx / l * push; p.vz -= dz / l * push; }
    if (p.hp <= 0) { p.hp = 0; p.dead = 0; play('die'); music(null); G.after(1.6, () => { G.state = 'dead'; show('dead'); In.unlock(); }); }
  },
  onKill(e) { if (e.T.boss) { H.boss(null); G.won = true; for (const o of [...G.enemies]) if (o !== e && o.alive) o.hurt(1e4); G.shake(1); fx.explosion(e.x, e.y + 2, e.z, e.y, 2.4); for (let i = 0; i < 12; i++) G.after(0.3 + i * 0.28, () => { const x = G.player.x + rnd(9), z = G.player.z + rnd(9); fx.confetti(x, 6, z, 40, 0); play(i % 3 ? 'item' : 'boom'); }); music('kings'); G.after(5.5, finish); } },
  spawnFoe(k, x, z) { const e = new Enemy(G, k, x, z, true); G.enemies.push(e); G.total++; fx.burst(x, e.y + 0.8, z, 24, [0xff5010, 0xffb040], { sp: 3, up: 2, s: 0.4, life: 0.6, g: -1, add: true }); G.flash(x, e.y + 1, z, 0xff5010, 10, 0.4); },
  bossAwake() { H.boss(1); }, bossHp(e) { if (e.state !== 'sleep' && e.alive) H.boss(e.hp / e.max); },
  meteor(x, z, t) { const c = G.grid.cellAt(x, z); if (c < 0 || G.grid.solid[c]) return; const y = G.grid.f[c]; const m = new THREE.Mesh(blobG, meteorM); m.position.set(x, y + 0.06, z); m.scale.setScalar(3.6); scene.add(m); G.meteors.push({ m, x, y, z, t, fired: false }); },
  after(t, f) { G.timers.push({ t, f }); },
};
window.game = G;
const V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), tracerG = new THREE.BoxGeometry(1, 1, 1), tracerM = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3, 1.2), transparent: true, opacity: 0.7 });
const meteorM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime }, vertexShader: blobMat.vertexShader, fragmentShader: 'varying vec2 v; uniform float uTime; void main(){float r=length(v); float a=smoothstep(.8,.92,r)*smoothstep(1.,.94,r)*2.+.25*smoothstep(1.,.0,r)*(.6+.4*sin(uTime*22.)); if(r>1.)discard; gl_FragColor=vec4(vec3(1.6,.3,.04)*a,1.);}' });
const newPlayer = () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, hp: 100, armor: 0, ammo: { pep: 50, crk: 0, bau: 0, sta: 0 }, has: [true, true, false, false, false, false], weapon: 1, want: 1, keys: {}, rage: 0, pain: 0, painSide: 0, grin: 0, firing: 0, cd: 0, bob: 0, ground: true, sw: 0, kick: 0, eye: 1.62, stepT: 0, spin: 0, charge: 0, flash: 0, swing: 0, sx: 0, sy: 0 });

// ---------------------------------------------------------------- levels
let loading = false;
async function loadLevel(n, player) {
  if (loading) return; loading = true; G.state = 'load'; In.opt.active = false; show('loading'); clearLevel(); const L = LEVELS[n](); $('loadName').textContent = L.name; $('loadText').textContent = L.intro; const bar = f => { $('loadBar').style.width = `${f * 100}%`; }; bar(0); await new Promise(r => setTimeout(r, 30));
  const names = new Set([...L.grid.wall, ...L.grid.floorT, ...L.grid.ceilT, 'snow', 'cliff', 'hell']); for (const v of [...L.grid.stepT, ...L.grid.face]) if (v) names.add(v); await loadTextures([...names], f => bar(0.45 * f));
  const kinds = new Set(L.things.map(t => t.type)); if (L.boss) for (const q of ['ginger', 'elf', 'deer']) kinds.add(q); for (const q of kinds) if (TYPES[q]) enemyModel(q); else if (q === 'barrel') projModel('barrel'); else itemModel(q); bar(0.5); await new Promise(r => setTimeout(r));
  const W = await buildWorld(L, f => bar(0.5 + f * 0.45)); Object.assign(G, { L, grid: L.grid, world: W, level: n, kills: 0, got: 0, found: 0, t0: 0, total: 0, itemsN: 0, seen: new Uint8Array(L.grid.w * L.grid.h), flow: new Int32Array(L.grid.w * L.grid.h).fill(-1), noise: new Int32Array(L.grid.w * L.grid.h), flowT: 0, won: false, done: false, navBlock: W.blocked.map((b, i) => b || L.grid.hurt[i]) }); scene.add(W.group);
  scene.environment = envs[L.sky] ||= makeEnv(renderer, L.sky === 'ember'); vmScene.environment = scene.environment; scene.environmentIntensity = 0.75; vmScene.environmentIntensity = 0.85; scene.fog.color.setRGB(...L.fog); scene.fog.density = L.fogD * 0.8; rp.setLevel(L, moon); moon.intensity = L.moon; moon.color.set(L.moonColor || 0x9dbcf0); fx.setWeather(L.snow ? 'snow' : L.embers ? 'ember' : null);
  const p = G.player = player || newPlayer(); Object.assign(p, { x: L.start.x * CS, z: L.start.z * CS, yaw: L.start.yaw, pitch: 0, vx: 0, vy: 0, vz: 0, keys: {}, rage: 0, dead: undefined, sw: 1, weapon: p.want }); p.y = L.grid.f[L.grid.cellAt(p.x, p.z)]; G.entry = JSON.parse(JSON.stringify(p));
  for (const t of L.things) { const x = t.x * CS, z = t.z * CS; if (t.hard && !G.diff.hard) continue; if (TYPES[t.type]) { G.enemies.push(new Enemy(G, t.type, x, z)); G.total++; } else if (t.type === 'barrel') { const m = new THREE.Mesh(projModel('barrel'), shared.uber), y = L.grid.f[L.grid.cellAt(x, z)]; m.position.set(x, y, z); m.rotation.y = Math.random() * 6; m.castShadow = m.receiveShadow = true; scene.add(m); G.barrels.push({ m, x, y, z, r: 0.45, h: 1, hp: 22, shadow: Object.assign(G.blob(1.7), {}) }); G.barrels.at(-1).shadow.position.set(x, y + 0.03, z); } else { const m = new THREE.Mesh(itemModel(t.type), shared.uber), y = L.grid.f[L.grid.cellAt(x, z)]; m.position.set(x, y + 0.12, z); m.castShadow = true; scene.add(m); const s = G.blob(0.8); s.position.set(x, y + 0.03, z); G.items.push({ k: t.type, m, x, y, z, s, ph: Math.random() * 6 }); G.itemsN++; } }
  glowItems(); pickWeapon(p.weapon); updateCamera(0.016); moonFollow(p.x, p.z); renderer.compile(scene, camera); renderer.compile(vmScene, vmCam); bar(1); await new Promise(r => setTimeout(r, 30)); loading = false;
}
let itemGlow = null;
function glowItems() { if (itemGlow) { scene.remove(itemGlow); itemGlow.dispose(); itemGlow = null; } if (!G.items.length) return; itemGlow = new THREE.InstancedMesh(tracerQuad, (shared.glow[0] ||= glowMaterial(0)), G.items.length); const m = new THREE.Matrix4(), c = new THREE.Color(); G.items.forEach((it, i) => { it.gi = i; const s = /red|green|eggnog|bfg|armor/.test(it.k) ? 2 : 1.15; m.makeScale(s, s, 1).setPosition(it.x, it.y + 0.45, it.z); itemGlow.setMatrixAt(i, m); itemGlow.setColorAt(i, c.set(ITEMS[it.k][3]).multiplyScalar(0.3)); }); itemGlow.frustumCulled = false; itemGlow.renderOrder = 5; scene.add(itemGlow); }
const tracerQuad = new THREE.PlaneGeometry(1, 1);
function clearLevel() { for (const e of G.enemies) { if (e.alive) { e.dispose(); G.freeBlob(e.shadow); } } for (const i of G.items) scene.remove(i.m, i.s); for (const b of G.barrels) scene.remove(b.m, b.shadow); for (const s of [...G.shots, ...G.meteors, ...G.tracers]) scene.remove(s.m); G.enemies = []; G.items = []; G.barrels = []; G.shots = []; G.meteors = []; G.tracers = []; G.timers = []; fx.clear(); H.boss(null); if (G.world) { scene.remove(G.world.group); G.world.dispose(); G.world = null; } }

// ---------------------------------------------------------------- weapons
const vm = new THREE.Group(), vmA = new THREE.Mesh(undefined, vmMat), vmB = new THREE.Mesh(undefined, vmMat); vm.add(vmA, vmB); vmScene.add(vm); vmA.frustumCulled = vmB.frustumCulled = false;
function pickWeapon(i) { const w = WEAPONS[i]; G.player.weapon = i; vmA.geometry = weaponModel(w.model); vmB.visible = !!w.extra; if (w.extra) vmB.geometry = weaponModel(w.extra); vmB.position.set(...(w.eat || [0, 0, 0])); vmB.rotation.set(0, 0, 0); }
const usable = i => G.player.has[i] && (!WEAPONS[i].ammo || G.player.ammo[WEAPONS[i].ammo] >= WEAPONS[i].use);
function selectWeapon(i) { const p = G.player; if (p.has[i] && i !== p.want && !p.charge) { p.want = i; play('select'); } }
function cycle(d) { const p = G.player; for (let k = 1; k <= 6; k++) { const i = (p.want + d * k + 60) % 6; if (usable(i)) return selectWeapon(i); } }
function aim(spread = 0) { const p = G.player, a = p.yaw + rnd(spread), b = p.pitch + rnd(spread) * 0.8, c = Math.cos(b); return [-Math.sin(a) * c, Math.sin(b), -Math.cos(a) * c]; }
function rayCircle(ox, oz, dx, dz, x, z, r) { const a = dx * dx + dz * dz, fx_ = ox - x, fz = oz - z, b = fx_ * dx + fz * dz, c = fx_ * fx_ + fz * fz - r * r, q = b * b - a * c; if (q < 0 || a < 1e-6) return -1; const t = (-b - Math.sqrt(q)) / a; return t > 0 ? t : c < 0 ? 0.01 : -1; }
function trace(o, d, max = 90) { // nearest wall, enemy, barrel or prop along a ray
  const w = G.grid.ray(...o, ...d, max); let best = { t: w ? w.t : max, wall: w }; const test = (list, key, pad) => { for (const e of list) { if (key === 'foe' && !e.alive) continue; const t = rayCircle(o[0], o[2], d[0], d[2], e.x, e.z, e.r + pad); if (t < 0 || t >= best.t) continue; const y = o[1] + d[1] * t; if (y > e.y - 0.05 && y < e.y + e.h + pad) best = { t, [key]: e, y }; } }; test(G.enemies, 'foe', 0.08); test(G.barrels, 'barrel', 0.05); test(G.world.colliders, 'prop', -0.05); return best;
}
const eyePos = () => { const p = G.player; return [p.x, p.y + p.eye, p.z]; };
function autoAim() { // gentle vertical and horizontal pull for touch players
  const p = G.player, o = eyePos(); let b = null, s = 0.16; for (const e of G.enemies) { if (!e.alive || !e.los) continue; const dx = e.x - o[0], dz = e.z - o[2], d = Math.hypot(dx, dz), a = Math.abs(((Math.atan2(-dx, -dz) - p.yaw + 9.4248) % 6.2832) - 3.1416); if (a < s) { s = a; b = { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(e.y + e.h * 0.6 - o[1], d) }; } } return b;
}
function fire() {
  const p = G.player, w = WEAPONS[p.weapon]; if (p.cd > 0 || p.sw > 0 || p.weapon !== p.want) return; if (w.ammo && p.ammo[w.ammo] < w.use) { if (!p.dry) { play('empty'); p.dry = true; const b = [3, 2, 1, 4, 0].find(usable); if (b !== undefined) p.want = b; } p.cd = 0.25; return; } p.dry = false;
  if (w.wind && !p.charge) { p.charge = w.wind; play('bfgCharge'); return; } shootNow();
}
function shootNow() {
  const p = G.player, w = WEAPONS[p.weapon], q = p.rage > 0 ? 4 : 1; if (w.ammo) p.ammo[w.ammo] -= w.use; p.cd = w.rate; p.kick = 1; play(w.snd); const o = eyePos(), save = [p.yaw, p.pitch]; if (touch.on) { const a = autoAim(); if (a) { p.yaw = a.yaw; p.pitch = a.pitch; } }
  if (w.melee) { p.swing = 1; const h = [0, 0.18, -0.18, 0.36, -0.36].map(a => { const y = p.yaw; p.yaw += a; const r = trace(o, aim(), 2.7); p.yaw = y; return r; }).reduce((a, b) => ((b.foe || b.barrel) && !(a.foe || a.barrel) ? b : a)), d = aim(); if (h.foe) { h.foe.hurt(w.melee * q, d[0], d[2]); mark(h.foe, o, d, h.t); play('caneHit'); } else if (h.barrel) hurtBarrel(h.barrel, 30); else if (h.wall && h.t < 2.5) { G.wallHit(o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t, h.wall, 0.1); play('wall'); } }
  else {
    G.noiseAt(p); p.flash = 1; flashMat.uniforms.s.value = Math.random() * 6; flashMat.uniforms.c.value.set(p.weapon === 5 ? 0x40ff90 : 0xffa040); const f = aim(); G.flash(o[0] + f[0] * 0.8, o[1] - 0.1, o[2] + f[2] * 0.8, p.weapon === 5 ? 0x40ff90 : 0xffa850, 9 + w.kick * 40, 0.09); G.shake(w.kick * 0.55);
    const m = [o[0] + f[0] * 0.7 + Math.cos(p.yaw) * 0.16, o[1] + f[1] * 0.7 - 0.13, o[2] + f[2] * 0.7 - Math.sin(p.yaw) * 0.16];
    if (w.dmg) for (let i = 0; i < (w.pellets || 1); i++) { const d = aim(w.spread), h = trace(o, d), e = [o[0] + d[0] * h.t, o[1] + d[1] * h.t, o[2] + d[2] * h.t]; if (i % 3 === 0) G.tracer(m, e); if (h.foe) { const hd = h.y > h.foe.y + h.foe.h * 0.76 ? 1.6 : 1; h.foe.hurt(w.dmg * q * hd * (0.8 + Math.random() * 0.4), d[0], d[2], w.pellets ? 1.7 : 0.7); mark(h.foe, o, d, h.t); } else if (h.barrel) hurtBarrel(h.barrel, w.dmg * q); else if (h.wall) { G.wallHit(...e, h.wall); if (i === 0) play('wall', { x: e[0], z: e[2] }); } else if (h.prop) fx.burst(...e, 5, [0xffd090, 0xc8b8a0], { sp: 2.5, s: 0.05, life: 0.4 }); }
    else { const d = aim(), s = p.weapon === 5 ? 21 : 32, c = trace(o, d, 1.1); const k = c.t < 1 ? 0.1 : 0.7; G.projectile({ kind: p.weapon === 5 ? 'star' : 'bauble', x: o[0] + d[0] * k, y: o[1] + d[1] * k - 0.1, z: o[2] + d[2] * k, vx: d[0] * s, vy: d[1] * s + 0.15, vz: d[2] * s, dmg: (p.weapon === 5 ? 420 : 125) * q, splash: p.weapon === 5 ? 7 : 4.6, r: p.weapon === 5 ? 0.4 : 0.15 }); }
  }
  [p.yaw, p.pitch] = save; if (!touch.on) p.pitch = clamp(p.pitch + w.kick * 0.09, -1.45, 1.45);
}
function mark(e, o, d, t) { fx.burst(o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, 9, e.T.crumbs, { sp: 3, up: 1.2, s: 0.07, life: 0.7, k: e.type === 'snowman' ? 0 : 1, floor: e.y }); play('hit', e); if (!e.alive) { H.hitmark(true); G.player.grin = Math.max(G.player.grin, 0.6); } else { H.hitmark(false); play('tick'); } }
function hurtBarrel(b, d) { if (b.hp <= 0) return; b.hp -= d; if (b.hp <= 0) G.after(0.08 + Math.random() * 0.08, () => { scene.remove(b.m, b.shadow); G.barrels.splice(G.barrels.indexOf(b), 1); blast(b.x, b.y + 0.5, b.z, 5, 115); }); }
function blast(x, y, z, R, dmg, { foe = false, tint, small = false } = {}) {
  const fl = G.grid.f[G.grid.cellAt(x, z)] ?? 0; fx.explosion(x, y, z, fl, small ? 0.6 : R / 4.6, tint); play('boom', { x, z }); G.flash(x, y + 0.4, z, tint || 0xff8030, 26, 0.35); if (!small) fx.decal(x, fl + 0.02, z, V2.set(0, 1, 0), 2.4); const p = G.player, dp = Math.hypot(p.x - x, p.y + 0.9 - y, p.z - z); G.shake(clamp(0.75 - dp / 22, 0, 0.6));
  if (!foe) for (const e of [...G.enemies]) { if (!e.alive) continue; const dx = e.x - x, dz = e.z - z, d = Math.max(0, Math.hypot(dx, dz) - e.r); if (d < R && Math.abs(e.y + e.h / 2 - y) < R && G.grid.clear(x, y + 0.2, z, e.x, e.y + e.h * 0.6, e.z)) { const l = Math.hypot(dx, dz) || 1; e.hurt(dmg * (1 - d / R * 0.75), dx / l, dz / l, 2); H.hitmark(!e.alive); } }
  for (const b of [...G.barrels]) if (Math.hypot(b.x - x, b.z - z) < R) hurtBarrel(b, dmg); if (dp < R && G.grid.clear(x, y + 0.2, z, p.x, p.y + 1, p.z)) G.hurtPlayer(foe ? dmg * (1 - dp / R * 0.6) : dmg * 0.42 * (1 - dp / R), { x, z }, 7 * (1 - dp / R));
}
G.noiseAt = p => { const g = G.grid; g.flow(g.cellAt(p.x, p.z), G.noise, { canOpen: D => D.open > 0.3, step: 9, maxDist: 17 }); for (const e of G.enemies) if (e.state === 'sleep' && !e.T.boss) { const d = G.noise[g.cellAt(e.x, e.z)]; if (d >= 0) G.after(0.1 + d * 0.05, () => e.alive && e.wake(Math.random() < 0.6)); } };

function updateShots(dt) {
  const p = G.player;
  for (let i = G.shots.length - 1; i >= 0; i--) {
    const s = G.shots[i]; s.life -= dt; s.vy -= s.g * dt; const v = Math.hypot(s.vx, s.vy, s.vz), len = v * dt, d = [s.vx / v, s.vy / v, s.vz / v]; let hit = null; const w = G.grid.ray(s.x, s.y, s.z, ...d, len + s.r * 0.5);
    if (s.foe) { const n = Math.max(1, Math.ceil(len / 0.25)); for (let k = 1; k <= n && !hit; k++) { const t = len * k / n; if (w && t > w.t) break; const x = s.x + d[0] * t, y = s.y + d[1] * t, z = s.z + d[2] * t; if (Math.hypot(x - p.x, z - p.z) < 0.42 + s.r && y > p.y - 0.1 && y < p.y + 1.85) hit = { t, player: true }; } }
    else { const o = [s.x, s.y, s.z]; let b = { t: len + s.r }; for (const e of [...G.enemies, ...G.barrels]) { if (e.hp <= 0) continue; const t = rayCircle(...[o[0], o[2], d[0], d[2]], e.x, e.z, e.r + s.r); if (t >= 0 && t < b.t) { const y = o[1] + d[1] * t; if (y > e.y - 0.2 && y < e.y + e.h + 0.2) b = { t, e }; } } if (b.e && (!w || b.t < w.t)) hit = b; }
    if (!hit) for (const c of G.world.colliders) { const t = rayCircle(s.x, s.z, d[0], d[2], c.x, c.z, c.r); if (t >= 0 && t < len && s.y + d[1] * t < c.y + c.h) { hit = { t }; break; } } if (!hit && w && w.t <= len + s.r * 0.5) hit = { t: Math.max(0, w.t - 0.08), w };
    const t = hit ? hit.t : len; s.x += d[0] * t; s.y += d[1] * t; s.z += d[2] * t; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 8; s.m.rotation.y += dt * 6; s.tr -= dt;
    if (s.tr < 0) { s.tr = 0.022; const c = { dart: 0x30ff60, snow: 0xc8e8ff, coal: 0xff5a10, bauble: 0xffa040, star: 0x40ff90 }[s.kind]; fx.burst(s.x, s.y, s.z, s.kind === 'star' ? 5 : 2, s.kind === 'star' ? [0x40ff90, 0xffe070] : c, { sp: s.kind === 'star' ? 2 : 0.5, up: 0, s: s.r * 1.7, life: 0.38, g: 0, add: s.kind !== 'snow', grow: -0.3, a: 0.8, boost: 1.1 }); }
    if (s.kind === 'star' && (s.zap = (s.zap || 0) - dt) < 0) { s.zap = 0.16; for (const e of G.enemies) if (e.alive && Math.hypot(e.x - s.x, e.z - s.z) < 9 && G.grid.clear(s.x, s.y, s.z, e.x, e.y + e.h * 0.6, e.z)) { G.tracer([s.x, s.y, s.z], [e.x, e.y + e.h * 0.6, e.z]); e.hurt(s.dmg * 0.1, d[0], d[2], 0.3); } }
    if (hit || s.life < 0) {
      scene.remove(s.m); G.shots.splice(i, 1); if (s.life < 0) continue;
      if (s.foe) { if (s.splash) { if (s.kind === 'snow') { fx.burst(s.x, s.y, s.z, 34, [0xf0f6ff, 0xc8dcf4], { sp: 5, up: 2, s: 0.16, life: 0.9, g: 10 }); play('splat', s); const dp = Math.hypot(p.x - s.x, p.y + 0.9 - s.y, p.z - s.z); if (hit.player || dp < s.splash) G.hurtPlayer(hit.player ? s.dmg : s.dmg * 0.5 * (1 - dp / s.splash), s, 5); if (hit.w) fx.decal(s.x, s.y, s.z, V2.set(hit.w.nx, hit.w.ny, hit.w.nz), 0.9, 0xdfeaf8); } else { blast(s.x, s.y, s.z, s.splash, s.dmg, { foe: true, small: true }); } } else { fx.burst(s.x, s.y, s.z, 14, [0x30ff60, 0xb0ffb0], { sp: 4, s: 0.12, life: 0.4, add: true, boost: 2 }); if (hit.player) G.hurtPlayer(s.dmg, { x: s.x - s.vx, z: s.z - s.vz }, 2); else play('sizzle', s); } }
      else { if (hit.e?.hurt) hit.e.hurt(s.dmg * 0.35, d[0], d[2]); blast(s.x, s.y, s.z, s.splash, s.dmg, { tint: s.kind === 'star' ? 0x40ff80 : undefined }); if (s.kind === 'star') { play('bfg', s); for (const e of [...G.enemies]) if (e.alive && Math.hypot(e.x - s.x, e.z - s.z) < 20 && G.grid.clear(s.x, s.y + 0.3, s.z, e.x, e.y + e.h * 0.6, e.z)) { G.tracer([s.x, s.y + 0.3, s.z], [e.x, e.y + e.h * 0.6, e.z]); fx.burst(e.x, e.y + e.h * 0.6, e.z, 16, [0x40ff90, 0xffe070], { sp: 4, s: 0.2, life: 0.6, add: true, boost: 2 }); e.hurt(s.dmg * 0.45, 0, 0); } } }
    }
  }
  for (let i = G.meteors.length - 1; i >= 0; i--) { const m = G.meteors[i]; m.t -= dt; if (m.t < 0.55 && !m.fired) { m.fired = true; m.rock = new THREE.Mesh(projModel('coal'), shared.uber); m.rock.scale.setScalar(1.7); scene.add(m.rock); } if (m.rock) { m.rock.position.set(m.x, m.y + Math.max(0, m.t) * 30, m.z); fx.burst(m.x, m.y + m.t * 30, m.z, 2, 0xff5a10, { sp: 0.6, s: 0.5, life: 0.35, g: 0, add: true }); } if (m.t < 0) { scene.remove(m.m, m.rock); G.meteors.splice(i, 1); blast(m.x, m.y + 0.2, m.z, 2.3, 22, { foe: true, small: true }); } }
  for (let i = G.tracers.length - 1; i >= 0; i--) if ((G.tracers[i].t -= dt) < 0) { scene.remove(G.tracers[i].m); G.tracers.splice(i, 1); }
}

// ---------------------------------------------------------------- player
function updatePlayer(dt) {
  const p = G.player, g = G.grid; for (const k of ['rage', 'pain', 'grin']) p[k] = Math.max(0, p[k] - dt); p.cd -= dt; p.kick = Math.max(0, p.kick - dt * (WEAPONS[p.weapon].rate < 0.1 ? 14 : 5)); p.flash = Math.max(0, p.flash - dt * 16); p.swing = Math.max(0, p.swing - dt * 3.4);
  if (p.hp <= 0) { p.dead = Math.min(1, (p.dead || 0) + dt * 1.6); p.eye = 1.62 - 1.25 * p.dead; look.x = look.y = 0; p.vx *= 0.9; p.vz *= 0.9; g.move(p, p.vx * dt, p.vz * dt, 0.38, 1.75); return; }
  const kt = (keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0); p.yaw += kt * dt * 2.6 - look.x; p.pitch = clamp(p.pitch - look.y, -1.45, 1.45); p.sx += (clamp(look.x * 1.5, -0.12, 0.12) - p.sx) * Math.min(1, dt * 11); p.sy += (clamp(look.y * 1.5, -0.12, 0.12) - p.sy) * Math.min(1, dt * 11); look.x = look.y = 0;
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - touch.my, s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + touch.mx; const l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; }
  const sp = keys.ShiftLeft || keys.ShiftRight ? 10.2 : 7.4, sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), wx = (-sy * f + cy * s) * sp, wz = (-cy * f - sy * s) * sp, c = g.cellAt(p.x, p.z), icy = g.floorT[c] === 'ice', ac = Math.min(1, dt * (p.ground ? (icy ? 3 : 12) : 3.5)); p.vx += (wx - p.vx) * ac; p.vz += (wz - p.vz) * ac;
  g.move(p, p.vx * dt, p.vz * dt, 0.38, 1.75); for (const o of [...G.world.colliders, ...G.barrels, ...G.enemies]) { if (o.hp !== undefined && o.hp <= 0) continue; if (p.y > o.y + (o.h ?? 1) - 0.1) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), m = 0.36 + o.r * (o.T ? 0.8 : 1); if (d < m && d > 0.001) g.move(p, dx / d * (m - d), dz / d * (m - d), 0.38, 1.75); }
  const fl = g.floorUnder(p.x, p.z, 0.38, p.y); if (keys.Space && p.ground && p.y <= fl + 0.05) { p.vy = 6.1; p.ground = false; play('step'); }
  if (!p.ground || p.y > fl + 0.55) { p.ground = false; p.vy -= 19 * dt; p.y += p.vy * dt; if (p.y <= fl && p.vy < 0) { if (p.vy < -7) { play('land'); G.shake(0.08); } p.y = fl; p.vy = 0; p.ground = true; } const ce = g.ceilEff(c); if (p.y + 1.75 > ce && p.vy > 0) { p.vy = 0; p.y = Math.max(fl, ce - 1.75); } } else { p.y += (fl - p.y) * Math.min(1, dt * 15); p.vy = 0; }
  const v = Math.hypot(p.vx, p.vz); if (p.ground) { p.bob += v * dt * 0.95; if (v > 2 && (p.stepT -= v * dt) < 0) { p.stepT = 3.3; play(/snow|ice/.test(g.floorT[c]) ? 'snowstep' : 'step'); } }
  if (g.hurt[c] && p.y < g.f[c] + 0.2 && (p.burn = (p.burn || 0) - dt) < 0) { p.burn = 0.5; G.hurtPlayer(9, null); play('sizzle'); }
  if (g.secret[c] >= 0 && !G.secretSet.has(g.secret[c])) { G.secretSet.add(g.secret[c]); G.found++; H.message('A secret is revealed!', true); play('secret'); }
  for (let i = G.items.length - 1; i >= 0; i--) { const it = G.items[i]; if (Math.hypot(it.x - p.x, it.z - p.z) < 0.95 && Math.abs(it.y - p.y) < 1.3) { const d = ITEMS[it.k]; if (d[1](p)) { H.message(d[0]); play(d[2]); FU.uGood.value = 0.55; scene.remove(it.m, it.s); itemGlow.setColorAt(it.gi, new THREE.Color(0)); itemGlow.instanceColor.needsUpdate = true; G.items.splice(i, 1); G.got++; fx.burst(it.x, it.y + 0.4, it.z, 14, [ITEMS[it.k][3], 0xffffff], { sp: 2.5, up: 1.5, s: 0.06, life: 0.6, g: 3, add: true, boost: 2.5 }); } } }
  // weapon switch and trigger
  if (p.want !== p.weapon) { p.sw += dt * 7; if (p.sw >= 1) { pickWeapon(p.want); p.sw = 1; } } else p.sw = Math.max(0, p.sw - dt * 6);
  const tr = keys.Mouse0 || keys.ControlLeft || touch.fire || touch.tap; touch.tap = false; // a tap shorter than a frame still fires
  p.firing = tr ? p.firing + dt : 0; if (!tr) p.dry = false; if (p.charge > 0) { p.charge -= dt; if (p.charge <= 0) { p.charge = 0; shootNow(); } } else if (tr) fire(); p.spin += ((tr && p.weapon === 3 && p.ammo.pep > 0 ? 26 : 0) - p.spin) * Math.min(1, dt * 6);
  if (G.L.exit && !G.done && Math.hypot(p.x - G.L.exit.x * CS, p.z - G.L.exit.z * CS) < 1.7) finish();
}
function use() { const p = G.player, g = G.grid, d = aim(), l = Math.hypot(d[0], d[2]); for (let t = 0.4; t < 2.9; t += 0.3) { const i = g.cellAt(p.x + d[0] / l * t, p.z + d[2] / l * t); if (i < 0) return; if (g.door[i] >= 0) { const D = g.doors[g.door[i]]; G.openDoor(D, true); return; } if (g.solid[i]) return; } }
function updateDoors(dt) {
  const g = G.grid, p = G.player; let near = null;
  for (const D of g.doors) { const cx = clamp(p.x, D.x * CS, (D.x + D.w) * CS), cz = clamp(p.z, D.z * CS, (D.z + D.h) * CS), d = Math.hypot(p.x - cx, p.z - cz); if (d < 2 && !D.secret && Math.abs(p.y - D.f) < 1) { if (!D.key || p.keys[D.key]) G.openDoor(D, true); else if (D.open < 0.1) near = D; }
    if (D.target === 1) { D.open = Math.min(1, D.open + dt * 1.9); D.hold -= dt; const busy = d < 1.2 || G.enemies.some(e => e.alive && g.door[g.cellAt(e.x, e.z)] === g.doors.indexOf(D)); if (D.hold < 0 && !busy) { D.target = 0; play('door', { x: D.x * CS, z: D.z * CS }); } } else D.open = Math.max(0, D.open - dt * 1.9); const e = D.open * D.open * (3 - 2 * D.open), h = D.c - D.f; D.mesh.position.y = D.sink ? -e * (h + 0.05) : D.f + e * h; }
  if (near && G.lockMsg !== near) { G.lockMsg = near; G.openDoor(near, true); } if (!near) G.lockMsg = null;
}
function updateCamera(dt) {
  const p = G.player; G.trauma = Math.max(0, G.trauma - dt * 1.7); const q = G.trauma ** 2, t = G.time * 31, v = Math.min(1, Math.hypot(p.vx, p.vz) / 7.4) * (p.ground ? 1 : 0.2); p.bv = (p.bv || 0) + (v - (p.bv || 0)) * Math.min(1, dt * 8); const b = p.bv; if (p.hp > 0) p.eye += (1.62 - p.eye) * Math.min(1, dt * 9);
  camera.position.set(p.x, p.y + p.eye + Math.sin(p.bob * 2) * 0.045 * b, p.z); camera.rotation.set(p.pitch + Math.sin(t * 1.1) * q * 0.055, p.yaw + Math.sin(t * 1.37 + 2) * q * 0.055, Math.sin(t * 0.9 + 4) * q * 0.07 + (p.dead || 0) * 0.55 - (p.vx * Math.cos(p.yaw) - p.vz * Math.sin(p.yaw)) * 0.0022);
  const w = WEAPONS[p.weapon], s = p.sw, k = p.kick * p.kick, pt = vmCam.aspect < 1 ? 0.55 : 1; vm.position.set(w.at[0] * pt + Math.sin(p.bob) * 0.016 * b - p.sx * 0.16, w.at[1] - Math.abs(Math.cos(p.bob)) * 0.014 * b - s * 0.42 - (p.dead || 0) * 0.6 + p.sy * 0.12 + Math.sin(G.time * 1.6) * 0.0025, w.at[2] + k * w.kick * 0.55 + (p.charge ? rnd(0.004) : 0)); vm.rotation.set(k * w.kick * 1.5 - s * 0.7, 0.03 - p.sx * 0.5, -p.sx * 0.6);
  if (w.melee) { const a = p.swing, e = a > 0.65 ? (1 - a) / 0.35 : a / 0.65; vm.rotation.x += -e * 1.35; vm.rotation.z += e * 0.75; vm.position.x -= e * 0.2; vm.position.z -= e * 0.16; vm.position.y += e * 0.08; vm.rotation.y += 0.25; }
  if (w.extra === 'shotgunPump') { const c = clamp(1 - p.cd / w.rate, 0, 1), m = c > 0.42 && c < 0.85 ? Math.sin((c - 0.42) / 0.43 * Math.PI) : 0; vmB.position.z = m * 0.12; vm.rotation.x += m * 0.12; vm.rotation.z -= m * 0.1; } if (w.model === 'gatling') vmB.rotation.z += dt * p.spin; if (w.model === 'bfg') { vmB.rotation.y += dt * 2; const c = p.charge ? 1 + (1 - p.charge / w.wind) * 0.9 : 1; vmB.scale.setScalar(c + Math.sin(G.time * 8) * 0.04); } else vmB.scale.setScalar(1);
  const pr = G.L.probe(p.x, p.z), M = scene === null ? 0 : G.grid.sky[G.grid.cellAt(p.x, p.z)]; uVM.value.lerp(V3c.setRGB(pr[0] * 0.75 + 0.05, pr[1] * 0.75 + 0.05, pr[2] * 0.75 + 0.06), Math.min(1, dt * 6)); vmMoon.intensity += ((M ? G.L.moon * 0.3 : 0.1) - vmMoon.intensity) * Math.min(1, dt * 6);
  flashMesh.visible = p.flash > 0.02 && !!w.muz; if (flashMesh.visible) { flashMat.uniforms.a.value = p.flash; const z = w.size * (1.2 + (1 - p.flash) * 0.5); flashMesh.scale.set(z, z, 1); flashMesh.position.set(...w.muz).applyMatrix4(vm.matrixWorld.compose(vm.position, vm.quaternion, vm.scale)); } vmLight.intensity = p.flash * 1.6; vmLight.color.copy(flashMat.uniforms.c.value);
}
const V3c = new THREE.Color();
function moonFollow(x, z) { const s = 52 / 2048 * 16; x = Math.round(x / s) * s; z = Math.round(z / s) * s; moon.target.position.set(x, 0, z); moon.position.set(x, 0, z).addScaledVector(MOON, 55); }
// Eye adaptation: open up in dark rooms, stop down in bright ones
function adapt(dt, x, z) { const [r, g, b] = G.L.probe(x, z), l = r * 0.3 + g * 0.6 + b * 0.1, sky = G.grid.sky[G.grid.cellAt(x, z)], t = clamp(1.4 * Math.pow(0.42 / (l + 0.12), 0.3), 0.95, 1.8) * (sky ? 0.72 : 1); renderer.toneMappingExposure += (t - renderer.toneMappingExposure) * Math.min(1, dt * 1.6); }
function updateLights(dt, cx, cz) {
  for (let i = 0; i < 4; i++) { const l = pool[i], u = l.userData; if (u.t > 0) { u.t -= dt; l.intensity = u.p * clamp(u.t / u.d, 0, 1); } else l.intensity = 0; l.distance = 14; }
  const free = pool.slice(0, 4).filter(l => l.userData.t <= 0); G.shots.slice(-free.length).forEach((s, i) => { const l = free[i]; if (!l) return; l.position.set(s.x, s.y, s.z); l.color.set({ dart: 0x30ff60, snow: 0x90c8ff, coal: 0xff5a10, bauble: 0xffa040, star: 0x40ff90 }[s.kind]); l.intensity = s.kind === 'star' ? 40 : 11; });
  const f = [...G.world.flicker].sort((a, b) => Math.hypot(a.p.x - cx, a.p.z - cz) - Math.hypot(b.p.x - cx, b.p.z - cz)); flick.forEach((l, i) => { const q = f[i], d = q ? Math.hypot(q.p.x - cx, q.p.z - cz) : 99; if (!q || d > 22) { l.intensity = 0; return; } l.position.copy(q.p); l.color.setRGB(...q.color); l.distance = 8; l.intensity = clamp(1.4 - d / 16, 0, 1) * (3.2 + 2.2 * Math.sin(G.time * 11 + i * 4) * Math.sin(G.time * 7.3) + rnd(0.7)); });
}
function finish() { if (G.done) return; G.done = true; G.state = 'inter'; In.opt.active = false; In.unlock(); play('power'); const last = G.level === LEVELS.length - 1, t = Math.floor(G.t0), pc = (a, b) => (b ? `${Math.round(Math.min(a / b, 1) * 100)}%` : '100%'); $('interName').textContent = last ? 'Christmas is saved' : `${G.L.name} cleared`; $('interText').textContent = last ? 'Krampus is ash and tinsel. The workshop lights come back on one by one, and somewhere above the snow a sleigh takes off, only slightly on fire.' : 'The magic chimney pulls you through.'; $('sKills').textContent = pc(G.kills, G.total); $('sItems').textContent = pc(G.got, G.itemsN); $('sSecrets').textContent = `${G.found} of ${G.grid.secrets}`; $('sTime').textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; $('next').textContent = last ? 'Back to title' : `Enter ${LEVELS[G.level + 1]().name}`; if (!last) store.set('open', Math.max(store.get('open', 0), G.level + 1)); show('inter'); if (!last) music('carol', true); }

// ---------------------------------------------------------------- loop
let prev = 0, slow = 0, frames = 0, acc = 0;
function tick(dt) {
  const p = G.player, g = G.grid; G.time += dt; G.t0 += dt; if ((G.flowT -= dt) < 0) { G.flowT = 0.22; g.flow(g.cellAt(p.x, p.z), G.flow, { canOpen: D => D.open > 0.5 || (!D.key && !D.secret), blocked: G.navBlock, maxDist: 60 }); H.explore(G); }
  updatePlayer(dt); updateDoors(dt); for (const e of G.enemies) if (e.alive) e.update(dt); G.enemies = G.enemies.filter(e => e.alive); updateShots(dt); for (let i = G.timers.length - 1; i >= 0; i--) { const t = G.timers[i]; if ((t.t -= dt) < 0) { G.timers.splice(i, 1); t.f(); if (!G.world) return; } }
}
function frame(now) {
  requestAnimationFrame(frame); const raw = Math.min(0.25, (now - prev) / 1000 || 0.016), dt = Math.min(raw, 0.045); prev = now; if (G.state === 'load' || !G.world) return;
  // Dynamic resolution: trade pixels for frame rate. Must run before drawing, since resizing blanks the canvas.
  acc += raw; frames++; if (acc > 1.4) { const ms = acc / frames * 1000; if (document.visibilityState === 'visible' && G.state !== 'pause') { if (ms > 23 && scale > 0.5) { if (++slow > 1) { scale = Math.max(0.5, scale * 0.85); slow = 0; store.set('scale', scale); resize(); } } else { slow = 0; if (ms < 12 && scale < 1) { scale = Math.min(1, scale * 1.08); store.set('scale', scale); resize(); } } } acc = frames = 0; }
  step(dt);
}
function step(dt) {
  const st = G.state, p = G.player; U.uTime.value += st === 'pause' ? 0 : dt; let cx = p.x, cz = p.z; rv.enabled = st === 'play' || st === 'pause';
  if (st === 'play') tick(dt); else if (st !== 'pause') { G.time += dt; if (st === 'dead' || st === 'inter') { for (const e of G.enemies) if (e.alive && st === 'dead') e.update(dt); updateShots(dt); } } if (!G.world) return;
  if (st === 'menu') { const t = G.time * 0.1 + 2.5; camera.position.set(44 + Math.sin(t) * 8.2, 2 + Math.sin(t * 0.7) * 0.5, 57 + Math.cos(t) * 7.6); camera.lookAt(44, 2.7, 57); cx = camera.position.x; cz = camera.position.z; camera.rotateY(innerWidth > innerHeight ? 0.33 : 0); if (innerWidth <= innerHeight) camera.rotateX(-0.22); } else if (st !== 'pause') updateCamera(dt);
  if (st !== 'pause') { fx.update(dt, G.grid); for (const it of G.items) { it.m.rotation.y = G.time * 1.6 + it.ph; it.m.position.y = it.y + 0.14 + Math.sin(G.time * 2.4 + it.ph) * 0.06; } for (const b of G.barrels) if (b.hp < 22) b.m.rotation.z = Math.sin(G.time * 40) * 0.03; updateLights(dt, cx, cz); moonFollow(cx, cz); adapt(dt, cx, cz); setListener(p.x, p.z, p.yaw); FU.uHurt.value = Math.max(0, FU.uHurt.value - dt * 1.9); FU.uGood.value = Math.max(0, FU.uGood.value - dt * 2); FU.uRage.value += ((p.rage > 0 ? 0.6 + (p.rage < 4 ? Math.sin(p.rage * 12) * 0.3 : 0) : 0) - FU.uRage.value) * Math.min(1, dt * 5); FU.uLow.value = st === 'play' && p.hp < 30 && p.hp > 0 ? 1 - p.hp / 45 : 0; }
  if (st === 'play') { H.hud(p, WEAPONS, G); if (!$('map').hidden) H.drawMap(G); } renderer.info.reset(); composer.render(dt);
}
G.step = step; G.tick = tick; G.renderer = renderer; G.cam = camera; G.load = loadLevel; G.finish = finish; G.pick = i => { G.player.has[i] = true; G.player.want = i; }; G.fire = shootNow;

// ---------------------------------------------------------------- menus
const SCREENS = ['title', 'loading', 'pause', 'dead', 'inter']; function show(id) { for (const s of SCREENS) $(s).hidden = s !== id; const live = !id || id === 'dead'; $('hud').hidden = !live; $('touch').hidden = !!id; if (id) setTimeout(() => $(id).querySelector('button.go')?.focus({ preventScroll: true }), 50); }
async function start(n, player) { initAudio(); music(null); In.lock(); await loadLevel(n, player); G.secretSet = new Set(); play_(); music(G.L.song); H.message(G.L.name, true); }
function play_() { show(null); G.state = 'play'; In.opt.active = true; look.x = look.y = 0; prev = performance.now(); }
function pause() { if (G.state !== 'play' || G.player.hp <= 0) return; G.state = 'pause'; In.opt.active = false; In.unlock(); show('pause'); suspend(true); $('hud').hidden = false; }
function resume() { if (G.state !== 'pause') return; suspend(false); In.lock(); play_(); }
async function title(first) { music(null); suspend(false); if (first || G.level !== 0) await loadLevel(0); else { loading = false; await loadLevel(0); } for (const e of G.enemies) e.g.visible = true; G.state = 'menu'; show('title'); levelButtons(); if (!first) music('carol', true); }
function levelButtons() { const o = store.get('open', 0); $('levels').replaceChildren(...LEVELS.slice(0, o + 1).map((f, i) => { const b = document.createElement('button'); b.textContent = f().name; b.className = i === pickL ? 'sel' : ''; b.onclick = () => { pickL = i; levelButtons(); }; return b; })); $('levelRow').hidden = o === 0; [...$('diffs').children].forEach((b, i) => { b.className = i === diff ? 'sel' : ''; b.setAttribute('aria-pressed', i === diff); }); }
let pickL = 0, diff = store.get('diff', 1); $('diffs').replaceChildren(...DIFF.map((d, i) => { const b = document.createElement('button'); b.textContent = d.name; b.onclick = () => { diff = i; store.set('diff', i); levelButtons(); }; return b; }));
const kit = n => { const p = newPlayer(); if (n > 0) { p.has[2] = p.has[3] = true; p.ammo = { pep: 120, crk: 20, bau: 0, sta: 0 }; p.armor = 50; } if (n > 1) { p.has[4] = true; p.ammo.bau = 10; } return p; };
$('start').onclick = () => { G.diff = DIFF[diff]; start(pickL, kit(pickL)); }; $('resume').onclick = resume; $('quit').onclick = $('quit2').onclick = () => title(); $('restart').onclick = () => { suspend(false); start(G.level, JSON.parse(JSON.stringify(G.entry))); }; $('retry').onclick = () => start(G.level, JSON.parse(JSON.stringify(G.entry)));
$('next').onclick = () => { if (G.level === LEVELS.length - 1) { pickL = 0; title(); return; } const p = G.player; p.hp = Math.max(p.hp, 75); start(G.level + 1, p); };
const bind = (id, v, f) => { const e = $(id); e.value = v; e.oninput = () => f(+e.value); }; volumes.sfx = store.get('sfx', 0.8); volumes.music = store.get('music', 0.55); In.opt.sens = store.get('sens', 1); const QN = ['Low', 'Medium', 'High', 'Ultra'];
bind('vSfx', volumes.sfx, v => { setVolume(v); store.set('sfx', v); }); bind('vMus', volumes.music, v => { setVolume(undefined, v); store.set('music', v); }); bind('vSens', In.opt.sens, v => { In.opt.sens = v; store.set('sens', v); }); bind('vQual', quality, v => { quality = v; store.set('quality', v); scale = 1; applyQuality(); $('qName').textContent = QN[v]; }); $('qName').textContent = QN[quality];
In.on.lockLost = pause; In.on.wheel = d => G.state === 'play' && cycle(d);
In.on.press = c => { if (G.state === 'pause' && c === 'KeyP') return resume(); if (G.state !== 'play') return; if (/^Digit[1-6]$/.test(c)) selectWeapon(+c[5] - 1); else if (c === 'KeyE' || c === 'KeyF') use(); else if (c === 'KeyQ') cycle(-1); else if (c === 'next') cycle(1); else if (c === 'Tab' || c === 'KeyM') $('map').hidden = !$('map').hidden; else if (c === 'Escape' || c === 'KeyP') pause(); };
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
texOpt.size = quality > 1 ? 1024 : 512; texOpt.aniso = Math.min(quality > 1 ? 16 : 4, renderer.capabilities.getMaxAnisotropy());
applyQuality(); title(true).then(() => requestAnimationFrame(frame)).catch(e => { console.error(e); $('loadText').textContent = `The workshop could not be built: ${e.message}`; });

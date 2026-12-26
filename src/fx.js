// Particles, debris, decals, shockwaves, weather and the final screen pass.
import * as THREE from 'three';
import { U } from './materials.js';

const N = 1500;
class Points {
  constructor(scene, additive) {
    this.n = 0; this.head = 0; this.d = Array.from({ length: N }, () => ({ life: 0 }));
    const g = this.g = new THREE.BufferGeometry(); this.pos = new Float32Array(N * 3); this.col = new Float32Array(N * 4); this.sz = new Float32Array(N * 2);
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); g.setAttribute('aC', new THREE.BufferAttribute(this.col, 4)); g.setAttribute('aS', new THREE.BufferAttribute(this.sz, 2));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uH: { value: 800 } },
      vertexShader: 'attribute vec4 aC; attribute vec2 aS; varying vec4 vC; varying float vK; uniform float uH; void main(){ vC=aC; vK=aS.y; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; gl_PointSize=aS.x>0.?max(1.,aS.x*uH/-v.z):0.; }',
      fragmentShader: `varying vec4 vC; varying float vK; void main(){ vec2 p=gl_PointCoord*2.-1.; float a; if(vK>.001){ float c=cos(vK),s=sin(vK); p=mat2(c,-s,s,c)*p; p.x*=1.+2.*abs(sin(vK*1.7)); a=step(max(abs(p.x),abs(p.y)),.62);} else a=pow(max(1.-dot(p,p),0.),1.5); if(a*vC.a<.004)discard; gl_FragColor=vec4(vC.rgb,a*vC.a); }` });
    this.m = new THREE.Points(g, this.mat); this.m.frustumCulled = false; this.m.renderOrder = 6; scene.add(this.m);
  }
  add(o) { const p = this.d[this.head]; this.head = (this.head + 1) % N; Object.assign(p, { g: 0, drag: 0, grow: 0, spin: 0, k: 0, a: 1, floor: null }, o, { max: o.life }); }
  update(dt) {
    for (let i = 0; i < N; i++) {
      const p = this.d[i]; if (p.life <= 0) { this.sz[i * 2] = 0; continue; }
      p.life -= dt; const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy = p.vy * f - p.g * dt; p.vz *= f; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.s += p.grow * dt; p.k += p.spin * dt;
      if (p.floor !== null && p.y < p.floor + 0.02) { p.y = p.floor + 0.02; p.vy *= -0.3; p.vx *= 0.6; p.vz *= 0.6; p.spin *= 0.4; }
      const t = Math.max(p.life / p.max, 0), a = p.a * Math.min(1, t * 2.2); this.pos.set([p.x, p.y, p.z], i * 3); this.col.set([p.r, p.gr, p.b, a], i * 4); this.sz[i * 2] = Math.max(p.s, 0); this.sz[i * 2 + 1] = p.k;
    }
    for (const k of ['position', 'aC', 'aS']) this.g.attributes[k].needsUpdate = true;
  }
}
const C = new THREE.Color(), rnd = (a = 1) => (Math.random() * 2 - 1) * a;

export class FX {
  constructor(scene) {
    this.scene = scene; this.add_ = new Points(scene, true); this.alpha = new Points(scene, false); this.debris = [];
    const q = new THREE.PlaneGeometry(1, 1);
    this.decals = new THREE.InstancedMesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, vertexShader: 'varying vec2 v; varying vec3 c; void main(){v=uv*2.-1.;c=instanceColor;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; varying vec3 c; void main(){float r=length(v)*(1.+.25*sin(atan(v.y,v.x)*5.+c.r*40.)); float a=smoothstep(1.,.45,r); if(a<.01)discard; gl_FragColor=vec4(c*(.3+.7*smoothstep(.2,.7,r)),a*.85);}' }), 140);
    this.decals.setColorAt(0, C.set(0)); this.decals.count = 0; this.dh = 0; this.decals.frustumCulled = false; scene.add(this.decals);
    this.rings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(q, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, c: { value: new THREE.Color() } }, vertexShader: 'varying vec2 v; void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v; uniform float a; uniform vec3 c; void main(){float r=length(v); gl_FragColor=vec4(c*a*smoothstep(.6,.94,r)*smoothstep(1.,.95,r),1.);}' })); m.visible = false; m.rotation.x = -Math.PI / 2; scene.add(m); return { m, t: 9, d: 1, R: 1 }; });
    this.weather = null;
  }
  setWeather(kind) {
    if (this.weather) { this.scene.remove(this.weather); this.weather.geometry.dispose(); this.weather.material.dispose(); this.weather = null; } if (!kind) return;
    const n = kind === 'snow' ? 3600 : 1100, p = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) p[i] = Math.random();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); const sn = kind === 'snow';
    this.weather = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: sn ? THREE.NormalBlending : THREE.AdditiveBlending, uniforms: { ...U, uH: this.add_.mat.uniforms.uH },
      vertexShader: `uniform float uTime,uH; uniform sampler2D uProbe; uniform vec2 uPS; varying float a; varying vec3 c; void main(){ vec3 B=vec3(34.,15.,34.); vec3 q=position*B; float s=fract(position.x*91.7+position.y*37.3);
        q.y${sn ? '-=uTime*(1.1+s*1.1)' : '+=uTime*(.6+s*1.3)'}; q.x+=uTime*${sn ? '.55' : '.3'}+sin(uTime*(.6+s)+s*40.)*.5; q.z+=cos(uTime*(.5+s)+s*60.)*.5; vec3 o=cameraPosition-B*.5; o.y=max(o.y,-1.); q=mod(q-o,B)+o; vec4 pr=texture2D(uProbe,q.xz/uPS); vec4 v=viewMatrix*vec4(q,1.); gl_Position=projectionMatrix*v;
        a=${sn ? 'step(.5,pr.a)' : '1.'}*smoothstep(17.,11.,length(v.xyz))*smoothstep(.4,1.4,-v.z); c=${sn ? 'vec3(.5,.58,.72)+pr.rgb*.9' : 'vec3(3.,.75,.12)*(.5+.5*sin(uTime*7.+s*50.))'}; gl_PointSize=a>0.?max(1.2,(${sn ? '.028+s*.03' : '.022+s*.02'})*uH/-v.z):0.; }`,
      fragmentShader: 'varying float a; varying vec3 c; void main(){ float r=dot(gl_PointCoord-.5,gl_PointCoord-.5)*4.; if(r>1.||a<.01)discard; gl_FragColor=vec4(c,(1.-r)*a*.85); }' }));
    this.weather.frustumCulled = false; this.weather.renderOrder = 7; this.scene.add(this.weather);
  }
  burst(x, y, z, n, col, { sp = 3, up = 1, s = 0.08, life = 0.6, g = 9, add = false, grow = 0, drag = 1, k = 0, floor = null, a = 1, boost = 1, spread = 0.05 } = {}) {
    const cols = Array.isArray(col) ? col : [col];
    for (let i = 0; i < n; i++) { C.set(cols[(Math.random() * cols.length) | 0]).multiplyScalar(boost); const u = rnd(), an = Math.random() * 6.283, q = Math.sqrt(1 - u * u), v = sp * (0.35 + 0.65 * Math.random()); (add ? this.add_ : this.alpha).add({ x: x + rnd(spread), y: y + rnd(spread), z: z + rnd(spread), vx: q * Math.cos(an) * v, vy: u * v + up, vz: q * Math.sin(an) * v, r: C.r, gr: C.g, b: C.b, s: s * (0.6 + Math.random() * 0.8), life: life * (0.6 + Math.random() * 0.7), g, grow, drag, k: k ? Math.random() * 6 + 0.01 : 0, spin: k ? rnd(9) : 0, floor, a }); }
  }
  confetti(x, y, z, n, floor) { this.burst(x, y, z, n, [0xd0141e, 0x18a048, 0xffc030, 0xf4f0e8, 0x3060d0], { sp: 7, up: 3, s: 0.075, life: 2.2, g: 7, drag: 1.6, k: 1, floor }); }
  explosion(x, y, z, floor, big = 1, tint = 0xff9030) {
    this.burst(x, y, z, 26, [tint, 0xffd080, 0xff5010], { sp: 5.5 * big, up: 1, s: 0.75 * big, life: 0.42, g: -1, add: true, grow: 1.6, drag: 5, boost: 1.1 });
    this.burst(x, y, z, 34, [0xffe0a0, tint], { sp: 12 * big, up: 2, s: 0.055, life: 0.9, g: 11, add: true, boost: 4, drag: 0.8, floor }); this.burst(x, y, z, 12, [0x2a2626, 0x4a4644], { sp: 2.6, up: 1.6, s: 0.9 * big, life: 1.5, g: -0.7, grow: 1.1, drag: 2, a: 0.4 });
    this.confetti(x, y, z, 46, floor); this.ring(x, floor + 0.08, z, 5 * big, tint);
  }
  ring(x, y, z, R, c, d = 0.45) { const r = this.rings.reduce((a, b) => (b.t / b.d > a.t / a.d ? b : a)); r.t = 0; r.d = d; r.R = R; r.m.position.set(x, y, z); r.m.material.uniforms.c.value.set(c).multiplyScalar(2.5); r.m.visible = true; }
  decal(x, y, z, n, s, c = 0x0a0808) { const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.random() * 6)); m.compose(new THREE.Vector3(x, y, z).addScaledVector(n, 0.012), q, new THREE.Vector3(s, s, s)); this.decals.setMatrixAt(this.dh, m); this.decals.setColorAt(this.dh, C.set(c)); this.dh = (this.dh + 1) % 140; this.decals.count = Math.min(140, Math.max(this.decals.count, this.dh || 140)); this.decals.instanceMatrix.needsUpdate = this.decals.instanceColor.needsUpdate = true; }
  // A detached piece of a toy: tumbles, bounces, settles.
  chunk(mesh, v, floor, r) { this.scene.add(mesh); this.debris.push({ m: mesh, v, w: new THREE.Vector3(rnd(9), rnd(9), rnd(9)), floor, r, t: 14 + Math.random() * 6 }); if (this.debris.length > 80) this.drop(this.debris.shift()); }
  drop(d) { this.scene.remove(d.m); d.m.userData.done?.(); }
  update(dt, grid) {
    this.add_.update(dt); this.alpha.update(dt);
    for (const r of this.rings) if (r.m.visible) { r.t += dt; const k = r.t / r.d; if (k >= 1) { r.m.visible = false; continue; } const s = r.R * 2 * (1 - (1 - k) ** 3); r.m.scale.set(s, s, 1); r.m.material.uniforms.a.value = 1 - k; }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i], p = d.m.position; d.t -= dt; if (d.t < 0) { this.drop(d); this.debris.splice(i, 1); continue; } if (d.t < 1) p.y -= dt * 0.5; if (d.rest) continue;
      d.v.y -= 15 * dt; const nx = p.x + d.v.x * dt, nz = p.z + d.v.z * dt, c = grid ? grid.cellAt(nx, nz) : -1;
      if (c < 0 || grid.solid[c] || grid.f[c] > p.y + 0.1) { d.v.x *= -0.4; d.v.z *= -0.4; } else { p.x = nx; p.z = nz; d.floor = grid.f[c]; } p.y += d.v.y * dt; d.m.rotation.x += d.w.x * dt; d.m.rotation.y += d.w.y * dt; d.m.rotation.z += d.w.z * dt;
      if (p.y < d.floor + d.r) { p.y = d.floor + d.r; d.v.y *= -0.35; d.v.x *= 0.6; d.v.z *= 0.6; d.w.multiplyScalar(0.5); if (Math.abs(d.v.y) < 0.6) d.rest = true; }
    }
  }
  clear() { for (const d of this.debris) this.drop(d); this.debris.length = 0; this.decals.count = 0; this.dh = 0; for (const s of [this.add_, this.alpha]) for (const p of s.d) p.life = 0; }
}

export const FinalShader = {
  uniforms: { tDiffuse: { value: null }, uTime: U.uTime, uHurt: { value: 0 }, uGood: { value: 0 }, uRage: { value: 0 }, uLow: { value: 0 }, uFade: { value: 0 } },
  vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec2 v; uniform sampler2D tDiffuse; uniform float uTime,uHurt,uGood,uRage,uLow,uFade;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
  void main(){ vec2 p=v-.5; float r=dot(p,p); vec2 o=p*r*(.003+uHurt*.03+uRage*.02); vec3 c=vec3(texture2D(tDiffuse,v+o).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v-o).b);
    vec2 px=1./vec2(textureSize(tDiffuse,0)); vec3 a=texture2D(tDiffuse,v+vec2(px.x,0.)).rgb,b=texture2D(tDiffuse,v-vec2(px.x,0.)).rgb,d=texture2D(tDiffuse,v+vec2(0.,px.y)).rgb,e4=texture2D(tDiffuse,v-vec2(0.,px.y)).rgb;
    vec3 lo=min(c,min(min(a,b),min(d,e4))),hi=max(c,max(max(a,b),max(d,e4))); c=clamp(c+(c*4.-a-b-d-e4)*.16,lo,hi); // sharpen without halos
    c=mix(c,c*c*(3.-2.*c),.32); float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.1); c=mix(c,c*vec3(.93,.99,1.09),(1.-l)*.5); c*=1.-r*.72;
    float e=smoothstep(.08,.5,r); c=mix(c,vec3(.62,.0,.02),clamp(e*(uHurt*1.1+uLow*(.32+.16*sin(uTime*5.)))+uHurt*.16,0.,.85)); c+=vec3(.9,.65,.2)*uGood*(.05+e*.35); c=mix(c,c*vec3(1.25,1.02,.62),uRage*.7);
    c+=(h(v*917.+fract(uTime))-.5)*.022; gl_FragColor=vec4(c*(1.-uFade),1.); }`,
};

// Renders the scene, then adds what a plain forward pass misses: contact shadows (ambient
// occlusion), haze lit by the level's own lamps, and live reflections on wet or polished floors.
import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { U } from './materials.js';

const VS = 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,0.,1.); }';
const COMMON = /* glsl */`
varying vec2 v; uniform sampler2D tD; uniform mat4 uInv,uProj,uCam; uniform float uTime; uniform vec3 uEye; uniform mat4 uView;
uniform vec2 uPx;
vec3 vp(vec2 u){ u=(floor(u/uPx)+.5)*uPx; vec4 p=uInv*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.); return p.xyz/p.w; }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
`;
const HALF = COMMON + /* glsl */`
uniform sampler2D uProbe; uniform vec2 uPS; uniform vec3 uMoonC; uniform float uDen; uniform int uN;
void main(){
  float raw=texture2D(tD,v).r; vec3 P=vp(v); float ao=1.,j=ign(gl_FragCoord.xy);
  if(raw<1.){ // Alchemy-style occlusion from depth alone
    vec3 r=vp(v+vec2(uPx.x,0.))-P,l=P-vp(v-vec2(uPx.x,0.)),t=vp(v+vec2(0.,uPx.y))-P,b=P-vp(v-vec2(0.,uPx.y));
    vec3 N=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b)); float R=.75,sum=0.,sr=min(R*uProj[1][1]*.5/-P.z,.22);
    for(int i=0;i<12;i++){ float a=(float(i)+j)/12.,g=float(i)*2.4+j*6.283; vec3 q=vp(v+vec2(cos(g)*uProj[0][0]/uProj[1][1],sin(g))*sr*a)-P; float vv=dot(q,q),f=max(R*R-vv,0.); sum+=f*f*f*max((dot(q,N)-.012+P.z*.0015)/(vv+.01),0.); }
    ao=clamp(1.-sum*5./(pow(R,6.)*12.)*.9,0.,1.); ao=mix(ao,1.,smoothstep(25.,45.,-P.z));
  }
  // March the view ray through the baked light map: every lamp gets a halo of lit air.
  vec3 ro=uEye,wd=(uCam*vec4(P,1.)).xyz-ro; float L=length(wd); wd/=L; L=min(L,34.); float st=L/float(uN),tr=1.; vec3 acc=vec3(0.);
  for(int i=0;i<24;i++){ if(i>=uN)break; vec3 p=ro+wd*(float(i)+j)*st; vec2 u=p.xz/uPS; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)continue; vec4 c=texture2D(uProbe,u);
    float hg=exp(-max(p.y,0.)*.3),d=uDen*hg*(.35+1.3*n3(p*.5+vec3(uTime*.12,0.,uTime*.07)))*st; vec3 lc=c.rgb*c.rgb/(1.+.55*c.rgb*c.rgb); acc+=tr*d*(lc+c.rgb*.1+uMoonC*c.a); tr*=exp(-d*.7); }
  gl_FragColor=vec4(acc,ao);
}`;
const FULL = COMMON + /* glsl */`
uniform sampler2D tC,tH; uniform vec2 uHx; uniform int uS;
void main(){
  vec4 s=texture2D(tC,v); vec3 c=s.rgb; float raw=texture2D(tD,v).r; vec3 P=vp(v);
  vec4 h=vec4(0.); float w=0.; for(int y=-1;y<=2;y++)for(int x=-1;x<=2;x++){ vec2 u=v+(vec2(x,y)-.5)*uHx; float k=1./(.02+abs(vp(u).z-P.z)/max(-P.z*.04,.02)); h+=texture2D(tH,u)*k; w+=k; } h/=w;
  float lum=dot(c,vec3(.3,.6,.1)); c*=mix(mix(h.a,1.,.08),1.,smoothstep(.9,2.6,lum));
  float refl=1.-s.a;
  if(refl>.03&&raw<1.){
    vec3 W=(uCam*vec4(P,1.)).xyz,V=normalize(P); float e=(1.-refl)*.05+.004; vec3 wn=normalize(vec3((n3(W*5.)-.5)*e,1.,(n3(W*5.+9.)-.5)*e)); vec3 N=normalize((uView*vec4(wn,0.)).xyz),R=reflect(V,N);
    float t=.12+.12*ign(gl_FragCoord.xy),dt=.2,pt=0.; vec2 hu=vec2(-1.); vec3 q;
    for(int i=0;i<48;i++){ if(i>=uS)break; q=P+N*.03+R*t; if(q.z>-.08)break; vec4 k=uProj*vec4(q,1.); vec2 u=k.xy/k.w*.5+.5; if(u.x<0.||u.x>1.||u.y<0.||u.y>1.)break; float z=vp(u).z,df=z-q.z;
      if(df>0.){ if(df<dt*1.6+.25){ float a=pt,b=t; for(int m=0;m<5;m++){ float g=(a+b)*.5; q=P+N*.03+R*g; k=uProj*vec4(q,1.); u=k.xy/k.w*.5+.5; if(vp(u).z>q.z)b=g; else a=g; } hu=u; break; } }
      else if(texture2D(tD,u).r>=1.)hu=u; else hu=vec2(-1.);
      pt=t; t+=dt; dt*=1.13; }
    if(hu.x>=0.){ float bl=(1.-refl)*.012*min(t,6.)+.0006; vec3 rc=vec3(0.); for(int i=0;i<10;i++){ float g=float(i)*2.4+ign(gl_FragCoord.xy)*6.28; rc+=min(texture2D(tC,hu+vec2(cos(g)*.5,sin(g)*1.6)*bl*sqrt(float(i)/10.)).rgb,vec3(2.5)); } rc/=10.;
      vec2 ed=smoothstep(vec2(0.),vec2(.1),hu)*smoothstep(vec2(1.),vec2(.9),hu); float F=.1+.9*pow(1.-max(dot(N,-V),0.),3.); c=mix(c,rc,clamp(refl*F*1.15,0.,.92)*ed.x*ed.y); }
  }
  gl_FragColor=vec4(c+h.rgb,1.);
}`;

export class RealismPass extends Pass {
  constructor(scene, camera) {
    super(); this.scene = scene; this.camera = camera; this.needsSwap = false; this.level = 1; this.w = this.h = 4;
    const u = { ...U, tD: { value: null }, uInv: { value: camera.projectionMatrixInverse }, uProj: { value: camera.projectionMatrix }, uCam: { value: camera.matrixWorld }, uEye: { value: new THREE.Vector3() }, uView: { value: new THREE.Matrix4() } };
    const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader, uniforms: { ...u, ...uniforms }, depthTest: false, depthWrite: false });
    this.half = mat(HALF, { uPx: { value: new THREE.Vector2() }, uMoonC: { value: new THREE.Color() }, uDen: { value: 0.05 }, uN: { value: 12 } });
    this.full = mat(FULL, { tC: { value: null }, tH: { value: null }, uPx: this.half.uniforms.uPx, uHx: { value: new THREE.Vector2() }, uS: { value: 28 } });
    this.quad = new FullScreenQuad();
  }
  setLevel(L, moon) { this.half.uniforms.uDen.value = L.haze ?? 0.02; this.half.uniforms.uMoonC.value.copy(moon.color).multiplyScalar(L.moon * 0.035); }
  setSize(w, h) { this.w = Math.max(2, Math.round(w)); this.h = Math.max(2, Math.round(h)); this.free(); }
  free() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.ht?.dispose(); this.rt = this.ht = null; }
  render(renderer, write, read) {
    const old = renderer.autoClear; renderer.autoClear = true;
    if (!this.level) { this.free(); renderer.setRenderTarget(read); renderer.render(this.scene, this.camera); renderer.autoClear = old; return; }
    if (!this.rt) {
      const { w, h } = this; this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
      this.ht = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), { type: THREE.HalfFloatType, depthBuffer: false });
      this.half.uniforms.uPx.value.set(1 / w, 1 / h); this.full.uniforms.uHx.value.set(2 / w, 2 / h);
    }
    const a = this.half.uniforms, b = this.full.uniforms; a.tD.value = b.tD.value = this.rt.depthTexture; b.tC.value = this.rt.texture; b.tH.value = this.ht.texture; a.uN.value = this.level > 1 ? 22 : 12; b.uS.value = this.level > 1 ? 44 : 28;
    renderer.setRenderTarget(this.rt); renderer.render(this.scene, this.camera);
    // The quad has its own camera, so hand the shaders the real one.
    for (const [m, t] of [[this.half, this.ht], [this.full, read]]) { m.uniforms.uEye.value.copy(this.camera.position); m.uniforms.uView.value.copy(this.camera.matrixWorldInverse); this.quad.material = m; renderer.setRenderTarget(t); this.quad.render(renderer); }
    renderer.autoClear = old;
  }
  dispose() { this.free(); this.half.dispose(); this.full.dispose(); this.quad.dispose(); }
}

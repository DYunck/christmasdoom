// Shared shaders. Static level surfaces carry baked light per vertex; everything that
// moves reads the same bake back from a probe texture, so both sit in the same light.
import * as THREE from 'three';
import { texset, SCALE, branchTexture } from './textures.js';

const black = new THREE.DataTexture(new Uint8Array([90, 90, 100, 255]), 1, 1); black.needsUpdate = true;
export const U = { uTime: { value: 0 }, uProbe: { value: black }, uProbeD: { value: black }, uPS: { value: new THREE.Vector2(1, 1) }, uDetail: { value: 1 } };
// Relief depth in metres (parallax) and how mirror-like each floor is (screen-space reflections)
const RELIEF = { cobble: 0.06, brick: 0.035, cliff: 0.14, logs: 0.09, stone: 0.04, hell: 0.1, wood: 0.015, planks: 0.012, ginger: 0.03 };
const MIRROR = { checker: 0.75, ice: 0.85, planks: 0.4, metal: 0.45, stone: 0.3, cobble: 0.3, giftR: 0.3, cocoa: 0.6 };

const NOISE = /* glsl */`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb3(vec3 p){return n3(p)*.5+n3(p*2.03)*.25+n3(p*4.1)*.125+n3(p*8.2)*.0625;}
vec3 bump(vec3 N,float h,float fd){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition),r1=cross(sy,N),r2=cross(N,sx);
 float d=dot(sx,r1)*fd;vec3 g=sign(d)*(dFdx(h)*r1+dFdy(h)*r2);return normalize(abs(d)*N-g);}
`;
const WP_V = /* glsl */`
 vec4 wpT=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 wpT=instanceMatrix*wpT;
 #endif
 vWP=(modelMatrix*wpT).xyz;`;

export function levelMaterial(name) {
  const t = texset(name), liquid = name === 'lava' || name === 'cocoa', snow = name === 'snow', relief = (RELIEF[name] || 0) / SCALE[name], mirror = MIRROR[name] || 0, puddle = name === 'cobble' || name === 'stone';
  const m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, roughnessMap: t.orm, metalnessMap: t.orm, roughness: 1, metalness: 1 });
  const em = { lava: '1.9', hell: '2.0', cocoa: '1.6' }[name];
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aLight; attribute vec3 aDir; varying vec4 vBL; varying vec3 vBD; varying vec3 vWP,vWN; uniform float uTime;`)
      .replace('#include <project_vertex>', `${WP_V} vWN=normal; vBL=aLight; vBD=aDir;
      ${liquid ? `transformed.y+=sin(vWP.x*1.3+uTime*1.1)*.035+sin(vWP.z*1.7-uTime*.9)*.035;
      vec2 fl=vec2(sin(vWP.z*.35+uTime*.23),cos(vWP.x*.3+uTime*.19))*.12+uTime*.012; vMapUv+=fl; vNormalMapUv+=fl; vRoughnessMapUv+=fl; vMetalnessMapUv+=fl;` : ''}
      #include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vBL; varying vec3 vBD; varying vec3 vWP,vWN; uniform float uTime,uDetail;`)
      .replace('void main() {', `${NOISE}\nvoid main() {`)
      .replace('#include <map_fragment>', `vec2 pUv=vMapUv,dUx=dFdx(vMapUv),dUy=dFdy(vMapUv); float vd=length(vViewPosition);
      ${relief ? `if(uDetail>.5&&vd<16.){ // parallax occlusion: walk the view ray down through the height field
        mat3 tf=getTangentFrame(-vViewPosition,normalize(vNormal),vMapUv); vec3 V=normalize(vViewPosition),vt=vec3(dot(tf[0],V),dot(tf[1],V),max(dot(tf[2],V),.18));
        float ns=mix(20.,8.,vt.z),ly=1./ns,cd=0.; vec2 st=vt.xy/vt.z*${relief.toFixed(5)}*smoothstep(16.,9.,vd)*ly; float h=1.-textureGrad(normalMap,pUv,dUx,dUy).a,ph=h; float jt=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584)))); pUv-=st*jt; cd+=ly*jt;
        for(int i=0;i<20;i++){ if(cd>=h)break; pUv-=st; cd+=ly; ph=h; h=1.-textureGrad(normalMap,pUv,dUx,dUy).a; }
        float af=h-cd,bf=ph-cd+ly; pUv+=st*clamp(af/(af-bf-1e-5),0.,1.); }` : ''}
      float up=step(.9,vWN.y),pud=0.; vec4 tN=textureGrad(normalMap,pUv,dUx,dUy),tM=textureGrad(roughnessMap,pUv,dUx,dUy); diffuseColor*=textureGrad(map,pUv,dUx,dUy);
      ${puddle ? `pud=up*uDetail*smoothstep(.5,.6,n3(vWP*.42+3.)*.75+n3(vWP*1.7)*.25+(.5-tN.a)*.22); diffuseColor.rgb*=1.-.52*pud-.18*up*uDetail;` : ''}
      diffuseColor.rgb*=.78+.44*n3(vWP*.55)*(.6+.4*n3(vWP*2.1));`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(tM.g*(1.-${puddle ? '.35*up*uDetail' : '0.'}),.035,pud);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=tM.b;')
      .replace('#include <normal_fragment_maps>', `vec3 mN=tN.xyz*2.-1.; mN.xy*=normalScale*(1.-pud*.97); normal=normalize(tbn*mN);
      if(uDetail>.5&&vd<7.)normal=normalize(mix(normal,bump(normal,n3(vWP*48.)*${liquid || name === 'ice' || name === 'checker' ? '.0003' : '.0018'},faceDirection),(1.-pud)*smoothstep(7.,2.,vd)));`)
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
      gl_FragColor.a=1.-up*max(${mirror.toFixed(2)}*(1.-roughnessFactor*.75),pud*.95); // read back by the reflection pass`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      float bl=dot(vBL.rgb,vec3(.3,.6,.1)); float eo=vBL.a*clamp(bl*1.3+.12,0.,1.);
      reflectedLight.indirectDiffuse*=eo; reflectedLight.indirectSpecular*=eo;
      float dn=min(length(vBD),1.); vec3 Lv=normalize((viewMatrix*vec4(vBD,0.)).xyz+vec3(1e-5));
      float ka=max(dot(normal,Lv),0.),kb=max(dot(nonPerturbedNormal,Lv),.22);
      reflectedLight.indirectDiffuse+=vBL.rgb*mix(1.,min(ka/kb,2.4),dn)*material.diffuseContribution;
      vec3 Hb=normalize(Lv+geometryViewDir); float se=mix(260.,5.,sqrt(roughnessFactor));
      reflectedLight.indirectSpecular+=vBL.rgb*pow(max(dot(normal,Hb),0.),se)*(se+8.)*.045*dn*(1.-roughnessFactor*.8)*material.specularColorBlended;
      ${snow ? `float gl=step(.9965,h31(floor(vWP*70.)+floor(cameraPosition*3.)*.0))*pow(max(dot(normalize(normal+vec3(h31(floor(vWP*70.)+7.)-.5,h31(floor(vWP*70.)+3.)-.5,0.)),geometryViewDir),0.),3.);
      reflectedLight.directSpecular+=gl*(vBL.rgb*3.+.25)*smoothstep(14.,2.,length(vViewPosition));` : ''}
      ${em ? `totalEmissiveRadiance+=diffuseColor.rgb*diffuseColor.rgb*tM.r*${em}*(.75+.35*n3(vWP*.8+uTime*.35));` : ''}`);
  };
  m.customProgramCacheKey = () => `lvl${name}`;
  return m;
}

const PROBE = /* glsl */`
  vec2 pu=vWP.xz/uPS; vec3 pc=texture2D(uProbe,pu).rgb; vec3 pd=texture2D(uProbeD,pu).xyz;
  #ifdef VIEWMODEL
  pc=uVM; pd=vec3(-.3,.75,.4);
  #endif
  float pe=clamp(dot(pc,vec3(.3,.6,.1))*1.5+.18,0.,1.3); reflectedLight.indirectDiffuse*=pe; reflectedLight.indirectSpecular*=pe;
  float dn=min(length(pd),1.);
  #ifdef VIEWMODEL
  vec3 Lv=normalize(pd);
  #else
  vec3 Lv=normalize((viewMatrix*vec4(pd,0.)).xyz+vec3(1e-5));
  #endif
  float wr=dot(normal,Lv)*.5+.5; reflectedLight.indirectDiffuse+=pc*mix(1.,wr*wr*2.,dn)*material.diffuseContribution;
  vec3 Hb=normalize(Lv+geometryViewDir); float se=mix(260.,5.,sqrt(roughnessFactor));
  reflectedLight.indirectSpecular+=pc*pow(max(dot(normal,Hb),0.),se)*(se+8.)*.05*dn*(1.-roughnessFactor*.8)*material.specularColorBlended;
  float rim=pow(1.-max(dot(normal,geometryViewDir),0.),3.5); reflectedLight.indirectSpecular+=pc*rim*(.35+.65*wr)*.55;`;

// Patterns, stored in aMat.w
export const P = { plain: 0, knit: 1, cookie: 2, fur: 3, snow: 4, wood: 5, candy: 6, ember: 7, stone: 8 };

export function uberMaterial({ viewmodel = false, uVM = null, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 1, side });
  m.fx = { uFlash: { value: new THREE.Vector4() }, uDis: { value: 0 }, uClipY: { value: 1e6 } };
  if (viewmodel) m.defines = { ...m.defines, VIEWMODEL: 1 };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, m.fx, uVM ? { uVM } : {});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aMat; varying vec4 vMat; varying vec3 vOP,vWP; varying vec2 vU2;`)
      .replace('#include <project_vertex>', `${WP_V} vMat=aMat; vOP=position; vU2=uv;\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec4 vMat; varying vec3 vOP,vWP; varying vec2 vU2; uniform float uTime,uDis,uClipY; uniform vec4 uFlash; uniform sampler2D uProbe,uProbeD; uniform vec2 uPS; uniform vec3 uVM;`)
      .replace('void main() {', `${NOISE}\nvoid main() {`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      int pt=int(vMat.w+.5); float bh=0.,rA=0.,eA=0.,near=smoothstep(16.,2.,length(vViewPosition));
      if(vWP.y>uClipY)discard;
      if(uDis>0.){float dz=fb3(vOP*9.)*1.07; if(dz<uDis)discard; eA=smoothstep(.07,0.,dz-uDis)*3.;}
      if(pt==0){diffuseColor.rgb*=.9+.2*n3(vOP*13.);rA=n3(vOP*30.)*.12-.06;}
      else if(pt==1){float k=sin(vOP.y*230.+sin(atan(vOP.x,vOP.z)*46.)*1.5);bh=k*.0016;diffuseColor.rgb*=.86+.1*k*near+.2*n3(vOP*6.);}
      else if(pt==2){float k=fb3(vOP*16.);diffuseColor.rgb*=.55+.95*k;bh=k*.012+n3(vOP*70.)*.002;}
      else if(pt==3){vec3 q=vOP*vec3(85.,16.,85.);float k=n3(q)+.5*n3(q*2.1);diffuseColor.rgb*=.4+.8*k;bh=k*.007;}
      else if(pt==4){float k=fb3(vOP*9.);bh=k*.03+n3(vOP*60.)*.0025;diffuseColor.rgb*=.86+.28*k;}
      else if(pt==5){float k=n3(vOP*vec3(26.,3.,26.));k=.5+.5*sin(k*13.);diffuseColor.rgb*=.66+.45*k*(.6+.6*n3(vOP*vec3(60.,8.,60.)));bh=k*.002;}
      else if(pt==6){float w=fwidth(vU2.x+vU2.y),q=abs(fract(vU2.x+vU2.y)-.5);float k=smoothstep(.25-w,.25+w,q);diffuseColor.rgb=mix(vec3(.62,.008,.016),vec3(.9,.85,.8),k)*(vColor.r>.2?1.:.5);bh=(1.-k)*.002;}
      else if(pt==7){float k=abs(fb3(vOP*5.+uTime*.05)-.47);eA=smoothstep(.05,0.,k)*2.6;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.,.2,.02),min(eA,1.));bh=-eA*.006;}
      else if(pt==8){float k=fb3(vOP*5.);diffuseColor.rgb*=.5+k;bh=k*.05;}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(vMat.y+rA,.04,1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMat.x;')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(bh!=0.)normal=normalize(mix(normal,bump(normal,bh,faceDirection),near));')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(vMat.z+eA)+uFlash.rgb*uFlash.a; diffuseColor.rgb=mix(diffuseColor.rgb,uFlash.rgb,uFlash.a*.5);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${PROBE}`);
  };
  m.customProgramCacheKey = () => 'uber' + viewmodel;
  return m;
}
export function cloneUber() { return uberMaterial(); }

export function needleMaterial(snow) {
  const m = new THREE.MeshStandardMaterial({ map: branchTexture(snow), alphaTest: 0.4, side: THREE.DoubleSide, roughness: 0.75, vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime;')
      .replace('#include <project_vertex>', `transformed.xz+=sin(uTime*1.1+position.yx*2.)*.012*length(position.xz);${WP_V}\n#include <project_vertex>`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform float uTime; uniform sampler2D uProbe,uProbeD; uniform vec2 uPS;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n${PROBE}`);
  };
  m.customProgramCacheKey = () => 'needle';
  return m;
}

// Camera-facing additive quads. kind: 0 glow, 1 flame, 2 upright light shaft
export function glowMaterial(kind) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: U.uTime },
    vertexShader: `varying vec2 vU; varying vec3 vC; varying float vS,vF; uniform float uTime;
    void main(){ vU=uv; vC=instanceColor; vec4 c=modelMatrix*instanceMatrix*vec4(0,0,0,1); vS=c.x*3.7+c.z*1.3;
      float sx=length(instanceMatrix[0].xyz),sy=length(instanceMatrix[1].xyz); vec4 v=viewMatrix*c;
      ${kind === 0 ? 'v.xy+=position.xy*vec2(sx,sy); v.z+=.25;' : 'vec3 d=cameraPosition-c.xyz; vec3 r=normalize(vec3(d.z,0.,-d.x)); v=viewMatrix*vec4(c.xyz+r*position.x*sx+vec3(0,(position.y+.5)*sy,0),1.);'}
      vF=exp(-length(v.xyz)*.03); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec2 vU; varying vec3 vC; varying float vS,vF; uniform float uTime;
    float h(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){ vec2 p=vU*2.-1.; ${kind === 0
      ? 'float r=length(p); float a=pow(max(1.-r,0.),2.6)*(.93+.07*sin(uTime*9.+vS)); gl_FragColor=vec4(vC*a*vF,1.);'
      : kind === 1
        ? `float y=vU.y; float w=n(vec2(p.x*2.5+vS,y*3.-uTime*3.2))+.5*n(vec2(p.x*6.+vS,y*7.-uTime*5.5)); float d=abs(p.x+(w-.75)*.7*y)*(1.1+y*1.4); float a=smoothstep(.75,.05,d+y*.75-.12)*smoothstep(0.,.08,y);
        float k=clamp(a*(1.5-y)+w*.25-.2,0.,1.); vec3 c=mix(vec3(.9,.09,.01),vec3(1.,.55,.1),k); c=mix(c,vec3(1.,.9,.6),smoothstep(.7,1.,k)); gl_FragColor=vec4(c*vC*a*2.4*vF,1.);`
        : 'float a=pow(max(1.-abs(p.x),0.),1.6)*smoothstep(0.,.25,vU.y)*smoothstep(1.,.6,vU.y)*(.8+.2*n(vec2(p.x*5.,uTime*.3+vS))); gl_FragColor=vec4(vC*a,1.);'} }`,
  });
}

export function skyMaterial(kind) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { uTime: U.uTime, uMoon: { value: new THREE.Vector3(0.4, 0.55, -0.6).normalize() } },
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `varying vec3 vD; uniform float uTime; uniform vec3 uMoon;
    float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n(p);p=p*2.03+7.1;a*=.5;}return s;}
    float ridge(float a,float s,float k){return fb(vec2(a*s+k,k))*.75+.25*abs(sin(a*s*1.7+k));}
    void main(){ vec3 d=normalize(vD); float an=atan(d.x,d.z),y=max(d.y,0.); vec3 c;
    ${kind === 'ember' ? `
      c=mix(vec3(.42,.07,.02),vec3(.03,.006,.012),smoothstep(0.,.55,y)); vec2 q=d.xz/(y+.14); float f=fb(q*1.3+uTime*.02),g=fb(q*2.4-uTime*.03+f*2.);
      c+=vec3(.95,.2,.04)*pow(g,3.2)*1.3*smoothstep(.75,.05,y); c*=.65+.6*f; vec3 far=vec3(.13,.018,.012);` : `
      c=mix(vec3(.055,.1,.2),vec3(.004,.009,.032),smoothstep(0.,.6,y)); vec3 sp=d*170.; vec2 g=vec2(an*70.,asin(d.y)*95.); vec2 id=floor(g); float s=h(id); vec2 o=fract(g)-.5-(vec2(h(id+3.),h(id+7.))-.5)*.6;
      c+=vec3(.8,.9,1.)*step(.93,s)*smoothstep(.13,0.,length(o*vec2(cos(asin(d.y)),1.)))*(.35+.65*sin(uTime*(1.+s*3.)+s*90.)*.5+.5)*smoothstep(.02,.25,y)*pow(h(id+1.),2.)*2.;
      vec2 q=d.xz/(y+.22); for(int k=0;k<2;k++){float fk=float(k); float w=q.y*.9+fk*1.15+fb(vec2(q.x*.8+uTime*.03,fk*9.))*1.9-1.; float cu=exp(-abs(w)*4.5); float ry=.55+.45*n(vec2(q.x*13.+uTime*.35,fk*5.)); float up=smoothstep(.06,.25,y)*smoothstep(.95,.35,y);
        c+=mix(vec3(.05,.95,.42),vec3(.5,.12,.85),clamp(fk*.65+y*.6,0.,1.))*cu*ry*up*.42;}
      float m=dot(d,uMoon); float mr=acos(clamp(m,-1.,1.)); float disk=smoothstep(.062,.058,mr); vec2 mp=vec2(an,d.y)*24.; c=mix(c,vec3(1.5,1.55,1.6)*(.62+.5*fb(mp)),disk); c+=vec3(.4,.55,.9)*(exp(-mr*7.)*.35+exp(-mr*28.)*.5);
      vec3 far=vec3(.045,.075,.14);`}
      for(int k=0;k<3;k++){float fk=float(k); float r=(.27-fk*.075)*ridge(an,2.6+fk*2.,3.+fk*11.)+.012; float e=smoothstep(.004,-.004,d.y-r); float sn=smoothstep(.35,.7,fb(vec2(an*34.,d.y*70.)+fk))*smoothstep(r*.35,r,d.y);
        c=mix(c,far*(1.-fk*.28)+${kind === 'ember' ? 'vec3(.12,.03,.01)' : 'vec3(.16,.21,.32)'}*sn*(1.-fk*.25),e);}
      gl_FragColor=vec4(c,1.); }`,
  });
}
// Small studio-like night scene for reflections: dark sky, warm and coloured bulbs.
export function makeEnv(renderer, ember) {
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(1, 16, 12);
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 v;void main(){float y=normalize(v).y;gl_FragColor=vec4(mix(${ember ? 'vec3(.5,.12,.03),vec3(.12,.02,.02)' : 'vec3(.2,.17,.2),vec3(.13,.24,.46)'},smoothstep(-.3,.7,y)),1.);}` })));
  const cs = [0xffb060, 0xff2010, 0x30ff60, 0x4090ff, 0xffd070];
  for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(cs[i % 5]).multiplyScalar(i % 5 ? 14 : 22) })), a = i * 2.4; m.position.set(Math.sin(a) * 9, ((i * 7) % 11) * 0.8 - 1, Math.cos(a) * 9); m.scale.setScalar(0.28 + (i % 3) * 0.22); s.add(m); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

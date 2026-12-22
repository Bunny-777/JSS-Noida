import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const LIN = `uniform sampler2D tDepth; uniform float uNear,uFar; uniform vec2 uTan;
float lin(vec2 u){ float d=texture2D(tDepth,u).x; return uNear*uFar/(uFar-d*(uFar-uNear)); }
vec3 pos(vec2 u){ float z=lin(u); return vec3((u*2.-1.)*uTan*z,-z); }`;
const sm = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + f, depthTest: false, depthWrite: false, toneMapped: false });
const v = (x) => ({ value: x });

/** HDR + MSAA scene target, screen-space AO, bloom, light shafts and film grade. */
export class Post {
  constructor(renderer, q) {
    this.r = renderer; this.fs = new FullScreenQuad(); this.q = q;
    const cam = this.cam = { tDepth: v(null), uNear: v(0.1), uFar: v(1000), uTan: v(new THREE.Vector2()) };
    this.ao = sm({ ...cam, uRes: v(new THREE.Vector2()), uFrame: v(0) }, LIN + `
      uniform vec2 uRes; uniform float uFrame;
      float occ(vec3 p,vec3 n,float R,float turns,float phi,int N){
        float rad=min(R*.5*uRes.y/(uTan.y*-p.z),uRes.y*.22); if(rad<1.2) return 0.;
        float s=0.,R2=R*R;
        for(int i=0;i<16;i++){ if(i>=N) break; float a=(float(i)+.5)/float(N),g=a*turns*6.2831+phi; vec3 w=pos(vUv+vec2(cos(g),sin(g))*a*rad/uRes)-p;
          float vv=dot(w,w),vn=dot(w,n)-.012-.0016*-p.z,f=max(R2-vv,0.); s+=f*f*f*max(vn/(vv+.006),0.); }
        return s*5./(R2*R2*R2*float(N));
      }
      void main(){
        vec3 p=pos(vUv); float z=-p.z; if(z>210.){ gl_FragColor=vec4(1.,z,0.,1.); return; }
        vec2 e=1./uRes; vec3 r=pos(vUv+vec2(e.x,0.))-p,l=p-pos(vUv-vec2(e.x,0.)),t=pos(vUv+vec2(0.,e.y))-p,b=p-pos(vUv-vec2(0.,e.y));
        vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
        float phi=6.2831*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float o=occ(p,n,.5,3.,phi,7)*.42+occ(p,n,2.4,5.,phi*1.7,11)*.46; o=1.-exp(-o*1.15);
        gl_FragColor=vec4(1.-min(o,.72),z,0.,1.);
      }`);
    this.blur = sm({ t: v(null), uD: v(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 uD; void main(){ vec2 c=texture2D(t,vUv).xy; float s=c.x,w=1.; for(int i=-4;i<=4;i++){ if(i==0) continue; vec2 q=texture2D(t,vUv+uD*float(i)).xy; float k=exp(-float(i*i)*.09)*max(0.,1.-abs(q.y-c.y)/(.02*c.y+.06)); s+=q.x*k; w+=k; } gl_FragColor=vec4(s/w,c.y,0.,1.); }`);
    this.down = sm({ t: v(null), e: v(new THREE.Vector2()), uFirst: v(0) }, `uniform sampler2D t; uniform vec2 e; uniform float uFirst; vec3 S(vec2 o){ vec3 c=texture2D(t,vUv+o*e).rgb; if(uFirst>.5){ c=min(c,vec3(24.)); float l=max(c.r,max(c.g,c.b)); c*=smoothstep(1.7,4.2,l)/(1.+l*.1); } return c; }
      void main(){ vec3 c=S(vec2(0.))*.25; c+=(S(vec2(-1,-1))+S(vec2(1,-1))+S(vec2(-1,1))+S(vec2(1,1)))*.125; c+=(S(vec2(-2,0))+S(vec2(2,0))+S(vec2(0,2))+S(vec2(0,-2)))*.0625; gl_FragColor=vec4(c,1.); }`);
    this.up = sm({ t: v(null), t2: v(null), e: v(new THREE.Vector2()) }, `uniform sampler2D t,t2; uniform vec2 e; void main(){ vec3 c=vec3(0.); for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) c+=texture2D(t,vUv+vec2(x,y)*e*1.2).rgb*(x==0?2.:1.)*(y==0?2.:1.)/16.; gl_FragColor=vec4(texture2D(t2,vUv).rgb+c*.85,1.); }`);
    this.shaft = sm({ tDepth: v(null), t: v(null), uP: v(new THREE.Vector2()), uA: v(1) }, `uniform sampler2D tDepth,t; uniform vec2 uP; uniform float uA; void main(){ vec2 d=(uP-vUv)/26.; float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00583)))); vec2 u=vUv+d*j; float s=0.,w=1.; for(int i=0;i<26;i++){ vec2 q=clamp(u,0.,1.); float m=step(.99999,texture2D(tDepth,q).x); vec2 a=(q-uP)*vec2(uA,1.); s+=m*w*exp(-dot(a,a)*7.); w*=.955; u+=d; } gl_FragColor=vec4(vec3(s/26.),1.); }`);
    this.out = sm({ t: v(null), tAO: v(null), tB: v(null), tS: v(null), ...cam, uE: v(1), uBl: v(0.1), uSh: v(new THREE.Color()), uAO: v(1), uRes: v(new THREE.Vector2()), uVig: v(0.3), uFade: v(0), uTime: v(0), uSat: v(1.0), uNight: v(0) }, LIN + `
      uniform sampler2D t,tAO,tB,tS; uniform float uE,uBl,uAO,uVig,uFade,uTime,uSat,uNight; uniform vec3 uSh; uniform vec2 uRes;
      vec3 aces(vec3 c){ const mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);
        c=a*(c/.6); vec3 x=c*(c+.0245786)-.000090537,y=c*(.983729*c+.4329510)+.238081; return clamp(b*(x/y),0.,1.); }
      void main(){
        vec2 px=1./uRes; vec4 c4=texture2D(t,vUv); vec3 c=c4.rgb;
        vec3 nb=texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb;
        vec3 sh=c-nb*.25; c=max(c+clamp(sh*.32,-.16*c-.01,.16*c+.01),0.);
        if(uAO>0.){ float z=lin(vUv),s=0.,w=0.; vec2 h=px*1.0; for(int i=0;i<4;i++){ vec2 o=vec2(i<2?-h.x:h.x,(i==0||i==2)?-h.y:h.y); vec2 q=texture2D(tAO,vUv+o).xy; float k=1e-3+max(0.,1.-abs(q.y-z)/(.03*z+.08)); s+=q.x*k; w+=k; }
          float a=mix(s/w,1.,smoothstep(70.,200.,z)); float L=dot(c,vec3(.3,.6,.1)); a=mix(a,1.,.42*smoothstep(.25,1.6,L*uE*2.)); c*=mix(1.,a,uAO*clamp(c4.a,0.,1.)); }
        c+=texture2D(tB,vUv).rgb*uBl; c+=uSh*texture2D(tS,vUv).r;
        c=aces(c*uE);
        float g=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(g),c,uSat);
        c=mix(c,c*c*(3.-2.*c),.16); c*=mix(vec3(.985,.995,1.02),vec3(1.012,1.,.985),smoothstep(.1,.8,g));
        vec2 q=(vUv-.5)*vec2(1.,.82); c*=1.-uVig*smoothstep(.12,.62,dot(q,q)*1.7);
        c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
        c+=(fract(sin(dot(gl_FragCoord.xy+fract(uTime)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)/255.*1.6;
        gl_FragColor=vec4(c*(1.-uFade),1.);
      }`);
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
    this.fade = 0; this.sunP = new THREE.Vector3(); this.frame = 0; this.w = this.h = 0;
  }
  /** Ask for the programs early, see warm.js. */
  warm() {
    const q = this.q, r = this.r, o = this.fs._mesh, cam = new THREE.OrthographicCamera(), rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType }); r.setRenderTarget(rt);
    for (const m of [q.ao && this.ao, q.ao && this.blur, q.bloom && this.down, q.bloom && this.up, q.shafts && this.shaft, this.out]) { if (m === this.out) r.setRenderTarget(null); if (m) { o.material = m; r.compile(o, cam); } }
  }
  setQuality(q) { this.q = q; this.w = 0; }
  size(w, h) {
    if (w === this.w && h === this.h) return; this.w = w; this.h = h;
    for (const t of this.all || []) t.dispose();
    const H = THREE.HalfFloatType, rt = (a, b, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type: H, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
    const depth = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); depth.minFilter = depth.magFilter = THREE.NearestFilter;
    this.main = rt(w, h, { depthBuffer: true, samples: this.q.msaa, depthTexture: depth });
    this.a1 = rt(w / 2, h / 2); this.a2 = rt(w / 2, h / 2); this.s1 = rt(w / 4, h / 4);
    this.dn = []; this.un = []; let a = w / 2, b = h / 2; for (let i = 0; i < 6; i++) { this.dn.push(rt(a, b)); this.un.push(rt(a, b)); a /= 2; b /= 2; }
    this.all = [this.main, this.a1, this.a2, this.s1, ...this.dn, ...this.un];
  }
  pass(m, target) { this.fs.material = m; this.r.setRenderTarget(target); this.fs.render(this.r); }
  render(scene, camera, sky, time) {
    const r = this.r, q = this.q, o = this.out.uniforms; this.frame++;
    r.setRenderTarget(this.main); r.clear(); r.render(scene, camera);
    this.calls = r.info.render.calls; this.tris = r.info.render.triangles;
    const d = this.main.depthTexture, c = this.cam; c.tDepth.value = d; c.uNear.value = camera.near; c.uFar.value = camera.far;
    const th = Math.tan(camera.fov * Math.PI / 360) / camera.zoom; c.uTan.value.set(th * camera.aspect, th);
    const auto = r.autoClear; r.autoClear = false;
    if (q.ao) {
      this.ao.uniforms.uRes.value.set(this.a1.width, this.a1.height); this.pass(this.ao, this.a1);
      const b = this.blur.uniforms; b.t.value = this.a1.texture; b.uD.value.set(1 / this.a1.width, 0); this.pass(this.blur, this.a2);
      b.t.value = this.a2.texture; b.uD.value.set(0, 1 / this.a1.height); this.pass(this.blur, this.a1);
    }
    if (q.bloom) {
      let src = this.main, u = this.down.uniforms;
      this.dn.forEach((t, i) => { u.t.value = src.texture; u.e.value.set(1 / src.width, 1 / src.height); u.uFirst.value = i ? 0 : 1; this.pass(this.down, t); src = t; });
      u = this.up.uniforms; let up = this.dn[5];
      for (let i = 4; i >= 0; i--) { u.t.value = up.texture; u.t2.value = this.dn[i].texture; u.e.value.set(1 / up.width, 1 / up.height); this.pass(this.up, this.un[i]); up = this.un[i]; }
    }
    let sh = 0;
    if (q.shafts && !this.inside) {
      const p = this.sunP.copy(sky.dir).multiplyScalar(500).add(camera.position); const f = camera.getWorldDirection(new THREE.Vector3()).dot(sky.dir);
      p.project(camera); if (f > 0.15) { sh = Math.min(1, (f - 0.15) * 1.6) * (1 - sky.night); const u = this.shaft.uniforms; u.tDepth.value = d; u.uP.value.set(p.x * 0.5 + 0.5, p.y * 0.5 + 0.5); u.uA.value = camera.aspect; this.pass(this.shaft, this.s1); }
    }
    o.t.value = this.main.texture; o.tAO.value = this.a1.texture; o.uAO.value = q.ao ? 1 : 0; o.tB.value = q.bloom ? this.un[0].texture : this.black; o.uBl.value = this.inside ? 0.05 : 0.06 + sky.night * 0.1;
    o.tS.value = sh ? this.s1.texture : this.black; o.uSh.value.copy(sky.sun.color).multiplyScalar(sh * (0.2 + sky.u.uGlow.value * 0.26)); o.uE.value = this.inside ? 0.92 : sky.exposure; o.uRes.value.set(this.w, this.h); o.uFade.value = this.fade; o.uTime.value = time; o.uNight.value = sky.night;
    this.pass(this.out, null); r.autoClear = auto;
  }
}

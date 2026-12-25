import * as THREE from 'three';
import { clamp, lerp, rad, smooth } from './util.js';
import { SunLight } from 'three/addons/lights/SunLight.js';
import { NOISE, U, setNight } from './materials.js';
import { BOUNCE } from './skyvis.js';

// Time-of-day key frames. Colours are artist-tuned; the sun path itself is the
// real one for Noida (28.61 N) in early summer, when the campus is greenest.
const K = [
  // t     zenith     horizon    sun/moon   int   cloudLit   cloudDark  expo  haze    glow
  [0.0, '#060b1f', '#111b36', '#9db4ff', 0.95, '#26304f', '#0c1226', 1.75, 0.0016, 0.15],
  [4.6, '#0a1230', '#1d2747', '#9db4ff', 0.70, '#2c3658', '#10172e', 1.65, 0.0018, 0.2],
  [5.4, '#2c4277', '#e0967c', '#ff8d55', 1.00, '#f0a58c', '#5a5578', 1.05, 0.0022, 1.2],
  [6.3, '#3f6caa', '#f3cba4', '#ffc08a', 4.00, '#ffe0c0', '#93909f', 0.88, 0.0019, 1.1],
  [7.8, '#5b93cc', '#ecdfc9', '#ffd9ae', 5.30, '#fffaf0', '#c6c6c8', 0.90, 0.0021, 0.8],
  [12.0, '#3f7fc6', '#dbe0dc', '#ffeccf', 6.20, '#ffffff', '#c0c8ce', 0.79, 0.0016, 0.55],
  [16.2, '#4a83c2', '#eaddc6', '#ffdcae', 5.50, '#fff8ec', '#bdbdc2', 0.87, 0.0019, 0.8],
  [17.7, '#3f67a4', '#f4c492', '#ffb673', 4.30, '#ffdcb4', '#92899a', 0.92, 0.0015, 1.2],
  [18.7, '#30437c', '#e98f66', '#ff7a42', 1.30, '#ff9d74', '#58496c', 0.98, 0.0019, 1.5],
  [19.4, '#141d46', '#6d5470', '#9db4ff', 0.10, '#5b4b6a', '#1d1c38', 1.45, 0.0022, 0.4],
  [20.2, '#070d24', '#141d3a', '#9db4ff', 0.90, '#283252', '#0d1328', 1.75, 0.0017, 0.15],
  [24.0, '#060b1f', '#111b36', '#9db4ff', 0.95, '#26304f', '#0c1226', 1.75, 0.0016, 0.15],
].map((k) => k.map((v) => (typeof v === 'string' ? new THREE.Color(v) : v)));

const LAT = rad(28.6143), DEC = rad(21);
export function sunAt(t, out = new THREE.Vector3()) {
  const H = rad((t - 12) * 15), sl = Math.sin(LAT), cl = Math.cos(LAT), sd = Math.sin(DEC), cd = Math.cos(DEC);
  const up = sl * sd + cl * cd * Math.cos(H), e = -cd * Math.sin(H), n = cl * sd - sl * cd * Math.cos(H);
  return out.set(e, up, -n).normalize();
}

const FRAG = /* glsl */`
varying vec3 vDir;
uniform vec3 uSun,uZen,uHor,uSunCol,uCl,uCd,uGround,uMoon; uniform float uSunI,uEnv,uNight,uTime,uCover,uGlow,uOct;
${NOISE}
float cf(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ if(float(i)>=uOct) break; s+=a*vn(p); p=mat2(1.62,1.18,-1.18,1.62)*p+3.1; a*=.5; } return s; }
void main(){
  vec3 d=normalize(vDir); float y=d.y,h=max(y,0.);
  vec3 c=mix(uHor,uZen,1.-exp(-h*3.4));
  float mu=max(dot(d,uSun),0.), low=exp(-h*4.);
  float day=1.-uNight;
  c+=uSunCol*(pow(mu,5.)*.22*low+pow(mu,40.)*.28+pow(mu,320.)*.8)*uGlow*day;
  if(uEnv<.5) c+=uSunCol*uSunI*22.*smoothstep(.99990,.99996,mu)*day;
  if(uNight>.01&&y>0.){
    vec2 sp=d.xz/(1.+y)*170.; vec2 id=floor(sp); float r=h21(id);
    vec2 f=fract(sp)-.5-(vec2(h21(id+3.),h21(id+9.))-.5)*.7;
    c+=vec3(.8,.88,1.)*step(.972,r)*smoothstep(.11,.0,length(f))*(.5+1.6*h21(id+5.))*(.7+.3*sin(uTime*2.+r*90.))*uNight*smoothstep(0.,.3,y);
    float mm=dot(d,uMoon); vec3 mt=vec3(1.,.97,.9)*smoothstep(.99962,.99972,mm); mt*=.75+.25*vn(d.xy*160.);
    if(uEnv<.5) c+=(mt*2.4+vec3(.35,.42,.6)*pow(max(mm,0.),260.)*.5)*uNight;
  }
  if(y>.012){
    vec2 p=d.xz/(y+.13)*.95+vec2(uTime*.0055,uTime*.002);
    float big=vn(p*.33+5.), n=cf(p*1.25), e=1.-uCover;
    float dens=smoothstep(e,e+.34,n+(big-.5)*.42);
    if(dens>.002){
      vec2 l=normalize(uSun.xz+vec2(1e-3))*.17;
      float n2=cf((p+l)*1.25), lit=clamp(.6+(n-n2)*2.8-dens*.18,0.,1.);
      vec3 cc=mix(uCd,uCl,lit)*(1.+.25*day); cc+=uSunCol*pow(mu,9.)*.55*(1.-dens*.75)*day*uGlow;
      c=mix(c,cc,dens*smoothstep(.012,.2,y)*.94);
    }
  }
  if(y<0.) c=mix(uHor,uGround,smoothstep(0.,uEnv>.5?-.1:-.35,y));
  if(uEnv>.5){ c=min(c,vec3(6.)); c=mix(c,vec3(dot(c,vec3(.3,.52,.18))),.42*(1.-uNight))*mix(vec3(1.05,1.,.93),vec3(1.),uNight); } // bounce light is far less blue than the sky
  gl_FragColor=vec4(c,1.);
}`;

export class Sky {
  constructor(scene, renderer, q) {
    this.scene = scene; this.q = q; this.t = 8; this.cover = 0.5;
    const u = this.u = {
      uSun: { value: new THREE.Vector3() }, uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunCol: { value: new THREE.Color() },
      uCl: { value: new THREE.Color() }, uCd: { value: new THREE.Color() }, uGround: { value: new THREE.Color() }, uMoon: { value: new THREE.Vector3(0.45, 0.62, 0.35).normalize() },
      uSunI: { value: 1 }, uNight: { value: 0 }, uTime: U.time, uCover: { value: 0.5 }, uGlow: { value: 1 }, uOct: { value: 6 },
    };
    const mk = (env) => new THREE.ShaderMaterial({
      uniforms: { ...u, uEnv: { value: env } }, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: env ? 'varying vec3 vDir; void main(){ vDir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'
        : 'varying vec3 vDir; void main(){ vDir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
      fragmentShader: FRAG,
    });
    const g = new THREE.SphereGeometry(10, 48, 32);
    this.dome = new THREE.Mesh(g, mk(0)); this.dome.frustumCulled = false; this.dome.renderOrder = 100; scene.add(this.dome);
    this.envScene = new THREE.Scene(); this.envScene.add(new THREE.Mesh(g, mk(1)));
    this.pmrem = new THREE.PMREMGenerator(renderer);
    const L = this.sun = new SunLight('#fff', 5); scene.add(L);
    this.lazyFar(renderer); this.setShadow(q.shadow, q.shadowRange);
    scene.fog = new THREE.FogExp2('#ccd', 0.0015);
    this.dir = new THREE.Vector3(); this.exposure = 1; this.night = 0; this._sd = new THREE.Vector3();
  }
  /** The far cascade is drawn with a margin and reused until the view leaves that margin; only the near one is drawn every frame. */
  lazyFar(renderer) {
    const S = this.sun.shadow, fit = S.updateMatrices.bind(S), C = S._cameras, kM = new THREE.Matrix4(), kF = new THREE.Frustum(), kC = new THREE.OrthographicCamera(), x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(); S.camera.layers.enable(1); this.fp = new THREE.Vector3(1e9, 0, 0); this.fd = new THREE.Vector3(); this.cd = new THREE.Vector3(); this.far = true; this.age = 0;
    const R = renderer.shadowMap, run = R.render.bind(R); R.render = (l, s, c) => { this.pass = true; run(l, s, c); this.pass = false; };
    S.getViewportCount = () => { if (!this.pass) return 2; const m = S.map; m.scissorTest = !this.far; m.scissor.set(0, 0, S.mapSize.x, S.mapSize.y); return this.far ? 2 : 1; };
    S.updateMatrices = (l, c) => {
      if (!c) return; fit(l, c); const f = C[1];
      if (this.far) {
        const r = f.right + this.pad, t = 2 * r / S.mapSize.x; f.matrixWorld.extractBasis(x, y, z); const a = f.position.dot(x), b = f.position.dot(y); f.position.addScaledVector(x, Math.round(a / t) * t - a).addScaledVector(y, Math.round(b / t) * t - b).addScaledVector(z, this.pad); f.left = f.bottom = -r; f.right = f.top = r; f.far += 2 * this.pad; f.updateProjectionMatrix(); f.updateMatrixWorld(); S._updateMatrix(f, S._matrices[1], S._frustums[1], S._viewports[1]);
        kM.copy(S._matrices[1]); kF.copy(S._frustums[1]); kC.copy(f);
      } else { S._matrices[1].copy(kM); S._frustums[1].copy(kF); f.copy(kC); }
    };
  }
  /** Two cascades: crisp near the viewer, softer out to `far` metres. */
  setShadow(size, far) { this.age = 1e9; this.pad = far * 0.11;
    const S = this.sun.shadow; this.sun.castShadow = size > 0; if (!size) return; if (S.map) { S.map.dispose(); S.map = null; }
    S.mapSize.set(size, size); S.camera.near = 1; S.camera.far = far; S.bias = -0.00012; S.normalBias = 0.022 + 60 / size; S.radius = 3;
  }
  setTime(t, M) {
    this.t = t = ((t % 24) + 24) % 24;
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++;
    const a = K[i], b = K[i + 1], f = clamp((t - a[0]) / (b[0] - a[0]), 0, 1), u = this.u;
    const c = (j, o) => o.copy(a[j]).lerp(b[j], f), n = (j) => lerp(a[j], b[j], f);
    c(1, u.uZen.value); c(2, u.uHor.value); c(3, u.uSunCol.value); c(5, u.uCl.value); c(6, u.uCd.value);
    const I = n(4); this.exposure = n(7); this.haze = n(8); u.uGlow.value = n(9);
    sunAt(t, this._sd); u.uSun.value.copy(this._sd);
    const el = this._sd.y; this.night = 1 - smooth(-0.13, 0.015, el); u.uNight.value = this.night;
    const useMoon = el < -0.055;
    this.dir.copy(useMoon ? u.uMoon.value : this._sd); if (this.dir.y < 0.06) { this.dir.y = 0.06; this.dir.normalize(); }
    const k = useMoon ? smooth(-0.055, -0.16, el) : smooth(-0.055, 0.05, el);
    this.sun.intensity = I * k; this.sun.color.copy(u.uSunCol.value); u.uSunI.value = I;
    const w = this.wet || 0; u.uCover.value = lerp(this.cover, 1.05, w); if (w) { const g = (q, k, m) => { const y = (q.r * 0.3 + q.g * 0.5 + q.b * 0.2) * m; q.r = lerp(q.r, y * 0.94, k); q.g = lerp(q.g, y, k); q.b = lerp(q.b, y * 1.07, k); }; g(u.uZen.value, 0.85 * w, 1.15); g(u.uHor.value, 0.85 * w, 0.62); g(u.uCl.value, 0.9 * w, 0.5); g(u.uCd.value, 0.9 * w, 0.5); this.sun.intensity *= 1 - 0.86 * w; u.uGlow.value *= 1 - w; this.haze += 0.0035 * w; }
    const s = this.sun.intensity * Math.max(this.dir.y, 0) / Math.PI;
    u.uGround.value.setRGB(0.21 * (s * this.sun.color.r + u.uZen.value.r * 0.8), 0.2 * (s * this.sun.color.g + u.uZen.value.g * 0.8), 0.14 * (s * this.sun.color.b + u.uZen.value.b * 0.8));
    this.scene.fog.color.copy(u.uHor.value).lerp(u.uZen.value, 0.12); this.scene.fog.density = this.haze;
    U.sunDir.value.copy(this.dir); U.day.value = clamp(this.sun.intensity / 2.6, 0, 1); U.sunCol.value.copy(this.sun.color).multiplyScalar(this.sun.intensity / Math.PI);
    { const s = this.sun.intensity * (0.35 + 0.65 * Math.max(this.dir.y, 0)) * (1 - this.night * 0.7) * 0.36; BOUNCE[0] = s * this.sun.color.r * 0.62; BOUNCE[1] = s * this.sun.color.g * 0.47; BOUNCE[2] = s * this.sun.color.b * 0.37; }
    if (M) setNight(M, smooth(0.35, 0.95, this.night));
    this.envDirty = true;
  }
  refreshEnv() {
    const old = this.rt; this.rt = this.pmrem.fromScene(this.envScene, 0, 0.1, 100); this.scene.environment = this.rt.texture;
    this.scene.environmentIntensity = 1.74 + this.night * 1.7; if (old) old.dispose(); this.envDirty = false;
  }
  follow(cam) {
    this.sun.position.copy(this.dir).multiplyScalar(100); this.sun.updateMatrixWorld(); const S = this.sun.shadow, d = cam.getWorldDirection(this.cd), m = this.fp.distanceTo(cam.position) + this.fd.distanceTo(d) * S.camera.far * 0.7 + Math.abs((this.ff || 0) - cam.fov) * 2;
    this.far = !S.map || ++this.age > 9 || m > this.pad * 0.85; if (this.far) { this.age = 0; this.fp.copy(cam.position); this.fd.copy(d); this.ff = cam.fov; }
  }
}

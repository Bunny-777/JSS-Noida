import * as THREE from 'three';
import { CELL, E0, N0, NX, NY, NZ, LOG } from './skygrid.js';

// How much of the sky each spot of the campus can see. Worked out once while loading, from the heights of buildings and
// tree crowns, and kept in a small 3D picture that every material reads: courtyards, wall feet and the ground under trees
// get soft shade, and the light missing from above comes back warm from the walls.

const data = new Uint8Array(NX * NY * NZ * 4).fill(255); for (let i = 0; i < data.length; i += 4) { data[i + 1] = data[i + 2] = 128; data[i + 3] = 0; }
export const skyTex = new THREE.Data3DTexture(data, NX, NY, NZ); skyTex.format = THREE.RGBAFormat; skyTex.type = THREE.UnsignedByteType; skyTex.minFilter = skyTex.magFilter = THREE.LinearFilter; skyTex.wrapS = skyTex.wrapT = skyTex.wrapR = THREE.ClampToEdgeWrapping; skyTex.unpackAlignment = 1; skyTex.needsUpdate = true; skyTex.clone = () => skyTex; // one picture for all materials

export const BOUNCE = new Float32Array([0, 0, 0]); // light that comes back from sunlit walls and paving, set by sky.js
{
  const C = THREE.ShaderChunk; for (const k of ['standard', 'physical']) { const u = THREE.ShaderLib[k].uniforms; u.uSkyV = { value: skyTex }; u.uBounce = { value: BOUNCE }; }
  C.lights_physical_pars_fragment = `uniform mediump sampler3D uSkyV; uniform vec3 uBounce;
vec2 skyVis_(vec3 vp,vec3 n){ vec3 w=(-vp)*mat3(viewMatrix)+cameraPosition, m=n*mat3(viewMatrix), q=w+m*vec3(1.1,.3,1.1); if(w.y<-6.) return vec2(1.,0.);
  vec3 u=vec3((q.x-(${E0.toFixed(1)}))/${(NX * CELL).toFixed(1)},(-q.z-(${N0.toFixed(1)}))/${(NY * CELL).toFixed(1)},(log2(1.+max(q.y,0.)/3.)/${LOG.toFixed(2)}*${(NZ - 1).toFixed(1)}+.5)/${NZ.toFixed(1)}); vec4 t=texture(uSkyV,u);
  float v=t.x+.785*dot((t.yz-.502)*2.,vec2(m.x,-m.z)); vec2 e=smoothstep(vec2(0.),vec2(.02),min(u.xy,1.-u.xy)); return vec2(mix(1.,clamp(v,.04,1.),e.x*e.y),t.w); }
` + C.lights_physical_pars_fragment;
  C.aomap_fragment = `#ifdef STANDARD
  { vec2 k_=skyVis_(vViewPosition,normal); float v_=k_.x;
  #ifdef LEAFY
    v_=mix(1.,v_,.45);
  #endif
    reflectedLight.indirectDiffuse*=v_; reflectedLight.indirectSpecular*=mix(.25,1.,v_); reflectedLight.indirectDiffuse+=uBounce*(.35+.65*k_.y)*(1.-.45*v_)*material.diffuseContribution; }
  #endif
` + C.aomap_fragment;
}

/** masses: upright prisms {ring, y0, y1}; trees: {sp, e, n, h, s}. The sums run on a thread of their own; the picture is filled in when they are done. */
export function bakeSky(masses, trees) {
  const w = new Worker(new URL('./skybake.js', import.meta.url), { type: 'module' });
  w.onmessage = (e) => { data.set(e.data); skyTex.needsUpdate = true; w.terminate(); }; w.onerror = () => w.terminate();
  w.postMessage({ masses: masses.map((m) => ({ ring: m.ring.map((p) => [p[0], p[1]]), y0: m.y0, y1: m.y1 })), trees: trees.map((t) => ({ sp: t.sp, e: t.e, n: t.n, h: t.h, s: t.s })) });
}

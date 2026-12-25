import * as THREE from 'three';
import './skyvis.js';

// Shared uniforms: updated once per frame by main.js.
export const U = {
  time: { value: 0 }, wind: { value: 1 }, sunDir: { value: new THREE.Vector3(0, 1, 0) }, day: { value: 1 }, sunCol: { value: new THREE.Color(1, 1, 1) },
  night: { value: 0 }, eye: { value: new THREE.Vector3() },
};

export const NOISE = /* glsl */`
float h21(vec2 p){ p=fract(p*vec2(123.34,345.45)); p+=dot(p,p+34.345); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return vn(p)*.55+vn(p*2.13+7.1)*.29+vn(p*4.41+3.7)*.16; }`;

// Aerial perspective: linear-exponential haze that starts a little way out.
THREE.ShaderChunk.fog_fragment = /* glsl */`
#ifdef USE_FOG
  float fogFactor = 1.0 - exp(-fogDensity * max(vFogDepth - 18.0, 0.0));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor * 0.94);
#endif`;

// Shadow filtering: a fixed 5x5 tent from nine bilinear taps instead of three's per-pixel noise, and a wider normal offset in the far cascade.
{
  const C = THREE.ShaderChunk, k = 'shadowmap_pars_fragment', a = C[k].indexOf('vec2 texelSize = vec2( 1.0 ) / shadowMapSize;'), z = C[k].indexOf(') * 0.2;', a);
  if (a > 0 && z > 0) C[k] = C[k].slice(0, a) + `vec2 sz_=vec2(textureSize(shadowMap,0)), uv_=shadowCoord.xy*sz_, b_=floor(uv_+.5), f_=uv_+.5-b_; b_=(b_-.5)/sz_;
    vec3 wx=vec3(4.-3.*f_.x,7.,1.+3.*f_.x), wy=vec3(4.-3.*f_.y,7.,1.+3.*f_.y), ox=vec3((3.-2.*f_.x)/wx.x-2.,(3.+f_.x)/7.,f_.x/wx.z+2.)/sz_.x, oy=vec3((3.-2.*f_.y)/wy.x-2.,(3.+f_.y)/7.,f_.y/wy.z+2.)/sz_.y; float s_=0.;
    #define TP(i,j) s_+=wx[i]*wy[j]*texture(shadowMap,vec3(b_+vec2(ox[i],oy[j]),shadowCoord.z));
    TP(0,0) TP(1,0) TP(2,0) TP(0,1) TP(1,1) TP(2,1) TP(0,2) TP(1,2) TP(2,2)
    shadow=s_/144.;` + C[k].slice(z + 8);
  C[k] = C[k].replace('sunShadowMatrix[ cascadeOffset + i ] * shadowWorldPosition', 'sunShadowMatrix[ cascadeOffset + i ] * vec4( vSunShadowWorldPosition.xyz + vSunShadowWorldNormal * sunLightShadow.shadowNormalBias * ( i == 0 ? 1.0 : 3.4 ), 1.0 )');
}

// Night lamps: the nearest few are shared by every standard material through one array, so
// there is no cost by day and no shader rebuild at dusk. xyz = view-space position, w = strength.
export const LAMPS = 10;
export const lampPos = new Float32Array(LAMPS * 4), lampCol = new Float32Array([1, 0.72, 0.42]);
{
  const u = THREE.ShaderLib.standard.uniforms, C = THREE.ShaderChunk; u.uLamp = { value: lampPos }; u.uLampC = { value: lampCol }; THREE.ShaderLib.physical.uniforms.uLamp = u.uLamp; THREE.ShaderLib.physical.uniforms.uLampC = u.uLampC;
  C.lights_physical_pars_fragment = `uniform vec4 uLamp[${LAMPS}]; uniform vec3 uLampC;\n` + C.lights_physical_pars_fragment;
  C.lights_fragment_begin += `
  #ifdef STANDARD
  if(uLamp[0].w>0.){ vec3 ls_=vec3(0.); for(int i=0;i<${LAMPS};i++){ vec4 q_=uLamp[i]; if(q_.w<=0.) continue; vec3 l_=q_.xyz-geometryPosition; float d_=dot(l_,l_); if(d_>784.) continue; float f_=1.-d_/784.; ls_+=max(dot(geometryNormal,l_)*inversesqrt(d_)*.76+.24,0.)*q_.w*f_*f_/(d_*.42+2.6); } reflectedLight.directDiffuse+=ls_*uLampC*material.diffuseContribution; }
  #endif`;
}

/** Adds world-position based weathering so large tiled surfaces never look stamped. */
export function weather(mat, code, key) {
  mat.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;')
      .replace('#include <fog_vertex>', '#include <fog_vertex>\n{ vec4 q_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q_=instanceMatrix*q_;\n#endif\n vWp=(modelMatrix*q_).xyz; }');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;\n' + NOISE)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
  };
  mat.customProgramCacheKey = () => 'w' + key;
  return mat;
}

const STUCCO = /* glsl */`{ float hz=vWp.x*.83+vWp.z*.61, a=fb(vec2(hz*.4,vWp.y*.45)), s=fb(vec2(hz*2.7,vWp.y*.42+5.)); diffuseColor.rgb*=1.+(a-.5)*.09; diffuseColor.rgb*=mix(vec3(1.),vec3(.9,.86,.83),smoothstep(.52,.9,s)*.55); }`;
const WALL = /* glsl */`{
  float hz=vWp.x*.83+vWp.z*.61;
  float a=fb(vec2(hz*.13,vWp.y*.16)), b=vn(vec2(hz*2.1,vWp.y*.17+3.)), c=vn(vec2(hz*7.,vWp.y*.5));
  diffuseColor.rgb*=1.+(a-.5)*.13;
  diffuseColor.rgb*=mix(vec3(1.),vec3(.88,.85,.82),smoothstep(.6,.97,b)*(.45+.55*c)*.8);
  if(vWp.y>-1.) diffuseColor.rgb*=mix(.87,1.,smoothstep(0.,.9+a*.7,vWp.y));
}`;
const FLOOR = /* glsl */`{
  float a=fb(vWp.xz*.09), b=fb(vWp.xz*.7+9.);
  diffuseColor.rgb*=1.+(a-.5)*.2; diffuseColor.rgb*=1.-.1*smoothstep(.6,.85,b);
}`;
const ROAD = /* glsl */`{
  float a=fb(vWp.xz*.07), b=fb(vWp.xz*.45+4.);
  diffuseColor.rgb*=1.+(a-.5)*.2; diffuseColor.rgb*=1.-.07*smoothstep(.55,.8,b); diffuseColor.rgb*=vec3(1.,.995,.985);
}`;

export function makeMaterials(T) {
  const M = {};
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, ...o });
  const ns = (k) => new THREE.Vector2(k, k);

  M.panel = weather(std({ map: T.panel, normalMap: T.panelN, normalScale: ns(0.8), roughness: 0.93 }), WALL, 'wall');
  M.plaster = weather(std({ map: T.plaster, normalMap: T.plasterN, normalScale: ns(0.6), roughness: 0.93 }), WALL, 'wall');
  M.paint = std({ roughness: 0.55 });
  M.stucco = weather(std({ normalMap: T.plasterN, normalScale: ns(0.14), roughness: 0.84 }), STUCCO, 'stucco'); // the temple's smooth painted finish
  M.matte = std({ roughness: 0.95 });
  M.metal = std({ roughness: 0.38, metalness: 0.75 });
  M.gold = std({ roughness: 0.3, metalness: 0.8, emissive: '#a8640f', emissiveIntensity: 0 });
  M.rib = weather(std({ normalMap: T.ribN, roughness: 0.5, metalness: 0.25 }), FLOOR, 'floor');
  M.roof = weather(std({ map: T.roof, normalMap: T.roofN, normalScale: ns(0.8), roughness: 0.96 }), FLOOR, 'floor');
  M.marble = weather(std({ map: T.marble, roughness: 0.45, envMapIntensity: 0.6 }), FLOOR, 'floor');
  M.stone = weather(std({ map: T.stone, normalMap: T.stoneN, normalScale: ns(1.2) }), WALL, 'wall');
  M.asphalt = weather(std({ map: T.asphalt, normalMap: T.asphaltN, normalScale: ns(0.7), roughness: 0.88 }), ROAD, 'road');
  M.zig = weather(std({ map: T.zig, normalMap: T.zigN }), FLOOR, 'floor');
  M.zigRed = weather(std({ map: T.zigRed, normalMap: T.zigN }), FLOOR, 'floor');
  M.tileRed = weather(std({ map: T.tileRed, normalMap: T.tileRedN, normalScale: ns(0.8), roughness: 0.7 }), FLOOR, 'floor');
  M.hex = weather(std({ map: T.hex, normalMap: T.hexN }), FLOOR, 'floor');
  M.concrete = weather(std({ map: T.plaster, normalMap: T.plasterN, normalScale: ns(0.7) }), FLOOR, 'floor');
  M.mark = std({ roughness: 0.8, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6 }); M.mark.userData.noCast = true;
  M.hedge = weather(std({ map: T.hedge, bumpMap: T.hedge, bumpScale: 2.2, roughness: 0.85 }), FLOOR, 'floor');
  M.wood = std({ map: T.wood, roughness: 0.42 });
  M.tile = std({ map: T.tile, roughness: 0.16 });
  M.floor = std({ map: T.tile, roughness: 0.42, envMapIntensity: 0.3 });
  M.jali = std({ map: T.jali, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  M.mesh = std({ map: T.mesh, alphaTest: 0.32, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2 });
  M.rails = std({ map: T.rails, alphaTest: 0.35, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.2 });
  M.net = std({ map: T.mesh, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }); M.net.opacity = 0.7; M.net.userData.noCast = true;
  M.tarp = std({ side: THREE.DoubleSide, roughness: 0.7 });

  M.stain = new THREE.MeshLambertMaterial({ map: T.stain, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); M.stain.userData.noCast = true;

  // Glazing: opaque and cheap, but reflective; a share of rooms light up at night.
  const glass = (o) => new THREE.MeshStandardMaterial({ map: T.pane, vertexColors: true, roughness: 0.07, metalness: 0.0, envMapIntensity: 1.5, emissive: '#ffc983', emissiveIntensity: 0, emissiveMap: T.pane, ...o });
  M.glass = glass({}); M.glassLit = glass({}); M.curtain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.05, metalness: 0.85, envMapIntensity: 1.35, color: '#c5d6de', emissive: '#ffd9a0', emissiveIntensity: 0 });
  M.lamp = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, emissive: '#ffdca0', emissiveIntensity: 0 }); M.lamp.userData.noCast = true;
  M.tube = new THREE.MeshBasicMaterial({ vertexColors: true }); M.tube.color.setScalar(3.2); M.tube.userData.noCast = true;
  M.water = std({ roughness: 0.04, metalness: 0.1 }); M.water.userData.noCast = true;
  M.car = std({ roughness: 0.22, metalness: 0.2, envMapIntensity: 1.15 }); M.dark = std({ roughness: 0.07, metalness: 0.45, envMapIntensity: 1.5 }); M.cloth = std({ roughness: 0.86, side: THREE.DoubleSide });
  M.solar = std({ roughness: 0.18, metalness: 0.55, envMapIntensity: 1.2 });
  // where two materials share a plane, the earlier one in this list always wins; without this they flicker at a distance
  ['paint', 'stucco', 'plaster', 'panel', 'marble', 'tileRed', 'hex', 'zig', 'zigRed', 'concrete', 'floor', 'roof'].forEach((k, i) => { if (i) Object.assign(M[k], { polygonOffset: true, polygonOffsetFactor: 0.03 * i, polygonOffsetUnits: i }); });
  return M;
}

export function makeSignMaterials(M, tex) {
  M.sign = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  M.letters = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.45, metalness: 0.15, alphaTest: 0.45, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
  M.signLit = new THREE.MeshStandardMaterial({ map: tex, vertexColors: true, roughness: 0.5, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.15 });
  for (const k of ['sign', 'letters', 'signLit']) M[k].userData.noCast = true;
}

/** Thin cut-outs: with MSAA use coverage so bars and leaves thin out softly in the distance. */
export function setCutouts(M, msaa) {
  for (const k of ['mesh', 'jali', 'rails', 'letters', 'leaf', 'leafFar', 'hedgeLeaf']) { const m = M[k]; if (!m) continue; m.userData.at ??= m.alphaTest; m.alphaToCoverage = msaa > 0; m.alphaTest = msaa > 0 ? (k === 'rails' || k === 'mesh' ? 0 : m.userData.at * 0.7) : m.userData.at; m.needsUpdate = true; }
}

/** Night-time response of windows, lamps and backlit boards. */
export function setNight(M, k) {
  U.night.value = k;
  M.glassLit.emissiveIntensity = k * 3.2; M.glass.emissiveIntensity = 0; if (M.winLit) M.winLit.emissiveIntensity = k * 2.6; M.curtain.emissiveIntensity = k * 0.22; M.gold.emissiveIntensity = k * 0.3;
  for (let i = 0; i < 5; i++) if (M['city' + i]) M['city' + i].emissiveIntensity = k * 0.9; M.lamp.emissiveIntensity = k * 9; if (M.signLit) M.signLit.emissiveIntensity = 0.12 + k * 1.1;
}

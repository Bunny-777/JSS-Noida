import { WindowAtlas, makeWindowMaterials } from '../engine/windows.js';
import { SignAtlas } from '../engine/textures.js';
import { makeSignMaterials } from '../engine/materials.js';
import { ab1 } from './buildings/ab1.js';
import { ab2 } from './buildings/ab2.js';
import { ab3 } from './buildings/ab3.js';
import { ab5 } from './buildings/ab5.js';
import { boysHostel, girlsHostel, residential } from './buildings/hostels.js';
import { mph, workshop, ab4, amenities } from './buildings/hall.js';
import { temple } from './buildings/temple.js';
import { gate1, boundary, smallGates, signs } from './buildings/gates.js';
import { services, sports } from './buildings/services.js';
import { library } from './buildings/library.js';
import { casters } from '../engine/lod.js';

/** Shared context: atlases plus lists the props/plants modules fill in afterwards. */
export function makeContext(M, T) {
  const atlas = new SignAtlas(4096), W = new WindowAtlas(), mc = document.createElement('canvas').getContext('2d');
  return {
    M, T, W, atlas, kits: [], plants: [], lamps: [], pivots: [], masses: [], decks: [],
    sign: (key, w, h, draw) => atlas.add(key, w, h, draw),
    measure: (text, font, track = 0) => { mc.font = font; return mc.measureText(text).width + track * [...text].length; },
  };
}
export const BUILDERS = { ab1, ab2, ab3, ab4, ab5, boysHostel, girlsHostel, residential, mph, workshop, amenities, temple, gate1, boundary, smallGates, signs, services, sports, library };
/** Upload everything. Kits with a pivot (gate leaves) keep their own transform. */
export function finish(X, aniso) {
  makeWindowMaterials(X.M, X.W, aniso); makeSignMaterials(X.M, X.atlas.texture());
  return X.kits.map((k) => { const g = k.b.build(X.M); g.userData.interior = !!k.interior; if (k.pivot) { g.position.set(...k.pivot.p); g.rotation.y = k.pivot.shut; X.pivots.push({ g, ...k.pivot }); } else if (!k.interior) g.add(...casters(g)); return g; });
}

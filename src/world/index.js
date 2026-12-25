import * as THREE from 'three';
import { makeTextures, setAniso } from '../engine/textures.js';
import { makeMaterials, setCutouts } from '../engine/materials.js';
import { bakeSky } from '../engine/skyvis.js';
import { Sky } from '../engine/sky.js';
import { Warm } from '../engine/warm.js';
import { Collision } from '../play/physics.js';
import { Solids } from '../play/solids.js';
import { nextFrame } from '../engine/util.js';
import { buildGround } from './ground.js';
import { makeContext, BUILDERS, finish } from './campus.js';
import { buildCity } from './city.js';
import { makeLeafMaterial } from './flora.js';
import { scatter, Forest, buildHedges, Grass } from './plants.js';
import { buildProps } from './props.js';
import { People, birds } from './people.js';
import { Cars } from './cars.js';
import { lightPools } from './extras.js';
import { Detail } from '../engine/lod.js';

const TRUNK = { pilkhan: 0.36, neem: 0.26, gulmohar: 0.27, young: 0.12, ashoka: 0.2, champa: 0.16, palm: 0.28, sago: 0.3, araucaria: 0.2, banana: 0.45, bamboo: 0.7, ball: 0.3, cloud: 0.3, shrub: 0.35, bloom: 0.3 };
const LABEL = { ab1: 'Building Academic Block I', ab2: 'Building Academic Block II', ab3: 'Building Academic Block III', ab4: 'Building Academic Block IV', ab5: 'Raising Hawa Mahal', boysHostel: 'Building the hostels', residential: 'Building the staff quarters', mph: 'Building the cafeteria and hall', temple: 'Carving the temple', gate1: 'Hanging the main gate', signs: 'Painting the signboards', sports: 'Marking the sports ground', library: 'Shelving the library' };

/** Builds the whole campus. `step(message, fraction)` is awaited so the loader can repaint. */
export async function buildWorld(renderer, q, step) {
  const W = { outdoor: [], indoor: [] }, scene = W.scene = new THREE.Scene(), out = (o) => { scene.add(o); W.outdoor.push(o); return o; };
  W.camera = new THREE.PerspectiveCamera(62, 1, 0.12, 2400);
  await step('Mixing paint and plaster', 0.03); setAniso(q.low ? 4 : 16); const T = W.T = makeTextures(); await nextFrame(); const M = W.M = makeMaterials(T);
  await step('Waiting for the letters', 0.16); await Promise.race([Promise.all([['700 40px Mukta', 'अA'], ['500 40px Mukta', 'अA'], ['400 40px "Rozha One"', 'Aअ']].map(([f, t]) => document.fonts.load(f, t))), new Promise((r) => setTimeout(r, 6000))]);
  const sky = W.sky = new Sky(scene, renderer, { shadow: q.shadow, shadowRange: q.range }); W.outdoor.push(sky.dome);
  const warm = new Warm(renderer, scene, W.camera, q.msaa); setCutouts(M, q.msaa); warm.sky(sky); warm.materials(M);
  await step('Laying the roads', 0.2); const ground = W.ground = buildGround(M, T, q); out(ground.group); warm.add(ground.group);
  const X = W.X = makeContext(M, T), keys = Object.keys(BUILDERS); for (let i = 0; i < keys.length; i++) { const k = keys[i]; if (LABEL[k]) await step(LABEL[k], 0.24 + 0.3 * i / keys.length); BUILDERS[k](X); }
  await step('Hanging the signs', 0.56); const kits = finish(X, q.low ? 4 : 16); for (const g of kits) { scene.add(g); (g.userData.interior ? W.indoor : W.outdoor).push(g); } setCutouts(M, q.msaa); for (const g of kits) warm.add(g); W.detail = new Detail(kits.filter((g) => !g.userData.interior));
  await step('Filling in Sector 62', 0.62); const city = W.city = buildCity(M, T, q); out(city.group); warm.add(city.group);
  await step('Planting the trees', 0.66); makeLeafMaterial(M, q); setCutouts(M, q.msaa); const trees = W.trees = scatter(city).filter((t) => t.e > -30 || t.e < -33 || Math.abs(t.n + 66.4) > 2); // keeps the open stage clear
  for (const p of X.plants) trees.push({ sp: p.k & 1 ? 'potB' : 'potA', e: p.x, n: -p.z, h: p.y, s: p.s, rot: 40, v: 0 });
  await nextFrame(); W.forest = new Forest(M, trees); out(W.forest.group); warm.add(W.forest.group); await step('Clipping the hedges', 0.76); W.hedges = buildHedges(M); out(W.hedges.group);
  W.pot = new Forest(M, (X.libPlants || []).map((p, i) => ({ sp: i & 1 ? 'potB' : 'potA', e: p.e, n: p.n, h: p.h, s: 1.1, rot: i * 70, v: 0 }))); scene.add(W.pot.group); W.indoor.push(W.pot.group);
  W.grass = [new Grass(T, Math.max(1, q.grass[0]), 22, 1), new Grass(T, Math.max(1, q.grass[1]), 64, 1.35)]; for (const g of W.grass) warm.add(out(g.mesh));
  await step('Parking the scooters', 0.82); W.cars = new Cars(); W.props = buildProps(M, X, trees, W.cars); out(W.props.group); warm.add(W.props.group); out(W.cars.group); await Promise.all([W.cars.load(q.low), W.props.street.load]); warm.add(W.cars.group);
  await step('Calling the students', 0.86); W.people = new People(X); scene.add(W.people.group); await W.people.crew.load(q.low); warm.add(W.people.group); W.birds = out(birds(18)); W.pools = out(lightPools(X.lamps)); warm.add(W.birds); warm.add(W.pools);
  await step('Opening the paths', 0.9); const col = W.col = new Collision(); for (const b of ground.colliders) col.add(b); for (const k of X.kits) if (!k.pivot) col.add(k.b); col.add(W.hedges.collider); for (const [b, m] of W.props.cols) col.add(b, m);
  for (const t of trees) if (!t.out && TRUNK[t.sp]) col.post(t.e, -t.n, TRUNK[t.sp] * Math.min(1.15, t.s), t.h - 0.2, t.h + (t.sp === 'shrub' || t.sp === 'bloom' ? 0.6 : 3)); col.build(); col.solids = new Solids([...X.masses, ...city.solid], X.decks); await nextFrame(); bakeSky([...X.masses, ...city.solid], trees);
  const floor = (e, n) => { const h = col.height(e, -n, 1.4); return h > 0.9 ? 0.1 : h; }; W.cars.settle(col); W.people.settle(col, floor, W.cars); W.people.ground(floor);
  // soft indoor bounce light for the library
  { const s = new THREE.Scene(), c = [0.86, 0.78, 0.66], f = (r, g, b, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r * k, g * k, b * k), side: THREE.BackSide }); s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 7, 20), [f(...c, 0.62), f(...c, 0.62), f(1, 0.97, 0.9, 1.5), f(0.7, 0.55, 0.42, 0.4), f(...c, 0.62), f(...c, 0.62)])); W.roomEnv = sky.pmrem.fromScene(s, 0.05, 0.1, 100).texture; }
  return W;
}

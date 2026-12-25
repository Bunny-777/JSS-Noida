import { DO } from '../world/pose.js';
import { PAINTS } from '../world/cars.js';
import { TAPRI, PAAN, MOMO, PARTY } from '../world/street.js';
import { track } from './life.js';

/** The lane outside the gate: people at the stalls, autos looking for passengers, and boys who dance beside their Thar. */
export function lane(L) {
  const cars = L.cars, r = L.r, stand = (v) => { v.h = Math.min(0.5, L.col.height(v.e, -v.n, 1.4)); return v; };
  const put = (e, n, deg, o = {}) => { const p = L.person({ ...o }); L.show(p, e, n, deg); p.pose = o.pose || 0; if (o.h !== undefined) p.h = o.h; p.turn = o.turn ?? 0; p.bag = o.bag ?? 0; return p; };
  // tea: the owner behind the counter, regulars on the benches and round it
  const [te, tn] = TAPRI, owner = put(te - 0.15, tn - 0.45, 0, { who: 'm4', girl: 0 }); for (const [x, z, d, o] of [[-1.55, 2.8, 180, { girl: 0, pose: DO.sit, h: 0.1 }], [-0.8, 2.8, 184, { girl: 0, pose: DO.sit, h: 0.1 }], [0.75, 2.85, 174, { girl: 1, pose: DO.sit, h: 0.1 }], [1.5, 2.8, 186, { girl: 0, pose: DO.sit, h: 0.1 }], [0.2, 1.5, 190, { girl: 0, pose: DO.eat, bag: 1 }], [2.5, 1.7, 235, { girl: 0, pose: DO.eat }], [2.7, 2.75, 60 + 90, { girl: 1, pose: DO.talk, bag: 1 }]]) put(te + z, tn + x, d, o);
  // paan and momos
  put(PAAN[0] - 0.12, PAAN[1] - 0.1, 0, { who: 'm2', girl: 0, pose: DO.sit, h: 0.6 }); put(PAAN[0] + 1.65, PAAN[1] + 0.35, 185, { girl: 0, pose: DO.phone, bag: 1 }); put(PAAN[0] + 1.9, PAAN[1] - 0.6, 170, { girl: 0, pose: DO.lean });
  const [me, mn] = MOMO; put(me - 1.05, mn + 0.1, 0, { who: 'm3', girl: 0 }); for (const [e, n, d, g, k] of [[1.35, -0.45, 178, 1, DO.eat], [1.3, 0.4, 192, 1, DO.laugh], [1.9, 1.25, 215, 0, DO.eat]]) put(me + e, mn + n, d, { girl: g, pose: k, bag: 1 });
  // the Thar: doors shut, music up, friends round it. It counts as busy, so its stereo plays and nobody drives it away.
  const [pe, pn] = PARTY, thar = stand(cars.add({ k: 'thar', e: pe - 0.9, n: pn - 0.4, deg: 68, col: '#16171a' })); thar.busy = 1; thar.no = 0; for (const [e, n, k] of [[1.75, 0.9, DO.dance], [2.5, -0.5, DO.dance], [1.7, 2.6, DO.dance], [3.35, 1.0, DO.cheer], [3.0, 2.5, DO.dance], [2.15, -1.9, DO.clap]]) { const p = put(pe + e, pn + n, Math.atan2(0.9 - n, 2.2 - e) * 57.3 + (r() - 0.5) * 30, { girl: 0, pose: k }); p.party = 1; }
  // bikes on their stands, autos in a row
  for (const [e, n, d] of [[106.4, -89.3, 20], [106.5, -82.6, -12], [107.2, -124.4, 160]]) stand(cars.add({ k: 'bullet', e, n, deg: d, lean: -0.15, col: r.pick(PAINTS.bullet) })); for (const n of [-86.0, -82.4]) stand(cars.add({ k: 'auto', e: 109.2, n, deg: 88 + r() * 4 })); put(107.75, -84.2, 200, { who: 'm2', girl: 0, pose: DO.phone });
  // two more autos ply the road
  const T = track([[112.4, -245], [112.6, -102], [113.2, -50], [114.0, -8], [118.2, 6], [128, 15]], 6);
  for (const [s, vm] of [[60, 7.4], [190, 6.8]]) { const v = cars.add({ k: 'auto', e: 112, n: -245 + s, deg: 90 }); v.busy = 1; const p = (v.rider = L.person({ who: 'm3', girl: 0 })); p.pose = DO.ride; p.rider = 1; p.off_ = 0; L.start((function* () { let q = s; for (;;) { yield* L.drive(v, T, q, T.L - 2, vm); q = 2; } })()); }
  return { owner, thar };
}

// The grid of the sky picture, shared by skyvis.js and its worker: 1.5 m cells, five heights that lie closer together near the ground.
export const CELL = 1.5, E0 = -141, N0 = -330, NX = 188, NY = 480, NZ = 5, LOG = 3.06;
export const H = (k) => 3 * (2 ** (k / (NZ - 1) * LOG) - 1);

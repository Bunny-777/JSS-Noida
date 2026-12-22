import * as THREE from 'three';
import { rng } from './util.js';

// Window atlas: every sash type seen on campus, painted once with matching
// roughness (glass vs. frame) and emissive (lit rooms) channels.
const N = 2048, C = 256;

export class WindowAtlas {
  constructor() {
    const mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c.getContext('2d'); };
    this.c = mk(); this.r = mk(); this.e = mk(); this.cells = {}; this.nx = 0; this.ny = 0; this.rh = 0;
    this.r.fillStyle = 'rgb(0,150,0)'; this.r.fillRect(0, 0, N, N); this.e.fillStyle = '#000'; this.e.fillRect(0, 0, N, N); this.c.fillStyle = '#555'; this.c.fillRect(0, 0, N, N);
    this.rnd = rng(1312); this.paint();
  }
  cell(name, w, h, fn) {
    if (this.nx + w > N) { this.nx = 0; this.ny += this.rh; this.rh = 0; }
    const x = this.nx, y = this.ny; this.nx += w; this.rh = Math.max(this.rh, h); if (y + h > N) console.warn('window atlas full', name);
    for (const g of [this.c, this.r, this.e]) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); }
    fn(w, h); for (const g of [this.c, this.r, this.e]) g.restore();
    const p = 1.5; (this.cells[name] ||= []).push([(x + p) / N, 1 - (y + h - p) / N, (x + w - p) / N, 1 - (y + p) / N]);
  }
  uv(name, i, flip) { const L = this.cells[name]; if (!L) { console.warn('no window cell', name); return [0, 0, 1, 0, 1, 1, 0, 1]; } let [a, b, c, d] = L[i % L.length]; if (flip) [a, c] = [c, a]; return [a, b, c, b, c, d, a, d]; }
  // -- painting helpers ------------------------------------------------------------
  fill(x, y, w, h, col, rough = 0.6, metal = 0) { this.c.fillStyle = col; this.c.fillRect(x, y, w, h); this.r.fillStyle = `rgb(0,${Math.round(rough * 255)},${Math.round(metal * 255)})`; this.r.fillRect(x, y, w, h); this.e.fillStyle = '#000'; this.e.fillRect(x, y, w, h); }
  /** Glass with a room behind it. kind: dark | sky | curtain | blind | room */
  glass(x, y, w, h, kind = 'dark', tint = '#c9b894') {
    const g = this.c, r = this.rnd; this.fill(x, y, w, h, '#1b2327', 0.07);
    const gr = g.createLinearGradient(0, y, 0, y + h); const K = { dark: ['#27323a', '#151b1f'], sky: ['#5d7382', '#2b3a43'], curtain: ['#3a4348', '#252b2d'], blind: ['#4b5355', '#353b3c'], room: ['#30383b', '#1c2020'] }[kind];
    gr.addColorStop(0, K[0]); gr.addColorStop(1, K[1]); g.fillStyle = gr; g.fillRect(x, y, w, h);
    if (kind === 'curtain') { const lo = r() * 0.25, side = r(); for (let k = 0; k < w; k += 5) { const f = k / w; if (side < 0.4 && f > 0.55) continue; if (side > 0.75 && f < 0.45) continue; g.globalAlpha = 0.5 + 0.38 * Math.abs(Math.sin(k * 0.21 + r() * 0.5)); g.fillStyle = tint; g.fillRect(x + k, y + 3, 5, h * (1 - lo * 0.3) - 3); } g.globalAlpha = 1; }
    if (kind === 'blind') for (let k = 0; k < h; k += 7) { g.fillStyle = k % 14 ? '#8c918c' : '#7b807b'; g.fillRect(x, y + k, w, 5); }
    if (kind === 'room') { g.globalAlpha = 0.35; g.fillStyle = '#e9efe6'; g.fillRect(x + w * 0.15, y + h * 0.16, w * 0.7, 3); g.fillStyle = '#6b5a48'; g.fillRect(x, y + h * 0.72, w, h * 0.28); g.globalAlpha = 1; }
    g.globalAlpha = 0.1; g.fillStyle = '#dfeaf0'; g.beginPath(); g.moveTo(x + w * 0.1, y + h); g.lineTo(x + w * 0.45, y); g.lineTo(x + w * 0.7, y); g.lineTo(x + w * 0.35, y + h); g.fill(); g.globalAlpha = 1;
    const e = this.e, eg = e.createLinearGradient(0, y, 0, y + h); const L = kind === 'curtain' ? ['#d9b27a', '#a8814f'] : kind === 'blind' ? ['#b9b7a4', '#8f8a76'] : ['#ffe9c4', '#8d6f49'];
    eg.addColorStop(0, L[0]); eg.addColorStop(1, L[1]); e.fillStyle = eg; e.fillRect(x, y, w, h);
    if (kind === 'room' || kind === 'dark') { e.fillStyle = '#fffdf2'; e.fillRect(x + w * 0.15, y + h * 0.15, w * 0.7, 5); }
  }
  bars(x, y, w, h, nx, ny, t, col, rough = 0.55, edge = t) {
    const f = (a, b, c, d) => { this.fill(a, b, c, d, col, rough); this.c.fillStyle = 'rgba(0,0,0,.28)'; this.c.fillRect(a, b + d - 1.5, c, 1.5); this.c.fillRect(a + c - 1.5, b, 1.5, d); };
    f(x, y, w, edge); f(x, y + h - edge, w, edge); f(x, y, edge, h); f(x + w - edge, y, edge, h);
    for (let i = 1; i < nx; i++) f(x + w * i / nx - t / 2, y, t, h); for (let i = 1; i < ny; i++) f(x, y + h * i / ny - t / 2, w, t);
  }
  paint() {
    const W = '#e8e6df', kinds = ['curtain', 'dark', 'sky', 'blind', 'curtain', 'room', 'dark', 'curtain'], tints = ['#cdbb98', '#c8b9a4', '#9fae9b', '#d6c7a6', '#b8a58c'];
    const kd = (i) => kinds[i % kinds.length], tn = (i) => tints[i % tints.length];
    // AB-I / AB-II: white steel casement with ladder-pattern side leaves
    for (let i = 0; i < 6; i++) this.cell('case', C, C, (w, h) => { this.glass(0, 0, w, h, kd(i), tn(i)); this.bars(0, 0, w, h, 1, 1, 9, W); const s = 58; this.bars(6, 6, s, h - 12, 1, 4, 7, W); this.bars(w - s - 6, 6, s, h - 12, 1, 4, 7, W); });
    // narrow lights on top floors
    for (let i = 0; i < 4; i++) this.cell('slim', C / 2, C, (w, h) => { this.glass(0, 0, w, h, kd(i + 1), tn(i)); this.bars(0, 0, w, h, 1, 1, 10, W); this.bars(12, 12, w - 24, h - 24, 2, 3, 8, W); });
    // transom lights: louvres, wire mesh or grimy glass
    for (let i = 0; i < 4; i++) this.cell('trans', C, C / 2, (w, h) => {
      this.fill(0, 0, w, h, '#22201f', 0.5);
      if (i === 0 || i === 3) for (let k = 4; k < h; k += 15) { this.fill(0, k, w, 10, i ? '#4a4742' : '#38373a', 0.4); this.fill(0, k + 8, w, 3, '#171514', 0.5); }
      else if (i === 1) { this.glass(0, 0, w, h, 'dark'); this.c.strokeStyle = 'rgba(160,150,140,.35)'; this.c.lineWidth = 1.2; for (let k = 0; k < w; k += 6) { this.c.beginPath(); this.c.moveTo(k, 0); this.c.lineTo(k, h); this.c.stroke(); } for (let k = 0; k < h; k += 6) { this.c.beginPath(); this.c.moveTo(0, k); this.c.lineTo(w, k); this.c.stroke(); } }
      else this.glass(0, 0, w, h, 'sky');
      this.bars(0, 0, w, h, 2, 1, 6, '#7a4440', 0.6, 5);
    });
    // white security grille over a dark room (ground floors, AB-II)
    for (let i = 0; i < 4; i++) this.cell('grille', C, C, (w, h) => { this.glass(0, 0, w, h, ['dark', 'curtain', 'blind', 'dark'][i], tn(i)); this.bars(0, 0, w, h, 3, 1, 10, W); this.bars(0, 0, w, h, 9, 5, 5, W, 0.55, 8); });
    // maroon grid transom (AB-II)
    this.cell('gridT', C, C / 2, (w, h) => { this.glass(0, 0, w, h, 'dark'); this.bars(0, 0, w, h, 8, 4, 5, '#8c4d47', 0.6, 8); });
    // aluminium sliding window
    for (let i = 0; i < 5; i++) this.cell('slide', C, C, (w, h) => { this.glass(0, 0, w, h, kd(i), tn(i + 1)); this.bars(0, 0, w, h, 1, 1, 9, '#b9b8b2', 0.4); this.fill(w / 2 - 7, 0, 14, h, '#b1b0aa', 0.4); this.c.fillStyle = 'rgba(0,0,0,.3)'; this.c.fillRect(w / 2 + 7, 0, 3, h); if (i > 2) for (let k = 24; k < h; k += 24) this.fill(9, k, w - 18, 3, '#d8d6cf', 0.5); });
    // dark bronze sliding window (AB-V, amenities)
    for (let i = 0; i < 5; i++) this.cell('bronze', C, C, (w, h) => { this.glass(0, 0, w, h, kd(i + 1), tn(i)); this.bars(0, 0, w, h, 2, 1, 8, '#4a3f38', 0.45, 9); this.fill(0, h * 0.3, w, 7, '#4a3f38', 0.45); });
    // red steel frames (AB-III bay)
    for (let i = 0; i < 4; i++) this.cell('red', C, C, (w, h) => { this.glass(0, 0, w, h, ['sky', 'dark', 'curtain', 'room'][i], tn(i)); this.bars(0, 0, w, h, 2, 1, 10, '#8f3f38', 0.5, 12); this.fill(0, h * 0.3, w, 9, '#8f3f38', 0.5); });
    // cream frames (amenities, guest house)
    for (let i = 0; i < 4; i++) this.cell('cream', C, C, (w, h) => { this.glass(0, 0, w, h, kd(i + 3), tn(i + 2)); this.bars(0, 0, w, h, 2, 1, 10, '#d9c9a8', 0.6, 12); this.bars(0, h * 0.3, w, h * 0.7, 6, 1, 4, '#d9c9a8', 0.6, 8); });
    // large grey glazing with mesh transom (AB-I centre bay)
    for (let i = 0; i < 2; i++) this.cell('bay', C * 1.5, C, (w, h) => { this.glass(0, h * 0.42, w, h * 0.58, i ? 'blind' : 'sky'); this.fill(0, 0, w, h * 0.42, '#3a3532', 0.8); this.c.strokeStyle = '#77706a'; this.c.lineWidth = 1.2; for (let k = -h; k < w + h; k += 8) { this.c.beginPath(); this.c.moveTo(k, 0); this.c.lineTo(k + h * 0.42, h * 0.42); this.c.moveTo(k + h * 0.42, 0); this.c.lineTo(k, h * 0.42); this.c.stroke(); } this.bars(0, 0, w, h, 4, 1, 6, '#8d8b85', 0.5, 7); this.fill(0, h * 0.42 - 4, w, 8, '#8d8b85', 0.5); });
    // curtain-wall panel, mirrored (Hawa Mahal towers)
    for (let i = 0; i < 4; i++) this.cell('mirror', C / 2, C / 2, (w, h) => { const g = this.c.createLinearGradient(0, 0, w * 0.3, h); g.addColorStop(0, ['#c3d0d6', '#b9c8cf', '#cbd6da', '#b2c2ca'][i]); g.addColorStop(1, ['#a6b7bf', '#9caeb7', '#b0bfc6', '#93a7b1'][i]); this.fill(0, 0, w, h, '#90a8b6', 0.04, 0.75); this.c.fillStyle = g; this.c.fillRect(0, 0, w, h); this.e.fillStyle = '#5b4a30'; this.e.fillRect(0, 0, w, h); this.bars(0, 0, w, h, 1, 1, 4, '#5f6c74', 0.4, 4); });
    // small bathroom ventilator
    for (let i = 0; i < 2; i++) this.cell('vent', C / 2, C / 2, (w, h) => { this.fill(0, 0, w, h, '#262a2b', 0.4); for (let k = 10; k < h; k += 18) { this.fill(8, k, w - 16, 11, i ? '#8a9698' : '#b9c0bd', 0.2); this.fill(8, k + 10, w - 16, 3, '#1c1f20', 0.5); } this.bars(0, 0, w, h, 1, 1, 9, '#d8d6cf', 0.6); });
    // doors ------------------------------------------------------------------------
    const D = C * 2;
    this.cell('doorGlass', C, D, (w, h) => { this.glass(0, 0, w, h, 'room'); this.bars(0, 0, w, h, 2, 1, 14, '#54443a', 0.5, 14); this.fill(0, h * 0.2, w, 12, '#54443a', 0.5); this.fill(0, h * 0.58, w, 12, '#54443a', 0.5); this.fill(0, h - 60, w, 60, '#5d4c40', 0.5); this.fill(w / 2 - 22, h * 0.5, 5, 70, '#c9c6bd', 0.25, 0.8); this.fill(w / 2 + 17, h * 0.5, 5, 70, '#c9c6bd', 0.25, 0.8); });
    this.cell('doorWood', C, D, (w, h) => { this.fill(0, 0, w, h, '#6a4632', 0.5); const g = this.c; for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(${this.rnd() > 0.5 ? '30,15,8' : '190,130,90'},.07)`; g.fillRect(this.rnd() * w, 0, 2 + this.rnd() * 5, h); } for (const [px, py, pw, ph] of [[20, 26, 92, 180], [20, 232, 92, 240], [144, 26, 92, 180], [144, 232, 92, 240]]) { g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 5; g.strokeRect(px, py, pw, ph); g.strokeStyle = 'rgba(255,220,190,.18)'; g.lineWidth = 2; g.strokeRect(px + 4, py + 4, pw - 6, ph - 6); } this.fill(w / 2 - 2, 0, 4, h, '#2a1a12'); this.fill(w / 2 + 10, h * 0.5, 7, 34, '#c9b27a', 0.3, 0.8); this.fill(0, 0, w, 10, '#4c3022'); this.fill(0, 0, 10, h, '#4c3022'); this.fill(w - 10, 0, 10, h, '#4c3022'); });
    this.cell('doorCream', C, D, (w, h) => { this.fill(0, 0, w, h, '#ddd0b0', 0.5); const g = this.c; for (const px of [16, 144]) for (const [py, ph] of [[20, 210], [250, 236]]) { g.strokeStyle = 'rgba(80,60,30,.35)'; g.lineWidth = 4; g.strokeRect(px, py, 96, ph); } this.fill(w / 2 - 3, 0, 6, h, '#8b7c5e'); this.fill(w / 2 + 10, h * 0.52, 7, 40, '#77706a', 0.3, 0.8); this.bars(0, 0, w, h, 1, 1, 9, '#8c4d47', 0.55); });
    this.cell('doorGrille', C, D, (w, h) => { this.glass(0, 0, w, h, 'dark'); this.bars(0, 0, w, h, 12, 7, 6, '#6e3a36', 0.5, 14); this.fill(w / 2 - 8, 0, 16, h, '#6e3a36', 0.5); });
    this.cell('doorSteel', C, D, (w, h) => { this.glass(0, 0, w, h * 0.8, 'room'); this.bars(0, 0, w, h, 2, 1, 9, '#c4c7c6', 0.3, 10); this.fill(0, h * 0.8, w, h * 0.2, '#aeb2b1', 0.35, 0.4); this.fill(0, h * 0.24, w, 9, '#c4c7c6', 0.3); this.fill(w / 2 - 24, h * 0.42, 5, 110, '#eef0ef', 0.2, 0.9); this.fill(w / 2 + 19, h * 0.42, 5, 110, '#eef0ef', 0.2, 0.9); });
    this.cell('shutter', C, C, (w, h) => { for (let k = 0; k < h; k += 11) { this.fill(0, k, w, 8, '#9aa09f', 0.45, 0.3); this.fill(0, k + 8, w, 3, '#5c6261', 0.5, 0.2); } this.fill(0, h - 14, w, 14, '#5c6261', 0.5); });
    this.cell('doorGreen', C / 2, D, (w, h) => { this.fill(0, 0, w, h, '#4d7a68', 0.5); this.c.strokeStyle = 'rgba(0,0,0,.35)'; this.c.lineWidth = 4; this.c.strokeRect(16, 20, w - 32, 200); this.c.strokeRect(16, 246, w - 32, 236); this.fill(w - 26, h * 0.5, 8, 26, '#c9b27a', 0.3, 0.8); });
    this.cell('doorBrown', C / 2, D, (w, h) => { this.fill(0, 0, w, h, '#7a5138', 0.5); this.c.strokeStyle = 'rgba(0,0,0,.35)'; this.c.lineWidth = 4; this.c.strokeRect(16, 20, w - 32, 200); this.c.strokeRect(16, 246, w - 32, 236); this.fill(w - 26, h * 0.5, 8, 26, '#d0cabb', 0.3, 0.8); });
    // hostel balcony back wall: door, window and the day's washing
    const cloth = ['#a8625c', '#5b7396', '#dedad0', '#b9995c', '#7d8a80', '#8d8896', '#c4b9ae', '#4a5266'];
    for (let i = 0; i < 6; i++) this.cell('balc', C, C, (w, h) => {
      this.fill(0, 0, w, h, '#c9cac4', 0.85); const g = this.c, sh = g.createLinearGradient(0, 0, 0, h); sh.addColorStop(0, 'rgba(20,22,24,.5)'); sh.addColorStop(0.5, 'rgba(20,22,24,.28)'); sh.addColorStop(1, 'rgba(20,22,24,.4)'); g.fillStyle = sh; g.fillRect(0, 0, w, h);
      this.fill(18, 58, 76, h - 58, i & 1 ? '#5b7f6c' : '#7d5a44', 0.5); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 3; g.strokeRect(28, 70, 56, 70); g.strokeRect(28, 152, 56, 92); this.glass(120, 64, 112, 104, ['curtain', 'room', 'dark', 'curtain', 'blind', 'dark'][i], tn(i)); this.bars(120, 64, 112, 104, 3, 1, 5, '#e2e0d8', 0.5, 6);
      const r = this.rnd; if (i === 0 || i === 4) { g.strokeStyle = '#ddd'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 44); g.quadraticCurveTo(w / 2, 56, w, 44); g.stroke(); for (let k = 0; k < 2 + i % 3; k++) { const x = 14 + r() * (w - 60), cw = 20 + r() * 20, ch = 40 + r() * 40; g.fillStyle = cloth[Math.floor(r() * cloth.length)]; g.fillRect(x, 48, cw, ch); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(x + cw * 0.6, 48, cw * 0.18, ch); } }
    });
  }
  textures(aniso = 16) {
    const t = (g, srgb) => { const x = new THREE.CanvasTexture(g.canvas); x.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; x.anisotropy = aniso; return x; };
    return { map: t(this.c, true), rough: t(this.r, false), emis: t(this.e, true) };
  }
  debug() { return this.c.canvas; }
}

export function makeWindowMaterials(M, W, aniso) {
  const t = W.textures(aniso), o = { map: t.map, roughnessMap: t.rough, metalnessMap: t.rough, roughness: 1, metalness: 1, vertexColors: true, envMapIntensity: 1.25, emissive: '#ffd19a', emissiveMap: t.emis, emissiveIntensity: 0 };
  M.win = new THREE.MeshStandardMaterial(o); M.winLit = new THREE.MeshStandardMaterial(o);
}

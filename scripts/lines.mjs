// Lists every spoken line for voices.py: node scripts/lines.mjs > lines.json
import { TALKS, LINES } from '../src/data/talks.js';
const seed = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0);
process.stdout.write(JSON.stringify([...TALKS.flatMap(([id, , L]) => L.map(([who, v, hi], i) => [`${id}-${i}`, v, who + (seed(id) % 2) * 2, hi])), ...LINES.map(([id, v, hi]) => [id, v, id.startsWith('g') ? 3 : seed(id) % 4, hi])]));

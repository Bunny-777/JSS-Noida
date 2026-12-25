// Records every written line that has no recording yet: npm run voices   (reads ELEVENLABS_API_KEY from .env)
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';
import { Eleven, SCRIPT } from '../server/eleven.js';
const root = fileURLToPath(new URL('..', import.meta.url)), key = (loadEnv('development', root, 'ELEVENLABS_').ELEVENLABS_API_KEY || '').trim();
if (!key) { console.log('Put your key into .env first: ELEVENLABS_API_KEY=...'); process.exit(1); }
const E = new Eleven(key, root); let n = 0;
for (const id of SCRIPT.keys()) { try { const b = await E.record(id); if (!b) throw new Error('not recorded'); console.log(`${++n}/${SCRIPT.size} ${id}`); } catch (e) { console.log(`${id}: ${e.message}`); if (!E.on) break; } }

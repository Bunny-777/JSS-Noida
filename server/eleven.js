import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { TALKS, LINES } from '../src/data/talks.js';

/**
 * Voices by ElevenLabs. Every written line is spoken once, saved in public/voice and never paid for again; answers of
 * the AI are spoken on the fly. The key stays on the server.
 */
const API = 'https://api.elevenlabs.io/', MODEL = 'eleven_v3', PLAIN = 'eleven_multilingual_v2', QUICK = 'eleven_flash_v2_5'; // the first acts best, the last answers in half a second
// Voices that every account has, in case the account's own list cannot be read.
const STOCK = { m: ['TX3LPaxmHKxFdv7VOQHJ', 'IKne3meq5aSn9XLyUdCD', 'bIHbv24MWmeRgasZH58o', 'iP95p4xoKVk53GoZ742B', 'cjVigY5qzO86Huf0OWal', 'N2lVS1w4EtoT3dr4eOWO'], f: ['cgSgspJ2msm6clMCkdW9', 'FGY2WhTYpPnrIDTdsKH5', 'EXAVITQu4vr4xnSDxMaL', 'Xb7hH8MSUJpSbSDYk0k2'], old: ['pqHfZKP75CvOlQylNhV4', 'nPczCjzI2devNBz1zQrb'] };
const seed = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0), 0), hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 10);
/** id -> { text, how, vo, who } for everything that is written down. */
export const SCRIPT = new Map([...TALKS.flatMap(([id, , L]) => L.map(([who, vo, text, , , how], i) => [`${id}-${i}`, { text, how, vo, who: who + (seed(id) % 3) * 2 }])), ...LINES.map(([id, vo, text, , , how]) => [id, { text, how, vo: id.startsWith('g-') || id === 'f-chai' || id.startsWith('r-guard') ? 'old' : vo, who: seed(id) % 6 }])]);

export class Eleven {
  constructor(key, root) { this.key = key; this.dir = join(root, 'public', 'voice'); this.jobs = new Map(); this.line = Promise.resolve(); this.rest = 0; this.said = new Map(); }
  get on() { return !!this.key && Date.now() > this.rest; }
  async call(path, init = {}) {
    const r = await fetch(API + path, { ...init, headers: { ...init.headers, 'xi-api-key': this.key }, signal: AbortSignal.timeout(30000) }); if (r.ok) return r;
    let why = ''; try { const d = (await r.json()).detail; why = d?.status || d?.code || (typeof d === 'string' ? d : d?.message) || ''; } catch { /* no reason given */ }
    const e = new Error(`${r.status} ${why}`.slice(0, 160)); e.status = r.status; e.why = why; throw e;
  }
  /** The account's voices: Indian or Hindi ones first, else the stock ones. */
  cast() {
    return (this.casting ??= (async () => {
      let V = []; try { V = (await (await this.call('v2/voices?page_size=100')).json()).voices || []; } catch (e) { console.error('[voice] cannot list the voices, using the standard ones:', e.message); }
      // the free plan only speaks with the standard voices, and says 402 to anything from the library
      try { if ((await (await this.call('v1/user/subscription')).json()).tier === 'free') return { m: STOCK.m, f: STOCK.f, old: STOCK.old }; } catch { /* not allowed to ask */ }
      const L = (v) => v.labels || {}, indian = (v) => /indian|hindi/i.test(`${L(v).accent} ${L(v).language} ${v.name} ${v.description || ''}`) || L(v).language === 'hi' || (v.verified_languages || []).some((q) => q.language === 'hi'), out = {};
      for (const [k, g] of [['m', 'male'], ['f', 'female']]) { const own = V.filter((v) => L(v).gender === g && indian(v)).map((v) => v.voice_id), has = STOCK[k].filter((id) => !V.length || V.some((v) => v.voice_id === id)); out[k] = own.length > 1 ? own : [...own, ...has]; if (!out[k].length) out[k] = V.filter((v) => L(v).gender === g).map((v) => v.voice_id); if (!out[k].length) out[k] = STOCK[k]; }
      const aged = V.filter((v) => L(v).gender === 'male' && indian(v) && /old|middle/i.test(L(v).age || '')).map((v) => v.voice_id); out.old = aged.length ? aged : STOCK.old.filter((id) => !V.length || V.some((v) => v.voice_id === id)); if (!out.old.length) out.old = out.m; return out;
    })());
  }
  /** Text to MP3. `how` is a direction such as [laughs]. */
  async speak({ text, how, vo = 'm', who = 0 }, quick) {
    if (!this.on) throw new Error('voices are off'); const C = (await this.cast())[vo] || (await this.cast()).m, id = C[Math.abs(who) % C.length];
    const go = (model, t, extra) => this.call(`v1/text-to-speech/${id}?output_format=mp3_44100_64`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, model_id: model, ...extra }) });
    try {
      let r; try { r = quick ? await go(QUICK, text, { language_code: 'hi', voice_settings: { stability: 0.38, similarity_boost: 0.75 } }) : await go(MODEL, how ? `${how} ${text}` : text, { language_code: 'hi', voice_settings: { stability: 0.5 } }); } catch (e) { if (e.status !== 400 && e.status !== 403 && e.status !== 422) throw e; r = await go(PLAIN, text.replace(/\[[^\]]*\]/g, '').trim(), { voice_settings: { stability: 0.35, similarity_boost: 0.75, style: 0.45 } }); }
      return Buffer.from(await r.arrayBuffer());
    } catch (e) { if (e.status === 401 || e.status === 402 || e.status === 429) { this.rest = Date.now() + (e.status === 429 ? 15000 : 600000); console.error('[voice] ElevenLabs said', e.message); } throw e; }
  }
  async index() { if (!this.saved) try { this.saved = JSON.parse(await readFile(join(this.dir, 'index.json'), 'utf8')); } catch { this.saved = {}; } return this.saved; }
  /** The recording of one written line; made and saved the first time. */
  async record(id) {
    const s = SCRIPT.get(id); if (!s) return null; const I = await this.index(), h = hash(`${s.how || ''}|${s.text}`), file = join(this.dir, `${id}.mp3`); if (I[id] === h) try { return await readFile(file); } catch { /* gone: make it again */ } if (!this.on) return null;
    if (!this.jobs.has(id)) { const job = this.line.then(async () => { const b = await this.speak(s); await mkdir(this.dir, { recursive: true }); await writeFile(file, b); I[id] = h; await writeFile(join(this.dir, 'index.json'), JSON.stringify(I, Object.keys(I).sort(), 0)); return b; }); this.line = job.catch(() => {}); this.jobs.set(id, job); job.finally(() => this.jobs.delete(id)).catch(() => {}); }
    return this.jobs.get(id);
  }
  /** An answer of the AI, kept for a while so that a repeat costs nothing. */
  async answer(o) { const k = hash(JSON.stringify(o)); if (this.said.has(k)) return this.said.get(k); const b = await this.speak(o, true); this.said.set(k, b); if (this.said.size > 60) this.said.delete(this.said.keys().next().value); return b; }
}

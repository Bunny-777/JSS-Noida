import { icon } from '../ui/icons.js';
import { clock } from '../ui/ui.js';
import { DO } from '../world/pose.js';

const $ = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
const BOYS = ['Aman', 'Rohit', 'Karan', 'Vivek', 'Ankit', 'Harsh', 'Sahil', 'Yash', 'Nikhil', 'Devansh', 'Faizan', 'Gurpreet', 'Abhishek', 'Tushar', 'Shubham', 'Arjun', 'Mohit', 'Ritik'], GIRLS = ['Priya', 'Ananya', 'Sneha', 'Kritika', 'Simran', 'Ishita', 'Zoya', 'Pooja', 'Aditi', 'Riya', 'Nandini', 'Shreya', 'Tanvi', 'Megha', 'Neha', 'Sakshi'];
const BRANCH = ['CSE', 'IT', 'ECE', 'CSE (AI & ML)', 'Electrical', 'Mechanical', 'CSE (Data Science)', 'Civil'], YEAR = ['first', 'second', 'third', 'final'], TOWN = ['Ghaziabad', 'Lucknow', 'Kanpur', 'Meerut', 'Delhi', 'Patna', 'Agra', 'Noida', 'Dehradun', 'Varanasi'];
const LOVES = ['plays cricket every evening', 'is building an Android app with friends', 'is learning Python and machine learning', 'solves coding problems at night and dreams of Google', 'is preparing for GATE', 'sings in the college band', 'always knows the latest from the confession page', 'lives on canteen samosas and chai', 'is worried about attendance', 'helps to organise the college fest', 'plays football for the branch team', 'is making a robot for the tech fest'];
const at = (L, s) => L[Math.floor(s * L.length) % L.length];

/** Who somebody is: always the same for the same person. */
export function identity(p) {
  if (p.idc) return p.idc; const s = p.seed, girl = p.vo === 'f', f = (k) => (s * k) % 1;
  if (p.guard) return (p.idc = { name: at(['Ramesh ji', 'Suresh ji', 'Mahesh ji', 'Rajveer ji'], f(7)), line: 'Security', role: 'a security guard at the campus gate, polite and a little strict', about: 'Has worked here for many years and knows every building.' });
  if (p.cook) return (p.idc = { name: 'Pappu bhaiya', line: 'Canteen', role: 'the friendly man at the canteen counter', about: 'Proud of his ginger tea and samosas.' });
  if (p.old) return (p.idc = { name: girl ? at(['Dr. Sharma', 'Dr. Verma', 'Prof. Iyer'], f(5)) + ' ma’am' : at(['Dr. Gupta', 'Prof. Mishra', 'Dr. Rao'], f(5)) + ' sir', line: `Teacher, ${at(BRANCH, f(11))}`, role: `a teacher of ${at(BRANCH, f(11))}, kind but quick to ask about attendance`, about: 'Loves good questions.' });
  const b = at(BRANCH, f(13)), y = at(YEAR, f(17)); return (p.idc = { name: at(girl ? GIRLS : BOYS, f(7)), line: `${b}, ${y} year`, role: `a ${girl ? 'female' : 'male'} ${y}-year ${b} student from ${at(TOWN, f(23))}`, about: `${girl ? 'She' : 'He'} ${at(LOVES, f(29))}.` });
}

// Answers without the AI: a few topics recognised by their words. [pattern, Hindi, typed, English]
const OWN = [
  [/\b(hi|hello|hey|namaste|namaskar|hii+)\b/i, 'अरे हाय! कैसे हो? पहली बार आए हो कैंपस में?', 'Arre hi! Kaise ho? Pehli baar aaye ho campus mein?', 'Oh hi! How are you? First time on campus?'], [/cia|test|exam|date ?sheet|paper/i, 'यार, टेस्ट का नाम मत लो! चलो लाइब्रेरी में साथ पढ़ते हैं।', 'Yaar, test ka naam mat lo! Chalo library mein saath padhte hain.', 'Man, do not say the word test! Come, let us study in the library.'],
  [/place|package|job|google|amazon|company|intern/i, 'प्लेसमेंट के लिए रोज़ कोडिंग करो, और दो अच्छे प्रोजेक्ट बनाओ।', 'Placement ke liye roz coding karo, aur do achhe project banao.', 'For placements code every day and build two good projects.'], [/python|code|coding|program|java\b/i, 'पाइथन से शुरू करो, सबसे आसान है। फिर डी एस ए।', 'Python se shuru karo, sabse aasaan hai. Phir DSA.', 'Start with Python, it is the easiest. Then DSA.'],
  [/\bai\b|machine|robot|chatgpt/i, 'ए आई तो मज़ेदार है! मेरा प्रोजेक्ट भी उसी पर है।', 'AI to mazedaar hai! Mera project bhi usi par hai.', 'AI is fun! My project is about it too.'], [/gate|m\.?tech|iit/i, 'गेट देना है तो तीसरे साल से तैयारी शुरू कर दो।', 'GATE dena hai to teesre saal se taiyari shuru kar do.', 'If you want to take GATE, start preparing from third year.'],
  [/hostel|room|warden|mess/i, 'हॉस्टल में मज़ा बहुत है, बस मेस का खाना मत पूछो!', 'Hostel mein maza bahut hai, bas mess ka khana mat poochho!', 'The hostel is great fun, just do not ask about the mess food!'], [/food|canteen|chai|tea|samosa|eat|hungry|cafe/i, 'कैंटीन के समोसे ज़रूर खाना, और अदरक वाली चाय!', 'Canteen ke samose zaroor khana, aur adrak wali chai!', 'You must try the canteen samosas, and the ginger tea!'],
  [/bunk|attendance|class|lecture/i, 'बंक मत करना, अटेंडेंस पचहत्तर परसेंट चाहिए!', 'Bunk mat karna, attendance 75 percent chahiye!', 'Do not bunk, you need 75 percent attendance!'], [/cricket|football|match|play|game|volley/i, 'शाम को ग्राउंड पर आओ, एक मैच हो जाए!', 'Shaam ko ground par aao, ek match ho jaye!', 'Come to the ground in the evening, let us have a match!'], [/where|way|library|temple|block|kahan/i, 'नक्शा खोलो, एम दबाओ, वहाँ सब लिखा है।', 'Naksha kholo, M dabao, wahan sab likha hai.', 'Open the map with M, everything is on it.'], [/bye|thanks|thank you|see you/i, 'ठीक है, मिलते हैं! पढ़ाई करते रहना।', 'Theek hai, milte hain! Padhai karte rehna.', 'Okay, see you! Keep studying.'],
];
const ANY = [['अच्छा? और बताओ, कौन सी ब्रांच में हो?', 'Achha? Aur batao, kaun si branch mein ho?', 'Really? Tell me more, which branch are you in?'], ['हाँ यार, बात तो सही है।', 'Haan yaar, baat to sahi hai.', 'Yes, that is true.'], ['अरे वाह! चलो, चाय पीते हुए बात करते हैं।', 'Arre waah! Chalo, chai peete hue baat karte hain.', 'Oh nice! Come, let us talk over tea.']];
const own = (t) => { const o = OWN.find((q) => q[0].test(t)), a = o ? o.slice(1) : ANY[Math.floor(Math.random() * ANY.length)]; return { hindi: a[0], typed: a[1], english: a[2] }; };

/** Talking with anyone on the campus: by microphone or by typing. */
export class Talk {
  constructor(app) {
    this.app = app; this.p = null; this.rec = null; const e = this.el = $(`<section class="talk" id="talk" hidden aria-label="Conversation">
      <header><div><b></b><span></span></div><button class="x" aria-label="End the conversation">${icon('close', 18)}</button></header>
      <div class="log" role="log" aria-live="polite"></div>
      <form><button type="button" class="mic" aria-label="Hold to speak">${MIC}<i></i></button><input type="text" maxlength="300" autocomplete="off" placeholder="Hold E and speak, or type here" aria-label="Type a message"><button class="send btn main">Send</button></form>
      <p class="note"></p></section>`); app.ui.root.append(e); this.q = (s) => e.querySelector(s); this.log = this.q('.log'); this.inp = this.q('input');
    this.q('.x').onclick = () => this.close(); this.q('form').onsubmit = (v) => { v.preventDefault(); const t = this.inp.value.trim(); if (t && !this.wait) { this.inp.value = ''; this.send(t); } };
    this.inp.addEventListener('keydown', (v) => { v.stopPropagation(); if (v.code === 'Escape') { this.inp.blur(); this.close(); } }); this.inp.addEventListener('focus', () => { app.keys.clear(); app.unlock(); });
    const m = this.q('.mic'); m.addEventListener('pointerdown', (v) => { v.preventDefault(); try { m.setPointerCapture(v.pointerId); } catch { /* fine without */ } this.listen(); }); for (const k of ['pointerup', 'pointercancel']) m.addEventListener(k, () => this.done()); m.addEventListener('contextmenu', (v) => v.preventDefault());
    fetch('./api/ready').then((r) => r.json()).then((r) => { this.ai = !!r.ok; this.tts = !!r.voice; }).catch(() => { this.ai = false; }); if (window.speechSynthesis) { speechSynthesis.getVoices(); }
  }
  note(t = '') { this.q('.note').textContent = t; }
  /** Start talking to p. */
  open(p) {
    if (this.p === p) return; this.close(); this.p = p; this.app.voices.stop(p); const g = this.app.chatter.G.find((x) => x.p.includes(p)); if (g) { g.off = true; this.g = g; for (const m of g.p) if (m.sp) this.app.voices.stop(m); } const w = identity(p); this.past = []; p.stay = true; p.hail = 1e9; this.pose = p.pose || 0; if (!p.S && !p.ctl && ![1, 23, 6, 7].includes(this.pose)) p.pose = 0;
    this.q('header b').textContent = w.name; this.q('header span').textContent = w.line; this.log.textContent = ''; this.el.hidden = false; this.app.ui.root.classList.add('talking'); this.inp.placeholder = this.app.touch ? 'Hold the microphone, or type' : 'Hold E and speak, or type here'; this.note(this.ai ? 'Speak Hindi or English. Your voice goes to the Groq AI service only while you hold the button.' : 'Offline answers: the AI needs the campus server with its key.');
    this.app.task('talk'); this.app.voices.line(p, p.cook ? 'f-chai' : p.guard ? 'g-id' : p.vo === 'f' ? 'h-hif' : 'h-hi');
  }
  close() { const p = this.p; if (!p) return; this.done(true); speechSynthesis?.cancel(); this.p = null; p.stay = false; p.hail = 0; p.talk = 0; p.voice = undefined; if (!p.S && !p.ctl) p.pose = this.pose; if (this.g) { this.g.off = false; this.g.wait = 8; this.g = null; } this.el.hidden = true; this.app.ui.root.classList.remove('talking'); if (this.past?.length) this.app.voices.line(p, p.vo === 'f' ? 'h-byef' : 'h-bye'); if (document.activeElement === this.inp) this.inp.blur(); }
  add(me, t, sub) { const d = $('<div></div>'); d.className = me ? 'me' : 'them'; const a = document.createElement('p'); a.textContent = t; d.append(a); if (sub && sub.toLowerCase() !== t.toLowerCase()) { const s = document.createElement('small'); s.textContent = sub; d.append(s); } this.log.append(d); this.log.scrollTop = 1e6; return d; }
  async listen() {
    if (!this.p || this.rec || this.wait) return; if (!this.ai) return this.note('The microphone needs the campus server. You can type instead.'); if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return this.note('This browser cannot record. You can type instead.');
    const r = this.rec = { on: true, parts: [] }; try { r.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 } }); } catch (e) { this.rec = null; return this.note(e.name === 'NotAllowedError' ? 'The microphone is blocked. Allow it in the address bar, or type instead.' : 'No microphone found. You can type instead.'); }
    if (!r.on) { r.stream.getTracks().forEach((t) => t.stop()); if (this.rec === r) this.rec = null; return this.note('Keep the button pressed while you speak.'); } speechSynthesis?.cancel(); const type = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'].find((t) => MediaRecorder.isTypeSupported(t)); r.type = type; const m = r.m = new MediaRecorder(r.stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : undefined);
    m.ondataavailable = (e) => { if (e.data.size) r.parts.push(e.data); }; m.onstop = () => { r.stream.getTracks().forEach((t) => t.stop()); if (!r.drop) this.heard(new Blob(r.parts, { type: m.mimeType || type }), performance.now() - r.t0); }; r.t0 = performance.now(); m.start(250); this.el.classList.add('rec'); this.note('Listening…'); r.max = setTimeout(() => this.done(), 15000);
  }
  done(drop) { const r = this.rec; if (!r) return; r.on = false; r.drop = drop; clearTimeout(r.max); this.el.classList.remove('rec'); if (r.m) { this.rec = null; if (r.m.state !== 'inactive') r.m.stop(); } }
  async heard(b, ms) {
    if (!this.p) return; if (ms < 350) return this.note('Keep the button pressed while you speak.'); this.wait = true; this.note('Understanding…'); let t = '';
    try { const r = await fetch('./api/hear', { method: 'POST', headers: { 'Content-Type': b.type.split(';')[0] }, body: b }), o = await r.json(); if (!r.ok) throw new Error(o.error); t = o.text; } catch (e) { this.wait = false; return this.note(`That did not work: ${e.message || 'no connection'}. You can type instead.`); } this.wait = false; if (!t) return this.note('I could not hear anything. Try again, a bit louder.'); this.send(t);
  }
  async send(t) {
    const p = this.p; if (!p) return; const mine = this.add(true, t), w = identity(p), A = this.app; this.wait = true; this.note(`${w.name} is thinking…`); p.eyeing = null; let a; const hum = this.ai && !p.old && !p.guard && Math.random() < 0.7 ? A.brawl.say(p, 't-hm', 0.9) : null;
    try { if (!this.ai) throw 0; const r = await fetch('./api/talk', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: t, past: this.past, who: { name: w.name, role: w.role, about: w.about, place: A.inside ? 'the library' : (A.cur?.name || 'the campus road'), time: clock(A.time), mood: at(['cheerful', 'sleepy', 'in a hurry', 'bored', 'excited about the fest', 'hungry', 'worried about a test', 'relaxed'], (p.seed * 31) % 1) } }) }), o = await r.json(); if (!r.ok) throw new Error(o.error); a = o; this.note(''); } catch (e) { a = own(t); this.note(this.ai ? 'The AI is not reachable right now, so this is a short built-in answer.' : ''); }
    this.wait = false; if (this.p !== p) return; if (a.you && a.you.toLowerCase().replace(/\W/g, '') !== t.toLowerCase().replace(/\W/g, '')) { const s = document.createElement('small'); s.textContent = a.you; mine.append(s); } this.past.push({ me: true, t }, { me: false, t: a.typed }); this.past = this.past.slice(-8); const b = this.voice(p, a); await hum; if (this.p !== p) return; const say = await b; if (this.p !== p) return; this.add(false, a.typed, a.english); this.speak(p, a, say);
  }
  /** The answer in a real voice, if the campus server has a key for one. */
  async voice(p, a) { const V = this.app.voices; if (!this.tts || !V.ctx || !this.app.s.sound) return null; try { const r = await fetch('./api/speak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text: a.hindi, how: a.how, vo: p.guard || p.cook || (p.old && p.vo === 'm') ? 'old' : p.vo, who: Math.floor(p.seed * 60) }), signal: AbortSignal.timeout(12000) }); return r.ok ? await V.ctx.decodeAudioData(await r.arrayBuffer()) : null; } catch { return null; } }
  /** Say it: with the real voice and moving lips, else with the Hindi voice of the browser. */
  speak(p, a, buf) {
    if (buf) { const was = p.pose, stand = !p.S && !p.ctl && ![1, 23].includes(p.pose); if (stand) p.pose = /laugh|chuckle/.test(a.how) ? DO.laugh : a.mood === 'annoyed' ? DO.shrug : DO.talk; this.app.voices.play(p, buf, a.typed, a.english, 1.15).then(() => { if (stand && this.p === p) p.pose = was; }); return; }
    const S = window.speechSynthesis, A = this.app, ms = 1200 + a.typed.length * 62; p.talk = 1; const mine = (p.say_ = {}), was = p.pose; if (!p.S && !p.ctl && !p.pose) p.pose = 3; let over = false;
    const end = () => { if (over) return; over = true; if (p.say_ === mine) { p.talk = 0; if (this.p === p && p.pose === 3 && was !== 3) p.pose = was; } }; let V = S ? S.getVoices().filter((v) => /^hi/i.test(v.lang)) : [], text = a.hindi; if (S && !V.length) { V = S.getVoices().filter((v) => /^en[-_]IN/i.test(v.lang)); text = a.typed; }
    if (!S || !A.s.sound || !V.length) { setTimeout(end, ms); return; } S.cancel(); const fem = /kalpana|swara|lekha|female|aditi|neerja|heera|google/i, v = V.find((x) => fem.test(x.name) === (p.vo === 'f')) || V[0], u = new SpeechSynthesisUtterance(text); u.voice = v; u.lang = v.lang; u.rate = 1.05; u.pitch = p.vo === 'f' ? 1.12 + p.seed * 0.15 : fem.test(v.name) ? 0.72 : 0.9 + p.seed * 0.15; u.volume = Math.min(1, A.s.vol + 0.25); u.onend = u.onerror = end; setTimeout(end, ms * 2 + 4000); S.speak(u);
  }
  update() { const p = this.p; if (!p) return; const P = this.app.player.p; if (Math.hypot((p.wx ?? P.x) - P.x, -(p.wy ?? -P.z) - P.z) > 5 || this.app.state !== 'play') this.close(); }
}
const MIC = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

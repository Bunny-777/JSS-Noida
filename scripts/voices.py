"""Reads the Hindi lines of src/data/talks.js aloud with Kokoro (Apache-2.0) and stores them as small MP3 files.

usage: python voices.py kokoro.onnx voices.bin lines.json public/voice [part parts]
lines.json: [[file name, voice m or f, speaker number, Hindi text], ...] (node scripts/lines.mjs > lines.json)
"""
import json, sys, os
import numpy as np, onnxruntime as ort, soundfile as sf
from kokoro_onnx import Kokoro
model, voices, lines, out = sys.argv[1:5]; part, parts = (int(sys.argv[5]), int(sys.argv[6])) if len(sys.argv) > 6 else (0, 1)
o = ort.SessionOptions(); o.intra_op_num_threads = 5; o.log_severity_level = 3
k = Kokoro.from_session(ort.InferenceSession(model, o, providers=['CPUExecutionProvider']), voices); os.makedirs(out, exist_ok=True)
CAST = {'m': [('hm_omega', 1.0), ('hm_psi', 1.0), ('hm_omega', 1.07), ('hm_psi', .94)], 'f': [('hf_alpha', 1.0), ('hf_beta', 1.0), ('hf_beta', 1.05), ('hf_alpha', .97)]}
for i, (name, v, who, text) in enumerate(json.load(open(lines, encoding='utf8'))):
    f = f'{out}/{name}.mp3'
    if i % parts != part or os.path.exists(f): continue
    voice, pitch = CAST[v][who % 4]; a, r = k.create(text, voice=voice, speed=1.12 / pitch, lang='hi'); a = np.asarray(a, np.float32)
    if pitch != 1: a = np.interp(np.arange(0, len(a), pitch), np.arange(len(a)), a).astype(np.float32)
    n = np.nonzero(abs(a) > .012)[0]; a = a[max(0, n[0] - 900):n[-1] + 2400]; a *= .89 / abs(a).max(); sf.write(f, a, r, format='MP3', subtype='MPEG_LAYER_III', compression_level=.7, bitrate_mode='VARIABLE'); print(name, round(len(a) / r, 2), os.path.getsize(f) // 1024, 'KB', flush=True)

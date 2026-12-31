/* =================== SUBLIMINAL · DOWNLOADABLE VOICE (Piper, made on this phone) ===================
   A neural voice that speaks your affirmations without sending them anywhere: the speech is made on this phone.
   The first time, the app downloads three things and keeps them in the cache 'fp-voice' (sw.js serves them from
   there, so it also works offline later):
     · the voice model (about 60 MB) from huggingface.co/diffusionstudio/piper-voices
     · ONNX Runtime Web 1.18 (MIT) from cdnjs, which runs the model
     · the Piper phonemizer (espeak-ng, GPL-3) from jsDelivr, which turns text into sounds. It is loaded at run time
       and not part of this app's files.
   Approach follows @diffusionstudio/vits-web (MIT). Lines are spoken one by one and kept in IndexedDB
   ('subtts_<voice>_<line>'), so a voice is made once per line and reused. Marathi (mr_IN-google) and Hindi
   (pratham, priyamvada, rohan) come from rhasspy/piper-voices; the Nepali voice is kept as an older stand-in. */
const TTS_VOICES = [['en_US-hfc_female-medium', 'Calm female · US', 'en'], ['en_US-amy-medium', 'Amy · US', 'en'], ['en_GB-alba-medium', 'Alba · UK', 'en'],
  ['en_US-lessac-medium', 'Lessac · US', 'en'], ['en_US-ryan-medium', 'Ryan · US, male', 'en'], ['en_GB-alan-medium', 'Alan · UK, male', 'en'],
  ['ne_NP-google-medium', 'Nepali voice (approximate for मराठी)', 'dev', '', '', 'ne'],
  // Marathi and Hindi Piper voices, from rhasspy/piper-voices (newer than the diffusionstudio copy). Made on this phone like the others.
  ['mr_IN-google-medium', 'मराठी · Marathi voice', 'dev', '', 'rh', 'mr'],
  ['hi_IN-priyamvada-medium', 'प्रियंवदा · Hindi, female', 'dev', '', 'rh', 'hi'], ['hi_IN-pratham-medium', 'प्रथम · Hindi, male', 'dev', '', 'rh', 'hi'], ['hi_IN-rohan-medium', 'रोहन · Hindi, male', 'dev', '', 'rh', 'hi'],
  // Kokoro-82M (Apache-2.0): one model download (about 90 MB) for all of these, also made on this phone. English only.
  ['kokoro:af_heart', 'Heart · US, warm', 'en', 'k'], ['kokoro:af_bella', 'Bella · US', 'en', 'k'], ['kokoro:af_nicole', 'Nicole · US, soft and hushed', 'en', 'k'],
  ['kokoro:bf_emma', 'Emma · UK', 'en', 'k'], ['kokoro:am_michael', 'Michael · US, male', 'en', 'k'], ['kokoro:bm_george', 'George · UK, male', 'en', 'k']];
/* Kokoro runs through kokoro-js (Apache-2.0, loaded from jsDelivr at run time with its phonemizer) on Transformers.js.
   The model is cached by Transformers.js itself ('transformers-cache'); the small per-voice files and the library
   go in 'fp-voice' (sw.js). Only the voice is downloaded: your lines are spoken here and never sent. */
const KOKORO_MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX', KOKORO_LIB = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.0/+esm';
const KOKORO_FILE = `https://huggingface.co/${KOKORO_MODEL}/resolve/main/onnx/model_quantized.onnx`;
const isKokoro = id => String(id).startsWith('kokoro:');
const KOKORO_IDS = () => TTS_VOICES.filter(v => v[3] === 'k').map(v => v[0]);
async function kokoroHave(){
  if (window.KOKORO_STUB) return store.get('fp_kokoro') === '1';
  if (store.get('fp_kokoro') !== '1') return false;
  try { return !!(await (await caches.open('transformers-cache')).match(KOKORO_FILE)); } catch { return false; }
}
function kokoroTTS(onp){
  if (window.KOKORO_STUB) return Promise.resolve(window.KOKORO_STUB);   // tests only
  return S.kokoroP ||= (async () => {
    const { KokoroTTS } = await import(KOKORO_LIB);
    return KokoroTTS.from_pretrained(KOKORO_MODEL, { dtype: 'q8', device: 'wasm',
      progress_callback: p => { if (p?.status === 'progress' && /\.onnx$/.test(p.file || '')) onp?.(p.loaded || 0, p.total || 0); } });
  })().catch(e => { S.kokoroP = null; throw new Error(/fetch|network|load/i.test(e.message) ? 'could not load Kokoro (are you online?)' : e.message); });
}
async function kokoroRemove(){
  store.set('fp_kokoro', null); S.kokoroP = null;
  for (const name of ['transformers-cache', 'fp-voice']) try { const c = await caches.open(name);
    for (const rq of await c.keys()) if (rq.url.includes(KOKORO_MODEL) || rq.url.includes('/kokoro-js@')) await c.delete(rq); } catch {}
}
const TTS_HF = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main', TTS_ORT = 'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/';
const TTS_PH = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize', TTS_GLUE = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js';
const TTS_RH = 'https://huggingface.co/rhasspy/piper-voices/resolve/main';
const ttsPath = id => { const [reg, name, q] = id.split('-'), base = (TTS_VOICES.find(v => v[0] === id) || [])[4] === 'rh' ? TTS_RH : TTS_HF; return `${base}/${reg.split('_')[0]}/${reg}/${name}/${q}/${id}.onnx`; };
const ttsLang = id => isKokoro(id) ? 'en' : (TTS_VOICES.find(v => v[0] === id) || [])[5] || (String(id).startsWith('en_') ? 'en' : '');
const ttsName = id => (TTS_VOICES.find(v => v[0] === id) || [, id])[1];
const isDeva = t => /[\u0900-\u097F]/.test(t);
async function ttsHave(id){ if (isKokoro(id)) return kokoroHave(); try { const c = await caches.open('fp-voice'); return !!(await c.match(ttsPath(id))) && !!(await c.match(ttsPath(id) + '.json')); } catch { return false; } }
async function ttsScan(){ S.ttsHave = new Set(); for (const [id] of TTS_VOICES) if (await ttsHave(id)) S.ttsHave.add(id); render(); }
/* download a voice with progress, into the cache */
async function ttsDownload(id, onp){
  const c = await caches.open('fp-voice'), get = async (url, big) => {
    const r = await fetch(url); if (!r.ok) throw new Error(`download failed (${r.status})`);
    if (!big){ await c.put(url, r.clone()); return; }
    const total = +(r.headers.get('Content-Length') || 0), rd = r.body.getReader(), parts = []; let got = 0;
    for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp?.(got, total); }
    await c.put(url, new Response(new Blob(parts), { headers: { 'Content-Type': 'application/octet-stream' } }));
  };
  if (isKokoro(id)){ await kokoroTTS(onp); store.set('fp_kokoro', '1'); return; }   // one download serves every Kokoro voice
  await get(ttsPath(id) + '.json'); await get(ttsPath(id), true);
}
async function ttsRemove(id){ if (isKokoro(id)) return kokoroRemove(); const c = await caches.open('fp-voice'); await c.delete(ttsPath(id)); await c.delete(ttsPath(id) + '.json'); S.ttsSess?.delete(id); }
async function ttsFetch(url){ const c = await caches.open('fp-voice'); let r = await c.match(url); if (!r){ r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url.split('/').pop()); await c.put(url, r.clone()); } return r; }
function ttsOrt(){
  if (window.ort) return Promise.resolve(window.ort);
  return S.ttsOrtP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = TTS_ORT + 'ort.min.js'; s.crossOrigin = 'anonymous';
    s.onload = () => { window.ort.env.wasm.wasmPaths = TTS_ORT; window.ort.env.wasm.numThreads = 1; ok(window.ort); }; s.onerror = () => { S.ttsOrtP = null; no(new Error('could not load the voice engine (are you online?)')); }; document.head.appendChild(s); });
}
/* text → Float32 samples at the voice's rate */
async function ttsSynth(id, text){
  if (window.SB_TTS_STUB) return window.SB_TTS_STUB(id, text);   // tests only
  if (isKokoro(id)){   // a touch slower than normal: calmer, like the Piper voices
    const a = await (await kokoroTTS()).generate(text.trim(), { voice: id.slice(7), speed: 0.92 });
    return { x: Float32Array.from(a.audio || a.data), sr: a.sampling_rate || a.sampleRate || 24000 };
  }
  const ort = await ttsOrt(), cfg = await (await ttsFetch(ttsPath(id) + '.json')).json();
  S.ttsGlue ||= await import(TTS_GLUE);
  // the phonemizer prints one line per sentence: collect them all (it used to stop at the first, so only the first sentence was spoken)
  const sents = await new Promise(async (ok, no) => {
    const out = [];
    try { (await S.ttsGlue.createPiperPhonemize({ print: l => { try { const p = JSON.parse(l).phoneme_ids; if (p?.length) out.push(p); } catch {} }, printErr: l => { if (!out.length && /error/i.test(l)) no(new Error(l)); },
      locateFile: f => f.endsWith('.wasm') ? TTS_PH + '.wasm' : f.endsWith('.data') ? TTS_PH + '.data' : f })).callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text: text.trim() }]), '--espeak_data', '/espeak-ng-data']); ok(out); }
    catch (e){ if (out.length) ok(out); else no(e); } });
  S.ttsSess ||= new Map();
  if (!S.ttsSess.has(id)) S.ttsSess.set(id, await ort.InferenceSession.create(await (await ttsFetch(ttsPath(id))).arrayBuffer()));
  const sess = S.ttsSess.get(id), inf = cfg.inference || {}, sr = cfg.audio.sample_rate, parts = [];
  if (!sents.length) throw new Error('nothing to say');
  for (const ids of sents){   // each sentence in turn, joined with a short breath of silence
    const feeds = { input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)])),
      scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) * 1.08, inf.noise_w ?? 0.8])) };   // a touch slower than normal: calmer
    if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]));
    const { output } = await sess.run(feeds);
    if (parts.length) parts.push(new Float32Array(Math.round(sr * 0.35)));
    parts.push(Float32Array.from(output.data));
  }
  const x = new Float32Array(parts.reduce((a, q) => a + q.length, 0)); let o = 0; for (const q of parts){ x.set(q, o); o += q.length; }
  return { x, sr };
}
/* the clip for one line, made once and kept on this phone */
async function ttsLine(id, line){
  // s2: made with every sentence (older Piper clips could stop after the first)
  const k = isKokoro(id) ? `subtts_${id}_${line.key}` : `subtts_${id}_s2_${line.key}`, have = await idbGet('meta', k).catch(() => null); if (have?.blob) return have.blob;
  const { x, sr } = await ttsSynth(id, line.text), blob = encodeWav({ getChannelData: () => x, sampleRate: sr });
  await idbPut('meta', k, { blob, text: line.text, at: Date.now() }); return blob;
}
const ttsVoiceFor = (d, text) => isDeva(text) ? (d.ttsDev || '') : (d.ttsEn || 'en_US-hfc_female-medium');

/* the Voice step's panel for the downloadable voice */
function ttsPanelHTML(d, lines){
  if (!S.ttsHave){ S.ttsHave = new Set(); ttsScan(); }
  const en = d.ttsEn || 'en_US-hfc_female-medium', dev = d.ttsDev || '', dl = S.ttsDl, needDev = lines.some(l => isDeva(l.text)), noDev = needDev && !dev;
  const row = (id, which) => { const has = S.ttsHave.has(id), on = (which === 'en' ? en : dev) === id;
    const k = isKokoro(id), kGetting = k && dl && isKokoro(dl.id);
    return `<li><label class="sbcb"><input type="radio" name="tts${which}" data-ttspick="${which}" value="${id}" ${on ? 'checked' : ''}><span>${esc(ttsName(id))}<span class="mute">${has ? 'on this phone ✓' : k ? 'comes with the Kokoro download' : `about ${ttsLang(id) === 'mr' ? 80 : 60} MB, once`}</span></span></label>
      ${dl?.id === id || kGetting ? `<span class="mute cxsmall">${dl.pct}%</span>` : has ? `<button class="btn sm" data-act="ttshear" data-k="${id}">▶ Hear</button><button class="btn sm" data-act="ttsrm" data-k="${id}" aria-label="Remove ${esc(ttsName(id))}">✕</button>` : `<button class="btn sm" data-act="ttsget" data-k="${id}" ${dl ? 'disabled' : ''}>⬇ Get</button>`}</li>`; };
  return `<div class="sbrec sbtts"><p><b>A voice made on this phone.</b> Your affirmations never leave it; only the voice itself is downloaded once.</p>
    <p class="sbgl">English lines · Kokoro voices <span class="mute">(more natural; one download, about 90 MB, for all six; ${/iPhone|iPad/.test(navigator.userAgent) ? 'slower to make on iPhone, a few seconds a line the first time' : 'a little slower to make'})</span></p><ul class="ttslist">${TTS_VOICES.filter(v => v[3] === 'k').map(v => row(v[0], 'en')).join('')}</ul>
    <p class="sbgl">English lines · Piper voices</p><ul class="ttslist">${TTS_VOICES.filter(v => v[2] === 'en' && !v[3]).map(v => row(v[0], 'en')).join('')}</ul>
    ${needDev ? `<p class="sbgl">मराठी / हिन्दी lines</p><ul class="ttslist"><li><label class="sbcb"><input type="radio" name="ttsdev" data-ttspick="dev" value="" ${dev ? '' : 'checked'}><span>Leave them out<span class="mute">record those yourself instead</span></span></label></li>${TTS_VOICES.filter(v => v[2] === 'dev').map(v => row(v[0], 'dev')).join('')}</ul>
      <p class="mute sbsmall">Choose the Marathi voice for Marathi lines. The Hindi voices read Devanagari with Hindi pronunciation; the Nepali one with Nepali.</p>` : ''}
    <p class="mute sbsmall">${S.ttsHave.has(en) ? `Ready: lines are spoken when you make the track (a few seconds each the first time, then kept).${noDev ? ' मराठी lines will be left out.' : ''}` : 'Tap ⬇ Get on a voice first. It needs internet once; after that it works offline.'}</p></div>`;
}
onAct({
  ttsget: async b => { const id = b.dataset.k; if (S.ttsDl) return; S.ttsDl = { id, pct: 0 }; render();
    try { await ttsDownload(id, (g, t) => { const p = t ? Math.round(100 * g / t) : 0; if (p !== S.ttsDl?.pct){ S.ttsDl.pct = p; render(); } }); (isKokoro(id) ? KOKORO_IDS() : [id]).forEach(v => S.ttsHave.add(v)); toast(isKokoro(id) ? 'Kokoro voices are ready on this phone' : `${ttsName(id)} is ready on this phone`); }
    catch (e){ toast('Couldn\'t download the voice: ' + e.message, 6000); }
    finally { S.ttsDl = null; render(); } },
  ttsrm: async b => { const id = b.dataset.k, k = isKokoro(id); if (!confirm(k ? 'Remove the Kokoro voices (all of them) from this phone? Lines already spoken stay.' : `Remove ${ttsName(id)} from this phone? Lines already spoken stay.`)) return;
    await ttsRemove(id); (k ? KOKORO_IDS() : [id]).forEach(v => S.ttsHave.delete(v)); render(); },
  ttshear: async b => { const id = b.dataset.k, d = sbD(), line = sbLines(d).find(l => isDeva(l.text) === (ttsLang(id) !== 'en')) || { key: 'sample_' + id, text: ttsLang(id) === 'en' ? 'I am calm, steady and at peace.' : ttsLang(id) === 'hi' ? 'मैं शांत और स्थिर हूँ।' : 'मी शांत आणि स्थिर आहे.' };
    sbStopSounds(); b.disabled = true; b.textContent = '…';
    try { const blob = await ttsLine(id, line); const el = S.sbAud = new Audio(URL.createObjectURL(blob)); el.play().catch(() => {}); }
    catch (e){ toast('Couldn\'t speak: ' + e.message, 6000); }
    finally { b.disabled = false; b.textContent = '▶ Hear'; } },
});
onChange(e => { const w = e.target.dataset?.ttspick; if (!w) return; sbSave({ [w === 'en' ? 'ttsEn' : 'ttsDev']: e.target.value }); return true; });

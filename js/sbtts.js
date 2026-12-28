/* =================== SUBLIMINAL · DOWNLOADABLE VOICE (Piper, made on this phone) ===================
   A neural voice that speaks your affirmations without sending them anywhere: the speech is made on this phone.
   The first time, the app downloads three things and keeps them in the cache 'fp-voice' (sw.js serves them from
   there, so it also works offline later):
     · the voice model (about 60 MB) from huggingface.co/diffusionstudio/piper-voices
     · ONNX Runtime Web 1.18 (MIT) from cdnjs, which runs the model
     · the Piper phonemizer (espeak-ng, GPL-3) from jsDelivr, which turns text into sounds. It is loaded at run time
       and not part of this app's files.
   Approach follows @diffusionstudio/vits-web (MIT). Lines are spoken one by one and kept in IndexedDB
   ('subtts_<voice>_<line>'), so a voice is made once per line and reused. Piper has no Hindi or Marathi voice;
   Devanagari lines can use the Nepali voice, which reads Devanagari with Nepali pronunciation (approximate). */
const TTS_VOICES = [['en_US-hfc_female-medium', 'Calm female · US', 'en'], ['en_US-amy-medium', 'Amy · US', 'en'], ['en_GB-alba-medium', 'Alba · UK', 'en'],
  ['en_US-lessac-medium', 'Lessac · US', 'en'], ['en_US-ryan-medium', 'Ryan · US, male', 'en'], ['en_GB-alan-medium', 'Alan · UK, male', 'en'],
  ['ne_NP-google-medium', 'Nepali voice (approximate for मराठी)', 'dev']];
const TTS_HF = 'https://huggingface.co/diffusionstudio/piper-voices/resolve/main', TTS_ORT = 'https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/';
const TTS_PH = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/build/piper_phonemize', TTS_GLUE = 'https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/dist/piper-DeOu3H9E.js';
const ttsPath = id => { const [reg, name, q] = id.split('-'); return `${TTS_HF}/${reg.split('_')[0]}/${reg}/${name}/${q}/${id}.onnx`; };
const ttsName = id => (TTS_VOICES.find(v => v[0] === id) || [, id])[1];
const isDeva = t => /[\u0900-\u097F]/.test(t);
async function ttsHave(id){ try { const c = await caches.open('fp-voice'); return !!(await c.match(ttsPath(id))) && !!(await c.match(ttsPath(id) + '.json')); } catch { return false; } }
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
  await get(ttsPath(id) + '.json'); await get(ttsPath(id), true);
}
async function ttsRemove(id){ const c = await caches.open('fp-voice'); await c.delete(ttsPath(id)); await c.delete(ttsPath(id) + '.json'); S.ttsSess?.delete(id); }
async function ttsFetch(url){ const c = await caches.open('fp-voice'); let r = await c.match(url); if (!r){ r = await fetch(url); if (!r.ok) throw new Error('could not load ' + url.split('/').pop()); await c.put(url, r.clone()); } return r; }
function ttsOrt(){
  if (window.ort) return Promise.resolve(window.ort);
  return S.ttsOrtP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = TTS_ORT + 'ort.min.js'; s.crossOrigin = 'anonymous';
    s.onload = () => { window.ort.env.wasm.wasmPaths = TTS_ORT; window.ort.env.wasm.numThreads = 1; ok(window.ort); }; s.onerror = () => { S.ttsOrtP = null; no(new Error('could not load the voice engine (are you online?)')); }; document.head.appendChild(s); });
}
/* text → Float32 samples at the voice's rate */
async function ttsSynth(id, text){
  if (window.SB_TTS_STUB) return window.SB_TTS_STUB(id, text);   // tests only
  const ort = await ttsOrt(), cfg = await (await ttsFetch(ttsPath(id) + '.json')).json();
  S.ttsGlue ||= await import(TTS_GLUE);
  const ids = await new Promise(async (ok, no) => {
    try { (await S.ttsGlue.createPiperPhonemize({ print: l => ok(JSON.parse(l).phoneme_ids), printErr: l => no(new Error(l)),
      locateFile: f => f.endsWith('.wasm') ? TTS_PH + '.wasm' : f.endsWith('.data') ? TTS_PH + '.data' : f })).callMain(['-l', cfg.espeak.voice, '--input', JSON.stringify([{ text: text.trim() }]), '--espeak_data', '/espeak-ng-data']); }
    catch (e){ no(e); } });
  S.ttsSess ||= new Map();
  if (!S.ttsSess.has(id)) S.ttsSess.set(id, await ort.InferenceSession.create(await (await ttsFetch(ttsPath(id))).arrayBuffer()));
  const sess = S.ttsSess.get(id), inf = cfg.inference || {};
  const feeds = { input: new ort.Tensor('int64', BigInt64Array.from(ids.map(BigInt)), [1, ids.length]), input_lengths: new ort.Tensor('int64', BigInt64Array.from([BigInt(ids.length)])),
    scales: new ort.Tensor('float32', Float32Array.from([inf.noise_scale ?? 0.667, (inf.length_scale ?? 1) * 1.08, inf.noise_w ?? 0.8])) };   // a touch slower than normal: calmer
  if (Object.keys(cfg.speaker_id_map || {}).length) feeds.sid = new ort.Tensor('int64', BigInt64Array.from([0n]));
  const { output } = await sess.run(feeds);
  return { x: Float32Array.from(output.data), sr: cfg.audio.sample_rate };
}
/* the clip for one line, made once and kept on this phone */
async function ttsLine(id, line){
  const k = `subtts_${id}_${line.key}`, have = await idbGet('meta', k).catch(() => null); if (have?.blob) return have.blob;
  const { x, sr } = await ttsSynth(id, line.text), blob = encodeWav({ getChannelData: () => x, sampleRate: sr });
  await idbPut('meta', k, { blob, text: line.text, at: Date.now() }); return blob;
}
const ttsVoiceFor = (d, text) => isDeva(text) ? (d.ttsDev || '') : (d.ttsEn || 'en_US-hfc_female-medium');

/* the Voice step's panel for the downloadable voice */
function ttsPanelHTML(d, lines){
  if (!S.ttsHave){ S.ttsHave = new Set(); ttsScan(); }
  const en = d.ttsEn || 'en_US-hfc_female-medium', dev = d.ttsDev || '', dl = S.ttsDl, needDev = lines.some(l => isDeva(l.text)), noDev = needDev && !dev;
  const row = (id, which) => { const has = S.ttsHave.has(id), on = (which === 'en' ? en : dev) === id;
    return `<li><label class="sbcb"><input type="radio" name="tts${which}" data-ttspick="${which}" value="${id}" ${on ? 'checked' : ''}><span>${esc(ttsName(id))}<span class="mute">${has ? 'on this phone ✓' : 'about 60 MB, once'}</span></span></label>
      ${dl?.id === id ? `<span class="mute cxsmall">${dl.pct}%</span>` : has ? `<button class="btn sm" data-act="ttshear" data-k="${id}">▶ Hear</button><button class="btn sm" data-act="ttsrm" data-k="${id}" aria-label="Remove ${esc(ttsName(id))}">✕</button>` : `<button class="btn sm" data-act="ttsget" data-k="${id}" ${dl ? 'disabled' : ''}>⬇ Get</button>`}</li>`; };
  return `<div class="sbrec sbtts"><p><b>A voice made on this phone.</b> Your affirmations never leave it; only the voice itself is downloaded once.</p>
    <p class="sbgl">English lines</p><ul class="ttslist">${TTS_VOICES.filter(v => v[2] === 'en').map(v => row(v[0], 'en')).join('')}</ul>
    ${needDev ? `<p class="sbgl">मराठी lines</p><ul class="ttslist"><li><label class="sbcb"><input type="radio" name="ttsdev" data-ttspick="dev" value="" ${dev ? '' : 'checked'}><span>Leave them out<span class="mute">record those yourself instead</span></span></label></li>${TTS_VOICES.filter(v => v[2] === 'dev').map(v => row(v[0], 'dev')).join('')}</ul>
      <p class="mute sbsmall">There's no Marathi or Hindi Piper voice yet. The Nepali voice reads Devanagari, but with Nepali pronunciation.</p>` : ''}
    <p class="mute sbsmall">${S.ttsHave.has(en) ? `Ready: lines are spoken when you make the track (a few seconds each the first time, then kept).${noDev ? ' मराठी lines will be left out.' : ''}` : 'Tap ⬇ Get on a voice first. It needs internet once; after that it works offline.'}</p></div>`;
}
onAct({
  ttsget: async b => { const id = b.dataset.k; if (S.ttsDl) return; S.ttsDl = { id, pct: 0 }; render();
    try { await ttsDownload(id, (g, t) => { const p = t ? Math.round(100 * g / t) : 0; if (p !== S.ttsDl?.pct){ S.ttsDl.pct = p; render(); } }); S.ttsHave.add(id); toast(`${ttsName(id)} is ready on this phone`); }
    catch (e){ toast('Couldn\'t download the voice: ' + e.message, 6000); }
    finally { S.ttsDl = null; render(); } },
  ttsrm: async b => { if (!confirm(`Remove ${ttsName(b.dataset.k)} from this phone? Lines already spoken stay.`)) return; await ttsRemove(b.dataset.k); S.ttsHave.delete(b.dataset.k); render(); },
  ttshear: async b => { const id = b.dataset.k, d = sbD(), line = sbLines(d).find(l => isDeva(l.text) === (id.startsWith('ne_'))) || { key: 'sample_' + id, text: isDeva('') ? '' : 'I am calm, steady and at peace.' };
    sbStopSounds(); b.disabled = true; b.textContent = '…';
    try { const blob = await ttsLine(id, line); const el = S.sbAud = new Audio(URL.createObjectURL(blob)); el.play().catch(() => {}); }
    catch (e){ toast('Couldn\'t speak: ' + e.message, 6000); }
    finally { b.disabled = false; b.textContent = '▶ Hear'; } },
});
onChange(e => { const w = e.target.dataset?.ttspick; if (!w) return; sbSave({ [w === 'en' ? 'ttsEn' : 'ttsDev']: e.target.value }); return true; });

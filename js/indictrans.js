/* =================== INDICTRANS2 · English → Marathi, on this device ===================
   AI4Bharat's IndicTrans2 distilled 200M (MIT), in the int8 ONNX export by hari31416 (MIT), run with
   ONNX Runtime Web. About 305 MB is downloaded once into this browser's storage (cache "fp-it2"); after
   that it works offline. Only the model comes in — journal text never leaves the device.

   How a sentence is translated (as in the export's own translate.py):
     source ids = [eng_Latn, mar_Deva, …word pieces…, </s>]   (pieces ≥ the source vocabulary → <unk>)
     encoder(input_ids, attention_mask) → last_hidden_state
     decoder(input_ids = [2, …so far], encoder_hidden_states, encoder_attention_mask) → logits;
     take the most likely next piece until </s> (2), then decode with the target word list.
   The decoder without a cache re-reads what it has written at each step: slower per word, but only one copy
   of the 203 MB decoder sits in memory, which is what lets it run on a phone. */
const IT2 = {
  repo: 'hari31416/indictrans2-en-indic-dist-200M-ONNX-int8', rev: '1eaa43a3fb76f382f1b22c76e56f6ab4926ad68b',
  files: [['tokenizer_meta.json', 0], ['generation_config.json', 0], ['tokenizer_src.json', 3.9], ['tokenizer_tgt.json', 23.9], ['encoder_model.onnx', 0.8], ['encoder_model.onnx.data', 73.8], ['decoder_model.onnx', 2], ['decoder_shared.onnx.data', 203]],
  ort: 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.20.1/dist/', cache: 'fp-it2', src: 'eng_Latn', tgt: 'mar_Deva'
};
const it2Url = f => `https://huggingface.co/${IT2.repo}/resolve/${IT2.rev}/${f}`;
const it2MB = () => IT2.files.reduce((a, f) => a + f[1], 0);

// download every file into the cache, streaming straight to storage (nothing big is held in memory)
async function it2Download(say){
  const cache = await caches.open(IT2.cache), total = it2MB() * 1e6; let before = 0;
  for (const [f, mb] of IT2.files){
    const url = it2Url(f);
    if (await cache.match(url)){ before += mb * 1e6; continue; }
    if (navigator.onLine === false) throw new Error('Download the model once while you are online (Wi-Fi is best).');
    const res = await fetch(url); if (!res.ok || !res.body) throw new Error(`Couldn't download ${f} (${res.status}).`);
    let got = 0, last = 0;
    const count = new TransformStream({ transform(chunk, ctl){ got += chunk.length; const now = Date.now(); if (now - last > 250){ last = now; say?.(`Downloading the model · ${Math.round((before + got) / 1e6)} of ${Math.round(total / 1e6)} MB`); } ctl.enqueue(chunk); } });
    await cache.put(url, new Response(res.body.pipeThrough(count), { headers: { 'content-type': 'application/octet-stream' } }));
    before += Math.max(got, mb * 1e6 * 0.5);
  }
}
async function it2Bytes(f){ const r = await (await caches.open(IT2.cache)).match(it2Url(f)); if (!r) throw new Error('The model files are incomplete. Download it again.'); return new Uint8Array(await r.arrayBuffer()); }
async function it2Json(f){ const r = await (await caches.open(IT2.cache)).match(it2Url(f)); if (!r) throw new Error('The model files are incomplete. Download it again.'); return r.json(); }
function it2Ort(){
  if (window.ort) return Promise.resolve(window.ort);
  return S.it2OrtP ||= new Promise((res, rej) => { const s = document.createElement('script'); s.src = IT2.ort + 'ort.wasm.min.js'; s.onload = () => window.ort ? res(window.ort) : rej(new Error('The translation engine didn\'t load.')); s.onerror = () => { S.it2OrtP = null; rej(new Error('The translation engine didn\'t load. Connect once to get it.')); }; document.head.appendChild(s); });
}
// a word list's id for a token (the language tags live in the vocabulary or among the added tokens)
function it2TokId(tok, t){ const m = tok.model?.tokens_to_ids?.get?.(t); if (m != null) return m; const a = (tok.added_tokens || []).find(x => x.content === t); return a ? a.id : null; }

async function it2Load(say){
  if (S.it2) return S.it2;
  await it2Download(say);
  say?.('Loading the model into memory… (this takes a moment)');
  const ort = await it2Ort(), T = await trLib();
  ort.env.wasm.wasmPaths = IT2.ort; ort.env.wasm.numThreads = 1; ort.env.wasm.proxy = false;
  const meta = await it2Json('tokenizer_meta.json'), gen = await it2Json('generation_config.json').catch(() => ({}));
  const srcTok = new T.PreTrainedTokenizer(await it2Json('tokenizer_src.json'), {}), tgtTok = new T.PreTrainedTokenizer(await it2Json('tokenizer_tgt.json'), {});
  const tags = [it2TokId(srcTok, IT2.src), it2TokId(srcTok, IT2.tgt)];
  if (tags.some(x => x == null)) throw new Error('These model files don\'t have the language tags this app expects.');
  const opts = (dataName, data) => ({ executionProviders: ['wasm'], graphOptimizationLevel: 'all', externalData: [{ path: dataName, data }, { path: './' + dataName, data }] });
  let m = await it2Bytes('encoder_model.onnx'), d = await it2Bytes('encoder_model.onnx.data');
  const enc = await ort.InferenceSession.create(m, opts('encoder_model.onnx.data', d)); m = d = null;
  say?.('Loading the model into memory… almost there');
  m = await it2Bytes('decoder_model.onnx'); d = await it2Bytes('decoder_shared.onnx.data');
  const dec = await ort.InferenceSession.create(m, opts('decoder_shared.onnx.data', d)); m = d = null;
  return S.it2 = { ort, enc, dec, srcTok, tgtTok, tags, meta, start: gen.decoder_start_token_id ?? 2, eos: gen.eos_token_id ?? 2, logits: dec.outputNames.includes('logits') ? 'logits' : dec.outputNames[0] };
}
const it2Pre = s => String(s).normalize('NFKC').replace(/[“”„]/g, '"').replace(/[‘’‚]/g, "'").replace(/\s+/g, ' ').trim();
const it2Post = s => String(s).replace(/\s+([.,!?;:।॥)\]”’])/g, '$1').replace(/([(\[“‘])\s+/g, '$1').replace(/\s{2,}/g, ' ').trim();
async function it2Translate(M, text){
  const { ort, enc, dec, srcTok, tgtTok, meta } = M, unk = meta.unk_id ?? 3;
  let pieces = Array.from(srcTok.encode(it2Pre(text), { add_special_tokens: false }), Number).map(i => i >= meta.src_dict_size ? unk : i);
  pieces = pieces.filter(i => i !== M.eos && i !== 0).slice(0, 252);                       // room for the two tags and </s>
  const ids = [...M.tags, ...pieces, M.eos], S0 = ids.length;
  const I64 = a => new ort.Tensor('int64', BigInt64Array.from(a, BigInt), [1, a.length]);
  const mask = I64(new Array(S0).fill(1));
  const encOut = await enc.run({ input_ids: I64(ids), attention_mask: mask });
  const hidden = encOut.last_hidden_state || encOut[enc.outputNames[0]];
  const out = [M.start], maxNew = Math.min(256, S0 * 3 + 10);
  for (let step = 0; step < maxNew; step++){
    const r = await dec.run({ input_ids: I64(out), encoder_hidden_states: hidden, encoder_attention_mask: mask }, [M.logits]);
    const lg = r[M.logits], V = lg.dims[2], base = (out.length - 1) * V, data = lg.data; let best = 0, bv = -Infinity;
    for (let v = 0; v < V; v++){ const x = data[base + v]; if (x > bv){ bv = x; best = v; } }
    if (best === M.eos) break;
    out.push(best);
    if (out.length > 12 && out.slice(-6).every(x => x === best)) break;                     // stuck repeating one piece
    if (step % 4 === 3) await new Promise(res => setTimeout(res, 0));                          // keep the screen responsive
  }
  return it2Post(tgtTok.decode(out.slice(1).map(i => i >= meta.tgt_dict_size ? unk : i), { skip_special_tokens: true }));
}
// the same calling shape as a Transformers.js translation pipeline, so the journal code doesn't change
async function it2Pipe(say){ const M = await it2Load(say); return async text => [{ translation_text: await it2Translate(M, text) }]; }
async function it2Remove(){ try { await caches.delete(IT2.cache); } catch {} S.it2 = null; }

/* =================== DEEPER VOICE ===================
   Your own recordings (jap chant, meditation steps, bija sounds) can be played back deeper and with a soft
   temple echo. Lowering the playback rate lowers the pitch and slows the voice a little, which suits chanting.
   Done on the device with OfflineAudioContext; the original recording is never changed. */
const VDEPTH = [['0', 'Natural'], ['1', 'A little deeper'], ['2', 'Deeper'], ['3', 'Much deeper']];
const vDepth = () => Number(store.get('fp_vdepth') ?? '0') || 0;
const vEcho = () => (store.get('fp_vecho') ?? '0') === '1';
S.voiceCache = {};
function encodeWav(buf){
  const ch = buf.getChannelData(0), n = ch.length, sr = buf.sampleRate, out = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(ch[i])); const g = peak > 0 ? Math.min(4, 0.92 / peak) : 1;
  for (let i = 0; i < n; i++){ const v = Math.max(-1, Math.min(1, ch[i] * g)); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true); }
  return new Blob([out], { type: 'audio/wav' });
}
async function deepenBlob(blob, depth, echo, tail = 1.2){
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return blob;
  const raw = await blob.arrayBuffer(), dctx = new OAC(1, 1, 44100);
  const src0 = await new Promise((res, rej) => { const pr = dctx.decodeAudioData(raw, res, rej); if (pr?.then) pr.then(res, rej); });
  const rate = [1, 0.93, 0.86, 0.79][depth] || 1, sr = 32000, oc = new OAC(1, Math.ceil((src0.duration / rate + (echo ? tail : 0.05)) * sr), sr);
  const s = oc.createBufferSource(); s.buffer = src0; s.playbackRate.value = rate;
  const warm = oc.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 240; warm.gain.value = depth ? 2 + depth * 1.5 : 0;
  const soft = oc.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 4500; soft.gain.value = -2 * depth;
  s.connect(warm); warm.connect(soft); const dry = oc.createGain(); dry.gain.value = 0.9; soft.connect(dry); dry.connect(oc.destination);
  if (echo){ const len = Math.floor(sr * 2.6), ir = oc.createBuffer(1, len, sr), d = ir.getChannelData(0), pre = Math.floor(sr * 0.02);
    for (let i = pre; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - (i - pre) / (len - pre), 3.2) * 0.6;
    const cv = oc.createConvolver(); cv.buffer = ir; const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; const wet = oc.createGain(); wet.gain.value = 0.3;
    soft.connect(cv); cv.connect(lp); lp.connect(wet); wet.connect(oc.destination); }
  s.start(0);
  const out = await new Promise((res, rej) => { oc.oncomplete = e => res(e.renderedBuffer); const pr = oc.startRendering(); if (pr?.then) pr.then(res, rej); });
  return encodeWav(out);
}
// object URL for a recording, deepened per the current setting; cached per recording + setting
async function voiceUrl(key, blob, tail){
  const d = vDepth(), e = vEcho(), ck = `${key}|${d}|${e ? 1 : 0}`;
  if (S.voiceCache[ck]) return S.voiceCache[ck];
  let out = blob; if (d || e) try { out = await deepenBlob(blob, d, e, tail); } catch { out = blob; }
  return S.voiceCache[ck] = URL.createObjectURL(out);
}
function voiceCacheClear(){ for (const u of Object.values(S.voiceCache)) URL.revokeObjectURL(u); S.voiceCache = {}; S.japRecUrl = {}; }
function voiceDepthUI(){
  return `<div class="vdepth"><label>Your voice<select id="vdepth">${VDEPTH.map(([k, l]) => `<option value="${k}" ${String(vDepth()) === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="cb"><input type="checkbox" id="vecho" ${vEcho() ? 'checked' : ''}> Temple echo</label></div>
    <p class="mute" style="font-size:.78rem;margin:.2rem 0 0">Applies to all your recordings on this device. Deeper also slows the voice slightly. Your original recording is kept.</p>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onChange(async e => {
  if (e.target.id === 'vdepth' || e.target.id === 'vecho'){ store.set(e.target.id === 'vdepth' ? 'fp_vdepth' : 'fp_vecho', e.target.id === 'vdepth' ? e.target.value : (e.target.checked ? '1' : '0')); voiceCacheClear();
    const mm = japMantra(curProfile()); if (S.japRecs.has(mm.id)) japRecUrl(mm.id); toast(vDepth() || vEcho() ? 'Your recordings will play ' + [VDEPTH[vDepth()][1].toLowerCase(), vEcho() ? 'with temple echo' : ''].filter(x => x && x !== 'natural').join(', ') : 'Your recordings play as recorded'); return true; }
});

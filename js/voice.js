/* =================== YOUR VOICE ===================
   Your own recordings (jap chant, meditation steps, bija sounds) can be cleaned up and shaped before they play:
   pitch (deeper), speed (without changing the pitch), echo (room / temple / hall), and a clean start and end.
   All done on this device (OfflineAudioContext); the original recording is never changed.
   Anything can be saved as an audio file, one at a time or all together in a .zip. */
const VDEPTH = [['0', 'Natural'], ['1', 'A little deeper'], ['2', 'Deeper'], ['3', 'Much deeper']];
const VSPEED = [['0.5', 'Half speed (0.5×)'], ['0.6', 'Much slower (0.6×)'], ['0.7', 'Slower (0.7×)'], ['0.75', 'Slower (0.75×)'], ['0.8', 'Slower (0.8×)'], ['0.85', 'A little slower (0.85×)'], ['0.9', 'A little slower (0.9×)'], ['0.95', 'A touch slower (0.95×)'],
  ['1', 'As recorded (1×)'], ['1.05', 'A touch faster (1.05×)'], ['1.1', 'A little faster (1.1×)'], ['1.15', 'A little faster (1.15×)'], ['1.2', 'Faster (1.2×)'], ['1.25', 'Faster (1.25×)'], ['1.3', 'Faster (1.3×)'], ['1.4', 'Much faster (1.4×)'], ['1.5', 'Much faster (1.5×)'], ['1.75', 'Very fast (1.75×)'], ['2', 'Double speed (2×)']];
const VECHO = [['0', 'No echo'], ['room', 'Small room'], ['1', 'Temple'], ['hall', 'Large hall']];
const ECHO_IR = { room: { len: 0.9, wet: 0.2, lp: 4200, pow: 2.6 }, '1': { len: 2.6, wet: 0.3, lp: 3200, pow: 3.2 }, hall: { len: 4.2, wet: 0.36, lp: 2600, pow: 3.6 } };
const vDepth = () => Number(store.get('fp_vdepth') ?? '0') || 0;
const vEcho = () => { const v = store.get('fp_vecho') ?? '0'; return ECHO_IR[v] ? v : '0'; };
const vSpeed = () => { const v = Number(store.get('fp_vspeed') ?? '1'); return v >= 0.5 && v <= 2 ? v : 1; };
const vClean = () => (store.get('fp_vclean') ?? '1') === '1';
const vOpts = () => ({ depth: vDepth(), echo: vEcho(), speed: vSpeed(), clean: vClean() });
const vPlain = o => !o.depth && o.echo === '0' && o.speed === 1 && !o.clean;
S.voiceCache = {};

function encodeWav(buf){
  const ch = buf.getChannelData ? buf.getChannelData(0) : buf.data, n = ch.length, sr = buf.sampleRate, out = new DataView(new ArrayBuffer(44 + n * 2));
  const w = (o, t) => { for (let i = 0; i < t.length; i++) out.setUint8(o + i, t.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 1, true);
  out.setUint32(24, sr, true); out.setUint32(28, sr * 2, true); out.setUint16(32, 2, true); out.setUint16(34, 16, true); w(36, 'data'); out.setUint32(40, n * 2, true);
  let peak = 0; for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(ch[i])); const g = peak > 0 ? Math.min(4, 0.92 / peak) : 1;
  for (let i = 0; i < n; i++){ const v = Math.max(-1, Math.min(1, ch[i] * g)); out.setInt16(44 + i * 2, v < 0 ? v * 0x8000 : v * 0x7fff, true); }
  return new Blob([out], { type: 'audio/wav' });
}
async function decodeMono(blob, sr = 32000){
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, raw = await blob.arrayBuffer(), ctx = new OAC(1, 1, sr);
  const b = await new Promise((res, rej) => { const pr = ctx.decodeAudioData(raw, res, rej); if (pr?.then) pr.then(res, rej); });
  const n = b.length, x = new Float32Array(n), C = b.numberOfChannels;
  for (let c = 0; c < C; c++){ const d = b.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / C; }
  let m = 0; for (let i = 0; i < n; i++) m += x[i]; m /= n || 1; for (let i = 0; i < n; i++) x[i] -= m;   // no DC offset (a thump at start and end)
  return { x, sr: b.sampleRate };
}
/* where the voice is: sustained sound (>= 120 ms) above the background, so a short tap on Record/Stop isn't counted */
function voiceRegion(x, sr){
  const F = Math.max(1, Math.round(sr * 0.02)), nF = Math.floor(x.length / F); if (nF < 8) return null;
  const rms = new Float32Array(nF); for (let f = 0; f < nF; f++){ let s = 0; for (let i = f * F; i < (f + 1) * F; i++) s += x[i] * x[i]; rms[f] = Math.sqrt(s / F); }
  const srt = Array.from(rms).sort((a, b) => a - b), th = Math.max(srt[Math.floor(nF * 0.1)] * 4, srt[Math.floor(nF * 0.95)] * 0.06, 0.002), RUN = 6;
  const run = f => { for (let k = 0; k < RUN; k++) if (rms[f + k] < th) return false; return true; };
  let s = -1, e = -1; for (let f = 0; f + RUN <= nF; f++) if (run(f)){ s = f; break; }
  for (let f = nF - RUN; f >= 0; f--) if (run(f)){ e = f + RUN; break; }
  return s < 0 ? null : { a: s * F, b: Math.min(x.length, e * F) };
}
/* clean start and end: drop the silence and clicks before the voice, fade in softly, let the voice die away, then
   true silence. The length after the voice is kept: in jap that's your breath before the next bead. */
function cleanVoice(x, sr){
  const r = voiceRegion(x, sr); if (!r) return x;
  const a = Math.max(0, r.a - Math.round(sr * 0.05)), rel = Math.round(sr * 0.2), fin = Math.round(sr * 0.02), y = new Float32Array(x.length - a);
  for (let i = a; i < x.length; i++){ const k = i - a; let g = k < fin ? 0.5 - 0.5 * Math.cos(Math.PI * k / fin) : 1;
    if (i >= r.b){ const t = (i - r.b) / rel; g *= t >= 1 ? 0 : 0.5 + 0.5 * Math.cos(Math.PI * t); }
    y[k] = x[i] * g; }
  return y;
}
/* speed without changing pitch: WSOLA (overlap-add of 30 ms pieces, each lined up with the previous one so the
   voice stays smooth). f > 1 makes it longer (slower). */
function stretch(x, sr, f){
  if (Math.abs(f - 1) < 0.02 || x.length < sr * 0.1) return x;
  const N = Math.round(sr * 0.03) & ~1, Hs = N / 2, Ha = Hs / f, tol = Math.round(sr * 0.006), step = 3, len = Math.ceil(x.length * f), y = new Float32Array(len + N);
  const w = new Float32Array(N); for (let i = 0; i < N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
  let prev = 0;
  for (let k = 0; ; k++){
    const ys = k * Hs, nom = Math.round(k * Ha); if (ys + N > y.length || nom + N > x.length) break;
    let best = nom;
    if (k > 0){ const nat = prev + Hs; if (nat + N <= x.length){ let bc = -Infinity;
      for (let d = -tol; d <= tol; d++){ const p = nom + d; if (p < 0 || p + N > x.length) continue; let c = 0; for (let i = 0; i < N; i += step) c += x[p + i] * x[nat + i]; if (c > bc){ bc = c; best = p; } } } }
    for (let i = 0; i < N; i++) y[ys + i] += x[best + i] * w[i];
    prev = best;
  }
  return y.subarray(0, len);
}
async function processVoice(blob, o = vOpts()){
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || vPlain(o)) return blob;
  let { x, sr } = await decodeMono(blob);
  if (o.clean) x = cleanVoice(x, sr);
  const rate = [1, 0.93, 0.86, 0.79][o.depth] || 1;
  x = stretch(x, sr, rate / o.speed);                 // deeper (slower playback) and speed together: length ends up = recorded / speed
  const E = ECHO_IR[o.echo], dur = x.length / sr / rate, oc = new OAC(1, Math.ceil((dur + (E ? E.len : 0.05)) * sr), sr);
  const buf = oc.createBuffer(1, x.length, sr); buf.getChannelData(0).set(x);
  const s = oc.createBufferSource(); s.buffer = buf; s.playbackRate.value = rate;
  const hp = oc.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70; hp.Q.value = 0.7;   // handling noise and rumble
  const warm = oc.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 240; warm.gain.value = o.depth ? 2 + o.depth * 1.5 : 0;
  const soft = oc.createBiquadFilter(); soft.type = 'highshelf'; soft.frequency.value = 4500; soft.gain.value = -2 * o.depth;
  s.connect(hp); hp.connect(warm); warm.connect(soft); const dry = oc.createGain(); dry.gain.value = 0.9; soft.connect(dry); dry.connect(oc.destination);
  if (E){ const n = Math.floor(sr * E.len), ir = oc.createBuffer(1, n, sr), d = ir.getChannelData(0), pre = Math.floor(sr * 0.02), att = Math.floor(sr * 0.008);
    for (let i = pre; i < n; i++){ const t = (i - pre) / (n - pre); d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, E.pow) * 0.6 * Math.min(1, (i - pre) / att); }
    const cv = oc.createConvolver(); cv.buffer = ir; const lp = oc.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = E.lp; const wet = oc.createGain(); wet.gain.value = E.wet;
    soft.connect(cv); cv.connect(lp); lp.connect(wet); wet.connect(oc.destination); }
  s.start(0);
  const out = await new Promise((res, rej) => { oc.oncomplete = e => res(e.renderedBuffer); const pr = oc.startRendering(); if (pr?.then) pr.then(res, rej); });
  const ch = out.getChannelData(0), fo = Math.min(ch.length, Math.round(sr * 0.06));   // the echo has died away by the end; a last tiny fade just in case
  for (let i = 0; i < fo; i++) ch[ch.length - 1 - i] *= i / fo;
  return encodeWav(out);
}
// object URL for a recording as it should sound with the current settings; cached per recording + settings
async function voiceUrl(key, blob){
  const o = vOpts(), ck = `${key}|${o.depth}|${o.echo}|${o.speed}|${o.clean ? 1 : 0}`;
  if (S.voiceCache[ck]) return S.voiceCache[ck];
  let out = blob; try { out = await processVoice(blob, o); } catch { out = blob; }
  return S.voiceCache[ck] = URL.createObjectURL(out);
}
function voiceCacheClear(){ for (const u of Object.values(S.voiceCache)) URL.revokeObjectURL(u); S.voiceCache = {}; S.japRecUrl = {}; }
function voiceDepthUI(){
  const sel = (id, list, cur, label) => `<label>${label}<select id="${id}">${list.map(([k, l]) => `<option value="${k}" ${String(cur) === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  return `<div class="vdepth">${sel('vdepth', VDEPTH, vDepth(), 'Pitch')}${sel('vspeed', VSPEED, vSpeed(), 'Speed')}${sel('vecho', VECHO, vEcho(), 'Echo')}
    <label class="cb"><input type="checkbox" id="vclean" ${vClean() ? 'checked' : ''}> Clean start and end</label></div>
    <p class="mute" style="font-size:.78rem;margin:.2rem 0 0">Applies to all your recordings on this device. Speed doesn't change the pitch. Clean removes the clicks and noise before and after your voice. Your original recording is always kept.</p>
    <div class="row" style="margin-top:.45rem"><button class="btn sm" data-act="vsaveall">⬇ Save all my recordings</button><span class="mute" style="font-size:.78rem">as audio files (.zip), so they're safe if this phone's storage is cleared</span></div>`;
}

/* ---------- saving recordings as audio files ---------- */
const audioExt = t => /wav/.test(t) ? 'wav' : /mpeg|mp3/.test(t) ? 'mp3' : /webm/.test(t) ? 'webm' : /ogg/.test(t) ? 'ogg' : 'm4a';
const fileSafe = s => String(s).replace(/[\\/:*?"<>|]+/g, '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'recording';
function recName(k, p = curProfile()){
  if (k.startsWith('japrec_')){ const id = k.slice(7), m = p && japMantras(p).find(x => x.id === id); return 'Jap - ' + (m?.name || id); }
  const id = k.replace(/^medrec_/, '');
  if (id.startsWith('yoga_')) return 'Yoga - ' + (POSES[id.slice(5)]?.en || id.slice(5));
  if (id.startsWith('bija_')){ const ck = id.slice(5), st = MEDS.chakra?.steps.find(x => x.k === ck); return 'Chakra bija - ' + (st?.bija || ck); }
  const cut = id.indexOf('_'), mk = id.slice(0, cut), sk = id.slice(cut + 1), M = MEDS[mk], ix = M ? M.steps.findIndex(x => x.k === sk) : -1;
  return (M ? M.name : mk) + ' - ' + (ix >= 0 ? String(ix + 1).padStart(2, '0') + ' ' + M.steps[ix].t : sk);
}
async function myRecordings(){
  const keys = (await idbKeys('meta').catch(() => [])).map(String).filter(k => /^(japrec_|medrec_)/.test(k)).sort(), list = [];
  for (const k of keys){ const r = await idbGet('meta', k).catch(() => null); if (r?.blob) list.push({ k, name: fileSafe(recName(k)), blob: r.blob }); }
  return list;
}
async function saveRecording(k){
  const r = await idbGet('meta', k).catch(() => null); if (!r?.blob) return toast('That recording isn\'t on this device');
  toast('Preparing…'); const o = vOpts(), name = fileSafe(recName(k));
  const out = vPlain(o) ? r.blob : await processVoice(r.blob, o).catch(() => r.blob);
  offerFile(out, `${name}.${out === r.blob ? audioExt(r.blob.type) : 'wav'}`, vPlain(o) ? 'Your recording as recorded.' : 'As you hear it in the app, with your pitch, speed and echo settings.');
}
async function saveAllRecordings(){
  const list = await myRecordings(); if (!list.length) return toast('No recordings on this device yet');
  const o = vOpts(), files = []; let k = 0;
  for (const r of list){ toast(`Preparing ${++k} of ${list.length}…`);
    files.push({ name: `originals/${r.name}.${audioExt(r.blob.type)}`, blob: r.blob });
    if (!vPlain(o)){ const out = await processVoice(r.blob, o).catch(() => null); if (out && out !== r.blob) files.push({ name: `${r.name}.wav`, blob: out }); } }   // if one can't be processed, its original is still in the zip
  offerFile(await makeZip(files), `My recordings ${localKey(new Date())}.zip`, `${list.length} recording${list.length > 1 ? 's' : ''}${vPlain(o) ? '' : ': each as you hear it in the app, plus the untouched originals in a folder'}. To put one back, use "Use an audio file…" in Jap Mala.`);
}
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++){ let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u){ let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
/* a plain .zip (stored, no compression; audio doesn't compress anyway) that every phone and computer can open */
async function makeZip(files){
  const enc = new TextEncoder(), parts = [], cd = [], d = new Date(); let off = 0;
  const dt = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(), tm = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  for (const f of files){
    const data = new Uint8Array(await f.blob.arrayBuffer()), nm = enc.encode(f.name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); [[0, 0x04034b50, 4], [4, 20, 2], [6, 0x0800, 2], [8, 0, 2], [10, tm, 2], [12, dt, 2], [14, crc, 4], [18, data.length, 4], [22, data.length, 4], [26, nm.length, 2], [28, 0, 2]].forEach(([o, v, z]) => z === 4 ? h.setUint32(o, v, true) : h.setUint16(o, v, true));
    const c = new DataView(new ArrayBuffer(46)); [[0, 0x02014b50, 4], [4, 20, 2], [6, 20, 2], [8, 0x0800, 2], [10, 0, 2], [12, tm, 2], [14, dt, 2], [16, crc, 4], [20, data.length, 4], [24, data.length, 4], [28, nm.length, 2], [30, 0, 2], [32, 0, 2], [34, 0, 2], [36, 0, 2], [38, 0, 4], [42, off, 4]].forEach(([o, v, z]) => z === 4 ? c.setUint32(o, v, true) : c.setUint16(o, v, true));
    parts.push(h, nm, data); cd.push(c, nm); off += 30 + nm.length + data.length;
  }
  const size = cd.reduce((s, x) => s + x.byteLength, 0), e = new DataView(new ArrayBuffer(22));
  e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cd, e], { type: 'application/zip' });
}
/* hand a file to the person: a small sheet with a Save button (iPhone only allows "Save to Files" straight from a tap) */
function offerFile(blob, name, note = ''){
  S.offer = { blob, name }; clearTimeout(toast.t); if ($('#toast')) $('#toast').hidden = true;   // "Preparing…" is done
  let d = $('#filedlg'); if (!d){ d = document.createElement('dialog'); d.id = 'filedlg'; document.body.appendChild(d); }
  d.innerHTML = `<h2>Ready to save</h2><p><b>${esc(name)}</b> <span class="mute">· ${fmtBytes(blob.size)}</span></p>${note ? `<p class="mute" style="font-size:.85rem">${esc(note)}</p>` : ''}
    <p class="mute" style="font-size:.82rem">On iPhone choose <b>Save to Files</b>; iCloud Drive keeps it safe and on your other devices.</p>
    <div class="row" style="justify-content:flex-end;margin-top:.8rem"><button class="btn" data-act="fileclose">Close</button><button class="btn pri" data-act="filesave">⬇ Save</button></div>`;
  if (!d.open) d.showModal();
}
async function fileSave(){
  const { blob, name } = S.offer || {}; if (!blob) return; const d = $('#filedlg');
  if (matchMedia('(pointer: coarse)').matches){ try { const f = new File([blob], name, { type: blob.type }); if (navigator.canShare?.({ files: [f] })){ await navigator.share({ files: [f] }); d?.close(); return; } } catch (err){ if (err?.name === 'AbortError') return; } }
  const u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  d?.close(); toast('Saved to your downloads');
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  vsaveall: async b => { b.disabled = true; try { await saveAllRecordings(); } finally { b.disabled = false; } },
  filesave: async () => fileSave(),
  fileclose: async () => { $('#filedlg')?.close(); S.offer = null; },
});
onChange(async e => {
  const k = { vdepth: 'fp_vdepth', vspeed: 'fp_vspeed', vecho: 'fp_vecho', vclean: 'fp_vclean' }[e.target.id]; if (!k) return false;
  store.set(k, e.target.type === 'checkbox' ? (e.target.checked ? '1' : '0') : e.target.value); voiceCacheClear();
  const mm = japMantra(curProfile()); if (S.japRecs.has(mm.id)) japRecUrl(mm.id);
  const o = vOpts(); toast(vPlain(o) ? 'Your recordings play exactly as recorded' : 'Your recordings will play: ' + [VDEPTH[o.depth][1], o.speed !== 1 ? VSPEED.find(x => Number(x[0]) === o.speed)?.[1] : '', o.echo !== '0' ? VECHO.find(x => x[0] === o.echo)[1].toLowerCase() + ' echo' : '', o.clean ? 'cleaned' : ''].filter(x => x && x !== 'Natural').join(', ') || 'natural, cleaned');
  return true;
});

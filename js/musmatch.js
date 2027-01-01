/* =================== FIND SIMILAR MUSIC ===================
   Listens to the music of one of your subliminals (a Drive file or one on this device) ON THIS DEVICE and describes it:
   the main tone and tuning (432 / 440, 528, Om 136.1 Hz …), a binaural beat (left and right ears slightly apart) or an
   isochronic pulse, a steady tempo or none, warm or bright, and a steady noise bed (white / pink / brown, rain, ocean).
   Then: the closest built-in sounds and free pieces, "Make a match" (sets the Subliminal maker's sound and tones), and
   search words for free music sites (only those words leave the phone, never the audio).
   YouTube can't be analysed (the app can't reach its audio, and taking it would break YouTube's rules).
   How: the file is decoded at 11 025 Hz; six 20-second stretches spread over it are measured with 32 768-point FFTs
   (0.34 Hz steps) for each ear, plus a 100-per-second loudness curve for pulses, tempo and waves. Estimates, not exact.
   Results are kept per file (IndexedDB 'mm_<id>') so a second look is instant. */
const MM_SR = 11025, MM_N = 32768;
function mmFFT(re, im){   // in place, radix-2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++){ let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j){ [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1){ const a = -2 * Math.PI / len, wr = Math.cos(a), wi = Math.sin(a);
    for (let i = 0; i < n; i += len){ let cr = 1, ci = 0;
      for (let k = 0; k < len / 2; k++){ const p = i + k, q = p + len / 2, tr = re[q] * cr - im[q] * ci, ti = re[q] * ci + im[q] * cr;
        re[q] = re[p] - tr; im[q] = im[p] - ti; re[p] += tr; im[p] += ti; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } } }
}
const MM_HANN = (() => { const w = new Float64Array(MM_N); for (let i = 0; i < MM_N; i++) w[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (MM_N - 1)); return w; })();
function mmSpec(x, at, acc){
  const re = new Float64Array(MM_N), im = new Float64Array(MM_N);
  for (let i = 0; i < MM_N; i++) re[i] = (x[at + i] || 0) * MM_HANN[i];
  mmFFT(re, im); for (let k = 0; k < MM_N / 2; k++) acc[k] += Math.hypot(re[k], im[k]);
}
const mmBin = f => Math.round(f * MM_N / MM_SR), mmHz = k => k * MM_SR / MM_N;
function mmMedian(a, lo, hi){ const s = Array.from(a.subarray(Math.max(0, lo), Math.min(a.length, hi))).sort((x, y) => x - y); return s[s.length >> 1] || 1e-9; }
/* the strongest clear peaks between two frequencies: [{f, v, prom}] */
function mmPeaks(S, f0, f1, max = 8){
  const out = [], k0 = mmBin(f0), k1 = mmBin(f1);
  for (let k = k0 + 1; k < k1; k++){ if (S[k] <= S[k - 1] || S[k] < S[k + 1]) continue;
    const prom = S[k] / mmMedian(S, k - 60, k + 60); if (prom < 6) continue;
    const a = S[k - 1], b = S[k], c = S[k + 1], d = (a - c) / (2 * (a - 2 * b + c) || 1);   // parabolic: the true peak between bins
    out.push({ f: mmHz(k + d), v: b, prom, k }); }
  out.sort((x, y) => y.v - x.v); const keep = [];
  for (const p of out){ if (keep.every(q => Math.abs(q.f - p.f) > 1.2)) keep.push(p); if (keep.length >= max) break; }
  return keep;
}
function mmEnvelope(m, a, n, rate = 100){   // loudness curve, rate per second
  const hop = Math.round(MM_SR / rate), e = new Float64Array(Math.floor(n / hop));
  for (let j = 0; j < e.length; j++){ let s = 0; for (let i = 0; i < hop; i++){ const v = m[a + j * hop + i] || 0; s += v * v; } e[j] = Math.sqrt(s / hop); }
  return e;
}
function mmEnvPeak(e, rate, f0, f1){   // strongest steady rhythm in the loudness curve (Hz), with how clear it is
  let n = 1; while (n < e.length) n <<= 1; const re = new Float64Array(n), im = new Float64Array(n);
  const mean = e.reduce((a, b) => a + b, 0) / e.length; for (let i = 0; i < e.length; i++) re[i] = (e[i] - mean) * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (e.length - 1)));
  mmFFT(re, im); const mag = new Float64Array(n / 2); for (let k = 0; k < n / 2; k++) mag[k] = Math.hypot(re[k], im[k]);
  const k0 = Math.max(1, Math.round(f0 * n / rate)), k1 = Math.min(n / 2 - 2, Math.round(f1 * n / rate)); let best = k0;
  for (let k = k0; k <= k1; k++) if (mag[k] > mag[best]) best = k;
  const med = mmMedian(mag, k0, k1 + 1); return { f: best * rate / n, clear: mag[best] / (med || 1e-9) };
}
function mmTempo(e, rate){   // beats per minute from onsets, if there is a steady beat
  const on = new Float64Array(e.length); for (let i = 1; i < e.length; i++) on[i] = Math.max(0, e[i] - e[i - 1]);
  const m = on.reduce((a, b) => a + b, 0) / on.length; for (let i = 0; i < on.length; i++) on[i] -= m;
  let z = 0; for (let i = 0; i < on.length; i++) z += on[i] * on[i]; if (!z) return null;
  let best = 0, lagB = 0; for (let lag = Math.round(rate * 0.33); lag <= Math.round(rate * 1.25); lag++){ let s = 0; for (let i = lag; i < on.length; i++) s += on[i] * on[i - lag]; if (s > best){ best = s; lagB = lag; } }
  const clear = best / z; return clear > 0.28 ? { bpm: Math.round(60 * rate / lagB), clear } : null;
}
const MM_NOTES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const MM_SPECIAL = [[136.1, 'Om tone (136.1 Hz)'], [174, '174 Hz'], [285, '285 Hz'], [396, '396 Hz'], [417, '417 Hz'], [432, '432 Hz'], [528, '528 Hz'], [639, '639 Hz'], [741, '741 Hz'], [852, '852 Hz'], [963, '963 Hz'], [111, '111 Hz']];
/* all the measurements, from decoded audio (left, right at MM_SR) */
function mmAnalyse(L, R){
  const len = L.length, secs = len / MM_SR, M = new Float32Array(len); for (let i = 0; i < len; i++) M[i] = (L[i] + R[i]) / 2;
  const win = Math.min(20 * MM_SR, Math.max(MM_N, len - 1)), starts = [];
  const n = Math.max(1, Math.min(6, Math.floor(len / win))), span = len * 0.9 - win;
  for (let i = 0; i < n; i++) starts.push(Math.max(0, Math.round(len * 0.05 + (n > 1 ? span * i / (n - 1) : 0))));
  const SL = new Float64Array(MM_N / 2), SR = new Float64Array(MM_N / 2); let frames = 0;
  for (const a of starts) for (let at = a; at + MM_N <= Math.min(len, a + win); at += MM_N / 2){ mmSpec(L, at, SL); mmSpec(R, at, SR); frames++; }
  if (!frames) throw new Error('the file is too short to measure');
  const S = new Float64Array(MM_N / 2); for (let k = 0; k < S.length; k++) S[k] = (SL[k] + SR[k]) / 2;
  const peaks = mmPeaks(S, 45, 1200, 10);
  // binaural: a tone much louder in one ear, with its partner a few hertz away in the other
  let bin = null;
  for (const p of mmPeaks(SL, 40, 1000, 12)){
    if (SR[p.k] / SL[p.k] > 0.4) continue;
    for (const q of mmPeaks(SR, Math.max(38, p.f - 40), p.f + 40, 12)){ const d = Math.abs(q.f - p.f);
      if (d >= 0.7 && d <= 40 && SL[q.k] / SR[q.k] < 0.4 && (!bin || p.v + q.v > bin.v)) bin = { carrier: Math.min(p.f, q.f), beat: d, v: p.v + q.v }; } }
  // loudness curve: isochronic pulses (fast, clear), tempo, slow swells (waves)
  let iso = null, tempo = null, swell = 0, dyn = 0;
  const envs = starts.map(a => mmEnvelope(M, a, Math.min(win, len - a)));
  const slow = mmEnvelope(M, 0, len, 10); if (slow.length > 300){ const sp = mmEnvPeak(slow, 10, 0.05, 0.35); swell = sp.clear; }
  { const m = slow.reduce((a, b) => a + b, 0) / (slow.length || 1); dyn = Math.sqrt(slow.reduce((a, b) => a + (b - m) ** 2, 0) / (slow.length || 1)) / (m || 1); }
  // pulses: a clear fast rhythm (3–40 Hz) that dips deep each time (two tones a few hertz apart only wobble, they don't dip)
  const depth = e => { const s = Array.from(e).sort((a, b) => a - b), hi = s[Math.floor(s.length * 0.95)] || 1e-9; return (hi - s[Math.floor(s.length * 0.05)]) / hi; };
  const ip = envs.map(e => ({ ...mmEnvPeak(e, 100, 3, 40), d: depth(e) })).sort((x, y) => y.clear - x.clear)[0];
  // …and isn't the overtone of a slower musical beat (notes that ring and fade also dip deep)
  const bp = envs.map(e => mmEnvPeak(e, 100, 0.6, 3)).sort((x, y) => y.clear - x.clear)[0], ratio = ip && bp ? ip.f / bp.f : 0;
  const beatish = bp && bp.clear > 8 && Math.abs(ratio - Math.round(ratio)) < 0.08;
  if (ip && ip.clear > 18 && ip.d > 0.75 && !beatish) iso = { rate: Math.round(ip.f * 10) / 10 };
  // a steady beat needs real loudness changes, and isn't just the pulses counted slower
  const tp = envs.map(e => mmTempo(e, 100)).filter(Boolean);
  if (!iso && dyn > 0.08 && tp.length >= Math.ceil(envs.length / 2)) tempo = tp.sort((x, y) => y.clear - x.clear)[0];
  // brightness and noise
  let num = 0, den = 0; for (let k = mmBin(40); k < mmBin(5000); k++){ num += mmHz(k) * S[k]; den += S[k]; } const centroid = num / (den || 1);
  let lg = 0, ar = 0, cnt = 0; for (let k = mmBin(1000); k < mmBin(5000); k++){ lg += Math.log(S[k] + 1e-12); ar += S[k]; cnt++; } const flat = Math.exp(lg / cnt) / (ar / cnt || 1);
  let sx = 0, sy = 0, sxx = 0, sxy = 0, c2 = 0; for (let f = 200; f < 5000; f *= 1.06){ const x = Math.log(f), y = Math.log(S[mmBin(f)] + 1e-12); sx += x; sy += y; sxx += x * x; sxy += x * y; c2++; }
  const slope = (c2 * sxy - sx * sy) / (c2 * sxx - sx * sx);
  // tuning and named tones
  let cs = 0, cc = 0, wsum = 0; for (const p of peaks.slice(0, 6)){ const c = 1200 * Math.log2(p.f / 440), off = ((c % 100) + 150) % 100 - 50, w = p.v, a = off / 100 * 2 * Math.PI; cs += Math.sin(a) * w; cc += Math.cos(a) * w; wsum += w; }
  const offMean = wsum ? Math.atan2(cs, cc) / (2 * Math.PI) * 100 : 0, conc = wsum ? Math.hypot(cs, cc) / wsum : 0;
  const tuning = conc > 0.6 && peaks.length >= 2 ? Math.abs(offMean + 31.8) < 9 ? 432 : Math.abs(offMean) < 9 ? 440 : null : null;
  const named = []; for (const p of peaks.slice(0, 4)) for (const [f, t] of MM_SPECIAL) if (Math.abs(p.f - f) / f < 0.004 && !named.includes(t)) named.push(t);
  const notBin = p => !bin || (Math.abs(p.f - bin.carrier) > 1.5 && Math.abs(p.f - bin.carrier - bin.beat) > 1.5);   // the binaural tones aren't the music's key
  const root = peaks.filter(p => p.f < 400 && notBin(p)).sort((x, y) => y.v - x.v)[0] || peaks.find(notBin) || peaks[0];
  const note = root ? MM_NOTES[((Math.round(12 * Math.log2(root.f / 440) + 9) % 12) + 12) % 12] : '';
  const noisy = flat > 0.3, tonal = peaks.length >= 2 && peaks[0].prom > 12;
  const noise = !noisy ? '' : swell > 8 ? 'ocean' : slope > -0.35 ? (centroid > 1800 ? 'rain' : 'white') : slope > -0.8 ? 'pink' : 'brown';
  return { secs: Math.round(secs), peaks: peaks.slice(0, 6).map(p => Math.round(p.f * 10) / 10), root: root ? Math.round(root.f * 10) / 10 : null, note, tuning, named, bin: bin && { carrier: Math.round(bin.carrier), beat: Math.round(bin.beat * 10) / 10 },
    iso, tempo: tempo && tempo.bpm, centroid: Math.round(centroid), flat: Math.round(flat * 100) / 100, slope: Math.round(slope * 100) / 100, noise, tonal, swell: Math.round(swell), dyn: Math.round(dyn * 100) / 100 };
}
const mmWave = b => b < 4 ? ['delta', 'Delta (sleep)'] : b < 8 ? ['theta', 'Theta (deep meditation)'] : b < 13 ? ['alpha', 'Alpha (relaxed)'] : b < 30 ? ['beta', 'Beta (alert)'] : ['gamma', 'Gamma'];
function mmWords(r){   // the profile in plain words
  const parts = [];
  parts.push(r.tempo ? `steady beat around ${r.tempo} BPM` : 'no steady beat');
  parts.push(r.centroid < 650 ? 'warm and deep' : r.centroid < 1500 ? 'soft, balanced' : 'bright, shimmering');
  if (r.tonal) parts.push(`built on ${r.note}${r.root ? ` (${r.root} Hz)` : ''}`);
  if (r.named.length) parts.push(r.named.join(', '));
  if (r.tuning) parts.push(r.tuning === 432 ? 'tuned to A = 432 Hz' : 'standard tuning (A = 440)');
  if (r.bin) parts.push(`binaural beat ${r.bin.beat} Hz · ${mmWave(r.bin.beat)[1]} on a ${r.bin.carrier} Hz tone`);
  if (r.iso) parts.push(`pulsing at ${r.iso.rate} Hz (isochronic) · ${mmWave(r.iso.rate)[1]}`);
  if (r.noise) parts.push({ ocean: 'waves (slow swells in noise)', rain: 'rain-like noise', white: 'white noise', pink: 'soft pink noise', brown: 'deep brown noise' }[r.noise]);
  return parts;
}
/* how well each built-in sound fits (0–100) */
function mmRank(r){
  const near = (f, t = 0.02) => r.peaks.some(p => [f, f / 2, f * 2, f / 4].some(x => Math.abs(p - x) / x < t));
  const calm = !r.tempo ? 1 : 0.3, warm = r.centroid < 900 ? 1 : 0.5;
  const s = {
    f432: (near(432, 0.004) ? 60 : 0) + (r.tuning === 432 ? 25 : 0) + (r.tonal ? 10 : 0) * calm,
    f528: (near(528, 0.004) ? 75 : 0) + (r.tonal ? 10 : 0) * calm,
    om: (near(136.1, 0.006) ? 70 : 0) + (r.tonal ? 10 : 0) * calm,
    tanpura: (r.tonal ? 35 : 0) + (near(138.6, 0.02) || near(130.8, 0.02) ? 30 : 0) + (r.tempo ? 0 : 10) + (r.centroid > 500 && r.centroid < 1400 ? 10 : 0),
    drone: (r.tonal ? 40 : 0) * calm * warm + (r.noise ? 0 : 15) + (near(110, 0.02) ? 20 : 0),
    pad: (r.tonal ? 45 : 0) * calm + (r.centroid < 1400 ? 15 : 0) + (r.peaks.length >= 4 ? 15 : 0),
    keys: (r.tempo ? 25 : 0) + (r.tonal ? 25 : 0) + (r.dyn > 0.15 ? 15 : 0),
    bowls: (r.tonal && r.dyn > 0.12 ? 35 : 0) + (r.peaks.some(p => p > 300 && p < 900) ? 20 : 0) + (r.tempo ? 0 : 10),
    bells: (r.tonal && r.centroid > 1200 ? 35 : 0) + (r.dyn > 0.15 ? 15 : 0),
    rain: r.noise === 'rain' ? 85 : r.noise === 'white' ? 45 : 0, ocean: r.noise === 'ocean' ? 90 : r.swell > 5 ? 35 : 0,
    white: r.noise === 'white' ? 75 : 0, pink: r.noise === 'pink' ? 80 : 0, brown: r.noise === 'brown' ? 80 : 0,
    river: r.noise && r.centroid > 1200 ? 40 : 0, forest: r.centroid > 2200 && !r.tonal ? 30 : 0, night: 0,
  };
  return Object.entries(s).map(([k, v]) => [k, Math.min(100, Math.round(v))]).filter(([, v]) => v > 20).sort((a, b) => b[1] - a[1]);
}
function mmFree(r){   // the free pieces on the Get music shelf that fit
  if (typeof GM_TRACKS === 'undefined') return [];
  return r.tempo || r.dyn > 0.18 ? GM_TRACKS.filter(t => /piano|Satie/i.test(t.d)).slice(0, 2) : GM_TRACKS.filter(t => /ambient|pad/i.test(t.d));
}
function mmSearch(r){
  const w = [r.named.find(x => /Hz/.test(x))?.replace(/ \(.*\)/, '') || (r.tuning === 432 ? '432 Hz' : ''), r.bin ? mmWave(r.bin.beat)[0] + ' binaural' : r.iso ? 'isochronic' : '', r.tempo ? 'calm piano' : 'ambient drone', r.noise && r.noise !== 'white' ? r.noise : '', 'meditation'].filter(Boolean).join(' ');
  const q = encodeURIComponent(w);
  return { w, links: [['Pixabay Music', `https://pixabay.com/music/search/${encodeURIComponent(w.replace(/\s+/g, ' '))}/`], ['Free Music Archive', `https://freemusicarchive.org/search?quicksearch=${q}`], ['YouTube (no copyright)', `https://www.youtube.com/results?search_query=${q}+no+copyright`]] };
}

/* ---------- getting the audio ---------- */
async function mmBlob(it, onp){
  if (it.type === 'youtube') throw new Error('YouTube videos can\'t be analysed: the app can\'t reach their sound, and taking it would break YouTube\'s rules. It works for Drive files and files on this device.');
  if (it.type === 'local'){ const b = await idbGet('files', it.id).catch(() => null); if (b) return b; throw new Error('That file isn\'t on this device any more.'); }
  const copy = await idbGet('files', copyKey(it.id)).catch(() => null); if (copy) return copy;
  if (S.offline || navigator.onLine === false) throw new Error('Connect to the internet to read it from Drive (or save it to this device first).');
  if (!tokenValid()) throw new Error('Sign in to Google first, then try again.');
  const r = await api(`${API}/files/${encodeURIComponent(it.id)}?alt=media&supportsAllDrives=true`);
  const total = Number(r.headers.get('content-length')) || Number(it.size) || 0, rd = r.body?.getReader?.();
  if (!rd) return r.blob();
  const parts = []; let got = 0; for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onp?.(got, total); }
  return new Blob(parts);
}
async function mmRun(it){
  const key = 'mm_' + (it.type === 'local' ? it.id : it.id), old = await idbGet('meta', key).catch(() => null);
  if (old?.r && old.v === 2) return old.r;
  const step = t => { const el = document.getElementById('mmstep'); if (el) el.textContent = t; };
  step('Getting the file…');
  const blob = await mmBlob(it, (g, t) => step(`Getting the file… ${t ? Math.round(100 * g / t) + '%' : Math.round(g / 1e6) + ' MB'}`));
  step('Decoding the sound…'); await new Promise(r => setTimeout(r, 30));
  const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!Ctx) throw new Error('this browser can\'t decode audio');
  let buf; try { buf = await new Ctx(2, MM_SR, MM_SR).decodeAudioData(await blob.arrayBuffer()); } catch { throw new Error('the sound in this file couldn\'t be decoded here'); }
  step('Listening…'); await new Promise(r => setTimeout(r, 30));
  const L = buf.getChannelData(0), R = buf.numberOfChannels > 1 ? buf.getChannelData(1) : L;
  const r = mmAnalyse(L, R); idbPut('meta', key, { r, v: 2, at: Date.now() }).catch(() => {});
  return r;
}

/* ---------- the dialog ---------- */
function mmDlg(html){
  let d = document.getElementById('mmdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'mmdlg'; d.className = 'shdlg mmdlg'; d.setAttribute('aria-label', 'Find similar music'); document.body.append(d); }
  let box = d.querySelector('.shwrap'); if (!box){ box = document.createElement('div'); box.className = 'shwrap'; d.prepend(box); }
  box.innerHTML = html; if (!d.open) try { d.showModal(); } catch { d.setAttribute('open', ''); } return d;
}
const mmClose = () => { const d = document.getElementById('mmdlg'); if (d?.open) d.close(); };
const mmBedName = k => (SB_BEDS.find(b => b[0] === k) || [, k])[1];
function mmResultHTML(it, r){
  S.mmLast = { it, r }; const rank = mmRank(r).slice(0, 4), free = mmFree(r), sr = mmSearch(r), words = mmWords(r);
  return `<p class="mute">🎼 The music of</p><h2>${esc(it.name || it.title || 'this file')}</h2>
    <ul class="mmprof">${words.map(w => `<li>${esc(w)}</li>`).join('')}</ul>
    <p class="mute cxsmall">Measured on this device from ${Math.round(r.secs / 60)} min of audio. Estimates: clean drones measure well, busy music less so.</p>
    <h3>Closest built-in sounds</h3>
    ${rank.length ? `<ul class="mmrank">${rank.map(([k, v]) => `<li><span>${esc(mmBedName(k))}</span><span class="mmbar"><i style="width:${v}%"></i></span><button class="btn sm" data-act="mmuse" data-k="${k}">Use</button></li>`).join('')}</ul>` : '<p class="mute cxsmall">None of the built-in sounds is close.</p>'}
    ${free.length ? `<h3>Free pieces that fit</h3><ul class="mmrank">${free.map(t => `<li><span>${esc(t.t)} <span class="mute">· ${esc(t.d)}</span></span><button class="btn sm" data-act="mmuse" data-k="gm:${t.id}">Use</button></li>`).join('')}</ul>` : ''}
    <div class="row mmbtns"><button class="btn pri" data-act="mmmatch">✨ Make a match in the Subliminal maker</button></div>
    <h3>Search free music</h3><p class="mute cxsmall">Only these words are sent: <b>${esc(sr.w)}</b></p>
    <div class="row mmbtns">${sr.links.map(([n, u]) => `<a class="btn sm" href="${esc(u)}" target="_blank" rel="noopener">${esc(n)} ↗</a>`).join('')}</div>
    <div class="row mmbtns"><button class="btn" data-act="mmclose">Close</button></div>`;
}
async function mmOpen(it){
  if (!it) return toast('Nothing to listen to');
  mmDlg(`<p class="mute">🎼 Find similar music</p><h2>${esc(it.name || it.title || '')}</h2><p id="mmstep" class="mmstep" aria-live="polite">Starting…</p><p class="mute cxsmall">This happens on this device. Long videos take a minute.</p><div class="row mmbtns"><button class="btn" data-act="mmclose">Cancel</button></div>`);
  const run = S.mmRun = (S.mmRun || 0) + 1;
  try { const r = await mmRun(it); if (run === S.mmRun && document.getElementById('mmdlg')?.open) mmDlg(mmResultHTML(it, r)); }
  catch (e){ if (run === S.mmRun) mmDlg(`<p class="mute">🎼 Find similar music</p><h2>${esc(it.name || '')}</h2><p>${esc(e.message)}</p><div class="row mmbtns"><button class="btn" data-act="mmclose">Close</button></div>`); }
}
/* the list to choose from in the Subliminal maker: your catalog's subliminal sections first, then other linked files */
function mmPickHTML(){
  const secs = (S.cfg?.catalog?.sections || []), rows = [], seen = new Set();
  const add = (ci, it) => { if (!it || seen.has(it.num)) return; seen.add(it.num); rows.push(`<li><button class="mmpick" data-act="mmpick" data-n="${esc(String(it.num))}"><b>${esc(ci?.title || it.name || it.title || "")}</b><span class="mute">${it.type === 'youtube' ? 'YouTube · can\'t be analysed' : it.type === 'local' ? 'on this device' : 'Drive'}</span></button></li>`); };
  for (const sec of secs.filter(s => /sublim/i.test(s.title))) for (const ci of sec.items){ const r = resolveLink(ci.link); if (r?.kind === 'item') add(ci, r.item); }
  for (const it of [...(S.cfg?.items || []), ...(S.dev || [])].filter(x => /sublim/i.test(x.name || x.title || ''))) add(null, it);
  return `<p class="mute">🎼 Find similar music</p><h2>Which subliminal?</h2>${rows.length ? `<ul class="mmpicks">${rows.join('')}</ul>` : '<p class="mute">No subliminals with a file yet: link them in the catalog, or open one in the player and tap 🎼 there.</p>'}<div class="row mmbtns"><button class="btn" data-act="mmclose">Close</button></div>`;
}
onAct({
  mmcur: async () => { const it = curItem?.(); mmOpen(it); },
  mmchoose: async () => mmDlg(mmPickHTML()),
  mmpick: async b => { const it = itemByNum(Number(b.dataset.n) || b.dataset.n); mmOpen(it); },
  mmclose: async () => { S.mmRun = (S.mmRun || 0) + 1; mmClose(); },
  mmuse: async b => { const k = b.dataset.k; sbSave({ bed: k, bmode: 'one' }); mmClose(); mmToSb(); toast(`Sound set to ${k.startsWith('gm:') ? gmName(k) : mmBedName(k)}`); },
  mmmatch: async () => { const x = S.mmLast; if (!x) return; const r = x.r, best = mmRank(r)[0]?.[0] || 'pad', beat = r.bin?.beat || r.iso?.rate;
    const w = beat ? Object.entries(SB_WAVES).sort((a, c) => Math.abs(a[1][0] - beat) - Math.abs(c[1][0] - beat))[0][0] : null;
    sbSave({ bed: best, bmode: 'one', tone: r.bin ? 'bin' : r.iso ? 'iso' : 'off', ...(w ? { wave: w } : {}) }); mmClose(); mmToSb();
    toast(`Matched: ${mmBedName(best)}${r.bin ? ' + binaural ' + SB_WAVES[w][1] : r.iso ? ' + isochronic ' + SB_WAVES[w][1] : ''}`, 5000); },
});
function mmToSb(){ store.set(prefKey('pxtab'), 'sub'); try { plSheet(false); if (curItem()) plMinimise(); } catch {} if (navStyle() === 'classic'){ S.tab = 'breathe'; S.psub = 'sub'; } else setView('breathe:sub'); render(); }

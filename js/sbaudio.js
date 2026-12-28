/* =================== SUBLIMINAL MAKER · the audio engine ===================
   Everything is made on this phone, two seconds at a time, so a 60-minute track never needs more than a few
   seconds of audio in memory: the sound bed (generated drones, tanpura, bowls, bells, rain, ocean, river, noise,
   or your own music, looped), optional binaural or isochronic tones, and your affirmation recordings laid out in
   up to three layers (cleaned, sped up without changing pitch, optionally deeper, alternating ears). Each block
   goes straight to the encoder: AAC in an .m4a file where the browser can encode it (WebCodecs + mp4-muxer),
   otherwise a WAV file. Previews use the same code into a short buffer. */
const SB_SR = 44100, SB_VSR = 22050;   // output rate; voice is prepared at half rate (speech needs nothing above 11 kHz)
const SB_TAB = (() => { const N = 4096, t = new Float32Array(N + 1); for (let i = 0; i <= N; i++) t[i] = Math.sin(2 * Math.PI * i / N); return t; })();
const sbSinAt = p => SB_TAB[((p - Math.floor(p)) * 4096) | 0];
function sbRng(seed){ return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const sbPan = p => [Math.cos((p + 1) * Math.PI / 4), Math.sin((p + 1) * Math.PI / 4)];
function sbBiq(type, f, q, sr){   // RBJ biquad, one channel, keeps its state between blocks
  const w = 2 * Math.PI * f / sr, c = Math.cos(w), s = Math.sin(w), a = s / (2 * (q || 0.707)); let b0, b1, b2;
  if (type === 'lowpass'){ b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; } else if (type === 'highpass'){ b0 = (1 + c) / 2; b1 = -(1 + c); b2 = b0; } else { b0 = a; b1 = 0; b2 = -a; }
  const a0 = 1 + a, a1 = -2 * c / a0, a2 = (1 - a) / a0; b0 /= a0; b1 /= a0; b2 /= a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  return x => { const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y; };
}

/* ---------- sound beds: each is fill(L, R, n, fa, E) adding into L/R for absolute frames fa…fa+n, scaled by E[i] ---------- */
function sbOsc(parts, sr, fa0){   // [freq, amp, lfo rate, lfo depth, pan]
  const ph = parts.map(p => p[0] * fa0 / sr % 1), lp = parts.map(p => p[2] * fa0 / sr % 1), pans = parts.map(p => sbPan(p[4] || 0));
  return (L, R, n, fa, E) => { for (let k = 0; k < parts.length; k++){ const [f, a, lr, ld] = parts[k], inc = f / sr, linc = lr / sr, [pl, pr] = pans[k]; let p = ph[k], q = lp[k];
    for (let i = 0; i < n; i++){ const s = SB_TAB[(p * 4096) | 0] * (a + ld * SB_TAB[(q * 4096) | 0]) * E[i]; L[i] += s * pl; R[i] += s * pr; p += inc; if (p >= 1) p -= 1; q += linc; if (q >= 1) q -= 1; }
    ph[k] = p; lp[k] = q; } };
}
function sbHits(hits){   // pre-made sound buffers placed in time: [{ f0, buf, g, pan }]
  hits.sort((a, b) => a.f0 - b.f0); for (const h of hits) [h.pl, h.pr] = sbPan(h.pan || 0); let from = 0;
  return (L, R, n, fa, E) => { while (from < hits.length && hits[from].f0 + hits[from].buf.length <= fa) from++;
    for (let j = from; j < hits.length && hits[j].f0 < fa + n; j++){ const h = hits[j], a = Math.max(fa, h.f0), b = Math.min(fa + n, h.f0 + h.buf.length);
      for (let x = a; x < b; x++){ const v = h.buf[x - h.f0] * h.g * E[x - fa]; L[x - fa] += v * h.pl; R[x - fa] += v * h.pr; } } };
}
function sbStrike(sr, f, partials, dur, att = 0.03){   // a bowl or bell: inharmonic partials, each pair slightly detuned so it shimmers
  const n = Math.round(dur * sr), b = new Float32Array(n), tau = dur / 7.6;
  for (const [m, v] of partials){ for (const dt of [-0.4, 0.4]){ const inc = (f * m + dt) / sr, tk = tau / Math.sqrt(m); let p = Math.random();
    for (let i = 0; i < n; i++){ const t = i / sr; b[i] += SB_TAB[(p * 4096) | 0] * v * 0.5 * Math.exp(-t / tk) * Math.min(1, t / att); p += inc; if (p >= 1) p -= 1; } } }
  return b;
}
function sbPluck(sr, f){   // tanpura string: bright harmonics that bloom and fade (the jawari buzz)
  const dur = 5.2, n = Math.round(dur * sr), b = new Float32Array(n);
  for (let k = 1; k <= 12; k++){ const a = Math.pow(1 / k, 0.75) * (k >= 3 && k <= 8 ? 1.4 : 1), tau = 3.4 / (1 + 0.22 * k), bloom = 0.04 + 0.05 * k, inc = f * k * (1 + 0.0004 * k) / sr; let p = Math.random();
    for (let i = 0; i < n; i++){ const t = i / sr; b[i] += SB_TAB[(p * 4096) | 0] * a * Math.exp(-t / tau) * (k >= 3 ? 1 - Math.exp(-t / bloom) * 0.8 : 1) * Math.min(1, t / 0.006); p += inc; if (p >= 1) p -= 1; } }
  return b;
}
function sbTanpura(sr, T, fa0, sa, rng){
  const notes = [0.75, 1, 1, 0.5].map(m => sbPluck(sr, sa * m)), hits = [], gap = 1.2;
  for (let t = 0, k = 0; t < T + 6; t += gap, k++) hits.push({ f0: Math.round(t * sr), buf: notes[k % 4], g: 0.16 * (0.9 + 0.2 * rng()), pan: (k % 2 ? 0.25 : -0.25) });
  return sbHits(hits.filter(h => h.f0 + h.buf.length > fa0));
}
function sbNoise(kind, filt, sr, fa0, mod){   // mod: [rate, depth] slow swell (rain, ocean, river)
  const ch = [0, 1].map(c => ({ b: [0, 0, 0, 0, 0, 0, 0], last: 0, seed: (Math.random() * 4294967295 | 0) || 12345 + c, f: filt.map(([t, f, q]) => sbBiq(t, f, q, sr)) }));
  const nf = filt.length;
  return (L, R, n, fa, E) => { for (let c = 0; c < 2; c++){ const st = ch[c], out = c ? R : L, b = st.b;
    let seed = st.seed, mv = 1;
    for (let i = 0; i < n; i++){ seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; const w = (seed >>> 0) / 2147483648 - 1; let x;
      if (mod && (i & 63) === 0) mv = 1 + mod[1] * sbSinAt(mod[0] * (fa + i) / sr + c * 0.13);
      if (kind === 'brown'){ st.last = (st.last + 0.02 * w) / 1.02; x = st.last * 3.5; }
      else if (kind === 'pink'){ b[0] = 0.99886 * b[0] + w * 0.0555179; b[1] = 0.99332 * b[1] + w * 0.0750759; b[2] = 0.969 * b[2] + w * 0.153852; b[3] = 0.8665 * b[3] + w * 0.3104856; b[4] = 0.55 * b[4] + w * 0.5329522; b[5] = -0.7616 * b[5] - w * 0.016898; x = (b[0] + b[1] + b[2] + b[3] + b[4] + b[5] + b[6] + w * 0.5362) * 0.11; b[6] = w * 0.115926; }
      else x = w * 0.5;
      for (let q = 0; q < nf; q++) x = st.f[q](x);
      out[i] += x * E[i] * mv; } st.seed = seed; } };
}
function sbLoop(L0, R0, sr){   // your own music, looped with a 2-second crossfade at the seam
  const len = L0.length, X = Math.min(Math.round(2 * sr), Math.floor(len / 4)), P = len - X;
  return (L, R, n, fa, E) => { for (let i = 0; i < n; i++){ const t = fa + i, p = t % P; let l = L0[p], r = R0[p];
    if (p < X && t >= P){ const g = p / X; l = l * g + L0[P + p] * (1 - g); r = r * g + R0[P + p] * (1 - g); }
    L[i] += l * E[i]; R[i] += r * E[i]; } };
}
/* ---------- more beds: warm pads, soft keys, nature, healing tones (all generated, no files) ---------- */
function sbPad(sr){   // four slow chords in D, 16 s each, crossfading over 5 s; every note is a detuned pair that gently breathes
  const CH = [[146.83, 220, 329.63, 369.99], [123.47, 185, 293.66, 329.63], [98, 146.83, 246.94, 369.99], [110, 164.81, 293.66, 369.99]], AM = [0.16, 0.1, 0.07, 0.05], PAN = [-0.15, 0.25, -0.35, 0.4], SEG = 16, X = 5, C = 64;
  return (L, R, n, fa, E) => { for (let i0 = 0; i0 < n; i0 += C){ const m = Math.min(C, n - i0), t = (fa + i0) / sr, u = t % (SEG * 4), idx = Math.floor(u / SEG), s = u - idx * SEG;
    const wc = s < X ? Math.sin(Math.PI / 2 * s / X) : 1, wp = s < X ? Math.cos(Math.PI / 2 * s / X) : 0;
    for (const [ci, w] of [[idx, wc], [(idx + 3) % 4, wp]]){ if (w < 0.002) continue; const ch = CH[ci];
      for (let k = 0; k < 4; k++){ const br = w * AM[k] * (1 + 0.18 * Math.sin(2 * Math.PI * (0.05 + 0.013 * k) * t + k)), [pl, pr] = sbPan(PAN[k]);
        for (const [dt, va] of [[0, 0.72], [0.09 + 0.06 * k, 0.28]]){ const f = ch[k] + dt, inc = f / sr; let p = (f * (fa + i0) / sr) % 1;   // a quieter, slightly detuned twin: slow shimmer, not a pulse
          for (let j = 0; j < m; j++){ const v = SB_TAB[(p * 4096) | 0] * br * va * E[i0 + j]; L[i0 + j] += v * pl; R[i0 + j] += v * pr; p += inc; if (p >= 1) p -= 1; } } } } } };
}
function sbKey(sr, f){   // a soft felt-piano note: harmonic partials, fast attack, long gentle decay
  const dur = 6.5, n = Math.round(dur * sr), b = new Float32Array(n);
  for (const [m, v] of [[1, 1], [2, 0.42], [3, 0.16], [4, 0.09], [5, 0.04]]){ const inc = f * m * (1 + 0.0003 * m * m) / sr, tau = 2.4 / Math.pow(m, 0.7); let p = Math.random();
    for (let i = 0; i < n; i++){ const t = i / sr; b[i] += SB_TAB[(p * 4096) | 0] * v * Math.exp(-t / tau) * Math.min(1, t / 0.005); p += inc; if (p >= 1) p -= 1; } }
  return b;
}
function sbChirp(sr, rng){   // one bird call: 2–6 quick whistled notes sweeping up or down
  const notes = 2 + Math.floor(rng() * 5), base = 2400 + rng() * 2600, out = [];
  let len = 0; const parts = []; for (let k = 0; k < notes; k++){ const d = 0.05 + rng() * 0.11, gap = 0.03 + rng() * 0.07, f1 = base * (0.85 + rng() * 0.3), f2 = f1 * (rng() < 0.5 ? 1.25 + rng() * 0.3 : 0.7 + rng() * 0.15); parts.push([len, d, f1, f2]); len += d + gap; }
  const b = new Float32Array(Math.round(len * sr) + 10);
  for (const [t0, d, f1, f2] of parts){ const a = Math.round(t0 * sr), m = Math.round(d * sr); let p = 0;
    for (let i = 0; i < m; i++){ const x = i / m, f = f1 + (f2 - f1) * x + 120 * Math.sin(2 * Math.PI * 38 * i / sr); p += f / sr; if (p >= 1) p -= 1; b[a + i] += SB_TAB[(p * 4096) | 0] * Math.sin(Math.PI * x); } }
  return b;
}
function sbCrickets(sr){   // two crickets: a ~4.5 kHz tone pulsed in short trills, at different rates and sides
  const CR = [[4480, 0.62, 26, -0.55, 0.09], [4720, 0.83, 31, 0.5, 0.07]];
  return (L, R, n, fa, E) => { for (const [f, per, pr, pan, g] of CR){ const [pl, pq] = sbPan(pan); let p = (f * fa / sr) % 1, q = (pr * fa / sr) % 1; const inc = f / sr, qinc = pr / sr;
    for (let i = 0; i < n; i++){ const t = (fa + i) / sr, c = t % per, gate = c < 0.16 ? Math.sin(Math.PI * c / 0.16) : 0;
      if (gate > 0){ const pul = Math.max(0, SB_TAB[(q * 4096) | 0]); const v = SB_TAB[(p * 4096) | 0] * pul * pul * gate * g * E[i]; L[i] += v * pl; R[i] += v * pq; }
      p += inc; if (p >= 1) p -= 1; q += qinc; if (q >= 1) q -= 1; } } };
}
const SB_BEDS = [   // [key, name, group]
  ['pad', 'Warm pads', 'Built in'], ['keys', 'Soft keys', 'Built in'], ['drone', 'Soft drone', 'Built in'], ['om', 'Om drone', 'Built in'], ['tanpura', 'Tanpura', 'Built in'], ['bowls', 'Singing bowls', 'Built in'], ['bells', 'Temple bells', 'Built in'],
  ['f432', '432 Hz', 'Healing tones'], ['f528', '528 Hz', 'Healing tones'],
  ['rain', 'Rain', 'Nature'], ['ocean', 'Ocean', 'Nature'], ['river', 'River', 'Nature'], ['forest', 'Forest birds', 'Nature'], ['night', 'Night crickets', 'Nature'],
  ['white', 'White', 'Noise'], ['pink', 'Pink', 'Noise'], ['brown', 'Brown', 'Noise'], ['none', 'No music', 'None']];
function sbMakeBed(k, sr, T, fa0, music){
  if (k === 'seq') return music?.seq ? sbSeqBed(music, sr) : null;
  const rng = sbRng(7 + fa0 % 9973);
  if (k === 'drone') return sbOsc([[110, .22, .07, .1, -.2], [164.8, .12, .05, .06, .3], [220.4, .1, .09, .05, -.4], [329.2, .04, .06, .02, .4], [110.35, .08, .04, .04, .5]], sr, fa0);
  if (k === 'om') return sbOsc([[136.1, .26, .08, .09, 0], [272.2, .1, .06, .035, -.3], [408.3, .05, .07, .02, .3], [68.05, .12, .05, .04, 0]], sr, fa0);
  if (k === 'tanpura') return sbTanpura(sr, T, fa0, 138.59, rng);
  if (k === 'pad') return sbPad(sr);
  if (k === 'f432') return sbOsc([[108, .2, .05, .06, -.2], [216, .16, .07, .05, .2], [432, .12, .06, .04, 0], [324, .06, .04, .03, -.3], [432.4, .05, .03, .02, .4]], sr, fa0);
  if (k === 'f528') return sbOsc([[132, .18, .05, .06, -.2], [264, .15, .07, .05, .2], [528, .12, .06, .04, 0], [396, .05, .04, .03, -.3], [528.4, .05, .03, .02, .4]], sr, fa0);
  if (k === 'keys'){   // sparse notes from a D pentatonic, sometimes two together, over a very quiet low D
    const scale = [146.83, 164.81, 185, 220, 246.94, 293.66, 329.63, 369.99, 440], bufs = scale.map(f => sbKey(sr, f)), hits = [];
    for (let t = 0.4 + rng(); t < T; t += 2.4 + rng() * 3.6){ const a = Math.floor(rng() * bufs.length); hits.push({ f0: Math.round(t * sr), buf: bufs[a], g: 0.16 * (0.75 + 0.4 * rng()), pan: rng() * 0.8 - 0.4 });
      if (rng() < 0.3) hits.push({ f0: Math.round((t + 0.05 + rng() * 0.3) * sr), buf: bufs[Math.max(0, a - 2 - Math.floor(rng() * 2))], g: 0.1, pan: rng() * 0.8 - 0.4 }); }
    const a = sbHits(hits.filter(h => h.f0 + h.buf.length > fa0)), b = sbOsc([[73.42, .05, .04, .02, 0], [146.83, .025, .05, .01, 0]], sr, fa0);
    return (L, R, n, fa, E) => { a(L, R, n, fa, E); b(L, R, n, fa, E); };
  }
  if (k === 'forest'){   // soft wind in the leaves, birds calling near and far
    const calls = Array.from({ length: 8 }, () => sbChirp(sr, rng)), hits = [];
    for (let t = 0.5 + rng() * 2; t < T; t += 1.2 + rng() * 5.5){ const near = rng() < 0.6; hits.push({ f0: Math.round(t * sr), buf: calls[Math.floor(rng() * calls.length)], g: near ? 0.14 + rng() * 0.08 : 0.05, pan: rng() * 1.6 - 0.8 }); }
    const a = sbHits(hits.filter(h => h.f0 + h.buf.length > fa0)), w = sbNoise('pink', [['highpass', 120], ['lowpass', 1400]], sr, fa0, [0.06, 0.55]); let E2 = new Float32Array(0);
    return (L, R, n, fa, E) => { a(L, R, n, fa, E); if (E2.length < n) E2 = new Float32Array(n); for (let i = 0; i < n; i++) E2[i] = E[i] * 0.4; w(L, R, n, fa, E2); };
  }
  if (k === 'night'){   // crickets over still night air
    const c = sbCrickets(sr), air = sbNoise('brown', [['lowpass', 500]], sr, fa0, [0.05, 0.3]); let E2 = new Float32Array(0);
    return (L, R, n, fa, E) => { c(L, R, n, fa, E); if (E2.length < n) E2 = new Float32Array(n); for (let i = 0; i < n; i++) E2[i] = E[i] * 0.3; air(L, R, n, fa, E2); };
  }
  if (k === 'bowls' || k === 'bells'){
    const bell = k === 'bells', notes = bell ? [523.3, 587.3, 659.3] : [196, 220, 261.6, 293.7, 329.6, 392], P = bell ? [[1, 1], [2.0, .5], [2.92, .35], [4.2, .2], [5.4, .1]] : [[1, 1], [2.76, .45], [5.4, .18], [8.9, .06]];
    const bufs = notes.map(f => sbStrike(sr, f, P, bell ? 7 : 10, bell ? 0.004 : 0.03)), hits = [];
    for (let t = 0.5 + rng() * 2; t < T; t += bell ? 12 + rng() * 14 : 6 + rng() * 8) hits.push({ f0: Math.round(t * sr), buf: bufs[Math.floor(rng() * bufs.length)], g: (bell ? 0.12 : 0.22) * (0.8 + 0.4 * rng()), pan: rng() * 1.2 - 0.6 });
    const a = sbHits(hits.filter(h => h.f0 + h.buf.length > fa0)), b = bell ? sbTanpura(sr, T, fa0, 138.59, rng) : sbOsc([[98, .05, .04, .03, 0]], sr, fa0);
    return (L, R, n, fa, E) => { a(L, R, n, fa, E); b(L, R, n, fa, E); };
  }
  if (k === 'rain') return sbNoise('white', [['highpass', 400], ['lowpass', 2600]], sr, fa0, [0.13, 0.15]);
  if (k === 'ocean') return sbNoise('brown', [['lowpass', 700]], sr, fa0, [0.09, 0.8]);
  if (k === 'river') return sbNoise('pink', [['highpass', 160], ['bandpass', 900, 0.45]], sr, fa0, [0.31, 0.18]);
  if (k === 'white') return sbNoise('white', [['highpass', 60], ['lowpass', 12000]], sr, fa0);
  if (k === 'pink') return sbNoise('pink', [['highpass', 40]], sr, fa0);
  if (k === 'brown') return sbNoise('brown', [['lowpass', 900]], sr, fa0);
  if (music) return sbLoop(music.L, music.R, sr);
  return null;
}
/* ---------- a music list: tracks one after another, each fading out while the next fades in ----------
   items: [{ k, dur }] with dur in seconds (Infinity for a built-in sound, which then plays to the end).
   mend: 'rep' starts the list again when it runs out, 'last' keeps repeating the last track.
   Returns [{ i, k, a, z, xin, xout }] in seconds: start, end and the crossfade at each end. */
function sbSeqPlan(items, X, mend, T){
  const out = []; if (!items.length || !(T > 0)) return out;
  const at = n => mend === 'last' && n >= items.length ? items.length - 1 : n % items.length;
  let t = 0, n = 0, xin = 0;
  while (t < T && out.length < 2000){
    const i = at(n), dur = items[i].dur > 0 ? items[i].dur : Infinity, nd = items[at(n + 1)].dur > 0 ? items[at(n + 1)].dur : Infinity;
    const xout = isFinite(dur) ? Math.min(X, dur / 3, nd / 3) : 0;
    out.push({ i, k: items[i].k, a: t, z: t + dur, xin, xout });
    if (!isFinite(dur)) break;
    t += dur - xout; xin = xout; n++;
  }
  return out;
}
/* m = { seq: true, plan, load: async (k, startFrame) => ({ L, R, g }) for a song or ({ fn, g }) for a built-in sound }.
   Only the tracks playing in the current 2-second block are kept decoded (at most two: the crossfade), so a long list
   uses about as much memory as one song. prep() is awaited by sbRender before each block. */
function sbSeqBed(m, sr){
  const segs = m.plan.map(x => ({ ...x, A: Math.round(x.a * sr), Z: isFinite(x.z) ? Math.round(x.z * sr) : Infinity }));
  const have = new Map(); let E2 = new Float32Array(0);
  const gain = (x, t) => { let w = 1;
    if (x.xin > 0 && t - x.a < x.xin) w *= Math.sin(Math.PI / 2 * Math.max(0, (t - x.a) / x.xin));
    if (x.xout > 0 && x.z - t < x.xout) w *= Math.sin(Math.PI / 2 * Math.max(0, (x.z - t) / x.xout));
    return w; };
  const f = (L, R, n, fa, E) => {
    for (const x of segs){ if (x.Z <= fa || x.A >= fa + n) continue; const src = have.get(x.A); if (!src) continue;
      const i0 = Math.max(0, x.A - fa), i1 = Math.min(n, x.Z - fa);
      if (src.fn){ if (E2.length < n) E2 = new Float32Array(n); E2.fill(0, 0, n);
        for (let i = i0; i < i1; i++) E2[i] = E[i] * src.g * gain(x, (fa + i) / sr);
        src.fn(L, R, n, fa, E2); continue; }
      const len = src.L.length;
      for (let i = i0; i < i1; i++){ const p = fa + i - x.A; if (p >= len) break; const t = (fa + i) / sr;
        const w = (t - x.a < x.xin || x.z - t < x.xout ? gain(x, t) : 1) * src.g * E[i]; L[i] += src.L[p] * w; R[i] += src.R[p] * w; } } };
  f.prep = async (fa, n) => {
    const need = segs.filter(x => x.Z > fa && x.A < fa + n);
    for (const key of [...have.keys()]) if (!need.some(x => x.A === key)) have.delete(key);
    for (const x of need) if (!have.has(x.A)) have.set(x.A, await m.load(x.k, x.A));
  };
  return f;
}
/* how loud a bed is, so "music at 70%" means the same for drone, rain or a song */
function sbBedRms(k, sr, music){
  if (music?.seq) return 0.1;   // a music list evens out each track to this level itself
  if (music){ let s = 0, c = 0; for (let i = 0; i < music.L.length; i += 7){ s += music.L[i] * music.L[i] + music.R[i] * music.R[i]; c += 2; } return Math.sqrt(s / Math.max(1, c)) || 0.1; }
  const mk = 'sbrms|' + k; if (S[mk]) return S[mk];
  const n = sr * 12, L = new Float32Array(n), R = new Float32Array(n), E = new Float32Array(n).fill(1), f = sbMakeBed(k, sr, 14, 0); if (!f) return 1;
  f(L, R, n, 0, E); let s = 0; for (let i = sr * 2; i < n; i++) s += L[i] * L[i] + R[i] * R[i];
  return S[mk] = Math.sqrt(s / ((n - sr * 2) * 2)) || 0.1;
}
const SB_WAVES = { alpha: [10, 'Alpha · 10 Hz', 'relaxed, awake'], theta: [6, 'Theta · 6 Hz', 'deep meditation'], delta: [2, 'Delta · 2 Hz', 'sleep'] };
function sbTones(kind, beat, sr, fa0){
  const f = 200; let pl = f * fa0 / sr % 1, pr = (f + beat) * fa0 / sr % 1, pb = beat * fa0 / sr % 1;
  return (L, R, n, fa, E) => { for (let i = 0; i < n; i++){
    if (kind === 'bin'){ L[i] += SB_TAB[(pl * 4096) | 0] * E[i]; R[i] += SB_TAB[(pr * 4096) | 0] * E[i]; pl += f / sr; pr += (f + beat) / sr; if (pl >= 1) pl -= 1; if (pr >= 1) pr -= 1; }
    else { const g = 0.5 + 0.5 * SB_TAB[(pb * 4096) | 0], v = SB_TAB[(pl * 4096) | 0] * g * g * E[i]; L[i] += v; R[i] += v; pl += f / sr; pb += beat / sr; if (pl >= 1) pl -= 1; if (pb >= 1) pb -= 1; } } };
}

/* ---------- the voice ---------- */
function sbResample(x, step){ const n = Math.floor(x.length / step), y = new Float32Array(n); for (let i = 0; i < n; i++){ const p = i * step, j = p | 0, f = p - j; y[i] = x[j] * (1 - f) + (x[j + 1] || 0) * f; } return y; }
/* one clip ready to lay out: cleaned, sped up (pitch kept), optionally deeper, at a steady loudness */
async function sbClip(key, blob, speed, deep){
  const ck = `${key}|${speed}|${deep}`; S.sbClips ||= {}; if (S.sbClips[ck]) return S.sbClips[ck];
  let { x } = await decodeMono(blob, SB_VSR); x = cleanVoice(x, SB_VSR);
  const rate = [1, 0.93, 0.86, 0.79][deep] || 1;
  x = stretch(x, SB_VSR, rate / speed); if (rate !== 1) x = sbResample(x, rate);
  const r = voiceRegion(x, SB_VSR) || { a: 0, b: x.length }; let s = 0, pk = 0;
  for (let i = r.a; i < r.b; i++) s += x[i] * x[i]; for (let i = 0; i < x.length; i++) pk = Math.max(pk, Math.abs(x[i]));
  const rms = Math.sqrt(s / Math.max(1, r.b - r.a)) || 0.05, g = Math.min(0.1 / rms, 0.95 / (pk || 1));
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return S.sbClips[ck] = x;
}
/* where each line goes: layers start staggered, alternate ears line by line, and repeat until the end */
function sbSchedule(clips, o, sr){
  const ev = [], ratio = sr / SB_VSR, T = o.len * 60, vs = Math.min(o.vstart * 60, T - 5), n = clips.length; if (!n) return ev;
  const avg = clips.reduce((s, c) => s + c.length / SB_VSR, 0) / n + o.gap, L = o.layers;
  const pans = L === 1 ? [o.lr ? -0.7 : 0] : L === 2 ? [o.lr ? -0.7 : -0.25, o.lr ? 0.7 : 0.25] : [o.lr ? -0.7 : -0.3, o.lr ? 0.7 : 0.3, 0];
  for (let j = 0; j < L; j++){ let t = vs + j * avg / L, i = j * Math.max(1, Math.floor(n / L)), k = 0;
    while (t < T){ const c = clips[i % n], p = o.lr && j < 2 ? (k % 2 ? -pans[j] : pans[j]) : pans[j];
      ev.push({ f0: Math.round(t * sr), c, len: Math.floor(c.length * ratio), g: [1, 0.32, 0.2][j], pan: p }); t += c.length / SB_VSR + o.gap; i++; k++; } }
  ev.sort((a, b) => a.f0 - b.f0); for (const e of ev) [e.pl, e.pr] = sbPan(e.pan);
  return ev;
}

/* ---------- levels over time ---------- */
function sbEnv(o){
  const T = o.len * 60, sl = t => o.sleep && t > T * 2 / 3 ? 1 - 0.7 * (t - T * 2 / 3) / (T / 3) : 1;
  const music = t => Math.min(1, o.min > 0 ? t / (o.min * 60) : 1) * Math.min(1, o.mout > 0 ? (T - t) / (o.mout * 60) : 1) * sl(t);
  const vs = Math.min(o.vstart * 60, T - 5), voice = t => t < vs ? 0 : Math.min(1, (t - vs) / (o.vramp ?? 15)) * Math.min(1, (T - t) / Math.max(1, o.vout * 60)) * sl(t);
  return { music, voice, T };
}
/* amplitudes: voice dB is relative to the music at its set volume (or to 70% when there is no music) */
function sbLevels(o){ const m = (o.bed === 'none' ? 70 : o.mvol) / 100; return { bed: 0.1 * o.mvol / 100, voice: m * Math.pow(10, o.vdb / 20), tone: 0.1 * m * Math.SQRT2 * Math.pow(10, o.tdb / 20) }; }

/* ---------- render: t0…t0+dur seconds of the track into a sink ---------- */
async function sbRender(o, clips, music, sink, { t0 = 0, dur, progress, cancelled } = {}){
  const sr = sink.sr, env = sbEnv(o), lv = sbLevels(o), N = Math.round((dur ?? env.T) * sr), fa0 = Math.round(t0 * sr), CH = sr * 2;
  const bed = o.bed === 'none' ? null : sbMakeBed(o.bed, sr, env.T, fa0, music), bedG = bed ? lv.bed / sbBedRms(o.bed, sr, music) : 0;
  const tones = o.tone !== 'off' ? sbTones(o.tone, SB_WAVES[o.wave][0], sr, fa0) : null, ev = sbSchedule(clips, o, sr), ratio = SB_VSR / sr;
  const L = new Float32Array(CH), R = new Float32Array(CH), EM = new Float32Array(CH), EV = new Float32Array(CH), ET = new Float32Array(CH);
  let from = 0;
  for (let f = 0; f < N; f += CH){
    const n = Math.min(CH, N - f), fa = fa0 + f; L.fill(0); R.fill(0);
    for (let b = 0; b < n; b += 256){ const t = (fa + b + 128) / sr, m = env.music(t), v = env.voice(t), e = Math.min(n, b + 256); EM.fill(m * bedG, b, e); ET.fill(m * lv.tone, b, e); EV.fill(v * lv.voice, b, e); }
    if (bed?.prep) await bed.prep(fa, n);
    if (bed) bed(L, R, n, fa, EM);
    if (tones) tones(L, R, n, fa, ET);
    while (from < ev.length && ev[from].f0 + ev[from].len <= fa) from++;
    for (let j = from; j < ev.length && ev[j].f0 < fa + n; j++){ const e = ev[j], a = Math.max(fa, e.f0), z = Math.min(fa + n, e.f0 + e.len), c = e.c;
      for (let x = a; x < z; x++){ const p = (x - e.f0) * ratio, k = p | 0, fr = p - k, v = (c[k] * (1 - fr) + (c[k + 1] || 0) * fr) * e.g * EV[x - fa]; L[x - fa] += v * e.pl; R[x - fa] += v * e.pr; } }
    for (let i = 0; i < n; i++){ const l = L[i], r = R[i];   // soft limiter
      if (l > 0.8 || l < -0.8) L[i] = Math.sign(l) * (0.8 + 0.2 * Math.tanh((Math.abs(l) - 0.8) / 0.2));
      if (r > 0.8 || r < -0.8) R[i] = Math.sign(r) * (0.8 + 0.2 * Math.tanh((Math.abs(r) - 0.8) / 0.2)); }
    await sink.add(L.subarray(0, n), R.subarray(0, n), f);
    progress?.((f + n) / N);
    if (cancelled?.()) throw new Error('cancelled');
    await new Promise(r => setTimeout(r, 0));
  }
  return sink.done();
}

/* ---------- sinks: AAC/.m4a, WAV, or a buffer for previews ---------- */
function sbMuxLib(){
  if (window.Mp4Muxer) return Promise.resolve(window.Mp4Muxer);
  return S.sbMuxP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/mp4-muxer.min.js'; s.onload = () => ok(window.Mp4Muxer); s.onerror = () => { S.sbMuxP = null; no(new Error('could not load')); }; document.head.appendChild(s); });
}
async function sbCanAac(){
  if (!window.AudioEncoder || !window.AudioData) return null;
  for (const [codec, mux] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]){
    try { const cfg = { codec, sampleRate: SB_SR, numberOfChannels: 2, bitrate: 128000 }; if ((await AudioEncoder.isConfigSupported(cfg)).supported) return { cfg, mux }; } catch {}
  }
  return null;
}
async function sbSinkM4a(){
  const c = await sbCanAac(); if (!c) return null;
  let M; try { M = await sbMuxLib(); } catch { return null; }
  const muxer = new M.Muxer({ target: new M.ArrayBufferTarget(), audio: { codec: c.mux, numberOfChannels: 2, sampleRate: SB_SR }, fastStart: 'in-memory' });
  let err = null; const enc = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => { err = e; } });
  enc.configure(c.cfg);
  return { sr: SB_SR, ext: 'm4a', type: 'audio/mp4', codec: c.mux,
    async add(L, R, f){ if (err) throw err; const n = L.length, d = new Float32Array(n * 2); d.set(L, 0); d.set(R, n);
      const ad = new AudioData({ format: 'f32-planar', sampleRate: SB_SR, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(f / SB_SR * 1e6), data: d }); enc.encode(ad); ad.close();
      while (enc.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 5)); },
    async done(){ await enc.flush(); if (err) throw err; muxer.finalize(); enc.close(); return new Blob([muxer.target.buffer], { type: 'audio/mp4' }); } };
}
function sbSinkWav(sr = SB_SR){
  const parts = []; let frames = 0;
  return { sr, ext: 'wav', type: 'audio/wav',
    async add(L, R){ const n = L.length, b = new Int16Array(n * 2); for (let i = 0; i < n; i++){ b[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; b[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; } parts.push(new Blob([b])); frames += n; },
    async done(){ const h = new DataView(new ArrayBuffer(44)), w = (o, t) => { for (let i = 0; i < 4; i++) h.setUint8(o + i, t.charCodeAt(i)); };
      w(0, 'RIFF'); h.setUint32(4, 36 + frames * 4, true); w(8, 'WAVE'); w(12, 'fmt '); h.setUint32(16, 16, true); h.setUint16(20, 1, true); h.setUint16(22, 2, true);
      h.setUint32(24, sr, true); h.setUint32(28, sr * 4, true); h.setUint16(32, 4, true); h.setUint16(34, 16, true); w(36, 'data'); h.setUint32(40, frames * 4, true);
      return new Blob([h, ...parts], { type: 'audio/wav' }); } };
}
function sbSinkBuf(sr, secs){
  const L = new Float32Array(Math.round(sr * secs)), R = new Float32Array(L.length);
  return { sr, async add(l, r, f){ L.set(l, f); R.set(r, f); }, async done(){ return { L, R, sr }; } };
}

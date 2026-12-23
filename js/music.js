/* =================== MUSIC & SOUNDS ===================
   Built-in: generated in the app (no files, no internet). Your music: Drive or device files marked
   "background music" in Library. Both go through one volume control and can play under a session. */
const SOUNDS = [
  { k: 'drone', name: 'Soft drone', d: 'Warm, slowly breathing tones' },
  { k: 'om', name: 'Om drone', d: '136.1 Hz with harmonics' },
  { k: 'bowls', name: 'Singing bowls', d: 'Bowls struck now and then' },
  { k: 'rain', name: 'Rain', d: 'Steady soft rain' },
  { k: 'ocean', name: 'Ocean waves', d: 'Slow rolling swell' },
  { k: 'white', name: 'White noise', d: 'Even hiss, masks sounds' },
  { k: 'pink', name: 'Pink noise', d: 'Softer, like steady wind' },
  { k: 'brown', name: 'Deep noise', d: 'Low, even brown noise' },
  { k: 'binaural', name: 'Theta binaural', d: 'Headphones · 6 Hz' }
];
/* ---------- Indian music, made by the app ----------
   Tanpura, shruti box and temple bells are drones; bansuri and santoor improvise slow phrases in a
   raga (its notes, its main notes and characteristic phrases), so each performance is different. */
const RAGAS = {
  bhairav:  { name: 'Bhairav', time: 'Dawn', notes: [0, 1, 4, 5, 7, 8, 11], vadi: 8, samvadi: 1, pakad: ['G m d - d P', 'G m r - r S', 'N. S r G m P', 'd N S\' - N d P m G m r - S'] },
  ahir:     { name: 'Ahir Bhairav', time: 'Morning', notes: [0, 1, 4, 5, 7, 9, 10], vadi: 5, samvadi: 0, pakad: ['S r G m', 'D n D P m', 'G m r - S', 'P D n S\' - n D P'] },
  bhupali:  { name: 'Bhupali', time: 'Morning', notes: [0, 2, 4, 7, 9], vadi: 4, samvadi: 9, pakad: ['G R S D. S R G', 'P G D P G R S', 'G P D S\' D P G', 'R G P G R S'] },
  yaman:    { name: 'Yaman', time: 'Evening', notes: [0, 2, 4, 6, 7, 9, 11], vadi: 4, samvadi: 11, pakad: ['N. R G M D N S\'', 'N. R G - R S', 'P M G R S', 'M D N S\' - N D P'] },
  desh:     { name: 'Desh', time: 'Night', notes: [0, 2, 4, 5, 7, 9, 10, 11], vadi: 2, samvadi: 7, pakad: ['R m P N S\'', 'S\' n D P', 'm G R G - S', 'P D m G R'] },
  bageshri: { name: 'Bageshri', time: 'Night', notes: [0, 2, 3, 5, 7, 9, 10], vadi: 5, samvadi: 0, pakad: ['S n. D. n. S m', 'm D n D m', 'g m D g R S', 'D n S\' n D m'] },
  malkauns: { name: 'Malkauns', time: 'Late night', notes: [0, 3, 5, 8, 10], vadi: 5, samvadi: 0, pakad: ['m g m d n d m', 'g m g - S', 'n. S g m', 'd n S\' n d m'] }
};
const INDIAN = [
  { k: 'in:tanpura', name: 'Tanpura', d: 'Classic drone · any time' },
  { k: 'in:shruti', name: 'Shruti box', d: 'Soft reed drone · any time' },
  { k: 'in:bells', name: 'Temple bells', d: 'Bells over tanpura · any time' },
  ...['bhairav', 'ahir', 'bhupali', 'yaman', 'desh', 'bageshri', 'malkauns'].map(r => ({ k: 'in:flute:' + r, name: 'Bansuri · ' + RAGAS[r].name, d: RAGAS[r].time + ' raga · flute', raga: r })),
  ...['bhupali', 'desh', 'malkauns'].map(r => ({ k: 'in:santoor:' + r, name: 'Santoor · ' + RAGAS[r].name, d: RAGAS[r].time + ' raga · santoor', raga: r }))
];
const IN_KEYS = { 'C': 130.81, 'C#': 138.59, 'D': 146.83, 'D#': 155.56, 'E': 164.81, 'F': 174.61, 'F#': 185.0, 'G': 196.0, 'G#': 207.65, 'A': 110.0, 'A#': 116.54, 'B': 123.47 };
const inKey = () => IN_KEYS[store.get('fp_inkey')] ? store.get('fp_inkey') : 'C#';
const inSa = () => IN_KEYS[inKey()];
const inTune = () => ['P', 'M', 'N'].includes(store.get('fp_intune')) ? store.get('fp_intune') : 'P';
/* time of day → ragas that suit it */
function timeRagas(h = new Date().getHours()){
  return h >= 4 && h < 8 ? ['bhairav', 'ahir'] : h < 12 && h >= 8 ? ['bhupali', 'ahir'] : h >= 12 && h < 16 ? ['bhupali', 'desh'] : h >= 16 && h < 20 ? ['yaman'] : h >= 20 ? ['desh', 'bageshri'] : ['malkauns', 'bageshri'];
}
function pickIndian(mode, not){
  let pool = INDIAN.filter(x => x.k !== not);
  if (mode === 'auto'){ const rs = timeRagas(); const fit = pool.filter(x => x.raga && rs.includes(x.raga)); if (fit.length) pool = fit; }
  return pool[Math.floor(Math.random() * pool.length)].k;
}
const SW = { S: 0, r: 1, R: 2, g: 3, G: 4, m: 5, M: 6, P: 7, d: 8, D: 9, n: 10, N: 11 };
function parsePhrase(txt){ const out = []; for (const t of txt.split(/\s+/)){ if (t === '-'){ if (out.length) out[out.length - 1].hold++; continue; } const m = t.match(/^([SrRgGmMPdDnN])([.']*)$/); if (!m) continue; out.push({ semi: SW[m[1]] + (m[2].includes('.') ? -12 : m[2].includes("'") ? 12 : 0), hold: 1 }); } return out; }
/* one plucked tanpura string: bright, with the buzzing "jivari" shimmer sweeping through the harmonics */
function tanpuraPluck(a, out, f, t, vol = 0.18){
  const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setTargetAtTime(vol * 0.55, t + 0.3, 0.8); g.gain.setTargetAtTime(0.0001, t + 2.2, 1.6);
  const bp = a.createBiquadFilter(); bp.type = 'peaking'; bp.Q.value = 6; bp.gain.value = 14; bp.frequency.setValueAtTime(f * 3, t); bp.frequency.exponentialRampToValueAtTime(f * 14, t + 2.4); bp.frequency.exponentialRampToValueAtTime(f * 6, t + 5);
  const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200;
  [[1, 'sawtooth', 0.55], [1.003, 'sawtooth', 0.35], [2, 'triangle', 0.25]].forEach(([m, type, v]) => { const o = a.createOscillator(), og = a.createGain(); o.type = type; o.frequency.value = f * m; og.gain.value = v; o.connect(og); og.connect(bp); o.start(t); o.stop(t + 7.5); });
  bp.connect(lp); lp.connect(g); g.connect(out);
}
function bell(a, out, f, t, vol = 0.2, dur = 9){
  const g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0003, t + dur); g.connect(out);
  [[1, 1], [2.0, 0.5], [2.76, 0.45], [4.07, 0.25], [5.4, 0.15], [6.8, 0.06]].forEach(([m, v]) => { const o = a.createOscillator(), og = a.createGain(); o.frequency.value = f * m; o.detune.value = Math.random() * 10 - 5; og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur); });
}
function buildIndian(k, out, timers, stops){
  const a = S.ac, sa = inSa(), tune = inTune();
  const drone = (vol) => {   // tanpura cycle: (Pa|Ma|Ni) – Sa – Sa – low Sa
    const strings = [sa * (tune === 'P' ? 0.75 : tune === 'M' ? 2 / 3 : 0.9375), sa, sa, sa / 2];   // mandra Pa / Ma / Ni
    let t0 = a.currentTime + 0.1;
    const cycle = () => { const gap = 1.15 + Math.random() * 0.1; strings.forEach((f, i) => tanpuraPluck(a, out, f, t0 + i * gap, vol * (i === 3 ? 1.2 : 1))); t0 += gap * 4 + 0.4; timers.push(setTimeout(cycle, Math.max(200, (t0 - a.currentTime - 1.5) * 1000))); };
    cycle();
  };
  const [, kind, raga] = k.split(':');
  if (kind === 'tanpura'){ drone(0.2); return; }
  if (kind === 'shruti'){
    [[sa, 0.16], [sa * 1.5, 0.11], [sa * 2, 0.09], [sa / 2, 0.08]].forEach(([f, v]) => { [-4, 4].forEach(det => { const o = a.createOscillator(), og = a.createGain(), lp = a.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; lp.type = 'lowpass'; lp.frequency.value = 900; og.gain.value = v / 2; o.connect(lp); lp.connect(og); og.connect(out); o.start(); stops.push(o);
      const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = 0.12 + Math.random() * 0.05; lg.gain.value = v / 5; l.connect(lg); lg.connect(og.gain); l.start(); stops.push(l); }); });
    return;
  }
  if (kind === 'bells'){
    drone(0.12);
    const ring = () => { const t = a.currentTime + 0.05, big = Math.random() < 0.35; bell(a, out, big ? sa * 2 * (Math.random() < 0.5 ? 1 : 1.5) : sa * 8 * [1, 1.125, 1.5][Math.floor(Math.random() * 3)], t, big ? 0.22 : 0.09, big ? 10 : 4);
      if (!big && Math.random() < 0.5) bell(a, out, sa * 8 * 1.335, t + 0.18, 0.06, 3);
      timers.push(setTimeout(ring, 5000 + Math.random() * 11000)); };
    timers.push(setTimeout(ring, 1500));
    return;
  }
  // melodic: bansuri or santoor over a soft tanpura
  drone(0.1);
  const R = RAGAS[raga], scale = R.notes, base = sa * 2;
  const deg = semi => scale.reduce((best, x, i) => { const d = Math.abs((((semi % 12) + 12) % 12) - x); return d < best[0] ? [d, i] : best; }, [99, 0])[1] + Math.floor(semi / 12) * scale.length;
  const semiOf = idx => { const o = Math.floor(idx / scale.length), r = ((idx % scale.length) + scale.length) % scale.length; return scale[r] + 12 * o; };
  let cur = 0, started = Date.now();
  const phrase = () => {   // returns [{semi, dur}]
    const ceil = Math.min(scale.length + 2, Math.floor((Date.now() - started) / 45000) + 3);   // alap: slowly opens upward
    if (Math.random() < 0.4){ const ph = parsePhrase(R.pakad[Math.floor(Math.random() * R.pakad.length)]); return ph.map((x, i) => ({ semi: x.semi, dur: (kind === 'santoor' ? 0.45 : 0.9) * x.hold * (i === ph.length - 1 ? 2.2 : 1) * (0.8 + Math.random() * 0.5) })); }
    const n = 3 + Math.floor(Math.random() * 5), out2 = []; let idx = deg(cur);
    for (let i = 0; i < n; i++){
      idx += [-2, -1, -1, 1, 1, 2][Math.floor(Math.random() * 6)];
      idx = Math.max(-scale.length + 2, Math.min(ceil, idx));
      out2.push({ semi: semiOf(idx), dur: kind === 'santoor' ? [0.25, 0.35, 0.5, 0.75][Math.floor(Math.random() * 4)] : [0.6, 0.9, 1.2, 1.6, 2.2][Math.floor(Math.random() * 5)] });
    }
    const land = [0, R.vadi, R.samvadi][Math.floor(Math.random() * 3)], lo = Math.floor(semiOf(idx) / 12) * 12;
    out2.push({ semi: lo + land, dur: kind === 'santoor' ? 1.4 : 2.6 + Math.random() * 1.5 });
    return out2;
  };
  if (kind === 'flute'){
    const o = a.createOscillator(), o2 = a.createOscillator(), vib = a.createOscillator(), vg = a.createGain(), g = a.createGain(), g2 = a.createGain(), lp = a.createBiquadFilter();
    o.type = 'sine'; o2.type = 'triangle'; g2.gain.value = 0.12; lp.type = 'lowpass'; lp.frequency.value = 3200;
    vib.frequency.value = 5.2; vg.gain.value = 0; vib.connect(vg); vg.connect(o.frequency); vg.connect(o2.frequency);
    o.connect(g); o2.connect(g2); g2.connect(g); g.gain.value = 0; g.connect(lp); lp.connect(out);
    const nz = a.createBufferSource(); nz.buffer = noiseBuf(a, 'white'); nz.loop = true; const nbp = a.createBiquadFilter(); nbp.type = 'bandpass'; nbp.Q.value = 2.5; const ng = a.createGain(); ng.gain.value = 0; nz.connect(nbp); nbp.connect(ng); ng.connect(out);
    [o, o2, vib, nz].forEach(x => { x.start(); stops.push(x); });
    let t = a.currentTime + 1.5;
    const play = () => {
      for (const nt of phrase()){
        const f = base * 2 ** (nt.semi / 12);
        o.frequency.setTargetAtTime(f, t, 0.06); o2.frequency.setTargetAtTime(f * 2, t, 0.06); nbp.frequency.setTargetAtTime(f * 2, t, 0.06);
        g.gain.setTargetAtTime(0.2, t, 0.08); ng.gain.setTargetAtTime(0.025, t, 0.05); ng.gain.setTargetAtTime(0.008, t + 0.2, 0.2);
        vg.gain.setTargetAtTime(0, t, 0.05); if (nt.dur > 0.9) vg.gain.setTargetAtTime(f * 0.006, t + 0.45, 0.3);
        t += nt.dur; cur = nt.semi;
      }
      g.gain.setTargetAtTime(0, t - 0.1, 0.35); ng.gain.setTargetAtTime(0, t - 0.1, 0.2); vg.gain.setTargetAtTime(0, t, 0.2);
      t += 1.8 + Math.random() * 3;
      timers.push(setTimeout(play, Math.max(100, (t - a.currentTime - 1) * 1000)));
    };
    play();
    return;
  }
  // santoor: hammered strings, with tremolo on longer notes
  const strike = (f, at, v) => { const g = a.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0004, at + 2.2); g.connect(out);
    [[1, 1], [2.0, 0.35], [3.01, 0.18], [4.2, 0.07]].forEach(([m, vv]) => { const o = a.createOscillator(), og = a.createGain(); o.type = m === 1 ? 'triangle' : 'sine'; o.frequency.value = f * m; og.gain.value = vv; o.connect(og); og.connect(g); o.start(at); o.stop(at + 2.3); }); };
  let t = a.currentTime + 1.2;
  const play = () => {
    for (const nt of phrase()){
      const f = base * 2 ** (nt.semi / 12);
      if (nt.dur >= 1){ for (let x = 0; x < nt.dur - 0.1; x += 0.11) strike(f, t + x, 0.15 * (1 - x / (nt.dur + 0.5))); } else strike(f, t, 0.26);
      t += nt.dur; cur = nt.semi;
    }
    t += 1.5 + Math.random() * 2.5;
    timers.push(setTimeout(play, Math.max(100, (t - a.currentTime - 1) * 1000)));
  };
  play();
}
const ALLSOUNDS = () => [...SOUNDS, ...INDIAN];
const soundName = k => k === 'in:auto' ? 'Indian · for this time of day' : k === 'in:any' ? 'Indian · surprise me' : ALLSOUNDS().find(x => x.k === k)?.name || k;
const musicVol = () => { const v = Number(store.get('fp_musicvol')); return isFinite(v) && v > 0 ? v : 0.5; };
function noiseBuf(a, kind){
  const len = a.sampleRate * 4, buf = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++){ const d = buf.getChannelData(c); let last = 0; let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < len; i++){ const w = Math.random() * 2 - 1;
      if (kind === 'brown'){ last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
      else if (kind === 'pink'){ b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759; b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856; b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898; d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926; }
      else d[i] = w * 0.5; } }
  return buf;
}
function buildSound(k){
  const a = ac(), out = a.createGain(), stops = [], timers = [];
  out.gain.value = 0; out.connect(S.musicGain);
  const osc = (f, type = 'sine', g = 0.2, pan = 0) => { const o = a.createOscillator(), gg = a.createGain(); o.type = type; o.frequency.value = f; gg.gain.value = g; o.connect(gg);
    if (pan && a.createStereoPanner){ const p = a.createStereoPanner(); p.pan.value = pan; gg.connect(p); p.connect(out); } else gg.connect(out); o.start(); stops.push(o); return { o, g: gg }; };
  const lfo = (target, rate, depth) => { const l = a.createOscillator(), lg = a.createGain(); l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(target); l.start(); stops.push(l); };
  const noise = (kind, filt) => { const src = a.createBufferSource(); src.buffer = noiseBuf(a, kind); src.loop = true; let node = src; for (const [type, f, q] of filt){ const bq = a.createBiquadFilter(); bq.type = type; bq.frequency.value = f; if (q) bq.Q.value = q; node.connect(bq); node = bq; } const g = a.createGain(); node.connect(g); g.connect(out); src.start(); stops.push(src); return g; };
  if (k.startsWith('in:')) buildIndian(k, out, timers, stops);
  else if (k === 'drone'){ [[110, .22], [164.8, .12], [220.4, .1], [329.2, .04]].forEach(([f, g]) => { const x = osc(f, 'sine', g); lfo(x.g.gain, 0.05 + Math.random() * 0.05, g * 0.5); lfo(x.o.detune, 0.07, 6); }); }
  else if (k === 'om'){ [[136.1, .26], [272.2, .1], [408.3, .05], [68.05, .12]].forEach(([f, g]) => { const x = osc(f, 'sine', g); lfo(x.g.gain, 0.08, g * 0.35); }); }
  else if (k === 'bowls'){
    const notes = [196, 220, 261.6, 293.7, 329.6, 392];
    const strike = () => { const t = a.currentTime, f = notes[Math.floor(Math.random() * notes.length)], dur = 7 + Math.random() * 4, g = a.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.28, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0005, t + dur); g.connect(out);
      [[1, 1], [2.76, .45], [5.4, .18], [8.9, .06]].forEach(([m, v]) => { const o = a.createOscillator(), gg = a.createGain(); o.frequency.value = f * m; o.detune.value = Math.random() * 8 - 4; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dur); });
      timers.push(setTimeout(strike, 6000 + Math.random() * 8000)); };
    strike(); const x = osc(98, 'sine', 0.05); lfo(x.g.gain, 0.04, 0.03);
  }
  else if (k === 'rain'){ const g = noise('white', [['highpass', 400], ['lowpass', 2600]]); g.gain.value = 0.55; lfo(g.gain, 0.13, 0.08); }
  else if (k === 'ocean'){ const g = noise('brown', [['lowpass', 700]]); g.gain.value = 0.4; lfo(g.gain, 0.09, 0.32); }
  else if (k === 'brown'){ const g = noise('brown', [['lowpass', 900]]); g.gain.value = 0.6; }
  else if (k === 'white'){ const g = noise('white', [['highpass', 60], ['lowpass', 12000]]); g.gain.value = 0.32; }
  else if (k === 'pink'){ const g = noise('pink', [['highpass', 40]]); g.gain.value = 0.7; }
  else if (k === 'binaural'){ osc(200, 'sine', 0.2, -1); osc(206, 'sine', 0.2, 1); const x = osc(100, 'sine', 0.06); lfo(x.g.gain, 0.05, 0.03); }
  out.gain.linearRampToValueAtTime(1, a.currentTime + 3);
  return { stop(){ const t = a.currentTime; out.gain.cancelScheduledValues(t); out.gain.setValueAtTime(out.gain.value, t); out.gain.linearRampToValueAtTime(0, t + 2); timers.forEach(clearTimeout); setTimeout(() => { stops.forEach(o => { try { o.stop(); } catch {} }); out.disconnect(); }, 2200); } };
}
const musicTracks = () => [...S.cfg.items, ...S.dev].filter(it => it.music && (it.type === 'drive' || (it.type === 'local' && isHere(it))) && !it.missing);
function trackPlayable(it){ return it.type === 'local' ? isHere(it) : hasCopy(it) || !S.offline; }
async function playTrack(i){
  const list = S.music?.list; if (!list?.length) return;
  S.music.i = (i + list.length) % list.length;
  const it = list[S.music.i], el = $('#bgm');
  if (!S.bgmSrc){ const a = ac(); try { S.bgmSrc = a.createMediaElementSource(el); S.bgmSrc.connect(S.musicGain); } catch {} }
  if (S.bgmURL){ URL.revokeObjectURL(S.bgmURL); S.bgmURL = null; }
  const key = it.type === 'local' ? it.id : hasCopy(it) ? copyKey(it.id) : null;
  if (key){ const blob = await idbGet('files', key).catch(() => null); if (blob){ S.bgmURL = URL.createObjectURL(blob); el.src = S.bgmURL; } }
  if (!S.bgmURL){ if (S.offline) return playTrack(S.music.i + 1); el.src = streamUrl(it); }
  el.play().catch(() => {});
  S.music.name = it.title; renderMusicChip(); if (S.tab === 'breathe') render();
}
/* Online recordings (streamed from Freesound; need internet). Real instruments and voices, free licences.
   The -hq preview is tried first and the -lq one if it fails. Short recordings loop. */
const NET_BASE = 'https://cdn.freesound.org/previews/';
const NETSOUNDS = [
  { k: 'net:bowl-big', name: 'Big singing bowl', d: 'Tibetan bowl, 30 cm · 43 s, loops', cat: 'bowl', id: 116315, u: 2061858, by: 'Garuda1982', lic: 'CC0' },
  { k: 'net:bowl-small', name: 'Small singing bowl', d: 'One clear strike · 1:24', cat: 'bowl', id: 122650, u: 649468, by: 'juskiddink', lic: 'CC BY 4.0' },
  { k: 'net:bowl-crystal', name: 'Crystal bowl drone', d: 'Quartz bowl, deep drone · 3:47', cat: 'bowl', id: 129219, u: 649468, by: 'juskiddink', lic: 'CC BY 4.0' },
  { k: 'net:bowl-longplayer', name: 'Lighthouse singing bowls', d: 'Many bowls, slowly changing · 2:48', cat: 'bowl', id: 697041, u: 847303, by: 'Headphaze', lic: 'CC0' },
  { k: 'net:om', name: 'Om chant', d: 'Deep male voice · 1:26, loops', cat: 'chant', id: 565834, u: 2019171, by: 'BaDoink', lic: 'CC0' },
  { k: 'net:tibetan', name: 'Tibetan overtone chant', d: 'Very deep monk-style chant · 23 s, loops', cat: 'chant', id: 15488, u: 45941, by: 'djgriffin', lic: 'CC BY-NC 4.0' },
  { k: 'net:tanpura', name: 'Acoustic tanpura', d: 'Real tanpura, Pa-Sa · 2:13, loops', cat: 'drone', id: 153262, u: 1859932, by: 'sankalp', lic: 'CC0' },
  { k: 'net:tanpura-c', name: 'Electronic tanpura in C', d: 'Steady drone · 4:39, loops', cat: 'drone', id: 155497, u: 1859932, by: 'sankalp', lic: 'CC BY 4.0' },
  { k: 'net:rain', name: 'Gentle rain, distant thunder', d: 'Field recording · 19 min', cat: 'nature', id: 237213, u: 985466, by: 'Sclolex', lic: 'CC0' },
  { k: 'net:dawn', name: 'Blackbirds at dawn', d: 'Dawn chorus · 4:51, loops', cat: 'nature', id: 341675, u: 1149179, by: 'squashy555', lic: 'CC0' }
];
const netDef = k => NETSOUNDS.find(x => x.k === k);
const netUrl = (x, q = 'hq') => `${NET_BASE}${Math.floor(x.id / 1000)}/${x.id}_${x.u}-${q}.mp3`;
const netPage = x => `https://freesound.org/s/${x.id}/`;
function netAudio(x, el){ el.src = netUrl(x, 'hq'); el.onerror = () => { if (el.src.includes('-hq.')){ el.src = netUrl(x, 'lq'); el.play().catch(() => {}); } else toast('Couldn\'t load "' + x.name + '". Check the internet connection.'); }; return el; }
const NET_CATS = [['bowl', 'Singing bowls'], ['chant', 'Chanting'], ['drone', 'Tanpura'], ['nature', 'Nature']];
function startMusic(k, withBreath = false){
  stopMusic(true);
  if (!withBreath) store.set('fp_lastsnd', k);
  if (!ac()) return toast('This browser can\'t play generated sound', 4000);
  if (k.startsWith('net:')){
    const x = netDef(k); if (!x) return;
    if (S.offline || navigator.onLine === false) return toast('Online sounds need an internet connection', 4000);
    const el = S.netEl ||= new Audio(); el.loop = true; el.volume = Math.min(1, musicVol() * 1.4); netAudio(x, el); el.play().catch(() => toast('Tap ▶ again to start the sound'));
    S.music = { k, name: x.name, net: true, withBreath };
  } else if (k === 'tracks' || k.startsWith('track:')){
    let list = musicTracks().filter(trackPlayable);
    if (!list.length) return toast(S.offline ? 'None of your music is saved on this device' : 'No music yet — mark files in Library (⋯ → Use as background music)', 5000);
    let i = 0;
    if (k.startsWith('track:')){ const ref = k.slice(6); i = Math.max(0, list.findIndex(t => refOf(t) === ref)); }
    else if (S.musicShuffle) list = list.sort(() => Math.random() - 0.5);
    S.music = { k: 'tracks', list, i, withBreath };
    playTrack(i);
  } else {
    let pick = null;
    if (k === 'in:auto' || k === 'in:any'){ pick = k.slice(3); k = pickIndian(pick); }
    const def = ALLSOUNDS().find(x => x.k === k); if (!def) return;
    S.music = { k, name: def.name, node: buildSound(k), withBreath, pick };
    armRotate();
  }
  armSleep(); renderMusicChip();
  if (S.tab === 'breathe') render();
}
function stopMusic(quiet){
  const m = S.music; if (!m) return;
  m.node?.stop(); if (m.net && S.netEl){ S.netEl.pause(); S.netEl.removeAttribute('src'); S.netEl.load(); } if (m.k === 'tracks'){ const el = $('#bgm'); el.pause(); el.removeAttribute('src'); el.load(); }
  S.music = null; clearTimeout(S.sleepT); clearInterval(S.rotT); renderMusicChip();
  if (!quiet && S.tab === 'breathe') render();
}
/* Indian music: change to another piece every N minutes (crossfade) */
function armRotate(){
  clearInterval(S.rotT); const m = Number(store.get('fp_inrot') || 0);
  if (!m || !S.music?.k?.startsWith('in:')) return;
  S.rotT = setInterval(() => { const cur = S.music; if (!cur?.k?.startsWith('in:')) return clearInterval(S.rotT);
    const k = pickIndian(cur.pick || 'any', cur.k), def = ALLSOUNDS().find(x => x.k === k); cur.node.stop();
    S.music = { ...cur, k, name: def.name, node: buildSound(k) }; renderMusicChip(); if (S.tab === 'breathe') render(); }, m * 60000);
}
function armSleep(){ clearTimeout(S.sleepT); const m = Number(store.get('fp_musicsleep') || 0); if (m && S.music) S.sleepT = setTimeout(() => { stopMusic(); toast('Music stopped (sleep timer)'); }, m * 60000); }
function renderMusicChip(){ const c = $('#musicchip'); if (!c) return; c.hidden = !S.music; if (S.music){ c.innerHTML = `♪<span class="ml"> ${esc(S.music.name || 'Music')}</span> ✕`; c.setAttribute('aria-label', `Stop music: ${S.music.name || ''}`); } }
function viewMusic(p){
  const tr = musicTracks(), cur = S.music;
  return `<div class="card"><h2>Music & sounds</h2>
    <p class="mute" style="font-size:.9rem;margin:.2rem 0">Plays on its own, or quietly under a meditation or breathing session. Built-in sounds are made by the app and work offline.</p>
    <div class="sndgrid" role="group" aria-label="Built-in sounds">${SOUNDS.map(x => `<button data-act="snd" data-k="${x.k}" aria-pressed="${cur?.k === x.k}"><b>${cur?.k === x.k ? '♪ ' : ''}${x.name}</b><small>${x.d}</small></button>`).join('')}</div>
    <h3 style="margin:1rem 0 .2rem;font-size:1rem">Indian music</h3>
    <p class="mute" style="font-size:.86rem;margin:0">Made by the app. The bansuri and santoor improvise in the raga, so every listen is a new performance.</p>
    <div class="row" style="margin:.6rem 0 .2rem;gap:.5rem"><button class="btn pri" data-act="snd" data-k="in:auto">▶ For this time of day · ${timeRagas().map(r => RAGAS[r].name).join(' / ')}</button><button class="btn" data-act="snd" data-k="in:any">🎲 Surprise me</button></div>
    <div class="sndgrid" role="group" aria-label="Indian music">${INDIAN.map(x => `<button data-act="snd" data-k="${x.k}" aria-pressed="${cur?.k === x.k}"><b>${cur?.k === x.k ? '♪ ' : ''}${x.name}</b><small>${x.d}</small></button>`).join('')}</div>
    <div class="volrow"><label class="mute" style="font-size:.88rem">Key (Sa) <select id="inkey">${Object.keys(IN_KEYS).map(x => `<option ${inKey() === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="mute" style="font-size:.88rem">Tanpura <select id="intune">${[['P', 'Pa – Sa'], ['M', 'Ma – Sa'], ['N', 'Ni – Sa']].map(([v, l]) => `<option value="${v}" ${inTune() === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="mute" style="font-size:.88rem">Change piece <select id="inrot">${[[0, 'Never'], [5, 'every 5 min'], [10, 'every 10 min'], [20, 'every 20 min']].map(([v, l]) => `<option value="${v}" ${Number(store.get('fp_inrot') || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
    <div class="volrow"><label for="musicvol" class="mute" style="font-size:.88rem">Volume</label><input type="range" id="musicvol" min="0.05" max="1" step="0.05" value="${musicVol()}">
      <label class="mute" style="font-size:.88rem">Stop after <select id="musicsleep">${[[0, 'Never'], [10, '10 min'], [20, '20 min'], [30, '30 min'], [45, '45 min'], [60, '1 hour']].map(([v, l]) => `<option value="${v}" ${Number(store.get('fp_musicsleep') || 0) === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      ${cur ? '<button class="btn" data-act="musicstop">■ Stop</button>' : ''}</div>
    <h3 style="margin:1rem 0 .2rem;font-size:1rem">Online recordings <span class="mute" style="font-weight:400;font-size:.82rem">· need internet</span></h3>
    <p class="mute" style="font-size:.86rem;margin:0">Real bowls, voices and instruments, streamed when you're online. Free recordings shared on Freesound.</p>
    ${NET_CATS.map(([c, l]) => `<div class="netcat">${l}</div><div class="sndgrid" role="group" aria-label="${l}">${NETSOUNDS.filter(x => x.cat === c).map(x => `<button data-act="snd" data-k="${x.k}" aria-pressed="${cur?.k === x.k}"><b>${cur?.k === x.k ? '♪ ' : ''}${x.name}</b><small>${x.d}</small></button>`).join('')}</div>`).join('')}
    <details class="netcredits"><summary>Credits & licences</summary><ul class="steps">${NETSOUNDS.map(x => `<li>${x.name}: <a href="${netPage(x)}" target="_blank" rel="noopener">${x.by}</a> · ${x.lic}</li>`).join('')}</ul></details>
    <h3 style="margin:1rem 0 .3rem;font-size:1rem">Your music</h3>
    ${tr.length ? `<ul class="list">${tr.map(it => `<li><span class="num">${esc(String(it.num))}</span><span class="t">${cur?.k === 'tracks' && cur.list[cur.i] === it ? '♪ ' : ''}${esc(it.title)}${hasCopy(it) || it.type === 'local' ? ' <span class="src offl">offline ✓</span>' : ''}</span><button class="btn sm" data-act="trackplay" data-ref="${esc(refOf(it))}" ${trackPlayable(it) ? '' : 'disabled'} aria-label="Play ${esc(it.title)} as background music">▶</button></li>`).join('')}</ul>
      <div class="row" style="margin-top:.5rem"><button class="btn" data-act="snd" data-k="tracks">▶ Play all</button><label class="cb"><input type="checkbox" id="musicshuffle" ${S.musicShuffle ? 'checked' : ''}> Shuffle</label>${cur?.k === 'tracks' ? '<button class="btn" data-act="tracknext">Next track ⏭</button>' : ''}</div>`
    : `<p class="mute" style="font-size:.9rem">Put calm music files (.mp3, .m4a…) in the Drive folder, sync, then in Library tap ⋯ → <b>Use as background music</b>. Files saved on this device work too. To keep them for offline use, tap ⋯ → Keep offline.</p>`}
    <p class="mute" style="font-size:.8rem;margin-top:.7rem">YouTube can't play as background music here (it only plays as a normal video). On iPhone, sound may pause when the screen locks.</p></div>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  snd: async (b, { e, a, n, i, p }) => { if (S.music?.k === b.dataset.k) stopMusic(); else startMusic(b.dataset.k); },
  trackplay: async (b, { e, a, n, i, p }) => { startMusic('track:' + b.dataset.ref); },
  tracknext: async (b, { e, a, n, i, p }) => { playTrack((S.music?.i || 0) + 1); },
  musicstop: async (b, { e, a, n, i, p }) => { stopMusic(); },
  musictoggle: async (b, { e, a, n, i, p }) => { { const it = itemByNum(n); if (!it) return; const on = !it.music;
    if (it.type === 'local'){ it.music = on; await saveDev(); render(); }
    else { const ok = await saveCfg(cfg => { const x = cfg.items.find(i => i.id === it.id); if (x){ if (on) x.music = true; else delete x.music; } }); if (!ok) return; }
    toast(on ? `"${it.title}" is in Your music (Breathe tab)` : 'Removed from Your music'); return; } },
});
onChange(async e => {
  if (e.target.id === 'musicsleep'){ store.set('fp_musicsleep', e.target.value === '0' ? null : e.target.value); armSleep(); return true; }
});
onChange(async e => {
  if (e.target.id === 'musicshuffle'){ S.musicShuffle = e.target.checked; return true; }
});
onChange(async e => {
  if (e.target.id === 'inkey' || e.target.id === 'intune'){ store.set(e.target.id === 'inkey' ? 'fp_inkey' : 'fp_intune', e.target.value); if (S.music?.k?.startsWith('in:')){ const m = S.music; startMusic(m.k, m.withBreath); if (S.music) S.music.pick = m.pick; armRotate(); } return true; }
});
onChange(async e => {
  if (e.target.id === 'inrot'){ store.set('fp_inrot', e.target.value === '0' ? null : e.target.value); armRotate(); return true; }
});

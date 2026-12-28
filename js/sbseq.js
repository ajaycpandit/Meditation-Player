/* ---------- Subliminal maker: a music list under the affirmations ----------
   d.bmode 'one' | 'list'; d.mlist = sound keys in order ('gm:<id>' free music, 'lib:<ref>' library music on this phone,
   'up' the single uploaded song, 'ux:<id>' songs uploaded for lists, or a built-in sound key); d.xfade seconds (2–15);
   d.mend 'rep' (start the list again) | 'last' (repeat the last track). Quick mode: 6 s crossfade, list starts again.
   Songs uploaded for lists: IndexedDB meta 'submusicx_<id>' = { blob, name, profile } — on this phone only. */
const SB_XF_DEF = 6;
const sbBuiltin = k => SB_BEDS.some(b => b[0] === k) && k !== 'none';
function sbKeyName(k){
  if (k.startsWith('gm:')) return gmName(k);
  if (k === 'up') return S.sbMusicName || 'My music';
  if (k.startsWith('ux:')) return S.sbUx?.find(x => x.id === k.slice(3))?.name || 'Uploaded song';
  if (k.startsWith('lib:')) return itemByRef(k.slice(4))?.title || 'Library music';
  return SB_BEDS.find(b => b[0] === k)?.[1] || k;
}
function sbKeySrc(k){ return k.startsWith('gm:') ? 'Free music' : k === 'up' || k.startsWith('ux:') ? 'Uploaded' : k.startsWith('lib:') ? 'Library' : 'Built in'; }
function sbKeyArt(k){
  const g = k.startsWith('gm:') && GM_TRACKS.find(x => 'gm:' + x.id === k); if (g) return g.art;
  const t = SB_TILES.find(x => x[0] === k); if (t) return t[2];
  return 'repeating-linear-gradient(45deg,#2a3156 0 8px,#323a66 8px 16px)';
}
const sbFmt = s => !isFinite(s) ? 'plays to the end' : `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
/* where each song's file is on this phone */
async function sbBlobFor(k){
  if (k.startsWith('gm:')) return (await idbGet('meta', 'gmusic_' + k.slice(3)).catch(() => null))?.blob || null;
  if (k === 'up') return (await idbGet('meta', 'submusic_' + S.profileId).catch(() => null))?.blob || null;
  if (k.startsWith('ux:')) return (await idbGet('meta', 'submusicx_' + k.slice(3)).catch(() => null))?.blob || null;
  if (k.startsWith('lib:')){ const it = itemByRef(k.slice(4)), key = it && (it.type === 'local' ? it.id : hasCopy(it) ? copyKey(it.id) : null); return key ? await idbGet('files', key).catch(() => null) : null; }
  return null;
}
/* a song's length without decoding it (the browser reads it from the file), capped like decoding at 10 minutes */
function sbDurOf(blob){
  return new Promise(res => { const a = new Audio(), u = URL.createObjectURL(blob); let done = false;
    const fin = v => { if (done) return; done = true; URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata'; a.onloadedmetadata = () => fin(isFinite(a.duration) ? a.duration : 0); a.onerror = () => fin(0); setTimeout(() => fin(0), 8000); a.src = u; });
}
async function sbKeyDur(k){
  if (sbBuiltin(k)) return Infinity;
  S.sbDur ||= {}; if (S.sbDur[k] != null) return S.sbDur[k];
  const b = await sbBlobFor(k); if (!b) return S.sbDur[k] = 0;
  let v = await sbDurOf(b);
  if (!v){ try { const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, c = new OAC(1, 1, 22050), raw = await b.arrayBuffer(), buf = await new Promise((ok, no) => { const p = c.decodeAudioData(raw, ok, no); p?.then?.(ok, no); }); v = buf.duration; } catch { v = 0; } }
  return S.sbDur[k] = Math.min(600, v);
}
async function sbDecodeStereo(blob, sr, maxSec = 600){
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new OAC(2, 1, sr), raw = await blob.arrayBuffer();
  const b = await new Promise((res, rej) => { const pr = ctx.decodeAudioData(raw, res, rej); if (pr?.then) pr.then(res, rej); });
  const n = Math.min(b.length, sr * maxSec), L = b.getChannelData(0).slice(0, n), R = (b.numberOfChannels > 1 ? b.getChannelData(1) : b.getChannelData(0)).slice(0, n);
  let s = 0, c = 0; for (let i = 0; i < n; i += 7){ s += L[i] * L[i] + R[i] * R[i]; c += 2; }
  return { L, R, g: 0.1 / (Math.sqrt(s / Math.max(1, c)) || 0.1) };   // each song evened out to the same loudness
}
/* the music object sbRender plays: the plan, plus a loader that decodes a song only when its turn comes */
async function sbSeqMusic(d, sr){
  const items = [];
  for (const k of d.mlist){ const dur = await sbKeyDur(k); if (!dur) throw new Error(`“${sbKeyName(k)}” isn't on this phone any more; remove it from the music list`); items.push({ k, dur }); }
  const plan = sbSeqPlan(items, d.xfade ?? SB_XF_DEF, d.mend || 'rep', d.len * 60);
  return { seq: true, plan, load: async (k, A) => {
    if (sbBuiltin(k)) return { fn: sbMakeBed(k, sr, d.len * 60, A), g: 0.1 / sbBedRms(k, sr) };
    const b = await sbBlobFor(k); if (!b) throw new Error(`“${sbKeyName(k)}” isn't on this phone any more`);
    return sbDecodeStereo(b, sr); } };
}
/* lengths for the screen: read in the background, then redraw once */
function sbDurWarm(d){
  const miss = (d.mlist || []).filter(k => !sbBuiltin(k) && S.sbDur?.[k] == null); if (!miss.length || S.sbDurBusy) return;
  S.sbDurBusy = true; Promise.all(miss.map(sbKeyDur)).finally(() => { S.sbDurBusy = false; render(); });
}
function sbSeqHTML(d, quick){
  const list = d.mlist || []; sbDurWarm(d);
  const X = quick ? SB_XF_DEF : d.xfade ?? SB_XF_DEF, mend = quick ? 'rep' : d.mend || 'rep';
  const items = list.map(k => ({ k, dur: sbBuiltin(k) ? Infinity : S.sbDur?.[k] || 0 })), known = items.every(x => x.dur), T = d.len * 60;
  const plan = known ? sbSeqPlan(items, X, mend, T) : [];
  const rows = list.map((k, i) => `<li class="sbmrow"><span class="sbmn" aria-hidden="true">${i + 1}</span><span class="sbmart" style="background:${sbKeyArt(k)}" aria-hidden="true">♪</span>
      <span class="sbmt"><b>${esc(sbKeyName(k))}</b><small>${sbKeySrc(k)} · ${sbBuiltin(k) ? 'plays to the end' : S.sbDur?.[k] ? sbFmt(S.sbDur[k]) : S.sbDur?.[k] === 0 ? 'not on this phone' : '…'}</small></span>
      <button class="iconbtn sbmx" data-act="sbmrm" data-i="${i}" aria-label="Remove ${esc(sbKeyName(k))} from the list">✕</button>${gripBtn('sbm', i)}</li>`).join('');
  const lastBuiltin = list.findIndex(sbBuiltin);
  const bar = plan.length ? `<div class="sbmtl" role="img" aria-label="${esc(`The tracks play in the order ${plan.map(x => x.i + 1).join(', ')}, with ${X}-second crossfades, filling ${d.len} minutes`)}">${plan.map(x => {
      const a = x.a / T * 100, w = (Math.min(T, x.z) - x.a) / T * 100; return `<i style="left:${a.toFixed(2)}%;width:${Math.max(0.6, w).toFixed(2)}%;background:${sbKeyArt(x.k)}"><span>${x.i + 1}</span></i>`; }).join('')}</div>
    <div class="sbmtlx mute"><span>0</span><span>${Math.round(d.len / 2)} min</span><span>${d.len} min</span></div>` : '';
  const joins = plan.slice(1, 4).map((x, j) => `<button class="btn sm" data-act="sbprev" data-k="xf:${j + 1}">${S.sbPrev === 'xf:' + (j + 1) ? '■ Stop' : `▶ ${plan[j].i + 1}→${x.i + 1}`}</button>`).join('');
  return `<div class="sbmlist">
    ${list.length ? `<ul class="sbmrows">${rows}</ul>` : `<p class="mute sbsmall">No music yet. ${quick ? 'Tap sounds below to add them in order, or' : ''} use <b>Add music</b>.</p>`}
    ${lastBuiltin >= 0 && lastBuiltin < list.length - 1 ? `<p class="sbsmall sbwarn">“${esc(sbKeyName(list[lastBuiltin]))}” plays to the end, so the tracks after it won't be heard. Drag it to the bottom.</p>` : ''}
    <div class="row"><button class="btn sm" data-act="sbmadd">＋ Add music</button><button class="btn sm" data-act="gmopen">⬇ Get free music</button></div>
    ${quick ? '' : `<div class="sbgrid"><label for="sbxf">Crossfade between tracks</label><span class="sbrange"><input type="range" id="sbxf" min="2" max="15" step="1" value="${X}"><b>${X} s</b></span></div>
    <p class="sbgl">When the list ends before the track</p>${sbSeg('sbmend', [['rep', 'Start the list again'], ['last', 'Repeat the last track']], mend, 'When the list ends')}`}
    ${bar}
    ${list.length ? `<div class="row sbmprev"><button class="btn sm" data-act="sbprev" data-k="bed">${S.sbPrev === 'bed' ? '■ Stop' : '▶ Hear 10 seconds'}</button>${joins ? `<span class="mute sbsmall">Hear a crossfade:</span>${joins}` : ''}</div>` : ''}
    ${quick ? `<p class="mute sbsmall">Tracks fade into each other over ${SB_XF_DEF} seconds and the list starts again if it ends early. Change that in Advanced.</p>` : ''}
  </div>`;
}
/* the Add music sheet */
function sbAddHTML(){
  const d = sbD(), mine = musicTracks().filter(t => t.type === 'local' ? isHere(t) : hasCopy(t));
  const groups = { 'Free music': GM_TRACKS.filter(g => S.gmHave?.has(g.id)).map(g => 'gm:' + g.id),
    'My music': [...(S.sbUx || []).map(x => 'ux:' + x.id), ...(S.sbMusicName ? ['up'] : []), ...mine.map(t => 'lib:' + refOf(t))] };
  for (const [k, , g] of SB_BEDS) if (k !== 'none') (groups[g] ||= []).push(k);
  const n = (d.mlist || []).length;
  return `<div class="gmhead"><b>Add music</b><button class="btn sm pri" data-act="sbmaddclose">Done${n ? ` · ${n} in the list` : ''}</button></div>
    <p class="mute sbsmall">Tap to add to the end of the list. The same piece can go in more than once.</p>
    ${['My music', 'Free music', 'Built in', 'Healing tones', 'Nature', 'Noise'].map(g => `<p class="sbgl">${g}</p><div class="sbchips">${(groups[g] || []).map(k => `<button class="sbchip" data-act="sbmput" data-k="${esc(k)}">＋ ${esc(sbKeyName(k))}${g === 'My music' && k.startsWith('ux:') ? '' : ''}</button>`).join('')}
      ${g === 'My music' ? `<label class="sbchip sbfile">⬆ Upload songs<input type="file" id="sbmxfile" multiple accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" hidden></label>` : ''}
      ${g === 'Free music' ? `<button class="sbchip" data-act="gmopen">⬇ Get free music…</button>` : ''}</div>`).join('')}
    ${(S.sbUx || []).length ? `<details class="gmsites"><summary>Uploaded songs on this phone</summary><ul class="sbuxl">${S.sbUx.map(x => `<li><span>${esc(x.name)}</span><button class="iconbtn" data-act="sbuxdel" data-id="${x.id}" aria-label="Delete ${esc(x.name)} from this phone">🗑</button></li>`).join('')}</ul></details>` : ''}`;
}
function sbAddShow(){
  let dl = $('#sbmadddlg'); if (!dl){ dl = document.createElement('dialog'); dl.id = 'sbmadddlg'; dl.className = 'sheetdlg'; dl.setAttribute('aria-label', 'Add music'); document.body.appendChild(dl); dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }); dl.addEventListener('close', () => render()); }
  let body = dl.querySelector('.gmbody'); if (!body){ body = document.createElement('div'); body.className = 'gmbody'; dl.prepend(body); }
  body.innerHTML = sbAddHTML(); if (!dl.open) dl.showModal();
}
async function sbUxScan(){
  try { const vals = await idbReq('meta', 'readonly', o => o.getAll()), keys = await idbReq('meta', 'readonly', o => o.getAllKeys());
    S.sbUx = keys.map((k, i) => [String(k), vals[i]]).filter(([k, v]) => k.startsWith('submusicx_') && v?.profile === S.profileId).map(([k, v]) => ({ id: k.slice(10), name: v.name, at: v.at || 0 })).sort((a, b) => a.at - b.at);
  } catch { S.sbUx = []; }
}
const sbMPut = k => { const d = sbD(); sbSave({ mlist: [...(d.mlist || []), k] }, false); };
onAct({
  sbbmode: async b => { sbStopSounds(); const d = sbD(), k = b.dataset.k;
    const patch = { bmode: k }; if (k === 'list' && !(d.mlist || []).length && d.bed !== 'none') patch.mlist = [d.bed];   // start the list with the sound you had
    sbSave(patch); },
  sbmend: async b => sbSave({ mend: b.dataset.k }),
  sbmrm: async b => { sbStopSounds(); const d = sbD(), l = [...(d.mlist || [])]; l.splice(Number(b.dataset.i), 1); sbSave({ mlist: l }); },
  sbmadd: async () => { if (!S.sbUx) await sbUxScan(); sbAddShow(); },
  sbmaddclose: async () => $('#sbmadddlg')?.close(),
  sbmput: async b => { sbMPut(b.dataset.k); sbAddShow(); toast(`Added ${sbKeyName(b.dataset.k)}`, 1500); },
  sbuxdel: async b => { const id = b.dataset.id; if (!confirm('Delete this song from this phone? It also leaves any music list that uses it.')) return;
    await idbDel('meta', 'submusicx_' + id).catch(() => {}); S.sbUx = (S.sbUx || []).filter(x => x.id !== id);
    const d = sbD(); sbSave({ mlist: (d.mlist || []).filter(k => k !== 'ux:' + id) }, false); sbAddShow(); },
});
onChange(async e => {
  const t = e.target;
  if (t.id === 'sbxf'){ sbSave({ xfade: Number(t.value) }); return true; }
  if (t.id === 'sbmxfile'){ const fs = [...(t.files || [])]; t.value = ''; if (!fs.length) return true;
    const ok = fs.filter(f => /^audio\//.test(f.type) || AUDIO_EXT.test(f.name)); if (!ok.length){ toast('Pick audio files'); return true; }
    const add = [];
    for (const f of ok){ const id = uid(); await idbPut('meta', 'submusicx_' + id, { blob: f, name: f.name.replace(/\.[^.]+$/, ''), profile: S.profileId, at: Date.now() }); add.push('ux:' + id); }
    await sbUxScan(); const d = sbD(); sbSave({ mlist: [...(d.mlist || []), ...add] }, false); sbAddShow();
    toast(`${add.length} song${add.length > 1 ? 's' : ''} saved on this phone and added`); return true; }
  return false;
});

/* =================== SUBLIMINAL MAKER · Practice › Subliminal ===================
   Five steps: Words (your affirmations, pasted lines or a .txt file; "I am ↔ You are"; English / मराठी / both),
   Voice (record each line in a guided recorder, or upload one recording; speed, layers, gap, ears, deeper voice),
   Sound (built-in beds, nature, noise, your own music; binaural or isochronic tones), Mix (Clear / Whisper /
   Subliminal, volumes, fades, length, fade into sleep, a live timeline and a 20-second preview), Make (renders on
   this phone with sbaudio.js and saves the track as a file on this device, so it plays like any other file:
   playlists, sleep timer, lock-screen controls). Recordings and tracks never leave the phone.
   Settings per profile (this device): store prefKey('subl') = { d: draft, tracks: [...] }.
   Recordings: IndexedDB meta 'subrec_<hash of the line>' (shared by every track that uses that line). */
const SB_DEF = { mode: 'quick', from: '', repl: true, step: 1, name: '', src: 'mine', off: {}, paste: '', you: false, lang: 'en', voice: 'rec', speed: 1, layers: 1, gap: 2, lr: true, deep: 0,
  bed: 'tanpura', tone: 'off', wave: 'theta', tdb: -12, level: 'whisper', vdb: -14, mvol: 70, len: 30, min: 1, mout: 3, vstart: 2, vout: 5, sleep: true };
const SB_LEVELS = [['clear', 'Clear', 'easy to hear', 2], ['whisper', 'Whisper', 'just audible', -14], ['subl', 'Subliminal', 'masked', -30]];
const SB_STEPS = ['Words', 'Voice', 'Sound', 'Mix', 'Make'];
/* the settings a track is made with: Quick mode always uses one layer (one line at a time) */
const sbEff = d => { const q = d.mode !== 'adv', o = q ? { ...d, layers: 1 } : { ...d };
  if (d.bmode === 'list' && (d.mlist || []).length){ o.bed = 'seq'; if (q){ o.xfade = SB_XF_DEF; o.mend = 'rep'; } }   // a music list plays instead of the single sound
  return o; };
function sbAll(){ try { return JSON.parse(store.get(prefKey('subl')) || '{}'); } catch { return {}; } }
function sbPut(a){ store.set(prefKey('subl'), JSON.stringify(a)); }
/* Voice speed: one slider over the same eight speeds, with the chosen speed and what it's for */
const SB_SPEEDS = [[0.6, 'Slowest: each word drawn out'], [0.75, 'Slower'], [0.85, 'A little slow, calm'], [1, 'Normal speaking pace'], [1.5, 'Faster: more repetitions a minute'], [2, 'Quick, still clear'], [3, 'Hard to follow: for subliminal layers'], [4, 'Very fast: for subliminal layers']];
function sbSpeedHTML(v){
  const i = Math.max(0, SB_SPEEDS.findIndex(x => x[0] === v)), [sp, txt] = SB_SPEEDS[i];
  return `<span class="sbspeed"><span class="sbspv"><b>${sp}×</b> <span class="mute">${txt}</span></span>
    <input type="range" id="sbspeedr" min="0" max="${SB_SPEEDS.length - 1}" step="1" value="${i}" aria-valuetext="${sp} times, ${txt}">
    <span class="sbspt" aria-hidden="true"><span>0.6× slowest</span><span>4× fastest</span></span></span>`;
}
const sbD = () => ({ ...SB_DEF, ...(sbAll().d || {}) });
function sbSave(patch, again = true){ const a = sbAll(); a.d = { ...sbD(), ...patch }; sbPut(a); if (again) render(); }
const sbTracks = () => (sbAll().tracks || []).filter(t => S.dev.some(x => x.id === t.dev));
const sbHash = s => 'h' + s.trim().split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36) + s.length.toString(36);
const sbYou = t => t.replace(/\bI am\b/g, 'You are').replace(/\bI'm\b/g, 'You\'re').replace(/\bI was\b/g, 'You were').replace(/\bI\b/g, 'You').replace(/\bmyself\b/g, 'yourself').replace(/\bMyself\b/g, 'Yourself')
  .replace(/\bMy\b/g, 'Your').replace(/\bmy\b/g, 'your').replace(/\bmine\b/g, 'yours').replace(/\bme\b/g, 'you');

/* ---------- the words ---------- */
const sbAffSrc = d => d.src === 'mine' || d.src === 'all' || String(d.src).startsWith('grp:');
/* the group choices: your groups (built-in areas, your own, added sets), then the subliminal sets not added yet
   (picking one adds it as a group first) */
const sbGroupSel = d => { const sets = typeof AFF_SETS !== 'undefined' && S.aff ? AFF_SETS.filter(x => !affSetAdded(S.aff, x)) : [];
  return `<optgroup label="Your groups">${sbGroupOpts(d)}</optgroup>${sets.length ? `<optgroup label="Sets for the subliminals">${sets.map(x => `<option value="set:${x.k}">${x.icon} ${esc(x.t)} · ${x.l.length}</option>`).join('')}</optgroup>` : ''}`; };
const sbGroupOpts = d => affAreas().filter(x => S.aff?.items.some(it => it.area === x.k)).map(x => `<option value="grp:${esc(x.k)}" ${d.src === 'grp:' + x.k ? 'selected' : ''}>${x.icon} ${esc(x.name)} · ${S.aff.items.filter(it => it.area === x.k).length}</option>`).join('');
function sbItems(d){
  if (sbAffSrc(d)){ const a = S.aff; if (!a) return null;   // all: the whole set, every area, switched on or not
    const g = d.src.startsWith('grp:') ? d.src.slice(4) : null;   // grp:<k>: one group (built-in area, your own group, or an added set), switched on or not
    const src = d.src === 'all' || g ? a.items.filter(it => (!g || it.area === g) && it.text.trim() && !affMissing(it, a.fields).length) : affReady(a);
    return src.map(it => ({ id: it.id, en: affFill(it, a.fields), mr: (it.mr || '').trim(), area: it.area })); }
  return d.paste.split(/\r?\n/).map(s => s.replace(/^\s*[-•*\d.)]+\s*/, '').trim()).filter(Boolean).slice(0, 200).map(t => ({ id: sbHash(t), en: /[\u0900-\u097F]/.test(t) ? '' : t, mr: /[\u0900-\u097F]/.test(t) ? t : '' }));
}
function sbLines(d){
  const items = sbItems(d) || [], out = [], seen = new Set();
  for (const it of items){ if (d.off[it.id]) continue;
    const texts = [];
    if (it.en && d.lang !== 'mr') texts.push(d.you ? sbYou(it.en) : it.en);
    if (it.mr && (d.lang !== 'en' || !it.en)) texts.push(it.mr);
    if (!texts.length && it.en) texts.push(d.you ? sbYou(it.en) : it.en);
    for (const text of texts){ const key = sbHash(text); if (!seen.has(key)){ seen.add(key); out.push({ key, text }); } } }
  return out;
}
async function sbScan(){
  try { const keys = await idbReq('meta', 'readonly', o => o.getAllKeys()); S.sbRecs = new Set(keys.filter(k => String(k).startsWith('subrec_')).map(k => String(k).slice(7))); } catch { S.sbRecs = new Set(); }
  try { S.sbVoice = (await idbGet('meta', 'subvoice_' + S.profileId))?.name || ''; } catch {}
  try { S.sbMusicName = (await idbGet('meta', 'submusic_' + S.profileId))?.name || ''; } catch {}
  await sbUxScan?.();
  try { const keys = await idbReq('meta', 'readonly', o => o.getAllKeys()); S.gmHave = new Set(keys.filter(k => String(k).startsWith('gmusic_')).map(k => String(k).slice(7))); } catch { S.gmHave = new Set(); }
  render();
}

/* ---------- the view ---------- */
function viewSubliminal(p){
  if (S.sbFor !== S.profileId){ S.sbFor = S.profileId; S.sbRecs = new Set(); S.sbI = 0; sbScan(); }
  const d = sbD();
  if (sbAffSrc(d) && !S.aff && !S.sbAffP) S.sbAffP = affLoad().then(a => { S.aff = a; render(); }).catch(() => {}).finally(() => { S.sbAffP = null; });
  const tracks = sbTracks(), st = sbStreak(p), quick = d.mode !== 'adv';
  const body = quick ? '' : [sbWords, sbVoiceStep, sbSound, sbMix, sbMakeStep][d.step - 1](d);
  return `<div class="card sbx${quick ? ' sbq' : ''}">
    <div class="sbtop"><h2>Subliminal</h2><div class="sbmode" role="group" aria-label="Mode"><button data-act="sbmode" data-k="quick" aria-pressed="${quick}">Quick</button><button data-act="sbmode" data-k="adv" aria-pressed="${!quick}">Advanced</button></div></div>
    <p class="mute sbintro">Your affirmations, in your voice, under music. Made on this phone; nothing is uploaded.</p>
    <div class="sbtracks">${tracks.map(t => { const dv = S.dev.find(x => x.id === t.dev);
      return `<div class="sbtrack"><button class="sbtplay" data-act="sbplay" data-k="${t.id}" aria-label="Play ${esc(t.name)}"><b>▶ ${esc(t.name)}</b><span class="mute">${t.mins} min · ${esc(t.sum || '')} · ${esc(dv.num)}</span></button>
        <button class="iconbtn" data-act="sbmore" data-k="${t.id}" aria-expanded="${S.sbMore === t.id}" aria-label="More for ${esc(t.name)}">⋯</button>
        ${S.sbMore === t.id ? `<div class="row sbtmore"><button class="btn sm" data-act="sbedit" data-k="${t.id}">Edit and remake</button><button class="btn sm" data-act="sbexport" data-k="${t.id}">⬇ Save as file</button><button class="btn sm danger" data-act="sbrm" data-k="${t.id}">Remove</button></div>` : ''}</div>`; }).join('')}
      <button class="btn sm sbnew" data-act="sbnew">＋ New</button></div>
    ${tracks.length ? `<p class="mute sbsmall">${st ? `Listened ${st} day${st > 1 ? 's' : ''} in a row` : 'Listen once a day, at bedtime or first thing in the morning'}</p>` : ''}
    ${quick ? sbQuick(d) : `<div class="sbsteps" role="group" aria-label="Steps">${SB_STEPS.map((l, i) => { const on = d.step === i + 1, done = d.step > i + 1;
      return `<button data-act="sbstep" data-k="${i + 1}" aria-pressed="${on}" class="${done ? 'done' : ''}"><span>${done ? '✓' : i + 1}</span>${l}</button>`; }).join('')}</div>
    <div class="sbbody">${body}</div>
    <div class="row sbnav"><button class="btn" data-act="sbstep" data-k="${Math.max(1, d.step - 1)}" ${d.step === 1 ? 'disabled' : ''}>Back</button>
      ${d.step < 5 ? `<button class="btn pri" data-act="sbstep" data-k="${d.step + 1}">Next: ${SB_STEPS[d.step]}</button>` : ''}</div>`}</div>`;
}
const sbSeg = (act, list, cur, label) => `<div class="seg sbseg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${String(cur) === String(k)}">${l}</button>`).join('')}</div>`;

function sbWords(d){
  const items = sbItems(d), lines = sbLines(d);
  let list = '';
  if (sbAffSrc(d)){
    if (!items) list = `<p class="mute">Loading your affirmations…</p>`;
    else if (!items.length) list = `<p class="mute">You have no affirmations switched on yet. Add some on the Affirmations tab, or paste lines here.</p>`;
    else { const on = items.filter(it => !d.off[it.id]).length;
      list = `<div class="sbcount"><span>${on} of ${items.length} chosen</span><button class="btn sm" data-act="sball" data-k="${on === items.length ? 0 : 1}">${on === items.length ? 'Choose none' : 'Choose all'}</button></div>
        <ul class="sblines">${items.map(it => `<li><label class="sbcb"><input type="checkbox" data-sbsel="${esc(it.id)}" ${d.off[it.id] ? '' : 'checked'}><span>${d.src === 'all' && it.area ? `<span class="sbarea" aria-hidden="true">${AFF_AREAS.find(x => x.k === it.area)?.icon || ''}</span> ` : ''}${esc(d.you && it.en ? sbYou(it.en) : it.en || it.mr)}${it.mr && it.en ? `<span class="mute" lang="mr">${esc(it.mr)}</span>` : ''}</span></label></li>`).join('')}</ul>`; }
  } else list = `<label class="sbpaste">One affirmation per line<textarea id="sbpaste" rows="8" placeholder="I am calm and steady.&#10;I am grateful for today.">${esc(d.paste)}</textarea></label>
    <div class="row"><label class="btn sm sbfile">Open a .txt file<input type="file" id="sbtxt" accept=".txt,text/plain" hidden></label><span class="mute sbsmall">${lines.length} line${lines.length === 1 ? '' : 's'}</span></div>`;
  return `<h3>Affirmations</h3>
    ${sbSeg('sbsrc', [['mine', 'Switched on'], ['all', 'Whole set'], ['paste', 'Paste / file']], d.src, 'Where the words come from')}
    ${S.aff ? `<label class="sbgrp">Or one group <select id="sbgrp"><option value="">—</option>${sbGroupSel(d)}</select></label>` : ''}
    ${list}
    <div class="row sbopts"><button class="btn sm" data-act="sbyou" aria-pressed="${d.you}">I am ↔ You are</button>
      ${sbSeg('sblang', [['en', 'English'], ['mr', 'मराठी'], ['both', 'Both']], d.lang, 'Language')}</div>
    <p class="mute sbsmall">“You are” hears each line as if someone who believes in you is saying it (English lines only). Both records each line in English and in Marathi.</p>`;
}

function sbVoiceStep(d){
  const lines = sbLines(d), recs = S.sbRecs || new Set(), done = lines.filter(l => recs.has(l.key)).length;
  let panel = '';
  if (d.voice === 'rec'){
    if (!lines.length) panel = `<p class="mute">Choose some affirmations in step 1 first.</p>`;
    else { const i = Math.min(S.sbI || 0, lines.length - 1), l = lines[i], has = recs.has(l.key), r = S.sbRec;
      panel = `<div class="sbrec"><span class="mute">Line ${i + 1} of ${lines.length} · recorded ${done}</span>
        <p class="sbline" lang="${/[\u0900-\u097F]/.test(l.text) ? 'mr' : 'en'}">“${esc(l.text)}”</p>
        <div class="sbrecbtns"><button class="iconbtn" data-act="sbgo" data-k="${i - 1}" ${i ? '' : 'disabled'} aria-label="Previous line">‹</button>
          <button class="sbmic ${r ? 'on' : ''}" data-act="${r ? 'sbrecstop' : 'sbrecgo'}" data-k="${l.key}" aria-label="${r ? 'Stop recording' : has ? 'Record this line again' : 'Record this line'}"><i></i></button>
          <button class="iconbtn" data-act="sbgo" data-k="${i + 1}" ${i < lines.length - 1 ? '' : 'disabled'} aria-label="Next line">›</button></div>
        <p class="mute sbsmall" id="sbrectime">${r ? 'Recording… tap ■ to stop and go to the next line' : has ? 'Recorded ✓ · tap the red button to record it again' : 'Tap the red button, say the line, tap again'}</p>
        ${has ? `<div class="row" style="justify-content:center"><button class="btn sm" data-act="sbhear" data-k="${l.key}">▶ Hear it</button><button class="btn sm danger" data-act="sbdelrec" data-k="${l.key}">Delete</button></div>` : ''}</div>
        <details class="sball"><summary>All lines · ${done} of ${lines.length} recorded</summary><ul class="sblines">${lines.map((x, j) => `<li><button class="sbjump" data-act="sbgo" data-k="${j}"><span aria-hidden="true">${recs.has(x.key) ? '✓' : '○'}</span> ${esc(x.text)}<span class="vh">${recs.has(x.key) ? ', recorded' : ', not recorded'}</span></button></li>`).join('')}</ul></details>
        <p class="mute sbsmall">Speak calmly, a hand's width from the phone. Silence at the start and end is trimmed. Each line is kept once and reused in every track.</p>`; }
  } else if (d.voice === 'file') panel = `<div class="sbrec"><p>${S.sbVoice ? `Using <b>${esc(S.sbVoice)}</b>` : 'No recording chosen yet'}</p>
      <div class="row" style="justify-content:center"><label class="btn sm sbfile">${S.sbVoice ? 'Choose another' : 'Choose an audio file'}<input type="file" id="sbvfile" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" hidden></label></div>
      <p class="mute sbsmall">A recording of all your affirmations. It repeats through the track. Kept only on this phone.</p></div>`;
  else panel = lines.length ? ttsPanelHTML(d, lines) : `<p class="mute">Choose some affirmations in step 1 first.</p>`;
  return `<h3>Voice</h3>
    <div class="sbvopts">${[['rec', 'Record my voice', 'Guided, one line at a time · recommended'], ['file', 'Upload a recording', 'An audio file of your affirmations'], ['tts', 'Downloadable voice', 'Made on this phone · English']].map(([k, t, s]) =>
      `<button data-act="sbvoice" data-k="${k}" aria-pressed="${d.voice === k}"><b>${t}</b><span class="mute">${s}</span></button>`).join('')}</div>
    ${panel}
    <h3>Voice effects</h3>
    <div class="sbgrid"><label for="sbspeedr">Speed</label>${sbSpeedHTML(d.speed)}
      <span>Layers</span>${sbSeg('sblayers', [[1, '1'], [2, '2'], [3, '3']], d.layers, 'Layers')}
      <label for="sbgap">Gap between lines</label><span class="sbrange"><input type="range" id="sbgap" min="0" max="6" step="0.5" value="${d.gap}"><b>${d.gap} s</b></span>
      <label for="sbdeep">Voice</label><select id="sbdeep">${VDEPTH.map(([k, l]) => `<option value="${k}" ${String(d.deep) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
      <span>Ears</span><label class="cb"><input type="checkbox" id="sblr" ${d.lr ? 'checked' : ''}> Alternate left and right, line by line</label></div>
    <p class="mute sbsmall">Speed keeps your pitch: below 1× the words are spoken more slowly and calmly, above 1× faster. 1 layer speaks one line at a time (recommended). 2 or 3 layers add the same lines as a soft whisper behind the main voice, overlapping it.</p>`;
}

function sbSound(d){
  const groups = {}; for (const [k, n, g] of SB_BEDS) (groups[g] ||= []).push([k, n]);
  const mine = musicTracks().filter(t => t.type === 'local' ? isHere(t) : hasCopy(t));
  groups['My music'] = [...mine.map(t => ['lib:' + refOf(t), t.title]), ...(S.sbMusicName ? [['up', S.sbMusicName]] : [])];
  groups['Free music'] = GM_TRACKS.filter(g => S.gmHave?.has(g.id)).map(g => ['gm:' + g.id, g.t]);
  const chip = ([k, n]) => `<button class="sbchip" data-act="sbbed" data-k="${esc(k)}" aria-pressed="${d.bed === k}">${esc(n)}</button>`;
  const listMode = d.bmode === 'list';
  return `<h3>Sound bed</h3>
    <button class="linkbtn mmsb" data-act="mmchoose">🎼 Match the music of one of my subliminals</button>
    ${sbSeg('sbbmode', [['one', 'One sound'], ['list', 'Music list']], listMode ? 'list' : 'one', 'One sound or a music list')}
    ${listMode ? sbSeqHTML(d, false) : `${['Built in', 'Healing tones', 'Nature', 'Noise', 'Free music', 'My music', 'None'].map(g => `<p class="sbgl">${g}</p><div class="sbchips">${(groups[g] || []).map(chip).join('')}${g === 'My music' ? `<label class="sbchip sbfile">＋ Upload music<input type="file" id="sbmfile" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" hidden></label>` : ''}${g === 'Free music' ? `<button class="sbchip" data-act="gmopen">⬇ Get music…</button>` : ''}</div>`).join('')}
    <p class="mute sbsmall">Your own music loops for the whole track (songs up to about 10 minutes work best). Library files you've saved on this phone appear here.</p>
    <div class="row"><button class="btn sm" data-act="sbprev" data-k="bed" ${d.bed === 'none' ? 'disabled' : ''}>${S.sbPrev === 'bed' ? '■ Stop' : '▶ Hear 10 seconds'}</button></div>`}
    <h3>Brainwave tones</h3>
    ${sbSeg('sbtone', [['off', 'Off'], ['bin', 'Binaural'], ['iso', 'Isochronic']], d.tone, 'Tones')}
    ${d.tone === 'off' ? '' : `<div class="sbvopts">${Object.entries(SB_WAVES).map(([k, [, t, s]]) => `<button data-act="sbwave" data-k="${k}" aria-pressed="${d.wave === k}"><b>${t}</b><span class="mute">${s}</span></button>`).join('')}</div>
      <div class="sbgrid"><label for="sbtdb">Tone level</label><span class="sbrange"><input type="range" id="sbtdb" min="-30" max="0" step="1" value="${d.tdb}"><b>${d.tdb} dB</b></span></div>
      <p class="mute sbsmall">${d.tone === 'bin' ? 'Binaural beats need headphones: each ear gets a slightly different tone.' : 'Isochronic pulses work on speakers too.'} The evidence that these change brain states is limited; many people simply find them calming.</p>`}`;
}

function sbTimeline(d){
  const W = 330, H = 88, env = sbEnv(d), T = env.T, m0 = d.bed === 'none' ? 0 : d.mvol / 100, v0 = Math.max(0.02, (d.bed === 'none' ? 0.7 : m0) * Math.pow(10, d.vdb / 20));
  const path = (f, peak) => { const pts = []; for (let k = 0; k <= 80; k++){ const t = T * k / 80; pts.push(`${(W * k / 80).toFixed(1)} ${(H - 6 - Math.min(1, peak) * f(t) * (H - 12)).toFixed(1)}`); } const l = 'M' + pts.join(' L'); return [l, `${l} L${W} ${H - 6} L0 ${H - 6} Z`]; };
  const [ml, ma] = path(env.music, m0), [vl, va] = path(env.voice, Math.min(1, v0));
  return `<svg class="sbtl" viewBox="0 0 ${W} 104" role="img" aria-label="Levels over the ${d.len}-minute track: music in gold, affirmations in violet">
    <path d="${ma}" fill="rgba(233,196,106,.18)"/><path d="${ml}" fill="none" stroke="#e9c46a" stroke-width="2"/><path d="${va}" fill="rgba(143,152,239,.25)"/><path d="${vl}" fill="none" stroke="#a9b0ff" stroke-width="2"/>
    <text x="4" y="100">0</text><text x="${W / 2}" y="100" text-anchor="middle">${d.len / 2} min</text><text x="${W - 4}" y="100" text-anchor="end">${d.len} min</text></svg>
    <div class="sbleg"><span><i style="background:#e9c46a"></i> music</span><span><i style="background:#a9b0ff"></i> affirmations</span></div>`;
}
function sbMix(d){
  const lv = SB_LEVELS.find(x => x[0] === d.level), note = d.vdb > -6 ? 'Clear: you hear every word. This is the best-supported way to use affirmations.' : d.vdb > -24 ? 'Whisper: the words sit just under the music; you catch them if you listen.' : 'Subliminal: the music masks the words. Research hasn\'t shown that words you can\'t hear change beliefs; many people still like it as a background.';
  const sl = (id, label, min, max, step, v, show) => `<label for="${id}">${label}</label><span class="sbrange"><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${v}"><b>${show}</b></span>`;
  return `<h3>Mix</h3>
    <div class="sblevels" role="group" aria-label="How loud the affirmations are">${SB_LEVELS.map(([k, t, s]) => `<button data-act="sblevel" data-k="${k}" aria-pressed="${d.level === k}"><b>${t}</b><span>${s}</span></button>`).join('')}</div>
    <p class="mute sbsmall">${note}</p>
    ${sbTimeline(d)}
    <div class="sbgrid">${sl('sbvdb', 'Affirmations', -40, 6, 1, d.vdb, `${d.vdb > 0 ? '+' : ''}${d.vdb} dB`)}${sl('sbmvol', 'Music volume', 0, 100, 5, d.mvol, `${d.mvol}%`)}
      ${sl('sblen', 'Length', 5, 60, 5, d.len, `${d.len} min`)}${sl('sbmin', 'Music fades in', 0, 5, 0.5, d.min, `${d.min} min`)}${sl('sbmout', 'Music fades out', 0, 10, 0.5, d.mout, `${d.mout} min`)}
      ${sl('sbvstart', 'Words start after', 0, 10, 0.5, d.vstart, `${d.vstart} min`)}${sl('sbvout', 'Words fade out', 0, 15, 0.5, d.vout, `${d.vout} min`)}</div>
    <label class="cb sbsleep"><input type="checkbox" id="sbsleep" ${d.sleep ? 'checked' : ''}> Fade into sleep: everything lowers over the last third</label>
    <button class="btn sbprevbtn" data-act="sbprev" data-k="mix">${S.sbPrev === 'mix' ? '■ Stop preview' : S.sbPrevBusy ? 'Preparing…' : '▶ Preview the mix'}</button>
    <p class="mute sbsmall">Affirmations are measured against the music${d.bed === 'none' ? ' (no music: against a normal level)' : ''}${lv ? '' : ' · custom level'}.</p>`;
}
const sbSummary = d => `${SB_LEVELS.find(x => x[0] === d.level)?.[1] || `${d.vdb} dB`} · ${d.bed === 'seq' ? `music list (${(d.mlist || []).length})` : d.bed.startsWith('gm:') ? gmName(d.bed) : d.bed === 'up' ? S.sbMusicName || 'my music' : d.bed.startsWith('lib:') ? (itemByRef(d.bed.slice(4))?.title || 'my music') : (SB_BEDS.find(x => x[0] === d.bed) || [, 'music'])[1]}${d.tone !== 'off' ? ' · ' + SB_WAVES[d.wave][1].split(' ·')[0] : ''}`;
/* lines the downloadable voice can speak: their voice is on this phone */
const sbTtsLines = (d, lines) => { if (!S.ttsHave){ S.ttsHave = new Set(); ttsScan(); } return lines.filter(l => { const v = ttsVoiceFor(d, l.text); return v && S.ttsHave.has(v); }); };
function sbMakeStep(d){
  const lines = sbLines(d), recs = S.sbRecs || new Set(), nRec = d.voice === 'rec' ? lines.filter(l => recs.has(l.key)).length : d.voice === 'tts' ? sbTtsLines(d, lines).length : S.sbVoice ? 1 : 0;
  const warn = d.voice === 'tts' && !nRec ? 'Get a voice in step 2 first (⬇ Get, once, about 60 MB).'
    : d.voice === 'tts' && nRec < lines.length ? `The voice will speak ${nRec} of ${lines.length} lines (the others need a voice for their language).`
    : !nRec ? (d.voice === 'rec' ? 'Record at least one line in step 2 first.' : 'Choose a recording in step 2 first.')
    : d.voice === 'rec' && nRec < lines.length ? `${nRec} of ${lines.length} lines are recorded; only those will be used.` : '';
  const m = S.sbMaking, done = S.sbDone && sbTracks().find(t => t.id === S.sbDone), dv = done && S.dev.find(x => x.id === done.dev);
  const rows = [['Words', `${lines.length} line${lines.length === 1 ? '' : 's'}${d.you ? ' · You are' : ''} · ${{ en: 'English', mr: 'मराठी', both: 'English and मराठी' }[d.lang]}`],
    ['Voice', `${d.voice === 'file' ? esc(S.sbVoice || 'Uploaded') : d.voice === 'tts' ? `${esc(ttsName(d.ttsEn || 'en_US-hfc_female-medium'))} · ${nRec} line${nRec === 1 ? '' : 's'}` : `Your voice · ${nRec} recorded`} · ${d.speed}× · ${d.layers} layer${d.layers > 1 ? 's' : ''}${d.deep ? ' · deeper' : ''}`],
    ['Sound', esc(sbSummary(d).split(' · ').slice(1).join(' · ') || 'No music')], ['Mix', `${d.vdb > 0 ? '+' : ''}${d.vdb} dB · music ${d.mvol}% · ${d.len} min${d.sleep ? ' · fades into sleep' : ''}`]];
  return `<h3>Make</h3>
    <label class="sbname">Name<input id="sbname" maxlength="60" value="${esc(d.name || 'My subliminal')}"></label>
    <dl class="sbsum">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
    ${sbReplHTML(d)}
    ${warn ? `<p class="cxwarn">${warn}</p>` : ''}
    ${m ? `<div class="sbprog" role="progressbar" aria-label="Making your track" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(m.pct * 100)}"><i id="sbbar" style="width:${(m.pct * 100).toFixed(1)}%"></i></div>
      <p class="mute sbsmall" id="sbprogt">${m.stage}</p><button class="btn sm" data-act="sbcancel">Cancel</button>`
    : `<button class="btn pri sbmake" data-act="sbmake" ${nRec ? '' : 'disabled'}>Make my subliminal</button>
      <p class="mute sbsmall">About ${Math.max(1, Math.round(d.len / 30))} to ${Math.max(2, Math.round(d.len / 10))} minutes of work for this phone; keep the app open. It's saved on this phone as an audio file (about 1 MB a minute).</p>`}
    ${dv ? `<div class="sbready"><b>Ready · ${esc(done.name)} · ${done.mins} min · ${esc(dv.num)}</b>
      <div class="row"><button class="btn pri" data-act="sbplay" data-k="${done.id}">▶ Play</button><button class="btn sm" data-act="sbexport" data-k="${done.id}">⬇ Save as file</button><button class="btn sm" data-act="sbwav">⬇ WAV (larger)</button></div>
      <p class="mute sbsmall">It's in Library under the files on this device as ${esc(dv.num)}, so you can add it to a playlist and use the sleep timer and lock-screen controls.</p></div>` : ''}`;
}
function sbStreak(p){
  const refs = new Set(sbTracks().map(t => 'local:' + t.dev)); if (!refs.size) return 0;
  const days = new Set(profileHistory(p).filter(e => refs.has(String(e.ref)) && (e.done || e.heard >= 60)).map(e => localKey(new Date(e.at))));
  let n = 0; const dt = new Date(); if (!days.has(localKey(dt))) dt.setDate(dt.getDate() - 1); while (days.has(localKey(dt))){ n++; dt.setDate(dt.getDate() - 1); } return n;
}

/* ---------- recording ---------- */
async function sbRecStart(key){
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return toast('This browser can\'t record audio. Upload a recording instead.');
  sbStopSounds();
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true } }); } catch { S.sbChain = false; render(); return toast('Microphone permission was not given.'); }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  S.sbRec = { rec, stream, chunks, t0: Date.now(), key }; rec.start(250); render();
  S.sbRecT = setTimeout(() => sbRecStop(true), 60000);
}
function sbRecStop(save){
  const r = S.sbRec; if (!r) return; S.sbRec = null; clearTimeout(S.sbRecT);
  r.rec.onstop = async () => { r.stream.getTracks().forEach(t => t.stop());
    const secs = (Date.now() - r.t0) / 1000;
    if (save){ if (secs < 0.8){ toast('That was too short. Try again.'); render(); return; }
      const line = sbLines(sbD()).find(l => l.key === r.key);
      await idbPut('meta', 'subrec_' + r.key, { blob: new Blob(r.chunks, { type: r.rec.mimeType || 'audio/mp4' }), secs, at: Date.now(), text: line?.text || '' });
      (S.sbRecs ||= new Set()).add(r.key); for (const k in S.sbClips || {}) if (k.startsWith(r.key)) delete S.sbClips[k];
      const lines = sbLines(sbD()), i = lines.findIndex(l => l.key === r.key), next = lines.findIndex((l, j) => j > i && !S.sbRecs.has(l.key));
      S.sbI = next >= 0 ? next : Math.min(lines.length - 1, i + 1);
      if (S.sbChain && next >= 0){ render(); setTimeout(() => { if (S.sbChain && !S.sbRec) sbRecStart(lines[next].key); }, 700); return; } }
    S.sbChain = false; render(); };
  try { r.rec.stop(); } catch { r.stream.getTracks().forEach(t => t.stop()); render(); }
}
function sbStopSounds(){ try { S.sbAud?.pause(); } catch {} S.sbAud = null; try { S.sbSrc?.stop(); } catch {} S.sbSrc = null; if (S.sbPrev){ S.sbPrev = null; render(); } }

/* ---------- making ---------- */
async function sbClipsFor(d, onLine, max = Infinity){
  if (d.voice === 'tts'){
    const ls = sbTtsLines(d, sbLines(d)).slice(0, max), out = [];
    for (let i = 0; i < ls.length; i++){ onLine?.(i, ls.length); const v = ttsVoiceFor(d, ls[i].text), blob = await ttsLine(v, ls[i]); out.push(await sbClip(`tts${v}${ls[i].key}`, blob, d.speed, d.deep)); }
    return out;
  }
  if (d.voice === 'file'){ const r = await idbGet('meta', 'subvoice_' + S.profileId).catch(() => null); return r?.blob ? [await sbClip('vf' + (r.at || 0), r.blob, d.speed, d.deep)] : []; }
  const out = [];
  for (const l of sbLines(d)){ if (!S.sbRecs?.has(l.key)) continue; const r = await idbGet('meta', 'subrec_' + l.key).catch(() => null); if (r?.blob) out.push(await sbClip(l.key + (r.at || ''), r.blob, d.speed, d.deep)); }
  return out;
}
async function sbMusicFor(d, sr){
  if (d.bed === 'seq') return sbSeqMusic(d, sr);
  let blob = null;
  if (d.bed === 'up') blob = (await idbGet('meta', 'submusic_' + S.profileId).catch(() => null))?.blob;
  else if (d.bed.startsWith('gm:')) blob = (await idbGet('meta', 'gmusic_' + d.bed.slice(3)).catch(() => null))?.blob;
  else if (d.bed.startsWith('lib:')){ const it = itemByRef(d.bed.slice(4)), key = it && (it.type === 'local' ? it.id : hasCopy(it) ? copyKey(it.id) : null); if (key) blob = await idbGet('files', key).catch(() => null); }
  else return null;
  if (!blob) throw new Error('your music isn\'t on this phone any more; pick another sound');
  const mk = `${d.bed}|${sr}|${blob.size}`; if (S.sbMusic?.k === mk) return S.sbMusic.v;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, ctx = new OAC(2, 1, sr), raw = await blob.arrayBuffer();
  const b = await new Promise((res, rej) => { const pr = ctx.decodeAudioData(raw, res, rej); if (pr?.then) pr.then(res, rej); });
  const n = Math.min(b.length, sr * 600), L = b.getChannelData(0).slice(0, n), R = (b.numberOfChannels > 1 ? b.getChannelData(1) : b.getChannelData(0)).slice(0, n);
  const v = { L, R }; S.sbMusic = { k: mk, v }; return v;
}
async function sbMake(asWav){
  if (S.sbMaking) return;
  const d = sbEff(sbD()), name = (d.name || 'My subliminal').trim(); sbStopSounds();
  S.sbMaking = { pct: 0, stage: 'Preparing your recordings…', cancel: false }; S.sbDone = null; render();
  const paint = () => { const b = $('#sbbar'), t = $('#sbprogt'), m = S.sbMaking; if (!m) return; if (b){ b.style.width = (m.pct * 100).toFixed(1) + '%'; b.parentElement.setAttribute('aria-valuenow', Math.round(m.pct * 100)); } if (t) t.textContent = m.stage; };
  try {
    const clips = await sbClipsFor(d, (i, n) => { if (S.sbMaking){ S.sbMaking.stage = `Speaking line ${i + 1} of ${n}…`; paint(); } }); if (!clips.length) throw new Error('no recordings found');
    const sink = asWav ? sbSinkWav(SB_SR) : (await sbSinkM4a()) || sbSinkWav(22050);
    S.sbMaking.stage = 'Loading the music…'; paint();
    const music = await sbMusicFor(d, sink.sr);
    const t0 = Date.now();
    const blob = await sbRender(d, clips, music, sink, { cancelled: () => S.sbMaking?.cancel, progress: x => { const m = S.sbMaking; if (!m) return; m.pct = x;
      const el = (Date.now() - t0) / 1000, left = x > 0.03 ? el / x - el : 0; m.stage = `Making ${Math.round(x * 100)}%${left > 5 ? ` · about ${left > 90 ? Math.round(left / 60) + ' min' : Math.round(left) + ' s'} left` : ''}`; paint(); } });
    const file = new File([blob], `${fileSafe(name)}.${sink.ext}`, { type: sink.type });
    if (asWav){ saveBlob(file, file.name); toast('WAV file ready'); return; }
    S.sbMaking.stage = 'Saving on this phone…'; paint();
    await addLocalFiles([file]);
    const dv = S.dev.find(x => x.file === file.name && x.size === file.size && isHere(x)); if (!dv) throw new Error('it couldn\'t be saved on this phone (storage may be full)');
    const a = sbAll(), id = uid(), old = d.from && d.repl && (a.tracks || []).find(x => x.id === d.from);
    if (old){ await idbDel('files', old.dev).catch(() => {}); S.localIds.delete(old.dev); S.dev = S.dev.filter(x => x.id !== old.dev); await saveDev(); a.tracks = a.tracks.filter(x => x.id !== old.id); }
    (a.tracks ||= []).push({ id, name, dev: dv.id, mins: d.len, sum: sbSummary(d), fmt: sink.codec || 'wav', at: Date.now(), d: { ...d, step: 4 } });
    a.d = { ...d, name, from: '' }; sbPut(a); S.sbDone = id;
    toast(`Ready: ${name} (${dv.num})${sink.ext === 'wav' ? ' · saved as WAV, since this browser can\'t make AAC' : ''}`, 5000);
  } catch (e){ if (e.message !== 'cancelled') toast('Couldn\'t make it: ' + e.message, 6000); }
  finally { S.sbMaking = null; render(); }
}
async function sbPreview(which){
  if (S.sbPrev === which){ sbStopSounds(); return; }
  sbStopSounds(); const d = sbEff(sbD()), a = ac(); if (!a) return toast('This browser can\'t play generated sound');
  S.sbPrevBusy = true; render();
  try {
    const sr = 22050, T = d.len * 60;
    const clips = which === 'mix' ? await sbClipsFor(d, null, d.voice === 'tts' ? 6 : Infinity) : [];
    if (which === 'mix' && !clips.length) toast('No recordings yet: you\'ll hear just the music', 3500);
    const music = await sbMusicFor(d, sr);
    /* the mix preview starts with your first line, at full level, and lasts long enough to hear every line once
       (12 s to a minute; a long uploaded recording plays its first minute) */
    const xf = which.startsWith('xf:') && music?.seq ? music.plan[Number(which.slice(3))] : null;   // hear one join of the music list
    if (which.startsWith('xf:') && !xf) throw new Error('that crossfade is past the end of the track');
    const cycle = clips.reduce((a, c) => a + c.length / SB_VSR + d.gap, 0), secs = xf ? Math.round(xf.xin + 8) : which === 'bed' ? 10 : Math.round(Math.min(60, Math.max(12, cycle + 2.5)));
    const t0 = xf ? Math.max(0, xf.a - 4) : which === 'bed' ? Math.max(0, Math.min(T - secs, 60)) : 0;
    const o = which === 'bed' || xf ? { ...d, sleep: false, min: 0, tone: 'off' } : { ...d, vstart: 1 / 60, vramp: 0.5, min: 0.02, sleep: false, len: Math.max(d.len, 5) };
    const out = await sbRender(o, clips, music, sbSinkBuf(sr, secs), { t0, dur: secs });
    if (a.state === 'suspended') await a.resume();
    const buf = a.createBuffer(2, out.L.length, sr); buf.getChannelData(0).set(out.L); buf.getChannelData(1).set(out.R);
    const src = a.createBufferSource(); src.buffer = buf; src.connect(a.destination); src.start();
    S.sbSrc = src; S.sbPrev = which; src.onended = () => { if (S.sbSrc === src){ S.sbSrc = null; S.sbPrev = null; render(); } };
  } catch (e){ toast('Couldn\'t preview: ' + e.message, 5000); }
  finally { S.sbPrevBusy = false; render(); }
}

/* ---------- Quick mode: one screen ---------- */
const SB_TILES = [['pad', 'calm', 'linear-gradient(135deg,#b9c6f5,#5a64b8)'], ['keys', 'piano', 'linear-gradient(135deg,#f1e6d2,#9a8466)'], ['tanpura', 'calm', 'linear-gradient(135deg,#f3d78f,#c98b3a)'], ['rain', 'nature', 'linear-gradient(160deg,#9fb6d9,#3d5f8f)'], ['ocean', 'nature', 'linear-gradient(180deg,#7fd3d0,#1f6f8b)'],
  ['bowls', 'calm', 'radial-gradient(circle at 50% 40%,#f6e3b4,#a7794a)'], ['om', 'deep', 'linear-gradient(135deg,#c3b5f5,#5a4aa8)'], ['bells', 'calm', 'linear-gradient(135deg,#f7d9a8,#b9804a)'],
  ['drone', 'soft', 'linear-gradient(135deg,#a9c7f0,#4a5fa8)'], ['river', 'nature', 'linear-gradient(160deg,#9fe0c2,#2f7f6a)'], ['forest', 'nature', 'linear-gradient(160deg,#c3e8a0,#3f7a3a)'], ['night', 'sleep', 'linear-gradient(180deg,#4a5a9a,#141a3a)'], ['f432', 'tone', 'linear-gradient(135deg,#f6d6a0,#b86b4a)'], ['f528', 'tone', 'linear-gradient(135deg,#a8e6d8,#3a8a8a)'], ['brown', 'sleep', 'linear-gradient(135deg,#c7a583,#5c3f2a)'],
  ['pink', 'focus', 'linear-gradient(135deg,#f2b8c8,#8f4a68)'], ['white', 'focus', 'linear-gradient(135deg,#e8ecf5,#8a93ad)'], ['none', 'voice only', 'linear-gradient(135deg,#3a4068,#252a48)']];
function sbQuick(d){
  const items = sbItems(d), lines = sbLines(d), recs = S.sbRecs || new Set(), nRec = lines.filter(l => recs.has(l.key)).length, r = S.sbRec;
  const C = 2 * Math.PI * 19, ringOn = lines.length ? C * nRec / lines.length : 0, next = lines.find(l => !recs.has(l.key));
  const lineRows = sbAffSrc(d) && !items ? '<li class="mute">Loading your affirmations…</li>' : lines.length ? lines.map(l => { const on = r?.key === l.key, has = recs.has(l.key);
    return `<li class="${on ? 'rec' : ''}"><span class="sbqmark" aria-hidden="true">${on ? '●' : has ? '✓' : '○'}</span>
      ${has && !on ? `<button class="sbqtext" data-act="sbhear" data-k="${l.key}" aria-label="Hear: ${esc(l.text)}">${esc(l.text)}</button>` : `<span class="sbqtext">${esc(l.text)}</span>`}
      <button class="sbqrec ${on ? 'on' : ''}" data-act="${on ? 'sbrecstop' : 'sbrecgo'}" data-k="${l.key}" aria-label="${on ? 'Stop recording' : has ? 'Record again' : 'Record this line'}"><i></i></button></li>`; }).join('')
    : `<li class="mute">${d.src === 'mine' ? 'No affirmations switched on yet: add some on the Affirmations tab, or choose Pasted lines.' : d.src === 'all' ? 'No affirmations yet: add some on the Affirmations tab.' : 'Paste one affirmation per line above.'}</li>`;
  const mine = musicTracks().filter(t => t.type === 'local' ? isHere(t) : hasCopy(t));
  const tiles = [...SB_TILES.map(([k, tag, art]) => [k, (SB_BEDS.find(b => b[0] === k) || [])[1], tag, art]),
    ...mine.slice(0, 3).map(t => ['lib:' + refOf(t), t.title, 'yours', 'repeating-linear-gradient(45deg,#2a3156 0 8px,#323a66 8px 16px)']),
    ...GM_TRACKS.filter(g => S.gmHave?.has(g.id)).map(g => ['gm:' + g.id, g.t, 'free', g.art]),
    ['up', S.sbMusicName || 'Upload music', S.sbMusicName ? 'yours' : '＋', 'repeating-linear-gradient(45deg,#2a3156 0 8px,#323a66 8px 16px)']];
  const extra = [d.speed > 1 && `${d.speed}×`, d.tone !== 'off' && SB_WAVES[d.wave][1].split(' ·')[0], d.deep && 'deeper voice', !d.lr && 'both ears'].filter(Boolean);
  const m = S.sbMaking, done = S.sbDone && sbTracks().find(t => t.id === S.sbDone), dv = done && S.dev.find(x => x.id === done.dev);
  const bedName = d.bmode === 'list' && (d.mlist || []).length ? `music list (${d.mlist.length})` : d.bed.startsWith('gm:') ? gmName(d.bed) : d.bed === 'up' ? (S.sbMusicName || 'my music') : d.bed.startsWith('lib:') ? (itemByRef(d.bed.slice(4))?.title || 'my music') : (SB_BEDS.find(b => b[0] === d.bed) || [, 'music'])[1];
  const lvName = SB_LEVELS.find(x => x[0] === d.level)?.[1] || `${d.vdb} dB`, can = d.voice === 'file' ? !!S.sbVoice : d.voice === 'tts' ? sbTtsLines(d, lines).length > 0 : nRec > 0;
  return `<section class="sbqsec"><div class="sbqh"><span class="sbqn" aria-hidden="true">1</span><h3>Your words</h3>
      <select id="sbqsrc" aria-label="Where the words come from"><option value="mine" ${d.src === 'mine' ? 'selected' : ''}>My affirmations (switched on)${items && d.src === 'mine' ? ` · ${lines.length}` : ''}</option><option value="all" ${d.src === 'all' ? 'selected' : ''}>The whole affirmation set${items && d.src === 'all' ? ` · ${lines.length}` : ''}</option>${S.aff ? sbGroupSel(d) : ''}<option value="paste" ${d.src === 'paste' ? 'selected' : ''}>Pasted lines</option></select></div>
    ${d.src === 'paste' ? `<label class="sbpaste"><span class="vh">One affirmation per line</span><textarea id="sbpaste" rows="4" placeholder="One affirmation per line">${esc(d.paste)}</textarea></label>` : ''}
    ${sbAffSrc(d) && items?.length ? `<details class="sbqpick" ${S.sbqPick ? 'open' : ''}><summary data-act="sbqpick">Choose affirmations · ${items.filter(it => !d.off[it.id]).length} of ${items.length}</summary>
      <div class="sbcount"><span class="mute">Ticked ones are used, in this order.</span><button class="btn sm" data-act="sball" data-k="${items.every(it => !d.off[it.id]) ? 0 : 1}">${items.every(it => !d.off[it.id]) ? 'Choose none' : 'Choose all'}</button></div>
      <ul class="sblines">${items.map(it => `<li><label class="sbcb"><input type="checkbox" data-sbsel="${esc(it.id)}" ${d.off[it.id] ? '' : 'checked'}><span>${d.src === 'all' && it.area ? `<span class="sbarea" aria-hidden="true">${AFF_AREAS.find(x => x.k === it.area)?.icon || ''}</span> ` : ''}${esc(d.you && it.en ? sbYou(it.en) : it.en || it.mr)}${it.mr && it.en ? `<span class="mute" lang="mr">${esc(it.mr)}</span>` : ''}</span></label></li>`).join('')}</ul></details>` : ''}
    <div class="sbqvoice">${sbSeg('sbvoice', [['rec', 'My voice'], ['tts', 'Phone voice']], d.voice === 'tts' ? 'tts' : 'rec', 'Who speaks')}</div>
    ${d.voice === 'tts' ? (lines.length ? ttsPanelHTML(d, lines) : '') : d.voice === 'file' ? `<p class="sbsmall">Using your uploaded recording <b>${esc(S.sbVoice || '')}</b>. <button class="linkbtn" data-act="sbvoice" data-k="rec">Record line by line instead</button></p>` : `
    <div class="sbqprog"><svg width="46" height="46" viewBox="0 0 46 46" role="img" aria-label="${nRec} of ${lines.length} recorded"><circle cx="23" cy="23" r="19" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="5"/><circle cx="23" cy="23" r="19" fill="none" stroke="#a9b0ff" stroke-width="5" stroke-linecap="round" stroke-dasharray="${ringOn.toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 23 23)"/><text x="23" y="27" text-anchor="middle">${nRec}/${lines.length}</text></svg>
      <span class="sbsmall">${!lines.length ? '' : S.sbChain ? 'Recording each line in turn. Tap Finish when you want to stop.' : next ? `${lines.length - nRec} line${lines.length - nRec > 1 ? 's' : ''} left. Record all walks you through them, one after another.` : 'All lines recorded. Tap a line to hear it, or its button to record again.'}</span>
      ${lines.length ? `<button class="sbqall ${S.sbChain ? 'on' : ''}" data-act="sbqall">${S.sbChain ? '■ Finish' : next ? '● Record all' : '✓ Done'}</button>` : ''}</div>
    <ul class="sbqlines">${lineRows}</ul>`}
    <div class="row sbopts"><button class="btn sm" data-act="sbyou" aria-pressed="${d.you}">I am ↔ You are</button>${sbSeg('sblang', [['en', 'English'], ['mr', 'मराठी'], ['both', 'Both']], d.lang, 'Language')}</div>
    <div class="sbqpace"><span class="sbsmall">Speaking pace</span>${sbSeg('sbspeed', [[0.6, 'Slowest'], [0.75, 'Slower'], [0.85, 'Slow'], [1, 'Normal']], d.speed, 'Speaking pace')}${d.speed > 1 ? `<span class="mute sbsmall">Now ${d.speed}× (set in Advanced)</span>` : ''}</div></section>
  <section class="sbqsec sbqsnd"><div class="sbqh"><span class="sbqn" aria-hidden="true">2</span><h3>Sound</h3><span class="mute sbsmall">${d.bmode === 'list' ? 'tap to add' : 'tap again to hear'}</span></div>
    <button class="linkbtn mmsb" data-act="mmchoose">🎼 Match the music of one of my subliminals</button>
    ${sbSeg('sbbmode', [['one', 'One sound'], ['list', 'Music list']], d.bmode === 'list' ? 'list' : 'one', 'One sound or a music list')}
    ${d.bmode === 'list' ? sbSeqHTML(d, true) : ''}
    <div class="sbtiles">${tiles.filter(([k]) => d.bmode !== 'list' || k !== 'none').map(([k, n, tag, art]) => { const on = d.bmode !== 'list' && d.bed === k, playing = on && S.sbPrev === 'bed';
      return `<button class="sbtile" data-act="sbqtile" data-k="${esc(k)}" aria-pressed="${on}" aria-label="${esc(n)}${on ? playing ? ', playing; tap to stop' : ', chosen; tap to hear' : ''}"><span class="art" style="background:${art}"><em>${playing ? '■' : on ? '▶' : esc(tag)}</em></span><span class="nm">${esc(n)}</span></button>`; }).join('')}</div>
    ${d.bmode === 'list' ? '' : `<button class="btn sm gmbtn" data-act="gmopen">⬇ Get free music…</button>`}
    <input type="file" id="sbmfile" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" hidden></section>
  <section class="sbqsec"><div class="sbqh"><span class="sbqn" aria-hidden="true">3</span><h3>How it sounds</h3></div>
    <div class="sbqlv" role="group" aria-label="How loud the words are">${SB_LEVELS.map(([k, t], i) => `<button data-act="sblevel" data-k="${k}" aria-pressed="${d.level === k}"><span class="bars" aria-hidden="true"><i></i><i style="height:${[20, 11, 4][i]}px"></i></span><b>${t}</b></button>`).join('')}</div>
    <p class="mute sbsmall">${d.vdb > -6 ? 'Every word easy to hear: the best-supported way to use affirmations.' : d.vdb > -24 ? 'Words just under the music; you catch them if you listen.' : 'Words masked by the music. Research hasn\'t shown this changes beliefs; many like it as a background.'}</p>
    <div class="sbqlen" role="group" aria-label="Length">${[10, 20, 30, 45, 60].map(n => `<button data-act="sbqlen" data-k="${n}" aria-pressed="${d.len === n}">${n} min</button>`).join('')}</div>
    <label class="cb sbsleep"><input type="checkbox" id="sbsleep" ${d.sleep ? 'checked' : ''}> Fade into sleep at the end</label>
    <button class="btn sbprevbtn" data-act="sbprev" data-k="mix">${S.sbPrev === 'mix' ? '■ Stop preview' : S.sbPrevBusy ? 'Preparing…' : '▶ Preview the mix'}</button>
    <p class="mute sbsmall">${extra.length ? `Also using your Advanced settings: ${extra.join(' · ')}. ` : ''}Speed, layers, tones, fades and the name are in <button class="linkbtn" data-act="sbmode" data-k="adv">Advanced</button>.</p></section>
  ${sbReplHTML(d)}
  ${dv ? `<section class="sbready"><b>Ready · ${esc(done.name)} · ${done.mins} min · ${esc(dv.num)}</b>
    <div class="row"><button class="btn pri" data-act="sbplay" data-k="${done.id}">▶ Play</button><button class="btn sm" data-act="sbexport" data-k="${done.id}">⬇ Save as file</button><button class="btn sm" data-act="sbedit" data-k="${done.id}">Change in Advanced</button></div>
    <p class="mute sbsmall">Also on the Play screen and in Library as ${esc(dv.num)}, for playlists and the sleep timer.</p></section>` : ''}
  <div class="sbmakebar"><button class="sbbig ${m ? 'busy' : ''}" data-act="${m ? 'sbcancel' : 'sbmake'}" ${m || can ? '' : 'disabled'} aria-label="${m ? 'Making, tap to cancel' : 'Make'}">
    <i id="sbbar" style="width:${m ? (m.pct * 100).toFixed(1) : 0}%"></i><span id="sbprogt">${m ? m.stage : can ? `Make · ${d.len} min · ${esc(bedName)} · ${lvName}` : d.voice === 'file' ? 'Choose a recording first' : d.voice === 'tts' ? 'Get a voice first' : 'Record at least one line first'}</span></button></div>`;
}
function sbReplHTML(d){
  const t = d.from && sbTracks().find(x => x.id === d.from); if (!t) return '';
  return `<div class="sbrepl"><span>Remaking <b>${esc(t.name)}</b>:</span>${sbSeg('sbrepl', [['1', 'Replace it'], ['0', 'Keep both']], d.repl ? '1' : '0', 'When the new version is made')}</div>`;
}
/* the shelf on Play and Library */
function sbShelf(){
  const t = (sbAll().tracks || []).filter(x => S.dev.some(v => v.id === x.dev && isHere(v))); if (!t.length) return '';
  return `<div class="card sbshelf"><div class="sbshelfh"><h2>Subliminals</h2><button class="btn sm" data-act="sbopen">＋ Make one</button></div>
    <div class="sbshelfrow">${t.slice().reverse().map(x => { const dv = S.dev.find(v => v.id === x.dev), tile = SB_TILES.find(z => z[0] === x.d?.bed);
      return `<button class="sbshelfi" data-act="sbplay" data-k="${x.id}" aria-label="Play ${esc(x.name)}, ${x.mins} minutes"><span class="art" style="background:${tile ? tile[2] : 'repeating-linear-gradient(45deg,#2a3156 0 8px,#323a66 8px 16px)'}"><em>▶</em></span><b>${esc(x.name)}</b><span class="mute">${x.mins} min · ${esc(dv.num)}</span></button>`; }).join('')}</div></div>`;
}

onAct({
  sbmode: async b => { sbStopSounds(); sbSave({ mode: b.dataset.k }); },
  sbrepl: async b => sbSave({ repl: b.dataset.k === '1' }),
  sbqall: async () => { if (S.sbChain || S.sbRec){ S.sbChain = false; sbRecStop(true); return; } const d = sbD(), l = sbLines(d).find(x => !S.sbRecs?.has(x.key)); if (!l) return toast('Every line is recorded. Tap a line\'s button to record it again.'); S.sbChain = true; sbRecStart(l.key); },
  sbqtile: async b => { const k = b.dataset.k, d = sbD();
    if (d.bmode === 'list'){ if (k === 'up' && !S.sbMusicName){ if (!S.sbUx) await sbUxScan(); sbAddShow(); return; } sbStopSounds(); sbSave({ mlist: [...(d.mlist || []), k] }); toast(`Added ${sbKeyName(k)}`, 1500); return; }
    if (k === 'up' && !S.sbMusicName){ $('#sbmfile')?.click(); return; } if (d.bed === k) return sbPreview('bed'); sbStopSounds(); sbSave({ bed: k }); },
  sbqpick: async (b, { e }) => { e?.preventDefault?.(); S.sbqPick = !S.sbqPick; render(); },
  sbqlen: async b => sbSave({ len: Number(b.dataset.k) }),
  sbopen: async () => { S.tab = 'breathe'; store.set(prefKey('pxtab'), 'sub'); render(); scrollTo(0, 0); },
  sbstep: async b => { sbStopSounds(); sbSave({ step: Number(b.dataset.k) }); document.querySelector('.sbx')?.scrollIntoView({ block: 'start', behavior: 'smooth' }); },
  sbnew: async () => { const o = sbD(), a = sbAll(); a.d = { ...SB_DEF, paste: o.paste, src: o.src, mode: o.mode }; sbPut(a); S.sbDone = null; render(); },
  sbsrc: async b => sbSave({ src: b.dataset.k }),
  sblang: async b => sbSave({ lang: b.dataset.k }),
  sbyou: async () => sbSave({ you: !sbD().you }),
  sball: async b => { const d = sbD(), off = {}; if (b.dataset.k === '0') for (const it of sbItems(d) || []) off[it.id] = true; sbSave({ off }); },
  sbvoice: async b => sbSave({ voice: b.dataset.k }),
  sbspeed: async b => sbSave({ speed: Number(b.dataset.k) }),
  sblayers: async b => sbSave({ layers: Number(b.dataset.k) }),
  sbgo: async b => { S.sbChain = false; if (S.sbRec) sbRecStop(false); S.sbI = Math.max(0, Number(b.dataset.k)); render(); },
  sbrecgo: async b => sbRecStart(b.dataset.k),
  sbrecstop: async () => sbRecStop(true),
  sbhear: async b => { sbStopSounds(); const r = await idbGet('meta', 'subrec_' + b.dataset.k).catch(() => null); if (!r?.blob) return; const el = S.sbAud = new Audio(URL.createObjectURL(r.blob)); el.play().catch(() => {}); },
  sbdelrec: async b => { await idbDel('meta', 'subrec_' + b.dataset.k).catch(() => {}); S.sbRecs?.delete(b.dataset.k); render(); },
  sbbed: async b => { sbStopSounds(); sbSave({ bed: b.dataset.k }); },
  sbtone: async b => sbSave({ tone: b.dataset.k }),
  sbwave: async b => sbSave({ wave: b.dataset.k }),
  sblevel: async b => { const l = SB_LEVELS.find(x => x[0] === b.dataset.k); sbSave({ level: l[0], vdb: l[3] }); },
  sbprev: async b => sbPreview(b.dataset.k),
  sbmake: async () => sbMake(false),
  sbwav: async () => sbMake(true),
  sbcancel: async () => { if (S.sbMaking) S.sbMaking.cancel = true; },
  sbplay: async b => { const t = sbTracks().find(x => x.id === b.dataset.k), dv = t && S.dev.find(x => x.id === t.dev); if (dv){ sbStopSounds(); playQueue([dv.num], ''); } },
  sbmore: async b => { S.sbMore = S.sbMore === b.dataset.k ? null : b.dataset.k; render(); },
  sbedit: async b => { const t = sbTracks().find(x => x.id === b.dataset.k); if (!t) return; const a = sbAll(); a.d = { ...SB_DEF, ...t.d, name: t.name, step: 4, mode: 'adv', from: t.id, repl: true }; sbPut(a); S.sbMore = null; S.sbDone = null; render(); toast('Change anything, then Make again'); },
  sbexport: async b => { const t = sbTracks().find(x => x.id === b.dataset.k), dv = t && S.dev.find(x => x.id === t.dev); const f = dv && await idbGet('files', dv.id).catch(() => null); if (!f) return toast('That file isn\'t on this phone'); saveBlob(f, dv.file || `${fileSafe(t.name)}.m4a`); },
  sbrm: async b => { const a = sbAll(), t = (a.tracks || []).find(x => x.id === b.dataset.k); if (!t || !confirm(`Remove "${t.name}" from this phone? Your recordings stay.`)) return;
    await idbDel('files', t.dev).catch(() => {}); S.localIds.delete(t.dev); S.dev = S.dev.filter(x => x.id !== t.dev); await saveDev();
    a.tracks = a.tracks.filter(x => x.id !== t.id); sbPut(a); S.sbMore = null; if (S.sbDone === t.id) S.sbDone = null; render(); toast('Removed'); },
});
onChange(async e => {
  const t = e.target, id = t.id;
  if (t.dataset?.sbsel){ const d = sbD(), off = { ...d.off }; if (t.checked) delete off[t.dataset.sbsel]; else off[t.dataset.sbsel] = true; sbSave({ off }); return true; }
  const num = { sbgap: 'gap', sbtdb: 'tdb', sbmvol: 'mvol', sblen: 'len', sbmin: 'min', sbmout: 'mout', sbvstart: 'vstart', sbvout: 'vout', sbdeep: 'deep' }[id];
  if (num){ sbSave({ [num]: Number(t.value) }); return true; }
  if (id === 'sbspeedr'){ sbSave({ speed: SB_SPEEDS[Number(t.value)]?.[0] ?? 1 }); return true; }
  if (id === 'sbvdb'){ const v = Number(t.value), l = SB_LEVELS.find(x => x[3] === v); sbSave({ vdb: v, level: l ? l[0] : 'custom' }); return true; }
  if (id === 'sblr' || id === 'sbsleep'){ sbSave({ [id === 'sblr' ? 'lr' : 'sleep']: t.checked }); return true; }
  if (id === 'sbqsrc' || id === 'sbgrp'){ if (!t.value) return true;
    if (t.value.startsWith('set:')){ const x = await affSetEnsure(t.value.slice(4)).catch(e => { toast('Not saved: ' + e.message); return null; }); if (x){ sbSave({ src: 'grp:' + affSetGroupKey(x), name: x.t }); toast(`Added "${x.t}" to your affirmations and picked it`); } return true; }
    sbSave({ src: t.value }); return true; }
  if (id === 'sbname'){ sbSave({ name: t.value.trim() }, false); return true; }
  if (id === 'sbpaste'){ sbSave({ paste: t.value }); return true; }
  if (id === 'sbtxt'){ const f = t.files?.[0]; t.value = ''; if (!f) return true; if (f.size > 200000) { toast('That file is too big for a list of affirmations'); return true; } sbSave({ paste: await f.text(), src: 'paste' }); toast('Lines loaded'); return true; }
  if (id === 'sbvfile' || id === 'sbmfile'){ const f = t.files?.[0]; t.value = ''; if (!f) return true;
    if (!/^audio\//.test(f.type) && !AUDIO_EXT.test(f.name)){ toast('Pick an audio file'); return true; }
    const voice = id === 'sbvfile'; await idbPut('meta', (voice ? 'subvoice_' : 'submusic_') + S.profileId, { blob: f, name: f.name, at: Date.now() });
    if (voice){ S.sbVoice = f.name; S.sbClips = {}; sbSave({ voice: 'file' }); } else { S.sbMusicName = f.name; S.sbMusic = null; sbSave({ bed: 'up' }); }
    toast('Saved on this phone'); return true; }
  return false;
});
document.addEventListener('input', e => { if (e.target.id === 'sbspeedr'){ const [sp, txt] = SB_SPEEDS[Number(e.target.value)] || SB_SPEEDS[3]; const v = e.target.closest('.sbspeed')?.querySelector('.sbspv'); if (v) v.innerHTML = `<b>${sp}×</b> <span class="mute">${txt}</span>`; return; }   // live label while dragging; saved on release
  if (e.target.id === 'sbpaste'){ clearTimeout(S.sbPasteT); const v = e.target.value; S.sbPasteT = setTimeout(() => sbSave({ paste: v }, false), 400); }
  const b = e.target.type === 'range' && e.target.id.startsWith('sb') && e.target.nextElementSibling; if (b && b.tagName === 'B'){ const v = Number(e.target.value), id = e.target.id;
    b.textContent = id === 'sbmvol' ? v + '%' : id === 'sbgap' || id === 'sbxf' ? v + ' s' : /db$/.test(id) ? `${v > 0 ? '+' : ''}${v} dB` : v + ' min'; } });

/* ---------- Get music: calm pieces that are free to reuse, downloaded to this phone when you ask ----------
   Kevin MacLeod's music is licensed Creative Commons Attribution (credit shown with each piece); the files come
   from Wikimedia Commons, which lets web apps download them. They're kept on this phone only (IndexedDB "gmusic_<id>"). */
const GM_TRACKS = [
  { id: 'mi1', t: 'Meditation Impromptu 01', len: '3:33', d: 'Slow, flowing solo piano, written for meditation', f: 'Meditation_Impromptu_01_(ISRC_USUAN1100163).mp3', p: '4/44', art: 'linear-gradient(135deg,#d9c7f0,#6a58a8)' },
  { id: 'mi2', t: 'Meditation Impromptu 02', len: '4:09', d: 'Part two of the same calm piano piece', f: 'Meditation_Impromptu_02_(ISRC_USUAN1100162).mp3', p: '0/09', art: 'linear-gradient(135deg,#c7d7f0,#4f6aa8)' },
  { id: 'mi3', t: 'Meditation Impromptu 03', len: '4:15', d: 'Part three: nothing startling, light melodies', f: 'Meditation_Impromptu_03_(ISRC_USUAN1100161).mp3', p: '9/97', art: 'linear-gradient(135deg,#c7f0e4,#3f8a7a)' },
  { id: 'gym', t: 'Gymnopédie No. 1', len: '3:07', d: 'Erik Satie\'s gentle piano classic', f: 'Gymnopedie_No._1_(ISRC_USUAN1100787).mp3', p: '2/2a', art: 'linear-gradient(135deg,#f0e0c7,#a8845a)' },
  { id: 'earth', t: 'Earth Prelude', len: '3:49', d: 'Grounding ambient pad, no melody to follow', f: 'Earth_Prelude_(ISRC_USUAN1100247).mp3', p: 'd/d2', art: 'linear-gradient(135deg,#c9e0b0,#4a6a3a)' }
];
const GM_SITES = [
  ['Pixabay Music', 'https://pixabay.com/music/search/meditation/', 'Free to use, no credit needed (Pixabay licence)'],
  ['Incompetech', 'https://incompetech.com/music/royalty-free/music.html', 'Kevin MacLeod\'s full library · credit him'],
  ['Free Music Archive', 'https://freemusicarchive.org/genre/Ambient/', 'Check each track\'s licence'],
  ['OpenGameArt · CC0 music', 'https://opengameart.org/art-search-advanced?field_art_type_tid%5B%5D=12&field_art_licenses_tid%5B%5D=4', 'Public domain, no credit needed'],
  ['YouTube Audio Library', 'https://studio.youtube.com/', 'In YouTube Studio → Audio Library (needs a channel)']
];
const gmUrl = g => `https://upload.wikimedia.org/wikipedia/commons/${g.p}/${encodeURIComponent(g.f)}`;
const gmPage = g => `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(g.f)}`;
const gmCredit = g => `“${g.t}” Kevin MacLeod (incompetech.com) · Licensed under Creative Commons: By Attribution 4.0`;
function gmName(bed){ const g = GM_TRACKS.find(x => 'gm:' + x.id === bed); return g ? g.t : 'free music'; }
function gmPanel(){
  const d = sbD();
  return `<div class="gmhead"><b>Free music</b><button class="iconbtn" data-act="gmclose" aria-label="Close">✕</button></div>
    <p class="mute sbsmall">Calm pieces that are free to use. Each downloads once to this phone (3–8 MB) and then works offline. The credit stays with the piece.</p>
    <ul class="gmlist">${GM_TRACKS.map(g => { const have = S.gmHave?.has(g.id), busy = S.gmBusy === g.id, on = d.bed === 'gm:' + g.id;
      return `<li><span class="gmart" style="background:${g.art}" aria-hidden="true">♪</span><span class="gmt"><span><b>${esc(g.t)}</b> <span class="mute">· ${g.len}</span></span><small>${esc(g.d)}</small><small class="gmcred" title="${esc(gmCredit(g))}">Kevin MacLeod (incompetech.com) · <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a></small></span>
        <span class="gmacts">${busy ? `<span class="mute">${S.gmPct ? S.gmPct + '%' : '…'}</span>` : have ? `<button class="btn sm ${on ? 'pri' : ''}" data-act="gmuse" data-id="${g.id}">${on ? '✓ Chosen' : 'Use'}</button><button class="iconbtn" data-act="gmdel" data-id="${g.id}" aria-label="Remove ${esc(g.t)} from this phone">🗑</button>` : `<button class="btn sm" data-act="gmget" data-id="${g.id}" ${S.offline ? 'disabled' : ''}>⬇ Get</button>`}</span></li>`; }).join('')}</ul>
    <details class="gmsites"><summary>More free music sites</summary><p class="mute sbsmall">Download a track there, then tap <b>Upload music</b> here to use it.</p>
      <ul>${GM_SITES.map(([n, u, w]) => `<li><a href="${u}" target="_blank" rel="noopener">${esc(n)} ↗</a> <span class="mute">· ${esc(w)}</span></li>`).join('')}</ul></details>`;
}
function gmShow(){
  let dl = $('#gmdlg'); if (!dl){ dl = document.createElement('dialog'); dl.id = 'gmdlg'; dl.setAttribute('aria-label', 'Free music'); document.body.appendChild(dl); dl.addEventListener('click', e => { if (e.target === dl) dl.close(); }); }
  let body = dl.querySelector('.gmbody'); if (!body){ body = document.createElement('div'); body.className = 'gmbody'; dl.prepend(body); }   // redraw inside, so a toast shown in the dialog survives
  body.innerHTML = gmPanel(); if (!dl.open) dl.showModal();
}
async function gmGet(id){
  const g = GM_TRACKS.find(x => x.id === id); if (!g || S.gmBusy) return;
  S.gmBusy = id; S.gmPct = 0; gmShow();
  try {
    const r = await fetch(gmUrl(g), { mode: 'cors' }); if (!r.ok) throw new Error('HTTP ' + r.status);
    const total = Number(r.headers.get('content-length')) || 0, rd = r.body?.getReader?.(), parts = []; let got = 0;
    if (rd){ for (;;){ const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; const pct = total ? Math.round(got / total * 100) : 0; if (pct !== S.gmPct){ S.gmPct = pct; const el = document.querySelector('#gmdlg .gmacts .mute'); if (el) el.textContent = pct + '%'; } } }
    const blob = rd ? new Blob(parts, { type: 'audio/mpeg' }) : await r.blob();
    if (blob.size < 50000) throw new Error('file too small');
    await idbPut('meta', 'gmusic_' + id, { blob, name: g.t, credit: gmCredit(g), at: Date.now() });
    (S.gmHave ||= new Set()).add(id); toast(`♪ ${g.t} is on this phone`);
  } catch (err){
    toast(`Couldn't download ${g.t}. Open its page, download it there, then use Upload music.`, 6000);
    window.open(gmPage(g), '_blank', 'noopener');
  } finally { S.gmBusy = null; S.gmPct = 0; gmShow(); render(); }
}
onAct({
  gmopen: async () => gmShow(),
  gmclose: async () => $('#gmdlg')?.close(),
  gmget: async b => gmGet(b.dataset.id),
  gmuse: async b => { sbStopSounds?.(); S.sbMusic = null; sbSave({ bed: 'gm:' + b.dataset.id }); gmShow(); toast('Sound: ' + gmName('gm:' + b.dataset.id)); },
  gmdel: async b => { const id = b.dataset.id; if (!confirm('Remove this piece from this phone? You can download it again later.')) return;
    await idbDel('meta', 'gmusic_' + id).catch(() => {}); S.gmHave?.delete(id); if (sbD().bed === 'gm:' + id) sbSave({ bed: 'pad' }); gmShow(); render(); }
});

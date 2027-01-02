/* =================== JAP MALA ===================
   108 beads + the sumeru. Three ways to count: slide the beads with your thumb (like a real mala),
   tap anywhere, or let it count by itself. Lifetime totals live in player-config (synced); custom
   mantras too. Settings are per profile on this device. A session in progress survives closing the app. */
const JAP_MANTRAS = [
  { id: 'shiva', name: 'Om Namah Shivaya', deva: 'ॐ नमः शिवाय', tr: 'Om Namah Shivāya', mean: ['I bow to Shiva — the auspicious one, the Self within.', 'मी शिवाला — मंगलमय, अंतरात्म्याला — नमस्कार करतो.'] },
  { id: 'om', name: 'Om', deva: 'ॐ', tr: 'Om', mean: ['The first sound — the whole of existence in one syllable.', 'आदि नाद — एका अक्षरात संपूर्ण अस्तित्व.'] },
  { id: 'ganesh', name: 'Om Gam Ganapataye Namah', deva: 'ॐ गं गणपतये नमः', tr: 'Om Gam Gaṇapataye Namaḥ', mean: ['Om, I bow to Ganapati, remover of obstacles (Gam is his seed sound).', 'ॐ, विघ्नहर्त्या गणपतीला नमस्कार (गं हे त्याचे बीज).'] },
  { id: 'ram', name: 'Shri Ram Jai Ram', deva: 'श्री राम जय राम जय जय राम', tr: 'Shrī Rām Jay Rām Jay Jay Rām', mean: ['Glory to Shri Rama — victory, victory to Rama.', 'श्रीरामाचा जयजयकार — रामाचा विजय असो.'] },
  { id: 'krishna', name: 'Hare Krishna mahamantra', deva: 'हरे कृष्ण हरे कृष्ण कृष्ण कृष्ण हरे हरे\nहरे राम हरे राम राम राम हरे हरे', tr: 'Hare Kṛṣṇa Hare Kṛṣṇa Kṛṣṇa Kṛṣṇa Hare Hare · Hare Rāma Hare Rāma Rāma Rāma Hare Hare', mean: ['O divine energy (Hare), O Krishna, O Rama — calling the Lord with love.', 'हे हरी (दैवी शक्ती), हे कृष्ण, हे राम — प्रेमाने परमेश्वराचे स्मरण.'] },
  { id: 'gayatri', name: 'Gayatri mantra', deva: 'ॐ भूर्भुवः स्वः\nतत्सवितुर्वरेण्यं\nभर्गो देवस्य धीमहि\nधियो यो नः प्रचोदयात्', tr: 'Om Bhūr Bhuvaḥ Svaḥ · Tat Savitur Vareṇyaṃ · Bhargo Devasya Dhīmahi · Dhiyo Yo Naḥ Prachodayāt', mean: ['We meditate on the adorable light of the divine Sun (Savitr); may it inspire our understanding.', 'आम्ही सवित्याच्या (सूर्याच्या) वंदनीय तेजाचे ध्यान करतो; ते आमच्या बुद्धीला प्रेरणा देवो.'] },
  { id: 'vasudev', name: 'Om Namo Bhagavate Vasudevaya', deva: 'ॐ नमो भगवते वासुदेवाय', tr: 'Om Namo Bhagavate Vāsudevāya', mean: ['I bow to Lord Vasudeva (Krishna), who dwells in all beings.', 'सर्व प्राण्यांमध्ये वास करणाऱ्या भगवान वासुदेवाला नमस्कार.'] },
  { id: 'swami', name: 'Shri Swami Samarth', deva: 'श्री स्वामी समर्थ', tr: 'Shrī Swāmī Samartha', mean: ['Honour to Shri Swami Samarth — the all-capable master of Akkalkot.', 'अक्कलकोटचे सर्वसमर्थ श्री स्वामी समर्थ — त्यांना नमन.'] },
  { id: 'hoopo', name: 'Ho\'oponopono', deva: 'I\'m sorry · Please forgive me\nThank you · I love you', tr: 'Ho\'oponopono', mean: ['A Hawaiian practice of forgiveness and making peace.', 'क्षमा आणि सलोख्याची हवाईयन साधना.'] }
];
const JAP_BEADS = { rudraksha: 'Rudraksha', sandal: 'Sandalwood', tulsi: 'Tulsi', crystal: 'Crystal (sphatik)' };
const japOpt = (k, def) => store.get(`fp_jap${k}_${S.profileId}`) ?? def;
const japSetOpt = (k, v) => store.set(`fp_jap${k}_${S.profileId}`, String(v));
const japData = p => p?.jap || {};
const japMantras = p => [...JAP_MANTRAS, ...(japData(p).custom || [])];
const japMantra = p => { const id = japOpt('m', 'shiva'); return japMantras(p).find(m => m.id === id) || JAP_MANTRAS[0]; };
const japSize = () => Math.max(1, Math.min(1008, Number(japOpt('size', '108')) || 108));
const japTarget = () => Number(japOpt('target', '1')) || 1;
function japPendingTotals(){ try { return JSON.parse(store.get('fp_jappend_' + S.profileId) || '{}'); } catch { return {}; } }
function japLifetime(p, id){ return (japData(p).totals?.[id] || 0) + (japPendingTotals()[id] || 0) + (S.jm && S.jm.m.id === id ? S.jm.total : 0); }
function japCur(){ try { const c = JSON.parse(store.get('fp_japcur_' + S.profileId) || 'null'); return c && c.total > 0 ? c : null; } catch { return null; } }
const japEntries = p => profileHistory(p).filter(e => String(e.ref).startsWith('jap:'));
function japToday(p){ const t = localKey(new Date()); return japEntries(p).filter(e => localKey(new Date(e.at)) === t).reduce((a, e) => a + (e.count || 0), 0) + (S.jm ? S.jm.total : japCur()?.total || 0); }
function japTodayFor(p, id){ const t = localKey(new Date()); return japEntries(p).filter(e => e.ref === 'jap:' + id && localKey(new Date(e.at)) === t).reduce((a, e) => a + (e.count || 0), 0) + (S.jm && S.jm.m.id === id ? S.jm.total : !S.jm && japCur()?.mid === id ? japCur().total : 0); }
function japLifeTable(p, cur){
  const ids = new Set([...Object.keys(japData(p).totals || {}), ...Object.keys(japPendingTotals()), ...(japCur() ? [japCur().mid] : [])]);
  const rows = [...ids].map(id => { const m = japMantras(p).find(x => x.id === id), n = japLifetime(p, id) + (!S.jm && japCur()?.mid === id ? japCur().total : 0);
    return { id, name: m?.name || (japEntries(p).find(e => e.ref === 'jap:' + id)?.title || id).replace(/^Jap · /, ''), n }; }).filter(r => r.n > 0).sort((a, b) => b.n - a.n);
  if (!rows.length) return '';
  const all = rows.reduce((a, r) => a + r.n, 0);
  return `<details class="japlife"><summary>Lifetime by mantra · ${all.toLocaleString()} in all</summary><ul class="list">${rows.map(r => `<li class="${r.id === cur ? 'cur' : ''}"><span class="t">${esc(r.name)}</span><span><b>${r.n.toLocaleString()}</b> <span class="mute">· ${Math.floor(r.n / 108).toLocaleString()} malas</span></span></li>`).join('')}</ul></details>`;
}
const japDays = p => { const m = {}; japEntries(p).forEach(e => { const k = localKey(new Date(e.at)); m[k] = (m[k] || 0) + (e.count || 0); }); return m; };
function japStreak(p){ const d = japDays(p), x = new Date(); if (!d[localKey(x)]) x.setDate(x.getDate() - 1); let n = 0; while (d[localKey(x)] >= japSize()){ n++; x.setDate(x.getDate() - 1); } return n; }
async function japFlushTotals(){
  const pend = japPendingTotals(); if (!Object.keys(pend).length || S.offline || S.japFlushing) return;
  S.japFlushing = true; store.set('fp_jappend_' + S.profileId, null);
  const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; pr.jap ||= {}; pr.jap.totals ||= {}; for (const [k, v] of Object.entries(pend)) pr.jap.totals[k] = (pr.jap.totals[k] || 0) + v; }, { quiet: true }).catch(() => null);
  S.japFlushing = false;
  if (ok === null){ const now = japPendingTotals(); for (const [k, v] of Object.entries(pend)) now[k] = (now[k] || 0) + v; store.set('fp_jappend_' + S.profileId, JSON.stringify(now)); }
}
function viewJap(p){
  setTimeout(japFlushTotals, 1500);
  if (!S.japRecScanned){ S.japRecScanned = true; japRecScan().then(() => { if (S.japRecs.size && S.tab === 'breathe') render(); }); }
  { const mm = japMantra(p); if (S.japRecs.has(mm.id) && !S.japRecUrl[mm.id]) japRecUrl(mm.id); }   // ready before the tap, so iPhone lets it play
  const m = japMantra(p), tgt = japTarget() * japSize(), today = japToday(p), cur = japCur(), mode = japOpt('mode', 'slide'), st = japStreak(p), days = japDays(p);
  const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; }), tk = localKey(new Date());
  const lt = japLifetime(p, m.id);
  return `<div class="card japcard">
    <div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">📿 Jap Mala</h2><span class="mute" style="font-size:.85rem">${st ? `🔥 ${st}-day streak` : ''}</span></div>
    <div class="japchips" role="radiogroup" aria-label="Mantra">${japMantras(p).map(x => `<button role="radio" aria-checked="${x.id === m.id}" class="${x.id === m.id ? 'on' : ''}" data-act="japm" data-k="${x.id}">${esc(x.name)}</button>`).join('')}</div>
    <div class="japhero"><div class="japdeva" lang="${/[ऀ-ॿ]/.test(m.deva) ? 'sa' : 'en'}">${esc(m.deva).replace(/\n/g, '<br>')}</div>${m.tr !== m.deva && m.tr !== m.name ? `<div class="mute japtr">${esc(m.tr)}</div>` : ''}</div>
    <div class="japtoday"><div class="japbar" role="progressbar" aria-label="Today" aria-valuemin="0" aria-valuemax="${tgt}" aria-valuenow="${Math.min(today, tgt)}"><i style="width:${Math.min(100, today / tgt * 100)}%"></i></div>
      <div class="row" style="justify-content:space-between;font-size:.88rem"><span>Today <b>${today.toLocaleString()}</b> of ${tgt.toLocaleString()}${today >= tgt ? ' ✓' : ''} <span class="mute">· all mantras</span></span></div>
      <p class="japthis"><b>${esc(m.name)}</b> · today ${japTodayFor(p, m.id).toLocaleString()} · lifetime <b>${lt.toLocaleString()}</b></p></div>
    ${japLifeTable(p, m.id)}
    <div class="weekdots" aria-label="Last 7 days">${wk.map(d => { const n = days[localKey(d)] || 0; return `<span><i class="${n >= japSize() ? 'on' : n ? 'part' : ''} ${localKey(d) === tk ? 'today' : ''}" title="${n} jap">${n >= japSize() ? Math.floor(n / japSize()) : ''}</i>${DAYS[d.getDay()][1].slice(0, 2)}</span>`; }).join('')}</div>
    <div class="mesw" role="group" aria-label="How to count" style="display:flex;margin:.8rem 0 .2rem">${[['slide', '📿 Slide'], ['tap', '👆 Tap'], ['auto', '⏵ Auto'], ['chant', '🎙 Chant'], ['along', '🎧 Along']].map(([k, l]) => `<button data-act="japmode" data-k="${k}" class="${mode === k ? 'on' : ''}" aria-pressed="${mode === k}">${l}</button>`).join('')}</div>
    <p class="mute" style="font-size:.82rem;margin:.3rem 0 .6rem">${mode === 'slide' ? 'Pull the beads down with your thumb, one at a time, like a real mala.' + (japSize() !== 108 ? ` ${japSize()} beads per round.` : '') : mode === 'tap' ? 'Tap anywhere on the screen for each repetition.' : mode === 'along' ? (japAlongSrc(m.id) ? `Counts along with <b>${esc(japAlongSources().find(x => x.v === japAlongSrc(m.id))?.l || 'your recording')}</b>. Tap when the first few repetitions end; it keeps the pace from there.` : 'Plays a long recording of this mantra and counts with it. Choose the recording under Settings below.') : mode === 'chant' ? (S.japRecs.has(m.id) ? 'Plays your recording on repeat; each repetition moves one bead. Chant along.' : 'Plays your own recording of the mantra on repeat. Record it once under Settings below.') : `Counts by itself, one bead every ${japOpt('pace', '4')} seconds.`}</p>
    <div class="row" style="gap:.45rem">${cur ? `<button class="btn pri" data-act="japstart" data-k="resume">▶ Continue · ${esc(japMantras(p).find(x => x.id === cur.mid)?.name || '')} ${cur.total % (cur.size || japSize())}/${cur.size || japSize()}</button><button class="btn" data-act="japstart">Start fresh</button>` : `<button class="btn pri" data-act="japstart">▶ Begin jap</button>`}</div>
    <details class="japset" ${S.japSet ? 'open' : ''}><summary data-act="japsettog">Settings & your own mantra</summary>
      <div class="afffields" style="margin-top:.6rem">
        <label>Beads per round<select id="japsize">${[...new Set([9, 11, 21, 27, 54, 108, japSize()])].sort((a, b) => a - b).map(n => `<option value="${n}" ${n === japSize() ? 'selected' : ''}>${n}${n === 108 ? ' · full mala' : n === 54 ? ' · half' : n === 27 ? ' · quarter' : ''}</option>`).join('')}<option value="custom">Other number…</option></select></label>
        <label>Daily target<select id="japtarget">${[1, 2, 3, 5, 11, 16, 21].map(n => `<option value="${n}" ${n === japTarget() ? 'selected' : ''}>${n} ${n === 1 ? 'round' : 'rounds'} · ${(n * japSize()).toLocaleString()}</option>`).join('')}</select></label>
        <label>Beads<select id="japbeads">${Object.entries(JAP_BEADS).map(([k, l]) => `<option value="${k}" ${japOpt('beads', 'rudraksha') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
        <label>Pause between chants<select id="japgap">${[0, 0.3, 0.6, 1, 1.5, 2, 3].map(n => `<option value="${n}" ${String(n) === japOpt('gap', '0.3') ? 'selected' : ''}>${n ? n + ' s' : 'None'}</option>`).join('')}</select></label>
        <label>Auto pace<select id="jappace">${[1.5, 2, 3, 4, 5, 6, 8, 10, 15].map(n => `<option value="${n}" ${String(n) === japOpt('pace', '4') ? 'selected' : ''}>${n} seconds per bead</option>`).join('')}</select></label>
        <label>Music<select id="japbg"><option value="">None</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${japOpt('bg', '') === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label></div>
      <label class="cb"><input type="checkbox" id="japclick" ${japOpt('click', '1') === '1' ? 'checked' : ''}> Bead click sound</label>
      <label class="medsel" style="margin:.2rem 0 .5rem">🎧 Count along with (for ${esc(m.name)})<select id="japalong"><option value="">Choose a recording…</option>${japAlongSources().map(x => `<option value="${esc(x.v)}" ${japAlongSrc(m.id) === x.v ? 'selected' : ''}>${esc(x.l)}</option>`).join('')}</select></label>
      <label class="cb"><input type="checkbox" id="japmean" ${japOpt('mean', '1') === '1' ? 'checked' : ''}> Show the meaning while chanting</label>
      <label class="cb"><input type="checkbox" id="japspeak" ${japOpt('speak', '0') === '1' ? 'checked' : ''}> Speak the mantra with each bead (phone's Hindi voice; Slide, Tap and Auto)</label>
      <div class="row" style="gap:.5rem;margin:.2rem 0 .1rem"><button class="btn sm" data-act="japspeaktest">🔊 Test the voice</button><span class="mute" style="font-size:.8rem" id="japvoiceinfo">${'speechSynthesis' in window ? (pickVoice(/^hi/i) ? 'Hindi voice: ' + esc(pickVoice(/^hi/i).name) : 'No Hindi voice found; it will read the English spelling.') : 'This browser can\'t speak.'}</span></div>
      ${japRecUI(m)}
      <form id="japaddform" style="margin-top:.7rem"><p class="mute" style="font-size:.85rem;margin:.2rem 0 .4rem">Add your own mantra</p>
        <input id="japaddname" placeholder="Name, e.g. Om Shanti" aria-label="Mantra name" style="margin-bottom:.4rem"><textarea id="japadddeva" rows="2" placeholder="The words, in Devanagari or English" aria-label="Mantra words" style="width:100%;box-sizing:border-box"></textarea>
        <input id="japaddmean" placeholder="Meaning (optional)" aria-label="Meaning" style="margin-top:.4rem">
        <button class="btn sm" style="margin-top:.4rem">Add mantra</button></form>
      ${(japData(p).custom || []).length ? `<ul class="list" style="margin-top:.5rem">${japData(p).custom.map(x => `<li><span class="t">${esc(x.name)}</span><button class="iconbtn" data-act="japdel" data-k="${x.id}" aria-label="Remove ${esc(x.name)}">✕</button></li>`).join('')}</ul>` : ''}
    </details></div>`;
}
/* ---------- the session ---------- */
function japStart(resume){
  const p = curProfile(); let cur = resume ? japCur() : null;
  if (!resume && japCur() && !confirm('Start fresh? The jap you were in the middle of will be saved first.')) return;
  focusStart('jap');
  if (!resume && japCur()) japSaveCur(japCur());
  const m = cur ? japMantras(p).find(x => x.id === cur.mid) || japMantra(p) : japMantra(p);
  ac(); if (japOpt('speak', '0') === '1') speakUnlock();
  if (japOpt('mode', 'slide') === 'chant' && !S.japRecUrl[(cur ? { id: cur.mid } : m).id]){ S.japSet = true; render(); toast('Record this mantra once first (Settings & your own mantra → 🎙 Record it).', 4500); return; }
  const size = cur?.size || japSize();
  S.jm = { m, total: cur?.total || 0, size, local: (cur?.total || 0) % size, pos: (cur?.total || 0) % size, elapsed: cur?.elapsed || 0, t0: Date.now(), mode: japOpt('mode', 'slide'), beads: japOpt('beads', 'rudraksha'), click: japOpt('click', '1') === '1', target: japTarget() * size, hist: [] };
  S.jm.hitDone = S.jm.total >= S.jm.target;   // already past today's target when resuming: don't stop again
  const o = $('#jms'); o.hidden = false; o.dataset.beads = S.jm.beads; document.body.style.overflow = 'hidden'; $('#jms-done').hidden = true; $('.jms-main').hidden = false;
  $('#jms-deva').innerHTML = esc(m.deva).replace(/\n/g, '<br>'); $('#jms-deva').classList.toggle('long', m.deva.length > 30);
  $('#jms-tr').textContent = m.tr !== m.deva && m.tr !== m.name ? m.tr : '';
  { const mn = japOpt('mean', '1') === '1' && m.mean, el = $('#jms-mean'); if (el){ el.innerHTML = mn ? [mn[0], mn[1]].filter(Boolean).map((t, k) => `<span class="${k ? 'mr' : ''}">${esc(t)}</span>`).join('') : ''; el.hidden = !mn; } }
  $('#jms-ring').toggleAttribute('hidden', S.jm.mode !== 'tap' && S.jm.mode !== 'along'); $('#jms-cv').hidden = S.jm.mode === 'tap' || S.jm.mode === 'along';
  if (S.jm.mode !== 'along') $('#jms-hint').textContent = S.jm.mode === 'slide' ? 'Pull the beads down with your thumb' : S.jm.mode === 'tap' ? 'Tap anywhere to count' : S.jm.mode === 'chant' ? 'Chant along · each repetition moves one bead' : 'Counting by itself · tap ⏸ to pause';
  $('#jms-pause').hidden = !['auto', 'chant', 'along'].includes(S.jm.mode); $('#jms-pause').textContent = '⏸';
  if (S.jm.mode === 'along' && !japAlongStart()){ S.jm.mode = 'tap'; toast('Choose what to count along with under Settings & your own mantra', 4500); }
  if (S.jm.mode === 'chant'){ const a = S.japAudio ||= new Audio(), b2 = S.japAudioB ||= new Audio(); a.src = b2.src = S.japRecUrl[m.id]; a.currentTime = 0; a.play().catch(() => toast('Tap ▶ to start the chant'));
    b2.muted = true; b2.play().then(() => { b2.pause(); b2.muted = false; }, () => { b2.muted = false; });   // iPhone: the second player may only sound later if a tap started it once
    japChantLoop(); }
  wakeOn(); const bg = japOpt('bg', ''); if (bg && !S.music) startMusic(bg, true);
  japRing(); japResize(); japUpdate(); chime(256, 3.5, 0.14);
  if (S.jm.mode === 'auto') japAuto();
}
function japResize(){ const cv = $('#jms-cv'); if (!cv || cv.hidden) return; const r = cv.parentElement.getBoundingClientRect(), dpr = Math.min(3, devicePixelRatio || 1); cv.width = r.width * dpr; cv.height = r.height * dpr; cv.style.width = r.width + 'px'; cv.style.height = r.height + 'px'; japDraw(); }
addEventListener('resize', () => { if (S.jm) japResize(); });
function japRing(){
  const svg = $('#jms-ring'); if (!svg) return; const N = S.jm.size, R = 128, c = 150; let h = '';
  for (let i = 0; i < N; i++){ const a = -Math.PI / 2 + (i + 0.5) / N * Math.PI * 2 * 0.965 + Math.PI * 0.0175; h += `<circle cx="${(c + R * Math.cos(a)).toFixed(1)}" cy="${(c + R * Math.sin(a)).toFixed(1)}" r="${Math.max(1.2, Math.min(11, 2 * Math.PI * R / N * 0.36)).toFixed(1)}" data-i="${i}"/>`; }
  svg.innerHTML = `<circle cx="${c}" cy="${c - R}" r="8.5" class="sum"/>${h}<text x="${c}" y="${c + 6}" id="jms-ringn" text-anchor="middle"></text><text x="${c}" y="${c + 34}" id="jms-ringm" text-anchor="middle"></text>`;
}
function japUpdate(){
  const j = S.jm; if (!j) return;
  $('#jms-count').textContent = `${j.local} / ${j.size}`;
  $('#jms-mala').textContent = `Round ${Math.floor((j.total - (j.local === j.size ? 1 : 0)) / j.size) + 1}${j.target > j.size ? ` of ${j.target / j.size}` : ''}`;
  $('#jms-today').textContent = `Today ${japToday(curProfile()).toLocaleString()} of ${j.target.toLocaleString()}`;
  if (j.mode === 'tap' || j.mode === 'along'){ document.querySelectorAll('#jms-ring circle[data-i]').forEach(c => c.classList.toggle('on', Number(c.dataset.i) < j.local)); $('#jms-ringn').textContent = j.local; $('#jms-ringm').textContent = 'of ' + j.size; }
  $('#jms-undo').disabled = !j.hist.length;
}
function beadClick(style){
  const a = ac(); if (!a) return; const t = a.currentTime, crystal = style === 'crystal';
  const n = Math.floor(a.sampleRate * 0.045), buf = a.createBuffer(1, n, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 7);
  const src = a.createBufferSource(), bp = a.createBiquadFilter(), g = a.createGain(); src.buffer = buf; bp.type = 'bandpass'; bp.frequency.value = crystal ? 4800 : style === 'rudraksha' ? 1300 : style === 'tulsi' ? 2600 : 1900; bp.Q.value = 3.5; g.gain.value = 0.55;
  src.connect(bp); bp.connect(g); g.connect(a.destination); src.start(t);
  const o = a.createOscillator(), og = a.createGain(), f = crystal ? 3100 : style === 'rudraksha' ? 520 : 760;
  o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.06); og.gain.setValueAtTime(crystal ? 0.05 : 0.11, t); og.gain.exponentialRampToValueAtTime(0.0008, t + (crystal ? 0.35 : 0.07));
  o.connect(og); og.connect(a.destination); o.start(t); o.stop(t + 0.4);
}
/* recordings: one per mantra, kept on this device (IndexedDB meta 'japrec_<id>' = { blob, secs, at }) */
S.japRecs = new Set(); S.japRecUrl = {};
async function japRecScan(){ try { const keys = await idbReq('meta', 'readonly', o => o.getAllKeys()); S.japRecs = new Set(keys.filter(k => String(k).startsWith('japrec_')).map(k => String(k).slice(7))); } catch {} }
async function japRecUrl(id){ if (S.japRecUrl[id]) return S.japRecUrl[id]; const r = await idbGet('meta', 'japrec_' + id).catch(() => null); if (!r?.blob) return null; return S.japRecUrl[id] = await voiceUrl('jap_' + id + '_' + (r.at || 0), r.blob, 0.7); }
async function japRecSave(id, blob, secs){ await idbPut('meta', 'japrec_' + id, { blob, secs, at: Date.now() }); delete S.japRecUrl[id]; S.japRecs.add(id); await japRecUrl(id); }
async function japRecDelete(id){ await idbDel('meta', 'japrec_' + id).catch(() => {}); delete S.japRecUrl[id]; S.japRecs.delete(id); }
/* a library file (this phone or Drive) or a web link becomes the mantra's chant clip; copied into the app */
async function japClipFromItem(it){
  let blob = null;
  if (it.type === 'local') blob = await idbGet('files', it.id).catch(() => null);
  else if (it.type === 'youtube') throw new Error('YouTube videos can\'t be used as a clip. Use "Count along" for them.');
  else { blob = await idbGet('files', copyKey(it.id)).catch(() => null);
    if (!blob){ if (S.offline || navigator.onLine === false) throw new Error('Connect to the internet to copy it from Drive.'); if (!tokenValid()) throw new Error('Sign in to Google first, then try again.');
      const r = await api(`${API}/files/${encodeURIComponent(it.id)}?alt=media&supportsAllDrives=true`); blob = await r.blob(); } }
  if (!blob) throw new Error('That file isn\'t available on this phone.');
  return blob;
}
async function japClipFromUrl(u){
  if (!/^https:\/\//i.test(u)) throw new Error('Use a link that starts with https://');
  let r; try { r = await fetch(u, { mode: 'cors' }); } catch { throw new Error('That site doesn\'t allow apps to copy its audio (CORS). A file in your own GitHub Pages site or Drive works.'); }
  if (!r.ok) throw new Error('The link answered ' + r.status);
  const b = await r.blob(); if (!/^audio|^video|octet/.test(b.type || 'audio')) throw new Error('That link isn\'t an audio file.'); return b;
}
async function japClipSave(blob, label){
  const secs = await new Promise(res => { const a = new Audio(), u = URL.createObjectURL(blob); a.preload = 'metadata'; a.onloadedmetadata = () => { res(a.duration); URL.revokeObjectURL(u); }; a.onerror = () => res(0); a.src = u; });
  if (!secs) throw new Error('That audio couldn\'t be played here.');
  await japRecSave(japMantra(curProfile()).id, blob, secs);
  toast(`${label} · ${secs.toFixed(1)} s per repetition${secs > 30 ? '. That\'s long: each play counts as one bead. For a long recording, "Count along" fits better.' : ''}`, 5000);
}
function japRecUI(m){
  const has = S.japRecs.has(m.id), r = S.japRecording;
  return `<div class="japrec"><p style="margin:.7rem 0 .3rem"><b>Your chant of ${esc(m.name)}</b> <span class="mute">· for 🎙 Chant mode</span></p>
    ${r ? `<div class="row"><span class="recdot" aria-hidden="true"></span><span id="japrectime">Recording… 0:00</span><button class="btn sm pri" data-act="japrecstop">■ Stop & save</button><button class="btn sm" data-act="japreccancel">Cancel</button></div>
      <p class="mute" style="font-size:.82rem;margin:.3rem 0 0">Chant the mantra once, at the pace you like, then tap Stop. Leave a short breath at the end; that's the gap before the next bead.</p>`
    : `<div class="row" style="flex-wrap:wrap">${has ? `<button class="btn sm" data-act="japrecplay">▶ Listen</button><button class="btn sm" data-act="japrecorig" title="Your recording before any pitch, speed, echo or cleaning">▶ Original</button><button class="btn sm" data-act="japrecsave">⬇ Save</button>` : ''}<button class="btn sm ${has ? '' : 'pri'}" data-act="japrecstart">🎙 ${has ? 'Record again' : 'Record it'}</button>
      <button class="btn sm" data-act="japrecpick">Use an audio file…</button><input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" id="japrecfile" hidden>${has ? '<button class="btn sm danger" data-act="japrecdel">Delete</button>' : ''}</div>
      <details class="japclip"><summary>Or use a clip from your library or a web link</summary>
        <label class="medsel">From your library<select id="japclipitem"><option value="">Choose a file…</option>${[...(S.cfg?.items || []), ...(S.dev || [])].filter(it => it.num != null && it.type !== 'youtube' && (it.type === 'local' || !it.missing)).map(it => `<option value="${esc(String(it.num))}">${esc(numLabel(it.num))} · ${esc(it.title)}</option>`).join('')}</select></label>
        <div class="row" style="margin-top:.4rem"><input id="japclipurl" placeholder="https://… link to one repetition (mp3, m4a, wav)" aria-label="Web link" style="flex:1;min-width:12rem"><button class="btn sm" data-act="japclipurl">Use link</button></div>
        <p class="mute" style="font-size:.78rem;margin:.3rem 0 0">The clip should hold one repetition. It's copied into the app, so it then works offline. Many sites block copying; a file in your Drive folder or your own GitHub Pages site works.</p></details>
      <p class="mute" style="font-size:.82rem;margin:.3rem 0 0">${has ? 'Saved on this device. In 🎙 Chant mode it plays on repeat and each repetition moves one bead.' : 'Record one repetition (or pick a file with a single repetition). Kept on this device only.'}</p>${has ? voiceDepthUI() : ''}`}</div>`;
}
async function japRecStartRec(){
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){ toast('This browser can\'t record audio. Use "Use an audio file…" instead.'); return; }
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: true } }); } catch { toast('Microphone permission was not given.'); return; }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  S.japRecording = { rec, stream, chunks, t0: Date.now(), id: japMantra(curProfile()).id };
  rec.start(250); render();
  S.japRecTick = setInterval(() => { const el = $('#japrectime'); if (!S.japRecording){ clearInterval(S.japRecTick); return; } const t = Math.floor((Date.now() - S.japRecording.t0) / 1000); if (el) el.textContent = `Recording… ${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; if (t >= 120) japRecStop(true); }, 250);
}
function japRecStop(save){
  const r = S.japRecording; if (!r) return; S.japRecording = null; clearInterval(S.japRecTick);
  r.rec.onstop = async () => { r.stream.getTracks().forEach(t => t.stop());
    const secs = (Date.now() - r.t0) / 1000;
    if (save){ if (secs < 0.6){ toast('That was too short. Try again.'); render(); return; }
      const blob = new Blob(r.chunks, { type: r.rec.mimeType || 'audio/mp4' }); await japRecSave(r.id, blob, secs); toast(`Saved · ${secs.toFixed(1)} s per repetition`); }
    render(); };
  try { r.rec.stop(); } catch { r.stream.getTracks().forEach(t => t.stop()); render(); }
}
/* Count along: a long recording plays (online chant, Drive, this phone or YouTube). The first few taps at
   the end of each repetition teach the pace; then beads move by themselves while the audio plays. A tap any
   time counts that bead and re-syncs; the count pauses whenever the audio pauses. */
const japAlongSrc = mid => japOpt('along_' + mid, '');
function japAlongSources(){
  const items = [...(S.cfg?.items || []), ...(S.dev || [])].filter(it => it.num != null && (it.type === 'local' || it.type === 'youtube' || !it.missing));
  return [...NETSOUNDS.filter(x => x.cat === 'chant').map(x => ({ v: x.k, l: '🌐 ' + x.name + ' (online)' })), ...items.map(it => ({ v: 'item:' + it.num, l: numLabel(it.num) + ' · ' + it.title }))];
}
function alongPlaying(){ const j = S.jm; if (!j?.along) return false; return j.along.net ? !S.netEl?.paused : !isPaused(); }
function japAlongStart(){
  const j = S.jm, src = japAlongSrc(j.m.id); if (!src){ return false; }
  j.along = { taps: [], iv: 0, next: 0, net: src.startsWith('net:'), pausedSince: 0 };
  if (j.along.net){ const x = netDef(src); const el = S.netEl ||= new Audio(); el.loop = true; netAudio(x, el); el.play().catch(() => toast('Tap ▶ to start the chant')); }
  else { const it = itemByNum(src.slice(5)); if (!it){ toast('That recording isn\'t in your library any more'); return false; } playQueue([it.num], 'Count along'); j.along.started = true; }
  japAlongHint(); clearInterval(S.alongT); S.alongT = setInterval(japAlongTick, 150); return true;
}
function japAlongHint(){ const a = S.jm?.along; if (!a) return; const n = a.taps.length;
  $('#jms-hint').textContent = a.iv ? `Counting along · ${a.iv.toFixed(1)} s per repetition · tap to re-sync` : n === 0 ? 'Tap the beads each time a repetition ends' : `Learning the pace… tap ${Math.max(1, 3 - n)} more ${3 - n === 1 ? 'time' : 'times'}`; }
function japAlongTap(){
  const j = S.jm, a = j?.along; if (!a || j.turning) return; const now = Date.now();
  if (a.taps.length && now - a.taps.at(-1) < 900) return;   // ignore a double tap
  a.taps.push(now); if (a.taps.length > 6) a.taps.shift();
  if (a.iv){ const d = now - (a.next - a.iv * 1000); if (d > a.iv * 650 && d < a.iv * 1350) a.iv = a.iv * 0.7 + (d / 1000) * 0.3; }   // smooth the pace toward the tap
  else if (a.taps.length >= 3){ const ds = a.taps.slice(1).map((t, i) => t - a.taps[i]); a.iv = ds.reduce((x, y) => x + y, 0) / ds.length / 1000; }
  a.next = now + (a.iv || 0) * 1000;
  japCount(); japAlongHint();
}
function japAlongTick(){
  const j = S.jm, a = j?.along; if (!a){ clearInterval(S.alongT); return; }
  const now = Date.now(), playing = alongPlaying() && !j.paused;
  if (!playing){ if (!a.pausedSince) a.pausedSince = now; return; }
  if (a.pausedSince){ if (a.next) a.next += now - a.pausedSince; a.pausedSince = 0; }
  if (a.iv && a.next && now >= a.next && !j.turning){ a.next = Math.max(a.next + a.iv * 1000, now + a.iv * 500); japCount(); }   // no burst after a pause or the mala turn
}
function japAlongStop(){ clearInterval(S.alongT); const a = S.jm?.along; if (!a) return; if (a.net){ S.netEl?.pause(); } else if (a.started){ try { mediaPause(); } catch {} } }
/* Each repetition counts when your voice ends. With an echo, the next repetition starts on the second player while
   the echo of the last one is still ringing (like chanting in a temple), instead of waiting for it to die away. */
function japChantLoop(first = S.japAudio){
  const j = S.jm; if (!j || j.mode !== 'chant' || !first) return;
  const tail = j.echoTail ?? (j.echoTail = (ECHO_IR[vEcho()]?.len || 0) * 0.85);
  const arm = a => { let done = false; j.cur = a;
    const next = () => { if (done || S.jm !== j || j.paused) return; done = true; a.ontimeupdate = null;
      japCount(); japAnimTo(j.local >= j.size ? j.size : j.local, 420);
      clearTimeout(j.autoT); j.autoT = setTimeout(() => { if (S.jm !== j || j.paused) return;
        const nx = tail ? (a === S.japAudio ? S.japAudioB : S.japAudio) : a; if (nx !== a) nx.src = a.src;
        nx.currentTime = 0; arm(nx); nx.play().catch(() => {}); }, j.turning ? 2600 : Number(japOpt('gap', '0.3')) * 1000); };
    a.onended = next; a.ontimeupdate = tail ? () => { if (a.duration && a.currentTime >= a.duration - tail) next(); } : null; };
  arm(first);
}
function japChantStop(){ for (const a of [S.japAudio, S.japAudioB]) if (a){ a.onended = null; a.ontimeupdate = null; a.pause(); } }
function japCount(){
  const j = S.jm; if (!j || j.turning) return;
  j.total++; j.local++; j.hist.push(1);
  if (j.click) beadClick(j.beads); try { navigator.vibrate?.(12); } catch {}
  if (j.mode !== 'chant' && j.mode !== 'along' && japOpt('speak', '0') === '1') japChant(j.m);
  store.set('fp_japcur_' + S.profileId, JSON.stringify({ mid: j.m.id, total: j.total, size: j.size, elapsed: j.elapsed + (Date.now() - j.t0), day: localKey(new Date()) }));
  if (j.mode === 'tap' || j.mode === 'along'){ const st = $('#jms-stage'); st.classList.remove('pulse'); void st.offsetWidth; st.classList.add('pulse'); }
  if (j.local >= j.size) japMalaDone(); else japUpdate();
}
function japMalaDone(){
  const j = S.jm; j.turning = true; japUpdate();
  chime(196, 5, 0.2); setTimeout(() => chime(294, 5, 0.12), 250); try { navigator.vibrate?.([40, 60, 40]); } catch {}
  const malas = j.total / j.size, hit = !j.hitDone && j.total >= j.target;
  // the rounds set in Settings are done: the modes that count by themselves (auto, chant, chant-along) stop here, as if ⏸ was pressed;
  // ▶ carries on. (They used to announce it and keep counting.)
  const stop = hit && ['auto', 'chant', 'along'].includes(j.mode); if (hit) j.hitDone = true; if (stop) japStopAtTarget(j);
  const b = $('#jms-banner'); b.innerHTML = hit ? `🙏 Today's ${j.target / j.size > 1 ? j.target / j.size + ' rounds are' : 'round is'} complete<br><small>${stop ? 'Stopped here. Tap ▶ to go on, or end with ✕' : 'Continue if you like, or end with ✕'}</small>` : `🙏 Round ${malas} complete<br><small>Turning the mala…</small>`;
  b.hidden = false; b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  setTimeout(() => { if (S.jm !== j) return; const cv = $('#jms-stage'); cv.classList.add('turn');
    setTimeout(() => { if (S.jm !== j) return; j.local = 0; j.pos = 0; j.hist = []; j.turning = false; cv.classList.remove('turn'); japDraw(); japUpdate(); }, 600); }, 1700);
  setTimeout(() => { if (!j.stopped) b.hidden = true; }, 3400);
}
function japStopAtTarget(j){
  j.paused = true; j.stopped = true; clearTimeout(j.autoT);
  if (j.mode === 'chant'){ S.japAudio?.pause(); S.japAudioB?.pause(); }
  if (j.mode === 'along'){ const a = j.along; if (a?.net) S.netEl?.pause(); else { try { mediaPause(); } catch {} } }
  const pb = $('#jms-pause'); if (pb){ pb.textContent = '▶'; pb.setAttribute('aria-label', 'Resume'); }
}
function japUndo(){ const j = S.jm; if (!j || j.turning || !j.hist.length || !j.local) return; j.hist.pop(); j.total--; j.local--; japAnimTo(j.local); japUpdate(); tick();
  store.set('fp_japcur_' + S.profileId, JSON.stringify({ mid: j.m.id, total: j.total, size: j.size, elapsed: j.elapsed + (Date.now() - j.t0), day: localKey(new Date()) })); }
function japAnimTo(target, dur = 260){
  const j = S.jm; if (!j) return; const from = j.pos, t0 = performance.now(); cancelAnimationFrame(j.raf);
  const step = now => { if (S.jm !== j) return; const k = Math.min(1, (now - t0) / dur); j.pos = from + (target - from) * (1 - Math.pow(1 - k, 3)); japDraw(); if (k < 1) j.raf = requestAnimationFrame(step); };
  j.raf = requestAnimationFrame(step);
}
function japAuto(){
  const j = S.jm; clearTimeout(j.autoT); if (j.paused) return;
  j.autoT = setTimeout(() => { if (S.jm !== j || j.paused) return; if (!j.turning){ japCount(); japAnimTo(j.local >= j.size ? j.size : j.local, 520); } japAuto(); }, Number(japOpt('pace', '4')) * 1000);
}
function japChant(m){ if (!('speechSynthesis' in window)) return; try { const v = pickVoice(/^hi/i) || pickVoice(/^(mr|sa)/i), dv = v || vxHas('hi'), u = new SpeechSynthesisUtterance(dv ? m.deva.replace(/\n/g, ' ') : m.tr); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = dv ? 'hi-IN' : 'en-IN'; u.rate = 0.85; u.pitch = 0.9; u.volume = 1; speakNow(u); } catch {} }
/* drawing the strand: beads hang on a gentle curve; the bead at the thumb (centre) is the one being counted */
const JAP_COL = { rudraksha: ['#c27a45', '#6e3818', '#2b1206'], sandal: ['#f1c993', '#c08a52', '#6b4320'], tulsi: ['#e2cf98', '#a8875a', '#54401f'], crystal: ['rgba(255,255,255,.95)', 'rgba(200,220,255,.45)', 'rgba(120,150,210,.55)'] };
function japDraw(){
  const j = S.jm, cv = $('#jms-cv'); if (!j || !cv || cv.hidden || !cv.width) return;
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, cx = W * 0.5, cy = H * 0.56, sp = Math.min(W * 0.17, H * 0.085), col = JAP_COL[j.beads] || JAP_COL.rudraksha;
  x.clearRect(0, 0, W, H);
  const glow = x.createRadialGradient(cx, cy, 0, cx, cy, sp * 1.6); glow.addColorStop(0, 'rgba(255,200,120,.28)'); glow.addColorStop(1, 'rgba(255,200,120,0)'); x.fillStyle = glow; x.fillRect(cx - sp * 2, cy - sp * 2, sp * 4, sp * 4);
  const at = u => { const a = Math.abs(u); return { x: cx + sp * 0.09 * u * u * (u > 0 ? 1 : -0.6) * 2.2, y: cy - u * sp * (1 - Math.min(0.35, a * 0.018)), s: Math.max(0.5, 1 - a * 0.045), a: Math.max(0, Math.min(1, 1.25 - a * 0.085)) }; };
  const lo = Math.floor(j.pos) - 9, hi = Math.min(j.size, Math.ceil(j.pos) + 13), pts = [];
  for (let i = lo; i <= hi; i++) pts.push([i, at(i - j.pos)]);
  x.lineWidth = Math.max(1.5, sp * 0.05); x.strokeStyle = 'rgba(170,30,30,.85)'; x.beginPath(); pts.forEach(([, q], k) => k ? x.lineTo(q.x, q.y) : x.moveTo(q.x, q.y)); x.stroke();
  // tassel above the sumeru
  const sq = at(j.size - j.pos);
  if (sq.y > -sp * 3){ x.save(); x.globalAlpha = sq.a; x.strokeStyle = '#b3242b'; x.lineWidth = Math.max(1, sp * 0.035); for (let k = -5; k <= 5; k++){ x.beginPath(); x.moveTo(sq.x, sq.y - sp * 0.75); x.quadraticCurveTo(sq.x + k * sp * 0.03, sq.y - sp * 1.4, sq.x + k * sp * 0.07, sq.y - sp * 2.3); x.stroke(); } x.fillStyle = '#d4a017'; x.beginPath(); x.ellipse(sq.x, sq.y - sp * 0.72, sp * 0.16, sp * 0.12, 0, 0, Math.PI * 2); x.fill(); x.restore(); }
  for (const [i, q] of pts.sort((a, b) => a[1].s - b[1].s)){
    if (q.a <= 0) continue; const sumeru = i === j.size, r = sp * 0.43 * q.s * (sumeru ? 1.35 : 1) * (j.beads === 'tulsi' ? 0.8 : 1), counted = i < j.pos - 0.5;
    x.save(); x.globalAlpha = q.a * (counted ? 0.7 : 1);
    const g = x.createRadialGradient(q.x - r * 0.35, q.y - r * 0.4, r * 0.1, q.x, q.y, r); g.addColorStop(0, col[0]); g.addColorStop(0.55, col[1]); g.addColorStop(1, col[2]);
    x.fillStyle = g; x.beginPath(); x.arc(q.x, q.y, r, 0, Math.PI * 2); x.fill();
    if (j.beads === 'rudraksha'){ x.strokeStyle = 'rgba(30,10,2,.55)'; x.lineWidth = Math.max(1, r * 0.07); for (let k = -2; k <= 2; k++){ x.beginPath(); x.moveTo(q.x + k * r * 0.33, q.y - r * 0.92 + Math.abs(k) * r * 0.08); x.quadraticCurveTo(q.x + k * r * 0.48, q.y, q.x + k * r * 0.33, q.y + r * 0.92 - Math.abs(k) * r * 0.08); x.stroke(); } }
    if (j.beads === 'crystal'){ x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1; x.stroke(); }
    x.fillStyle = 'rgba(255,255,255,' + (j.beads === 'crystal' ? 0.85 : 0.22) + ')'; x.beginPath(); x.ellipse(q.x - r * 0.32, q.y - r * 0.4, r * 0.24, r * 0.15, -0.6, 0, Math.PI * 2); x.fill();
    x.restore();
  }
}
/* thumb: drag down to pull the next bead; a short tap also moves one bead */
(function japPointer(){
  let down = null;
  document.addEventListener('pointerdown', e => {
    const st = e.target.closest?.('#jms-stage'); if (!st || !S.jm || S.jm.turning || S.jm.mode === 'auto' || S.jm.mode === 'chant') return;   // along handled below
    e.preventDefault(); st.setPointerCapture?.(e.pointerId); down = { y: e.clientY, x: e.clientX, last: e.clientY, moved: 0, id: e.pointerId };
    if (S.jm.mode === 'tap'){ japCount(); down = null; }
    else if (S.jm.mode === 'along'){ japAlongTap(); down = null; }
  });
  document.addEventListener('pointermove', e => {
    if (!down || e.pointerId !== down.id || !S.jm) return; const j = S.jm, cv = $('#jms-cv'), sp = Math.min(cv.clientWidth * 0.17, cv.clientHeight * 0.085);
    const dy = e.clientY - down.last; down.last = e.clientY; down.moved += Math.abs(dy) + Math.abs(e.clientX - down.x) * 0;
    cancelAnimationFrame(j.raf); j.pos = Math.max(j.local - 0.35, Math.min(j.local + (down.counted ? 0.12 : 0.98), j.pos + dy / sp));
    if (!down.counted && j.pos >= j.local + 0.5 && !j.turning){ down.counted = true; japCount(); }   // one bead per pull, like a thumb on a real mala
    japDraw();
  });
  const up = e => { if (!down || e.pointerId !== down.id || !S.jm) return; const j = S.jm, tap = down.moved < 6 && !down.counted; down = null;
    if (tap && !j.turning){ japCount(); } japAnimTo(Math.min(j.size, j.turning ? j.size : j.local), 220); };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
})();
function japSaveCur(c){
  if (!c || !c.total) return; const p = curProfile(), secs = Math.round((c.elapsed || 0) / 1000), m = japMantras(p).find(x => x.id === c.mid) || { id: c.mid, name: c.mid };
  const e = { id: uid(), at: new Date(Date.now() - (c.elapsed || 0)).toISOString(), ref: 'jap:' + m.id, title: 'Jap · ' + m.name, num: null, heard: secs, dur: secs, done: c.total >= (c.size || 108), count: c.total, size: c.size || 108 };
  const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e);
  const pend = japPendingTotals(); pend[m.id] = (pend[m.id] || 0) + c.total; store.set('fp_jappend_' + S.profileId, JSON.stringify(pend));
  store.set('fp_japcur_' + S.profileId, null); japFlushTotals();
}
function japEnd(){
  const j = S.jm; if (!j) return; focusEnd(); clearTimeout(j.autoT); japAlongStop(); japChantStop(); cancelAnimationFrame(j.raf); try { speechSynthesis.cancel(); } catch {}
  const elapsed = j.elapsed + (Date.now() - j.t0), total = j.total;
  if (!total){ japClose(); return; }
  if (!confirm(`End this jap? ${total} counted.`)) return;
  japSaveCur({ mid: j.m.id, total, elapsed, size: j.size });
  if (S.music?.withBreath) stopMusic(); wakeOff();
  const p = curProfile(); S.jm.done = true;
  chime(256, 4, 0.15); setTimeout(() => chime(384, 4, 0.1), 300);
  $('.jms-main').hidden = true; $('#jms-done').hidden = false;
  $('#jms-sum').innerHTML = `<b>${total.toLocaleString()}</b> jap${total >= j.size ? ` · ${Math.floor(total / j.size)} ${Math.floor(total / j.size) === 1 ? 'round' : 'rounds'}${total % j.size ? ` + ${total % j.size}` : ''}` : ''} · <b>${Math.max(1, Math.round(elapsed / 60000))}</b> min<br><span style="opacity:.75">${esc(j.m.name)} · lifetime ${japLifetime(p, j.m.id).toLocaleString()}${japStreak(p) > 1 ? ` · ${japStreak(p)}-day streak 🔥` : ''}</span>`;
}
function japClose(){ focusEnd(); const j = S.jm; if (j){ clearTimeout(j.autoT); cancelAnimationFrame(j.raf); japAlongStop(); } japChantStop(); $('#jms').hidden = true; document.body.style.overflow = ''; S.jm = null; wakeOff(); try { speechSynthesis.cancel(); } catch {} if (S.music?.withBreath) stopMusic(); render(); }
document.addEventListener('keydown', e => { const j = S.jm; if (!j || j.done || $('#jms').hidden) return;
  if ((e.key === ' ' || e.key === 'ArrowDown' || e.key === 'Enter') && !e.target.closest?.('button')){ e.preventDefault(); if (j.mode === 'along'){ japAlongTap(); } else if (j.mode !== 'auto' && j.mode !== 'chant'){ japCount(); japAnimTo(j.local >= j.size ? j.size : j.local); } }
  else if (e.key === 'Backspace' || (e.key === 'z' && (e.ctrlKey || e.metaKey))){ e.preventDefault(); japUndo(); }
  else if (e.key === 'Escape') japEnd(); });
document.addEventListener('visibilitychange', () => { const j = S.jm; if (!j || j.done) return; if (document.hidden){ j.elapsed += Date.now() - j.t0; j.t0 = Date.now(); } else { j.t0 = Date.now(); if (j.mode !== 'tap' && j.mode !== 'along') japResize(); } });

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  japm: async (b, { e, a, n, i, p }) => { japSetOpt('m', b.dataset.k); render(); },
  japmode: async (b, { e, a, n, i, p }) => { japSetOpt('mode', b.dataset.k); render(); },
  japstart: async (b, { e, a, n, i, p }) => { japStart(b.dataset.k === 'resume'); },
  japsettog: async (b, { e, a, n, i, p }) => { S.japSet = !S.japSet; },
  japdel: async (b, { e, a, n, i, p }) => { if (confirm('Remove this mantra? Its lifetime count is kept.')) await saveCfg(cfg => { const pr = curProfile(cfg); pr.jap ||= {}; pr.jap.custom = (pr.jap.custom || []).filter(x => x.id !== b.dataset.k); }); },
  jmsend: async (b, { e, a, n, i, p }) => { if (S.jm?.done) japClose(); else japEnd(); },
  jmsclose: async (b, { e, a, n, i, p }) => { japClose(); },
  jmsundo: async (b, { e, a, n, i, p }) => { japUndo(); },
  jmsdim: async (b, { e, a, n, i, p }) => { { const on = !$('#jms').classList.contains('dim'); $('#jms').classList.toggle('dim', on); b.setAttribute('aria-pressed', on); return; } },
  jmspause: async (b, { e, a, n, i, p }) => { { const j = S.jm; if (!j) return; j.paused = !j.paused; if (j.stopped && !j.paused){ j.stopped = false; $('#jms-banner').hidden = true; } b.textContent = j.paused ? '▶' : '⏸'; b.setAttribute('aria-label', j.paused ? 'Resume' : 'Pause');
    if (j.mode === 'chant'){ clearTimeout(j.autoT); const c = j.cur || S.japAudio; if (j.paused){ S.japAudio?.pause(); S.japAudioB?.pause(); } else if (c){ if (c.ended || c.currentTime >= (c.duration || 0) - (j.echoTail || 0) - 0.05){ c.currentTime = 0; japChantLoop(c); } c.play().catch(() => {}); } return; }   // paused between repetitions: resume with a fresh one
    if (j.mode === 'along'){ const a = j.along; if (a?.net){ j.paused ? S.netEl?.pause() : S.netEl?.play().catch(() => {}); } else { try { j.paused ? mediaPause() : mediaPlay(); } catch {} } return; }
    if (!j.paused) japAuto(); else clearTimeout(j.autoT); return; } },
  japrecstart: async (b, { e, a, n, i, p }) => { japRecStartRec(); },
  japspeaktest: async (b, { e, a, n, i, p }) => { { S.speechUnlocked = false; speakUnlock(); japChant(japMantra(p)); const v = pickVoice(/^hi/i), el = $('#japvoiceinfo'); if (el) el.textContent = v ? 'Hindi voice: ' + v.name + '. No sound? Check the side switch is not on silent and the volume is up.' : 'No Hindi voice found; reading the English spelling. No sound? Check silent mode and volume.'; return; } },
  japclipurl: async (b, { e, a, n, i, p }) => { { const u = $('#japclipurl').value.trim(); if (!u) return; b.disabled = true; try { await japClipSave(await japClipFromUrl(u), 'Clip saved'); render(); } catch (err){ toast(err.message, 6000); b.disabled = false; } return; } },
  japrecpick: async (b, { e, a, n, i, p }) => { $('#japrecfile')?.click(); },
  japrecstop: async (b, { e, a, n, i, p }) => { japRecStop(true); },
  japreccancel: async (b, { e, a, n, i, p }) => { japRecStop(false); },
  japrecplay: async (b, { e, a, n, i, p }) => { { const id = japMantra(p).id, u = S.japRecUrl[id] || await japRecUrl(id); if (u){ const a = S.japAudio ||= new Audio(); a.onended = null; a.src = u; a.currentTime = 0; a.play().catch(() => {}); } return; } },
  japrecsave: async (b, { p }) => saveRecording('japrec_' + japMantra(p).id),
  japrecorig: async (b, { p }) => { const r = await idbGet('meta', 'japrec_' + japMantra(p).id).catch(() => null); if (!r?.blob) return; const a = S.japAudio ||= new Audio(); a.onended = null; if (S.japOrigUrl) URL.revokeObjectURL(S.japOrigUrl); a.src = S.japOrigUrl = URL.createObjectURL(r.blob); a.currentTime = 0; a.play().catch(() => {}); },
  japrecdel: async (b, { e, a, n, i, p }) => { if (confirm('Delete your recording of this mantra?')){ await japRecDelete(japMantra(p).id); if (japOpt('mode', 'slide') === 'chant') japSetOpt('mode', 'slide'); render(); } },
});
onChange(async e => {
  if (e.target.id === 'japsize'){ let v = e.target.value;
    if (v === 'custom'){ const n = Number(prompt('Beads per round (1–1008):', japSize())); if (!(n >= 1 && n <= 1008)){ render(); return true; } v = String(Math.round(n)); }
    if (S.jm) toast('The new round size starts with your next jap'); japSetOpt('size', v); S.japSet = true; render(); return true; }
});
onChange(async e => {
  if (e.target.id === 'japalong'){ japSetOpt('along_' + japMantra(curProfile()).id, e.target.value); if (e.target.value) japSetOpt('mode', 'along'); render(); return true; }
});
onChange(async e => {
  if (e.target.id === 'japclipitem' && e.target.value){ const it = itemByNum(e.target.value); if (!it) return true; toast('Copying…');
    try { await japClipSave(await japClipFromItem(it), `#${numLabel(it.num)} saved as the chant`); render(); } catch (err){ toast(err.message, 6000); e.target.value = ''; } return true; }
});
onChange(async e => {
  if (e.target.id === 'japrecfile'){ const f = e.target.files?.[0]; e.target.value = ''; if (!f) return true;
    const secs = await new Promise(res => { const a = new Audio(); a.preload = 'metadata'; a.onloadedmetadata = () => res(a.duration); a.onerror = () => res(0); a.src = URL.createObjectURL(f); });
    if (!secs){ toast('That file couldn\'t be played here.'); return true; }
    await japRecSave(japMantra(curProfile()).id, f, secs); toast(`Saved · ${secs.toFixed(1)} s per repetition${secs > 30 ? ' (long: one bead per play)' : ''}`, 3500); render(); return true; }
});
onChange(async e => {
  if (['japtarget', 'japbeads', 'jappace', 'japbg', 'japgap'].includes(e.target.id)){ japSetOpt(e.target.id.slice(3), e.target.value); if (e.target.id === 'japtarget') render(); return true; }
});
onChange(async e => {
  if (e.target.id === 'japclick' || e.target.id === 'japspeak'){ japSetOpt(e.target.id.slice(3), e.target.checked ? '1' : '0'); return true; }
});

/* =================== AFFIRMATIONS ===================
   Original statements in four areas of life, three kinds each: thanks for what you have, the goal
   as if it's already done, and loving the action that gets you there. Kept inside the journal record
   (key "_aff"), so a passphrase-protected journal encrypts and syncs them too. */
const AFF_AREAS = [
  { k: 'health', name: 'Health', icon: '🌿', c1: '#2f8f6b', c2: '#7fd1a6' },
  { k: 'rel', name: 'Relationships', icon: '💗', c1: '#b8436a', c2: '#f2a0b8' },
  { k: 'career', name: 'Work & purpose', icon: '✨', c1: '#b27a12', c2: '#f3cf6b' },
  { k: 'money', name: 'Money & abundance', icon: '🌾', c1: '#1f7f86', c2: '#7fd6d0' }
];
const AFF_KINDS = { thanks: 'Thank you', done: 'It is done', act: 'I love doing this' };
const AFF_FIELDS = [['partner', 'Partner\'s name', 'e.g. Priya'], ['weight', 'Healthy weight (kg)', 'e.g. 68'], ['role', 'Next role or milestone', 'e.g. Lead Engineer'], ['income', 'Monthly income goal', 'e.g. ₹3 lakh'], ['savings', 'Savings (% of income)', 'e.g. 25']];
const AFF_STARTER = [
  ['health', 'thanks', 'Thank you, body. Every breath, every heartbeat and every step today is a gift.'],
  ['health', 'thanks', 'I\'m grateful for a strong immune system that quietly protects me, day and night.'],
  ['health', 'done', 'I feel light, strong and proud at my healthy weight of {weight} kg.'],
  ['health', 'done', 'I wake up rested and clear, full of steady energy for the whole day.'],
  ['health', 'act', 'I love moving my body every morning: walking, stretching, breathing deeply.'],
  ['health', 'act', 'I enjoy choosing fresh, simple food that nourishes me.'],
  ['rel', 'thanks', 'Thank you for my parents and my family. Their love is the ground I stand on.'],
  ['rel', 'thanks', 'I\'m grateful for friends who understand me and lift me up.'],
  ['rel', 'done', '{partner} and I share a home full of love, respect, laughter and closeness.'],
  ['rel', 'done', 'I am at peace with myself. I like who I am and enjoy my own company.'],
  ['rel', 'act', 'I love listening fully: phone down, heart open.'],
  ['rel', 'act', 'I happily make time every week for the people who matter most.'],
  ['career', 'thanks', 'Thank you for work that lets me grow, solve problems and serve others.'],
  ['career', 'thanks', 'I\'m grateful for colleagues and clients who trust me, and whom I trust.'],
  ['career', 'done', 'I\'m celebrating my new role as {role}, earned with skill and ease.'],
  ['career', 'done', 'My work is respected, my ideas are valued, and I make a real difference.'],
  ['career', 'act', 'I love giving my full attention and my best effort to every task.'],
  ['career', 'act', 'I own my results completely. I learn, adjust and keep going.'],
  ['money', 'thanks', 'Thank you for all the money in my life and the security it gives my family.'],
  ['money', 'thanks', 'I\'m grateful that our needs are always met, with plenty left to share.'],
  ['money', 'done', 'I save {savings}% of everything I earn, and my savings grow every month.'],
  ['money', 'done', 'I earn {income} a month from work I enjoy and income that flows while I rest.'],
  ['money', 'act', 'I love creating value. Money follows the value I give.'],
  ['money', 'act', 'I manage money calmly and wisely, and I enjoy watching it grow.']
];
const affSeed = () => ({ items: AFF_STARTER.map(([area, kind, text], i) => ({ id: 's' + i, area, kind, text, on: true, fav: false })), fields: {}, at: 0 });
async function affLoad(){ const d = await jLoad(), a = d.days._aff; return a && !a.del && a.items ? a : affSeed(); }
async function affSave(a){ await jLoad(); a.at = Date.now(); S.jData.days._aff = a; await jSave(); S.aff = a; }
const affMissing = (it, f) => [...it.text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(k => !String(f[k] || '').trim());
const affFill = (it, f) => it.text.replace(/\{(\w+)\}/g, (_, k) => String(f[k] || '').trim() || '…');
const affReady = (a) => a.items.filter(it => it.on && it.text.trim() && !affMissing(it, a.fields).length);
const affDays = p => new Set(profileHistory(p).filter(e => String(e.ref).startsWith('aff:') && (e.done || e.heard >= 60)).map(e => localKey(new Date(e.at))));
function affStreak(p){ const days = affDays(p); let n = 0; const d = new Date(); if (!days.has(localKey(d))) d.setDate(d.getDate() - 1); while (days.has(localKey(d))){ n++; d.setDate(d.getDate() - 1); } return n; }
const affOpt = (k, def) => store.get(`fp_aff${k}_${S.profileId}`) ?? def;
const affSetOpt = (k, v) => store.set(`fp_aff${k}_${S.profileId}`, v);
function affSpot(a){ const r = affReady(a); if (!r.length) return null; const favs = r.filter(x => x.fav), pool = favs.length >= 3 ? favs : r, d = localKey(new Date()); return pool[d.split('-').reduce((x, y) => x * 31 + Number(y), 7) % pool.length]; }
async function fillAff(){
  const box = $('#affcard'); if (!box || S.tab !== 'breathe') return;
  const sec = await jSec();
  if (sec && !await jReady()){ box.innerHTML = `<div class="card affhero"><h2>✨ Affirmations</h2><p class="mute">Your affirmations are kept in your private, encrypted journal.</p><button class="btn pri" data-act="affunlock">🔒 Unlock journal</button></div>`; return; }
  let a; try { a = S.aff = await affLoad(); } catch (e){ box.innerHTML = `<div class="card"><p class="warn">Couldn't open affirmations: ${esc(e.message)}</p></div>`; return; }
  const p = curProfile(), days = affDays(p), st = affStreak(p), today = localKey(new Date()), r = affReady(a), spot = affSpot(a), ar = spot && AFF_AREAS.find(x => x.k === spot.area);
  const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const focus = document.activeElement?.id, sel = focus && $('#' + focus) ? [$('#' + focus).selectionStart, $('#' + focus).selectionEnd] : null;
  const count = k => r.filter(x => x.area === k).length;
  box.innerHTML = `<div class="card affhero" ${ar ? `style="--a1:${ar.c1};--a2:${ar.c2}"` : ''}>
    <div class="affglow" aria-hidden="true"></div>
    <div class="row" style="justify-content:space-between;align-items:center;position:relative"><h2 style="margin:0">✨ Affirmations</h2><span class="mute" style="font-size:.85rem">${st ? `🔥 ${st}-day streak` : ''}${days.has(today) ? ' · today ✓' : ''}</span></div>
    ${spot ? `<figure class="affspot"><figcaption>${ar.icon} ${ar.name} · today's affirmation</figcaption><blockquote>${esc(affFill(spot, a.fields))}</blockquote></figure>` : `<p class="mute" style="position:relative">Turn on a few affirmations and fill in your details to begin.</p>`}
    <div class="weekdots" aria-label="Last 7 days" style="position:relative">${wk.map(d => `<span><i class="${days.has(localKey(d)) ? 'on' : ''} ${localKey(d) === today ? 'today' : ''}">${days.has(localKey(d)) ? '✓' : ''}</i>${DAYS[d.getDay()][1].slice(0, 2)}</span>`).join('')}</div>
    <div class="row affgo">
      <button class="btn pri" data-act="affstart" data-k="quick" ${r.length ? '' : 'disabled'}>▶ Quick · one per area</button>
      <button class="btn" data-act="affstart" data-k="all" ${r.length ? '' : 'disabled'}>Full · ${r.length}</button>
      ${r.some(x => x.fav) ? `<button class="btn" data-act="affstart" data-k="fav">♥ Favourites · ${r.filter(x => x.fav).length}</button>` : ''}
      <button class="btn sm" data-act="affedit" aria-expanded="${!!S.affEdit}">${S.affEdit ? 'Done' : '✎ Make them yours'}</button></div>
    <div class="affareas" role="group" aria-label="Practise one area">${AFF_AREAS.map(x => `<button style="--a1:${x.c1};--a2:${x.c2}" data-act="affstart" data-k="area:${x.k}" ${count(x.k) ? '' : 'disabled'}><span>${x.icon}</span>${x.name}<small>${count(x.k)}</small></button>`).join('')}</div>
    ${S.affEdit ? affEditor(a) : ''}
  </div>`;
  if (focus && $('#' + focus)){ const el = $('#' + focus); el.focus(); try { el.setSelectionRange(...sel); } catch {} }
}
function affEditor(a){
  const area = S.affArea || 'health';
  const items = a.items.filter(x => x.area === area);
  const bg = affOpt('bg', 'in:auto');
  return `<div class="affedit">
    <div class="afsettings"><label>Say each <select id="affreps" style="width:auto">${[1, 2, 3, 5, 7].map(n => `<option value="${n}" ${String(n) === affOpt('reps', '3') ? 'selected' : ''}>${n}×</option>`).join('')}</select></label>
      <label>Music <select id="affbg" style="width:auto"><option value="" ${bg === '' ? 'selected' : ''}>None</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, { k: 'in:any', name: 'Indian · surprise me' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${bg === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}${musicTracks().length ? `<option value="tracks" ${bg === 'tracks' ? 'selected' : ''}>Your music</option>` : ''}</select></label></div>
    <details ${AFF_FIELDS.some(([k]) => a.items.some(it => it.on && it.text.includes('{' + k + '}')) && !String(a.fields[k] || '').trim()) ? 'open' : ''}><summary>Your details <span class="mute">(fill the blanks in your affirmations)</span></summary>
      <div class="afffields">${AFF_FIELDS.map(([k, l, ph]) => `<label>${l}<input id="aff-f-${k}" data-afff="${k}" value="${esc(a.fields[k] || '')}" placeholder="${esc(ph)}"></label>`).join('')}</div></details>
    <div class="affareatabs" role="tablist">${AFF_AREAS.map(x => `<button role="tab" aria-selected="${x.k === area}" class="${x.k === area ? 'on' : ''}" data-act="affarea" data-k="${x.k}">${x.icon} ${x.name}</button>`).join('')}</div>
    <ul class="affitems">${items.map(it => { const miss = affMissing(it, a.fields);
      return `<li class="${it.on ? '' : 'off'}"><div class="affrowtop"><select data-affkind="${it.id}" aria-label="Kind">${Object.entries(AFF_KINDS).map(([k, l]) => `<option value="${k}" ${it.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <span class="row" style="gap:.2rem"><button class="iconbtn" data-act="afffav" data-id="${it.id}" aria-pressed="${!!it.fav}" aria-label="Favourite">${it.fav ? '♥' : '♡'}</button><label class="affon"><input type="checkbox" data-affon="${it.id}" ${it.on ? 'checked' : ''}> On</label><button class="iconbtn" data-act="affdel" data-id="${it.id}" aria-label="Delete">✕</button></span></div>
        <textarea id="aff-t-${it.id}" data-afft="${it.id}" rows="2" aria-label="Affirmation">${esc(it.text)}</textarea>
        ${miss.length ? `<p class="affmiss">Fill in ${miss.map(k => AFF_FIELDS.find(f => f[0] === k)?.[1] || k).join(', ')} under <b>Your details</b> to include this one.</p>` : ''}</li>`; }).join('')}</ul>
    <form class="row" id="affaddform"><select id="affaddkind" aria-label="Kind">${Object.entries(AFF_KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><input id="affaddtext" placeholder="Write your own…" aria-label="New affirmation" style="flex:1;min-width:12rem"><button class="btn sm">Add</button></form>
    <details class="afftips"><summary>How to write a strong affirmation</summary><ul class="steps">
      <li><b>Start with thanks</b> for what you already have. Gratitude is the warm-up.</li>
      <li><b>Say the goal as if it's done</b>, in the present tense, and be specific: "I am…", "I have…", not "I want…" or "I will…".</li>
      <li><b>Name the result, not the how.</b> Leave the method out.</li>
      <li><b>Add a feeling</b>: proud, light, calm, grateful. Ask what you'll feel the day it's true.</li>
      <li><b>Love the action.</b> For every goal, add "I love…" about the habit that gets you there.</li>
      <li><b>Stay positive</b>: "I am calm" works better than "I am not stressed".</li>
      <li><b>Say it with energy</b>, out loud if you can, and feel it for a moment.</li></ul></details>
    <p style="margin:.6rem 0 0"><button class="btn sm" data-act="affreset">Bring back the starter set</button></p></div>`;
}
/* ---------- the session ---------- */
function affBuild(mode, a){
  const r = affReady(a);
  let list = mode === 'fav' ? r.filter(x => x.fav) : mode.startsWith('area:') ? r.filter(x => x.area === mode.slice(5)) : r;
  if (mode === 'quick'){ const d = localKey(new Date()), seed = d.split('-').reduce((x, y) => x * 31 + Number(y), 3); list = AFF_AREAS.map(ar => { const xs = r.filter(x => x.area === ar.k), f = xs.filter(x => x.fav); const pool = f.length ? f : xs; return pool[seed % (pool.length || 1)]; }).filter(Boolean); }
  const order = { thanks: 0, done: 1, act: 2 };
  return AFF_AREAS.flatMap(ar => list.filter(x => x.area === ar.k).sort((x, y) => order[x.kind] - order[y.kind]));
}
function affStart(mode){
  const a = S.aff; if (!a) return; focusStart('affirm');
  const list = affBuild(mode, a); if (!list.length) return toast('Nothing to practise there yet');
  ac(); if ('speechSynthesis' in window) try { speechSynthesis.getVoices(); } catch {} if (affOpt('voice', '0') === '1') speakUnlock();
  S.af = { list, i: -1, rep: 0, reps: Number(affOpt('reps', '3')), auto: affOpt('auto', '0') === '1', voice: affOpt('voice', '0') === '1', start: Date.now(), mode, seen: 0, area: null };
  $('#afs').hidden = false; document.body.style.overflow = 'hidden'; $('#afs-done').hidden = true; $('.afs-main').hidden = false;
  affSyncToggles(); wakeOn();
  const bg = affOpt('bg', 'in:auto'); if (bg && !S.music) startMusic(bg, true);
  chime(396, 3, 0.14); affNext(1);
}
function affSyncToggles(){ const f = S.af; $('#afs-voice').setAttribute('aria-pressed', f.voice); $('#afs-voice').classList.toggle('on', f.voice); $('#afs-auto').setAttribute('aria-pressed', f.auto); $('#afs-auto').classList.toggle('on', f.auto); }
function affNext(dir = 1){
  const f = S.af; if (!f) return; clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {}
  f.i += dir; f.rep = 0;
  if (f.i < 0) f.i = 0;
  if (f.i >= f.list.length) return affEnd(true);
  f.seen = Math.max(f.seen, f.i + 1);
  const it = f.list[f.i], ar = AFF_AREAS.find(x => x.k === it.area), box = $('#afs');
  box.style.setProperty('--a1', ar.c1); box.style.setProperty('--a2', ar.c2);
  $('#afs-prog').innerHTML = f.list.map((x, j) => `<i class="${j < f.i ? 'done' : j === f.i ? 'cur' : ''}"></i>`).join('');
  const show = () => {
    $('#afs-intro').hidden = true; $('.afs-card').hidden = false;
    $('#afs-area').textContent = `${ar.icon} ${ar.name}`;
    $('#afs-kind').textContent = AFF_KINDS[it.kind];
    const text = affFill(it, S.aff.fields);
    $('#afs-text').innerHTML = text.split(/\s+/).map((w, j) => `<span style="animation-delay:${(0.15 + j * 0.11).toFixed(2)}s">${esc(w)}</span>`).join(' ');
    $('#afs-text').setAttribute('aria-label', text);
    $('#afs-fav').textContent = it.fav ? '♥' : '♡'; $('#afs-fav').setAttribute('aria-pressed', !!it.fav);
    affReps();
    if (f.voice) setTimeout(() => affSay(text), 500);
    if (f.auto) affAuto(text);
  };
  if (f.area !== it.area && dir > 0){
    f.area = it.area; $('.afs-card').hidden = true; const intro = $('#afs-intro'); intro.hidden = false;
    intro.innerHTML = `<div class="afs-introic">${ar.icon}</div><h2>${ar.name}</h2><p>${f.list.filter(x => x.area === it.area).length} ${f.list.filter(x => x.area === it.area).length === 1 ? 'affirmation' : 'affirmations'} · breathe in, and feel it</p>`;
    intro.classList.remove('in'); void intro.offsetWidth; intro.classList.add('in');
    if (f.voice) affSay(ar.name);
    S.afT = setTimeout(show, 2600);
  } else { f.area = it.area; const c = $('.afs-card'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); show(); }
}
function affAuto(text){ const f = S.af, words = text.split(/\s+/).length; clearTimeout(S.afT); S.afT = setTimeout(() => { if (S.af !== f || !f.auto) return; affSaid(); if (f.rep < f.reps){ if (f.voice) affSay(text); affAuto(text); } }, 1600 + words * 420); }
function affReps(){ const f = S.af; $('#afs-reps').innerHTML = [...Array(f.reps)].map((_, j) => `<i class="${j < f.rep ? 'on' : ''}"></i>`).join(''); $('#afs-saidl').innerHTML = f.rep >= f.reps ? 'Next ›' : f.reps > 1 ? `I said it <small>${f.rep + 1} of ${f.reps}</small>` : 'I said it'; }
function affSaid(){
  const f = S.af; if (!f) return;
  if (f.rep >= f.reps) return affNext(1);
  f.rep++; affReps(); try { navigator.vibrate?.(20); } catch {}
  const ring = $('#afs-pulse'); ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go');
  chime([432, 486, 528][Math.min(2, f.rep - 1)], 2.2, 0.13);
  if (f.rep >= f.reps){ clearTimeout(S.afT); S.afT = setTimeout(() => { if (S.af === f && f.rep >= f.reps) affNext(1); }, f.auto ? 1800 : 1400); }
}
function affSay(t){ if (!('speechSynthesis' in window)) return; try { const u = new SpeechSynthesisUtterance(t); u.rate = 0.9; u.pitch = 1; const v = speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/.test(v.lang)); if (v) u.voice = v; speakNow(u); } catch {} }
function affEnd(completed){
  const f = S.af; if (!f) return; focusEnd(); clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {}
  const secs = Math.round((Date.now() - f.start) / 1000), n = completed ? f.list.length : f.seen;
  if ((completed || secs >= 20) && n){ const e = { id: uid(), at: new Date(f.start).toISOString(), ref: 'aff:' + f.mode, title: 'Affirmations', num: null, heard: secs, dur: secs, done: completed };
    const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e); }
  if (S.music?.withBreath) setTimeout(() => { if (S.music?.withBreath && !S.af?.running) stopMusic(); }, completed ? 6000 : 0);
  wakeOff();
  if (!completed && secs < 20){ affClose(); return; }
  f.running = false;
  chime(528, 4, 0.16); setTimeout(() => chime(660, 4, 0.12), 350); setTimeout(() => chime(792, 5, 0.1), 700);
  $('.afs-main').hidden = true; $('#afs-done').hidden = false; $('#afs-prog').innerHTML = '';
  const p = curProfile(), st = affStreak(p) || 1;
  $('#afs-sum').innerHTML = `<b>${n}</b> ${n === 1 ? 'affirmation' : 'affirmations'} · <b>${Math.max(1, Math.round(secs / 60))}</b> min${st > 1 ? ` · <b>${st}</b>-day streak 🔥` : ''}`;
  const burst = $('#afs-burst'); burst.innerHTML = [...Array(18)].map((_, j) => `<i style="--r:${j * 20}deg;--d:${(j % 3) * 0.12}s"></i>`).join(''); burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
}
function affClose(){ $('#afs').hidden = true; document.body.style.overflow = ''; clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {} S.af = null; wakeOff(); if (S.run?.length) maybeReflect(); render(); }
document.addEventListener('toggle', e => { if (e.target.classList?.contains('trcard')) S.trCardOpen = e.target.open; else if (e.target.classList?.contains('trpanel')) S.trOpen = e.target.open ? (S.jDate || localKey(new Date())) : null; else if (e.target.id === 'jbrowse') S.jBrowse = e.target.open; else if (e.target.classList?.contains('jsecd')) S.jSecOpen = e.target.open; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeStartSheet(); });
document.addEventListener('keydown', e => { if (!S.af || $('#afs').hidden || !$('#afs-done').hidden) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter'){ if (e.target.closest?.('button') && e.key !== 'ArrowRight') return; e.preventDefault(); affSaid(); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); affNext(-1); } else if (e.key === 'Escape') affEnd(false); });

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  affunlock: async (b, { e, a, n, i, p }) => { S.tab = 'journal'; render(); },
  affedit: async (b, { e, a, n, i, p }) => { S.affEdit = !S.affEdit; fillAff(); },
  affarea: async (b, { e, a, n, i, p }) => { S.affArea = b.dataset.k; fillAff(); },
  affstart: async (b, { e, a, n, i, p }) => { affStart(b.dataset.k); },
  afffav: (...x) => ACTS['affreset'](...x),
  affdel: (...x) => ACTS['affreset'](...x),
  affreset: async (b, { e, a, n, i, p }) => { { const a = S.aff; if (!a) return;
    if (b.dataset.act === 'affreset'){ if (!confirm('Bring back the starter affirmations? Your own ones stay; edited starter ones go back to the original wording.')) return; const seed = affSeed(); a.items = [...seed.items.map(x => ({ ...x, fav: a.items.find(y => y.id === x.id)?.fav || false })), ...a.items.filter(x => !x.id.startsWith('s'))]; }
    else { const it = a.items.find(x => x.id === b.dataset.id); if (!it) return; if (b.dataset.act === 'afffav') it.fav = !it.fav; else { if (!confirm('Delete this affirmation?')) return; a.items = a.items.filter(x => x !== it); } }
    try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); return; } },
  afssaid: async (b, { e, a, n, i, p }) => { affSaid(); },
  afsprev: async (b, { e, a, n, i, p }) => { affNext(-1); },
  afsstop: async (b, { e, a, n, i, p }) => { if (S.af && $('#afs-done').hidden) affEnd(false); else affClose(); },
  afsclose: async (b, { e, a, n, i, p }) => { affClose(); },
  afsjournal: async (b, { e, a, n, i, p }) => { if (S.jm) japClose(); else affClose(); S.tab = 'journal'; S.jDate = null; render(); },
  afsvoice: async (b, { e, a, n, i, p }) => { S.af.voice = !S.af.voice; affSetOpt('voice', S.af.voice ? '1' : '0'); affSyncToggles(); if (!S.af.voice) try { speechSynthesis.cancel(); } catch {} },
  afsauto: async (b, { e, a, n, i, p }) => { S.af.auto = !S.af.auto; affSetOpt('auto', S.af.auto ? '1' : '0'); affSyncToggles(); clearTimeout(S.afT); if (S.af.auto && $('#afs-intro').hidden) affAuto($('#afs-text').getAttribute('aria-label') || ''); },
  afsfav: async (b, { e, a, n, i, p }) => { { const it = S.af?.list[S.af.i]; if (!it) return; const real = S.aff.items.find(x => x.id === it.id); if (real){ real.fav = !real.fav; it.fav = real.fav; b.textContent = real.fav ? '♥' : '♡'; b.setAttribute('aria-pressed', real.fav); if (real.fav) chime(660, 1.4, 0.1); try { await affSave(S.aff); } catch {} } return; } },
});
onChange(async e => {
  if (e.target.dataset?.affon || e.target.dataset?.affkind){ const a = S.aff, t = e.target, it = a?.items.find(x => x.id === (t.dataset.affon || t.dataset.affkind)); if (!it) return true;
    if (t.dataset.affon) it.on = t.checked; else it.kind = t.value; try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); return true; }
});
onChange(async e => {
  if (e.target.id === 'affbg' || e.target.id === 'affreps'){ affSetOpt(e.target.id === 'affbg' ? 'bg' : 'reps', e.target.value); return true; }
});

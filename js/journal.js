/* ---- views ---- */
function relAgo(ms){ const d = Math.floor((Date.now() - ms) / 864e5); return d <= 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`; }
function viewJournal(p){
  setTimeout(fillJournal);
  return `<div id="jbody"><div class="card"><p class="mute">Opening your journal…</p></div></div><div id="jsec"></div><div id="jtrcard">${trCard()}</div>`;
}
function jUnlockCard(sec){
  return `<div class="card jlock"><h2>🔒 Journal locked</h2>
    <p class="mute">Your journal is encrypted. ${sec.lock && sec.remember ? 'Unlock it with Face ID, or with your passphrase.' : 'Enter your passphrase to open it.'}</p>
    ${sec.lock && sec.remember ? '<div class="row"><button class="btn pri" data-act="junlockface">Unlock with Face ID</button></div>' : ''}
    <form class="row" id="junlockform" style="margin-top:.6rem"><input type="password" id="jpass" placeholder="Journal passphrase" autocomplete="current-password" aria-label="Journal passphrase" style="flex:1;min-width:12rem"><button class="btn ${sec.lock && sec.remember ? '' : 'pri'}">Open</button></form>
    ${sec.hint ? `<p class="mute" style="font-size:.85rem">Hint: ${esc(sec.hint)}</p>` : ''}<p class="warn" id="jmsg" role="alert" style="font-size:.9rem"></p></div>`;
}
/* ---------- the guided daily page ----------
   Morning: sleep, energy, today's intention, a few lines. Evening: how it went, practice, gratitude, the diary.
   Optional sections (hidden until turned on in ⚙ Customize): challenge / let go, tomorrow's sankalpa,
   a writing prompt, and the Sunday weekly page. */
const J_SECTIONS = [
  ['checkin', 'Yesterday\'s intention check-in', true], ['mood', 'How was today', true], ['quick', 'Energy · sleep · one word', true],
  ['practice', 'Today\'s practice', true], ['grateful', 'Grateful for', true], ['diary', 'Dear diary & photos', true],
  ['challenge', 'What challenged me · What I let go of', false], ['sankalpa', 'Tomorrow\'s sankalpa (intention)', false],
  ['prompt', 'Writing prompt', false], ['weekly', 'Sunday weekly page', false]
];
function jSections(){ let o = {}; try { o = JSON.parse(store.get('fp_jsections_' + S.profileId) || '{}'); } catch {} return Object.fromEntries(J_SECTIONS.map(([k, , def]) => [k, o[k] ?? def])); }
const J_MOODS = [[1, 'Hard'], [2, 'Low'], [3, 'Okay'], [4, 'Good'], [5, 'Great']];
const J_PROMPTS = ['What made you smile today?', 'What did you notice for the first time today?', 'Who are you grateful to, and why?', 'What drained your energy, and what gave it back?', 'When did you feel most at peace today?', 'What would you tell yourself from this morning?', 'What are you carrying that you could put down?', 'What did your body need today?', 'Describe one small moment you want to remember.', 'What did you learn about yourself this week?', 'Where did you rush today? What would slower look like?', 'What kindness did you give or receive?', 'What thought kept coming back during meditation?', 'What are you looking forward to?', 'What would make tomorrow a little better?', 'Write a letter to someone you miss.', 'What does "enough" look like for you right now?', 'Which sound, smell or colour stood out today?', 'What is one thing you forgave today?', 'If today had a title, what would it be?'];
const jPromptFor = (d, n = 0) => J_PROMPTS[(d.split('-').reduce((a, x) => a + Number(x), 0) + n) % J_PROMPTS.length];
const prevKey = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 1); return localKey(x); };
function jMode(d){ return S.jModeFor === d && S.jMode ? S.jMode : (d === localKey(new Date()) && new Date().getHours() >= 4 && new Date().getHours() < 12 ? 'morning' : 'evening'); }
async function fillJournal(){
  if (S.tab !== 'journal') return;
  const body = $('#jbody'); if (!body) return;
  const sec = await jSec();
  if (sec && !await jReady()){ body.innerHTML = jUnlockCard(sec); renderJSec(); return; }
  let data; try { data = await jLoad(); } catch (e){ body.innerHTML = `<div class="card"><p class="warn">Couldn't open the journal: ${esc(e.message)}</p></div>`; return; }
  const p = curProfile(), d = S.jDate || localKey(new Date()), e = jDay(d), dt = new Date(d + 'T12:00:00'), day = new Date(d + 'T00:00:00').getTime();
  const on = jSections(), mode = jMode(d), today = localKey(new Date());
  const sess = profileHistory(p).filter(x => { const t = new Date(x.at).getTime(); return t >= day && t < day + 864e5 && !/ — introduction$/.test(x.title) && (x.done || x.heard >= 60); });
  const streak = (() => { let n = 0; const x = new Date(); if (!jHasContent(jDay(localKey(x)))) x.setDate(x.getDate() - 1); while (S.jData.days[localKey(x)] && !S.jData.days[localKey(x)].del){ n++; x.setDate(x.getDate() - 1); } return n; })();
  const y = jDay(prevKey(d)), intent = e.aim || y.intent;   // today's intention: this morning's, or last night's sankalpa
  const focus = document.activeElement?.id;
  const sect = (title, inner, extra = '') => `<div class="card jsect"${extra}><h2>${title}</h2>${inner}</div>`;
  const tx = (id, val, ph, rows = 2, label = ph) => `<label class="vh" for="${id}">${esc(label)}</label><textarea id="${id}" data-jf="${id.slice(2)}" rows="${rows}" placeholder="${esc(ph)}">${esc(val || '')}</textarea>`;
  const minutes = sess.reduce((a, x) => a + (x.heard || 0), 0) / 60;
  const week = on.weekly && dt.getDay() === 0 ? jWeekly(d, p) : '';
  // one diary per day, the same in the morning and the evening; older "morning pages" notes stay readable
  const diary = `<div class="card jsect jdiary"><div class="row" style="justify-content:space-between;align-items:center"><h2 style="margin:0">Dear diary</h2><span class="row" style="gap:.35rem"><button class="btn sm" data-act="trday" aria-label="Translate this day to Marathi on this phone">मराठी</button><button class="btn sm" data-act="jfull" aria-label="Write full screen">Full screen</button></span></div>
      <p class="mute trstatus" id="trstatus" hidden aria-live="polite"></p>
      ${e.mtext ? `<div class="jmnote"><span class="mute">Morning note</span><p>${esc(e.mtext)}</p></div>` : ''}
      <label class="vh" for="jtext">Dear diary</label><textarea id="jtext" placeholder="${mode === 'morning' ? 'What\'s on your mind this morning?' : 'Write about your day…'}"></textarea>
      <div class="jphotos" id="jphotos"></div><div class="row"><button class="btn sm" data-act="jaddphoto">📷 Add a photo</button></div>${trPanel(d, e)}</div>`;
  const nEntries = Object.entries(S.jData.days).filter(jLive).length;
  body.innerHTML = `<div class="card jhead"><div class="jnav"><button class="btn sm" data-act="jday" data-k="-1" aria-label="Previous day">‹</button><span class="day">${dt.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: dt.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined })}</span><button class="btn sm" data-act="jday" data-k="1" aria-label="Next day" ${d >= today ? 'disabled' : ''}>›</button></div>
    <div class="row" style="justify-content:space-between;margin-top:.5rem"><span class="mute" style="font-size:.85rem">${p.name}${sec ? ' · 🔐' : ''}${streak > 1 ? ` · <span class="ok">${streak}-day streak</span>` : ''}</span>
      <span class="row" style="gap:.35rem"><input type="date" id="jdate" value="${d}" max="${today}" style="width:auto" aria-label="Pick a day">${d !== today ? '<button class="btn sm" data-act="jtoday">Today</button>' : ''}<button class="btn sm" data-act="jcustom" aria-expanded="${!!S.jCustom}" aria-label="Customize the page">⚙</button></span></div>
    ${S.jCustom ? `<div class="jcustom"><p class="mute" style="font-size:.85rem;margin:.6rem 0 .3rem">Show on the page:</p>${J_SECTIONS.map(([k, l]) => `<label class="cb"><input type="checkbox" data-jsec="${k}" ${on[k] ? 'checked' : ''}> ${l}</label>`).join('')}</div>` : ''}
    <div class="mesw jmode" role="group" aria-label="Part of the day" style="display:flex"><button data-act="jmode" data-k="morning" class="${mode === 'morning' ? 'on' : ''}" aria-pressed="${mode === 'morning'}">☀ Morning</button><button data-act="jmode" data-k="evening" class="${mode === 'evening' ? 'on' : ''}" aria-pressed="${mode === 'evening'}">☾ Evening</button></div></div>
  <details class="card jbrowse" id="jbrowse" ${S.jBrowse || S.jq ? 'open' : ''}><summary><h2>📅 Past entries</h2><span class="mute">${nEntries} ${nEntries === 1 ? 'entry' : 'entries'} · calendar & search</span></summary>
    ${jCalendar(d).replace('<div class="card jcal">', '<div class="jcal">')}
    <input id="jq" type="search" placeholder="Search your journal…" value="${esc(S.jq || '')}" aria-label="Search your journal" style="margin:.8rem 0 .5rem"><ul class="list jlistp" id="jlist"></ul></details>
  ${week}
  ${on.checkin && intent ? sect(e.aim ? 'Today I intend to' : 'Yesterday you intended to', `<p class="jintent">${esc(intent)}</p><div class="row" role="group" aria-label="How it went">${[['yes', 'Did it'], ['partly', 'Partly'], ['no', 'Not today']].map(([k, l]) => `<button class="btn sm ${e.intentDone === k ? 'pri' : ''}" data-act="jfield" data-f="intentDone" data-v="${k}" aria-pressed="${e.intentDone === k}">${l}</button>`).join('')}</div>`, ' style="border-color:var(--gold)"') : ''}
  ${mode === 'morning' ? `
    ${on.quick ? sect('Waking up', `<div class="jquick">${jPick('sleep', 'Slept', e.sleep, [4, 5, 6, 7, 8, 9, 10], v => v + ' h')}${jPick('energy', 'Energy', e.energy, [1, 2, 3, 4, 5], v => v + ' of 5')}</div>`) : ''}
    ${sect('Today I intend to', `<input id="jfaim" data-jf="aim" value="${esc(e.aim || '')}" placeholder="${esc(y.intent ? 'Last night: ' + y.intent : 'e.g. Start the day with Bhramari, 5 rounds')}" aria-label="Today I intend to">`)}
    ${on.diary ? diary : ''}
    ${d === today ? `<div class="card jsect"><div class="row" style="justify-content:space-between;align-items:center"><span>✨ Start the day with your affirmations</span><button class="btn sm pri" data-act="jaff">Begin</button></div></div>` : ''}`
  : `
    ${on.mood ? sect('How was today?', `<div class="jmoods" role="group" aria-label="How was today">${J_MOODS.map(([v, l]) => `<button data-act="jfield" data-f="mood" data-v="${v}" aria-pressed="${e.mood === v}" class="${e.mood === v ? 'on' : ''}">${l}</button>`).join('')}</div>
      ${on.quick ? `<div class="jquick">${jPick('energy', 'Energy', e.energy, [1, 2, 3, 4, 5], v => v + ' of 5')}${jPick('sleep', 'Slept', e.sleep, [4, 5, 6, 7, 8, 9, 10], v => v + ' h')}<label class="jword">One word<input id="jfword" data-jf="word" value="${esc(e.word || '')}" maxlength="24" placeholder="lighter"></label></div>` : ''}`) : ''}
    ${on.practice ? sect('Today\'s practice', `${sess.length ? `<ul class="list jprac">${sess.map(x => `<li><span class="t">${esc(x.title)}</span><span class="mute">${Math.max(1, Math.round((x.heard || 0) / 60))} min${x.mood ? ' · ' + moodFace(x.mood) : ''}</span></li>`).join('')}</ul>` : '<p class="mute" style="font-size:.9rem;margin:.2rem 0">Nothing played or practised in the app that day.</p>'}
      ${(e.extra || []).length ? `<ul class="list jprac">${e.extra.map((x, i) => `<li><span class="t">${esc(x.t)}</span><span class="mute">${x.min ? x.min + ' min' : ''}</span><button class="iconbtn" data-act="jextradel" data-i="${i}" aria-label="Remove ${esc(x.t)}">✕</button></li>`).join('')}</ul>` : ''}
      <form class="row jextra" id="jextraform"><input id="jxt" list="jxl" placeholder="+ Add yoga, walk, japa…" aria-label="Other practice" style="flex:1;min-width:9rem"><datalist id="jxl"><option>Yoga</option><option>Walk</option><option>Japa</option><option>Pranayama</option><option>Reading</option><option>Prayer</option></datalist><input id="jxm" type="number" min="1" max="600" inputmode="numeric" placeholder="min" aria-label="Minutes" style="width:4.6rem"><button class="btn sm">Add</button></form>
      ${minutes >= 1 ? `<p class="mute" style="font-size:.82rem;margin:.4rem 0 0">${Math.round(minutes)} minutes in the app that day.</p>` : ''}`) : ''}
    ${on.grateful ? sect('Grateful for', [0, 1, 2].map(i => `<input class="jgrat" data-jg="${i}" value="${esc((e.grateful || [])[i] || '')}" placeholder="${i + 1}." aria-label="Grateful for, ${i + 1}">`).join('')) : ''}
    ${on.diary ? diary : ''}
    ${on.challenge ? `<div class="jtwo">${sect('What challenged me', tx('jfchallenge', e.challenge, 'Something that was hard today…', 3))}${sect('What I let go of', tx('jfletgo', e.letgo, 'Something I can put down…', 3))}</div>` : ''}
    ${on.sankalpa ? sect('Tomorrow\'s sankalpa · intention', `<input id="jfintent" data-jf="intent" value="${esc(e.intent || '')}" placeholder="e.g. Start the day with Bhramari, 5 rounds" aria-label="Tomorrow's intention"><p class="mute" style="font-size:.82rem;margin:.4rem 0 0">Tomorrow's page will ask how it went.</p>`) : ''}
    ${on.prompt ? sect('Need something to write about?', `<p class="jintent" id="jprompt">${esc(jPromptFor(d, S.jPromptN || 0))}</p><div class="row"><button class="btn sm" data-act="jprompt">Another prompt</button><button class="btn sm" data-act="juseprompt">Write about this</button></div>`) : ''}`}
  <div class="jsaved" id="jsaved" aria-live="polite"></div>
  ${sec && (sec.lock || !sec.remember) ? '<p style="text-align:right;margin:.2rem 0"><button class="btn sm" data-act="jlocknow">🔒 Lock now</button></p>' : ''}
`;
  const ta = $('#jtext'); if (ta) ta.value = e.text || '';
  if (focus && $('#' + focus) && focus !== 'jdate'){ const el = $('#' + focus); el.focus(); try { el.setSelectionRange(el.value.length, el.value.length); } catch {} }
  const phEl = $('#jphotos');
  if (phEl){ const urls = await Promise.all((e.photos || []).map(jThumb)); if (!$('#jphotos')) return;
    phEl.innerHTML = (e.photos || []).map((id, i) => urls[i] ? `<figure><img src="${urls[i]}" alt="Photo ${i + 1} from this day" data-act="jopen" data-id="${id}"><button class="del" data-act="jdelphoto" data-id="${id}" aria-label="Delete photo">✕</button></figure>` : '').join(''); }
  fillJList();
  renderJSec();
}
/* month calendar: days with an entry are marked; tap one to open it */
function jCalendar(d){
  const m = S.jCal || d.slice(0, 7), [yy, mm] = m.split('-').map(Number), first = new Date(yy, mm - 1, 1), n = new Date(yy, mm, 0).getDate(), today = localKey(new Date());
  const lead = (first.getDay() + 6) % 7, cells = [];
  for (let i = 0; i < lead; i++) cells.push('<span></span>');
  for (let i = 1; i <= n; i++){
    const k = `${m}-${String(i).padStart(2, '0')}`, v = S.jData.days[k], has = v && !v.del, fut = k > today;
    cells.push(`<button class="${has ? 'has' : ''} ${k === d ? 'sel' : ''} ${k === today ? 'today' : ''}" data-act="jgo" data-d="${k}" ${fut ? 'disabled' : ''} aria-label="${new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${has ? ', has an entry' : ''}" aria-current="${k === d ? 'date' : 'false'}">${i}${has && v.mood ? `<i class="mo m${v.mood}"></i>` : ''}</button>`);
  }
  const count = Object.entries(S.jData.days).filter(([k, v]) => k.startsWith(m) && v && !v.del).length;
  const next = new Date(yy, mm, 1), canNext = localKey(next) <= today;
  return `<div class="card jcal"><div class="row" style="justify-content:space-between;align-items:center"><button class="btn sm" data-act="jcal" data-k="-1" aria-label="Previous month">‹</button>
    <h2 style="margin:0">${first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })} · ${count} ${count === 1 ? 'entry' : 'entries'}</h2>
    <button class="btn sm" data-act="jcal" data-k="1" aria-label="Next month" ${canNext ? '' : 'disabled'}>›</button></div>
    <div class="jcalgrid">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<b aria-hidden="true">${x}</b>`).join('')}${cells.join('')}</div></div>`;
}
function jPick(f, label, cur, vals, fmt){
  return `<div class="jpick"><span>${label}</span><div class="row" role="group" aria-label="${label}">${vals.map(v => `<button class="${cur === v ? 'on' : ''}" data-act="jfield" data-f="${f}" data-v="${v}" aria-pressed="${cur === v}" aria-label="${fmt(v)}">${v}</button>`).join('')}</div></div>`;
}
function jWeekly(d, p){
  const days = [...Array(7)].map((_, i) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 6 + i); return localKey(x); });
  const moods = days.map(k => jDay(k).mood || 0), grat = days.flatMap(k => (jDay(k).grateful || []).filter(Boolean));
  const t0 = new Date(days[0] + 'T00:00:00').getTime(), t1 = new Date(d + 'T00:00:00').getTime() + 864e5;
  const mins = Math.round(profileHistory(p).filter(x => { const t = new Date(x.at).getTime(); return t >= t0 && t < t1; }).reduce((a, x) => a + (x.heard || 0), 0) / 60);
  const done = days.filter(k => ['yes', 'partly'].includes(jDay(k).intentDone)).length, set = days.filter(k => jDay(k).intentDone).length;
  return `<div class="card jweek"><h2>Your week</h2>
    <div class="jwmoods" aria-label="Moods this week">${days.map((k, i) => `<span><i style="height:${moods[i] ? 12 + moods[i] * 9 : 6}px" class="${moods[i] ? '' : 'none'}"></i>${new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'narrow' })}</span>`).join('')}</div>
    <p class="mute" style="font-size:.9rem;margin:.5rem 0">${mins} minutes of practice${set ? ` · intentions kept ${done} of ${set}` : ''}</p>
    ${grat.length ? `<details><summary>${grat.length} things you were grateful for</summary><ul class="steps">${grat.map(g => `<li>${esc(g)}</li>`).join('')}</ul></details>` : ''}
    <label for="jfweekq" style="display:block;margin-top:.6rem;font-weight:600">What do you want more of next week?</label>
    <textarea id="jfweekq" data-jf="weekq" rows="2">${esc(jDay(d).weekq || '')}</textarea></div>`;
}
function fillJList(){
  const data = S.jData, ul = $('#jlist'); if (!data || !ul) return;
  const d = S.jDate || localKey(new Date()), q = (S.jq || '').toLowerCase().trim();
  const hay = v => [v.text, v.mtext, v.word, v.aim, v.intent, v.challenge, v.letgo, v.weekq, ...(v.grateful || []), ...(v.extra || []).map(x => x.t)].filter(Boolean).join(' ').toLowerCase();
  const days = Object.entries(data.days).filter(jLive).filter(([k, v]) => k !== d && (!q || hay(v).includes(q) || k.includes(q))).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 60);
  ul.innerHTML = days.map(([k, v]) => `<li data-act="jgo" data-d="${k}" tabindex="0" role="button"><span class="t"><b>${new Date(k + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })}</b>${v.photos?.length ? ` <span class="mute">· 📷 ${v.photos.length}</span>` : ''}<span class="snip">${v.mood ? (J_MOODS.find(m => m[0] === v.mood)?.[1] || '') + (v.word ? ' · ' + esc(v.word) : '') + ' — ' : v.word ? esc(v.word) + ' — ' : ''}${esc((v.text || v.mtext || (v.grateful || []).filter(Boolean).join(', ') || (v.aim || v.intent ? 'Intention: ' + (v.aim || v.intent) : '') || v.challenge || v.weekq || '').slice(0, 140) || (v.photos?.length ? '(photos)' : ''))}</span></span></li>`).join('') || `<li class="mute">${q ? 'Nothing matches.' : 'Your past entries will show here.'}</li>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  jsec: async (b, { e, a, n, i, p }) => { store.set(prefKey('jsec'), b.dataset.id); render(); },
  jday: async (b, { e, a, n, i, p }) => { { const dd = new Date((S.jDate || localKey(new Date())) + 'T12:00:00'); dd.setDate(dd.getDate() + Number(b.dataset.k)); S.jDate = localKey(dd); render(); return; } },
  jtoday: async (b, { e, a, n, i, p }) => { S.jDate = null; render(); },
  jgo: async (b, { e, a, n, i, p }) => { S.jDate = b.dataset.d === localKey(new Date()) ? null : b.dataset.d; S.jCal = b.dataset.d.slice(0, 7); if (b.closest('.jcal')) S.jBrowse = false; render(); scrollTo(0, 0); },
  jaddphoto: async (b, { e, a, n, i, p }) => { $('#jpick').click(); },
  jdelphoto: async (b, { e, a, n, i, p }) => { if (confirm('Delete this photo from your journal?')){ await jDelPhoto(S.jDate || localKey(new Date()), b.dataset.id); fillJournal(); } },
  jopen: async (b, { e, a, n, i, p }) => { { const u = await jThumb(b.dataset.id); $('#jview img').src = u; $('#jview').showModal(); return; } },
  jviewclose: async (b, { e, a, n, i, p }) => { $('#jview').close(); },
  jexport: async (b, { e, a, n, i, p }) => { jExport(); },
  jmode: async (b, { e, a, n, i, p }) => { S.jMode = b.dataset.k; S.jModeFor = S.jDate || localKey(new Date()); fillJournal(); },
  jcustom: async (b, { e, a, n, i, p }) => { S.jCustom = !S.jCustom; fillJournal(); },
  jfield: async (b, { e, a, n, i, p }) => { { const d = S.jDate || localKey(new Date()), f = b.dataset.f, raw = b.dataset.v, v = /^\d+$/.test(raw) ? Number(raw) : raw, cur = jDay(d)[f];
    try { await jSetField(d, { [f]: cur === v ? null : v }); jSavedNote(); fillJournal(); } catch (err){ jSavedNote(err); } return; } },
  jextradel: async (b, { e, a, n, i, p }) => { { const d = S.jDate || localKey(new Date()), ex = [...(jDay(d).extra || [])]; ex.splice(Number(b.dataset.i), 1); await jSetField(d, { extra: ex }); fillJournal(); return; } },
  jcal: async (b, { e, a, n, i, p }) => { { const [yy, mm] = (S.jCal || (S.jDate || localKey(new Date())).slice(0, 7)).split('-').map(Number), x = new Date(yy, mm - 1 + Number(b.dataset.k), 1); S.jCal = `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`; fillJournal(); return; } },
  jprompt: async (b, { e, a, n, i, p }) => { S.jPromptN = (S.jPromptN || 0) + 1; fillJournal(); },
  juseprompt: async (b, { e, a, n, i, p }) => { { const ta = $('#jtext'), pr = $('#jprompt')?.textContent || ''; if (ta){ ta.value = (ta.value ? ta.value + '\n\n' : '') + pr + '\n'; ta.dispatchEvent(new Event('input', { bubbles: true })); ta.focus(); ta.scrollIntoView({ block: 'center' }); } return; } },
  jfull: async (b, { e, a, n, i, p }) => { { const ta = $('#jtext'); if (!ta) return; document.body.classList.add('jfs'); $('#jfsbox').hidden = false; const f = $('#jfstext'); f.value = ta.value; f.focus(); return; } },
  jfulldone: async (b, { e, a, n, i, p }) => { { const f = $('#jfstext'), ta = $('#jtext'); if (ta){ ta.value = f.value; ta.dispatchEvent(new Event('input', { bubbles: true })); } $('#jfsbox').hidden = true; document.body.classList.remove('jfs'); return; } },
  jaff: async (b, { e, a, n, i, p }) => { S.tab = 'breathe'; render(); setTimeout(async () => { S.aff ||= await affLoad().catch(() => null); if (S.aff) affStart('quick'); }, 50); },
});

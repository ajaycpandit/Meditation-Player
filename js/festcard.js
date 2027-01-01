/* =================== FESTIVAL DAYS: the opening card and the Today card ===================
   From the app's own calendar (panchang.js, worked out on this phone): Ekadashi, Chaturthi, Pradosh, Purnima/Amavasya,
   festivals, Sankranti, Swami Samarth days — whichever kinds Calendar settings include — plus your family dates.
   · Opening card: the first open before noon shows today's days; the first open after 5 pm shows tomorrow's.
     Only on days that have something, at most once each, and it takes the place of the usual Jeevan Sutra / Gita card
     for that one open. Off switch: Settings → Opening card. Per profile: prefKey('festcard') ('0' = off), 'festshown'.
   · Today card: on Practice → Today, always: today's days with their key times, sunrise/sunset, Rahu kaal, Abhijit,
     tomorrow, the next big day, and a line from Google Calendar when it's loaded. */
const festOn = () => store.get(prefKey('festcard')) !== '0';
const festKey = off => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + off); return localKey(d); };
function festDay(p, key){ let ev = [], fam = []; try { ev = calEvents(key); } catch {} try { fam = calFamOn(p, key); } catch {} return { key, ev, fam, n: ev.length + fam.length }; }
/* the one line of timing that matters for a day */
function festKeyTime(e, key, info){
  try {
    if (e.id === 'sankashti') return `Moonrise ${info.moonrise} · the fast ends after moonrise`;
    if (e.type === 'ekadashi'){ const pa = pjParan(key, pjPlace()); return `Break the fast (पारण) ${keyToDate(pa.key).toLocaleDateString(undefined, { weekday: 'short' })} ${pa.from} – ${pa.to}`; }
    if (e.type === 'pradosh') return `Pradosh time from sunset, ${info.sunset}`;
  } catch {}
  return '';
}
function festAct(e){
  const dd = CAL_DO[e.id] || CAL_DO[e.type] || CAL_DO.fest;
  const act = dd[2] === 'jap' ? `<button class="btn sm" data-act="festdo" data-k="jap">📿 Jap${dd[1] ? ` · <span lang="mr">${esc(dd[1].length > 22 ? dd[1].slice(0, 20) + '…' : dd[1])}</span>` : ''}</button>`
    : dd[2] === 'sit' ? `<button class="btn sm" data-act="festdo" data-k="sit">🧘 Silent sitting</button>` : dd[2] === 'surya' ? `<button class="btn sm" data-act="festdo" data-k="surya">☀️ Surya Namaskar</button>` : '';
  return { about: dd[0], mantra: dd[1], act };
}
function festEvHTML(e, key, info, big){
  const a = festAct(e), t = festKeyTime(e, key, info), fast = e.type === 'ekadashi' || e.id === 'sankashti' || e.id === 'mahashivratri';
  return `<li class="festev" style="--c:${CAL_COL[e.type] || '#ccc'}"><b class="${big ? 'festbig' : ''}">${esc(e.en)}</b> <span lang="mr" class="festmr">${esc(e.mr)}</span>${fast ? ' <span class="festpill">Fast day</span>' : ''}
    ${t ? `<span class="festline">🕑 ${t}</span>` : ''}${a.about ? `<span class="festline mute">${esc(a.about)}</span>` : ''}${a.act ? `<span class="festacts">${a.act}</span>` : ''}</li>`;
}
const festFamHTML = f => `<li class="festev" style="--c:#c9b0f5"><b>${esc(f.name)}</b><span class="festline mute">Family date</span></li>`;
const festDow = key => keyToDate(key).toLocaleDateString(undefined, { weekday: 'long' });
/* the next big day after a date (festival, Ekadashi or Sankashti), within two weeks */
function festNext(p, after, skip = 0){
  for (let i = 1 + skip; i <= 21; i++){ const d = keyToDate(after); d.setDate(d.getDate() + i); const k = localKey(d), x = festDay(p, k).ev.find(e => e.type === 'fest' || e.type === 'ekadashi' || e.id === 'sankashti');
    if (x) return { k, e: x, i }; }
  return null;
}
/* the next day after a date with anything on it (any kind), within a week: "Pradosh and Masik Shivratri on Tuesday" */
function festThen(p, after){
  for (let i = 1; i <= 7; i++){ const d = keyToDate(after); d.setDate(d.getDate() + i); const k = localKey(d), x = festDay(p, k);
    if (x.n){ const names = [...x.ev.map(e => e.en), ...x.fam.map(f => f.name)]; return `${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]} on ${i < 7 ? festDow(k) : d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}`; } }
  return '';
}
const festWhen = (k, i) => i === 1 ? 'tomorrow' : i < 7 ? festDow(k) : keyToDate(k).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

/* ---------- the opening card ---------- */
function festCardHTML(p, which){
  const off = which === 'e' ? 1 : 0, key = festKey(off), day = festDay(p, key), info = pjDayInfo(key, pjPlace()), d = keyToDate(key);
  const nx = festNext(p, key);
  const prep = which === 'e' ? day.ev.map(e => e.type === 'ekadashi' ? `The fast begins at sunrise, ${info.sunrise}` : e.id === 'sankashti' ? `Fast through the day; moonrise ${info.moonrise}` : '').filter(Boolean)[0] : '';
  return `<div class="festbox"><div class="festtop"><span class="mute">${which === 'e' ? 'Tomorrow' : 'Today'} · ${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' })} · <span lang="mr">${PJ_WDM[d.getDay()]}</span></span><button class="iconbtn" data-act="festclose" aria-label="Close">✕</button></div>
    <ul class="festlist">${day.ev.map(e => festEvHTML(e, key, info, true)).join('')}${day.fam.map(festFamHTML).join('')}</ul>
    ${prep ? `<p class="festline">🔔 ${esc(prep)}</p>` : ''}
    ${which === 'm' ? `<p class="festline mute">Rahu kaal ${info.rahu[0]} – ${info.rahu[1]} · Abhijit ${info.abhijit[0]} – ${info.abhijit[1]}</p>` : ''}
    ${(() => { const th = festThen(p, key); return th ? `<p class="festline mute">📅 Then: ${esc(th)}</p>` : nx ? `<p class="festline mute">Next: ${esc(nx.e.en)}, ${festWhen(nx.k, nx.i + off)}</p>` : ''; })()}
    <div class="row festbtns">${which === 'e' && day.ev.length ? `<button class="btn sm" data-act="festrem" data-key="${key}">🔔 Remind me at 6 AM</button>` : ''}<button class="btn sm" data-act="festcal" data-key="${key}">Open in calendar ›</button><button class="btn pri" data-act="festclose">Close</button></div></div>`;
}
/* called by ptMaybeShow when the app opens; true when it showed the card */
function festMaybeShow(p){
  if (!p || !festOn()) return false;
  const h = new Date().getHours(), which = h < 12 ? 'm' : h >= 17 ? 'e' : ''; if (!which) return false;
  let st = {}; try { st = JSON.parse(store.get(prefKey('festshown')) || '{}'); } catch {}
  const today = festKey(0); if (st[which] === today) return false;
  if (!festDay(p, festKey(which === 'e' ? 1 : 0)).n) return false;
  st[which] = today; store.set(prefKey('festshown'), JSON.stringify(st));
  let dlg = document.getElementById('festdlg'); if (!dlg){ dlg = document.createElement('dialog'); dlg.id = 'festdlg'; dlg.className = 'festdlg'; dlg.setAttribute('aria-label', 'Festival day'); document.body.append(dlg); }
  // drawn into its own box: a toast shown while the card was open lives in the dialog, and must survive the next card
  let box = dlg.querySelector('.festwrap'); if (!box){ box = document.createElement('div'); box.className = 'festwrap'; dlg.prepend(box); }
  box.innerHTML = festCardHTML(p, which); try { dlg.showModal(); } catch { dlg.setAttribute('open', ''); }
  return true;
}
const festClose = () => { const d = document.getElementById('festdlg'); if (d?.open) d.close(); };

/* ---------- the Today card (Practice → Today) ---------- */
function festTodayCard(p){
  if (!p) return '';
  let info; try { info = pjDayInfo(festKey(0), pjPlace()); } catch { return ''; }
  const key = festKey(0), d = keyToDate(key), day = festDay(p, key), tm = festDay(p, festKey(1)), nx = festNext(p, key, tm.ev.length ? 1 : 0);
  const g = S.gcalDays?.[key]; let gl = '';
  if (g){ const now = Date.now(), timed = typeof gcalTimed === 'function' ? gcalTimed(g) : [], up = timed.find(e => e.de > now);
    const evn = g.events.filter(e => !e.stay && !e.bday).length;
    gl = `📅 ${evn ? `${evn} on your calendar${up ? ` · next ${up.kind === 'out' ? 'out ' + gcalT(up.e) : up.kind === 'in' ? 'in ' + gcalT(up.s) : gcalT(up.s)} ${esc(up.title.slice(0, 28))}` : ''}` : 'Nothing on your calendar'}`; }
  return `<section class="card festtoday" aria-label="Today's day">
    <div class="festth"><span class="mute">Today · <span lang="mr">${PJ_WDM[d.getDay()]} · ${esc(pjTithiLong(info))}</span></span><button class="linkbtn" data-act="festcal" data-key="${key}">Calendar ›</button></div>
    ${day.n ? `<ul class="festlist">${day.ev.map(e => festEvHTML(e, key, info, false)).join('')}${day.fam.map(festFamHTML).join('')}</ul>` : `<p class="festnone">No festival today</p>`}
    <p class="festline">☀️ Sunrise ${info.sunrise} · sunset ${info.sunset}</p>
    <p class="festline">⚠️ Rahu kaal ${info.rahu[0]} – ${info.rahu[1]} <span class="mute">· ⭐ Abhijit ${info.abhijit[0]} – ${info.abhijit[1]}</span></p>
    ${tm.n ? `<p class="festline">➡️ Tomorrow: ${[...tm.ev.map(e => esc(e.en)), ...tm.fam.map(f => esc(f.name))].join(', ')}</p>` : ''}
    ${nx ? (() => { const n2 = festNext(p, nx.k); return `<p class="festline mute">Coming up: ${esc(nx.e.en)}, ${festWhen(nx.k, nx.i)}${n2 ? ` · ${esc(n2.e.en)}, ${festWhen(n2.k, nx.i + n2.i)}` : ''}</p>`; })() : ''}
    ${gl ? `<p class="festline">${gl}</p>` : ''}${typeof gcsTodayLine === 'function' ? gcsTodayLine() : ''}</section>`;
}
function festSettingHTML(){ return `<label class="sbcb festset"><input type="checkbox" data-festset="1" ${festOn() ? 'checked' : ''}><span>Festival days come first<span class="mute">On a day with an Ekadashi, Chaturthi, festival or family date, the morning card shows today's and the evening card (after 5 pm) shows tomorrow's</span></span></label>`; }
onAct({
  festclose: async () => festClose(),
  /* tomorrow's days into the phone's own calendar, with an alert at 6 am (the same .ics as Calendar → 🔔) */
  festrem: async b => { const k = b.dataset.key, ev = calEvents(k); if (!ev.length) return;
    saveBlob(new Blob([calIcs(ev.map(x => ({ date: x.date, title: x.en, desc: x.mr, alarms: [360] })))], { type: 'text/calendar' }), `${ev[0].id}-reminder.ics`);
    const s = calRemSet(); ev.forEach(x => s.add(x.date + x.id)); store.set(prefKey('pjrem'), JSON.stringify([...s]));
    toast('Open the file to add it to your phone\'s calendar (alert at 6 AM)', 4500); },
  festcal: async b => { festClose(); const k = b.dataset.key; if (navStyle() === 'classic') S.tab = 'calendar'; else setView('calendar'); S.calDay = k; const d = keyToDate(k); S.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); S.calView = 'month'; render(); scrollTo(0, 0); },
  festdo: async b => { festClose(); const k = b.dataset.k; if (k === 'jap') japStart(!!japCur()); else if (k === 'sit') medStart('silent'); else yogaStart('surya'); },
});
onChange(async e => { const t = e.target; if (!t.dataset?.festset) return false; store.set(prefKey('festcard'), t.checked ? null : '0'); toast(t.checked ? 'Festival days will come first' : 'Festival card off'); return true; });

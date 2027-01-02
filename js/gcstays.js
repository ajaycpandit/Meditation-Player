/* =================== WHO'S STAYING (boarding) and BIRTHDAYS, from Google Calendar ===================
   Two folding sections inside the calendar card (and a one-line summary on the Today card):
   🐾 Staying — every stay that covers the day shown, with its full in and out date and time. A stay is found either as
      · one event running from check-in to check-out (a timed event across days, or an all-day event over 2+ days
        in the calendar you chose for stays), or
      · two events, "<name> check in" and "<name> check out" (also drop-off / pick-up, in / out, arrival / departure),
        paired by name: each check-in goes with the next check-out for the same name.
      The stays are read from 30 days before to 30 days after today, so the other end of a stay is found even when it
      isn't on the day shown. Which calendars: 'Auto' (all of them, by the rules above) or one you pick (pref 'gcstaycal').
   🎂 Birthdays — Google's Birthdays calendar, and events with "birthday"/"bday"/"वाढदिवस" in the title: today and the
      next 14 days. Birthdays leave the chips at the top so they aren't shown twice; so do whole-day stays.
   Nothing is stored: like the day's events, these stay in memory while the app is open. */
const GCS_IN = /\b(check[\s-]*in|checkin|drop[\s-]*off|dropoff|arriv(?:al|es|ing|e))\b|^\s*in\s*[:\-–]|[\s\-–]in\s*$/i;
const GCS_OUT = /\b(check[\s-]*out|checkout|pick[\s-]*up|pickup|depart(?:ure|s|ing)?)\b|^\s*out\s*[:\-–]|[\s\-–]out\s*$/i;
const GCS_STRONG = /check[\s-]*(in|out)|checkin|checkout|^\s*(in|out)\s*[:\-–]|[\s\-–](in|out)\s*$/i;   // words that can only mean a stay
const GCS_BDAY = /\b(birthday|b-?day)\b|वाढदिवस|जन्मदिन/i;
const gcsIsBdayCal = c => /#contacts@|addressbook#|birthday/i.test(c?.id || '') || /birthday/i.test(c?.summary || '');
const gcsIsBday = (e, c) => gcsIsBdayCal(c) || e.eventType === 'birthday' || GCS_BDAY.test(e.summary || '');
/* the name without the check-in/out words and separators: "Max - Check in (2 nights)" → "Max" */
const gcsName = t => String(t || '').replace(/\([^)]*\)/g, ' ').replace(new RegExp(GCS_IN.source, 'gi'), ' ').replace(new RegExp(GCS_OUT.source, 'gi'), ' ').replace(/\b(boarding|board|stay|dog|pup|day\s*care)\b/ig, ' ').replace(/[-–—:|,·/]+/g, ' ').replace(/\s+/g, ' ').trim() || String(t || '').trim();
const gcsKey = n => n.toLowerCase().replace(/[^a-z0-9\u0900-\u097F]+/g, '');
const gcsCal = () => store.get(prefKey('gcstaycal')) || '';
async function gcsLoad(cals){
  if (S.gcs && Date.now() - S.gcs.at < 15 * 6e4) return S.gcs;
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const from = new Date(d0.getTime() - 30 * 864e5), to = new Date(d0.getTime() + 31 * 864e5);
  const pick = gcsCal(), use = cals.filter(c => !pick || c.id === pick || gcsIsBdayCal(c));
  const all = await Promise.all(use.map(c => gcalApi(`/calendars/${encodeURIComponent(c.id)}/events`, { timeMin: from.toISOString(), timeMax: to.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: 250 })
    .then(r => (r.items || []).filter(e => e.status !== 'cancelled').map(e => ({ e, c }))).catch(() => [])));
  const stays = [], singles = [], bdays = [], evs = [];
  for (const { e, c } of all.flat()){
    const title = e.summary || '', allDay = !!e.start?.date;
    const s = allDay ? keyToDate(e.start.date).setHours(0, 0, 0, 0) : new Date(e.start?.dateTime).getTime();
    const en = allDay ? keyToDate(e.end.date).setHours(0, 0, 0, 0) : new Date(e.end?.dateTime).getTime();
    if (gcsIsBday(e, c)){ bdays.push({ name: title.replace(GCS_BDAY, '').replace(/['’]s\b/, '').replace(/[-–:]+/g, ' ').trim() || title, title, at: s, col: c.backgroundColor }); continue; }
    const inW = GCS_IN.test(title), outW = GCS_OUT.test(title);
    const spans = !allDay ? new Date(s).toDateString() !== new Date(en - 1).toDateString() : (en - s) > 864e5 + 36e5;
    // one event for the whole stay: timed across days anywhere; all-day over several days only in a chosen calendar or with a stay-like title
    if (spans && !(inW && !outW) && !(outW && !inW) && (!allDay || pick || /board|stay|dog|pet|kennel/i.test(title + ' ' + (c.summary || '')))){ stays.push({ name: gcsName(title), title, in: s, out: allDay ? en - 864e5 : en, col: c.backgroundColor, allDay, one: true }); continue; }   // an all-day event's end date is the day AFTER it ends (Google), so the check-out day is one earlier
    if (inW === outW){ if (!spans) evs.push({ title, at: s, allDay }); continue; }   // a plain event: only its day is kept, for the dots on the seven-day strip
    singles.push({ kind: inW ? 'in' : 'out', name: gcsName(title), key: gcsKey(gcsName(title)), at: s, col: c.backgroundColor, allDay, strong: GCS_STRONG.test(title) });
  }
  // pair each check-in with the next check-out for the same name
  singles.sort((a, b) => a.at - b.at); const used = new Set();
  for (const x of singles.filter(x => x.kind === 'in')){
    const o = singles.find(y => y.kind === 'out' && !used.has(y) && y.key === x.key && y.at >= x.at); if (o) used.add(o);
    if (!o && !x.strong) continue;   // a lone "drop off" or "arrival" could be anything; a lone "check in" is a stay
    stays.push({ name: x.name, in: x.at, out: o ? o.at : null, col: x.col, inAllDay: x.allDay, outAllDay: o?.allDay });
  }
  for (const o of singles.filter(y => y.kind === 'out' && !used.has(y) && y.strong)) stays.push({ name: o.name, in: null, out: o.at, col: o.col, outAllDay: o.allDay });   // checked in before the window
  S.gcs = { at: Date.now(), stays, evs, bdays: bdays.sort((a, b) => a.at - b.at) };
  return S.gcs;
}
const gcsDT = (ms, allDay) => ms == null ? '' : new Date(ms).toLocaleString(undefined, allDay ? { weekday: 'short', day: 'numeric', month: 'short' } : { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
/* the stays on a day: in before the day ends, and out after it starts (or not known yet, if in within 30 days) */
function gcsOn(key){
  if (!S.gcs) return [];
  const d0 = gcalKeyD(key).getTime(), d1 = d0 + 864e5;
  return S.gcs.stays.filter(s => (s.in == null || s.in < d1) && (s.out == null ? s.in >= d0 - 14 * 864e5 : s.out > d0 || (s.out >= d0 && s.out < d1)))
    .map(s => ({ ...s, inToday: s.in != null && s.in >= d0 && s.in < d1, outToday: s.out != null && s.out >= d0 && s.out < d1 }))
    .sort((a, b) => (a.out ?? 9e15) - (b.out ?? 9e15));
}
const gcsNight = (s, key) => { if (s.in == null || s.out == null) return ''; const day = x => { const d = new Date(x); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const n = Math.round((day(s.out) - day(s.in)) / 864e5), k = Math.round((gcalKeyD(key).getTime() - day(s.in)) / 864e5) + 1; return n ? `night ${Math.min(Math.max(k, 1), n)} of ${n}` : 'same day'; };
/* is this day's event part of a stay (its check-in, check-out, or the stay itself)? — those show in 🐾 Staying, not in 📅 Events */
function gcsIsStayEv(e, t0){
  if (e.kind === 'in' || e.kind === 'out' || e.kind === 'stay') return true;
  if (!S.gcs) return false; const k = gcsKey(gcsName(e.title));
  return S.gcs.stays.some(x => gcsKey(x.name) === k && (x.in === e.s || x.out === e.s || (x.one && x.in <= t0 && x.out >= t0)));
}
function gcsStayHTML(key){
  if (!S.gcs) return '';
  const st = gcsOn(key), d0 = gcalKeyD(key).getTime(), op = store.get(prefKey('gcsopen_stay')) !== '0';
  const ins = st.filter(s => s.inToday), outs = st.filter(s => s.outToday && !s.inToday), stay = st.filter(s => !s.inToday && !s.outToday);
  const when = (ms, ad) => esc(gcsDT(ms, ad));
  const row = s => `<li class="gcs-row${s.outToday ? ' out' : ''}" style="--c:${esc(s.col || 'var(--gold)')}"><b>${esc(s.name)}</b>
      <span class="gcs-when"><span>In ${s.in == null ? '<i>before ' + esc(gcsDT(d0 - 30 * 864e5, true)) + '</i>' : when(s.in, s.inAllDay || s.allDay)}</span><span>Out ${s.out == null ? '<i>not on the calendar yet</i>' : when(s.out, s.outAllDay || s.allDay)}</span></span>
      ${gcsNight(s, key) ? `<small>${gcsNight(s, key)}</small>` : ''}${typeof gcsCkHTML === 'function' ? gcsCkHTML(s, key) : ''}</li>`;
  const grp = (t, list, cls) => list.length ? `<h4 class="gcs-h ${cls}">${t} · ${list.length}</h4><ul class="gcs-list">${list.map(row).join('')}</ul>` : '';
  const cals = S.gcalCals || [];
  const src = `<label class="gcs-src mute">Stays from <select data-gcstaycal><option value="">Auto (all calendars)</option>${cals.filter(c => !gcsIsBdayCal(c)).map(c => `<option value="${esc(c.id)}" ${gcsCal() === c.id ? 'selected' : ''}>${esc(c.summaryOverride || c.summary || c.id)}</option>`).join('')}</select></label>`;
  return `<details class="gcsec" data-gcs="stay" ${op ? 'open' : ''}><summary><b>🐾 Staying</b> <span class="mute">${st.length ? `${st.length} here${ins.length ? ` · ${ins.length} in` : ''}${outs.length ? ` · ${outs.length} out` : ''}` : 'nobody'}</span></summary>
      ${st.length ? grp('Checking in', ins, 'in') + grp('Checking out', outs, 'out') + grp('Staying', stay, 'stay') : `<p class="mute cxsmall">No stays on this day. Stays are events running from check-in to check-out, or pairs named like "Max check in" / "Max check out".</p>`}${src}</details>${typeof gcsWeekHTML === 'function' ? gcsWeekHTML(key) : ''}`;
}
function gcsBdayHTML(key){
  if (!S.gcs) return '';
  const d0 = gcalKeyD(key).getTime(), bd = S.gcs.bdays.filter(b => b.at >= d0 && b.at < d0 + 15 * 864e5);
  const rows = bd.map(b => { const n = Math.round((new Date(b.at).setHours(0, 0, 0, 0) - d0) / 864e5);
    return `<li class="gcs-row" style="--c:${esc(b.col || '#f4a3c0')}"><b>${esc(b.name)}</b> <span class="mute">${n === 0 ? '🎉 today' : n === 1 ? 'tomorrow' : esc(new Date(b.at).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</span></li>`; }).join('');
  return `<details class="gcsec" data-gcs="bday" ${store.get(prefKey('gcsopen_bday')) === '1' ? 'open' : ''}><summary><b>🎂 Birthdays</b> <span class="mute">${bd.length ? (bd.some(b => new Date(b.at).setHours(0, 0, 0, 0) === d0) ? 'today! · ' : '') + bd.length + ' in the next 2 weeks' : 'none in the next 2 weeks'}</span></summary>
      ${bd.length ? `<ul class="gcs-list">${rows}</ul>` : `<p class="mute cxsmall">Birthdays come from Google's Birthdays calendar (turn it on in Google Calendar), or events with "birthday" in the title.</p>`}</details>`;
}
/* one line for the Today card on the Today tab */
function gcsTodayLine(){
  if (!S.gcs) return ''; const k = localKey(new Date()), st = gcsOn(k), ins = st.filter(s => s.inToday).length, outs = st.filter(s => s.outToday).length;
  const d0 = gcalKeyD(k).getTime(), bt = S.gcs.bdays.filter(b => new Date(b.at).setHours(0, 0, 0, 0) === d0);
  return (st.length ? `<p class="festline">🐾 ${st.length} staying${ins ? ` · ${ins} in today` : ''}${outs ? ` · ${outs} out today` : ''}</p>` : '') + (bt.length ? `<p class="festline">🎂 ${bt.map(b => esc(b.name)).join(', ')}</p>` : '');
}
document.addEventListener('toggle', e => { const k = e.target?.dataset?.gcs; if (k) { const shut = k === 'bday' || k === 'week'; store.set(prefKey('gcsopen_' + k), e.target.open ? (shut ? '1' : null) : (shut ? null : '0')); } }, true);
onChange(async e => { if (!e.target.matches?.('[data-gcstaycal]')) return false; store.set(prefKey('gcstaycal'), e.target.value || null); S.gcs = null; const k = gcalShown(); if (S.gcalDays) delete S.gcalDays[k]; await gcalRefresh(); return true; });

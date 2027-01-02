/* =================== CALENDAR CARD: DAY AT A GLANCE, CHECKLIST, WEEK BOARD, SEVEN-DAY STRIP ===================
   Four additions to the calendar Today card (gcal.js), all from the stays and events gcstays.js already reads:
   A · gcsGlanceHTML — four counts (here / in / out / events), the next thing coming up with a countdown, then the rest of the day.
   B · gcsCkHTML     — a tick box on each check-in and check-out of the day: tap when the dog arrives or is picked up.
                       Kept on this phone only (store 'fp_gcsck', 14 days). An unticked time that has passed shows "due 9:00 AM",
                       and a reminder appears once (a toast, and a notification if notifications are already allowed) while the app is open.
   C · gcsWeekHTML   — folding "Week board": a bar per dog over the 7 days from the day shown, and the dogs per night underneath.
   D · gcsStripHTML  — seven tappable days in place of the ‹ › arrows, with dots: check-in, check-out, event, festival, birthday.
   Nothing here is sent anywhere; like the rest of the calendar, events stay in memory while the app is open. */
const gcsDay0 = ms => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime(); };
/* a colour per dog on the week board (by its place in the list, so up to 10 never repeat), as every stay often comes from one calendar colour */
const GCS_PAL = ['#7F77DD', '#D85A30', '#1D9E75', '#378ADD', '#D4537E', '#BA7517', '#639922', '#8E5BD6', '#2A9DB5', '#C0443A'];
const gcsIn = n => { const m = Math.round(n / 6e4); return m < 1 ? 'now' : m < 60 ? `in ${m} min` : `in ${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`; };

/* ---- A · day at a glance ---- */
/* the day's moments in time order: check-ins and check-outs with a time, and timed events */
function gcsMoments(g){
  const key = g.day, st = typeof gcsOn === 'function' ? gcsOn(key) : [], out = [];
  for (const s of st){
    if (s.inToday && !(s.inAllDay || s.allDay)) out.push({ at: s.in, txt: `${s.name} checks in`, short: `${s.name} in`, kind: 'in', s });
    if (s.outToday && !(s.outAllDay || s.allDay)) out.push({ at: s.out, txt: `${s.name} checks out`, short: `${s.name} out`, kind: 'out', s });
  }
  for (const e of g.events) if (!e.stay && !e.bday && !e.allDay && e.kind === '') out.push({ at: e.s, txt: e.title, short: e.title, kind: 'ev' });
  return out.sort((a, b) => a.at - b.at);
}
function gcsGlanceHTML(g, now){
  const key = g.day, st = typeof gcsOn === 'function' && S.gcs ? gcsOn(key) : [], evN = g.events.filter(e => !e.stay && !e.bday).length;
  const ins = st.filter(s => s.inToday).length, outs = st.filter(s => s.outToday).length;
  const tile = (n, t) => `<div class="gcg-t"><b>${n}</b><span>${t}</span></div>`;
  const d0 = gcalKeyD(key).getTime(), isToday = now >= d0 && now < d0 + 864e5, past = now >= d0 + 864e5;
  const m = gcsMoments(g), todo = past ? [] : isToday ? m.filter(x => x.at >= now - 5 * 6e4) : m, nx = todo[0];
  const next = nx ? `<div class="gcg-next"><span class="gcg-ic" aria-hidden="true">${nx.kind === 'in' ? '↓' : nx.kind === 'out' ? '↑' : '🕑'}</span><div><b>${esc(nx.txt)}</b><span class="mute">${gcalT(nx.at)}${isToday ? ' · ' + gcsIn(nx.at - now) : ''}</span></div><span class="gcg-pill">${isToday ? 'Next' : 'First'}</span></div>` : '';
  const rest = todo.slice(1, 5).map(x => `${esc(x.short)} ${gcalT(x.at)}`), more = todo.length > 5 ? ` · +${todo.length - 5} more` : '';
  const then = rest.length ? `<p class="gcg-then mute">Then ${rest.join(' · ')}${more}</p>` : nx ? '' : `<p class="gcg-then mute">${past ? 'This day is over.' : isToday ? 'Nothing else with a time today.' : 'Nothing with a time on this day.'}</p>`;
  return `<div class="gcg"><div class="gcg-tiles">${tile(st.length, 'here')}${tile(ins, 'in')}${tile(outs, 'out')}${tile(evN, evN === 1 ? 'event' : 'events')}</div>${next}${then}</div>`;
}

/* ---- B · arrival and pick-up checklist ---- */
const gcsCkAll = () => { try { return JSON.parse(store.get('fp_gcsck') || '{}'); } catch { return {}; } };
const gcsCkId = (key, kind, name) => `${key}|${kind}|${gcsKey(name)}`;
function gcsCkSave(all){ const cut = Date.now() - 14 * 864e5; for (const [k, v] of Object.entries(all)) if (v < cut) delete all[k]; store.set('fp_gcsck', JSON.stringify(all)); }
function gcsCkHTML(s, key){
  if (!s.inToday && !s.outToday) return '';
  const all = gcsCkAll(), now = Date.now(), box = (kind, at, ad) => {
    const id = gcsCkId(key, kind, s.name), done = all[id], late = !done && !ad && at < now;
    const lbl = kind === 'in' ? (done ? 'Arrived' : 'Arrives') : (done ? 'Picked up' : 'Pick-up');
    return `<button class="gcck${done ? ' done' : ''}" data-act="gcsck" data-id="${esc(id)}" aria-pressed="${done ? 'true' : 'false'}"><span class="gcck-bx" aria-hidden="true">${done ? '✓' : ''}</span><span>${lbl}</span>${done ? `<span class="mute">${gcalT(done)}</span>` : late ? `<span class="gclate">due ${gcalT(at)}</span>` : ad ? '' : `<span class="mute">${gcalT(at)}</span>`}</button>`;
  };
  return `<div class="gcck-row">${s.inToday ? box('in', s.in, s.inAllDay || s.allDay) : ''}${s.outToday ? box('out', s.out, s.outAllDay || s.allDay) : ''}</div>`;
}
/* reminders while the app is open: once per check-in or pick-up that passes unticked (up to 3 hours late), and a redraw at the next due time */
function gcsNag(){
  if (!S.gcs || typeof gcsOn !== 'function') return;
  const key = localKey(new Date()), now = Date.now(), all = gcsCkAll(); S.gcsNagged ||= {}; let soon = Infinity;
  for (const s of gcsOn(key)) for (const [kind, at, ad] of [['in', s.inToday && s.in, s.inAllDay || s.allDay], ['out', s.outToday && s.out, s.outAllDay || s.allDay]]){
    if (!at || ad) continue; const id = gcsCkId(key, kind, s.name); if (all[id]) continue;
    if (at > now){ soon = Math.min(soon, at); continue; }
    if (now - at > 3 * 36e5 || S.gcsNagged[id]) continue;
    S.gcsNagged[id] = 1; const msg = kind === 'out' ? `${s.name}'s pick-up was due ${gcalT(at)}, not ticked yet` : `${s.name} was due to arrive ${gcalT(at)}, not ticked yet`;
    toast(msg);
    try { if (window.Notification?.permission === 'granted') navigator.serviceWorker?.ready.then(r => r.showNotification('Stays', { body: msg, tag: id, icon: 'icons/icon-192.png' })).catch(() => {}); } catch {}
  }
  clearTimeout(S.gcsNagT); if (soon < Infinity && soon - now < 864e5) S.gcsNagT = setTimeout(() => { gcsNag(); if (document.querySelector('[data-gcal]')) render(); }, soon - now + 2000);
}

/* ---- C · week board ---- */
function gcsWeekHTML(key){
  if (!S.gcs) return '';
  const d0 = gcalKeyD(key).getTime(), d7 = d0 + 7 * 864e5, span = 7 * 864e5, today = gcsDay0(Date.now());
  const list = S.gcs.stays.filter(s => (s.in == null || s.in < d7) && (s.out == null ? (s.in ?? 0) >= d0 - 14 * 864e5 : s.out >= d0)).sort((a, b) => (a.in ?? 0) - (b.in ?? 0));
  const days = [...Array(7)].map((_, i) => { const d = new Date(d0); d.setDate(d.getDate() + i); return d.getTime(); });
  const night = t => list.filter(s => (s.in == null || gcsDay0(s.in) <= t) && (s.out == null || gcsDay0(s.out) > t)).length;
  const pct = x => Math.max(0, Math.min(100, (x - d0) / span * 100));
  const head = days.map(t => `<span class="${t === today ? 'on' : ''}">${new Date(t).toLocaleDateString(undefined, { weekday: 'short' })}<br>${new Date(t).getDate()}</span>`).join('');
  const rows = list.map((s, i) => { const a = s.in == null ? 0 : pct(s.allDay || s.inAllDay ? gcsDay0(s.in) + 12 * 36e5 : s.in), b = s.out == null ? 100 : pct(s.allDay || s.outAllDay ? gcsDay0(s.out) + 12 * 36e5 : s.out);
    const tip = `${s.name}: in ${s.in == null ? 'earlier' : gcsDT(s.in, s.inAllDay || s.allDay)}, out ${s.out == null ? 'not on the calendar yet' : gcsDT(s.out, s.outAllDay || s.allDay)}`;
    return `<span class="gcw-n">${esc(s.name)}</span><span class="gcw-lane" title="${esc(tip)}"><i class="gcw-bar${s.in == null || s.in < d0 ? ' cut-l' : ''}${s.out == null || s.out > d7 ? ' cut-r' : ''}" style="--c:${GCS_PAL[i % GCS_PAL.length]};left:${a}%;width:${Math.max(b - a, 2)}%"></i></span>`; }).join('');
  const nights = days.map(t => `<span>${night(t)}</span>`).join('');
  return `<details class="gcsec" data-gcs="week" ${store.get(prefKey('gcsopen_week')) === '1' ? 'open' : ''}><summary><b>🗓 Week board</b> <span class="mute">${list.length ? `${list.length} dog${list.length === 1 ? '' : 's'} over 7 days` : 'no stays this week'}</span></summary>
    ${list.length ? `<div class="gcw"><span></span><div class="gcw-days">${head}</div>${rows}<span class="gcw-n mute">nights</span><div class="gcw-days gcw-cnt">${nights}</div></div><p class="mute cxsmall">Each bar runs from check-in to check-out; a faded end carries on past the week or starts before it. Tap and hold a bar for its dates.</p>` : `<p class="mute cxsmall">No stays in the 7 days from this day.</p>`}</details>`;
}

/* ---- D · seven-day strip ---- */
const GCS_DOT = { in: '#378ADD', out: '#D85A30', ev: '#BA7517', fest: '#639922', bday: '#D4537E' };
function gcsStripHTML(shownKey){
  const off = S.gcalOff || 0, base = Math.floor(off / 7) * 7, today = gcsDay0(Date.now()), p = typeof curProfile === 'function' ? curProfile() : null;
  const cells = [...Array(7)].map((_, i) => {
    const o = base + i, d = new Date(today); d.setDate(d.getDate() + o); const t = d.getTime(), k = localKey(d), t1 = t + 864e5, dots = [];
    if (S.gcs){
      if (S.gcs.stays.some(s => s.in != null && s.in >= t && s.in < t1)) dots.push('in');
      if (S.gcs.stays.some(s => s.out != null && s.out >= t && s.out < t1)) dots.push('out');
      if (S.gcs.evs?.some(e => e.at >= t && e.at < t1)) dots.push('ev');
      if (S.gcs.bdays.some(b => gcsDay0(b.at) === t)) dots.push('bday');
    }
    try { if (p && typeof festDay === 'function' && festDay(p, k).n) dots.splice(dots.indexOf('bday') < 0 ? dots.length : dots.indexOf('bday'), 0, 'fest'); } catch {}
    const lab = d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' }) + (dots.length ? ': ' + dots.map(x => ({ in: 'check-in', out: 'check-out', ev: 'event', fest: 'festival', bday: 'birthday' })[x]).join(', ') : '');
    return `<button class="gcst-d${k === shownKey ? ' on' : ''}${t === today ? ' today' : ''}" data-act="gcalgo" data-o="${o}" aria-label="${esc(lab)}" ${k === shownKey ? 'aria-current="date"' : ''}>${d.toLocaleDateString(undefined, { weekday: 'short' })}<b>${d.getDate()}</b><span class="gcst-dots">${dots.map(x => `<i style="--c:${GCS_DOT[x]}"></i>`).join('')}</span></button>`;
  }).join('');
  return `<div class="gcst"><button class="btn sm gcst-w" data-act="gcalgo" data-o="${base - 7}" aria-label="Previous week">‹</button><div class="gcst-days" role="group" aria-label="Choose the day">${cells}</div><button class="btn sm gcst-w" data-act="gcalgo" data-o="${base + 7}" aria-label="Next week">›</button></div>
    <div class="gcst-lg mute">${Object.entries({ in: 'check-in', out: 'check-out', ev: 'event', fest: 'festival', bday: 'birthday' }).map(([k, t]) => `<span><i style="--c:${GCS_DOT[k]}"></i>${t}</span>`).join('')}</div>`;
}

onAct({
  gcsck: async b => { const all = gcsCkAll(), id = b.dataset.id; if (all[id]) delete all[id]; else all[id] = Date.now(); gcsCkSave(all); render(); },
  gcalgo: async b => { S.gcalOff = Number(b.dataset.o) || 0; S.gcalErr = ''; render();
    if (!S.gcalDays?.[gcalShown()] && !S.gcalBusy) await gcalRefresh(); },
});

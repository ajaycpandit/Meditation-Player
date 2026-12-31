/* ---------- Today's schedule from Google Calendar ----------
   Read-only. Asked for only when you tap Connect, with its own permission (calendar.readonly), separate from the
   Drive sign-in. Every calendar in your Google Calendar list is read — your own, shared ones, and subscribed ones
   (add an iCloud or other calendar to Google with "Other calendars → From URL" and it shows up here too).
   Events are kept in memory only: never written to Drive, the device or anywhere else. Per profile: 'gcalon'. */
const GCAL_SCOPE = 'https://www.googleapis.com/auth/calendar.readonly', GCAL_API = 'https://www.googleapis.com/calendar/v3';
let gcalTokClient = null; S.gcal ||= null;   // { day, events: [...], free: [...], at } — in memory only
const gcalOn = () => !!store.get(prefKey('gcalon'));
const gcalTokOk = () => S.gcalTok && S.gcalTok.exp > Date.now() + 30e3 && S.gcalTok.prof === prefKey('');
function gcalToken(prompt = ''){
  return new Promise((res, rej) => {
    try {
      const tm = setTimeout(() => rej(new Error('Google didn\'t finish the sign-in.')), 120000);   // a blocked or closed Google window never answers: don't wait forever
      const done = f => (...x) => { clearTimeout(tm); f(...x); };
      res = done(res); rej = done(rej);
      gcalTokClient ||= google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: GCAL_SCOPE, callback: () => {}, error_callback: () => {} });
      gcalTokClient.callback = r => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, GCAL_SCOPE)) return rej(new Error(r.error === 'access_denied' || !r.error ? 'Calendar access wasn\'t allowed.' : 'Calendar sign-in failed (' + r.error + ').'));
        S.gcalTok = { t: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000, prof: prefKey('') }; res(S.gcalTok.t);
      };
      gcalTokClient.error_callback = e => rej(new Error(e?.type === 'popup_closed' ? 'The sign-in window was closed.' : 'Calendar sign-in didn\'t open (' + (e?.type || 'error') + ').'));
      gcalTokClient.requestAccessToken({ prompt });
    } catch { rej(new Error('Google sign-in isn\'t ready yet — try again in a moment.')); }
  });
}
async function gcalApi(path, params = {}){
  const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 20000); let r;
  try { r = await fetch(GCAL_API + path + '?' + new URLSearchParams(params), { headers: { Authorization: 'Bearer ' + S.gcalTok.t }, signal: ac.signal }); }
  catch (e){ throw new Error(e.name === 'AbortError' ? 'Google Calendar didn\'t answer in time — check the connection and try again.' : 'Couldn\'t reach Google Calendar (' + e.message + ').'); }
  finally { clearTimeout(tm); }
  if (r.status === 401){ S.gcalTok = null; throw Object.assign(new Error('The calendar sign-in has expired — tap Refresh.'), { status: 401 }); }
  if (!r.ok){ let m = ''; try { m = (await r.json()).error?.message || ''; } catch {}
    throw new Error(r.status === 403 && /has not been used|disabled|not enabled/i.test(m) ? 'The Google Calendar API isn\'t switched on for this app\'s Google project yet (see the note below).' : `Google Calendar answered ${r.status}${m ? ': ' + m.slice(0, 140) : ''}`); }
  return r.json();
}
/* today's events from every calendar in your list, plus the free gaps between 6 am and 10 pm */
async function gcalLoad(){
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const d1 = new Date(d0); d1.setDate(d1.getDate() + 1);
  S.gcalStep = 'Reading your calendar list'; gcalPaint();
  const list = (await gcalApi('/users/me/calendarList', { minAccessRole: 'freeBusyReader', maxResults: 100 })).items || [];
  const cals = list.filter(c => c.selected !== false && !c.hidden); S.gcalStep = `Reading today's events from ${cals.length} calendar${cals.length === 1 ? '' : 's'}`; gcalPaint();
  const all = await Promise.all(cals.map(c => gcalApi(`/calendars/${encodeURIComponent(c.id)}/events`, { timeMin: d0.toISOString(), timeMax: d1.toISOString(), singleEvents: 'true', orderBy: 'startTime', maxResults: 100 })
    .then(r => (r.items || []).filter(e => e.status !== 'cancelled').map(e => ({ title: e.summary || '(busy)', cal: c.summaryOverride || c.summary || '', col: c.backgroundColor || '#8f98ef',
      allDay: !!e.start?.date, s: e.start?.dateTime ? new Date(e.start.dateTime).getTime() : d0.getTime(), e: e.end?.dateTime ? new Date(e.end.dateTime).getTime() : d1.getTime(), where: e.location || '' })))
    .catch(() => [])));
  const events = all.flat().sort((a, b) => (b.allDay - a.allDay) || a.s - b.s);
  S.gcal = { day: localKey(d0), events, free: gcalFree(events, d0), at: Date.now(), cals: cals.length };
}
function gcalFree(events, d0){
  const from = new Date(d0).setHours(6, 0, 0, 0), to = new Date(d0).setHours(22, 0, 0, 0), now = Date.now();
  const busy = events.filter(e => !e.allDay).map(e => [Math.max(e.s, from), Math.min(e.e, to)]).filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
  const out = []; let t = Math.max(from, now - (now % 300000));
  for (const [a, b] of busy){ if (a - t >= 15 * 6e4) out.push([t, a]); t = Math.max(t, b); }
  if (to - t >= 15 * 6e4) out.push([t, to]);
  return out.filter(([a, b]) => b > now);
}
const gcalT = ms => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
function gcalCard(){
  const on = gcalOn(), g = S.gcal, open = store.get(prefKey('gcalopen')) !== '0', today = localKey(new Date());
  // load by itself once per day and sign-in; after a failure or Cancel only a tap retries
  // (it used to retry on every redraw, which cleared the error and could spin on "Loading" for ever)
  if (on && (!g || g.day !== today) && gcalTokOk() && !S.gcalBusy && !S.gcalErr && S.gcalAuto !== today + S.gcalTok.t){ S.gcalAuto = today + S.gcalTok.t; gcalRefresh(); }
  let body;
  if (!on) body = `<p class="mute cxsmall">See today's events from your Google Calendar here, with the free time between them. Read-only: the app never changes your calendar, and events stay on this phone only for as long as the app is open.</p>
    <p><button class="btn sm pri" data-act="gcalconnect">Connect Google Calendar</button></p>
    <p class="mute cxsmall">iPhone or subscription calendars: add them to Google Calendar first (on a computer: Other calendars ＋ → From URL), and they'll show here too.</p>`;
  else if (S.gcalErr) body = `<p class="cxsmall">${esc(S.gcalErr)}</p><p><button class="btn sm" data-act="gcalrefresh">↻ Refresh</button> <button class="btn sm" data-act="gcaloff">Disconnect</button></p>
    <details class="gchelp" ${/API isn|finish the sign-in/.test(S.gcalErr) ? 'open' : ''}><summary class="cxsmall">What to check</summary><ol class="cxsmall">
      <li><b>Calendar API switched on:</b> Google Cloud Console → the project this app signs in with → APIs &amp; Services → Library → <b>Google Calendar API</b> → Enable.</li>
      <li><b>Allowed for your account:</b> APIs &amp; Services → OAuth consent screen (Google Auth Platform → Audience). If it says <i>Testing</i>, add your Google address under <b>Test users</b>.</li>
      <li><b>The permission listed:</b> Data access → Add or remove scopes → tick <b>…/auth/calendar.readonly</b> → Save.</li>
      <li><b>On the Google page:</b> if it says "Google hasn't verified this app", tap <b>Advanced</b> → <b>Go to … (unsafe)</b>, then allow calendar access.</li></ol></details>`;
  else if (!g || g.day !== today) body = S.gcalBusy ? `<p class="mute cxsmall gcwait" aria-live="polite">${esc(S.gcalStep || 'Loading today')}…</p><p><button class="btn sm" data-act="gcalcancel">Cancel</button> <button class="btn sm" data-act="gcalretry">↻ Try again</button></p>` : `<p class="mute cxsmall">Tap Refresh to load today's events (Google asks again about once an hour).</p><p><button class="btn sm" data-act="gcalrefresh">↻ Refresh</button></p>`;
  else {
    const now = Date.now(), ev = g.events;
    const rows = ev.map(e => { const past = !e.allDay && e.e < now, cur = !e.allDay && e.s <= now && e.e > now;
      return `<li class="gcev${past ? ' past' : ''}${cur ? ' now' : ''}"><i style="background:${esc(e.col)}" aria-hidden="true"></i><span class="gct">${e.allDay ? 'All day' : `${gcalT(e.s)}–${gcalT(e.e)}`}</span><span class="t"><b>${esc(e.title)}</b>${cur ? ' <span class="gcnow">now</span>' : ''}<span class="mute">${esc(e.cal)}${e.where ? ' · ' + esc(e.where) : ''}</span></span></li>`; }).join('');
    const free = g.free.slice(0, 4).map(([a, b]) => { const m = Math.round((b - a) / 6e4); return `<li><span class="gct">${a <= now ? 'Now' : gcalT(a)}–${gcalT(b)}</span><span class="t">${m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : m + ' min'} free${a <= now + 6e4 ? ' · a good moment to practise' : ''}</span></li>`; }).join('');
    body = `${ev.length ? gcalTimeline(g, now) : `<p class="mute cxsmall">Nothing on your calendars today.</p>`}
      <p class="mute cxsmall gcfoot">${g.cals} calendar${g.cals === 1 ? '' : 's'} · updated ${gcalT(g.at)} · <button class="linkbtn" data-act="gcalrefresh">refresh</button> · <button class="linkbtn" data-act="gcaloff">disconnect</button></p>`;
  }
  const n = g && g.day === today ? g.events.length : null, nextE = g?.events.find(e => !e.allDay && e.e > Date.now());
  const sum = !on ? 'connect' : n == null ? '' : n ? `${n} event${n === 1 ? '' : 's'}` : 'nothing planned';
  return `<details class="card gcal" ${open ? 'open' : ''} data-gcal><summary><b>📅 Today's schedule</b><span class="mute">${esc(sum)}</span>${gcalPeek(on, g, today)}</summary>${body}</details>`;
}
/* Opened: today as an hour-by-hour timeline. Events are blocks at their times (side by side when they overlap), a line
   marks now, free gaps of 15 min or more are marked, and the one you're in offers the Right now pick. All-day items sit on top. */
function gcalTimeline(g, now){
  const timed = g.events.filter(e => !e.allDay), allDay = g.events.filter(e => e.allDay);
  const d0 = new Date(); d0.setHours(0, 0, 0, 0); const h = x => (x - d0) / 36e5;
  const lo = Math.max(0, Math.floor(Math.min(h(now) - 0.5, ...timed.map(e => h(e.s))))), hi = Math.min(24, Math.max(lo + 5, Math.ceil(Math.max(h(now) + 1.5, ...timed.map(e => h(e.e))))));
  const PX = 52, y = x => ((h(x) - lo) * PX).toFixed(1), H = (hi - lo) * PX;
  const lanes = []; const placed = timed.map(e => { let l = lanes.findIndex(end => end <= e.s); if (l < 0){ l = lanes.length; lanes.push(0); } lanes[l] = e.e; return { e, l }; });
  const ln = Math.max(1, lanes.length);
  const lab = k => { const hh = k % 24; return hh === 0 ? '12 am' : hh === 12 ? '12 pm' : hh < 12 ? hh + (k === lo ? ' am' : '') : (hh - 12) + (k === lo || hh === 13 && lo < 12 ? ' pm' : ''); };
  const hours = Array.from({ length: hi - lo + 1 }, (_, i) => `<span class="gch" style="top:${i * PX}px">${lab(lo + i)}</span>`).join('');
  const evs = placed.map(({ e, l }) => { const past = e.e < now, cur = e.s <= now && e.e > now, top = Math.max(0, y(e.s)), ht = Math.max(22, y(Math.min(e.e, d0.getTime() + hi * 36e5)) - top - 2);
    return `<div class="gctl-ev${past ? ' past' : ''}${cur ? ' now' : ''}" style="top:${top}px;height:${ht}px;left:calc(3.1rem + (100% - 3.3rem) * ${l / ln});width:calc((100% - 3.3rem) / ${ln} - 3px);--c:${esc(e.col || 'var(--gold)')}">
      <b>${esc(e.title)}</b>${ht > 34 ? `<small>${gcalT(e.s)}–${gcalT(e.e)}${e.where ? ' · ' + esc(e.where) : ''}</small>` : ''}</div>`; }).join('');
  const fr = g.free.filter(([a, b]) => b > now && b - Math.max(a, now) >= 15 * 6e4 && h(a) < hi).map(([a, b]) => { const s0 = Math.max(a, now), m = Math.round((b - s0) / 6e4), top = y(s0), ht = Math.max(24, y(Math.min(b, d0.getTime() + hi * 36e5)) - top - 2);
    return `<div class="gctl-free" style="top:${top}px;height:${ht}px"><span>Free ${m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}` : m + ' min'}</span>${a <= now ? `<button class="btn sm pri" data-act="rnplay">▶ Practise now</button>` : ''}</div>`; }).join('');
  const nowY = h(now) >= lo && h(now) <= hi ? `<div class="gctl-now" style="top:${y(now)}px" aria-hidden="true"></div>` : '';
  return `${allDay.length ? `<div class="gcad">${allDay.map(e => `<span style="--c:${esc(e.col || 'var(--gold)')}">${esc(e.title)}</span>`).join('')}</div>` : ''}
    <div class="gctl" style="height:${H}px" role="list" aria-label="Today, hour by hour">${hours}${fr}${evs}${nowY}</div>
    <ul class="vh">${timed.map(e => `<li>${gcalT(e.s)} to ${gcalT(e.e)}: ${esc(e.title)}</li>`).join('')}</ul>`;
}
/* What the folded card shows: the next event and how soon, free time now or next, and a strip of the day's busy times */
function gcalPeek(on, g, today){
  let inner;
  if (!on) inner = `<span class="gcpl mute">Connect Google Calendar to see your day here</span>`;
  else if (S.gcalErr) inner = `<span class="gcpl">Couldn't load today · open to see why</span>`;
  else if (!g || g.day !== today) inner = `<span class="gcpl mute">${S.gcalBusy ? 'Loading today…' : 'Open and tap Refresh to load today'}</span>`;
  else {
    const now = Date.now(), timed = g.events.filter(e => !e.allDay), allDay = g.events.filter(e => e.allDay);
    const cur = timed.find(e => e.s <= now && e.e > now), nx = timed.find(e => e.s > now);
    const mins = t => { const m = Math.round((t - now) / 6e4); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`; };
    const line1 = cur ? `<b>Now</b> · ${esc(cur.title)} <span class="mute">until ${gcalT(cur.e)}</span>${nx ? `<span class="mute"> · then ${gcalT(nx.s)} ${esc(nx.title.slice(0, 24))}</span>` : ''}`
      : nx ? `<b>Next ${gcalT(nx.s)}</b> · ${esc(nx.title)} <span class="mute">(in ${mins(nx.s)})</span>`
      : timed.length ? `<span class="mute">Nothing else on today</span>` : `<span class="mute">No timed events today</span>`;
    const fr = g.free.find(([a, b]) => a <= now && b > now), fn = g.free.find(([a]) => a > now);
    const line2 = fr ? `Free now until ${gcalT(fr[1])} <span class="mute">(${mins(fr[1])}${fr[1] - now >= 20 * 6e4 ? ' · time for a practice' : ''})</span>`
      : fn ? `<span class="mute">Next free ${gcalT(fn[0])}–${gcalT(fn[1])}</span>` : '';
    const ad = allDay.length ? `<span class="mute"> · all day: ${esc(allDay.map(e => e.title).join(', ').slice(0, 40))}</span>` : '';
    // the strip: 6 am to 10 pm, stretched to fit earlier or later events
    const d0 = new Date(); d0.setHours(0, 0, 0, 0); const h = x => (x - d0) / 36e5;
    const lo = Math.min(6, ...timed.map(e => Math.floor(h(e.s)))), hi = Math.max(22, ...timed.map(e => Math.ceil(h(e.e)))), span = Math.max(1, hi - lo);
    const pc = x => Math.max(0, Math.min(100, (h(x) - lo) / span * 100)).toFixed(1);
    const strip = timed.length ? `<span class="gcstrip" aria-hidden="true">${timed.map(e => `<i style="left:${pc(e.s)}%;width:${Math.max(1.2, pc(e.e) - pc(e.s)).toFixed(1)}%;background:${esc(e.col || 'var(--gold)')}"></i>`).join('')}<s style="left:${pc(now)}%"></s></span><span class="gcsl mute" aria-hidden="true"><span>${lo % 12 || 12}${lo < 12 ? ' am' : ' pm'}</span><span>${hi % 12 || 12}${hi < 12 || hi === 24 ? ' am' : ' pm'}</span></span>` : '';
    inner = `<span class="gcpl">${line1}${ad}</span>${line2 ? `<span class="gcpl">${line2}</span>` : ''}${strip}`;
  }
  return `<span class="gcpeek">${inner}</span>`;
}
function gcalPaint(){ const c = document.querySelector('[data-gcal] .gcwait'); if (c) c.textContent = (S.gcalStep || 'Loading') + '…'; }
async function gcalRefresh(prompt){
  if (S.gcalBusy) return; const run = S.gcalRun = (S.gcalRun || 0) + 1; S.gcalBusy = true; S.gcalErr = '';
  try { S.gcalStep = gcalTokOk() ? 'Loading today' : 'Waiting for Google sign-in (finish it in the Google window)'; if (document.querySelector('[data-gcal]')) render();   // show Loading with Cancel straight away
    if (!gcalTokOk()) await gcalToken(prompt ?? ''); if (run !== S.gcalRun) return; await gcalLoad(); }
  catch (e){ if (run === S.gcalRun) S.gcalErr = e.message; }
  finally { if (run === S.gcalRun){ S.gcalBusy = false; S.gcalStep = ''; if (S.tab === 'calendar' || document.querySelector('[data-gcal]')) render(); } }
}
onAct({
  gcalconnect: async () => { store.set(prefKey('gcalon'), '1'); S.gcal = null; await gcalRefresh('consent'); if (S.gcalErr && /wasn't allowed|closed/.test(S.gcalErr)){ store.set(prefKey('gcalon'), null); toast(S.gcalErr); S.gcalErr = ''; render(); } },
  gcalrefresh: async () => { S.gcal = null; await gcalRefresh(); },
  gcalcancel: async () => { S.gcalRun = (S.gcalRun || 0) + 1; S.gcalBusy = false; S.gcalStep = ''; S.gcalErr = 'Stopped. Tap Refresh to try again.'; render(); },
  gcalretry: async () => { S.gcalRun = (S.gcalRun || 0) + 1; S.gcalBusy = false; S.gcalTok = null; S.gcal = null; await gcalRefresh('consent'); },
  gcaloff: async () => { const t = S.gcalTok?.t; S.gcalTok = null; S.gcal = null; S.gcalErr = ''; store.set(prefKey('gcalon'), null);
    try { if (t) google.accounts.oauth2.revoke(t, () => {}); } catch {} render(); toast('Calendar disconnected'); },
});
document.addEventListener('toggle', e => { if (e.target?.matches?.('[data-gcal]')) store.set(prefKey('gcalopen'), e.target.open ? '1' : '0'); }, true);

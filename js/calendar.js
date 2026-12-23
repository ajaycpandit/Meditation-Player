/* ---------- playlist labels and colours (for the calendar on a phone) ----------
   A playlist can have a 1–3 character label and a colour (set in its editor). Without them it gets its
   initials and a colour of its own, so every playlist is recognisable in a small calendar box. */
const PL_COLORS = ['#e9c46a', '#6cc3b0', '#9d98ee', '#ee8f7c', '#e39ac4', '#7fb1ea', '#a9cc6b', '#d6b38a'];
function plLabel(pl){
  if (pl.label) return pl.label;
  const w = String(pl.name || '?').trim().split(/\s+/).filter(Boolean);
  return w.length > 1 ? w.slice(0, 3).map(x => [...x][0]).join('').toUpperCase() : [...(w[0] || '?')].slice(0, 3).join('');
}
function plColor(pl){ if (pl.color) return pl.color; let h = 7; for (const c of String(pl.id || pl.name)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return PL_COLORS[h % PL_COLORS.length]; }
const plChip = (pl, kind, cls = '') => `<span class="pchip ${kind && kind !== 'date' ? 'wk' : ''} ${cls}" style="--pc:${plColor(pl)}"><b class="pshort">${esc(plLabel(pl))}</b><span class="pfull">${esc(pl.name)}</span></span>`;
/* ======================================================================
   CALENDAR — playlists on specific dates, or repeating every weekday.
   ====================================================================== */
S.calMonth = (d => new Date(d.getFullYear(), d.getMonth(), 1))(new Date());
S.calDay = localKey(new Date());
/* repeating plans: { id, pl, freq: daily|weekdays|weekends|weekly|everyN|monthly, days:[0-6], every, start, until, skip:[] } */
const REP_FREQ = [['once', 'Only this day'], ['daily', 'Every day'], ['weekdays', 'Weekdays (Mon–Fri)'], ['weekends', 'Weekends (Sat, Sun)'], ['weekly', 'Chosen days of the week'], ['everyN', 'Every few days'], ['monthly', 'Monthly, same date']];
const ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const dayDiff = (a, b) => Math.round((keyToDate(b) - keyToDate(a)) / 864e5);
function repHits(r, key){
  if (key < r.start || (r.until && key > r.until) || (r.skip || []).includes(key)) return false;
  const d = keyToDate(key), dow = d.getDay();
  switch (r.freq){
    case 'daily': return true;
    case 'weekdays': return dow >= 1 && dow <= 5;
    case 'weekends': return dow === 0 || dow === 6;
    case 'weekly': return (r.days || []).includes(dow);
    case 'everyN': return dayDiff(r.start, key) % Math.max(1, r.every || 2) === 0;
    case 'monthly': { const sd = keyToDate(r.start).getDate(), last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return d.getDate() === Math.min(sd, last); }
  }
  return false;
}
function repLabel(r){
  const dn = i => DAYS[i][1].slice(0, 3), fmt = k => keyToDate(k).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: keyToDate(k).getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined });
  const what = { daily: 'Every day', weekdays: 'Weekdays', weekends: 'Weekends', weekly: 'Every ' + (r.days || []).slice().sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(dn).join(', '), everyN: `Every ${r.every || 2} days`, monthly: `Monthly on the ${ordinal(keyToDate(r.start).getDate())}` }[r.freq] || r.freq;
  return `${what} · from ${fmt(r.start)}${r.until ? ' until ' + fmt(r.until) : ''}`;
}
function plansFor(p, key){
  const dk = DAYS[keyToDate(key).getDay()][0], out = [];
  for (const r of p.repeats || []){ if (!repHits(r, key)) continue; const pl = p.playlists.find(x => x.id === r.pl); if (pl && !out.some(o => o.pl.id === pl.id)) out.push({ pl, kind: 'repeat', r }); }
  for (const id of p.dated?.[key] || []){ const pl = p.playlists.find(x => x.id === id); if (pl && !out.some(o => o.pl.id === id)) out.push({ pl, kind: 'date' }); }
  for (const id of p.schedule?.[dk] || []){ const pl = p.playlists.find(x => x.id === id); if (pl && !out.some(o => o.pl.id === id)) out.push({ pl, kind: 'weekly' }); }
  return out;
}
function viewCalendar(p){
  const m = S.calMonth, y = m.getFullYear(), mo = m.getMonth();
  const startDow = new Date(y, mo, 1).getDay(), nDays = new Date(y, mo + 1, 0).getDate(), today = localKey(new Date());
  const played = {}; for (const e of allHistory(p)){ const k = localKey(new Date(e.at)); played[k] = (played[k] || 0) + 1; }
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<span class="calcell blank" aria-hidden="true"></span>');
  for (let d = 1; d <= nDays; d++){
    const key = localKey(new Date(y, mo, d)), plans = plansFor(p, key);
    const label = `${keyToDate(key).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}: ${plans.length ? plans.map(x => x.pl.name).join(', ') : 'nothing planned'}${played[key] ? `, ${played[key]} played` : ''}${pjLabel(key) ? ' · ' + pjLabel(key) : ''}`;
    cells.push(`<button class="calcell ${key === today ? 'today' : ''} ${key < today ? 'past' : ''} ${key === S.calDay ? 'sel' : ''}" data-act="calday" data-key="${key}" aria-label="${esc(label)}" aria-pressed="${key === S.calDay}">
      <span class="dnum">${d}</span>${pjCell(key)}
      ${plans.slice(0, 3).map(x => plChip(x.pl, x.kind)).join('')}${plans.length > 3 ? `<span class="pmore">+${plans.length - 3}</span>` : ''}
      ${played[key] ? `<span class="played">✓ ${played[key]}</span>` : ''}</button>`);
  }
  return `<div class="card"><h2>Calendar · ${esc(p.name)}</h2>
    <div class="calhead"><button class="iconbtn" data-act="calnav" data-dir="-1" aria-label="Previous month" style="transform:rotate(90deg)">${ICONS.down}</button>
      <span class="mname">${m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}</span>
      <button class="btn sm" data-act="calnav" data-dir="0">Today</button>
      <button class="iconbtn" data-act="calnav" data-dir="1" aria-label="Next month" style="transform:rotate(-90deg)">${ICONS.down}</button></div>
    <div class="calgrid">${DAYS.map(([, n]) => `<span class="caldow">${n.slice(0, 3)}</span>`).join('')}${cells.join('')}</div>
    <p class="mute" style="font-size:.8rem;margin:.6rem 0 0">Solid = that date only · dashed = repeats · ✓ = played that day. Tap a day to plan it.</p>
    ${calLegend(p, y, mo, nDays)}
    ${pjMonth(y, mo)}
    ${calUpcoming(p)}
    ${dayPanel(p, S.calDay)}</div>`;
}
function calAddForm(p, key){
  const f = S.calF ||= { freq: 'once' }, d = keyToDate(key), dow = d.getDay();
  const days = f.days && f.forKey === key ? f.days : [dow];
  return `<form class="caladd" id="caladdform"><div class="calrow"><label>Playlist<select id="cal-pl">${p.playlists.map(pl => `<option value="${pl.id}" ${f.pl === pl.id ? 'selected' : ''}>${esc(pl.name)}</option>`).join('')}</select></label>
      <label>Repeat<select id="cal-freq">${REP_FREQ.map(([k, l]) => `<option value="${k}" ${f.freq === k ? 'selected' : ''}>${k === 'monthly' ? `Monthly on the ${ordinal(d.getDate())}` : l}</option>`).join('')}</select></label></div>
    ${f.freq === 'weekly' ? `<div class="caldays" role="group" aria-label="Days of the week">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label class="${days.includes(i) ? 'on' : ''}"><input type="checkbox" data-calday="${i}" ${days.includes(i) ? 'checked' : ''}>${DAYS[i][1].slice(0, 3)}</label>`).join('')}</div>` : ''}
    ${f.freq === 'everyN' ? `<label class="calinline">Every <input type="number" id="cal-every" min="2" max="60" value="${f.every || 2}" inputmode="numeric"> days</label>` : ''}
    ${f.freq !== 'once' ? `<div class="calrow"><label>Starts<input type="date" id="cal-start" value="${key}"></label><label style="white-space:nowrap">Until · optional<input type="date" id="cal-until" value="${f.until || ''}" min="${key}"></label></div>
      <div class="row calquick">${[['1 week', 7], ['1 month', 30], ['3 months', 91], ['No end', 0]].map(([l, n]) => `<button type="button" class="btn sm" data-act="caluntil" data-n="${n}">${l}</button>`).join('')}</div>` : ''}
    <button class="btn pri">＋ Add${f.freq === 'once' ? ' to this day' : ''}</button></form>`;
}
function dayPanel(p, key){
  const d = keyToDate(key), [dk, dn] = DAYS[d.getDay()], plans = plansFor(p, key);
  const playedThatDay = allHistory(p).filter(e => localKey(new Date(e.at)) === key).reverse();
  return `<div class="daypanel"><h3>${d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}</h3>${pjDay(key)}
    <ul class="list">${plans.map(({ pl, kind, r }) => `<li class="calplan"><span class="t"><b>${esc(pl.name)}</b> <span class="mute">· ${kind === 'repeat' ? esc(repLabel(r)) : kind === 'weekly' ? `every ${dn}` : 'this day only'} · ${pl.items.length} item${pl.items.length === 1 ? '' : 's'}</span></span>
      <button class="btn sm" data-act="playpl" data-id="${pl.id}" aria-label="Play ${esc(pl.name)}">▶</button>
      <button class="btn sm danger" data-act="calrm" data-kind="${kind}" data-id="${pl.id}" data-rid="${r?.id || ''}" aria-label="Remove ${esc(pl.name)}">✕</button>
      ${kind === 'repeat' && S.calRm === r.id ? `<div class="calrmopts" role="group" aria-label="Remove how"><button class="btn sm" data-act="calrmdo" data-how="skip" data-rid="${r.id}">Skip just this day</button><button class="btn sm" data-act="calrmdo" data-how="end" data-rid="${r.id}">End it before this day</button><button class="btn sm danger" data-act="calrmdo" data-how="all" data-rid="${r.id}">Remove the whole repeat</button><button class="btn sm" data-act="calrmdo" data-how="cancel">Cancel</button></div>` : ''}</li>`).join('') || '<li class="mute">Nothing planned.</li>'}</ul>
    ${p.playlists.length ? calAddForm(p, key) : `<p class="mute">Make a playlist first (above), then add it to days here.</p>`}
    ${playedThatDay.length ? `<h2 style="margin-top:1rem">Played</h2><ul class="list">${playedThatDay.map(e => histRow(e)).join('')}</ul>` : ''}</div>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  calnav: async (b, { e, a, n, i, p }) => { {
    const dir = Number(b.dataset.dir), m = S.calMonth;
    if (dir === 0){ const t = new Date(); S.calMonth = new Date(t.getFullYear(), t.getMonth(), 1); S.calDay = localKey(t); }
    else S.calMonth = new Date(m.getFullYear(), m.getMonth() + dir, 1);
    render(); return;
    } },
  calday: async (b, { e, a, n, i, p }) => { S.calDay = b.dataset.key; render(); },
  caluntil: async (b, { e, a, n, i, p }) => { { const n = Number(b.dataset.n), st = $('#cal-start')?.value || S.calDay; const u = n ? localKey(new Date(keyToDate(st).getTime() + (n - 1) * 864e5)) : ''; $('#cal-until').value = u; (S.calF ||= {}).until = u; return; } },
  calrmdo: async (b, { e, a, n, i, p }) => { {
    const how = b.dataset.how, rid = b.dataset.rid, key = S.calDay; S.calRm = null;
    if (how === 'cancel'){ render(); return; }
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; const r = pr.repeats.find(x => x.id === rid); if (!r) return;
      if (how === 'skip') (r.skip ||= []).push(key);
      else if (how === 'end'){ const prev = localKey(new Date(keyToDate(key).getTime() - 864e5)); if (prev < r.start) pr.repeats = pr.repeats.filter(x => x !== r); else r.until = prev; }
      else pr.repeats = pr.repeats.filter(x => x !== r); });
    if (ok) toast(how === 'skip' ? 'Skipped on this day' : how === 'end' ? 'Ends before this day' : 'Repeat removed');
    return;
    } },
  calrm: async (b, { e, a, n, i, p }) => { {
    if (b.dataset.kind === 'repeat'){ S.calRm = S.calRm === b.dataset.rid ? null : b.dataset.rid; render(); return; }
    const id = b.dataset.id, key = S.calDay, [dk, dn] = DAYS[keyToDate(key).getDay()];
    if (b.dataset.kind === 'weekly' && !confirm(`Stop repeating this playlist every ${dn}? (It's removed from all ${dn}s.)`)) return;
    saveCfg(cfg => {
      const pr = curProfile(cfg); if (!pr) return;
      if (b.dataset.kind === 'weekly') pr.schedule[dk] = (pr.schedule[dk] || []).filter(x => x !== id);
      else { pr.dated[key] = (pr.dated[key] || []).filter(x => x !== id); if (!pr.dated[key].length) delete pr.dated[key]; }
    }); return;
    } },
});
onChange(async e => {
  if (['cal-freq', 'cal-pl', 'cal-until', 'cal-every'].includes(e.target.id) || e.target.dataset?.calday){ const f = (S.calF ||= {});
    f.pl = $('#cal-pl')?.value; if ($('#cal-until')) f.until = $('#cal-until').value; if ($('#cal-every')) f.every = Number($('#cal-every').value) || 2;
    if (e.target.dataset?.calday){ f.forKey = S.calDay; f.days = [...document.querySelectorAll('[data-calday]')].filter(x => x.checked).map(x => Number(x.dataset.calday)); e.target.parentElement.classList.toggle('on', e.target.checked); return true; }
    if (e.target.id === 'cal-freq'){ f.freq = e.target.value; render(); }
    return true; }
});

/* the key under the month: which label is which playlist */
function calLegend(p, y, mo, nDays){
  const seen = new Map();
  for (let d = 1; d <= nDays; d++) for (const x of plansFor(p, localKey(new Date(y, mo, d)))) seen.set(x.pl.id, x.pl);
  if (!seen.size) return '';
  return `<div class="callegend" aria-label="Playlist labels">${[...seen.values()].map(pl => `<span>${plChip(pl, 'date', 'short')} ${esc(pl.name)}</span>`).join('')}</div>`;
}
/* the next 7 days with full playlist names */
function calUpcoming(p){
  const rows = [], t0 = new Date(); t0.setHours(0, 0, 0, 0);
  for (let i = 0; i < 7; i++){
    const d = new Date(t0); d.setDate(t0.getDate() + i); const key = localKey(d), plans = plansFor(p, key), pj = pjUpcoming(i, key); if (!plans.length && !pj) continue;
    rows.push(`<li><span class="upday">${i === 0 ? 'Today' : i === 1 ? 'Tomorrow' : d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}</span>
      <span class="t">${pj}${plans.map(x => `<span class="upl">${plChip(x.pl, x.kind, 'short')}<span class="upn">${esc(x.pl.name)}</span>${i === 0 ? `<button class="iconbtn upplay" data-act="playpl" data-id="${x.pl.id}" aria-label="Play ${esc(x.pl.name)}">▶</button>` : ''}</span>`).join('')}</span></li>`);
  }
  return rows.length ? `<div class="calup"><h3>Upcoming</h3><ul class="list">${rows.join('')}</ul></div>` : '';
}
onChange(async e => {
  if (e.target.id === 'ed-label' && S.editing){ S.editing.label = e.target.value.trim().slice(0, 3); return true; }
  if (e.target.name === 'edcolor' && S.editing){ S.editing.color = e.target.value; return true; }
  return false;
});

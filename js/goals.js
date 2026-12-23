/* ---------- Practice goals and the month view (top of History) ----------
   One streak across every practice (listening, meditation, breathing, yoga, jap, affirmations), a weekly goal
   ("practise on N days a week", per profile, synced), and a month calendar: each day shaded by how long you
   practised, with a dot per kind of practice. Tap a day to jump to it below. Weeks start on Sunday, like the Calendar. */

const PCAT = [['listen', 'Listening', '#6aa9ff'], ['med', 'Meditation', '#b18cff'], ['breath', 'Breathing', '#4fd1c5'], ['yoga', 'Yoga', '#f6ad55'], ['jap', 'Jap', '#f687b3'], ['aff', 'Affirmations', '#e9c46a']];
const pcatOf = e => { const r = e.ref || ''; return r.startsWith('breath:med-') ? 'med' : r.startsWith('breath:yoga-') ? 'yoga' : r.startsWith('breath:') ? 'breath' : r.startsWith('jap:') ? 'jap' : r.startsWith('aff:') ? 'aff' : 'listen'; };
const fmtMins = s => { const m = Math.round(s / 60); return m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' m' : ''}` : `${m} min`; };
function practiceDays(H){   // localKey → { secs, cats: Set }
  const m = new Map();
  for (const e of H){ const k = localKey(new Date(e.at)); let d = m.get(k); if (!d){ d = { secs: 0, cats: new Set() }; m.set(k, d); } d.secs += e.heard || 0; d.cats.add(pcatOf(e)); }
  return m;
}
function streaks(days){
  const has = k => days.has(k), dayKey = n => { const d = new Date(); d.setDate(d.getDate() - n); return localKey(d); };
  const todayDone = has(dayKey(0)); let cur = 0; for (let n = todayDone ? 0 : 1; has(dayKey(n)); n++) cur++;
  const keys = [...days.keys()].sort(); let best = 0, run = 0, prev = null;
  for (const k of keys){ const d = keyToDate(k); run = prev && (d - prev) / 864e5 > 0.5 && (d - prev) / 864e5 < 1.5 ? run + 1 : 1; best = Math.max(best, run); prev = d; }
  return { cur, best: Math.max(best, cur), todayDone };
}
function goalsCards(p, H){
  const days = practiceDays(H), st = streaks(days), goal = p.goal?.days || 0;
  const now = new Date(), sun = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay());
  const wk = [...Array(7)].map((_, i) => { const d = new Date(sun); d.setDate(sun.getDate() + i); return d; });
  const done = wk.filter(d => days.has(localKey(d))).length, pct = goal ? Math.min(1, done / goal) : 0, R = 30, C = 2 * Math.PI * R;
  const weekSecs = wk.reduce((a, d) => a + (days.get(localKey(d))?.secs || 0), 0);
  const ring = goal ? `<svg class="gring" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${R}" class="gbg"/><circle cx="38" cy="38" r="${R}" class="gfg" style="stroke-dasharray:${C};stroke-dashoffset:${C * (1 - pct)}"/><text x="38" y="43" text-anchor="middle">${done}/${goal}</text></svg>` : '';
  const thisWeek = `<div class="card goals"><h2>This week · ${esc(p.name)}</h2>
    <div class="grow">${ring}<div class="gtxt">${goal ? (done >= goal ? `<b>Goal reached 🎉</b><span>${done} of ${goal} days this week</span>` : `<b>${done} of ${goal} days</b><span>${goal - done} more to reach your goal</span>`) : `<b>${done} day${done === 1 ? '' : 's'} practised</b><span>Set a weekly goal below</span>`}
      <span class="mute">${fmtMins(weekSecs)} this week</span></div>
      <div class="gstreak"><b>${st.cur}</b><span>day streak${st.cur && !st.todayDone ? ' · practise today to keep it' : ''}</span><span class="mute">best ${st.best}</span></div></div>
    <div class="gweek">${wk.map(d => { const k = localKey(d), dd = days.get(k); return `<span class="${dd ? 'on' : ''} ${k === localKey(now) ? 'today' : ''}" title="${dayLabel(k)}"><i>${dd ? '✓' : ''}</i>${DAYS[d.getDay()][1].slice(0, 2)}</span>`; }).join('')}</div>
    <label class="medsel gset">Weekly goal<select id="goaldays"><option value="0">No goal</option>${[1, 2, 3, 4, 5, 6, 7].map(n => `<option value="${n}" ${n === goal ? 'selected' : ''}>${n} day${n === 1 ? '' : 's'} a week${n === 7 ? ' (every day)' : ''}</option>`).join('')}</select></label>
  </div>`;
  // month
  const ym = S.histMonth || localKey(now).slice(0, 7), [y, mo] = ym.split('-').map(Number), first = new Date(y, mo - 1, 1), nDays = new Date(y, mo, 0).getDate();
  const cells = []; for (let i = 0; i < first.getDay(); i++) cells.push('<span class="gm-e"></span>');
  let mSecs = 0, mDays = 0; const catDays = {}, catSecs = {};
  for (let dn = 1; dn <= nDays; dn++){
    const k = `${y}-${String(mo).padStart(2, '0')}-${String(dn).padStart(2, '0')}`, dd = days.get(k), m = dd ? dd.secs / 60 : 0;
    if (dd){ mSecs += dd.secs; mDays++; dd.cats.forEach(c => { catDays[c] = (catDays[c] || 0) + 1; }); }
    const lvl = !dd ? 0 : m < 10 ? 1 : m < 30 ? 2 : m < 60 ? 3 : 4;
    cells.push(`<button class="gm-d l${lvl} ${k === localKey(now) ? 'today' : ''}" data-act="histday" data-k="${k}" aria-label="${dayLabel(k)}${dd ? `: ${fmtMins(dd.secs)}, ${[...dd.cats].map(c => PCAT.find(x => x[0] === c)[1]).join(', ')}` : ': nothing'}"><span>${dn}</span>${dd ? `<em>${[...dd.cats].slice(0, 4).map(c => `<i style="background:${PCAT.find(x => x[0] === c)[2]}"></i>`).join('')}</em>` : ''}</button>`);
  }
  for (const e of H){ const d = new Date(e.at); if (d.getFullYear() === y && d.getMonth() === mo - 1){ const c = pcatOf(e); catSecs[c] = (catSecs[c] || 0) + (e.heard || 0); } }
  const isNow = ym === localKey(now).slice(0, 7), name = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const month = `<div class="card gmonth"><div class="row gm-head"><button class="iconbtn" data-act="histmon" data-d="-1" aria-label="Previous month">‹</button><h2>${esc(name)}</h2><button class="iconbtn" data-act="histmon" data-d="1" aria-label="Next month" ${isNow ? 'disabled' : ''}>›</button></div>
    <p class="mute gm-sum">${mDays ? `${mDays} day${mDays === 1 ? '' : 's'} · ${fmtMins(mSecs)}` : 'Nothing this month yet'}</p>
    <div class="gm-grid">${'SMTWTFS'.split('').map(c => `<b>${c}</b>`).join('')}${cells.join('')}</div>
    <div class="gm-legend">${PCAT.filter(c => catDays[c[0]]).map(([k, l, col]) => `<span><i style="background:${col}"></i>${l} · ${catDays[k]} day${catDays[k] === 1 ? '' : 's'} · ${fmtMins(catSecs[k] || 0)}</span>`).join('') || '<span class="mute">Each kind of practice gets its own colour dot.</span>'}</div>
    <p class="mute gm-key"><span class="l1"></span>under 10 min <span class="l2"></span>10–30 <span class="l3"></span>30–60 <span class="l4"></span>an hour or more</p>
  </div>`;
  return thisWeek + month;
}
onAct({
  histmon: async b => { const ym = S.histMonth || localKey(new Date()).slice(0, 7); const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 1 + +b.dataset.d, 1);
    S.histMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; const yy = scrollY; render(); scrollTo(0, yy); },
  histday: async b => {
    const k = b.dataset.k, H = allHistory(curProfile());
    const keys = [...new Set(H.map(e => localKey(new Date(e.at))))]; const i = keys.indexOf(k);
    if (i < 0) return toast(`Nothing on ${dayLabel(k)}`);
    if ((S.histDays || 14) <= i){ S.histDays = i + 3; render(); }
    setTimeout(() => { const el = document.getElementById('hday-' + k); if (el){ el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.classList.add('flash'); setTimeout(() => el.classList.remove('flash'), 1600); } }, 60);
  },
});
onChange(async e => {
  if (e.target.id !== 'goaldays') return false;
  const n = Number(e.target.value);
  await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; if (n) pr.goal = { ...(pr.goal || {}), days: n }; else delete pr.goal; });
  toast(n ? `Goal: ${n} day${n === 1 ? '' : 's'} a week` : 'No weekly goal'); render(); return true;
});

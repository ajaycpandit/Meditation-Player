/* ======================================================================
   PRACTICE — "Right now" suggestion, practice programs with streaks,
   and a short reflection after each session. Programs and reflections
   are saved per profile in player-config.json (programs) and on the
   history entries (reflections), so they follow you across devices.
   ====================================================================== */
const MOODS = [[1, '😣', 'Unsettled'], [2, '😕', 'Low'], [3, '😐', 'Okay'], [4, '🙂', 'Good'], [5, '😊', 'Wonderful']];
const moodFace = m => MOODS.find(x => x[0] === m)?.[1] || '';
const moodWord = m => MOODS.find(x => x[0] === m)?.[2] || '';
const addDays = (key, n) => { const d = keyToDate(key); d.setDate(d.getDate() + n); return localKey(d); };
const daysBetween = (a, b) => Math.round((keyToDate(b) - keyToDate(a)) / 864e5);
/* A session "counts" for a program day if it finished, was opened in Drive's player, or most of it was heard. */
const sessionCounts = e => e.done || e.via === 'viewer' || (e.dur ? e.heard >= 0.8 * e.dur : e.heard >= 300);
function moodStats(p){
  const m = {};
  for (const e of allHistory(p)) if (e.mood){ const x = (m[e.ref] ||= { sum: 0, n: 0 }); x.sum += e.mood; x.n++; }
  for (const k in m) m[k].avg = Math.round(m[k].sum / m[k].n * 10) / 10;
  return m;
}
function lastPlayedMap(p){ const m = {}; for (const e of allHistory(p)) m[e.ref] ||= e.at; return m; }

/* ---------- programs ---------- */
function progTarget(pg){
  const { ci } = findCI(pg.sec, pg.ci);
  const r = ci ? ciMain(ci) : null;
  return { ci, r, ref: r?.kind === 'item' ? playRef(r.item) : null, title: ci?.title || pg.title, part: ci?.part || '' };
}
function progProgress(pg, p, H = allHistory(p)){
  const { ref } = progTarget(pg);
  const today = localKey(new Date()), end = addDays(pg.start, pg.days - 1);
  const doneDays = new Set(ref ? H.filter(e => e.ref === ref && !e.live && sessionCounts(e)).map(e => localKey(new Date(e.at))).filter(k => k >= pg.start && k <= end) : []);
  const dayNo = daysBetween(pg.start, today) + 1;           // 1 = first day; ≤0 = not started yet
  const days = []; let missed = 0;
  for (let i = 0; i < pg.days; i++){
    const k = addDays(pg.start, i), st = doneDays.has(k) ? 'done' : k === today ? 'today' : k < today ? 'missed' : 'future';
    if (st === 'missed') missed++;
    days.push({ k, st });
  }
  let streak = 0; for (let k = doneDays.has(today) ? today : addDays(today, -1); doneDays.has(k); k = addDays(k, -1)) streak++;
  const done = doneDays.size, complete = done >= pg.days, over = today > end;
  const missedYesterday = dayNo >= 2 && dayNo <= pg.days + 1 && !doneDays.has(addDays(today, -1)) && addDays(today, -1) >= pg.start;
  return { days, done, missed, streak, dayNo, complete, over, active: !complete && !over && dayNo >= 1, doneToday: doneDays.has(today),
    dueToday: !complete && !over && dayNo >= 1 && !doneDays.has(today), missedYesterday, startsIn: dayNo < 1 ? 1 - dayNo : 0 };
}
const WHEN_TXT = { morning: 'every morning', evening: 'every evening', any: 'every day' };
function programCard(p){
  if (!p.programs?.length) return '';
  const H = allHistory(p);
  return `<div class="card practice"><h2>Practice programs</h2>
    ${p.programs.map(pg => {
      const t = progTarget(pg), g = progProgress(pg, p, H);
      const dots = g.days.map((d, i) => `<span class="pdot ${d.st}" title="Day ${i + 1} · ${keyToDate(d.k).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} · ${{ done: 'done', today: 'today', missed: 'missed', future: 'coming up' }[d.st]}"></span>`).join('');
      const status = g.complete ? `<span class="ok">Completed — ${g.done} of ${pg.days} days 🎉</span>`
        : g.over ? `Finished · ${g.done} of ${pg.days} days`
        : g.startsIn ? `Starts ${g.startsIn === 1 ? 'tomorrow' : `in ${g.startsIn} days`}`
        : `Day ${g.dayNo} of ${pg.days} · ${g.done} done${g.missed ? ` · ${g.missed} missed` : ''}`;
      const nudge = !g.active ? '' : g.doneToday ? `<span class="ok">✓ Done today</span>`
        : g.missedYesterday ? `<span class="soft">Missed yesterday — today's a fresh start.</span>` : '';
      const canPlay = t.r?.kind === 'item';
      return `<div class="prog" data-pg="${pg.id}">
        <div class="proghead"><span class="part">${esc(t.part || '•')}</span><div class="ptext"><b>${esc(t.title)}</b>
          <span class="mute">${WHEN_TXT[pg.when] || 'every day'} · ${status}</span></div>
          ${g.streak >= 2 ? `<span class="streak" title="Days in a row">🔥 ${g.streak}</span>` : ''}</div>
        <div class="pdots" aria-label="${g.done} of ${pg.days} days done">${dots}</div>
        <div class="row progfoot">${nudge}<span class="sp"></span>
          ${g.complete || g.over ? `<button class="btn sm" data-act="progagain">Start again</button>` : ''}
          ${g.active && !g.doneToday && canPlay ? `<button class="btn sm pri" data-act="progplay">▶ Today's session</button>` : ''}
          ${!canPlay && !g.complete && !g.over ? `<span class="warn" style="font-size:.85rem">No playable link — check it in Edit catalog</span>` : ''}
          <button class="btn sm danger" data-act="progstop" title="Stop and remove this program">${g.complete || g.over ? 'Remove' : 'Stop'}</button></div>
      </div>`;
    }).join('')}
    <div class="row" style="margin-top:.6rem"><button class="btn sm" data-act="prognew">＋ New program</button></div></div>`;
}
function openProgramDialog(preset){
  const p = curProfile();
  const opts = S.cfg.catalog?.sections.map(sec => {
    const items = sec.items.filter(ci => ciMain(ci)?.kind === 'item');
    return items.length ? `<optgroup label="${esc(sec.title)}">${items.map(ci => `<option value="${sec.id}|${ci.id}" ${preset === ci.id ? 'selected' : ''}>${esc((ci.part ? ci.part + ' · ' : '') + ci.title)}</option>`).join('')}</optgroup>` : '';
  }).join('') || '';
  $('#pg-ci').innerHTML = opts || '<option value="">No meditations with a link yet</option>';
  $('#pg-err').hidden = true;
  $('#progdlg').showModal();
}
async function saveProgram(){
  const err = m => { const e = $('#pg-err'); e.textContent = m; e.hidden = false; };
  const sel = $('#pg-ci').value; if (!sel) return err('Choose a meditation (it needs a link in the catalog first)');
  const [sec, ci] = sel.split('|');
  const custom = Number($('#pg-custom').value);
  const radio = document.querySelector('input[name=pglen]:checked')?.value;
  const days = radio === 'custom' ? custom : Number(radio);
  if (!Number.isInteger(days) || days < 1 || days > 365) return err('Length: choose 7, 21 or 40 days, or type 1–365');
  const when = document.querySelector('input[name=pgwhen]:checked')?.value || 'any';
  const start = document.querySelector('input[name=pgstart]:checked')?.value === 'tomorrow' ? addDays(localKey(new Date()), 1) : localKey(new Date());
  const { ci: item } = findCI(sec, ci);
  const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) (pr.programs ||= []).push({ id: uid(), sec, ci, title: item?.title || '', days, when, start }); });
  if (ok){ $('#progdlg').close(); toast(`Program started — ${days} days`); }
  else err(`Couldn't save: ${S.lastSaveError || 'unknown error'}`);
}

/* ---------- Right now ---------- */
S.ctxPlace = store.get('fp_place') || ''; S.ctxPose = store.get('fp_pose') || ''; S.rnIdx = 0;
function dayPeriod(d = new Date()){ const h = d.getHours(); return h >= 4 && h < 12 ? 'morning' : h >= 12 && h < 17 ? 'afternoon' : h >= 17 && h < 22 ? 'evening' : 'night'; }
const hashStr = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
/* Ranks every playable catalog meditation (and today's planned playlists) for this moment. */
function rightNowList(p){
  const now = new Date(), today = localKey(now), per = dayPeriod(now), slot = per === 'night' ? 'evening' : per;   // night counts as evening
  const H = allHistory(p), last = lastPlayedMap(p), moods = moodStats(p), out = [];
  const progs = (p.programs || []).map(pg => ({ pg, g: progProgress(pg, p, H) })).filter(x => x.g.dueToday);
  // planned playlists not yet played today
  for (const { pl } of plansFor(p, today)){
    if (H.some(e => e.from === pl.name && localKey(new Date(e.at)) === today)) continue;
    if (!pl.items.some(n => { const it = itemByNum(n); return it && playable(it); })) continue;
    out.push({ kind: 'playlist', pl, score: 90, why: ['Planned for today', `${pl.items.length} item${pl.items.length === 1 ? '' : 's'}`] });
  }
  for (const sec of S.cfg.catalog?.sections || []) for (const ci of sec.items){
    const r = ciMain(ci);
    if (r?.kind !== 'item' || (r.item.virtual ? S.offline : !playable(r.item))) continue;
    const ref = playRef(r.item), why = []; let score = hashStr(ci.id + today) % 100 / 1000;
    const prog = progs.find(x => x.pg.ci === ci.id);
    if (prog){ score += 100; why.push(`Program · day ${prog.g.dayNo} of ${prog.pg.days}`); }
    if (!prog){
      if (ci.when.length && (slot === 'morning' || slot === 'evening') && !ci.when.includes(slot)) continue;
      if (S.ctxPlace && ci.where.length && !ci.where.includes(S.ctxPlace)) continue;
      if (S.ctxPose && ci.pose.length && !ci.pose.includes(S.ctxPose)) continue;
    }
    if (ci.when.includes(slot)){ score += 3; why.push(slot === 'morning' ? 'Morning practice' : 'Evening practice'); }
    if (S.ctxPlace && ci.where.includes(S.ctxPlace)){ score += 2; why.push(S.ctxPlace === 'home' ? 'Suits home' : 'Works away'); }
    if (S.ctxPose && ci.pose.includes(S.ctxPose)){ score += 2; why.push(S.ctxPose === 'sit' ? 'Sitting' : 'Lying down'); }
    const l = last[ref];
    if (!l){ score += 4; why.push('Not played yet'); }
    else {
      const d = daysBetween(localKey(new Date(l)), today);
      if (d === 0 && !prog){ score -= 50; why.push('Already played today'); }
      else if (d > 0){ score += Math.min(d, 14) * 0.4; why.push(`Last played ${d === 1 ? 'yesterday' : d + ' days ago'}`); }
    }
    const m = moods[ref];
    if (m?.avg >= 4){ score += 1.5; why.push(`Usually feels ${moodWord(Math.round(m.avg)).toLowerCase()} ${moodFace(Math.round(m.avg))}`); }
    out.push({ kind: 'ci', sec, ci, r, ref, score, why, firstTime: !l });
  }
  return out.sort((a, b) => b.score - a.score);
}
function rightNowCard(p){
  const now = new Date(), per = dayPeriod(now);
  const list = rightNowList(p), n = list.length;
  if (S.rnIdx >= n) S.rnIdx = 0;
  const pick = list[S.rnIdx];
  const ctx = (k, v, label, icon) => `<button class="fchip ${S['ctx' + k] === v ? 'on' : ''}" data-act="rnctx" data-k="${k}" data-v="${v}" aria-pressed="${S['ctx' + k] === v}">${icon}<span>${label}</span></button>`;
  const body = !pick ? `<p class="mute rnnone">Nothing fits right now. Try changing home/away or sitting/lying, or give more meditations a link in Edit catalog.</p>`
    : pick.kind === 'playlist'
      ? `<div class="rnpick"><span class="part">List</span><div><div class="rntitle">${esc(pick.pl.name)}</div><div class="rnwhy">${pick.why.join(' · ')}</div></div></div>`
      : `<div class="rnpick"><span class="part">${esc(pick.ci.part || '•')}</span><div><div class="rntitle">${esc(pick.ci.title)}</div>
          <div class="rnwhy">${pick.why.slice(0, 3).join(' · ')}${pick.firstTime && pick.ci.intro && S.showIntros && resolveLink(pick.ci.intro)?.kind === 'item' ? ' · first time: starts with its introduction' : ''}</div></div></div>`;
  return `<div class="card rightnow">
    <div class="rnhead"><h2>Right now · ${DAYS[now.getDay()][1]} ${per}</h2></div>
    <div class="rnctx">${ctx('Place', 'home', 'Home', ICONS.home)}${ctx('Place', 'away', 'Away', ICONS.away)}<span class="sep"></span>${ctx('Pose', 'sit', 'Sitting', ICONS.sit)}${ctx('Pose', 'lie', 'Lying', ICONS.lie)}</div>
    ${body}
    <div class="row rnfoot">${pick ? `<button class="btn pri" data-act="rnplay">${ICONS.play} Play</button>` : ''}
      ${n > 1 ? `<button class="btn" data-act="rnnext">↻ Another</button><span class="mute" style="font-size:.85rem">${S.rnIdx + 1} of ${n}</span>` : ''}
      <span class="sp"></span>${p.programs?.length ? '' : `<button class="linkbtn" data-act="prognew">＋ Start a practice program</button>`}</div>
  </div>`;
}
function playPlaylist(pl){ if (!pl?.items.length) return toast('That playlist is empty'); playQueue(pl.items, pl.name, { pl: pl.id }); }
function playRightNow(){
  const p = curProfile(), pick = rightNowList(p)[S.rnIdx]; if (!pick) return;
  if (pick.kind === 'playlist') return playPlaylist(pick.pl);
  const ri = resolveLink(pick.ci.intro);
  const items = [];
  if (pick.firstTime && S.showIntros && ri?.kind === 'item') items.push(asQueued(ri.item, `${pick.ci.title} — introduction`));
  items.push(asQueued(pick.r.item, pick.ci.title));
  startQueue(items, pick.ci.title);
}

/* ---------- reflection after a session ---------- */
S.run = [];   // history entry ids of meditations played in the current queue (intros excluded)
function noteRunEntry(e){
  if (!e || / — introduction$/.test(e.title)) return;
  if (e.done || e.heard >= 60) S.run.push({ id: e.id, title: e.title, ref: e.ref });
}
function maybeReflect(){
  const run = S.run; S.run = [];
  if (!run.length || !curProfile()) return;
  S.reflect = { ids: run.map(x => x.id), mood: 0 };
  const names = [...new Set(run.map(x => x.title))];
  $('#rf-about').textContent = names.length === 1 ? `after ${names[0]}` : `after ${names.length} meditations`;
  $('#rf-moods').innerHTML = MOODS.map(([v, f, w]) => `<button class="mood" data-act="rfmood" data-v="${v}" aria-pressed="false" title="${w}"><span>${f}</span><small>${w}</small></button>`).join('');
  $('#rf-note').value = ''; $('#rf-save').disabled = true;
  $('#reflect').hidden = false;
}
async function saveReflection(){
  const r = S.reflect; if (!r?.mood) return;
  const note = $('#rf-note').value.trim().slice(0, 500);
  const apply = e => { if (r.ids.includes(e.id)){ e.mood = r.mood; if (note) e.reflect = note; else delete e.reflect; } return e; };
  const key = pendKey(), pend = readPending(key), inPend = new Set(pend.map(e => e.id));
  store.set(key, JSON.stringify(pend.map(apply)));                       // not yet in Drive: update the waiting copy
  const rest = r.ids.filter(id => !inPend.has(id));
  if (rest.length){                                                         // already in Drive: update there
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); pr?.history.forEach(apply); });
    if (!ok) return toast(`Couldn't save how you feel: ${S.lastSaveError || 'unknown error'}`, 4500);
  } else scheduleHistFlush(800);
  $('#reflect').hidden = true; S.reflect = null;
  toast(`Saved — ${moodWord(r.mood).toLowerCase()} ${moodFace(r.mood)}`);
  if (S.tab === 'history' || S.tab === 'play') render();
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  rnplay: async (b, { e, a, n, i, p }) => { playRightNow(); },
  rnnext: async (b, { e, a, n, i, p }) => { S.rnIdx++; render(); },
  rnctx: async (b, { e, a, n, i, p }) => { { const k = 'ctx' + b.dataset.k, v = b.dataset.v; S[k] = S[k] === v ? '' : v; store.set(k === 'ctxPlace' ? 'fp_place' : 'fp_pose', S[k] || null); S.rnIdx = 0; render(); return; } },
  prognew: async (b, { e, a, n, i, p }) => { openProgramDialog(); },
  progclose: async (b, { e, a, n, i, p }) => { $('#progdlg').close(); },
  progsave: async (b, { e, a, n, i, p }) => { saveProgram(); },
  rfmood: async (b, { e, a, n, i, p }) => { {
    S.reflect.mood = Number(b.dataset.v);
    document.querySelectorAll('#rf-moods .mood').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    $('#rf-save').disabled = false; return;
    } },
  rfsave: async (b, { e, a, n, i, p }) => { saveReflection(); },
  rfskip: async (b, { e, a, n, i, p }) => { $('#reflect').hidden = true; S.reflect = null; },
});

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  progplay: (...x) => ACTS['progagain'](...x),
  progstop: (...x) => ACTS['progagain'](...x),
  progagain: async (b, { e, a, n, i, p }) => { {
    const id = b.closest('.prog')?.dataset.pg, pg = p.programs.find(x => x.id === id); if (!pg) return;
    if (a === 'progplay'){ const t = progTarget(pg); if (t.r?.kind === 'item') startQueue([asQueued(t.r.item, t.title)], t.title); }
    else if (a === 'progagain'){ saveCfg(cfg => { const x = curProfile(cfg)?.programs.find(q => q.id === id); if (x) x.start = localKey(new Date()); }).then(ok => ok && toast('Started again from today')); }
    else {
      const g = progProgress(pg, p);
      if (!confirm(g.complete || g.over ? `Remove "${progTarget(pg).title}" from your programs? Your history is kept.` : `Stop the "${progTarget(pg).title}" program? Your history is kept.`)) return;
      saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.programs = pr.programs.filter(q => q.id !== id); });
    }
    return;
    } },
});

/* ======================================================================
   HISTORY — one entry per thing played, saved to the profile in
   player-config.json. Entries wait in this browser until saved, so
   closing the tab mid-meditation doesn't lose them.
   ====================================================================== */
const localKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const keyToDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const pendKey = (folder = S.folderId, prof = S.profileId) => `fp_hist_${folder}_${prof}`;
function readPending(key = pendKey()){ try { return JSON.parse(store.get(key) || '[]'); } catch { return []; } }
const liveKey = (folder = S.folderId, prof = S.profileId) => `fp_histlive_${folder}_${prof}`;
function beginSession(it){
  endSession();
  if (!it || !S.profileId) return;
  S.sess = { id: uid(), ref: playRef(it), type: it.type, itemId: it.id, title: it.title, num: it.virtual ? null : it.num, from: S.qLabel || '',
    start: Date.now(), heard: 0, lastT: null, done: false, viewer: false, dur: it.dur ? Math.round(it.dur / 1000) : null, prof: S.profileId, folder: S.folderId };
}
/* Seconds actually played. For Drive files the browser's own record of played ranges is used too,
   because timeupdate events can be throttled (screen locked, tab in background). */
function heardSeconds(x){
  let ms = x.heard;
  const v = $('#vid');
  if ((x.type === 'drive' && (v.getAttribute('src') || '').includes(encodeURIComponent(x.itemId))) || ((x.type === 'local' || x.type === 'drive') && S.localURL && v.getAttribute('src') === S.localURL)){
    let t = 0; for (let i = 0; i < v.played.length; i++) t += v.played.end(i) - v.played.start(i);
    ms = Math.max(ms, t * 1000);
  }
  return Math.round(ms / 1000);
}
function sessEntry(x){
  const heard = heardSeconds(x);
  if (!x.done && !x.viewer && heard < 5) return null;   // ignore accidental taps and quick skips
  const e = { id: x.id, at: new Date(x.start).toISOString(), ref: x.ref, title: x.title, num: x.num,
    heard: x.viewer ? Math.round((x.vSeen || 0) / 1000) : heard, dur: x.dur || null, done: x.done };
  if (x.viewer) e.via = 'viewer';
  if (x.timed) e.timed = 1;   // finished by time on screen in Drive's player (it can't report pauses)
  if (x.from && x.from !== x.title) e.from = x.from;
  return e;
}
/* Drive's own player can't say when a video ends or how much was watched. Count the time it's on screen (the app
   open and in front, the Drive player showing) and call it finished at 90% of the file's length. A pause inside
   Google's player can't be seen, so this is time on screen, not time watched. */
setInterval(() => {
  const x = S.sess; if (!x?.viewer || document.hidden || $('#drvframe')?.hidden) return;
  if (!x.dur){ const d = curItem()?.dur; if (d) x.dur = Math.round(d / 1000); }
  x.vSeen = (x.vSeen || 0) + 1000;
  if (!x.done && x.dur && x.vSeen >= x.dur * 900){ x.done = true; x.timed = true; checkpointSession(); }
}, 1000);
/* Save the in-progress play every few seconds, so it survives the browser being closed
   in the background (phones do this without warning). */
function checkpointSession(){
  const x = S.sess; if (!x) return;
  const e = sessEntry(x);
  if (e) store.set(liveKey(x.folder, x.prof), JSON.stringify(e));
}
function recoverLiveSession(){
  let e = null; try { e = JSON.parse(store.get(liveKey()) || 'null'); } catch {}
  if (!e || e.id === S.sess?.id) return;
  store.set(liveKey(), null);
  const key = pendKey();
  if (!readPending(key).some(x => x.id === e.id)) store.set(key, JSON.stringify([...readPending(key), e].slice(-500)));
}
function endSession(){
  const x = S.sess; if (!x) return;
  const e = sessEntry(x);
  S.sess = null;
  store.set(liveKey(x.folder, x.prof), null);
  if (!e) return;
  noteRunEntry(e);
  const key = pendKey(x.folder, x.prof);
  store.set(key, JSON.stringify([...readPending(key).filter(y => y.id !== e.id), e].slice(-500)));
  scheduleHistFlush();
  if (S.tab === 'history' || S.tab === 'play' || (S.tab === 'playlists' && !S.editing)) render();   // programs, Right now, calendar ✓ update
}
function scheduleHistFlush(delay = 4000){ clearTimeout(S.histT); S.histT = setTimeout(flushHistory, delay); }
async function flushHistory(){
  const pend = readPending();
  if (!pend.length || !S.cfgId || !curProfile() || !tokenValid()) return;   // retried after the next sign-in
  const ids = new Set(pend.map(e => e.id));
  const ok = await saveCfg(cfg => {
    const pr = curProfile(cfg); if (!pr) return;
    const have = new Set(pr.history.map(h => h.id));
    pr.history = [...pend.filter(e => !have.has(e.id)), ...pr.history].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 1000);
  }, { quiet: true });
  if (ok){
    const left = readPending().filter(e => !ids.has(e.id));
    store.set(pendKey(), left.length ? JSON.stringify(left) : null);
    if (S.tab === 'history') render();
  }
  placePush();   // Continue positions and the Resume list ride along (place.js)
}
function allHistory(p){
  const seen = new Set(), mine = p.id === S.profileId;
  const live = mine && S.sess && S.sess.prof === p.id ? sessEntry(S.sess) : null;   // what's playing right now
  if (live) live.live = true;
  return [...(live ? [live] : []), ...(mine ? readPending() : []), ...(p.history || [])]
    .filter(e => !seen.has(e.id) && seen.add(e.id)).sort((a, b) => b.at.localeCompare(a.at));
}
const fmtMin = sec => sec == null ? '' : sec < 60 ? `${sec} s` : `${Math.round(sec / 60)} min`;
function relDay(iso){
  const days = Math.round((keyToDate(localKey(new Date())) - keyToDate(localKey(new Date(iso)))) / 864e5);
  return days <= 0 ? 'played today' : days === 1 ? 'played yesterday' : days < 7 ? `played ${days} days ago`
    : 'played ' + new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}
function dayLabel(key){
  const days = Math.round((keyToDate(localKey(new Date())) - keyToDate(key)) / 864e5);
  return days === 0 ? 'Today' : days === 1 ? 'Yesterday' : keyToDate(key).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}
function histStatus(e){
  const how = e.live ? `<span class="ok">▶ playing now</span>${e.heard != null ? ` · ${fmtMin(e.heard)} so far` : ''}`
    : e.done ? `<span class="ok">✓ finished</span>${e.timed ? ' <span class="mute" title="Drive\'s own player can\'t tell the app when a video ends, so it counts once you stayed on it for its full length">· by time in Drive\'s player</span>' : ''}`
    : e.via === 'viewer' ? (e.heard ? `${fmtMin(e.heard)}${e.dur ? ` of ${fmtMin(e.dur)}` : ''} on screen in Drive's player` : 'opened in Drive\'s player') : `${fmtMin(e.heard)}${e.dur ? ` of ${fmtMin(e.dur)}` : ''}`;
  return how + (e.from ? ` · from ${esc(e.from)}` : '') + (e.mood ? ` · <span class="moodtag" title="${moodWord(e.mood)}">${moodFace(e.mood)} ${moodWord(e.mood)}</span>` : '')
    + (e.reflect ? `<span class="hreflect">“${esc(e.reflect)}”</span>` : '');
}
function histRow(e, withTime = true){
  return `<li class="hrow">${withTime ? `<span class="htime">${new Date(e.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>` : ''}
    <span class="t"><b>${esc(e.title)}</b>${e.num ? ` <span class="mute">${numLabel(e.num)}</span>` : ''}<span class="hs">${histStatus(e)}</span></span>
    <button class="btn sm" data-act="histplay" data-ref="${esc(e.ref)}" data-title="${esc(e.title)}" title="Play again">▶</button></li>`;
}
function viewHistory(p){
  const H = allHistory(p);
  if (!H.length) return `<div class="card"><h2>History · ${esc(p.name)}</h2><p class="mute">Nothing played yet. Everything ${esc(p.name)} plays (for at least a few seconds) shows up here, grouped by day.</p></div>`;
  const weekAgo = Date.now() - 7 * 864e5, week = H.filter(e => Date.parse(e.at) >= weekAgo);
  const mins = Math.round(week.reduce((t, e) => t + (e.heard || 0), 0) / 60);
  const daysActive = new Set(week.map(e => localKey(new Date(e.at)))).size;
  const groups = []; for (const e of H){ const k = localKey(new Date(e.at)); if (groups.at(-1)?.key !== k) groups.push({ key: k, list: [] }); groups.at(-1).list.push(e); }
  const show = S.histDays || 14;
  const ms = moodStats(p), titles = {}; for (const e of H) titles[e.ref] ||= e.title;
  const feel = Object.entries(ms).sort((a, b) => b[1].avg - a[1].avg || b[1].n - a[1].n).slice(0, 6);
  return `${goalsCards(p, H)}<div class="card"><h2>Last 7 days</h2>
    <div class="hstats"><div><b>${week.length}</b>sessions</div><div><b>${mins}</b>minutes</div><div><b>${daysActive}</b>day${daysActive === 1 ? '' : 's'} active</div></div></div>
  ${feel.length ? `<div class="card"><h2>How they feel</h2><ul class="list">${feel.map(([ref, m]) => `<li><span class="feelface">${moodFace(Math.round(m.avg))}</span>
      <span class="t"><b>${esc(titles[ref] || 'Meditation')}</b><span class="hs">average ${m.avg} of 5 · ${m.n} rating${m.n === 1 ? '' : 's'}</span></span></li>`).join('')}</ul></div>` : ''}
  ${groups.slice(0, show).map(g => `<div class="card hday" id="hday-${g.key}"><h2>${dayLabel(g.key)}</h2><ul class="list">${g.list.map(e => histRow(e)).join('')}</ul></div>`).join('')}
  <div class="row" style="margin:1rem 0">${groups.length > show ? `<button class="btn" data-act="histmore">Show older days</button>` : ''}<span class="sp"></span>
    <button class="btn danger" data-act="histclear">Clear ${esc(p.name)}'s history</button></div>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  histplay: async (b, { e, a, n, i, p }) => { {
    const ref = b.dataset.ref, [type, ...rest] = ref.split(':'), id = rest.join(':');
    const it = itemByRef(ref) || { type, id, title: b.dataset.title, num: '↗', virtual: true, media: 'video' };
    if (it.missing) return toast('That file is no longer in the Drive folder');
    startQueue([it.virtual ? it : asQueued(it, it.title)], b.dataset.title); return;
    } },
  histmore: async (b, { e, a, n, i, p }) => { S.histDays = (S.histDays || 14) + 30; render(); },
  histclear: async (b, { e, a, n, i, p }) => { {
    if (!confirm(`Clear all of ${p.name}'s play history? This can't be undone.`)) return;
    store.set(pendKey(), null);
    if (await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.history = []; })) toast('History cleared');
    return;
    } },
});

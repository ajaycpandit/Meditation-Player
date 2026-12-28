/* ---------- Playlists: smart playlists, favourites, richer rows, shuffle and loop ----------
   Smart playlists fill themselves from this profile's history and favourites; nothing is stored for them
   except the favourites list (profile.favs, refs like "drive:ID", shared through the Drive config). */
const SMART_PL = [
  ['fav', 'Favourites', '♥', 'linear-gradient(135deg,#f2b8c8,#8f4a68)'],
  ['new', 'Not heard yet', '✦', 'linear-gradient(135deg,#9fe0c2,#2f7f6a)'],
  ['most', 'Most played', '★', 'linear-gradient(135deg,#f3d78f,#c98b3a)'],
  ['week', 'Played this week', '↺', 'linear-gradient(135deg,#9fb6d9,#3d5f8f)']
];
function plLibrary(){ return [...(S.cfg?.items || []).filter(i => i.type !== 'local' && !i.missing), ...(S.dev || []).filter(isHere)]; }
function plFavs(p = curProfile()){ return Array.isArray(p?.favs) ? p.favs : []; }
const isFav = it => !!it && plFavs().includes(playRef(it));
function smartItems(k, p = curProfile()){
  const lib = plLibrary(), map = new Map(lib.map(it => [refOf(it), it]));
  const hist = allHistory(p).filter(e => e.ref && map.has(e.ref));   // newest first
  if (k === 'fav') return plFavs(p).map(r => map.get(r)).filter(Boolean);
  if (k === 'new'){ const heard = new Set(hist.map(e => e.ref)); return lib.filter(it => !heard.has(refOf(it))).sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true })).slice(0, 50); }
  if (k === 'most'){   // played at least twice (finished, most of it heard, or opened in Google's player)
    const c = new Map(); hist.forEach(e => { if (e.done || e.via === 'viewer' || (e.dur && e.heard >= e.dur / 1000 * 0.6)) c.set(e.ref, (c.get(e.ref) || 0) + 1); });
    return [...c].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 20).map(([r]) => map.get(r)); }
  if (k === 'week'){ const since = Date.now() - 7 * 864e5, seen = new Set(), out = [];
    hist.forEach(e => { if (new Date(e.at).getTime() >= since && !seen.has(e.ref)){ seen.add(e.ref); out.push(map.get(e.ref)); } }); return out; }
  return [];
}
const SMART_EMPTY = { fav: 'Tap ♥ in the player, or ⋯ → ♥ on a file, to add favourites', new: 'You\'ve heard everything in the library', most: 'Files you play twice or more appear here', week: 'Nothing played in the last 7 days' };
function smartPlay(k, how){
  const s = SMART_PL.find(x => x[0] === k), its = smartItems(k).filter(playable); if (!s) return;
  if (!its.length) return toast(SMART_EMPTY[k], 4000);
  if (how === 'shuffle') its.sort(() => Math.random() - 0.5);
  S.loop = how === 'loop';
  startQueue(its, s[1] + (how === 'shuffle' ? ' · shuffled' : ''), { asked: true });   // these are replays by design: don't offer to skip what was played today
}
/* "5 items · 42 min · played 2 days ago" — length counts only files whose length is known (marked + when some aren't) */
function plStats(pl, p = curProfile()){
  let ms = 0, unknown = 0; pl.items.forEach(n => { const it = itemByNum(n); if (it?.dur) ms += it.dur; else unknown++; });
  const last = allHistory(p).find(e => e.from === pl.name || e.from === pl.name + ' · shuffled');
  return { ms, unknown, last: last?.at || null };
}
function plMeta(pl, p){
  const st = plStats(pl, p), min = Math.round(st.ms / 60000);
  const len = st.ms ? (min >= 60 ? `${Math.floor(min / 60)} h ${min % 60 ? min % 60 + ' min' : ''}`.trim() : `${Math.max(1, min)} min`) + (st.unknown ? '+' : '') : '';
  return [`${pl.items.length} item${pl.items.length === 1 ? '' : 's'}`, len, st.last ? relDay(st.last) : 'not played yet'].filter(Boolean).join(' · ');
}
function plContinue(pl){   // the stopped-at note as a button, for tiles
  const r = qResume(); if (!r || r.pl !== pl.id) return '';
  const q = qResumePlan(r); if (!q) return '';
  return `<button class="btn sm plcont" data-act="qresume">⏸ ${q.at + 1} of ${q.total} · Continue</button>`;
}
const PL_SHUF_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 4h4v4M4 20 20 4M20 16v4h-4M15 15l5 5M4 4l5 5"/></svg>';
const PL_LOOP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/></svg>';
function plQuickBtns(id, name, smart){
  const a = smart ? `data-k="${id}"` : `data-id="${id}"`, pre = smart ? 'smart' : 'pl';
  return `<button class="iconbtn plq" data-act="${pre}shuffle" ${a} aria-label="Shuffle ${esc(name)}" title="Shuffle">${PL_SHUF_ICON}</button><button class="iconbtn plq" data-act="${pre}loop" ${a} aria-label="Play ${esc(name)} on repeat" title="Play on repeat">${PL_LOOP_ICON}</button>`;
}
/* Smart playlists block: Modern = a shelf of tiles; Classic = a card with rows */
function smartShelf(modern){
  const p = curProfile(); if (!p) return '';
  const rows = SMART_PL.map(([k, name, sym, grad]) => ({ k, name, sym, grad, its: smartItems(k, p) })).filter(r => r.its.length || r.k === 'fav');
  if (modern) return `<section class="msec smartsec"><div class="mhead"><h2>Made for you</h2></div><div class="mrow">${rows.map(r =>
    `<div class="mtile smart" data-k="${r.k}"><button class="mtilego" data-act="smartplay" data-k="${r.k}" aria-label="Play ${esc(r.name)}"><span class="mart" style="background:${r.grad}"><i class="smsym" aria-hidden="true">${r.sym}</i></span><span class="mplay" aria-hidden="true">▶</span></button>
      <b>${esc(r.name)}</b><span class="mute">${r.its.length ? `${r.its.length} item${r.its.length === 1 ? '' : 's'}` : 'none yet'}</span>${r.its.length > 1 ? `<span class="plqrow">${plQuickBtns(r.k, r.name, true)}</span>` : ''}</div>`).join('')}</div></section>`;
  return `<div class="card smartcard"><h2>Made for you</h2><p class="mute" style="margin-top:-.3rem;font-size:.86rem">Fill themselves from what you play.</p><ul class="list">${rows.map(r =>
    `<li class="smartrow" data-k="${r.k}"><span class="smsym2" style="background:${r.grad}" aria-hidden="true">${r.sym}</span><span class="t">${esc(r.name)} <span class="mute">· ${r.its.length || SMART_EMPTY[r.k]}</span></span>
      ${r.its.length ? `<button class="btn sm" data-act="smartplay" data-k="${r.k}" aria-label="Play ${esc(r.name)}">▶</button>${r.its.length > 1 ? plQuickBtns(r.k, r.name, true) : ''}` : ''}</li>`).join('')}</ul></div>`;
}
async function favToggle(it){
  if (!it || it.virtual) return toast('Only library files can be favourites');
  const ref = playRef(it), on = !plFavs().includes(ref);
  const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; const f = Array.isArray(pr.favs) ? pr.favs.filter(r => r !== ref) : []; if (on) f.unshift(ref); pr.favs = f.slice(0, 300); });
  if (ok === false) return;
  toast(on ? `♥ Added to Favourites` : 'Removed from Favourites'); renderFavBtn(); if (['playlists', 'play'].includes(S.tab)) render();
}
function renderFavBtn(){
  const b = $('#favbtn'), it = curItem(); if (!b) return;
  b.hidden = !it || !!it.virtual; const on = isFav(it);
  b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? 'Remove from Favourites' : 'Add to Favourites'); b.title = on ? 'In Favourites' : 'Favourite';
}
onAct({
  smartplay: async b => smartPlay(b.dataset.k),
  smartshuffle: async b => smartPlay(b.dataset.k, 'shuffle'),
  smartloop: async b => smartPlay(b.dataset.k, 'loop'),
  plloop: async b => { closeCtx(); const pl = curProfile().playlists.find(x => x.id === b.dataset.id); if (!pl?.items.length) return toast('That playlist is empty');
    S.loop = true; playQueue(pl.items, pl.name, { pl: pl.id }); toast('Playing on repeat — tap 🔁 in the player to stop repeating'); },
  favtog: async () => favToggle(curItem()),
  favref: async b => { closeCtx(); favToggle(itemByNum(b.dataset.n)); },
});

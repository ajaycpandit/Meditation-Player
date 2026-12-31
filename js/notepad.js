/* ---------- Notepad: the catalog as a ruled page for today ----------
   An extra view of the catalog (Catalog | Notepad switch at the top of it). Each line is a catalog entry and plays
   whatever that entry is linked to, through the catalog's own play button (ciplay). Nothing here changes the catalog,
   History, programs or the calendar.
   Per profile, for today only (profile.np in the Drive config, so it follows you to your other devices):
     picks — entries ticked for today        marks — "Played" / "Not played" set by hand (notepad-only, never History)
   Played ✓ also ticks itself when History shows the file finished today (read-only). A new day starts a fresh page. */
const npOn = () => store.get(prefKey('catview')) === 'np' && !S.catEdit && !S.catSel;
function npDay(){ const t = localKey(new Date()), n = curProfile()?.np; return n && n.day === t ? n : { day: t, picks: [], marks: {} }; }
function npItem(ci){ const r = ciMain(ci); return r?.kind === 'item' ? r.item : null; }
function npHist(it){   // finished today, per History (the same rule as "played today")
  if (!it) return null; const ref = refOf(it), today = localKey(new Date());
  return allHistory(curProfile()).find(e => e.ref === ref && !e.live && localKey(new Date(e.at)) === today && (e.done || (e.dur && e.heard != null && e.heard >= e.dur * 0.9))) || null;
}
function npState(ci, n){
  const it = npItem(ci), h = npHist(it), m = n.marks?.[ci.id];
  return { it, h, played: m === 1 ? true : m === 0 ? false : !!h, byHand: m === 1 || m === 0, picked: n.picks.includes(ci.id) };
}
async function npSave(fn){   // change today's page: shown at once, then saved to the Drive config
  const pr = curProfile(); if (!pr) return;
  const apply = p => { const t = localKey(new Date()); if (!p.np || p.np.day !== t) p.np = { day: t, picks: [], marks: {} }; p.np.marks ||= {}; fn(p.np); };
  apply(pr); render();
  await saveCfg(cfg => { const p = curProfile(cfg); if (p) apply(p); }, { quiet: true });
}
function npSwitch(){
  const on = store.get(prefKey('catview')) === 'np';
  return `<div class="mesw nsw npsw" role="group" aria-label="Catalog view">${[['cat', 'Catalog'], ['np', '📝 Notepad']].map(([k, l]) => `<button data-act="catview" data-k="${k}" class="${(k === 'np') === on ? 'on' : ''}" aria-pressed="${(k === 'np') === on}">${l}</button>`).join('')}</div>`;
}
function npBody(){
  const cat = S.cfg.catalog; if (!cat) return '';
  const n = npDay(), only = !!S.npOnly, filtering = catFiltering();
  let nPick = 0, nPlayed = 0; const left = [];
  const secs = cat.sections.map(sec => {
    const rows = []; let sp = 0, st = 0;
    for (const ci of sec.items){
      if (!matchCI(sec, ci)) continue;
      const s = npState(ci, n); st++; if (s.played) sp++;
      if (s.picked){ nPick++; if (s.played) nPlayed++; else if (s.it) left.push(s.it); }
      if (only && !s.picked) continue;
      const r = ciMain(ci), meta = [ci.part && !/^\d+$/.test(ci.part) ? ci.part : '', s.it ? numLabel(s.it.num) : '', s.it?.dur ? Math.round(s.it.dur / 60) + ' min' : ''].filter(Boolean).join(' · ');
      const play = ci.folder ? `<span class="npnote">folder · open it in Catalog</span>`
        : r && r.kind !== 'missing' ? `<button class="playbtn" data-act="ciplay" aria-label="${r.kind === 'url' ? 'Open' : 'Play'} ${esc(ci.title)}">${r.kind === 'url' ? ICONS.ext : ICONS.play}</button>`
        : `<button class="btn sm nplink" data-act="ciedit" title="Link this entry to a file" aria-label="Link a file to ${esc(ci.title)}">Link</button>`;
      rows.push(`<li class="ci npln${s.played ? ' done' : ''}" data-sec="${sec.id}" data-ci="${ci.id}">
        <button class="nppk" data-act="nppick" aria-pressed="${s.picked}" aria-label="${s.picked ? 'Picked for today' : 'Pick for today'}: ${esc(ci.title)}">${s.picked ? '✓' : ''}</button>
        <span class="t"><span class="npt">${esc(ci.title)}</span>${meta ? `<small>${esc(meta)}</small>` : ''}</span>
        <button class="npst" data-act="npmark" aria-pressed="${s.played}" title="${s.played ? (s.h && !s.byHand ? 'Finished today, from History' : 'Marked played by hand (notepad only)') : 'Tap to mark played (notepad only)'}">${s.played ? `✓ Played${s.h && !s.byHand ? ' ' + esc(gcalT(new Date(s.h.at).getTime())) : ''}` : 'Not played'}</button>
        ${play}</li>`);
    }
    if (!rows.length && (only || filtering)) return '';
    return `<section class="npsec"><h3><span>${esc(sec.title)}</span><span class="mute">${sp} of ${st} played</span></h3><ol class="nplist">${rows.join('') || '<li class="empty">Empty section.</li>'}</ol></section>`;
  }).join('');
  const d = new Date().toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
  return `<div class="card nppage">
    <div class="nphd"><b>My notepad · ${esc(d)}</b><span class="mute">${nPick} picked · ${nPlayed} played</span></div>
    <div class="npbar"><button class="btn pri" data-act="npplay" ${left.length ? '' : 'disabled'}>${ICONS.play} ${left.length ? `Play my picks (${left.length} left)` : nPick ? 'All picks played' : 'Tick lines to pick them'}</button>
      <div class="seg" role="group" aria-label="Show">${[[0, 'All'], [1, 'Picked']].map(([k, l]) => `<button data-act="nponly" data-k="${k}" aria-pressed="${!!k === only}">${l}</button>`).join('')}</div></div>
    ${secs || `<p class="mute" style="padding:0 1rem">${only ? 'Nothing picked yet: switch to All and tick the lines you want today.' : 'Nothing matches.'}</p>`}
    <p class="mute npfoot">Tick a line to pick it for today · tap Not played / Played to mark it yourself (this stays in the notepad) · finished plays tick themselves${nPick ? ` · <button class="linkbtn" data-act="npclear">clear today's page</button>` : ''}</p>
  </div>`;
}
onAct({
  catview: async b => { store.set(prefKey('catview'), b.dataset.k === 'np' ? 'np' : null); render(); },
  nponly: async b => { S.npOnly = b.dataset.k === '1'; render(); },
  nppick: async b => { const id = b.closest('li.ci').dataset.ci; await npSave(n => { const i = n.picks.indexOf(id); i >= 0 ? n.picks.splice(i, 1) : n.picks.push(id); }); },
  npmark: async b => { const li = b.closest('li.ci'), { ci } = findCI(li.dataset.sec, li.dataset.ci); if (!ci) return;
    const s = npState(ci, npDay()), auto = !!s.h;
    await npSave(n => { if (s.played) n.marks[ci.id] = auto ? 0 : undefined; else n.marks[ci.id] = auto ? undefined : 1; if (n.marks[ci.id] === undefined) delete n.marks[ci.id]; }); },
  npplay: async () => {   // picks not yet played, in notepad order
    const n = npDay(), items = [];
    for (const sec of S.cfg.catalog.sections) for (const ci of sec.items){ const s = npState(ci, n); if (s.picked && !s.played && s.it) items.push(asQueued(s.it, ci.title)); }
    if (!items.length) return toast('Nothing left to play');
    startQueue(items, 'Notepad picks');   // the usual rules: a single pick joins a list that's playing or asks about a waiting one
  },
  npclear: async () => { await npSave(n => { n.picks = []; n.marks = {}; }); toast('Today\'s page cleared'); },
});

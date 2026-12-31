/* ---------- Listen page: Continue, Right now and Today as small tiles in one row ----------
   Each tile is a one-line summary. Tapping it opens that card (the same card as before, unchanged) just below the row,
   and tapping it again closes it. Only one is open at a time; the choice lasts while the app is open. */
function ltContinueSum(){
  const c = continueEntry(), r = qResume();   // the same choice continueCard() makes
  if (r && (!c || r.refs.includes(c.ref) || r.at >= c.x.at - 60e3)){ const q = qResumePlan(r); if (q) return { title: q.label || 'Your list', sub: `${q.done} of ${q.total} done` }; }
  return c ? { title: c.it.title, sub: `stopped at ${fmtClock(c.x.t)}` } : null;
}
function ltNowSum(p){
  const list = rightNowList(p), pick = list[S.rnIdx >= list.length ? 0 : S.rnIdx || 0];
  const per = { morning: 'morning', afternoon: 'afternoon', evening: 'evening', night: 'night' }[dayPeriod(new Date())] || '';
  if (!pick) return { title: 'Nothing fits yet', sub: 'tap to change' };
  return { title: pick.kind === 'playlist' ? pick.pl.name : pick.ci?.title || pick.it?.title || 'Suggestion', sub: [per, list.length > 1 ? `${list.length} ideas` : ''].filter(Boolean).join(' · ') };
}
function ltTodaySum(p, plans, prog){
  if (plans.length) return { title: plans[0].pl.name, sub: plans.length > 1 ? `+${plans.length - 1} more planned` : 'planned for today' };
  return prog ? { title: 'Practice program', sub: 'today\'s step' } : null;
}
/* parts: [{ k, icon, kick, sum: {title, sub}, html }] — tiles without html are left out */
function listenTop(parts){
  const tiles = parts.filter(t => t && t.html && t.sum);
  if (!tiles.length) return '';
  if (S.ltOpen && !tiles.some(t => t.k === S.ltOpen)) S.ltOpen = null;
  if (window.PT_LTALL) return `<div class="ltrow">${tiles.map(t => `<button class="lttile" data-act="ltopen" data-k="${t.k}"><b>${t.icon} ${esc(t.kick)}</b></button>`).join('')}</div>${tiles.map(t => t.html).join('')}`;   // tests only: older tests see every card open
  const open = tiles.find(t => t.k === S.ltOpen);
  return `<div class="ltrow" role="group" aria-label="Now">${tiles.map(t => `<button class="lttile ${t.k === S.ltOpen ? 'on' : ''}" data-act="ltopen" data-k="${t.k}" aria-expanded="${t.k === S.ltOpen}" aria-controls="ltpanel">
      <b>${t.icon} ${esc(t.kick)}</b><span>${esc(t.sum.title)}</span><small>${esc(t.sum.sub || '')}</small></button>`).join('')}</div>
    ${open ? `<div class="ltpanel" id="ltpanel">${open.html}</div>` : ''}`;
}
/* the Continue / Right now / Today tiles for a profile; extra = more tiles (e.g. subliminals) */
function listenTiles(p, todayHTML){
  const plans = plansFor(p, localKey(new Date())), prog = programCard(p) || '';
  return [
    { k: 'cont', icon: '▶', kick: 'Continue', sum: ltContinueSum(), html: continueCard() || '' },
    { k: 'now', icon: '☀', kick: 'Right now', sum: ltNowSum(p), html: rightNowCard(p) },
    { k: 'today', icon: '📅', kick: 'Today', sum: ltTodaySum(p, plans, prog), html: (todayHTML || '') + prog },
  ];
}
onAct({
  ltopen: async b => { S.ltOpen = S.ltOpen === b.dataset.k ? null : b.dataset.k; render(); },
});

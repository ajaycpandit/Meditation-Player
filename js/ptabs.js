/* =================== PRACTICE TABS ===================
   One Practice page in every layout: a row of tabs along the top (Today, Jeevan Sutra, Affirmations, Jap Mala,
   Meditate, Yoga, Breathe, Sounds). Today shows each practice's status with a quick start; the others show just
   that practice. Swipe left or right to move between tabs. The last tab used is remembered per profile. */
const PX_TABS = [
  ['every', '☰ All', '☰'],   // first, and pinned at the left of the row so it's always in reach
  ['today', 'Today', '☀'], ['pts', 'Jeevan Sutra', '🪷'], ['gita', 'Gita', '📖'], ['aff', 'Affirmations', '✨'], ['sub', 'Subliminal', '🎧'], ['jap', 'Jap Mala', '📿'],
  ['med', 'Meditate', '🕉'], ['yoga', 'Yoga', '🧘'], ['br', 'Breathe', '🌬'], ['snd', 'Sounds', '🎶']
];
const pxIs = k => PX_TABS.some(x => x[0] === k);
const pxCur = () => { const k = store.get(prefKey('pxtab')); return pxIs(k) ? k : 'today'; };
function pxBar(cur){
  const tab = ([k, l]) => `<button role="tab" data-act="pxtab" data-k="${k}" class="${k === cur ? 'on' : ''}${k === 'every' ? ' pxallbtn' : ''}" aria-selected="${k === cur}">${l}${pxNew(k) ? '<i class="pxnewdot" aria-label="new"></i>' : ''}${pxWaiting(k) ? '<i class="pxdot" aria-label="waiting today"></i>' : ''}</button>`;
  // ☰ All sits beside the row, always in view; the other practices scroll
  return `<div class="pxrow" role="tablist" aria-label="Practice">${tab(PX_TABS[0])}<div class="pxbar">${PX_TABS.slice(1).map(tab).join('')}</div></div>`;
}
function viewPractice(p, sub){
  const k = pxIs(sub) ? sub : pxCur();
  pxMark(k);   // opened: no longer "new"
  return `${pxBar(k)}<div class="pxpage" data-k="${k}">${k === 'today' ? pxNudge() + pxToday(p) : k === 'every' ? pxAll() : brPart(p, k)}</div>`;
}
/* ---------- what each practice did lately ---------- */
const pxDone = e => e.done || e.heard >= 60;
function pxDays(p, test){ return new Set(profileHistory(p).filter(e => test(String(e.ref)) && pxDone(e)).map(e => localKey(new Date(e.at)))); }
const PX_TEST = {
  aff: r => r.startsWith('aff:'),
  med: r => r.startsWith('breath:med-'),
  yoga: r => r.startsWith('breath:yoga-'),
  br: r => r.startsWith('breath:') && !!BREATHS[r.slice(7)],
  jap: r => r.startsWith('jap:')
};
/* "waiting today": done on one of the last 7 days but not yet today (so practices you don't use never nag) */
function pxWaiting(k){
  const p = curProfile(); if (!p || !PX_TEST[k]) return false;
  try {
    if (k === 'jap'){ const jt = japToday(p), jg = japTarget() * japSize(); if (jt >= jg) return false;
      const days = new Set(japEntries(p).map(e => localKey(new Date(e.at)))); return pxRecent(days); }
    const days = pxDays(p, PX_TEST[k]); return !days.has(localKey(new Date())) && pxRecent(days);
  } catch { return false; }
}
function pxRecent(days){ for (let i = 1; i <= 7; i++){ const d = new Date(); d.setDate(d.getDate() - i); if (days.has(localKey(d))) return true; } return false; }
function pxLast(p, test){ const e = [...profileHistory(p)].reverse().find(x => test(String(x.ref))); return e ? String(e.ref) : null; }
const pxSndName = k => [...SOUNDS, ...INDIAN, ...NETSOUNDS].find(x => x.k === k)?.name || (k === 'in:auto' ? 'Indian · this time of day' : k === 'in:any' ? 'Indian · surprise me' : '');
function pxToday(p){
  const t = localKey(new Date()), st = todayStatus(p), sk = streakDays(p);
  const R = [];   // the same rows, for the Modern look's tiles
  const row = (k, status, q, act, more = '') => { R.push({ k, status, q, act, more }); const [, name, ic] = PX_TABS.find(x => x[0] === k), w = pxWaiting(k);
    return `<li class="pxrow"><button class="pxgo" data-act="pxtab" data-k="${k}"><span class="ic" aria-hidden="true">${ic}</span><span class="t"><b>${name}${w ? ' <i class="pxdot" aria-label="waiting today"></i>' : ''}</b><span class="mute">${status}</span></span></button>${q ? `<button class="btn sm pxq" data-act="${act}" ${more}>${q}</button>` : ''}</li>`; };
  // Jeevan Sutra: the card you'll see next
  let sutra = 'Principles to live by';
  try { const d = ptData(p), dk = d && ptDeck(d); const x = dk && (dk.deck[Math.max(0, dk.st.i - 1)] || dk.deck[0]); if (x) sutra = (x.it.star ? '★ ' : '') + ptText(x.it); } catch {}
  // meditation and yoga: start the one you did last
  const mk = (pxLast(p, PX_TEST.med) || '').slice(11), mkey = MEDS[mk] ? mk : 'silent', mdays = pxDays(p, PX_TEST.med);
  const yk = (pxLast(p, PX_TEST.yoga) || '').slice(12), ykey = (() => { try { return ySession(yk, p) ? yk : 'surya'; } catch { return 'surya'; } })(), ydays = pxDays(p, PX_TEST.yoga);
  const bk = (pxLast(p, PX_TEST.br) || '').slice(7), bkey = BREATHS[bk] ? bk : 'anulom', bdays = pxDays(p, PX_TEST.br), bs = brStreak(p);
  const snd = S.music?.k, lastSnd = store.get('fp_lastsnd') || 'in:auto';
  const ymins = (() => { try { return Math.max(1, Math.round(yPlanSecs(ykey) / 60)); } catch { return 0; } })();
  const html = `${continueCard() || ''}
    <p class="mute pxgreet">${greet()}, ${esc(p.name)}${sk ? ` · ${sk}-day streak` : ''} · ${pxLeftHTML(p)}<span class="pxkey"> · <i class="pxdot" aria-hidden="true"></i> waiting today</span></p>
    ${typeof festTodayCard === 'function' ? festTodayCard(p) : ''}
    <ul class="list pxlist">
      ${row('pts', sutra + ' · ≈ 2 min', '▶ Cards', 'ptcards')}
      ${row('gita', (() => { if (!S.gita){ gtLoad(); return 'Bhagavad Gita · your cards and all 18 chapters'; } const v = gtToday(); return v ? `Today · ${v[0]}.${v[1]}: ${esc(v[4])}` : 'Bhagavad Gita'; })(), '▶ Cards', 'gtcards')}
      ${row('aff', st.aff ? 'Done today ✓' : `Quick · one per area · ${pxFmt(pxAffSecs('quick'))}`, st.aff ? 'Again' : '▶ Today', 'affstartq')}
      ${row('jap', `${esc(japMantra(p).name)} · ${st.jt.toLocaleString()} of ${st.jg.toLocaleString()} today${pxJapSecs(st) ? ' · ' + pxFmt(pxJapSecs(st)) + ' left' : ''}`, japCur() ? '▶ Continue' : '▶ Start', 'japgo')}
      ${row('med', `${mdays.has(t) ? 'Done today ✓ · ' : ''}${esc(MEDS[mkey].name)} · ${medOpt('len_' + mkey, MEDS[mkey].def)} min`, '▶ Begin', 'medstart', `data-k="${mkey}"`)}
      ${row('yoga', `${ydays.has(t) ? 'Done today ✓ · ' : ''}${esc(ySession(ykey, p)?.name || 'Surya Namaskar')}${ymins ? ` · ${ymins} min` : ''}`, '▶ Start', 'yostart', `data-k="${esc(ykey)}"`)}
      ${row('br', `${bdays.has(t) ? 'Done today ✓ · ' : ''}${esc(BREATHS[bkey].name)} · ${pxFmt(brTotal(bkey))}${bs ? ` · ${bs}-day streak` : ''}`, '▶ Start', 'brstart', `data-k="${bkey}"`)}
      ${row('snd', snd ? '♪ Playing: ' + esc(S.music.name || pxSndName(snd)) : esc(pxSndName(lastSnd) || 'Drones, Indian music, rain and bowls'), snd ? '■ Stop' : '▶ Play', snd ? 'musicstop' : 'snd', snd ? '' : `data-k="${esc(lastSnd)}"`)}
    </ul>
    <p class="mute pxhint">Tap a practice for everything in it · swipe left or right to move between tabs</p>`;
  if (curLook() === 'modern') return mPxToday(p, R, st, sk);
  // pxpath.js: List / Path and the time chips on top; in Path the list becomes the numbered steps; the grid under it
  if (typeof pxpTopHTML !== 'function') return html;
  const path = pxpLook() === 'path';
  return html.replace('<ul class="list pxlist">', () => pxpTopHTML(p) + (path ? pxpPathHTML(p) + pxpGridHTML(p) + '<ul class="list pxlist" hidden>' : pxpGridHTML(p) + '<ul class="list pxlist">'));
}
/* keep the selected tab in view (centred) */
/* Each redraw builds a new bar at its start. Put it back instantly where it was (smooth scrolling would make it slide
   in from the start every time, a visible flicker), and only glide when the selected tab actually changed. */
function pxCenter(){
  const bar = document.querySelector('.pxbar'), on = bar?.querySelector('button.on'); if (!on) return;
  const k = on.dataset.k, centre = Math.max(0, on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2);
  const jump = x => { bar.scrollLeft = x; };
  if (S.pxBarK === k && S.pxBarX != null) jump(S.pxBarX);   // same tab: stay exactly where it was
  else { if (S.pxBarX != null){ jump(S.pxBarX); requestAnimationFrame(() => bar.scrollTo({ left: centre, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); } else jump(centre); S.pxBarX = centre; }
  S.pxBarK = k;
  bar.addEventListener('scroll', () => { S.pxBarX = bar.scrollLeft; }, { passive: true });
}
function pxGo(k){
  if (!pxIs(k)) return;
  store.set(prefKey('pxtab'), k);
  if (navStyle() === 'classic'){ S.tab = 'breathe'; S.psub = k; }
  else { setView('breathe:' + k); if (!S.drill) (S.nlast ||= {})[navStyle() + S.ntab] = 'breathe:' + k; }
  render(); scrollTo(0, 0);
}
/* swipe between tabs (not on fields, sliders, or anything that scrolls sideways itself) */
{
  let sx = null, sy = 0, st = 0;
  const sideScroller = (el, stop) => { for (; el && el !== stop; el = el.parentElement){ if (el.scrollWidth > el.clientWidth + 2 && /auto|scroll/.test(getComputedStyle(el).overflowX)) return true; } return false; };
  document.addEventListener('touchstart', e => {
    sx = null; const pg = e.target.closest?.('.pxpage'); if (!pg || e.touches.length !== 1) return;
    if (e.target.closest('input,textarea,select,[contenteditable],.grip,[data-noswipe],dialog') || sideScroller(e.target, pg)) return;
    sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = Date.now();
  }, { passive: true });
  document.addEventListener('touchend', e => {
    if (sx == null) return; const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy; sx = null;
    if (Math.abs(dx) < 70 || Math.abs(dy) > Math.abs(dx) * 0.6 || Date.now() - st > 800 || document.querySelector('.dragging')) return;
    const keys = PX_TABS.map(x => x[0]), i = keys.indexOf(document.querySelector('.pxpage')?.dataset.k), j = i + (dx < 0 ? 1 : -1);
    if (i >= 0 && j >= 0 && j < keys.length) pxGo(keys[j]);
  }, { passive: true });
}

/* ---------- what this feature's buttons do (registered with events.js) ---------- */
onAct({
  pxtab: async b => pxGo(b.dataset.k),
});

/* =================== HOW LONG THINGS TAKE ===================
   Estimates for the Today tab, Practice → Today and the practice pages, from each practice's own settings:
   affirmations (lines × repeats × about 7 s a line spoken, 5 s read), Jap (beads left × about 3 s), breathing (its
   pattern), meditation (its length), Yoga (its plan), playlists (the lengths Drive/YouTube give; items without a
   length are said so), the cards (about 2 min) and the journal (about 5 min). All rounded; shown as "≈ N min". */
const pxFmt = s => { const m = Math.max(1, Math.round(s / 60)); return m < 60 ? `≈ ${m} min` : `≈ ${Math.floor(m / 60)} h${m % 60 ? ' ' + (m % 60) + ' min' : ''}`; };
function pxAffSecs(mode = 'quick'){
  const a = S.aff; if (!a) return mode === 'quick' ? 150 : 0;
  let n = 0; try { n = affBuild(mode, a).length; } catch {}
  const reps = Math.max(1, Number(affO('reps')) || 1), rounds = Math.max(1, Number(affO('rounds')) || 1), per = affO('voice') === '1' ? 7 : 5;
  return n * reps * rounds * per;
}
const pxJapSecs = st => Math.max(0, (st.jg || 0) - (st.jt || 0)) * 3;
function pxPlSecs(pl){
  let s = 0, unknown = 0;
  for (const r of pl.items || []){ const it = typeof r === 'string' ? itemByRef(r) : itemByNum?.(r); if (it?.dur) s += it.dur / 1000; else unknown++; }
  return { s, unknown };
}
const pxPlText = pl => { const { s, unknown } = pxPlSecs(pl); return s ? `${pxFmt(s)}${unknown ? ` + ${unknown} without a length` : ''}` : ''; };
/* everything not done yet today, in seconds, for the headline */
function pxLeftSecs(p){
  const st = todayStatus(p); let s = 0;
  if (!st.aff) s += pxAffSecs('quick');
  s += pxJapSecs(st);
  try { if (!st.br) s += brTotal(st.bk); } catch {}
  for (const { pl } of st.plans || []) s += pxPlSecs(pl).s;
  return s;
}
const pxLeftHTML = p => { const s = pxLeftSecs(p); return s ? `<span class="pxleft">⏱ ${pxFmt(s)} left today</span>` : `<span class="pxleft">✓ All done today</span>`; };

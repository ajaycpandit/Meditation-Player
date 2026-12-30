/* ---------- Player layouts: F (full screen, default), C (calm, tools in a drawer) and A (four tools + a ⋯ sheet) ----------
   Same controls in every layout — they're rearranged and labelled, not replaced, so every button and setting keeps working.
   Per profile: 'plyt' = 'F' (default, stored as nothing) | 'C' | 'A'. Calm view (night sky + breathing) is separate and unchanged.
   PT_PLYT: tests only. */
const plLayout = () => { const v = store.get(prefKey('plyt')) || window.PT_PLYT; return v === 'A' || v === 'C' ? v : 'F'; };
function applyPlayerLayout(){
  const pl = $('#player'); if (!pl) return; const k = plLayout();
  pl.classList.toggle('plA', k === 'A'); pl.classList.toggle('plC', k === 'C'); pl.classList.toggle('plF', k === 'F');
  if (k === 'C') plSheet(false);
  if (k !== 'C') pl.classList.remove('pdopen');
  if (k !== 'F') plPanel(null);
  $('#pdrawbtn')?.setAttribute('aria-expanded', pl.classList.contains('pdopen'));
  plFullSync();
}
/* F: the player covers the screen while it's open; ⌄, a swipe down or Escape drops it to the small bar */
function plFullSync(){
  const pl = $('#player'); if (!pl) return;
  const on = pl.classList.contains('plF') && !pl.hidden && !!curItem() && !S.minimized && !S.calm;
  if (document.body.classList.contains('pfull') !== on){ document.body.classList.toggle('pfull', on); if (!on){ plPanel(null); plSheet(false); } }
  if (on) plTint();
}
/* F: Queue opens on the same screen, above the title; the picture or video shrinks but stays in view */
function plPanel(k){
  const pl = $('#player'); if (!pl) return; pl.classList.toggle('pfq', k === 'q');
  $('#ptools [data-act=pqueue]')?.setAttribute('aria-pressed', k === 'q');
  if (k === 'q'){ const qb = $('#queuebox'); qb.open = true; qb.scrollTop = 0; requestAnimationFrame(() => qb.querySelector('li.cur, li[aria-current]')?.scrollIntoView({ block: 'nearest' })); }
}
/* F's background colour: from the picture when the app can read it (videos it plays itself), otherwise a calm colour chosen from the title */
S.plTint = { ref: null, at: 0, from: '' };
function plHash(t){ let h = 0; for (const c of String(t)) h = (h * 31 + c.codePointAt(0)) >>> 0; return h; }
function plTint(){
  const it = curItem(); if (!it) return; const ref = refOf(it), now = Date.now(), T = S.plTint;
  const v = $('#vid'), canRead = v?.getAttribute('src') && v.videoWidth > 0 && v.readyState >= 2 && $('#drvframe').hidden && $('#ytwrap').hidden;
  if (T.ref === ref && (T.from === 'title' ? !canRead : now - T.at < 6000)) return;
  let h = null, s = 38;
  if (canRead) try {
    const c = plTint.c || (plTint.c = document.createElement('canvas')); c.width = c.height = 8;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(v, 0, 0, 8, 8);
    const d = x.getImageData(0, 0, 8, 8).data; let r = 0, g = 0, b = 0;
    for (let i = 0; i < d.length; i += 4){ r += d[i]; g += d[i + 1]; b += d[i + 2]; }
    r /= 64 * 255; g /= 64 * 255; b /= 64 * 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), dl = mx - mn;
    if (dl < .04) s = 10, h = plHash(it.title) % 360;   // a grey picture: barely tinted
    else { h = mx === r ? 60 * (((g - b) / dl) % 6) : mx === g ? 60 * ((b - r) / dl + 2) : 60 * ((r - g) / dl + 4); h = Math.round((h + 360) % 360); s = Math.round(Math.min(55, Math.max(22, dl * 120))); }
    T.from = 'picture';
  } catch { h = null; }
  if (h === null){ h = [250, 215, 190, 170, 280, 320, 25, 140][plHash(it.title) % 8]; s = 36; T.from = 'title'; }
  $('#player').style.setProperty('--pfbg', `hsl(${h} ${s}% 24%)`);
  T.ref = ref; T.at = now;
}
function plSheet(on){
  const pl = $('#player'); if (!pl) return; pl.classList.toggle('psheet', !!on);
  $('#psheetbg').hidden = !on; $('#ptop .pmorebtn')?.setAttribute('aria-expanded', !!on);
}
const plFmt = s => !isFinite(s) || s < 0 ? '0:00' : s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/* where we are in the file: from the app's own player or YouTube; Google's Drive player can't tell us */
function plPos(){
  const it = curItem(); if (!it) return null;
  if (it.type === 'youtube'){ try { const d = ytPlayer.getDuration(); return d > 0 ? { t: ytPlayer.getCurrentTime() || 0, d } : null; } catch { return null; } }
  const v = $('#vid'); if (!v?.getAttribute('src') || !(v.duration > 0) || !isFinite(v.duration)) return null;
  return { t: v.currentTime, d: v.duration, video: v.videoWidth > 0 };
}
function plSeekPaint(){
  plFullSync();
  const box = $('#pseek'); if (!box || $('#player').hidden) return;
  const p = plPos(); box.hidden = !p || !!p.video;   // videos keep their own built-in bar
  if (!p || p.video || S.plSeeking) return;
  $('#pseekr').value = Math.round(1000 * p.t / p.d); $('#pseekc').textContent = plFmt(p.t); $('#pseekd').textContent = '−' + plFmt(p.d - p.t);
}
setInterval(plSeekPaint, 500);
/* called at the end of every player redraw */
function playerChrome(){
  applyPlayerLayout();
  const src = $('#psrc'); if (src && S.queue?.length) src.innerHTML = `<span>${esc(S.qLabel || 'Now playing')}</span>${S.queue.length > 1 ? `<b>${S.qi + 1} of ${S.queue.length}</b>` : ''}`;
  plSeekPaint();
}
document.addEventListener('input', e => { if (e.target.id !== 'pseekr') return; S.plSeeking = true; const p = plPos(); if (p) $('#pseekc').textContent = plFmt(p.d * e.target.value / 1000); });
document.addEventListener('change', e => {
  if (e.target.id !== 'pseekr') return; const p = plPos(), it = curItem(); S.plSeeking = false; if (!p || !it) return;
  const t = p.d * e.target.value / 1000;
  if (it.type === 'youtube'){ try { ytPlayer.seekTo(t, true); } catch {} } else $('#vid').currentTime = Math.min(p.d - 0.5, t);
  plSeekPaint();
});
/* in layout A, a tap on anything in the ⋯ sheet closes the sheet (except the speed picker, which needs a second tap) */
document.addEventListener('click', e => { const pl = $('#player'); if (!pl?.classList.contains('psheet')) return;
  if (e.target.closest?.('#ptools [data-act]') && !e.target.closest('.ratebtn') && e.target.closest('[data-act]').dataset.act !== 'pmore') setTimeout(() => plSheet(false), 0); });
document.addEventListener('keydown', e => { if (e.key !== 'Escape' || document.querySelector('dialog[open]')) return;
  if ($('#player')?.classList.contains('psheet')) plSheet(false); else if (document.body.classList.contains('pfull')) plMinimise(); });
function plMinimise(){ S.minimized = true; plFullSync(); updateMini(); }
/* F: a swipe down from the top of the player (or its title) minimises it, like closing a sheet */
let plSwipe = null;
document.addEventListener('touchstart', e => { plSwipe = null; if (!document.body.classList.contains('pfull') || $('#player').classList.contains('psheet')) return;
  if (!e.target.closest?.('#ptop, #now') || e.target.closest('button, input, select, a')) return;
  plSwipe = { y: e.touches[0].clientY, x: e.touches[0].clientX, t: Date.now() }; }, { passive: true });
document.addEventListener('touchend', e => { const w = plSwipe; plSwipe = null; if (!w) return; const t = e.changedTouches[0];
  if (t.clientY - w.y > 70 && Math.abs(t.clientX - w.x) < 60 && Date.now() - w.t < 900) plMinimise(); }, { passive: true });
onAct({
  pmore: async () => plSheet(!$('#player').classList.contains('psheet')),
  pdrawer: async () => { const pl = $('#player'), on = !pl.classList.contains('pdopen'); pl.classList.toggle('pdopen', on); $('#pdrawbtn').setAttribute('aria-expanded', on);
    if (on) requestAnimationFrame(() => $('#ptools').scrollIntoView({ block: 'nearest', behavior: 'smooth' })); },
  pqueue: async () => { const pl = $('#player'), qb = $('#queuebox'); plSheet(false);
    if (plLayout() === 'F' && document.body.classList.contains('pfull')) return plPanel(pl.classList.contains('pfq') ? null : 'q');
    if (plLayout() === 'C') pl.classList.add('pdopen'); qb.open = true;
    requestAnimationFrame(() => qb.scrollIntoView({ block: 'nearest', behavior: 'smooth' })); },
  setplyt: async b => { const k = b.dataset.k; store.set(prefKey('plyt'), k === 'A' || k === 'C' ? k : null); applyPlayerLayout(); render(); },
});

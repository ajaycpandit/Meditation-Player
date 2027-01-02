/* =================== DO NOT DISTURB (Focus) ===================
   A website can't switch Focus or Do Not Disturb. On iPhone, a Shortcut can: the 🌙 button runs it. */
const focusName = () => store.get('fp_focusname') || 'Meditation Focus';
const focusReady = () => IS_IOS && store.get('fp_focusbtn') === '1';
function runFocus(off){ location.href = 'shortcuts://run-shortcut?name=' + encodeURIComponent(off ? focusOffName() : focusName()); }
const focusOffName = () => store.get('fp_focusoffname') || 'Meditation Focus Off';
function viewFocus(){
  return `<div class="card"><h2>Do Not Disturb</h2>
    <p class="mute">Websites aren't allowed to turn on Do Not Disturb by themselves. ${IS_IOS ? 'On iPhone, a one-time Shortcut lets the 🌙 button do it in one tap:' : 'On Android, use Do Not Disturb or a Mode before you start:'}</p>
    ${IS_IOS || S.showBothFocus ? `<ol class="steps">
      <li><b>Settings → Focus → ＋</b> → Custom → name it <b>Meditation</b>. Choose who (if anyone) may still reach you.</li>
      <li>Open the <b>Shortcuts</b> app → <b>＋</b> → Add Action → <b>Set Focus</b> → choose <b>Meditation</b>, <b>Turn On</b>, and “Until” <b>1 hour</b> (or “Turned Off”).</li>
      <li>Name the shortcut <b>${esc(focusName())}</b> (or type its name below) and tap Done.</li>
      <li>To switch it off from the app too: make a second shortcut the same way, with <b>Set Focus → Meditation → Turn Off</b>, named <b>${esc(focusOffName())}</b>.</li>
      <li>Turn on the switch below. <b>🌙 Focus</b> and <b>☀ Focus off</b> buttons then appear in the player and in breathing sessions. After one runs, tap <b>◀</b> at the top-left of the screen to come back.</li></ol>
    <div class="row"><label class="mute" style="font-size:.85rem;flex:1;min-width:10rem">“On” shortcut<input id="focusname" value="${esc(focusName())}"></label><label class="mute" style="font-size:.85rem;flex:1;min-width:10rem">“Off” shortcut<input id="focusoffname" value="${esc(focusOffName())}"></label></div>
    <div class="row"><label class="cb"><input type="checkbox" id="focusbtn" ${store.get('fp_focusbtn') === '1' ? 'checked' : ''}> Show 🌙 Focus button</label></div>` : ''}
    ${!IS_IOS || S.showBothFocus ? `<ol class="steps"><li>Swipe down twice → tap <b>Do Not Disturb</b> (add the tile with ✎ if it's missing).</li><li>Or Settings → <b>Modes</b> (Samsung) / <b>Digital Wellbeing → Bedtime or Focus</b> to make a “Meditation” mode you can start from the same panel.</li></ol>` : ''}
    <label class="cb" style="margin:.6rem 0 .2rem"><input type="checkbox" id="wakemed" ${store.get('fp_wakemed') === '1' ? 'checked' : ''}> Keep the screen awake while a meditation plays</label>
    <label class="cb" style="margin:.2rem 0"><input type="checkbox" id="focusremind" ${focusRemind() ? 'checked' : ''}> Remind me to turn Focus on when I start a practice, and off when I finish <span class="mute">(this profile)</span></label>
    <p class="mute" style="font-size:.82rem">Breathing sessions always keep the screen awake.${IS_IOS ? '' : ' <button class="btn sm" data-act="focusboth">Show iPhone steps</button>'}</p></div>`;
}
/* ---------- Focus reminders ----------
   The app can't see or change Focus, so when a practice starts it can remind you to turn Focus on, and when it
   ends, to turn it off. Off by default; a setting per profile. Once per practice (a whole playlist is one),
   "Keep it on" carries over to the next practice for an hour, and "Not today" stops the reminders until tomorrow. */
const focusRemind = () => store.get(prefKey('focusremind')) === '1';
const FOCUS_KIND = { play: 'playing', breathe: 'breathing', meditate: 'meditation', affirm: 'affirmations', jap: 'jap', yoga: 'yoga' };
function focusStart(kind){
  if (!focusRemind() || store.get(prefKey('focusnotoday')) === localKey(new Date())) return;
  const f = S.focusAct;
  if (f && !f.endAt) return;                                                     // already inside a practice (e.g. jap's Count along starting the player)
  if (f && f.kept && Date.now() - f.endAt < 60 * 60e3){ S.focusAct = { kind, on: true, endAt: 0 }; return; }   // you kept it on
  S.focusAct = { kind, on: false, endAt: 0 };
  focusNote('start');
}
function focusEnd(){
  const f = S.focusAct; if (!f || f.endAt) return; f.endAt = Date.now();
  if (f.on) focusNote('end'); else focusNoteHide();
}
function focusNote(which){
  let el = $('#focusnote'); if (!el){ el = document.createElement('div'); el.id = 'focusnote'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
  const sc = focusReady(), what = FOCUS_KIND[S.focusAct?.kind] || 'practice';
  el.innerHTML = which === 'start'
    ? `<div class="fnico" aria-hidden="true">🌙</div><div class="fnt"><b>Is Focus on?</b><span>${IS_IOS ? 'Swipe down from the top-right corner → <b>Focus</b>, so nothing interrupts your ' + esc(what) + '.' : 'Turn on Do Not Disturb so nothing interrupts your ' + esc(what) + '.'}</span></div>
       <div class="fnb"><button class="btn sm pri" data-act="fnon">It's on</button>${sc ? '<button class="btn sm" data-act="fnrun">Turn on with Shortcut</button>' : ''}<button class="btn sm" data-act="fnskip">Skip</button><button class="linkbtn" data-act="fntoday">Not today</button></div>`
    : `<div class="fnico" aria-hidden="true">☀</div><div class="fnt"><b>All done</b><span>Remember to turn Focus off${IS_IOS ? ' (Control Center → Focus)' : ''}.</span></div>
       <div class="fnb"><button class="btn sm pri" data-act="fndone">Done</button>${sc ? '<button class="btn sm" data-act="fnrunoff">Turn off with Shortcut</button>' : ''}<button class="btn sm" data-act="fnkeep">Keep it on</button></div>`;
  el.dataset.which = which; el.hidden = false;
  clearTimeout(S.focusNoteT); S.focusNoteT = setTimeout(focusNoteHide, which === 'start' ? 25000 : 40000);   // never stays in the way
}
function focusNoteHide(){ clearTimeout(S.focusNoteT); const el = $('#focusnote'); if (el) el.hidden = true; }

/* =================== LOCK-SCREEN ARTWORK ===================
   A frame from the video (or, for audio, a card with the number and title), stored in Cache
   Storage and served by the service worker at art/<key>.jpg so the lock screen can load it. */
const artKey = it => 'a' + (refOf(it) + '|' + it.title).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7).toString(36);
function artCanvas(){ const c = document.createElement('canvas'); c.width = c.height = 512; return c; }
function drawTitleCard(ctx, it){
  const g = ctx.createLinearGradient(0, 0, 512, 512); g.addColorStop(0, '#1b2560'); g.addColorStop(1, '#0b3a44'); ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(233,196,106,.55)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(256, 190, 110, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#f3d68f'; ctx.textAlign = 'center'; ctx.font = '700 96px Georgia, serif'; ctx.fillText(it.virtual ? '♪' : String(it.num), 256, 222);
  ctx.fillStyle = '#eef0fb'; ctx.font = '600 38px Georgia, serif';
  const words = String(it.title).split(/\s+/), lines = []; let line = '';
  for (const w of words){ const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > 440 && line){ lines.push(line); line = w; } else line = t; }
  if (line) lines.push(line);
  lines.slice(0, 3).forEach((l, i) => ctx.fillText(i === 2 && lines.length > 3 ? l + '…' : l, 256, 360 + i * 46));
}
async function makeArtwork(it){
  if (!('caches' in window) || !navigator.serviceWorker?.controller) return null;
  const key = artKey(it), url = new URL('art/' + key + '.jpg', location.href).href;
  const cache = await caches.open('fp-art');
  const v = $('#vid'), isVid = it.type !== 'youtube' && $('#drvframe').hidden && it.media !== 'audio' && v.videoWidth > 0;
  if (await cache.match(url) && !isVid) return url;
  const c = artCanvas(), ctx = c.getContext('2d');
  let ok = false;
  if (isVid){ try { const s = Math.min(v.videoWidth, v.videoHeight); ctx.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, 512, 512);
      const grd = ctx.createLinearGradient(0, 330, 0, 512); grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,.75)'); ctx.fillStyle = grd; ctx.fillRect(0, 330, 512, 182);
      ctx.fillStyle = '#f3d68f'; ctx.font = '700 44px Georgia, serif'; ctx.textAlign = 'left'; ctx.fillText(it.virtual ? '' : '#' + it.num, 24, 488);
      ctx.getImageData(0, 0, 1, 1); ok = true; } catch { ok = false; } }
  if (!ok) drawTitleCard(ctx, it);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.86)); if (!blob) return null;
  await cache.put(url, new Response(blob, { headers: { 'Content-Type': 'image/jpeg' } }));
  return url;
}
async function refreshArtwork(){
  const it = curItem(); if (!it || !MS) return;
  if (it.type === 'youtube'){ setArt('https://i.ytimg.com/vi/' + encodeURIComponent(it.id) + '/hqdefault.jpg'); return; }
  try { const url = await makeArtwork(it); if (url && curItem() === it) setArt(url + '?v=' + Date.now()); } catch {}
}
function setArt(src){
  try { const m = MS.metadata; if (!m) return; MS.metadata = new MediaMetadata({ title: m.title, artist: m.artist, album: m.album, artwork: [{ src, sizes: '512x512', type: 'image/jpeg' }] }); } catch {}
}
/* =================== LONG-PRESS MENU ===================
   Press and hold (or right-click) a catalog meditation, a Library file, a queue entry or a playlist. */
/* drag to reorder: grab the ⠿ grip on a row (touch or mouse); arrow keys on a focused grip move one place */
const gripBtn = (kind, i, ctx = '') => `<button class="drag" data-drag="${kind}" data-i="${i}"${ctx ? ` data-ctx="${esc(ctx)}"` : ''} aria-label="Reorder: drag, or use the arrow keys" title="Drag to reorder"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>`;
const dragRow = h => h.closest('li, [data-dragrow]');   // the nearest row: an entry inside a section moves the entry, a section's own grip moves the section
const dragGrips = (list, kind) => [...list.children].map(x => x.querySelector(`.drag[data-drag="${kind}"]`)).filter(Boolean);
const byIds = (arr, ids) => arr.sort((a, b) => { const x = ids.indexOf(a.id), y = ids.indexOf(b.id); return (x < 0 ? 1e9 : x) - (y < 0 ? 1e9 : y); });
function dragApply(kind, order, h){
  if (kind === 'sec'){ const ids = order.map(i => S.cfg.catalog.sections[i]?.id); saveCfg(cfg => { byIds(cfg.catalog.sections, ids); }); return; }
  if (kind === 'ci'){ const sid = h?.dataset.ctx, sec = S.cfg.catalog.sections.find(x => x.id === sid); if (!sec) return;
    const ids = order.map(i => sec.items[i]?.id); saveCfg(cfg => { const s2 = cfg.catalog.sections.find(x => x.id === sid); if (s2) byIds(s2.items, ids); }); return; }
  if (kind === 'ytch'){ const ids = order.map(i => (S.cfg.ytChannels || [])[i]?.id); saveCfg(cfg => { byIds(cfg.ytChannels || [], ids); }).then(() => render()); return; }
  if (kind === 'pt'){ const s = S.ptEdit?.sections.find(x => x.id === h?.dataset.ctx); if (!s) return; s.items = order.map(i => s.items[i]); ptEditRender(); return; }
  if (kind === 'yed'){ const e = S.yoEd; if (!e) return; const nm = $('#yed-name'); if (nm) e.name = nm.value; e.steps = order.map(i => e.steps[i]); render(); return; }
  if (kind === 'pxp'){ const c = pxpCfg(); c.order = order.map(i => c.order[i]).filter(Boolean); pxpSaveCfg(c); render(); return; }
  if (kind === 'sbm'){ const d = sbD(), l = d.mlist || []; sbStopSounds(); sbSave({ mlist: order.map(i => l[i]).filter(Boolean) }); return; }
  if (kind === 'queue'){ const cur = S.queue[S.qi]; S.queue = order.map(i => S.queue[i]); S.qi = Math.max(0, S.queue.indexOf(cur)); renderPlayer(); qSave(); }
  else if (kind === 'ed'){ const nm = $('#ed-name'); if (nm) S.editing.name = nm.value; S.editing.items = order.map(i => S.editing.items[i]); refreshEditor(); }
}
function dragMoveBy(h, d){
  const kind = h.dataset.drag, ctx = h.dataset.ctx, grips = dragGrips(dragRow(h).parentElement, kind), order = grips.map(g => Number(g.dataset.i));
  const k = grips.indexOf(h), j = k + d; if (k < 0 || j < 0 || j >= order.length) return;
  order.splice(j, 0, order.splice(k, 1)[0]); dragApply(kind, order, h);
  const sel = `.drag[data-drag="${kind}"]${ctx ? `[data-ctx="${CSS.escape(ctx)}"]` : ''}`;
  // lists edited on screen (pt, yed) re-render at once with new positions; the saved ones re-render after saving
  setTimeout(() => (kind === 'pt' || kind === 'yed' || kind === 'pxp' ? document.querySelectorAll(sel)[j] : document.querySelector(`${sel}[data-i="${order[j]}"]`))?.focus(), kind === 'pt' || kind === 'yed' ? 0 : 400);
}
const scrollParent = el => { for (let x = el.parentElement; x; x = x.parentElement){ const o = getComputedStyle(x).overflowY; if ((o === 'auto' || o === 'scroll') && x.scrollHeight > x.clientHeight) return x; } return null; };
(function dragReorder(){
  let D = null;
  document.addEventListener('pointerdown', e => {
    const h = e.target.closest('.drag[data-drag]'); if (!h || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault(); const li = dragRow(h), list = li.parentElement, r = li.getBoundingClientRect();
    D = { h, li, list, kind: h.dataset.drag, id: e.pointerId, grab: e.clientY - r.top, y: e.clientY, sp: scrollParent(list), moved: false };
    try { h.setPointerCapture(e.pointerId); } catch {}
    li.classList.add('dragging'); list.classList.add('dragging-list'); try { navigator.vibrate?.(10); } catch {}
    D.raf = requestAnimationFrame(function auto(){ if (!D) return; const vh = innerHeight, edge = 70;
      const dy = D.y < edge ? -(edge - D.y) / 4 : D.y > vh - edge ? (D.y - (vh - edge)) / 4 : 0;
      if (dy){ D.sp ? D.sp.scrollTop += dy : scrollBy(0, dy); place(); } D.raf = requestAnimationFrame(auto); });
  });
  function place(){
    const { li, list } = D; li.style.transform = '';
    const sibs = [...list.children].filter(x => x !== li && x.querySelector(`.drag[data-drag="${D.kind}"]`));
    let before = null; for (const x of sibs){ const r = x.getBoundingClientRect(); if (D.y < r.top + r.height / 2){ before = x; break; } }
    if (before ? before !== li.nextElementSibling : li !== list.lastElementChild){ list.insertBefore(li, before); D.moved = true; }
    const top = li.getBoundingClientRect().top; li.style.transform = `translateY(${D.y - D.grab - top}px)`;
  }
  document.addEventListener('pointermove', e => { if (!D || e.pointerId !== D.id) return; e.preventDefault(); D.y = e.clientY; place(); }, { passive: false });
  const end = e => { if (!D || e.pointerId !== D.id) return; const { li, list, kind, h } = D; cancelAnimationFrame(D.raf);
    li.style.transform = ''; li.classList.remove('dragging'); list.classList.remove('dragging-list');
    const order = dragGrips(list, kind).map(x => Number(x.dataset.i)), changed = order.some((v, k) => v !== order.slice().sort((a, b) => a - b)[k]);
    D = null; S.lpFired = Date.now();   // swallow the click that ends the drag
    if (changed) dragApply(kind, order, h); else h.focus(); };
  document.addEventListener('pointerup', end); document.addEventListener('pointercancel', end);
  document.addEventListener('keydown', e => { const h = e.target.closest?.('.drag[data-drag]'); if (!h || !['ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); dragMoveBy(h, e.key === 'ArrowUp' ? -1 : 1); });
})();
const LP_SEL = 'li.ci[data-ci], #librows li[data-n], #devrows li[data-n], #queue li[data-i], li.plrow[data-plid]';
let lpT = null, lpStart = null, lpEl = null;
function lpCancel(){ clearTimeout(lpT); lpT = null; lpEl?.classList.remove('lp-hold'); lpEl = null; }
document.addEventListener('pointerdown', e => {
  S.lpFired = 0;   // a new touch: only the click that ends a long-press is swallowed
  if (e.pointerType === 'mouse') return;
  const el = e.target.closest(LP_SEL); if (!el || e.target.closest('input,textarea,select,#ctx,.drag') || S.catEdit || S.catSel) return;
  lpCancel(); lpEl = el; lpStart = [e.clientX, e.clientY];
  setTimeout(() => lpEl === el && el.classList.add('lp-hold'), 180);
  const twin = () => {   // the screen may have been redrawn during the hold: find the same row again
    if (el.isConnected) return el;
    const keys = ['i', 'n', 'ci', 'plid', 'sec'].filter(k => el.dataset[k] != null);
    return [...document.querySelectorAll(LP_SEL)].find(x => keys.every(k => x.dataset[k] === el.dataset[k]) && x.parentElement?.id === el.parentElement?.id) || null; };
  lpT = setTimeout(() => { const t = twin(); S.lpFired = Date.now(); if (t) openCtx(t); lpCancel(); }, 520);
}, { passive: true });
document.addEventListener('pointermove', e => { if (lpT && lpStart && Math.hypot(e.clientX - lpStart[0], e.clientY - lpStart[1]) > 10) lpCancel(); }, { passive: true });
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, lpCancel, { passive: true, capture: true }));
document.addEventListener('scroll', () => { if (performance.now() - (S.scrollRestoredAt || 0) > 250) lpCancel(); }, { passive: true, capture: true });   // not the scroll a redraw puts back
document.addEventListener('contextmenu', e => { const el = e.target.closest(LP_SEL); if (!el || S.catEdit || S.catSel || e.target.closest('input,textarea')) return; e.preventDefault(); if (Date.now() - (S.lpFired || 0) > 800) openCtx(el); });
document.addEventListener('click', e => { if (S.lpFired && Date.now() - S.lpFired < 700 && !e.target.closest('#ctx')){ e.preventDefault(); e.stopPropagation(); S.lpFired = 0; } }, true);
function ctxItemBtns(it, extra = ''){
  const p = curProfile(), n = esc(String(it.num)), pl = !it.virtual && p.playlists.length;
  const mi = (act, label, attrs = '') => `<button class="mitem" role="menuitem" data-act="${act}" ${attrs}>${label}</button>`;
  return `${mi('playone', '▶ Play now', `data-n="${n}" ${playable(it) ? '' : 'disabled'}`)}
    ${mi('playnext', '⏭ Play next', `data-n="${n}" ${playable(it) ? '' : 'disabled'}`)}
    ${mi('enqueue', '＋ Add to queue', `data-n="${n}" ${playable(it) ? '' : 'disabled'}`)}
    ${extra}
    ${!it.virtual ? mi('favref', isFav(it) ? '♥ Remove from Favourites' : '♡ Add to Favourites', `data-n="${n}"`) : ''}
    ${pl ? `${mi('ctxpl', '☰ Add to a playlist…', `aria-expanded="${S.ctxPl ? 'true' : 'false'}"`)}${S.ctxPl ? `<div class="plpick">${p.playlists.map(x => mi('addtopl', esc(x.name) + (x.items.includes(it.num) ? ' <span class="mute">· already in</span>' : ''), `data-n="${n}" data-id="${x.id}"`)).join('')}</div>` : ''}` : ''}
    <hr>
    ${it.type === 'drive' && !it.missing ? mi('offl', hasCopy(it) ? '✓ Kept offline · manage' : '⬇ Keep offline on this device', `data-n="${n}"`) : ''}
    ${it.type === 'drive' || it.type === 'local' ? mi('musictoggle', it.music ? '♪ Not background music' : '♪ Use as background music', `data-n="${n}"`) : ''}
    ${!it.virtual ? mi('renumber', '# Change number', `data-n="${n}"`) + mi('rename', '✎ Rename', `data-n="${n}"`) : ''}`;
}
function openCtx(el){
  S.ctxEl = el; S.ctxPl = S.ctxPl && S.ctxElKey === ctxKey(el); S.ctxElKey = ctxKey(el);
  const sh = $('#ctxsheet'); let title = '', sub = '', body = '';
  if (el.matches('li.ci')){
    const { sec, ci } = findCI(el.dataset.sec, el.dataset.ci); if (!ci) return;
    const r = ciMain(ci), it = r?.kind === 'item' ? r.item : null, ri = resolveLink(ci.intro), ra = resolveLink(ci.alt);
    title = ci.title; sub = [ci.part, sec.title].filter(Boolean).join(' · ');
    const mi = (act, label, attrs = '') => `<button class="mitem" role="menuitem" data-act="${act}" ${attrs}>${label}</button>`;
    body = `<ul><li class="ci" data-sec="${sec.id}" data-ci="${ci.id}">
      ${r && r.kind !== 'missing' ? mi('ciplay', r.kind === 'url' ? '↗ Open' : '▶ Play') : ''}
      ${ri?.kind === 'item' && it ? mi('ciboth', '▶ Introduction, then meditation') : ''}
      ${ri && ri.kind !== 'missing' ? mi('ciintro', ri.kind === 'url' ? '↗ Open the introduction' : '▶ Introduction only') : ''}
      ${ra && ra.kind !== 'missing' ? mi('cialt', '⇄ ' + esc(ci.altLabel || 'Alternate')) : ''}
      ${it ? mi('ciqueue', '＋ Add to queue') + mi('cinext', '⏭ Play next') : ''}
      ${ci.note ? mi('cinote', S.openNotes.has(ci.id) ? '✎ Hide note' : '✎ Show note') : ''}
      ${it && !it.virtual && curProfile().playlists.length ? `${mi('ctxpl', '☰ Add to a playlist…')}${S.ctxPl ? `<div class="plpick">${curProfile().playlists.map(x => mi('addtopl', esc(x.name) + (x.items.includes(it.num) ? ' <span class="mute">· already in</span>' : ''), `data-n="${esc(String(it.num))}" data-id="${x.id}"`)).join('')}</div>` : ''}` : ''}
      <hr>
      ${it?.type === 'drive' && !it.virtual && !it.missing ? mi('offl', hasCopy(it) ? '✓ Kept offline · manage' : '⬇ Keep offline on this device', `data-n="${esc(String(it.num))}"`) : ''}
      ${mi('ciedit', '✎ Edit this meditation')}</li></ul>`;
  } else if (el.matches('li[data-n]')){
    const it = itemByNum(el.dataset.n); if (!it) return;
    title = it.title; sub = (it.type === 'local' ? 'On this device · ' : it.type === 'youtube' ? 'YouTube · ' : 'Google Drive · ') + numLabel(it.num);
    body = ctxItemBtns(it, it.type === 'youtube' || it.type === 'local' || it.missing ? '' : '') + (it.type === 'youtube' || it.type === 'local' || it.missing ? `<button class="mitem" data-act="remove" data-n="${esc(String(it.num))}" style="color:var(--bad)">✕ Remove</button>` : '');
  } else if (el.matches('#queue li')){
    const i = Number(el.dataset.i), q = S.queue[i]; if (!q) return;
    title = q.title; sub = `In the queue · ${i + 1} of ${S.queue.length}`;
    body = `<button class="mitem" data-act="jump" data-i="${i}">▶ Play now</button>
      ${i > S.qi + 1 ? `<button class="mitem" data-act="qnext" data-i="${i}">⏭ Play next</button>` : ''}
      ${S.queue.length > 1 ? `<button class="mitem" data-act="qremove" data-i="${i}" style="color:var(--bad)">✕ Remove from the queue</button>` : ''}`;
  } else if (el.matches('li.plrow')){
    const pl = curProfile().playlists.find(x => x.id === el.dataset.plid); if (!pl) return;
    const o = plOffline(pl);
    title = pl.name; sub = `${pl.items.length} item${pl.items.length === 1 ? '' : 's'}`;
    body = `<button class="mitem" data-act="playpl" data-id="${pl.id}">▶ Play</button>
      <button class="mitem" data-act="plshuffle" data-id="${pl.id}">🔀 Play shuffled</button>
      <button class="mitem" data-act="plloop" data-id="${pl.id}">🔁 Play on repeat</button>
      <button class="mitem" data-act="plqueue" data-id="${pl.id}">＋ Add all to the queue</button>
      ${o.canSave.length ? `<button class="mitem" data-act="saveoffpl" data-id="${pl.id}" ${S.offline ? 'disabled' : ''}>⬇ Save offline</button>` : ''}
      <button class="mitem" data-act="editpl" data-id="${pl.id}">✎ Edit</button>`;
  } else return;
  sh.innerHTML = `<div class="grab" aria-hidden="true"></div><div class="ctitle" id="ctx-t">${esc(title)}<small>${esc(sub)}</small></div>${body}<button class="mitem" data-act="ctxclose" style="justify-content:center;color:var(--mute)">Cancel</button>`;
  $('#ctx').hidden = false; try { navigator.vibrate?.(12); } catch {}
  setTimeout(() => sh.querySelector('.mitem:not([disabled])')?.focus({ preventScroll: true }), 30);
}
const ctxKey = el => el ? [el.dataset.ci, el.dataset.n, el.dataset.i, el.dataset.plid].join('|') : '';
function closeCtx(){ $('#ctx').hidden = true; S.ctxPl = false; }
document.addEventListener('click', e => { if (e.target.id === 'ctx') closeCtx(); else { const b = e.target.closest('#ctx [data-act]'); if (b && !['ctxpl', 'ctxclose'].includes(b.dataset.act)) setTimeout(closeCtx); } });
/* queue helpers */
function playNext(it, label){
  if (!it) return;
  if (!S.queue.length){ startQueue([it], label || it.title, { via: 'next' }); return; }
  S.queue.splice(S.qi + 1, 0, it); renderPlayer(); qSave(); toast(`“${it.title}” plays next`);
}
function enqueueItem(it, label){
  if (!it) return;
  if (!S.queue.length){ startQueue([it], label || it.title, { via: 'add' }); return; }
  S.queue.push(it); renderPlayer(); qSave(); toast(`“${it.title}” added to the queue · ${S.queue.length - S.qi - 1} up next`);
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  fnon: async () => { if (S.focusAct) S.focusAct.on = true; focusNoteHide(); },
  fnrun: async () => { if (S.focusAct) S.focusAct.on = true; focusNoteHide(); runFocus(false); },
  fnskip: async () => { if (S.focusAct) S.focusAct.on = false; focusNoteHide(); },
  fntoday: async () => { store.set(prefKey('focusnotoday'), localKey(new Date())); if (S.focusAct) S.focusAct.on = false; focusNoteHide(); toast('No Focus reminders until tomorrow'); },
  fndone: async () => focusNoteHide(),
  fnrunoff: async () => { focusNoteHide(); runFocus(true); },
  fnkeep: async () => { if (S.focusAct) S.focusAct.kept = true; focusNoteHide(); },
  calm: async (b, { e, a, n, i, p }) => { setCalm(true); },
  focusoff: async (b, { e, a, n, i, p }) => { runFocus(true); },
  focuson: async (b, { e, a, n, i, p }) => { if (S.br?.running && !S.br.paused) brPause(); runFocus(); },
  focusboth: async (b, { e, a, n, i, p }) => { S.showBothFocus = true; render(); },
  calmexit: async (b, { e, a, n, i, p }) => { S.minimized = true; setCalm(false); },   // ⌄ minimises to the floating window / bar
});
onChange(async e => {
  if (e.target.id === 'focusbtn'){ store.set('fp_focusbtn', e.target.checked ? '1' : null); renderPlayer(); return true; }
});
onChange(async e => {
  if (e.target.id === 'focusremind'){ store.set(prefKey('focusremind'), e.target.checked ? '1' : null); toast(e.target.checked ? 'You\'ll get a Focus reminder when a practice starts and ends' : 'Focus reminders off'); return true; }
  if (e.target.id === 'focusname'){ store.set('fp_focusname', e.target.value.trim() || null); return true; }
});
onChange(async e => {
  if (e.target.id === 'focusoffname'){ store.set('fp_focusoffname', e.target.value.trim() || null); return true; }
});

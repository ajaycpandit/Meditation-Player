/* ---------- rendering ---------- */
function showGate(kind, msg){
  $('#app').hidden = true;
  const g = $('#gate'); g.hidden = false;
  const H = {
    setup: `<h2>One setup step left</h2><p>Open <code>index.html</code> and paste your Google OAuth Client ID into <code>CLIENT_ID</code>. The README walks through it.</p>`,
    nosw: `<h2>Browser not supported</h2><p>This browser can't stream Drive videos (no service worker support). Try Chrome, Edge, Firefox or Safari, and make sure the page is opened over https.</p>`,
    signin: `<img class="gatelogo" src="icons/icon.svg" alt=""><h2>Meditation Player</h2><p class="mute">Sign in with the Google account that has access to the family video folder.</p><p><button class="btn pri" data-act="signin">Sign in with Google</button>
      ${store.get('fp_hascache') ? ' <button class="btn" data-act="gooffline">Use offline</button>' : ''}</p>`,
    offlinenone: `<h2>You're offline</h2><p class="mute">The player needs to be opened once while online on this device before it can work offline.</p><p><button class="btn pri" onclick="location.reload()">Try again</button></p>`,
    folder: `<h2>Choose the video folder</h2><p class="mute">Paste the link to the Google Drive folder that holds your .mp4 files.</p><div class="row"><input id="folderin" placeholder="https://drive.google.com/drive/folders/…"><button class="btn pri" data-act="setfolder">Use folder</button></div>`,
    loading: `<p class="mute">Loading your library…</p>`,
    swfail: `<h2>Drive playback can't start</h2><p class="warn">${esc(msg)}</p><p class="mute">If the message mentions 404, upload <code>sw.js</code> next to <code>index.html</code>.</p><p><button class="btn pri" onclick="location.reload()">Reload</button></p>`,
    error: `<h2>Couldn't open the folder</h2><p class="warn">${esc(msg)}</p><p class="mute">Check the folder is shared with this Google account as <b>Editor</b>.</p><div class="row"><button class="btn pri" data-act="retry">Try again</button><button class="btn" data-act="changefolder">Change folder</button></div>`,
    profile: () => `<h2>Who's watching?</h2>
      <ul class="list">${S.cfg.profiles.map(p => `<li><button class="btn" style="flex:1;text-align:left" data-act="pickprofile" data-id="${p.id}">${esc(p.name)}</button></li>`).join('') || '<li class="mute">No profiles yet.</li>'}</ul>
      <div class="row" style="margin-top:1rem"><input id="newprof" placeholder="New profile name"><button class="btn pri" data-act="createprofile">Create</button></div>`
  };
  const h = H[kind]; g.innerHTML = typeof h === 'function' ? h() : h;
}
function showApp(){ $('#gate').hidden = true; $('#app').hidden = false; render();
  const pid = S.profileId; if (S.ptOpenedFor !== pid){ S.ptOpenedFor = pid; setTimeout(async () => { await ptSeed(); if (S.profileId === pid) ptMaybeShow(); }, 900); } }   // Jeevan Sutra: a card when the app opens

function srcLabel(it){
  if (it.type === 'youtube') return 'YouTube';
  if (it.type === 'local') return it.media === 'audio' ? 'Audio' : 'Video';
  return it.media === 'audio' ? 'Audio' : 'Drive';
}
function itemRow(it, actions){
  const localNote = it.type !== 'local' ? '' : !S.localIds.has(it.id) ? ` <span class="warn">(copy cleared by the browser)</span> <button class="btn sm" data-act="localre" data-id="${esc(it.id)}">Add it again</button>` : '';
  const th = rowThumb(it, '', String(it.num)), vh = th ? ' vh' : '';   // with a picture, the number sits on it and the source chip steps aside (the section already says where files come from)
  return `<li data-n="${esc(String(it.num))}"${th ? ' class="hasthumb"' : ''}>${th}<span class="num${vh}">${it.num}</span><span class="src ${it.type === 'youtube' ? 'yt' : ''}${vh}">${srcLabel(it)}</span>
    <span class="t" title="${esc(it.title)}">${esc(it.title)}${localNote}${it.missing ? ' <span class="warn">(missing from Drive)</span>' : ''}${hasCopy(it) ? (copyOld(it) ? ' <span class="src offl old" title="The file in Drive has changed since this copy was saved">offline · older copy</span>' : ' <span class="src offl" title="Kept on this device — plays without internet">offline ✓</span>') : ''}${it.noDownload ? ' <span class="src" title="Downloads are turned off for this file; it plays in Google Drive\'s own viewer">view-only</span>' : ''}</span><span class="acts">${actions}</span></li>`;
}
/* Mouse users (Windows, Mac): a plain wheel scrolls a sideways row (shelves, tiles, chips) while the pointer is over it,
   since those rows hide their scrollbars. Only when the row can still move that way; otherwise the page scrolls. */
window.addEventListener('wheel', e => {
  if (e.shiftKey || e.ctrlKey || Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
  let el = e.target instanceof Element ? e.target : null;
  while (el && el !== document.body){
    if (el.scrollWidth > el.clientWidth + 4){ const ox = getComputedStyle(el).overflowX;
      if ((ox === 'auto' || ox === 'scroll') && el.scrollHeight <= el.clientHeight + 4){
        const max = el.scrollWidth - el.clientWidth, d = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
        if ((d > 0 && el.scrollLeft < max - 1) || (d < 0 && el.scrollLeft > 1)){ el.scrollLeft += d; e.preventDefault(); }
        return; } }
    el = el.parentElement; }
}, { passive: false });
/* Drop-down ⋯ menus open upward when there isn't room below them on the screen */
function fitMenus(){
  const navB = document.querySelector('body.newnav nav.tabs, nav.tabs'), bottomBar = navB && getComputedStyle(navB).position === 'fixed' ? navB.offsetHeight : 0;
  document.querySelectorAll('.menu').forEach(m => { if (!m.offsetParent) return; m.classList.remove('up'); m.style.maxHeight = '';
    const owner = m.parentElement?.getBoundingClientRect(); if (!owner) return;
    const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrh')) || 64, h = m.scrollHeight;
    const below = innerHeight - bottomBar - owner.bottom - 12, above = owner.top - top - 12;
    if (h <= below) return;                                   // fits below: as before
    const up = above > below; if (up) m.classList.add('up');  // otherwise the side with more room…
    if (h > (up ? above : below)) m.style.maxHeight = Math.max(160, up ? above : below) + 'px';   // …and it scrolls inside if it still doesn't fit
  });
}
/* Keep the floating catalog bar just under the header (its height changes with font size and wrapping). */
function setHeaderVar(){ const h = document.querySelector('header.top'), sb = $('#subbar'); if (!h?.offsetHeight) return; const st = document.documentElement.style;
  const nv = $('nav.tabs'), topTabs = nv && getComputedStyle(nv).position === 'sticky' ? nv.offsetHeight + 10 : 0;   // Classic on wide screens: tabs pinned at the top
  // wide screens: the tabs sit at the top, so the strip with a page's own tabs (Practice, Me…) goes under them, not above
  if (sb && nv){ if (topTabs){ if (nv.nextElementSibling !== sb) nv.after(sb); } else if (h.nextElementSibling !== sb) h.after(sb); }
  st.setProperty('--navtop', topTabs + 'px');
  st.setProperty('--hdronly', h.offsetHeight + 'px'); st.setProperty('--hdrh', h.offsetHeight + (sb && !sb.hidden ? sb.offsetHeight : 0) + topTabs + 'px'); }
// a page's top tabs (the first .mesw in the view, or a ‹ back button) move into the sticky strip under the header
function placeSubbar(){
  const sb = $('#subbar'), v = $('#view'); if (!sb || !v) return;
  const first = v.firstElementChild, take = first && ((first.classList.contains('mesw') && !first.classList.contains('jmode')) || first.classList.contains('backbtn') || first.classList.contains('pxbar') || first.classList.contains('pxrow'));
  sb.innerHTML = ''; if (take) sb.appendChild(first);
  sb.hidden = !take || (first.classList.contains('mesw') && getComputedStyle(first).display === 'none');
  pxCenter(); gtBookWatch?.();
}
function markStuck(){
  const t = document.querySelector('.cattools'); if (!t) return;
  const top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrh')) || 0;
  t.classList.toggle('stuck', t.getBoundingClientRect().top <= top + 1 && window.scrollY > 0);
}
{ let raf = 0; window.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; markStuck(); }); }, { passive: true }); }
window.addEventListener('resize', () => { setHeaderVar(); markStuck(); });
if (window.ResizeObserver) new ResizeObserver(setHeaderVar).observe(document.querySelector('header.top'));
/* Every redraw rebuilds the screen, so lists that were scrolled (sideways rows of tiles, chips, inner lists) would jump
   back to the start whenever something finished in the background (sync, a channel check, pictures loading).
   Remember each scrolled element by its id or class and position among its twins, and put it back after. */
function scrollSnap(){
  const v = $('#view'); if (!v) return null; const seen = {}, out = [];
  for (const el of v.querySelectorAll('*')){ const sig = el.id ? '#' + el.id : el.tagName + '.' + (el.getAttribute('class') || ''), i = seen[sig] = (seen[sig] ?? -1) + 1;
    if (el.scrollLeft || el.scrollTop) out.push([sig, i, el.scrollLeft, el.scrollTop]); }
  return out;
}
function scrollRestore(snap){
  if (!snap?.length) return; const v = $('#view'); if (!v) return; const want = new Map(snap.map(([s, i, x, y]) => [s + '|' + i, [x, y]])), seen = {};
  for (const el of v.querySelectorAll('*')){ const sig = el.id ? '#' + el.id : el.tagName + '.' + (el.getAttribute('class') || ''), i = seen[sig] = (seen[sig] ?? -1) + 1, w = want.get(sig + '|' + i);
    if (w){ el.scrollLeft = w[0]; el.scrollTop = w[1]; S.scrollRestoredAt = performance.now(); } }
}
function render(){ const snap = scrollSnap(); renderView(); scrollRestore(snap); }
function renderView(){
  applyTheme();
  if (!S.cfg || $('#app').hidden) return;
  const p = curProfile();
  $('#profchip').textContent = p ? '👤 ' + p.name : 'Profile';
  $('#offchip').hidden = !S.offline;
  document.body.classList.toggle('newnav', navStyle() !== 'classic' && navStyle() !== 'simple');
  if (navStyle() !== 'classic'){ renderNav(p); const vk = viewKey(); if (vk === 'history' || vk === 'settings') foldCards($('#view'), vk); ytBadge(); placeSubbar(); renderPlayer(); setHeaderVar(); markStuck(); return; }
  if (!$('nav.tabs [data-tab=play]')) $('nav.tabs').innerHTML = CLASSIC_TABS;
  document.body.classList.remove('simplemode');
  document.querySelectorAll('nav.tabs button').forEach(b => { const on = b.dataset.tab === S.tab || (b.dataset.tab === 'play' && S.tab === 'library') || (b.dataset.tab === 'me' && ['history', 'journal', 'settings'].includes(S.tab)); b.classList.toggle('on', on); on ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
  const v = $('#view');
  if (S.tab !== 'play') document.body.classList.remove('has-sel');
  const filesw = () => `<div class="mesw" role="group" aria-label="Play">${[['play', 'Catalog'], ['library', 'Files']].map(([k, l]) => `<button data-act="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  if (S.tab === 'play') v.innerHTML = filesw() + viewPlay(p);
  else if (S.tab === 'library') v.innerHTML = filesw() + viewLibrary();
  else if (S.tab === 'playlists') v.innerHTML = S.editing ? viewEditor() : viewPlaylists(p);
  else if (S.tab === 'calendar') v.innerHTML = viewCalendar(p);
  else if (S.tab === 'breathe') v.innerHTML = viewBreathe(p, S.psub || 'all');
  else if (S.tab === 'journal') v.innerHTML = meSwitch() + viewJournal(p);
  else if (S.tab === 'history') v.innerHTML = meSwitch() + viewHistory(p);
  else v.innerHTML = meSwitch() + viewSettings(p);
  if (S.tab === 'history' || S.tab === 'settings') foldCards(v, S.tab);
  if (!document.getElementById('catbody')) ytCommitSeen();   // left the page with the YouTube channels
  ytBadge();
  renderPlayer();
  placeSubbar(); setHeaderVar(); markStuck(); fitMenus();
}
/* ---------- navigation styles (per profile on this device) ----------
   classic = the original five tabs. A–E are the layouts from the demo; simple = one screen of big buttons.
   S.ntab is the highlighted bottom tab; S.tab stays the underlying view key the rest of the app already uses
   ('play', 'playlists', 'library', 'breathe' + S.psub, 'journal', 'history', 'settings', and the new
   'today', 'now', 'progress', 'explore', 'phome', 'simple'). */
const NAV_ICON = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"/>',
  listen: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4.5" height="6.5" rx="1.8"/><rect x="16.5" y="14" width="4.5" height="6.5" rx="1.8"/>',
  practice: '<path d="M12 20c-4 0-8-2-9-6 3-1 6 0 9 3 3-3 6-4 9-3-1 4-5 6-9 6z"/><path d="M12 17c-2-3-2-7 0-11 2 4 2 8 0 11z"/>',
  journal: '<path d="M6 3h11a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M9 8h7M9 12h7"/>',
  me: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  explore: '<rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/>',
  progress: '<path d="M4 20V11M10 20V5M16 20v-7M21.5 20h-19"/>',
  start: '<path d="M8 5.5v13l11-6.5z"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>'
};
const NAVS = {
  A: { name: 'A · By activity', tabs: [['today', 'Today'], ['listen', 'Listen'], ['practice', 'Practice'], ['calendar', 'Calendar'], ['me', 'Me']] },
  B: { name: 'B · Four tabs', tabs: [['today', 'Today'], ['explore', 'Explore'], ['calendar', 'Calendar'], ['me', 'Me']] },
  C: { name: 'C · Start button', tabs: [['today', 'Today'], ['listen', 'Listen'], ['start', 'Start'], ['calendar', 'Calendar'], ['me', 'Me']] },
  D: { name: 'D · Progress', tabs: [['practice', 'Practice', 'breathe:all'], ['listen', 'Listen'], ['calendar', 'Calendar'], ['progress', 'Progress'], ['me', 'Me']] },
  E: { name: 'E · Day rhythm', tabs: [['today', 'Now', 'now'], ['listen', 'Listen'], ['practice', 'Practice'], ['calendar', 'Calendar'], ['me', 'Me']] }
};
let CLASSIC_TABS = '';
addEventListener('DOMContentLoaded', () => { CLASSIC_TABS = $('nav.tabs')?.innerHTML || ''; });
const navStyle = () => { const v = store.get(prefKey('nav')); return v === 'simple' || NAVS[v] ? v : 'classic'; };
// the pages inside each bottom tab (sub-switch along the top)
function navSubs(nav, tab){
  if (tab === 'listen') return [['play', 'Catalog'], ['playlists', 'Playlists'], ['library', 'Files']];
  if (tab === 'practice') return [['breathe:all', 'Practice']];   // one entry: the Practice page draws its own row of tabs
  if (tab === 'me') return { A: [['history', 'History'], ['journal', 'Journal'], ['settings', 'Settings']], B: [['history', 'History'], ['library', 'Files'], ['settings', 'Settings']], C: [['history', 'History'], ['journal', 'Journal'], ['breathe:all', 'Practice'], ['settings', 'Settings']], D: [['settings', 'Settings']], E: [['history', 'History'], ['journal', 'Journal'], ['settings', 'Settings']] }[nav];
  return null;
}
const viewKey = () => S.tab === 'breathe' ? 'breathe:' + (S.psub || 'all') : S.tab;
const navNorm = k => String(k).startsWith('breathe:') ? 'breathe:all' : k;   // every Practice tab counts as the Practice page
function setView(k){ const [t, sub] = k.split(':'); S.tab = t; S.psub = sub || null; S.editing = null; }
function navHome(nav, tab){ const def = NAVS[nav].tabs.find(x => x[0] === tab); const subs = navSubs(nav, tab); return (S.nlast || {})[nav + tab] || def?.[2] || (subs ? subs[0][0] : tab); }
function renderNav(p){
  const nav = navStyle(), v = $('#view');
  document.body.classList.toggle('simplemode', nav === 'simple');
  if (nav === 'simple'){ $('nav.tabs').innerHTML = ''; S.tab = 'simple'; v.innerHTML = viewSimpleNav(p); return; }
  const tabs = NAVS[nav].tabs;
  // keep the highlighted tab in step when something else changed the view (e.g. "Write in journal")
  const owns = (t, k) => { const subs = navSubs(nav, t); const home = tabs.find(x => x[0] === t)?.[2] || t; return navNorm(k) === navNorm(home) || (subs || []).some(x => navNorm(x[0]) === navNorm(k)) || (S.drill && S.drillFrom === t); };
  if (!S.navBooted){ S.navBooted = true; S.ntab = tabs[0][0]; S.drill = null; setView(navHome(nav, S.ntab)); }   // the app opens on the first tab
  if (!S.ntab || !tabs.some(x => x[0] === S.ntab) || !owns(S.ntab, viewKey())){
    const hit = tabs.find(([t]) => t !== 'start' && owns(t, viewKey()));
    // not on any tab (e.g. Journal in layout B): open it inside Explore / the Practice home instead
    const dt = !hit && tabs.find(([t, , home]) => (DRILL_KEYS[home || t] || []).map(navNorm).includes(navNorm(viewKey())));
    if (hit){ S.ntab = hit[0]; S.drill = null; }
    else if (dt){ S.ntab = dt[0]; S.drillFrom = dt[0]; S.drill = dt[0] === 'explore' ? 'Explore' : 'Practice'; }
    else { S.ntab = tabs[0][0]; S.drill = null; setView(navHome(nav, S.ntab)); } }
  $('nav.tabs').innerHTML = tabs.map(([k, l]) => k === 'start' ? `<button data-act="startsheet" class="fab" aria-label="Start a practice"><svg class="ti" viewBox="0 0 24 24" aria-hidden="true">${NAV_ICON.start}</svg><span>Start</span></button>`
    : `<button data-act="ntab" data-tab="${k}" class="${S.ntab === k ? 'on' : ''}" ${S.ntab === k ? 'aria-current="page"' : ''}><svg class="ti" viewBox="0 0 24 24" aria-hidden="true">${NAV_ICON[k]}</svg><span>${l}</span></button>`).join('');
  const subs = navSubs(nav, S.ntab), k = viewKey();
  const head = S.drill ? `<button class="btn sm backbtn" data-act="ndrillback">‹ ${esc(S.drill)}</button>`
    : subs && subs.length > 1 ? `<div class="mesw nsw" role="tablist" aria-label="${esc(tabs.find(x => x[0] === S.ntab)?.[1] || '')}">${subs.map(([sk, l]) => `<button role="tab" data-act="nsub" data-k="${sk}" class="${navNorm(sk) === navNorm(k) ? 'on' : ''}" aria-selected="${navNorm(sk) === navNorm(k)}">${l}</button>`).join('')}</div>` : '';
  v.innerHTML = head + viewFor(p, k);
}
function viewFor(p, k){
  const [t, sub] = k.split(':');
  switch (t){
    case 'play': return viewPlay(p);
    case 'library': return viewLibrary();
    case 'playlists': return S.editing ? viewEditor() : viewPlaylists(p);
    case 'calendar': return viewCalendar(p);
    case 'breathe': return viewBreathe(p, sub || 'all');
    case 'journal': return viewJournal(p);
    case 'history': return viewHistory(p);
    case 'settings': return viewSettings(p);
    case 'today': return viewDay(p, false);
    case 'now': return viewDay(p, true);
    case 'progress': return viewProgress(p);
    case 'explore': return viewTiles(p, 'Explore', DRILL_KEYS.explore);
    case 'phome': return (continueCard() || '') + viewTiles(p, `${greet()}, ${esc(p.name)}`, DRILL_KEYS.phome);
  }
  return '';
}
const DRILL_KEYS = { explore: ['play', 'playlists', 'breathe:pts', 'breathe:gita', 'breathe:aff', 'breathe:jap', 'breathe:med', 'breathe:yoga', 'breathe:br', 'breathe:snd', 'journal'], phome: ['play', 'breathe:pts', 'breathe:aff', 'breathe:jap', 'breathe:yoga', 'breathe:br', 'journal'] };
const greet = () => { const h = new Date().getHours(); return h < 4 ? 'Good evening' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
const lastBreath = p => { const e = [...profileHistory(p)].reverse().find(x => String(x.ref).startsWith('breath:')); const k = e && e.ref.slice(7); return BREATHS[k] ? k : 'anulom'; };
function todayStatus(p){
  const t = localKey(new Date()), aff = affDays(p).has(t), jt = japToday(p), jg = japTarget() * japSize(), br = brDays(p).has(t), bk = lastBreath(p);
  return { aff, jt, jg, br, bk, plans: plansFor(p, t) };
}
function viewDay(p, rhythm){
  const st = todayStatus(p), h = new Date().getHours(), part = !rhythm ? null : h >= 4 && h < 12 ? 'morning' : h < 17 ? 'day' : 'evening';
  const dot = ok => `<span class="tdot ${ok ? 'ok' : ''}" aria-hidden="true">${ok ? '✓' : ''}</span>`;
  const row = (ok, title, sub, btn, extra = '') => `<li class="trow">${dot(ok)}<span class="t"><b>${title}</b><span class="mute">${sub}</span>${extra}</span>${btn}</li>`;
  const go = (label, act, more = '') => `<button class="btn sm ${label === '▶' ? 'pri' : ''}" data-act="${act}" ${more}>${label}</button>`;
  const rows = {
    aff: row(st.aff, '✨ Affirmations', st.aff ? 'Done today' : `Quick · one per area · ${pxFmt(pxAffSecs('quick'))}`, st.aff ? go('Again', 'affstartq') : go('▶', 'affstartq')),
    jap: row(st.jt >= st.jg, '📿 Jap · ' + esc(japMantra(p).name), `${st.jt.toLocaleString()} of ${st.jg.toLocaleString()}${pxJapSecs(st) ? ' · ' + pxFmt(pxJapSecs(st)) + ' left' : ''}`, go(japCur() ? '▶ Continue' : '▶', 'japgo'), `<span class="tbar"><i style="width:${Math.min(100, st.jt / st.jg * 100)}%"></i></span>`),
    br: row(st.br, '🌬 ' + BREATHS[st.bk].name, st.br ? 'Done today' : `${Math.max(1, Math.round(brTotal(st.bk) / 60))} min${brStreak(p) ? ` · ${brStreak(p)}-day streak` : ''}`, go(st.br ? 'Again' : '▶', 'brstart', `data-k="${st.bk}"`)),
    pl: st.plans.map(({ pl }) => row(false, '🎧 ' + esc(pl.name), `Today's playlist · ${pl.items.length} item${pl.items.length === 1 ? '' : 's'}${pxPlText(pl) ? ' · ' + pxPlText(pl) : ''}`, go('▶', 'playpl', `data-id="${pl.id}"`))).join(''),
    jr: row(false, '📖 Journal', (part === 'morning' ? 'Set an intention for today' : 'Tonight\'s page') + ' · ≈ 5 min', go('Write', 'gojournal'))
  };
  const order = !rhythm ? ['aff', 'jap', 'br', 'pl', 'jr'] : { morning: ['aff', 'br', 'jr', 'pl', 'jap'], day: ['jap', 'pl', 'br', 'aff', 'jr'], evening: ['jr', 'br', 'jap', 'pl', 'aff'] }[part];
  const done = [st.aff && 'Affirmations', st.br && BREATHS[st.bk].name, st.jt >= st.jg && 'Jap'].filter(Boolean);
  return `<p class="mute tdate">${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}${rhythm ? ' · ' + { morning: 'start the day', day: 'a pause in the day', evening: 'wind down' }[part] : ''}</p>
    <h2 class="serif thead">${greet()}, ${esc(p.name)}</h2>
    ${continueCard() || ''}
    ${typeof festTodayCard === 'function' ? festTodayCard(p) : ''}
    ${typeof shCircleCard === 'function' ? shCircleCard(p) : ''}
    <div class="card"><h2 class="tdayh">${rhythm ? 'Suggested now' : 'Your day'}${pxLeftHTML(p)}</h2><ul class="list tlist">${order.map(k => rows[k]).join('')}</ul></div>
    ${rhythm && done.length ? `<div class="card"><h2>Done today</h2><p style="margin:0">${done.join(' · ')}</p></div>` : ''}`;
}
const NTILE = { 'breathe:pts': ['🪷', 'Jeevan Sutra', 'Principles to live by'], 'breathe:yoga': ['🧘', 'Yoga', 'Guided sessions'], play: ['🎧', 'Catalog', 'Play by number'], 'breathe:gita': ['📖', 'Gita', 'Cards and all 18 chapters'], 'breathe:med': ['🕉', 'Meditate', 'Silent sitting, Ānāpānasati, Chakra'], 'breathe:snd': ['🎶', 'Sounds', 'Drones, Indian music, rain'], playlists: ['🎵', 'Playlists', 'Your playlists & calendar'], 'breathe:aff': ['✨', 'Affirmations', ''], 'breathe:jap': ['📿', 'Jap Mala', ''], 'breathe:br': ['🌬', 'Breathe', ''], journal: ['📖', 'Journal', 'Today\'s page'] };
function viewTiles(p, title, keys){
  const st = todayStatus(p), sub = { 'breathe:aff': st.aff ? 'Done today ✓' : 'Today\'s affirmations', 'breathe:jap': `${st.jt} of ${st.jg}`, 'breathe:br': brStreak(p) ? `${brStreak(p)}-day streak` : 'Daily breathing', play: st.plans[0] ? 'Today: ' + st.plans[0].pl.name : NTILE.play[2] };
  return `<h2 class="serif thead">${title}</h2><div class="ntiles">${keys.map(k => `<button class="ntile" data-act="ndrill" data-k="${k}"><span class="ic" aria-hidden="true">${NTILE[k][0]}</span><b>${NTILE[k][1]}</b><span class="mute">${esc(sub[k] ?? NTILE[k][2])}</span></button>`).join('')}</div>`;
}
function viewProgress(p){
  const hist = profileHistory(p), wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const mins = wk.map(d => Math.round(hist.filter(e => localKey(new Date(e.at)) === localKey(d)).reduce((a, e) => a + (e.heard || 0), 0) / 60));
  const mx = Math.max(10, ...mins), m0 = new Date(); m0.setDate(1); m0.setHours(0, 0, 0, 0);
  const month = Math.round(hist.filter(e => new Date(e.at) >= m0).reduce((a, e) => a + (e.heard || 0), 0) / 60);
  const lt = Object.values(japData(p).totals || {}).reduce((a, n) => a + n, 0) + Object.values(japPendingTotals()).reduce((a, n) => a + n, 0);
  return `<h2 class="serif thead">Your progress</h2>
    <div class="pstats"><div><b>${streakDays(p)}</b><span>day streak</span></div><div><b>${month >= 60 ? Math.floor(month / 60) + 'h ' + (month % 60) + 'm' : month + 'm'}</b><span>this month</span></div><div><b>${lt.toLocaleString()}</b><span>lifetime jap</span></div></div>
    <div class="card"><h2>Minutes, last 7 days</h2><div class="pbars">${mins.map((m, i) => `<div><span class="mute">${m || ''}</span><i style="height:${Math.max(3, m / mx * 100)}%"></i>${DAYS[wk[i].getDay()][1].slice(0, 2)}</div>`).join('')}</div></div>
    ${japLifeTable(p, '') ? `<div class="card">${japLifeTable(p, '').replace('<details class="japlife">', '<details class="japlife" open>')}</div>` : ''}
    <div class="card row" style="justify-content:space-between"><span><b>Journal</b> <span class="mute">· calendar, search and past entries</span></span><button class="btn sm" data-act="gojournal">Open</button></div>
    ${viewHistory(p)}`;
}
function viewSimpleNav(p){
  const st = todayStatus(p), pl = st.plans[0]?.pl || p.playlists[0];
  const big = (c, ic, t, s, act, more = '') => `<button class="sbig" style="--c:${c}" data-act="${act}" ${more}><span class="ic" aria-hidden="true">${ic}</span><span><b>${t}</b><small>${s}</small></span></button>`;
  return `<h2 class="serif thead">Namaste, ${esc(p.name)}</h2>${continueCard() || ''}<div class="sgrid">
    ${pl ? big('#f0c46a', '🎧', esc(pl.name), `${pl.items.length} to listen to`, 'playpl', `data-id="${pl.id}"`) : big('#f0c46a', '🎧', 'Listen', 'Play by number', 'simplelisten')}
    ${big('#7fd1a6', '🌬', BREATHS[st.bk].name, st.br ? 'Done today ✓' : `${Math.max(1, Math.round(brTotal(st.bk) / 60))} minutes`, 'brstart', `data-k="${st.bk}"`)}
    ${big('#e6a34a', '📿', 'Jap mala', `${st.jt} of ${st.jg} today`, 'japgo')}
    ${big('#f2a0b8', '✨', 'Affirmations', st.aff ? 'Done today ✓' : 'About 2 minutes', 'affstartq')}</div>
    <p class="mute" style="text-align:center;margin-top:1.2rem;font-size:.85rem"><button class="linkbtn" data-act="simpleexit">Change how the app looks</button></p>`;
}
function closeStartSheet(){ const sh = $('#startsheet'); if (!sh || sh.hidden) return; sh.classList.remove('open'); setTimeout(() => { sh.hidden = true; }, 200); }
function startSheetHTML(p){
  const st = todayStatus(p), c = continueEntry();
  const t = (ic, n, s, act, more = '') => `<button class="ntile" data-act="${act}" ${more}><span class="ic" aria-hidden="true">${ic}</span><b>${n}</b><span class="mute">${s}</span></button>`;
  return `<div class="grab" aria-hidden="true"></div><h2 class="serif" style="margin:.2rem 0 .7rem">Start</h2><div class="ntiles">
    ${qResumePlan() ? t('▶', 'Resume', esc(qResumePlan().label), 'qresume') : c ? t('▶', 'Continue', esc(c.it.title), 'sheetcontinue') : ''}
    ${t('✨', 'Affirmations', st.aff ? 'Done ✓ · again' : 'Quick · 2 min', 'affstartq')}
    ${t('📿', 'Jap mala', `${st.jt} of ${st.jg}`, 'japgo')}
    ${t('🧘', 'Yoga', 'Guided sessions', 'yogo')}
    ${t('🌬', BREATHS[st.bk].name, `${Math.max(1, Math.round(brTotal(st.bk) / 60))} min`, 'brstart', `data-k="${st.bk}"`)}
    ${st.plans.slice(0, 2).map(({ pl }) => t('🎧', esc(pl.name), 'Today\'s playlist', 'playpl', `data-id="${pl.id}"`)).join('')}
    ${t('🔔', 'Silent sit', 'Bells only', 'brstart', 'data-k="silent"')}</div>`;
}
/* ---------- layouts (per profile on this device) ----------
   Home screen: classic | simple (number pad) | journey.  Player: standard | calm (immersive). */
const prefKey = k => `fp_${k}_${S.folderId}_${S.profileId}`;
const homeLayout = () => { const v = store.get(prefKey('layout')); return ['simple', 'journey', 'today', 'shelves'].includes(v) ? v : 'classic'; };
const calmPref = () => store.get(prefKey('pstyle')) === 'calm' && plLayout() !== 'F';   // the Full screen layout replaces opening in Calm view (Calm view stays under More)
function setCalm(on){
  const qb = $('#queuebox');
  if (on && !S.calm) S.qWasOpen = qb.open;
  S.calm = !!on && !!curItem();
  qb.open = S.calm ? true : !!S.qWasOpen;
  document.body.classList.toggle('imm', S.calm);
  if (!S.calm){ S.breath = false; $('#breath').hidden = true; }
  syncImm();
}
function syncImm(){
  updateMini();
  const pp = $('#immpp'); if (!pp) return;
  const paused = isPaused();
  pp.innerHTML = paused ? '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>' : '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  pp.setAttribute('aria-label', paused ? 'Play' : 'Pause');
  const it = curItem();
  $('#immsrc').textContent = !it ? 'Calm view' : S.fromCopy || it.type === 'local' ? 'Playing from this device' : it.type === 'youtube' ? 'Playing from YouTube' : 'Playing from Google Drive';
  $('#breath').hidden = !(S.calm && S.breath && $('#drvframe').hidden);
}
/* Simple: a big number pad, the chosen file's name, one Play button, recent numbers. */
function recentNums(p){
  const seen = new Set(), out = [];
  for (const e of profileHistory(p).sort((a, b) => String(b.at).localeCompare(String(a.at)))){
    const it = itemByRef(e.ref); if (!it || it.virtual || seen.has(it.num)) continue;
    seen.add(it.num); out.push(it.num); if (out.length >= 4) break;
  }
  return out;
}
function padSummary(){
  const txt = S.pad || '';
  if (!txt) return { n: '—', empty: true, t: 'Type a number', s: 'Use D for files saved on this device' };
  const { nums } = parseNumbers(txt.replace(/,$/, ''));
  const items = nums.map(itemByNum);
  if (!nums.length) return { n: txt, t: '', s: '' };
  if (nums.length === 1){
    const it = items[0];
    if (!it) return { n: txt, t: 'No file with this number', s: '', bad: true };
    return { n: txt, t: it.title, s: !playable(it) ? (S.offline ? 'Needs internet' : 'Not on this device') : hasCopy(it) || it.type === 'local' ? 'Plays without internet ✓' : it.type === 'youtube' ? 'YouTube' : '' };
  }
  const ok = items.filter(Boolean);
  return { n: txt, t: `${ok.length} file${ok.length === 1 ? '' : 's'} in a row`, s: ok.slice(0, 3).map(i => i.title).join(' · ') + (ok.length > 3 ? ' …' : '') };
}
function viewSimple(p){
  const sm = padSummary(), rec = recentNums(p);
  const k = (v, label = v, cls = '') => `<button data-act="pad" data-k="${v}" class="${cls}" aria-label="${label === v ? v : label}">${label}</button>`;
  return `${continueCard()}
  <div class="card padcard"><h2>Play a number</h2>
    <div class="paddisp" aria-live="polite"><span class="pn ${sm.empty ? 'empty' : ''}">${esc(sm.n)}</span>${sm.t ? `<span class="pt ${sm.bad ? 'warn' : ''}">${esc(sm.t)}</span>` : ''}${sm.s ? `<span class="ps">${esc(sm.s)}</span>` : ''}</div>
    <div class="keypad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => k(String(n))).join('')}${k('D', 'D', 'k2')}${k('0')}${k('back', '⌫', 'kx')}${k(',', '＋ another', 'k2')}${k('clear', 'Clear', 'k2 kx')}</div>
    <button class="btn pri padplay" data-act="padplay" ${sm.empty || sm.bad ? 'disabled' : ''}>▶ Play${sm.empty ? '' : ' ' + esc(S.pad.replace(/,$/, ''))}</button>
    ${rec.length ? `<p class="mute" style="margin:1.1rem 0 0;font-size:.9rem">Played recently</p><div class="recentrow">${rec.map(n => `<button class="btn" data-act="padrecent" data-n="${esc(String(n))}">${esc(String(n))}</button>`).join('')}</div>` : ''}
  </div>
  ${p.playlists.length ? `<div class="card"><h2>${esc(p.name)}'s playlists</h2><ul class="list">${p.playlists.map(pl => `<li><span class="t">${esc(pl.name)} <span class="mute">· ${pl.items.length}</span>${plResumeNote(pl)}</span><button class="btn sm" data-act="playpl" data-id="${pl.id}">▶ Play</button></li>`).join('')}</ul></div>` : ''}`;
}
/* Journey: one catalog section as a path — done, next, still to come. */
function profileHistory(p){
  let pend = []; try { pend = readPending(); } catch {}
  const ids = new Set(p.history.map(e => e.id));
  return [...p.history, ...pend.filter(e => !ids.has(e.id))];
}
function viewJourney(p){
  const secs = (S.cfg.catalog?.sections || []).filter(sec => sec.items.some(ci => ci.link));
  if (!secs.length) return `${continueCard()}<div class="card"><h2>Journey</h2><p class="mute">Give some catalog meditations a link (Classic home screen → ⋯ → Edit catalog) and they'll appear here as a path.</p></div>`;
  const want = store.get(prefKey('jsec'));
  const sec = secs.find(x => x.id === want) || secs.reduce((a, b) => b.items.filter(c => c.link).length > a.items.filter(c => c.link).length ? b : a);
  const hist = profileHistory(p), doneAt = {};
  for (const e of hist) if (sessionCounts(e) && (!doneAt[e.ref] || String(e.at) > String(doneAt[e.ref].at))) doneAt[e.ref] = e;
  const rows = sec.items.map(ci => { const r = ciMain(ci), ref = r?.kind === 'item' ? playRef(r.item) : null; return { ci, r, ref, done: ref ? doneAt[ref] : null }; });
  const linked = rows.filter(x => x.ref), done = linked.filter(x => x.done);
  const nextRow = rows.find(x => x.ref && !x.done && (x.r.item.virtual ? !S.offline : playable(x.r.item)));
  const dot = (x, cls = '') => `<span class="jdot ${x.done ? 'done' : ''} ${cls}">${x.done ? '✓' : esc(x.ci.part ? x.ci.part.replace(/^part\s*/i, '') : '·')}</span>`;
  const sub = x => x.done ? `${relDay(x.done.at).replace('played ', 'done ')}${x.done.mood ? ' · ' + moodFace(x.done.mood) : ''}` : x.ref ? (x.r.item.virtual ? (S.offline ? 'needs internet' : '') : !playable(x.r.item) ? (S.offline ? 'needs internet' : 'not on this device') : hasCopy(x.r.item) || x.r.item.type === 'local' ? 'offline ✓' : '') : 'no link yet';
  const row = (x, cls) => `<li class="ci ${cls}" data-sec="${sec.id}" data-ci="${x.ci.id}" data-ref="${esc(x.ref || '')}">${dot(x)}<span class="jt"><span>${esc(x.ci.part || '')}${sub(x) ? ' · ' + sub(x) : ''}</span><b>${esc(x.ci.title)}</b></span>${x.ref ? `<button class="btn sm" data-act="ciplay" aria-label="Play ${esc(x.ci.title)}">▶</button>` : ''}</li>`;
  const before = nextRow ? rows.slice(0, rows.indexOf(nextRow)) : rows, after = nextRow ? rows.slice(rows.indexOf(nextRow) + 1) : [];
  const hasIntro = nextRow && resolveLink(nextRow.ci.intro)?.kind === 'item';
  const pct = linked.length ? Math.round(100 * done.length / linked.length) : 0;
  return `${continueCard()}
  <div class="card"><h2>Your journey</h2>
    ${secs.length > 1 ? `<div class="jchips" role="group" aria-label="Series">${secs.map(x => `<button class="chip ${x.id === sec.id ? 'on' : ''}" data-act="jsec" data-id="${x.id}" aria-pressed="${x.id === sec.id}">${esc(x.title)}</button>`).join('')}</div>` : ''}
    <div class="big serif" style="font-size:1.7rem;line-height:1.1">${esc(sec.title)}</div>
    <div class="jprog"><div class="bar"><i style="width:${pct}%"></i></div><span class="mute" style="font-size:.85rem">${done.length} of ${linked.length} done</span></div>
    ${before.length ? (before.length > 3 ? `<details class="jdone"><summary>${before.length} before this</summary><ul class="jlist">${before.slice(0, -2).map(x => row(x, '')).join('')}</ul></details><ul class="jlist">${before.slice(-2).map(x => row(x, '')).join('')}</ul>` : `<ul class="jlist">${before.map(x => row(x, '')).join('')}</ul>`) : ''}
    ${nextRow ? `<div class="jnext"><ul class="jlist"><li class="ci" data-sec="${sec.id}" data-ci="${nextRow.ci.id}" data-ref="${esc(nextRow.ref)}">${dot(nextRow)}<div class="jt"><div class="eye">Next${nextRow.ci.part ? ' · ' + esc(nextRow.ci.part) : ''}</div><h3>${esc(nextRow.ci.title)}</h3>${sub(nextRow) ? `<span>${sub(nextRow)}</span>` : ''}
        <div class="row">${hasIntro ? `<button class="btn pri" data-act="ciboth">▶ Play with intro</button><button class="btn" data-act="ciplay">Skip intro</button>` : `<button class="btn pri" data-act="ciplay">▶ Play</button>`}${nextRow.ci.alt ? `<button class="btn" data-act="cialt">${esc(nextRow.ci.altLabel || 'Alternate')}</button>` : ''}</div></div></li></ul></div>`
      : `<p class="ok" style="margin:.8rem 0">${linked.length && done.length === linked.length ? '🎉 You\'ve done every meditation in this series.' : 'Nothing playable next on this device.'}</p>`}
    ${after.length ? `<ul class="jlist">${after.map(x => row(x, 'later')).join('')}</ul>` : ''}
  </div>
  <div class="card quickbar"><label for="quick">Play by number</label>
    <input id="quick" inputmode="numeric" placeholder="e.g. 3, 7, 12 · 4-9 · D2" value="${esc(S.quick)}">
    <button class="btn pri" data-act="quickplay">▶ Play</button></div>`;
}
/* ---------- mini player: stays in view on every tab while the full player is scrolled away ---------- */
S.playerSeen = true;
if (window.IntersectionObserver) new IntersectionObserver(es => { S.playerSeen = es[0].isIntersecting; updateMini(); }, { threshold: 0.15 }).observe(document.getElementById('player'));
function updateMini(){
  try { plFullSync(); } catch {}   // full-screen player (layout F) on or off
  const m = $('#mini'); if (!m) return;
  const it = curItem(), show = !!it && !S.calm && !$('#player').hidden && (!S.playerSeen || !!S.minimized);
  m.hidden = !show; document.body.classList.toggle('has-mini', show);
  miniWin(show);
  if (!show) return;
  m.querySelector('.mini-num').textContent = it.virtual ? '▶' : String(it.num);
  m.querySelector('.mini-t b').textContent = it.title;
  m.querySelector('.mini-t small').textContent = `${S.queue.length > 1 ? `${S.qi + 1} of ${S.queue.length} · ` : ''}${S.qLabel && S.qLabel !== it.title ? S.qLabel : 'Tap to open the player'}`;
  const paused = isPaused(), pp = $('#minipp');
  pp.innerHTML = paused ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
  pp.setAttribute('aria-label', paused ? 'Play' : 'Pause');
  miniProgress();
}
function miniProgress(){
  const it = curItem(), bar = document.querySelector('#mini .mini-bar i'); if (!it || !bar || $('#mini').hidden) return;
  let t = 0, d = 0;
  if (it.type === 'youtube'){ try { t = ytPlayer.getCurrentTime(); d = ytPlayer.getDuration(); } catch {} } else { const v = $('#vid'); t = v.currentTime; d = v.duration; }
  bar.style.width = d > 0 && isFinite(d) ? Math.min(100, 100 * t / d) + '%' : '0%';
}
setInterval(miniProgress, 1000);
/* ---------- playlists: how much is ready offline, and save it all in one go ---------- */
function plOffline(pl){
  let ready = 0, canSave = [], net = 0, total = 0;
  for (const n of pl.items){ const it = itemByNum(n); if (!it) continue; total++;
    if (it.type === 'local' ? isHere(it) : hasCopy(it)) ready++;
    else if (it.type === 'drive' && !it.missing && !it.noDownload) canSave.push(it);
    else net++; }
  return { ready, total, canSave: [...new Map(canSave.map(i => [i.id, i])).values()], net };
}
function offStat(pl){
  const o = plOffline(pl); if (!o.total) return '';
  if (o.ready === o.total) return ` · <span class="ok offstat">all offline ✓</span>`;
  return ` · <span class="mute offstat">${o.ready} of ${o.total} offline</span>`;
}
async function saveAllOffline(pl){
  const { canSave, net } = plOffline(pl);
  if (!canSave.length) return toast(net ? 'The rest are YouTube or view-only files — they need internet' : 'Already all offline ✓', 4500);
  if (S.offline) return toast('You\'re offline — connect to save copies from Drive', 4000);
  const mb = canSave.reduce((a, it) => a + (Number(it.size) || 0), 0);
  if (!confirm(`Save ${canSave.length} file${canSave.length === 1 ? '' : 's'} from "${pl.name}" on this device${mb ? ` (${fmtBytes(mb)})` : ''}?\n\nKeep the app open until it finishes.${net ? `\n\n${net} other file${net === 1 ? ' is' : 's are'} YouTube or view-only and will still need internet.` : ''}`)) return;
  let ok = 0;
  S.batch = { n: canSave.length, i: 0, name: pl.name };
  for (const it of canSave){
    S.batch.i++;
    if (hasCopy(it)){ ok++; continue; }
    if (S.batch.stop) break;
    if (await downloadCopy(it)) ok++;
  }
  const stopped = S.batch.stop; S.batch = null;
  toast(stopped ? `Stopped — ${ok} saved` : ok === canSave.length ? `"${pl.name}" is ready offline ✓` : `${ok} of ${canSave.length} saved — see Library ⋯ → Keep offline for the others`, 6000);
  render();
}
/* ---------- section jump chips (Classic catalog) ---------- */
function jumpToSection(id){
  if (S.collapsed.has(id)){ S.collapsed.delete(id); store.set('fp_collapsed', JSON.stringify([...S.collapsed])); rerenderCatalog(); }
  const el = document.getElementById('sec-' + id); if (!el) return;
  const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrh')) || 0, tools = document.querySelector('.cattools')?.offsetHeight || 0;
  scrollTo({ top: el.getBoundingClientRect().top + scrollY - hdr - tools - 8, behavior: 'smooth' });
}
/* ---------- Today home ---------- */
function streakDays(p){
  const days = new Set(profileHistory(p).filter(sessionCounts).map(e => localKey(new Date(e.at))));
  let n = 0; const d = new Date(); if (!days.has(localKey(d))) d.setDate(d.getDate() - 1);
  while (days.has(localKey(d))){ n++; d.setDate(d.getDate() - 1); }
  return n;
}
function viewToday(p){
  const now = new Date(), h = now.getHours(), dn = DAYS[now.getDay()][1];
  const greet = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  const plans = plansFor(p, localKey(now)), st = streakDays(p);
  const week = profileHistory(p).filter(e => sessionCounts(e) && Date.now() - new Date(e.at) < 7 * 864e5);
  const mins = Math.round(week.reduce((a, e) => a + (e.heard || 0), 0) / 60);
  return `<div class="hello"><div class="d">${dn} · ${now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</div><h1>${greet}, ${esc(p.name)}</h1></div>
  ${continueCard()}
  ${rightNowCard(p)}
  <div class="statrow"><div class="card"><b>${st} day${st === 1 ? '' : 's'}</b><span>streak</span></div><div class="card"><b>${week.length} · ${mins} min</b><span>sessions this week</span></div></div>
  ${programCard(p)}
  ${plans.length ? `<div class="card today"><h2>Planned for today</h2>
    ${plans.map(({ pl }) => `<div class="row todayrow"><span class="big serif" style="flex:1;font-size:1.35rem">${esc(pl.name)} <span class="mute" style="font-family:inherit;font-size:.86rem">· ${pl.items.length}${offStat(pl)}</span></span>
      <button class="btn pri" data-act="playpl" data-id="${pl.id}">▶ Play</button></div>`).join('')}</div>` : ''}
  ${p.playlists.length ? `<div class="card"><h2>${esc(p.name)}'s playlists</h2><ul class="list">${p.playlists.map(pl => `<li><span class="t">${esc(pl.name)} <span class="mute">· ${pl.items.length}</span>${offStat(pl)}</span><button class="btn sm" data-act="playpl" data-id="${pl.id}">▶ Play</button></li>`).join('')}</ul></div>` : ''}
  <div class="card quickbar"><label for="quick">Play by number</label>
    <input id="quick" inputmode="numeric" placeholder="e.g. 3, 7, 12 · 4-9 · D2" value="${esc(S.quick)}">
    <button class="btn pri" data-act="quickplay">▶ Play</button></div>
  ${S.todayCat ? viewCatalog() : `<p style="text-align:center;margin:1.2rem 0"><button class="btn" data-act="todaycat">Browse all meditations</button></p>`}`;
}
/* ---------- Shelves home: rows to browse ---------- */
const TILE = ['#2b3a7a', '#1f4b5c', '#43356e', '#2e2a63', '#263f6b', '#3a2f5c', '#1d4a4a', '#4a3346'];
function viewShelves(p){
  const cat = S.cfg.catalog; if (!cat) return '';
  const curRef = curItem() ? playRef(curItem()) : '';
  const hist = profileHistory(p), played = new Set(hist.map(e => e.ref));
  const all = [];
  cat.sections.forEach(sec => sec.items.forEach(ci => { const r = ciMain(ci); if (r?.kind === 'item') all.push({ sec, ci, r, ref: playRef(r.item), ok: r.item.virtual ? !S.offline : playable(r.item) }); }));
  if (!all.length) return `${continueCard()}<div class="card"><h2>Browse</h2><p class="mute">Give catalog meditations a link (Classic home screen → ⋯ → Edit catalog) and they'll appear here in rows.</p></div>`;
  const q = (S.shelfQ || '').trim().toLowerCase();
  const hit = x => !q || `${x.ci.part} ${x.ci.title} ${x.sec.title} ${x.r.item.num}`.toLowerCase().includes(q);
  const card = (x, i) => { const off = x.r.item.type === 'local' || hasCopy(x.r.item);
    return `<li class="ci shelfcard ${x.ref === curRef ? 'now' : ''}" data-sec="${x.sec.id}" data-ci="${x.ci.id}" data-ref="${esc(x.ref)}"><button class="tile" data-act="ciplay" ${x.ok ? '' : 'disabled'} aria-label="Play ${esc(x.ci.title)}">
      <span class="art" style="background:${TILE[i % TILE.length]}"><span>${esc(String(x.r.item.virtual ? '↗' : x.r.item.num))}</span><small>${off ? 'offline ✓' : !x.ok ? (S.offline ? 'needs internet' : '') : ''}</small></span>
      <b>${esc(x.ci.title)}</b><span class="m">${esc(x.ci.part || x.sec.title)}</span></button></li>`; };
  const shelf = (key, title, list) => { list = list.filter(hit); if (!list.length) return '';
    return `<div class="shelfhead"><h2>${esc(title)}</h2>${list.filter(x => x.ok).length > 1 ? `<button class="btn sm" data-act="shelfplay" data-k="${esc(key)}">▶ Play all</button>` : ''}</div><ul class="shelf">${list.slice(0, 24).map(card).join('')}</ul>`; };
  const h = new Date().getHours(), period = h < 12 ? 'morning' : h >= 17 ? 'evening' : null;
  S.shelves = {};
  const defs = [];
  if (period) defs.push(['now', period === 'morning' ? 'For this morning' : 'For this evening', all.filter(x => x.ci.when.includes(period))]);
  defs.push(['lie', 'Lying down · bedtime', all.filter(x => x.ci.pose.includes('lie'))]);
  defs.push(['off', 'Ready offline ✓', all.filter(x => x.r.item.type === 'local' || hasCopy(x.r.item))]);
  defs.push(['new', 'Not tried yet', all.filter(x => !played.has(x.ref))]);
  cat.sections.forEach(sec => defs.push(['sec:' + sec.id, sec.title, all.filter(x => x.sec === sec)]));
  defs.forEach(([k, , list]) => { S.shelves[k] = list.filter(hit).filter(x => x.ok).map(x => asQueued(x.r.item, x.ci.title)); });
  return `${continueCard()}
  <div class="row" style="margin:1rem 0 0"><input id="shelfq" type="search" placeholder="Search meditations…" value="${esc(S.shelfQ || '')}" aria-label="Search meditations"></div>
  ${defs.map(([k, t, list]) => shelf(k, t, list)).join('') || '<div class="card"><p class="mute">Nothing matches.</p></div>'}
  ${p.playlists.length ? `<div class="shelfhead"><h2>${esc(p.name)}'s playlists</h2></div><div class="card" style="margin-top:0"><ul class="list">${p.playlists.map(pl => `<li><span class="t">${esc(pl.name)} <span class="mute">· ${pl.items.length}</span>${offStat(pl)}</span><button class="btn sm" data-act="playpl" data-id="${pl.id}">▶ Play</button></li>`).join('')}</ul></div>` : ''}`;
}
/* ---------- speed per meditation ---------- */
const fileRateKey = () => `fp_rates_${S.folderId}_${S.profileId}`;
function fileRates(){ try { return JSON.parse(store.get(fileRateKey()) || '{}') || {}; } catch { return {}; } }
function fileRate(it){ const r = it && fileRates()[refOf(it)]; return RATES.includes(r) ? r : null; }
/* ---------- dated backup into the Drive folder ---------- */
async function backupToDrive(){
  if (S.offline) return toast('You\'re offline — connect to save a backup to Drive', 4000);
  if (!tokenValid()) return withToken(backupToDrive);
  const name = `meditation-player-backup-${dateStamp()}.html`, b = 'fp' + uid();
  const meta = { name, parents: [S.folderId], mimeType: 'text/html', description: 'Meditation Player backup — open in a browser, or use Settings → Backup → Restore.' };
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n${backupHtml(S.cfg)}\r\n--${b}--`;
  toast('Saving a backup to Drive…', 20000);
  try {
    const r = await api(`${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id,name,webViewLink`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body });
    const f = await r.json();
    S.lastDriveBackup = { name: f.name, link: f.webViewLink, at: Date.now() };
    toast(`Saved "${f.name}" in the Drive folder ✓`, 5000); render();
  } catch (e){
    toast(/insufficient|permission|403/i.test(e.message) ? 'You don\'t have permission to add files to this Drive folder — download the backup instead' : 'Couldn\'t save to Drive: ' + e.message, 6000);
  }
}

/* Foldable cards (History, Settings): tap a card's title to fold it to just the title. Remembered on this device. */
const foldSet = () => { try { return new Set(JSON.parse(store.get('fp_folded') || '[]')); } catch { return new Set(); } };
/* Settings: every section starts folded (a list of headings) and stays as you left it; History: cards start open. */
const sOpenSet = () => { try { return new Set(JSON.parse(store.get('fp_sopen') || '[]')); } catch { return new Set(); } };
function settingsOpenCard(key, open = true){ const s = sOpenSet(), f = foldSet(); open ? (s.add(key), f.delete(key)) : (s.delete(key), f.add(key));
  store.set('fp_sopen', s.size ? JSON.stringify([...s]) : null); store.set('fp_folded', f.size ? JSON.stringify([...f].slice(-200)) : null); }
const isFolded = (scope, key) => scope !== 'settings' ? foldSet().has(key) : sOpenSet().has(key) ? false : foldSet().has(key) ? true : !window.PT_SOPEN;   // never touched: folded (PT_SOPEN: set only by the test suite)
/* Settings: a line icon in a tinted circle on each card's title (colour, SVG inside a 24×24 box) */
const SET_ICONS = {
  'Profile': ['#8fb3ff', '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'],
  'Playlists': ['#f4a261', '<path d="M4 6h11M4 12h11M4 18h7"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M20 17.5V8l-2.5.8"/>'],
  'YouTube channels': ['#ff7b7b', '<rect x="3" y="6" width="18" height="12" rx="3.5"/><path d="M10.2 9.6v4.8l4.2-2.4z"/>'],
  'Phone voice': ['#7fd1a6', '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>'],
  'Family link': ['#e9c46a', '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'],
  'Appearance': ['#c9a0ff', '<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.6-.8 1.6-1.6 0-.9-.7-1.4-.7-2.3 0-.9.8-1.6 1.7-1.6H17a4 4 0 0 0 4-4C21 6.8 17 3 12 3z"/><circle cx="7.5" cy="11.5" r="1"/><circle cx="10" cy="7.3" r="1"/><circle cx="15" cy="7.6" r="1"/>'],
  'Opening card': ['#ffb38a', '<path d="M3 18h18M6.5 18a5.5 5.5 0 0 1 11 0M12 5v3M5.2 9.2l2 2M18.8 9.2l-2 2"/>'],
  'Voices for reading aloud': ['#6fd3e0', '<path d="M4 10v4M8 7v10M12 4v16M16 8v8M20 11v2"/>'],
  'Do Not Disturb': ['#a3a8ff', '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'],
  'Backup': ['#8fd18f', '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 10a4 4 0 0 1-1 8"/><path d="M12 12v8M9 15l3-3 3 3"/>'],
  'Account': ['#d9b38c', '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M14.5 8.5l2 2"/>'],
};
function foldCards(v, scope){
  v.querySelectorAll('.card').forEach(c => {
    if (c.parentElement.closest('.card')) return;
    const h = c.querySelector(':scope > h2, :scope > * > h2'); if (!h) return;
    const head = h.parentElement === c ? h : h.parentElement;
    const key = scope + ':' + h.textContent.replace(/\d+/g, '#').replace(/\s+/g, ' ').trim().slice(0, 60), folded = isFolded(scope, key);
    head.classList.add('foldhead'); h.classList.add('foldh'); h.dataset.act = 'cardfold'; c.dataset.fold = key;
    if (scope === 'settings'){ const ic = SET_ICONS[h.textContent.trim()]; if (ic && !h.querySelector('.sico')) h.insertAdjacentHTML('afterbegin', `<span class="sico" style="--ic:${ic[0]}" aria-hidden="true"><svg viewBox="0 0 24 24">${ic[1]}</svg></span>`); }
    h.insertAdjacentHTML('beforeend', `<button class="foldbtn" data-act="cardfold" aria-expanded="${!folded}" aria-label="${folded ? 'Show' : 'Fold'} this card"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>`);
    c.classList.toggle('folded', folded);
  });
}
onAct({
  cardfold: async b => {
    const c = b.closest('.card'); if (!c?.dataset.fold) return;
    const on = !c.classList.contains('folded'), btn = c.querySelector('.foldbtn');
    c.classList.toggle('folded', on);
    if (btn){ btn.setAttribute('aria-expanded', String(!on)); btn.setAttribute('aria-label', (on ? 'Show' : 'Fold') + ' this card'); }
    if (c.dataset.fold.startsWith('settings:')) settingsOpenCard(c.dataset.fold, !on);
    else { const set = foldSet(); on ? set.add(c.dataset.fold) : set.delete(c.dataset.fold); store.set('fp_folded', set.size ? JSON.stringify([...set].slice(-200)) : null); }
  },
  foldall: async b => { const open = b.dataset.open === '1';
    document.querySelectorAll('#view .card[data-fold^="settings:"]').forEach(c => { c.classList.toggle('folded', !open); settingsOpenCard(c.dataset.fold, open);
      const btn = c.querySelector('.foldbtn'); if (btn){ btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', (open ? 'Fold' : 'Show') + ' this card'); } }); },
});

/* ---------- floating mini window: while the mini bar shows, the video itself shrinks into a window you can drag
   to any corner. The same player is restyled (never moved), so nothing reloads or restarts. Audio has no window.
   YouTube's window is at least 200×200 px (YouTube's rule for embedded players). ---------- */
const MW_KEY = 'fp_miniwin';
S.mwHidden = null;   // ref of the item whose picture you hid (it comes back for the next item)
function mwHasPicture(){
  const it = curItem(); if (!it) return false;
  if (!$('#ytwrap').hidden || !$('#drvframe').hidden) return true;
  return $('#audioart').hidden && $('#breath').hidden && it.media !== 'audio' && !S.pipOn;
}
function miniWin(show){
  const st = $('#stage'), it = curItem();
  const on = show && mwHasPicture() && S.mwHidden !== (it && refOf(it));
  $('#player').classList.toggle('pmin', !!S.minimized && show);   // minimised: the player's page area folds away, only the window/bar stay
  if (on === st.classList.contains('mwin')){ if (on){ mwHold(); mwPlace(); } return; }
  if (on){
    mwHold(); st.classList.add('mwin'); $('#minictl').hidden = false; mwPlace();
  } else {
    st.classList.remove('mwin', 'mwyt', 'mwdrag'); st.style.left = st.style.top = st.style.width = st.style.height = ''; $('#minictl').hidden = true;
    $('#stagehold')?.remove();
  }
  mwPipBtn();
}
function mwHold(){   // keeps the page from jumping when the stage leaves it (not needed when the whole player is folded away)
  const st = $('#stage'), h = $('#stagehold');
  if (S.minimized){ h?.remove(); return; }
  if (!h){ const d = document.createElement('div'); d.id = 'stagehold'; d.style.height = (st.classList.contains('mwin') ? Math.round(st.parentElement.offsetWidth * 9 / 16) : st.offsetHeight) + 'px'; st.before(d); }
}
function mwSize(){
  const yt = !$('#ytwrap').hidden, w = Math.round(Math.min(Math.max(innerWidth * .56, 220), 360));
  return { w, h: yt ? Math.max(200, Math.round(w * 9 / 16)) : Math.round(w * 9 / 16), yt };
}
function mwBounds(){
  const top = (document.querySelector('header')?.getBoundingClientRect().bottom || 0) + 8;
  const m = $('#mini'), mb = m && !m.hidden ? m.getBoundingClientRect().top : innerHeight - 8;
  return { top, bottom: mb - 8, left: 8, right: innerWidth - 8 };
}
function mwPlace(x, y){
  const st = $('#stage'), { w, h, yt } = mwSize(), b = mwBounds();
  st.classList.toggle('mwyt', yt); st.style.width = w + 'px'; st.style.height = h + 'px';
  let corner = store.get(MW_KEY) || 'br';
  if (x == null){ x = corner[1] === 'l' ? b.left : b.right - w; y = corner[0] === 't' ? b.top : b.bottom - h; }
  st.style.left = Math.round(Math.min(Math.max(x, b.left), b.right - w)) + 'px';
  st.style.top = Math.round(Math.min(Math.max(y, b.top), Math.max(b.top, b.bottom - h))) + 'px';
}
addEventListener('resize', () => { if ($('#stage').classList.contains('mwin')) mwPlace(); });
/* drag: anywhere on the window; a tap (no movement) opens the player; let go and it snaps to the nearest corner */
(() => {
  const go = document.querySelector('#minictl .mwgo'); if (!go) return;
  let d = null;
  go.addEventListener('pointerdown', e => { const st = $('#stage'); d = { x: e.clientX, y: e.clientY, l: st.offsetLeft, t: st.offsetTop, moved: false }; go.setPointerCapture(e.pointerId); });
  go.addEventListener('pointermove', e => { if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 8) return; d.moved = true; $('#stage').classList.add('mwdrag'); mwPlace(d.l + dx, d.t + dy); });
  const end = e => { if (!d) return; const moved = d.moved; d = null; const st = $('#stage'); st.classList.remove('mwdrag');
    if (!moved) return;
    e.preventDefault(); go.dataset.dragged = '1'; setTimeout(() => delete go.dataset.dragged, 350);
    const r = st.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    store.set(MW_KEY, (cy < innerHeight / 2 ? 't' : 'b') + (cx < innerWidth / 2 ? 'l' : 'r')); mwPlace(); };
  go.addEventListener('pointerup', end); go.addEventListener('pointercancel', end);
  go.addEventListener('click', e => { if (go.dataset.dragged){ e.stopPropagation(); e.preventDefault(); } }, true);
})();
/* Picture in picture (your own videos, played by this app's player — not YouTube or Google's player) */
const pipVid = () => $('#vid');
// iPhone: the element itself says whether PiP is allowed (it isn't in the home-screen app — only in Safari)
const pipOK = () => { const v = pipVid(); if (!v || S.pipNo) return false;
  if (typeof v.webkitSupportsPresentationMode === 'function') return v.webkitSupportsPresentationMode('picture-in-picture');
  return !!(document.pictureInPictureEnabled && v.requestPictureInPicture && !v.disablePictureInPicture); };
const pipHomeApp = () => !!(navigator.standalone || matchMedia('(display-mode: standalone)').matches);
const pipWhyNot = () => pipHomeApp() ? 'The iPhone doesn\'t allow Picture in Picture in the home-screen app — open the site in Safari to use it there.' : 'This browser doesn\'t allow Picture in Picture for this video.';
function mwPipBtn(){
  const it = curItem(), own = !!it && (it.type === 'drive' || it.type === 'local') && $('#drvframe').hidden && $('#audioart').hidden && it.media !== 'audio';
  const ok = own && pipOK();
  const b = $('#pipbtn'); if (b){ b.hidden = !ok; b.setAttribute('aria-pressed', String(!!S.pipOn)); }
  const m = $('#mwpip'); if (m) m.hidden = !ok;
}
async function pipToggle(){
  const v = pipVid();
  try {
    if (S.pipOn){ if (document.pictureInPictureElement) await document.exitPictureInPicture(); else v.webkitSetPresentationMode?.('inline'); return; }
    if (v.requestPictureInPicture && document.pictureInPictureEnabled) await v.requestPictureInPicture();
    else v.webkitSetPresentationMode('picture-in-picture');
  } catch (e){
    if (e?.name === 'NotSupportedError' || /does not support/i.test(e?.message || '')){ S.pipNo = true; mwPipBtn(); toast(pipWhyNot(), 6000); }   // don't offer it again this session
    else toast('Picture in Picture didn\'t start' + (e?.message ? ` (${e.message})` : '') + '.', 4000);
  }
}
(() => {
  const v = pipVid(); if (!v) return;
  const set = on => { S.pipOn = on; mwPipBtn(); updateMini(); };
  v.addEventListener('enterpictureinpicture', () => set(true));
  v.addEventListener('leavepictureinpicture', () => set(false));
  v.addEventListener('webkitpresentationmodechanged', () => set(v.webkitPresentationMode === 'picture-in-picture'));
  v.addEventListener('loadedmetadata', mwPipBtn);
  /* Float by itself when you leave the app (Settings → Playlists). Browsers that support it do this from the
     attribute alone; otherwise the app asks as it goes to the background. If the phone says no, it just pauses as before. */
  const autoSet = () => { const on = pipAutoOn(); v.autoPictureInPicture = on; v.toggleAttribute('autopictureinpicture', on); };
  autoSet(); S.pipAutoSet = autoSet;
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'hidden' || !pipAutoOn() || S.pipOn || v.paused || v.ended || !pipOK()) return;
    const it = curItem(); if (!it || !(it.type === 'drive' || it.type === 'local') || !$('#drvframe').hidden || !$('#audioart').hidden || it.media === 'audio') return;
    S.pipAutoTried = Date.now();
    try {
      if (v.requestPictureInPicture && document.pictureInPictureEnabled) v.requestPictureInPicture().catch(() => {});
      else v.webkitSetPresentationMode?.('picture-in-picture');
    } catch {}
  });
})();
function pipAutoOn(){ return store.get('fp_pipauto') !== '0'; }
onAct({
  minimize: async () => { S.minimized = true; if (S.calm) setCalm(false); else updateMini(); },
  pip: async () => pipToggle(),
  mwpip: async () => pipToggle(),
  mwhide: async () => { const it = curItem(); S.mwHidden = it ? refOf(it) : null; miniWin(false); toast('Picture hidden — still playing. Tap the bar to open the player.', 3000); },
});
onChange(async e => {
  if (e.target.id !== 'pipautoset') return false;
  store.set('fp_pipauto', e.target.checked ? null : '0'); S.pipAutoSet?.();
  toast(e.target.checked ? 'Videos will float when you leave the app (if the phone allows it)' : 'Videos will pause when you leave the app');
  return true;
});

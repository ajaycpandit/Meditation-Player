/* =================== MODERN LOOK (Settings → Appearance → Look) ===================
   A second look on top of the same data and buttons: Classic is untouched, Modern restyles every screen through
   body.look-modern (css/app.css, "modern look") and gives Play (classic home) and Playlists their own layouts:
   a hero card, picture tiles, rings and one main button. Per profile on this device, like the colour scheme.
   Tiles show a picture where there is one (your own picture, a YouTube thumbnail, a frame saved from a video
   you played) and otherwise generated art: a colour by category with a simple drawn motif. */
const lookKey = k => S.profileId ? `fp_${k}_${S.folderId}_${S.profileId}` : `fp_${k}_last`;
const lookGet = (k, d) => store.get(lookKey(k)) || store.get(`fp_${k}_last`) || d;
function lookSet(k, v){ if (S.profileId) store.set(lookKey(k), v); store.set(`fp_${k}_last`, v); applyLook(); }
const curLook = () => (window.PT_LOOK || lookGet('look', 'classic')) === 'modern' ? 'modern' : 'classic';   // PT_LOOK: tests only
const mPics = () => lookGet('mtiles', 'pics') !== 'colors';
const listThumbs = () => lookGet('lthumb', 'on') !== 'off';   // small pictures at the start of Library and catalog rows (both looks)
/* part: a series label like "Part 4" shown big on the picture (or as a corner badge on a real picture); group: a section
   title, so a whole series shares one colour */
function rowThumb(it, label, part, group){
  if (!listThumbs()) return '';
  let art = mArt(it, label); if (group) art = art.replace(/background:[^"]+"/, `background:${mGrad(group)}"`);
  const m = String(part || '').trim().match(/^(?:part|भाग|ep\.?|episode|day)\s*(\S+)$/i), p = String(part || '').trim();
  return `<span class="lthumb${p ? ' haspart' : ''}" aria-hidden="true">${art}${p ? `<b class="lpart">${esc(m ? m[1] : p)}</b>` : ''}</span>`;
}
function applyLook(){
  const b = document.body; if (!b) return;
  b.classList.toggle('look-modern', curLook() === 'modern');
  b.classList.toggle('m-compact', curLook() === 'modern' && lookGet('mdens', 'roomy') === 'compact');
}
const M_SECS = [['cont', 'Continue'], ['now', 'Right now'], ['prog', 'Practice program'], ['today', 'Today\'s playlists'], ['subl', 'Subliminals'], ['cat', 'Catalog'], ['pls', 'Your playlists']];   // Play by number: # in the catalog toolbar (optional, or always shown from its ⋯ menu)
function mSecs(){   // [[key, on]] in the chosen order; new sections join at the end, switched on
  let s = []; try { s = JSON.parse(lookGet('msec', '[]')); } catch {}
  s = s.filter(([k]) => M_SECS.some(x => x[0] === k));
  for (const [k] of M_SECS) if (!s.some(x => x[0] === k)) s.push([k, true]);
  return s;
}
const mSecSave = s => lookSet('msec', JSON.stringify(s));

/* ---------- pictures ---------- */
const M_GRADS = ['linear-gradient(135deg,#f3d78f,#c98b3a)', 'linear-gradient(160deg,#9fb6d9,#3d5f8f)', 'linear-gradient(180deg,#7fd3d0,#1f6f8b)', 'linear-gradient(135deg,#c3b5f5,#5a4aa8)',
  'linear-gradient(135deg,#f2b8c8,#8f4a68)', 'linear-gradient(135deg,#c7a583,#5c3f2a)', 'linear-gradient(160deg,#9fe0c2,#2f7f6a)', 'linear-gradient(135deg,#f7d9a8,#b9804a)'];
const mHash = s => String(s).split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const mGrad = key => M_GRADS[mHash(key) % M_GRADS.length];
const M_MOTIFS = {   // simple line drawings, by what the title is about
  moon: '<path d="M30 8a16 16 0 1 0 14 22A13 13 0 0 1 30 8z"/>',
  wave: '<path d="M4 26c6-6 10-6 16 0s10 6 16 0 10-6 16 0M4 36c6-6 10-6 16 0s10 6 16 0 10-6 16 0"/>',
  sun: '<circle cx="28" cy="28" r="9"/><path d="M28 6v7M28 43v7M6 28h7M43 28h7M12 12l5 5M39 39l5 5M44 12l-5 5M17 39l-5 5"/>',
  lotus: '<path d="M28 44c-8-4-12-11-12-19 6 2 10 7 12 13 2-6 6-11 12-13 0 8-4 15-12 19zM28 38c-3-6-3-14 0-22 3 8 3 16 0 22z"/>',
  om: '<circle cx="28" cy="28" r="17"/><circle cx="28" cy="28" r="9"/>', note: '<path d="M22 40V14l18-4v26"/><circle cx="18" cy="40" r="4"/><circle cx="36" cy="36" r="4"/>' };
function mMotif(t){ t = String(t).toLowerCase();
  return /sleep|nidra|night|rest|झोप/.test(t) ? 'moon' : /breath|pranay|anulom|ānāpāna|anapana|श्वास/.test(t) ? 'wave' : /yoga|surya|sun|morning/.test(t) ? 'sun'
    : /om\b|mantra|chant|jap|gayatri|ॐ/.test(t) ? 'om' : /music|raga|song|tanpura|flute/.test(t) ? 'note' : 'lotus'; }
async function mLoadPics(){   // your pictures and the saved video frames, once per session
  if (S.mPicsLoaded) return; S.mPicsLoaded = true; S.mPic = {}; S.mArtHave = new Set();
  try { const keys = await idbReq('meta', 'readonly', o => o.getAllKeys());
    for (const k of keys.filter(k => String(k).startsWith('mpic_'))){ const r = await idbGet('meta', k); if (r?.blob) S.mPic[String(k).slice(5)] = URL.createObjectURL(r.blob); } } catch {}
  S.mThumbHave = new Set();
  try { if ('caches' in window){ const c = await caches.open('fp-art'); for (const rq of await c.keys()){ const m = rq.url.match(/art\/(a[0-9a-z]+)\.jpg/); if (m) S.mArtHave.add(m[1]); const d = rq.url.match(/art\/d([\w-]+)\.jpg/); if (d) S.mThumbHave.add(d[1]); } } } catch {}
  render();
}
/* Drive makes its own thumbnail for each video. Keep a copy on this device (fp-art cache, art/d<id>.jpg) so it shows
   offline and after the link expires. Google may refuse the copy (files owned by someone else, or no cross-site access):
   then the link is used while it lasts, and after that the saved frame or the drawn motif. Nothing is sent anywhere. */
const mThumbUrl = l => String(l).replace(/=s\d+(-[a-z]+)?$/, '=s400');
async function mThumbs(){
  if (S.mThumbBusy || !('caches' in window) || !navigator.serviceWorker?.controller || S.offline) return;
  if (!S.mPicsLoaded) await mLoadPics();
  const todo = Object.entries(S.dThumb || {}).filter(([id]) => !S.mThumbHave.has(id)).slice(0, 300); if (!todo.length) return;
  S.mThumbBusy = true; let got = 0, fails = 0;
  try {
    const cache = await caches.open('fp-art');
    const one = async ([id, link]) => {
      if (fails >= 4) return;   // Google isn't allowing copies here: stop asking, the links still show
      try { const r = await fetch(mThumbUrl(link), { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!r.ok || !/^image\//.test(r.headers.get('content-type') || '')) { fails++; return; }
        await cache.put(new URL('art/d' + id + '.jpg', location.href).href, new Response(await r.blob(), { headers: { 'Content-Type': 'image/jpeg' } }));
        S.mThumbHave.add(id); got++; fails = 0;
      } catch { fails++; }
    };
    for (let i = 0; i < todo.length; i += 3) await Promise.all(todo.slice(i, i + 3).map(one));
  } finally { S.mThumbBusy = false; }
  if (got) render();
}
/* the picture for a library item (or a playlist with ref 'pl:<id>'): returns the inside of a tile's art box */
function mArt(it, label, ref){
  if (!S.mPicsLoaded) mLoadPics();
  const r = ref || (it ? refOf(it) : ''), own = S.mPic?.[r], t = label || it?.title || '';
  let img = own || '';
  if (!img && mPics() && it){
    if (it.type === 'youtube') img = `https://i.ytimg.com/vi/${encodeURIComponent(it.id)}/mqdefault.jpg`;
    else if (it.type === 'drive' && navigator.serviceWorker?.controller && S.mThumbHave?.has(it.id)) img = `art/d${it.id}.jpg`;   // Drive's thumbnail, kept on this device
    else if (it.type === 'drive' && S.dThumb?.[it.id]) img = mThumbUrl(S.dThumb[it.id]);   // Drive's thumbnail link (expires after a few hours)
    else if (S.mArtHave?.has(artKey(it))) img = `art/${artKey(it)}.jpg`;
  }
  // the motif is always underneath, so a picture that fails to load (a private or removed YouTube video) leaves the motif, not an empty box
  return `<span class="mart" style="background:${mGrad(t || r)}"><svg class="mmotif" viewBox="0 0 56 56" aria-hidden="true">${M_MOTIFS[mMotif(t)]}</svg>${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</span>`;
}

/* ---------- Play (classic home) ---------- */
function mGreeting(p){
  const h = new Date().getHours(), part = h < 5 ? 'evening' : h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  let tithi = ''; try { const i = pjDayInfo(localKey(new Date()), pjPlace()); tithi = String(pjTithiLong(i)).replace(/<[^>]+>/g, ''); } catch {}
  return `<div class="mhello"><p>${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}${tithi ? ` · <span lang="mr">${esc(tithi)}</span>` : ''}</p><h1>Good ${part}, ${esc(p.name)}</h1></div>`;
}
function mContinue(){
  const r = qResume(), c = continueEntry();
  if (r && (!c || r.refs.includes(c.ref) || r.at >= c.x.at - 60e3)){ const h = qResumeCard(); if (h) return h; }
  if (!c) return '';
  const pct = c.x.d ? Math.round(100 * c.x.t / c.x.d) : 0;
  return `<section class="mhero"><div class="mherotop">${mArt(c.it)}<div><span class="mkick">Continue</span><b>${c.it.virtual ? '' : esc(String(c.it.num)) + ' · '}${esc(c.it.title)}</b>
      <span class="mute">stopped at ${fmtClock(c.x.t)}${c.x.d ? ' of ' + fmtClock(c.x.d) : ''} · ${relDay(c.x.at)}${placeFrom(c.x)}</span></div></div>
    ${pct ? `<div class="mbar" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ''}
    <div class="row"><button class="btn pri" data-act="contplay" data-ref="${esc(c.ref)}">▶ Resume</button><button class="btn" data-act="contclear" data-ref="${esc(c.ref)}">Not now</button></div></section>`;
}
function mTile(art, title, meta, act, attrs, extra = ''){
  return `<div class="mtile"><button class="mtilego" data-act="${act}" ${attrs} aria-label="Play ${esc(title)}">${art}<span class="mplay" aria-hidden="true">▶</span></button><b>${esc(title)}</b>${meta ? `<span class="mute">${meta}</span>` : ''}${extra}</div>`;
}
function mCatalog(){
  const secs = (S.cfg.catalog?.sections || []).map(sec => ({ title: sec.title, rows: sec.items.map(ci => { const r = resolveLink(ci.link); return r?.kind === 'item' ? { ci, it: r.item } : null; }).filter(Boolean) })).filter(s => s.rows.length);
  if (!secs.length) return viewCatalog();
  const cur = Math.min(S.mSec || 0, secs.length), rows = cur ? secs[cur - 1].rows : secs.flatMap(s => s.rows), shown = S.mCatAll ? rows : rows.slice(0, 6);
  return `<section class="msec"><div class="mhead"><h2>Play from the catalog</h2></div>
    <div class="mchips" role="group" aria-label="Section">${['All', ...secs.map(s => s.title)].map((t, i) => `<button data-act="mcatsec" data-k="${i}" aria-pressed="${cur === i}">${esc(t)}</button>`).join('')}</div>
    <div class="mgrid">${shown.map(({ ci, it }) => mTile(mArt(it, ci.title), ci.title, `${it.virtual ? '' : '#' + esc(String(it.num))}${ci.part ? ' · ' + esc(ci.part) : ''}${typeof shIsNew === 'function' && shIsNew(ci) ? ' · ✦ New' : ''}`, 'mplay', `data-n="${esc(String(it.num))}" data-t="${esc(ci.title)}"`)).join('')}</div>
    ${rows.length > 6 ? `<button class="btn mmore" data-act="mcatall">${S.mCatAll ? 'Show fewer' : `Show all ${rows.length}`}</button>` : ''}</section>
    ${viewCatalog()}`;
}
function mPlCover(pl){
  const own = S.mPic?.['pl:' + pl.id], first = pl.items.map(itemByNum).find(Boolean);
  if (own) return `<span class="mart"><img src="${esc(own)}" alt=""></span>`;
  return first ? mArt(first, pl.name, 'pl:' + pl.id).replace(/background:[^"]+"/, `background:linear-gradient(135deg,${plColor(pl)},#1b2147)"`) : `<span class="mart" style="background:linear-gradient(135deg,${plColor(pl)},#1b2147)"></span>`;
}
function viewPlayModern(p){
  const today = plansFor(p, localKey(new Date()));
  const parts = {
    cont: mContinue,
    now: () => rightNowCard(p),
    prog: () => programCard(p),
    today: () => today.length ? `<section class="msec"><div class="mhead"><h2>Today · ${DAYS[new Date().getDay()][1]}</h2></div><div class="mrow">${today.map(({ pl }) => mTile(mPlCover(pl), pl.name, `${pl.items.length} item${pl.items.length === 1 ? '' : 's'}`, 'playpl', `data-id="${pl.id}"`)).join('')}</div></section>` : '',
    subl: () => sbShelf(),
    cat: mCatalog,
    pls: () => p.playlists.length ? `<section class="msec"><div class="mhead"><h2>Your playlists</h2><button class="linkbtn" data-act="tab" data-tab="playlists">See all</button></div><div class="mrow">${p.playlists.map(pl => mTile(mPlCover(pl), pl.name, `${pl.items.length} item${pl.items.length === 1 ? '' : 's'}`, 'playpl', `data-id="${pl.id}"`)).join('')}</div></section>` : '',
    num: () => '',
  };
  // Continue, Right now, Program and Today become one row of small tiles, where the first of them sits (listentop.js)
  const on = mSecs().filter(([, v]) => v).map(([k]) => k), tileKeys = ['cont', 'now', 'prog', 'today'];
  const firstTile = on.find(k => tileKeys.includes(k));
  const tiles = () => { const t = listenTiles(p, on.includes('today') ? parts.today() : ''); if (!on.includes('cont')) t[0].html = ''; if (!on.includes('now')) t[1].html = '';
    if (!on.includes('prog')) t[2].html = on.includes('today') ? parts.today() : ''; else if (!on.includes('today')) t[2].html = programCard(p) || ''; return listenTop(t); };
  return `<div class="mpage">${mGreeting(p)}${on.map(k => k === firstTile ? tiles() : tileKeys.includes(k) ? '' : parts[k]()).join('')}</div>`;
}

/* ---------- Playlists ---------- */
function mPlWhen(p, pl){
  const r = (p.repeats || []).find(x => x.pl === pl.id); if (r) return (REP_FREQ.find(f => f[0] === r.freq) || [, 'Repeats'])[1];
  const days = DAYS.filter(([k]) => (p.schedule?.[k] || []).includes(pl.id)).map(d => d[1].slice(0, 3)); if (days.length) return days.length === 7 ? 'Every day' : days.join(', ');
  return Object.values(p.dated || {}).some(ids => ids.includes(pl.id)) ? 'On dates' : '';
}
function viewPlaylistsModern(p){
  const today = plansFor(p, localKey(new Date())), hero = today[0]?.pl, f = S.mPlF || 'all';
  const list = p.playlists.filter(pl => f === 'all' || (f === 'sched' ? mPlWhen(p, pl) : plOffline(pl).ready === plOffline(pl).total && pl.items.length));
  const heroHTML = hero ? `<section class="mhero mplhero" style="--pc:${plColor(hero)}"><span class="mkick">Today · ${DAYS[new Date().getDay()][1]}</span><b class="mherot">${esc(hero.name)}</b>
      <span class="mute">${hero.items.length} item${hero.items.length === 1 ? '' : 's'}${mPlWhen(p, hero) ? ' · ' + esc(mPlWhen(p, hero)) : ''}</span>
      <div class="mstrip">${hero.items.slice(0, 4).map(n => { const it = itemByNum(n); return it ? mArt(it) : ''; }).join('')}</div>
      <div class="row"><button class="btn pri" data-act="playpl" data-id="${hero.id}">▶ Play all</button>${today.length > 1 ? `<span class="mute">+ ${today.length - 1} more today</span>` : ''}</div></section>` : '';
  return `<div class="mpage"><div class="mtitle"><h1>Playlists</h1><button class="btn pri" data-act="newpl">＋ New</button></div>
    ${heroHTML}
    ${smartShelf(true)}
    <div class="mchips" role="group" aria-label="Show">${[['all', 'All'], ['sched', 'Scheduled'], ['off', 'Kept offline']].map(([k, l]) => `<button data-act="mplf" data-k="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    <ul class="mgrid mplgrid" aria-label="Playlists">${list.map(pl => { const o = plOffline(pl), when = mPlWhen(p, pl), open = S.mPlMenu === pl.id;
      return `<li class="mtile mpl plrow" data-plid="${pl.id}"><button class="mtilego" data-act="playpl" data-id="${pl.id}" aria-label="Play ${esc(pl.name)}">${mPlCover(pl)}${when ? `<em class="mwhen">${esc(when)}</em>` : ''}<span class="mplay" aria-hidden="true">▶</span></button>
        <div class="mplrow"><span><b>${esc(pl.name)}</b><span class="mute">${esc(plMeta(pl, p))}${o.total && o.ready === o.total ? ' · offline ✓' : ''}</span></span>
          <button class="iconbtn" data-act="mplmenu" data-id="${pl.id}" aria-expanded="${open}" aria-label="More for ${esc(pl.name)}">⋯</button></div>
        <div class="plqrow">${plContinue(pl)}<span class="sp"></span>${pl.items.length > 1 ? plQuickBtns(pl.id, pl.name) : ''}</div>
        ${open ? `<div class="mplmenu"><button class="btn sm" data-act="editpl" data-id="${pl.id}">Edit</button>${o.canSave.length ? `<button class="btn sm" data-act="saveoffpl" data-id="${pl.id}" ${S.offline || S.batch ? 'disabled' : ''}>⬇ Save offline</button>` : ''}
          <button class="btn sm" data-act="mpic" data-ref="pl:${pl.id}">🖼 Picture</button>${S.mPic?.['pl:' + pl.id] ? `<button class="btn sm" data-act="mpicrm" data-ref="pl:${pl.id}">Remove picture</button>` : ''}</div>` : ''}</li>`; }).join('')}
      <li class="mtile"><button class="mnewtile" data-act="newpl"><span aria-hidden="true">＋</span>New playlist</button></li></ul>
    ${!list.length && f !== 'all' ? `<p class="mute">No playlists here yet.</p>` : ''}
    </div>`;
}

/* ---------- Practice · Today ---------- */
const M_PX = { pts: ['linear-gradient(135deg,#f7d9a8,#b9804a)', 'lotus'], gita: ['linear-gradient(135deg,#f3d78f,#c98b3a)', 'sun'], aff: ['linear-gradient(135deg,#f2b8c8,#8f4a68)', 'lotus'],
  sub: ['linear-gradient(135deg,#c3b5f5,#5a4aa8)', 'wave'], jap: ['linear-gradient(135deg,#c7a583,#5c3f2a)', 'om'], med: ['linear-gradient(135deg,#3a4068,#151a38)', 'moon'],
  yoga: ['linear-gradient(160deg,#9fe0c2,#2f7f6a)', 'sun'], br: ['linear-gradient(180deg,#7fd3d0,#1f6f8b)', 'wave'], snd: ['linear-gradient(160deg,#9fb6d9,#3d5f8f)', 'note'] };
function mRing(done, total, size, label){
  const r = size / 2 - 7, C = 2 * Math.PI * r;
  return `<svg class="mring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" role="img" aria-label="${label}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="9" class="bg"/><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke-width="9" stroke-linecap="round" class="fg" stroke-dasharray="${(C * done / total).toFixed(1)} ${C.toFixed(1)}" transform="rotate(-90 ${size / 2} ${size / 2})"/><text x="50%" y="48%" text-anchor="middle" class="n">${done}/${total}</text><text x="50%" y="66%" text-anchor="middle" class="s">today</text></svg>`;
}
function mPxToday(p, R, st, sk){
  const goals = [['aff', 'Affirmations', st.aff], ['jap', `Jap · ${st.jt.toLocaleString()} of ${st.jg.toLocaleString()}`, st.jt >= st.jg], ['br', BREATHS[st.bk]?.name || 'Breathing', st.br]];
  const done = goals.filter(g => g[2]).length;
  const rows = [...R]; if (!rows.some(r => r.k === 'sub')) rows.splice(Math.max(0, rows.findIndex(r => r.k === 'aff') + 1), 0, { k: 'sub', status: (() => { try { const n = sbTracks().length; return n ? `${n} track${n > 1 ? 's' : ''} · make another` : 'Make your own track'; } catch { return 'Make your own track'; } })(), q: 'Open', act: 'pxtab', more: 'data-k="sub"' });
  const next = R.find(r => pxWaiting(r.k)) || R.find(r => (r.k === 'aff' && !st.aff) || (r.k === 'jap' && st.jt < st.jg) || (r.k === 'br' && !st.br)) || R.find(r => r.k === 'med');
  const nm = k => PX_TABS.find(x => x[0] === k)?.[1] || k;
  return `<div class="mpage">${continueCard() || ''}${typeof festTodayCard === 'function' ? festTodayCard(p) : ''}${typeof pxpTopHTML === 'function' ? pxpTopHTML(p) + (pxpLook() === 'path' ? pxpPathHTML(p) : '') : ''}
    <section class="mhero mpxhero">${mRing(done, 3, 96, `${done} of 3 daily practices done`)}
      <div><span class="mkick">Your day</span>${goals.map(([k, l, ok]) => `<button class="mgoal ${ok ? 'ok' : ''}" data-act="pxtab" data-k="${k}"><i aria-hidden="true">${ok ? '✓' : ''}</i>${esc(l)}<span class="vh">${ok ? ', done' : ', not yet'}</span></button>`).join('')}
      ${sk ? `<span class="mute">${sk}-day streak</span>` : ''}</div></section>
    ${programCard(p) || ''}
    <div class="mhead"><h2>Practices</h2><span class="mute">tap for everything in it</span></div>
    <ul class="mgrid mpxgrid">${rows.map(r => { const [g, mo] = M_PX[r.k] || M_PX.med, ok = /Done today/.test(r.status), w = pxWaiting(r.k);
      return `<li class="mtile"><button class="mtilego" data-act="pxtab" data-k="${r.k}" aria-label="${esc(nm(r.k))}"><span class="mart" style="background:${g}"><svg class="mmotif" viewBox="0 0 56 56" aria-hidden="true">${M_MOTIFS[mo]}</svg>${ok ? '<em class="mwhen">done ✓</em>' : w ? '<em class="mwhen">today</em>' : ''}</span></button>
        <div class="mplrow"><span><b>${esc(nm(r.k))}</b><span class="mute mclamp">${r.status.replace(/<[^>]+>/g, '')}</span></span>
        <button class="mq" data-act="${r.act}" ${r.more} aria-label="${esc(r.q.replace(/[▶■]/g, '').trim() || 'Start')} ${esc(nm(r.k))}">${/■/.test(r.q) ? '■' : '▶'}</button></div></li>`; }).join('')}</ul>
    ${next ? `<div class="sbmakebar"><button class="sbbig" data-act="${next.act}" ${next.more}><span>▶ ${/Continue/.test(next.q) ? 'Continue' : 'Start'} ${esc(nm(next.k))}</span></button></div>` : ''}</div>`;
}

/* ---------- Me (above History) ---------- */
function mMeHeader(){
  const p = curProfile(); if (!p) return '';
  const now = new Date(), y = now.getFullYear(), m = now.getMonth(), days = new Date(y, m + 1, 0).getDate(), per = new Array(days + 1).fill(0);
  let mins = 0, sessions = 0;
  for (const e of profileHistory(p)){ const d = new Date(e.at); if (d.getFullYear() !== y || d.getMonth() !== m) continue; const s = Math.max(0, +e.heard || 0); per[d.getDate()] += s / 60; mins += s / 60; if (s >= 60 || e.done) sessions++; }
  const lvl = v => v <= 0 ? 0 : v < 10 ? 1 : v < 25 ? 2 : 3, first = (new Date(y, m, 1).getDay() + 6) % 7;
  const cells = [...Array(first).fill('<span class="mh e"></span>'), ...per.slice(1).map((v, i) => `<span class="mh l${lvl(v)}${i + 1 === now.getDate() ? ' t' : ''}" title="${i + 1}: ${Math.round(v)} min"></span>`)].join('');
  const profs = (S.cfg?.profiles || []).length, sk = (() => { try { return streakDays(p); } catch { return 0; } })();
  return `<div class="mpage mme"><div class="mmetop"><span class="mav" aria-hidden="true">${esc((p.name || '?').slice(0, 1).toUpperCase())}</span><div><h1>${esc(p.name)}</h1><span class="mute">${profs > 1 ? `${profs} people on this player` : 'Your practice'}</span></div>
      ${profs > 1 ? '<button class="btn sm" data-act="switchprofile">Switch</button>' : ''}</div>
    <div class="mstats"><div><b class="g">${Math.round(mins).toLocaleString()}</b><span>minutes in ${now.toLocaleDateString(undefined, { month: 'long' })}</span></div><div><b class="t">${sk}</b><span>day streak</span></div><div><b class="v">${sessions}</b><span>sessions</span></div></div>
    <section class="card mheat"><h2>${now.toLocaleDateString(undefined, { month: 'long' })}</h2><div class="mhgrid" role="img" aria-label="Minutes practised each day this month">${cells}</div>
      <p class="mute">Darker squares mean more minutes. Today has a ring.</p></section>
    <button class="mcalcard mjournal" data-act="tab" data-tab="journal"><span class="mcal" aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span>
      <span><b>Journal</b><span class="mute">Private and locked · write today's page</span></span><span aria-hidden="true">›</span></button></div>`;
}

/* ---------- settings block ---------- */
function lookSettingsHTML(){
  const m = curLook() === 'modern', secs = mSecs(), seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>`;
  return `<div class="seglbl">Look</div>
    ${seg('setlook', [['classic', 'Classic'], ['modern', 'Modern']], curLook(), 'Look')}
    <p class="mute" style="font-size:.82rem;margin:-.4rem 0 .5rem">Modern: picture tiles, a big card for what you'll most likely want, rings and one main button. Everything you can do stays; switch back any time.</p>
    <div class="seglbl">Player</div>${seg('setplyt', [['F', 'Full screen'], ['C', 'Calm'], ['A', 'Tools at hand']], plLayout(), 'Player layout')}
    <p class="mute" style="font-size:.82rem;margin:-.4rem 0 .5rem">Full screen: the player covers the screen while it's open, coloured from the picture, with speed, sleep, words, queue and ♥ along the bottom; ⌄ or a swipe down drops it to the small bar. Calm: on the Play page with three big controls and the rest in a drawer underneath. Tools at hand: on the Play page with speed, sleep timer, queue and ♥ always showing, the rest under ⋯.</p>
    <div class="seglbl">Pictures</div>${seg('setmtiles', [['pics', 'Pictures'], ['colors', 'Colours only']], mPics() ? 'pics' : 'colors', 'Pictures')}
    <div class="seglbl">Thumbnails in lists</div>${seg('setlthumb', [['on', 'On'], ['off', 'Off']], listThumbs() ? 'on' : 'off', 'Thumbnails in lists')}
    ${m ? `<div class="seglbl">Spacing</div>${seg('setmdens', [['roomy', 'Roomy'], ['compact', 'Compact']], lookGet('mdens', 'roomy'), 'Spacing')}
      <div class="seglbl">Play screen sections</div>
      <ul class="list msecs">${secs.map(([k, on], i) => `<li><label class="cb msecon"><input type="checkbox" data-msec="${k}" ${on ? 'checked' : ''}> ${M_SECS.find(x => x[0] === k)[1]}</label>
        <button class="btn sm" data-act="msecmv" data-k="${k}" data-d="-1" ${i ? '' : 'disabled'} aria-label="Move ${M_SECS.find(x => x[0] === k)[1]} up">↑</button><button class="btn sm" data-act="msecmv" data-k="${k}" data-d="1" ${i < secs.length - 1 ? '' : 'disabled'} aria-label="Move ${M_SECS.find(x => x[0] === k)[1]} down">↓</button></li>`).join('')}</ul>
      <p class="mute" style="font-size:.82rem;margin:.3rem 0 .4rem">Pictures: your own (⋯ → Picture on a playlist, or on a Library file), YouTube thumbnails, and a frame from videos you've played. Others get drawn art.</p>` : ''}`;
}

/* ---------- your own pictures ---------- */
async function mPickPic(ref){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*';
  inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return;
    const blob = await mShrink(f).catch(() => f);
    await idbPut('meta', 'mpic_' + ref, { blob, at: Date.now() }); (S.mPic ||= {})[ref] = URL.createObjectURL(blob); render(); toast('Picture saved on this phone'); };
  inp.click();
}
async function mShrink(f){   // keep pictures small: 600 px on the long side, JPEG
  const bmp = await createImageBitmap(f), k = Math.min(1, 600 / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), 'image/jpeg', 0.85));
}

onAct({
  setlook: async b => { lookSet('look', b.dataset.k); render(); },
  setmtiles: async b => { lookSet('mtiles', b.dataset.k); render(); },
  setlthumb: async b => { lookSet('lthumb', b.dataset.k); render(); },
  setmdens: async b => { lookSet('mdens', b.dataset.k); render(); },
  msecmv: async b => { const s = mSecs(), i = s.findIndex(x => x[0] === b.dataset.k), j = i + Number(b.dataset.d); if (j < 0 || j >= s.length) return; [s[i], s[j]] = [s[j], s[i]]; mSecSave(s); render(); },
  mcatsec: async b => { S.mSec = Number(b.dataset.k); S.mCatAll = false; render(); },
  mcatall: async () => { S.mCatAll = !S.mCatAll; render(); },
  mplay: async b => { const n = b.dataset.n; if (!itemByNum(n)) return toast('That file isn\'t in the library'); playQueue([isNaN(n) ? n : Number(n)], b.dataset.t || ''); },
  mplf: async b => { S.mPlF = b.dataset.k; render(); },
  mplmenu: async b => { S.mPlMenu = S.mPlMenu === b.dataset.id ? null : b.dataset.id; render(); },
  mpic: async b => { const ref = b.dataset.ref || (b.dataset.n && itemByNum(b.dataset.n) ? refOf(itemByNum(b.dataset.n)) : ''); S.rowMenu = null; if (ref) mPickPic(ref); },
  mpicrm: async b => { const ref = b.dataset.ref; await idbDel('meta', 'mpic_' + ref).catch(() => {}); if (S.mPic) delete S.mPic[ref]; S.mPlMenu = null; render(); },
});
onChange(e => { const k = e.target.dataset?.msec; if (!k) return; const s = mSecs(), x = s.find(y => y[0] === k); if (x) x[1] = e.target.checked; mSecSave(s); render(); return true; });

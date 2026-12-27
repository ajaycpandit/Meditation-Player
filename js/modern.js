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
function applyLook(){
  const b = document.body; if (!b) return;
  b.classList.toggle('look-modern', curLook() === 'modern');
  b.classList.toggle('m-compact', curLook() === 'modern' && lookGet('mdens', 'roomy') === 'compact');
}
const M_SECS = [['cont', 'Continue'], ['now', 'Right now'], ['prog', 'Practice program'], ['today', 'Today\'s playlists'], ['subl', 'Subliminals'], ['cat', 'Catalog'], ['pls', 'Your playlists'], ['num', 'Play by number']];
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
  try { if ('caches' in window){ const c = await caches.open('fp-art'); for (const rq of await c.keys()){ const m = rq.url.match(/art\/(a[0-9a-z]+)\.jpg/); if (m) S.mArtHave.add(m[1]); } } } catch {}
  render();
}
/* the picture for a library item (or a playlist with ref 'pl:<id>'): returns the inside of a tile's art box */
function mArt(it, label, ref){
  if (!S.mPicsLoaded) mLoadPics();
  const r = ref || (it ? refOf(it) : ''), own = S.mPic?.[r], t = label || it?.title || '';
  let img = own || '';
  if (!img && mPics() && it){
    if (it.type === 'youtube') img = `https://i.ytimg.com/vi/${encodeURIComponent(it.id)}/mqdefault.jpg`;
    else if (S.mArtHave?.has(artKey(it))) img = `art/${artKey(it)}.jpg`;
  }
  return `<span class="mart" style="background:${mGrad(t || r)}">${img ? `<img src="${esc(img)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove()">` : `<svg class="mmotif" viewBox="0 0 56 56" aria-hidden="true">${M_MOTIFS[mMotif(t)]}</svg>`}</span>`;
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
      <span class="mute">stopped at ${fmtClock(c.x.t)}${c.x.d ? ' of ' + fmtClock(c.x.d) : ''} · ${relDay(c.x.at)}</span></div></div>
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
    <div class="mgrid">${shown.map(({ ci, it }) => mTile(mArt(it, ci.title), ci.title, `${it.virtual ? '' : '#' + esc(String(it.num))}${ci.part ? ' · ' + esc(ci.part) : ''}`, 'mplay', `data-n="${esc(String(it.num))}" data-t="${esc(ci.title)}"`)).join('')}</div>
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
    num: () => `<div class="card quickbar mnum"><label for="quick">Play by number</label><input id="quick" inputmode="numeric" placeholder="3, 7, 12 · 4-9 · D2" value="${esc(S.quick)}"><button class="btn pri" data-act="quickplay" aria-label="Play by number">▶</button></div>`
  };
  return `<div class="mpage">${mGreeting(p)}${mSecs().filter(([, on]) => on).map(([k]) => parts[k]()).join('')}</div>`;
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
    <div class="mchips" role="group" aria-label="Show">${[['all', 'All'], ['sched', 'Scheduled'], ['off', 'Kept offline']].map(([k, l]) => `<button data-act="mplf" data-k="${k}" aria-pressed="${f === k}">${l}</button>`).join('')}</div>
    <ul class="mgrid mplgrid" aria-label="Playlists">${list.map(pl => { const o = plOffline(pl), when = mPlWhen(p, pl), open = S.mPlMenu === pl.id;
      return `<li class="mtile mpl plrow" data-plid="${pl.id}"><button class="mtilego" data-act="playpl" data-id="${pl.id}" aria-label="Play ${esc(pl.name)}">${mPlCover(pl)}${when ? `<em class="mwhen">${esc(when)}</em>` : ''}<span class="mplay" aria-hidden="true">▶</span></button>
        <div class="mplrow"><span><b>${esc(pl.name)}</b><span class="mute">${pl.items.length} item${pl.items.length === 1 ? '' : 's'}${o.total && o.ready === o.total ? ' · offline ✓' : ''}</span></span>
          <button class="iconbtn" data-act="mplmenu" data-id="${pl.id}" aria-expanded="${open}" aria-label="More for ${esc(pl.name)}">⋯</button></div>
        ${open ? `<div class="mplmenu"><button class="btn sm" data-act="editpl" data-id="${pl.id}">Edit</button>${o.canSave.length ? `<button class="btn sm" data-act="saveoffpl" data-id="${pl.id}" ${S.offline || S.batch ? 'disabled' : ''}>⬇ Save offline</button>` : ''}
          <button class="btn sm" data-act="mpic" data-ref="pl:${pl.id}">🖼 Picture</button>${S.mPic?.['pl:' + pl.id] ? `<button class="btn sm" data-act="mpicrm" data-ref="pl:${pl.id}">Remove picture</button>` : ''}</div>` : ''}</li>`; }).join('')}
      <li class="mtile"><button class="mnewtile" data-act="newpl"><span aria-hidden="true">＋</span>New playlist</button></li></ul>
    ${!list.length && f !== 'all' ? `<p class="mute">No playlists here yet.</p>` : ''}
    <button class="mcalcard" data-act="gocal"><span class="mcal" aria-hidden="true"><small>${new Date().toLocaleDateString(undefined, { month: 'short' }).toUpperCase()}</small>${new Date().getDate()}</span>
      <span><b>Calendar</b><span class="mute">Schedule playlists, festivals and the panchang</span></span><span aria-hidden="true">›</span></button></div>`;
}

/* ---------- settings block ---------- */
function lookSettingsHTML(){
  const m = curLook() === 'modern', secs = mSecs(), seg = (act, list, cur, label) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, l]) => `<button data-act="${act}" data-k="${k}" aria-pressed="${cur === k}">${l}</button>`).join('')}</div>`;
  return `<div class="seglbl">Look</div>
    ${seg('setlook', [['classic', 'Classic'], ['modern', 'Modern']], curLook(), 'Look')}
    <p class="mute" style="font-size:.82rem;margin:-.4rem 0 .5rem">Modern: picture tiles, a big card for what you'll most likely want, rings and one main button. Everything you can do stays; switch back any time.</p>
    ${m ? `<div class="seglbl">Tiles</div>${seg('setmtiles', [['pics', 'Pictures'], ['colors', 'Colours only']], mPics() ? 'pics' : 'colors', 'Tiles')}
      <div class="seglbl">Spacing</div>${seg('setmdens', [['roomy', 'Roomy'], ['compact', 'Compact']], lookGet('mdens', 'roomy'), 'Spacing')}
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

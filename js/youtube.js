/* ---------- YouTube channels on the Play page ----------
   Paste a channel link in Settings → YouTube channels. While online, the Play page shows that channel's
   latest videos and shorts (newest first) and plays them in the app's YouTube player.
   Uses the YouTube Data API with the key in index.html (YT_API_KEY) — public channel data only:
   nothing about your account is read or sent. Lists are cached on this device for an hour.
   Shorts: YouTube keeps a channel's shorts and long videos in two hidden playlists (UUSH… / UULF…);
   if those aren't there, videos of 3 minutes or less count as shorts. */

const YT_API = 'https://www.googleapis.com/youtube/v3/';
const YT_TTL = 60 * 60e3, YT_PAGE = 10;
const ytKeyOk = () => typeof YT_API_KEY === 'string' && YT_API_KEY && !YT_API_KEY.startsWith('PASTE_');
const ytChannels = () => S.cfg?.ytChannels || [];
const ytCacheKey = id => 'fp_ytc_' + id;
const YT_ITEMS = new Map();   // video id → playable item (no library number)

async function ytApi(path, params){
  const q = new URLSearchParams({ ...params, key: YT_API_KEY });
  const res = await fetch(YT_API + path + '?' + q, { referrerPolicy: 'no-referrer-when-downgrade' });   // send the full page address, so a key restricted to …/your-app/* matches
  if (!res.ok){
    let reason = '', why = '', msg = '';
    try { const j = (await res.json()).error || {}; reason = j.errors?.[0]?.reason || ''; msg = j.message || '';
      why = (j.details || []).map(d => d.reason).find(Boolean) || j.status || ''; } catch {}
    const all = `${reason} ${why} ${msg}`;
    const e = new Error(/quotaExceeded|RATE_LIMIT/i.test(all) ? 'YouTube\'s daily limit for this key is used up — try again tomorrow.'
      : /API_KEY_INVALID|keyInvalid|API key not valid/i.test(all) ? 'YouTube says the API key isn\'t valid. Check YT_API_KEY in index.html was copied completely (about 39 characters, starting "AIza", no spaces). A key made in the last few minutes may not work yet — wait 5 minutes and try again.'
      : /HTTP_REFERRER_BLOCKED|referer/i.test(all) ? `YouTube blocked this site for that key. In the key's Website restrictions, add ${location.origin}/* exactly.`
      : /SERVICE_BLOCKED|API_KEY_SERVICE/i.test(all) ? 'The key isn\'t allowed to use YouTube. In the key\'s API restrictions, tick "YouTube Data API v3" (or choose Don\'t restrict key).'
      : /accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(all) ? 'The YouTube Data API isn\'t turned on in the key\'s Google Cloud project: APIs & Services → Library → YouTube Data API v3 → Enable (it can take a few minutes).'
      : res.status === 403 ? `YouTube refused this key (403). Most often the key's Website restriction doesn't match: set it to ${location.origin}/* — or, to test, set Application restrictions to None.`
      : res.status === 404 ? 'not found'
      : `YouTube answered ${res.status}${msg ? `: ${msg.replace(/<[^>]+>/g, '').slice(0, 200)}` : ''}${why ? ` (${why})` : ''}`);
    if (res.status !== 404 && msg && !e.message.includes(msg.slice(0, 40))) e.message += ` (Google says: ${msg.replace(/<[^>]+>/g, '').slice(0, 160)})`;
    e.status = res.status; e.reason = reason || why; throw e;
  }
  return res.json();
}

/* A channel link (or @handle, or a video link) → { id, title, handle, thumb } */
async function ytResolve(text){
  const s = String(text || '').trim(); if (!s) throw new Error('Paste a channel link first.');
  let m, params = null;
  if ((m = s.match(/(UC[\w-]{22})/))) params = { id: m[1] };
  else if ((m = s.match(/youtube\.com\/@([\w.\-·]+)/i) || s.match(/^@([\w.\-·]+)$/))) params = { forHandle: '@' + m[1] };
  else if ((m = s.match(/youtube\.com\/user\/([\w.-]+)/i))) params = { forUsername: m[1] };
  else if (parseYouTubeId(s)){
    const v = await ytApi('videos', { part: 'snippet', id: parseYouTubeId(s) });
    const cid = v.items?.[0]?.snippet?.channelId; if (!cid) throw new Error('Couldn\'t find that video\'s channel.');
    params = { id: cid };
  }
  else if ((m = s.match(/youtube\.com\/c\/([^/?#]+)/i)) || /^[\w .-]{2,}$/.test(s)){
    const r = await ytApi('search', { part: 'snippet', type: 'channel', maxResults: '1', q: decodeURIComponent(m ? m[1] : s) });
    const cid = r.items?.[0]?.snippet?.channelId || r.items?.[0]?.id?.channelId; if (!cid) throw new Error('No channel found by that name.');
    params = { id: cid };
  }
  else throw new Error('That doesn\'t look like a YouTube channel link. It usually looks like youtube.com/@name.');
  const r = await ytApi('channels', { part: 'snippet', ...params });
  const c = r.items?.[0]; if (!c) throw new Error('No channel found for that link.');
  return { id: c.id, title: c.snippet?.title || 'YouTube channel', handle: c.snippet?.customUrl || '', thumb: c.snippet?.thumbnails?.default?.url || '' };
}

const ytDur = iso => { const m = String(iso || '').match(/P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/); return m ? (+m[1] || 0) * 86400 + (+m[2] || 0) * 3600 + (+m[3] || 0) * 60 + (+m[4] || 0) : 0; };
async function ytPlaylist(pid){
  try { const r = await ytApi('playlistItems', { part: 'snippet,contentDetails', playlistId: pid, maxResults: '50' });
    return (r.items || []).map(x => ({ id: x.contentDetails?.videoId || x.snippet?.resourceId?.videoId, title: x.snippet?.title || '', at: x.contentDetails?.videoPublishedAt || x.snippet?.publishedAt || '',
      thumb: x.snippet?.thumbnails?.medium?.url || x.snippet?.thumbnails?.default?.url || '' }))
      .filter(v => v.id && !/^(Private|Deleted) video$/.test(v.title)); }
  catch (e){ if (e.status === 404) return null; throw e; }
}
/* Latest videos and shorts of one channel: { at, videos, shorts } — from cache when fresh */
async function ytFetch(ch, force = false){
  if (!force){ try { const c = JSON.parse(store.get(ytCacheKey(ch.id)) || 'null'); if (c && Date.now() - c.at < YT_TTL) return c; } catch {} }
  const rest = ch.id.slice(2);
  let videos = await ytPlaylist('UULF' + rest), shorts = await ytPlaylist('UUSH' + rest);
  const durs = {};
  const all = videos || shorts ? [...(videos || []), ...(shorts || [])] : (await ytPlaylist('UU' + rest)) || [];
  for (let i = 0; i < all.length; i += 50){
    const r = await ytApi('videos', { part: 'contentDetails', id: all.slice(i, i + 50).map(v => v.id).join(',') });
    for (const v of r.items || []) durs[v.id] = ytDur(v.contentDetails?.duration);
  }
  all.forEach(v => { v.dur = durs[v.id] || 0; });
  if (!videos && !shorts){ videos = all.filter(v => !v.dur || v.dur > 180); shorts = all.filter(v => v.dur && v.dur <= 180); }
  const c = { at: Date.now(), videos: videos || [], shorts: shorts || [] };
  try { store.set(ytCacheKey(ch.id), JSON.stringify(c)); } catch {}
  return c;
}
const ytAgo = iso => { const t = new Date(iso).getTime(); if (!t) return ''; const m = Math.round((Date.now() - t) / 60e3);
  return m < 2 ? 'just now' : m < 60 ? `${m} min ago` : m < 24 * 60 ? `${Math.round(m / 60)} h ago` : m < 48 * 60 ? 'yesterday' : m < 14 * 1440 ? `${Math.round(m / 1440)} days ago`
    : m < 60 * 1440 ? `${Math.round(m / 10080)} weeks ago` : new Date(t).toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(m > 300 * 1440 ? { year: 'numeric' } : {}) }); };
const ytCached = id => { try { return JSON.parse(store.get(ytCacheKey(id)) || 'null'); } catch { return null; } };

function ytItem(v){
  let it = YT_ITEMS.get(v.id);
  if (!it){ it = { type: 'youtube', id: v.id, num: '↗', title: v.title, virtual: true, ...(v.dur ? { dur: v.dur } : {}) }; YT_ITEMS.set(v.id, it); }
  return it;
}

/* New videos (per profile): a video is new when it came out after you last opened that channel's section
   and you haven't played it. Opening = seeing the section expanded on the Play page; the NEW tags stay for that
   visit and are cleared when you leave the page. A newly added channel starts with nothing new. */
const ytSeenMap = () => { try { return JSON.parse(store.get(prefKey('ytseen')) || '{}'); } catch { return {}; } };
// first time for a channel: uploads from the last 2 days count as new
function ytSeen(id){ const m = ytSeenMap(); if (!m[id]){ m[id] = new Date(Date.now() - 2 * 864e5).toISOString(); store.set(prefKey('ytseen'), JSON.stringify(m)); } return m[id]; }
S.ytView = {}; S.ytOpened = new Set();
function ytPlayedSet(){ const s = new Set(), pr = curProfile(); if (pr) for (const e of allHistory(pr)) if (e.ref?.startsWith('youtube:')) s.add(e.ref.slice(8)); return s; }
/* new = came out after you last marked the channel seen, within 14 days, and not played on this profile.
   It stays new until you play it or tap ✓ Mark as seen (just scrolling past doesn't count). */
function ytNewList(ch, played = ytPlayedSet()){
  const c = ytCached(ch.id); if (!c) return [];
  const since = ytSeen(ch.id), cut = new Date(Date.now() - 14 * 864e5).toISOString();
  return [...c.videos, ...c.shorts].filter(v => v.at && v.at > since && v.at > cut && !played.has(v.id));
}
function ytMarkSeen(id){ const m = ytSeenMap(); m[id] = new Date().toISOString(); store.set(prefKey('ytseen'), JSON.stringify(m)); ytBadge(); }
function ytCommitSeen(){}   // (kept for callers; seeing a section no longer clears NEW)
/* which bottom tab holds the catalog (where the channels are): Play in Classic, Listen in D, Explore in B, … */
function ytCatalogTabs(){
  const nav = navStyle(); if (nav === 'classic' || !NAVS[nav]) return '[data-act=tab][data-tab=play]';
  const t = NAVS[nav].tabs.find(([k, , home]) => home === 'play' || (navSubs(nav, k) || []).some(x => x[0] === 'play'))
    || NAVS[nav].tabs.find(([k, , home]) => (DRILL_KEYS[home || k] || []).includes('play'));
  return t ? `[data-act=ntab][data-tab="${t[0]}"]` : '[data-act=tab][data-tab=play]';
}
function ytBadge(){   // count on the tab that holds the catalog
  const played = ytPlayedSet(), n = S.cfg && curProfile() ? ytChannels().reduce((a, ch) => a + ytNewList(ch, played).length, 0) : 0;
  const sel = ytCatalogTabs(); document.querySelectorAll('.tabbadge').forEach(t => { if (!t.parentElement.matches(sel)) t.remove(); });
  document.querySelectorAll(sel).forEach(b => {
    let t = b.querySelector('.tabbadge'); if (!n){ t?.remove(); return; }
    if (!t){ t = document.createElement('span'); t.className = 'tabbadge'; b.appendChild(t); }
    t.textContent = n > 99 ? '99+' : String(n); t.setAttribute('aria-label', `${n} new YouTube video${n === 1 ? '' : 's'}`);
  });
}
/* 🔔 a banner when the app finds uploads you haven't been told about yet (phones can't get real notifications
   from a home-screen app without a server, so this shows when the app is open) */
/* The banner waits while an opening card (Jeevan Sutra or Gita) is up or about to come up, and shows after you
   close it. If a card opens over a banner, the banner steps aside and comes back when the card closes. */
const ytCardUp = () => !!document.querySelector('dialog[open]') || (!!document.getElementById('gtcard') && !document.getElementById('gtcard').hidden);
const ytCardSoon = () => S.ptShownAt && Date.now() - S.ptShownAt < 4000 && !ytCardUp() && !S.ptCardSeen;
function ytCardOpened(){ const n = $('#ytnote'); if (n && !n.hidden){ n.hidden = true; S.ytNoteBack = true; } }
function ytCardClosed(){ S.ptCardSeen = true; setTimeout(() => { if (ytCardUp()) return; const n = $('#ytnote'); if (S.ytNoteBack && n){ S.ytNoteBack = false; n.hidden = false; } else if (S.ytAlertWait){ S.ytAlertWait = false; ytAlert(); } }, 700); }
function ytAlert(){
  if (!S.cfg || !curProfile() || S.calm) return;
  if (ytCardUp() || ytCardSoon()){ S.ytAlertWait = true; if (ytCardSoon()){ clearTimeout(S.ytAlertRetry); S.ytAlertRetry = setTimeout(ytAlert, 4200); } return; }
  let told; try { told = new Set(JSON.parse(store.get(prefKey('yttold')) || '[]')); } catch { told = new Set(); }
  const played = ytPlayedSet(), fresh = ytChannels().flatMap(ch => ytNewList(ch, played).map(v => ({ v, ch }))).filter(x => !told.has(x.v.id)).sort((a, b) => b.v.at.localeCompare(a.v.at));
  if (!fresh.length) return;
  fresh.forEach(x => told.add(x.v.id)); store.set(prefKey('yttold'), JSON.stringify([...told].slice(-400)));
  const x = fresh[0]; S.ytAlertV = x;
  let n = $('#ytnote'); if (!n){ n = document.createElement('div'); n.id = 'ytnote'; n.setAttribute('role', 'status'); document.body.appendChild(n); }
  n.innerHTML = `<div class="ytn-t"><b>🔔 New on YouTube</b><span>“${esc(x.v.title)}” · ${esc(x.ch.title)}${fresh.length > 1 ? ` <span class="mute">+ ${fresh.length - 1} more</span>` : ''}</span></div>
    <div class="row ytn-b"><button class="btn pri sm" data-act="ytnplay">▶ Watch</button><button class="btn sm" data-act="ytnsee">See all</button><button class="iconbtn" data-act="ytnx" aria-label="Close">✕</button></div>`;
  n.hidden = false;   // stays until you choose Watch, See all or ✕
}
async function ytCheckAll(){   // background check (stale lists only), so the Play tab count is right without opening it
  if (S.offline || !ytKeyOk() || !S.cfg) return;
  for (const ch of ytChannels()){ const c = ytCached(ch.id); if ((!c || Date.now() - c.at > YT_TTL) && !S.ytBusy.has(ch.id)) await ytLoad(ch); }
  ytBadge(); ytAlert();
}
setTimeout(ytCheckAll, 4000); setInterval(ytCheckAll, 10 * 60e3);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') ytCheckAll(); });
onAct({
  ytnplay: async () => { $('#ytnote').hidden = true; const x = S.ytAlertV; if (x) startQueue([ytItem(x.v)], x.v.title); },
  ytnsee: async () => { $('#ytnote').hidden = true; if (navStyle() === 'classic'){ S.tab = 'play'; S.psub = null; } else setView('play'); render(); setTimeout(() => document.querySelector(`#sec-yt-${CSS.escape(S.ytAlertV?.ch.id || '')}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); },
  ytnx: async () => { $('#ytnote').hidden = true; },
  ytseenall: async b => { ytMarkSeen(b.dataset.ch); rerenderCatalog(); toast('Marked as seen'); },
});

/* Play page sections, one per channel (after your own sections) */
S.ytTab ||= {}; S.ytMore ||= {}; S.ytBusy ||= new Set(); S.ytErr ||= {};
function ytSections(){
  const chans = ytChannels(), me = ytMeSection(); if (!chans.length) return me;
  return me + chans.map(ch => {
    const sid = 'yt-' + ch.id, closed = S.collapsed.has(sid) && !S.catQ.trim();
    const c = ytCached(ch.id), tab = S.ytTab[ch.id] || 'videos';
    const fresh = new Set(ytNewList(ch).map(v => v.id));
    if (!closed && !S.offline && ytKeyOk() && (!c || Date.now() - c.at > YT_TTL) && !S.ytBusy.has(ch.id) && !S.ytErr[ch.id]) ytLoad(ch);
    const words = S.catQ.toLowerCase().split(/\s+/).filter(Boolean);
    const list = (c?.[tab] || []).filter(v => words.every(w => v.title.toLowerCase().includes(w)));
    if (words.length && !list.length && !(c?.[tab === 'videos' ? 'shorts' : 'videos'] || []).some(v => words.every(w => v.title.toLowerCase().includes(w)))) return '';
    const shown = list.slice(0, S.ytMore[ch.id] || YT_PAGE), curRef = curItem() ? refOf(curItem()) : '';
    const ago = c ? ytAgo(new Date(c.at).toISOString()) : '';
    const note = !ytKeyOk() ? `<li class="empty">Add your YouTube API key in <code>index.html</code> (<code>YT_API_KEY</code>) to show this channel — the README has the 5-minute setup.</li>`
      : S.ytErr[ch.id] ? `<li class="empty warn">⚠ ${esc(S.ytErr[ch.id])} <button class="btn sm" data-act="ytrefresh" data-ch="${ch.id}">Try again</button></li>`
      : !c ? `<li class="empty">${S.offline ? 'Needs the internet — this channel shows when you\'re online.' : 'Loading the latest videos…'}</li>` : '';
    const dur = s => s ? (s >= 3600 ? `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0') : '';
    const rows = shown.map(v => { const ref = 'youtube:' + v.id;
      return `<li class="ci ytrow ${ref === curRef ? 'now' : ''}" data-ch="${ch.id}" data-v="${esc(v.id)}">
        <img class="ytthumb ${tab === 'shorts' ? 'short' : ''}" src="${esc(v.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">
        <div class="ci-text"><div class="ci-title">${fresh.has(v.id) ? '<b class="newtag">NEW</b> ' : ''}${esc(v.title)}</div><div class="ci-meta"><span>${[dur(v.dur), v.at ? ytAgo(v.at) : '', S.lastMap?.[ref] ? '✓ ' + relDay(S.lastMap[ref]) : ''].filter(Boolean).join(' · ')}</span></div></div>
        ${S.offline ? '' : `<button class="qadd" data-act="ytqueue" aria-label="Add to queue" title="Add to queue">＋</button><button class="playbtn" data-act="ytplay" aria-label="Play ${esc(v.title)}" title="Play">${ICONS.play}</button>`}</li>`; }).join('');
    const nv = c?.videos?.length || 0, ns = c?.shorts?.length || 0;
    return `<section class="card catsec ytsec ${closed ? 'closed' : ''}" id="sec-${sid}">
      <header class="sechead"><button class="secbtn" data-act="sectoggle" data-sec="${sid}" aria-expanded="${!closed}">
          <span class="chev">${ICONS.down}</span><span><h2 class="sectitle">${ch.thumb ? `<img class="ytav" src="${esc(ch.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${esc(ch.title)}</h2>
          <span class="seccount">${fresh.size ? `<b class="ytnew">${fresh.size} new</b> · ` : ''}YouTube channel${c ? ` · ${nv} videos · ${ns} shorts · updated ${ago}` : ''}</span></span></button>
        <div class="row">${fresh.size && !closed ? `<button class="btn sm" data-act="ytseenall" data-ch="${ch.id}" title="Clear the NEW marks for this channel">✓ Mark as seen</button>` : ''}${closed || !ytKeyOk() || S.offline ? '' : `<button class="iconbtn" data-act="ytrefresh" data-ch="${ch.id}" title="Check for new videos" aria-label="Check for new videos">${S.ytBusy.has(ch.id) ? '…' : '↻'}</button>`}</div></header>
      ${closed ? '' : `${c ? `<div class="yttabs" role="tablist">
          <button role="tab" aria-selected="${tab === 'videos'}" class="${tab === 'videos' ? 'on' : ''}" data-act="yttab" data-ch="${ch.id}" data-tab="videos">Videos · ${nv}${(c.videos || []).filter(v => fresh.has(v.id)).length ? ` <b class="ytnewdot">${(c.videos || []).filter(v => fresh.has(v.id)).length} new</b>` : ''}</button>
          <button role="tab" aria-selected="${tab === 'shorts'}" class="${tab === 'shorts' ? 'on' : ''}" data-act="yttab" data-ch="${ch.id}" data-tab="shorts">Shorts · ${ns}${(c.shorts || []).filter(v => fresh.has(v.id)).length ? ` <b class="ytnewdot">${(c.shorts || []).filter(v => fresh.has(v.id)).length} new</b>` : ''}</button></div>` : ''}
        <ol class="cilist">${note}${rows || (c && !note ? `<li class="empty">${words.length ? 'No titles match.' : tab === 'shorts' ? 'No shorts.' : 'No videos.'}</li>` : '')}</ol>
        ${list.length > shown.length ? `<button class="btn sm ytmore" data-act="ytmore" data-ch="${ch.id}">Show more (${list.length - shown.length})</button>` : ''}
        ${S.offline && c ? '<p class="mute ytoff">Offline — these need the internet to play.</p>' : ''}`}
    </section>`;
  }).join('');
}
async function ytLoad(ch, force = false){
  S.ytBusy.add(ch.id); delete S.ytErr[ch.id];
  try { await ytFetch(ch, force); }
  catch (e){ S.ytErr[ch.id] = e.message === 'not found' ? 'This channel wasn\'t found any more.' : e.message || 'Couldn\'t reach YouTube.'; }
  S.ytBusy.delete(ch.id);
  if (document.getElementById('catbody')) rerenderCatalog();
  ytBadge(); ytAlert();   // whoever started the load, a new upload gets its banner
}
const ytFind = b => { const li = b.closest('.ytrow'), c = ytCached(li.dataset.ch); return [...(c?.videos || []), ...(c?.shorts || [])].find(v => v.id === li.dataset.v); };
onAct({
  ytplay: async b => { const v = ytFind(b); if (v) startQueue([ytItem(v)], v.title); },
  ytqueue: async b => { const v = ytFind(b); if (v) enqueueItem(ytItem(v), 'YouTube'); },
  yttab: async b => { S.ytTab[b.dataset.ch] = b.dataset.tab; S.ytMore[b.dataset.ch] = YT_PAGE; rerenderCatalog(); },
  ytmore: async b => { S.ytMore[b.dataset.ch] = (S.ytMore[b.dataset.ch] || YT_PAGE) + YT_PAGE * 2; rerenderCatalog(); },
  ytrefresh: async b => { const ch = ytChannels().find(c => c.id === b.dataset.ch); if (ch){ await ytLoad(ch, true); if (!S.ytErr[ch.id]) toast('Up to date'); } },
  // Settings
  ytadd: async () => {
    const inp = $('#ytadd'), text = inp?.value || '';
    if (!ytKeyOk()) return toast('First add your YouTube API key in index.html — see the README.', 5000);
    if (S.offline) return toast('Needs the internet.');
    const btn = document.querySelector('[data-act=ytadd]'); if (btn){ btn.disabled = true; btn.textContent = 'Looking…'; }
    try {
      const ch = await ytResolve(text);
      if (ytChannels().some(c => c.id === ch.id)){ toast(`${ch.title} is already added`); }
      else { const ok = await saveCfg(cfg => { cfg.ytChannels = [...(cfg.ytChannels || []), ch]; });
        if (ok) toast(`Added ${ch.title} — it's on the Play page`, 4000); }
      if (inp) inp.value = '';
      S.ytAddErr = '';
    } catch (e){ S.ytAddErr = e.message || 'Couldn\'t add that channel.'; toast('Couldn\'t add that channel — see the message in the card.', 4000); }
    render();
  },
  ytdel: async b => {
    const ch = ytChannels().find(c => c.id === b.dataset.ch); if (!ch || !confirm(`Remove ${ch.title} from the Play page?`)) return;
    await saveCfg(cfg => { cfg.ytChannels = (cfg.ytChannels || []).filter(c => c.id !== ch.id); });
    store.set(ytCacheKey(ch.id), null); render();
  },
  ytmove: async b => {
    const id = b.dataset.ch, d = +b.dataset.dir;
    await saveCfg(cfg => { const a = cfg.ytChannels || [], i = a.findIndex(c => c.id === id), j = i + d; if (i < 0 || j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; });
    render();
  },
});
function ytSettingsCard(){
  const chans = ytChannels();
  return `<div class="card ytset"><h2>YouTube channels</h2>
    <p class="mute" style="font-size:.85rem;margin:.1rem 0 .5rem">Show a channel's latest videos and shorts on the Play page (online only). Paste its link — it usually looks like <i>youtube.com/@name</i>. Shared by everyone using this library.</p>
    ${ytKeyOk() ? '' : '<p class="warn" style="font-size:.85rem">⚠ Needs a YouTube API key in <code>index.html</code> (<code>YT_API_KEY</code>). The README has the steps.</p>'}
    ${S.ytAddErr ? `<p class="warn yterr" role="alert">⚠ ${esc(S.ytAddErr)}</p>` : ''}
    <div class="row"><input id="ytadd" placeholder="youtube.com/@channel" autocomplete="off" autocapitalize="off" spellcheck="false" style="flex:1;min-width:0"><button class="btn pri" data-act="ytadd">Add</button></div>
    ${chans.length ? `<ul class="ytlist">${chans.map((c, i) => `<li>${c.thumb ? `<img class="ytav" src="${esc(c.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span>${esc(c.title)}${c.handle ? ` <small class="mute">${esc(c.handle)}</small>` : ''}</span>
        ${chans.length > 1 ? gripBtn('ytch', i) : ''}
        <button class="iconbtn" data-act="ytdel" data-ch="${c.id}" title="Remove" aria-label="Remove ${esc(c.title)}">✕</button></li>`).join('')}</ul>` : ''}
    ${ytKeyOk() ? ytMeCard() : ''}
  </div>`;
}

/* ---------- My YouTube (optional, per profile): your playlists, liked videos and subscriptions ----------
   A separate, read-only YouTube sign-in that only happens when you tap Connect. The sign-in lasts about an hour;
   lists are kept on this device so they still show after that (Reconnect to refresh). Nothing on YouTube changes.
   Watch Later and watch history aren't available to apps. */
const YT_SCOPE = 'https://www.googleapis.com/auth/youtube.readonly';
const ytMeKey = () => prefKey('ytme');
const ytMeOn = () => !!store.get(prefKey('ytmeon'));
let ytTokClient = null; S.ytTok = null; S.ytMeTab ||= 'playlists'; S.ytPlOpen ||= null; S.ytPlItems ||= {}; S.ytMeBusy = false; S.ytMeErr = '';
const ytMeTokOk = () => S.ytTok && S.ytTok.exp > Date.now() + 30e3 && S.ytTok.prof === prefKey('');
function ytMeToken(prompt = ''){
  return new Promise((res, rej) => {
    try {
      ytTokClient ||= google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: YT_SCOPE, callback: () => {} });
      ytTokClient.callback = r => {
        if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, YT_SCOPE)) return rej(new Error(r.error === 'access_denied' || !r.error ? 'YouTube access wasn\'t allowed.' : 'YouTube sign-in failed (' + r.error + ').'));
        S.ytTok = { t: r.access_token, exp: Date.now() + (r.expires_in || 3600) * 1000, prof: prefKey('') }; res(S.ytTok.t);
      };
      ytTokClient.error_callback = e => rej(new Error(e?.type === 'popup_closed' ? 'The sign-in window was closed.' : 'YouTube sign-in didn\'t open (' + (e?.type || 'error') + ').'));
      ytTokClient.requestAccessToken({ prompt });
    } catch (e){ rej(new Error('Google sign-in isn\'t ready yet — try again in a moment.')); }
  });
}
async function ytMeApi(path, params){
  const res = await fetch(YT_API + path + '?' + new URLSearchParams(params), { headers: { Authorization: 'Bearer ' + S.ytTok.t } });
  if (res.status === 401){ S.ytTok = null; const e = new Error('The YouTube sign-in has expired — tap Reconnect.'); e.status = 401; throw e; }
  if (!res.ok){ let m = '', r = ''; try { const j = (await res.json()).error || {}; m = j.message || ''; r = j.errors?.[0]?.reason || ''; } catch {}
    const e = new Error(res.status === 404 && /channelNotFound|subscriberNotFound|channel/i.test(r + m)
      ? 'This Google account has no YouTube channel of its own, so YouTube has no playlists or subscriptions for it.'
      : `YouTube answered ${res.status}${m ? ': ' + m.replace(/<[^>]+>/g, '').slice(0, 160) : ''}`); e.status = res.status; e.reason = r; throw e; }
  return res.json();
}
const ytVid = x => ({ id: x.contentDetails?.videoId || x.snippet?.resourceId?.videoId || (typeof x.id === 'string' ? x.id : ''), title: x.snippet?.title || '', at: x.contentDetails?.videoPublishedAt || x.snippet?.publishedAt || '',
  thumb: x.snippet?.thumbnails?.medium?.url || x.snippet?.thumbnails?.default?.url || '', ...(x.contentDetails?.duration ? { dur: ytDur(x.contentDetails.duration) } : {}) });
const ytOkVid = v => v.id && !/^(Private|Deleted) video$/.test(v.title);
async function ytMeLoad(){
  S.ytMeBusy = true; S.ytMeErr = ''; ytMeRerender();
  try {
    if (!ytMeTokOk()) await ytMeToken('');
    // each list on its own: one failing (e.g. no channel → no playlists) doesn't hide the others
    const got = await Promise.allSettled([
      ytMeApi('playlists', { part: 'snippet,contentDetails', mine: 'true', maxResults: '50' }),
      ytMeApi('videos', { part: 'snippet,contentDetails', myRating: 'like', maxResults: '50' }),
      ytMeApi('subscriptions', { part: 'snippet', mine: 'true', maxResults: '50', order: 'alphabetical' })]);
    if (got.every(g => g.status === 'rejected')) throw got[0].reason;
    const [pl, liked, subs] = got.map(g => g.status === 'fulfilled' ? g.value : { items: [] });
    const fails = got.map((g, i) => g.status === 'rejected' ? `${['Playlists', 'Liked videos', 'Subscriptions'][i]}: ${g.reason.message}` : '').filter(Boolean);
    if (fails.length) S.ytMeErr = [...new Set(fails.map(f => f.replace(/^[^:]+: /, '')))].length === 1 ? `${fails.map(f => f.split(':')[0]).join(', ')} couldn't load — ${fails[0].replace(/^[^:]+: /, '')}` : fails.join(' · ');
    const data = { at: Date.now(),
      playlists: (pl.items || []).map(p => ({ id: p.id, title: p.snippet?.title || 'Playlist', n: p.contentDetails?.itemCount || 0, thumb: p.snippet?.thumbnails?.medium?.url || p.snippet?.thumbnails?.default?.url || '' })),
      liked: (liked.items || []).map(ytVid).filter(ytOkVid),
      subs: (subs.items || []).map(s => ({ id: s.snippet?.resourceId?.channelId, title: s.snippet?.title || '', thumb: s.snippet?.thumbnails?.default?.url || '' })).filter(s => s.id) };
    store.set(ytMeKey(), JSON.stringify(data)); S.ytPlItems = {};
  } catch (e){ S.ytMeErr = e.message || 'Couldn\'t reach YouTube.'; }
  if (/no YouTube channel of its own/.test(S.ytMeErr)) S.ytMeErr += ' If your YouTube is on another Google account or a brand channel: Settings → Disconnect, then Connect again and pick that account / channel.';
  S.ytMeBusy = false; ytMeRerender();
}
async function ytPlLoad(id){
  if (S.ytPlItems[id]?.items) return;
  S.ytPlItems[id] = { busy: true }; ytMeRerender();
  try {
    if (!ytMeTokOk()) await ytMeToken('');
    const items = []; let pageToken = '';
    do { const r = await ytMeApi('playlistItems', { part: 'snippet,contentDetails', playlistId: id, maxResults: '50', ...(pageToken ? { pageToken } : {}) });
      items.push(...(r.items || []).map(ytVid).filter(ytOkVid)); pageToken = r.nextPageToken || ''; } while (pageToken && items.length < 200);
    S.ytPlItems[id] = { items };
  } catch (e){ S.ytPlItems[id] = { err: e.message }; }
  ytMeRerender();
}
const ytMeData = () => { try { return JSON.parse(store.get(ytMeKey()) || 'null'); } catch { return null; } };
const ytMeRerender = () => { if (document.getElementById('catbody')) rerenderCatalog(); if (S.tab === 'settings') render(); };
function ytVidRow(v, ctx){
  const ref = 'youtube:' + v.id, cur = curItem() && refOf(curItem()) === ref;
  const dur = s => s ? Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') : '';
  return `<li class="ci ytrow ${cur ? 'now' : ''}" data-v="${esc(v.id)}" data-ctx="${esc(ctx)}">
    <img class="ytthumb" src="${esc(v.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">
    <div class="ci-text"><div class="ci-title">${esc(v.title)}</div><div class="ci-meta"><span>${[dur(v.dur), S.lastMap?.[ref] ? '✓ ' + relDay(S.lastMap[ref]) : ''].filter(Boolean).join(' · ')}</span></div></div>
    ${S.offline ? '' : `<button class="qadd" data-act="ytmequeue" aria-label="Add to queue" title="Add to queue">＋</button><button class="playbtn" data-act="ytmeplay" aria-label="Play ${esc(v.title)}" title="Play">${ICONS.play}</button>`}</li>`;
}
function ytMeSection(){
  if (!ytMeOn() || !curProfile()) return '';
  const sid = 'ytme', closed = S.collapsed.has(sid) && !S.catQ.trim(), d = ytMeData(), tab = S.ytMeTab;
  const words = S.catQ.toLowerCase().split(/\s+/).filter(Boolean), hit = t => words.every(w => String(t).toLowerCase().includes(w));
  const stale = !d || Date.now() - d.at > YT_TTL;
  let body = '';
  if (!d) body = `<li class="empty">${S.ytMeBusy ? 'Loading your YouTube…' : 'Tap ↻ to load your playlists, liked videos and subscriptions.'}</li>`;
  else if (tab === 'playlists') body = d.playlists.filter(p => hit(p.title) || (S.ytPlItems[p.id]?.items || []).some(v => hit(v.title))).map(p => {
      const open = S.ytPlOpen === p.id, st = S.ytPlItems[p.id];
      return `<li class="ci ytpl" data-pl="${esc(p.id)}"><button class="ytplhead" data-act="ytplopen" aria-expanded="${open}"><img class="ytthumb" src="${esc(p.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.style.visibility='hidden'">
          <span class="ci-text"><span class="ci-title">${esc(p.title)}</span><span class="ci-meta">${p.n} video${p.n === 1 ? '' : 's'}</span></span><span class="chev">${open ? ICONS.up : ICONS.down}</span></button>
        ${open ? `<div class="ytplbody">${st?.busy ? '<p class="mute">Loading…</p>' : st?.err ? `<p class="warn">⚠ ${esc(st.err)}</p>` : st?.items ? `${st.items.length > 1 && !S.offline ? `<button class="btn sm" data-act="ytplall">${ICONS.play} Play all ${st.items.length}</button>` : ''}<ol class="cilist">${st.items.filter(v => hit(v.title) || hit(p.title)).map(v => ytVidRow(v, 'pl:' + p.id)).join('') || '<li class="empty">No playable videos.</li>'}</ol>` : ''}</div>` : ''}</li>`;
    }).join('') || `<li class="empty">${words.length ? 'No matches.' : 'No playlists on this YouTube account.'}</li>`;
  else if (tab === 'liked') body = d.liked.filter(v => hit(v.title)).map(v => ytVidRow(v, 'liked')).join('') || `<li class="empty">${words.length ? 'No matches.' : 'No liked videos.'}</li>`;
  else body = d.subs.filter(s => hit(s.title)).map(s => { const added = ytChannels().some(c => c.id === s.id);
      return `<li class="ci ytsub" data-ch="${esc(s.id)}">${s.thumb ? `<img class="ytav" src="${esc(s.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}<span class="ci-text"><span class="ci-title">${esc(s.title)}</span></span>
        ${added ? '<span class="mute">✓ On the Play page</span>' : `<button class="btn sm" data-act="ytsubadd">＋ Show on the Play page</button>`}</li>`; }).join('') || `<li class="empty">${words.length ? 'No matches.' : 'No subscriptions.'}</li>`;
  if (words.length && d && !/class="ci /.test(body)) return '';
  return `<section class="card catsec ytsec ytme ${closed ? 'closed' : ''}" id="sec-${sid}">
    <header class="sechead"><button class="secbtn" data-act="sectoggle" data-sec="${sid}" aria-expanded="${!closed}"><span class="chev">${ICONS.down}</span>
        <span><h2 class="sectitle">▶ My YouTube</h2><span class="seccount">${d ? `${d.playlists.length} playlists · ${d.liked.length} liked · ${d.subs.length} subscriptions · updated ${ytAgo(new Date(d.at).toISOString())}` : 'Your YouTube account'}</span></span></button>
      <div class="row">${S.offline ? '' : `<button class="iconbtn" data-act="ytmeload" title="${ytMeTokOk() ? 'Refresh' : 'Reconnect and refresh'}" aria-label="Refresh">${S.ytMeBusy ? '…' : '↻'}</button>`}</div></header>
    ${closed ? '' : `${S.ytMeErr ? `<p class="warn" style="margin:.2rem 0 .5rem">⚠ ${esc(S.ytMeErr)}</p>` : ''}${d ? `<div class="yttabs" role="tablist">${[['playlists', 'Playlists'], ['liked', 'Liked'], ['subs', 'Subscriptions']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-act="ytmetab" data-tab="${k}">${l}</button>`).join('')}</div>` : ''}
      <ol class="cilist">${body}</ol>${stale && d && !S.ytMeBusy && !S.offline ? '<p class="mute ytoff">Tap ↻ to check for changes.</p>' : ''}`}
  </section>`;
}
function ytMeFind(b){
  const li = b.closest('.ytrow'), ctx = li.dataset.ctx, d = ytMeData();
  const list = ctx === 'liked' ? d?.liked || [] : S.ytPlItems[ctx.slice(3)]?.items || [];
  return { v: list.find(x => x.id === li.dataset.v), list, label: ctx === 'liked' ? 'Liked videos' : (d?.playlists.find(p => p.id === ctx.slice(3))?.title || 'YouTube playlist') };
}
onAct({
  ytmeconnect: async () => {
    try { await ytMeToken('select_account consent'); store.set(prefKey('ytmeon'), '1'); toast('Connected — your YouTube is on the Play page', 4000); await ytMeLoad(); }
    catch (e){ S.ytMeErr = e.message; render(); }
  },
  ytmeoff: async () => {
    if (!confirm('Disconnect your YouTube from this app on this device? Nothing on YouTube changes.')) return;
    try { if (S.ytTok) google.accounts.oauth2.revoke(S.ytTok.t, () => {}); } catch {}
    S.ytTok = null; store.set(prefKey('ytmeon'), null); store.set(ytMeKey(), null); S.ytPlItems = {}; S.ytMeErr = ''; render();
  },
  ytmeload: async () => ytMeLoad(),
  ytmetab: async b => { S.ytMeTab = b.dataset.tab; rerenderCatalog(); },
  ytplopen: async b => { const id = b.closest('.ytpl').dataset.pl; S.ytPlOpen = S.ytPlOpen === id ? null : id; rerenderCatalog(); if (S.ytPlOpen) ytPlLoad(id); },
  ytplall: async b => { const it = S.ytPlItems[b.closest('.ytpl').dataset.pl]?.items || [], d = ytMeData(); if (it.length) startQueue(it.map(ytItem), d?.playlists.find(p => p.id === b.closest('.ytpl').dataset.pl)?.title || 'YouTube playlist'); },
  ytmeplay: async b => { const { v } = ytMeFind(b); if (v) startQueue([ytItem(v)], v.title); },
  ytmequeue: async b => { const { v, label } = ytMeFind(b); if (v) enqueueItem(ytItem(v), label); },
  ytsubadd: async b => {
    const id = b.closest('.ytsub').dataset.ch, s = ytMeData()?.subs.find(x => x.id === id); if (!s) return;
    if (!ytChannels().some(c => c.id === id)) await saveCfg(cfg => { cfg.ytChannels = [...(cfg.ytChannels || []), { id, title: s.title, handle: '', thumb: s.thumb }]; });
    toast(`${s.title} is now on the Play page for everyone`, 3500); rerenderCatalog();
  },
});
function ytMeCard(){
  const on = ytMeOn(), d = ytMeData();
  return `<div class="ytme-set"><h3 style="margin:.9rem 0 .2rem;font-size:1rem">My YouTube <span class="mute" style="font-weight:400">(optional, this profile)</span></h3>
    <p class="mute" style="font-size:.85rem;margin:.1rem 0 .5rem">Show your own playlists, liked videos and subscriptions on the Play page. Read-only: nothing on YouTube changes. Watch Later and watch history aren't available to apps.</p>
    ${S.ytMeErr && S.tab === 'settings' ? `<p class="warn" style="font-size:.85rem">⚠ ${esc(S.ytMeErr)}</p>` : ''}
    ${on ? `<p style="margin:.2rem 0">✓ Connected${d ? ` · ${d.playlists.length} playlists, ${d.liked.length} liked, ${d.subs.length} subscriptions` : ''}</p>
      <div class="row"><button class="btn" data-act="ytmeload">↻ Refresh</button><button class="btn" data-act="ytmeoff">Disconnect</button></div>`
      : `<button class="btn" data-act="ytmeconnect">Connect my YouTube</button>
      <details class="mute" style="font-size:.82rem;margin-top:.4rem"><summary>Before you connect</summary>Google will say the app isn't verified (it's your own app) — tap <b>Advanced → Go to …</b> to continue. Only Google accounts added as <b>test users</b> in your Google Cloud project (OAuth consent screen → Test users) can connect. Turn on the YouTube Data API in that project too (you already did for channels).</details>`}
  </div>`;
}

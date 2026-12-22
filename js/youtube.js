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

/* Play page sections, one per channel (after your own sections) */
S.ytTab ||= {}; S.ytMore ||= {}; S.ytBusy ||= new Set(); S.ytErr ||= {};
function ytSections(){
  const chans = ytChannels(); if (!chans.length) return '';
  return chans.map(ch => {
    const sid = 'yt-' + ch.id, closed = S.collapsed.has(sid) && !S.catQ.trim();
    const c = ytCached(ch.id), tab = S.ytTab[ch.id] || 'videos';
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
        <div class="ci-text"><div class="ci-title">${esc(v.title)}</div><div class="ci-meta"><span>${[dur(v.dur), v.at ? ytAgo(v.at) : '', S.lastMap?.[ref] ? '✓ ' + relDay(S.lastMap[ref]) : ''].filter(Boolean).join(' · ')}</span></div></div>
        ${S.offline ? '' : `<button class="qadd" data-act="ytqueue" aria-label="Add to queue" title="Add to queue">＋</button><button class="playbtn" data-act="ytplay" aria-label="Play ${esc(v.title)}" title="Play">${ICONS.play}</button>`}</li>`; }).join('');
    const nv = c?.videos?.length || 0, ns = c?.shorts?.length || 0;
    return `<section class="card catsec ytsec ${closed ? 'closed' : ''}" id="sec-${sid}">
      <header class="sechead"><button class="secbtn" data-act="sectoggle" data-sec="${sid}" aria-expanded="${!closed}">
          <span class="chev">${ICONS.down}</span><span><h2 class="sectitle">${ch.thumb ? `<img class="ytav" src="${esc(ch.thumb)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}${esc(ch.title)}</h2>
          <span class="seccount">YouTube channel${c ? ` · ${nv} videos · ${ns} shorts · updated ${ago}` : ''}</span></span></button>
        <div class="row">${closed || !ytKeyOk() || S.offline ? '' : `<button class="iconbtn" data-act="ytrefresh" data-ch="${ch.id}" title="Check for new videos" aria-label="Check for new videos">${S.ytBusy.has(ch.id) ? '…' : '↻'}</button>`}</div></header>
      ${closed ? '' : `${c ? `<div class="yttabs" role="tablist">
          <button role="tab" aria-selected="${tab === 'videos'}" class="${tab === 'videos' ? 'on' : ''}" data-act="yttab" data-ch="${ch.id}" data-tab="videos">Videos · ${nv}</button>
          <button role="tab" aria-selected="${tab === 'shorts'}" class="${tab === 'shorts' ? 'on' : ''}" data-act="yttab" data-ch="${ch.id}" data-tab="shorts">Shorts · ${ns}</button></div>` : ''}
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
        <button class="iconbtn" data-act="ytmove" data-ch="${c.id}" data-dir="-1" title="Move up" ${i === 0 ? 'disabled' : ''}>${ICONS.up}</button>
        <button class="iconbtn" data-act="ytmove" data-ch="${c.id}" data-dir="1" title="Move down" ${i === chans.length - 1 ? 'disabled' : ''}>${ICONS.down}</button>
        <button class="iconbtn" data-act="ytdel" data-ch="${c.id}" title="Remove" aria-label="Remove ${esc(c.title)}">✕</button></li>`).join('')}</ul>` : ''}
  </div>`;
}

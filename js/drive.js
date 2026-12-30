/* ---------- Drive API ---------- */
async function api(url, opts = {}){
  if (!tokenValid()) throw new AuthErr();
  const r = await fetch(url, { ...opts, headers: { ...(opts.headers || {}), Authorization: 'Bearer ' + S.token } });
  if (r.status === 401){ S.tokenExp = 0; showAuthBanner(); throw new AuthErr(); }
  if (!r.ok){
    let msg = r.status + ' ' + r.statusText;
    try { const j = await r.json(); msg = j.error?.message || msg; } catch {}
    throw new Error(msg);
  }
  return r;
}
/* Lists EVERYTHING in the folder and decides here what counts as a video.
   Drive sometimes labels uploaded .mp4s as application/octet-stream, and
   shortcuts carry their real type in shortcutDetails — a server-side
   "mimeType contains 'video/'" query silently drops both. */
const VIDEO_EXT = /\.(mp4|m4v|mov|webm|mkv)$/i;
const AUDIO_EXT = /\.(m4a|mp3|aac|wav|ogg|oga|opus|flac)$/i;
function classifyFolderFiles(files){
  const videos = [], scan = { total: files.length, videos: 0, audio: 0, folders: 0, shortcuts: 0, others: [] };
  for (const f of files){
    if (f.name === CONFIG_NAME) continue;
    const sc = f.mimeType === 'application/vnd.google-apps.shortcut' ? f.shortcutDetails : null;
    const mime = sc ? (sc.targetMimeType || '') : (f.mimeType || '');
    if (mime === 'application/vnd.google-apps.folder'){ scan.folders++; continue; }
    // Extension wins over type: Drive labels some .m4a files video/mp4.
    const isAudio = AUDIO_EXT.test(f.name) || (mime.startsWith('audio/') && !VIDEO_EXT.test(f.name));
    if (isAudio || mime.startsWith('video/') || VIDEO_EXT.test(f.name)){
      videos.push({ id: sc ? sc.targetId : f.id, name: f.name, size: sc ? undefined : f.size, shortcut: !!sc, media: isAudio ? 'audio' : 'video',
        noDownload: sc ? undefined : f.capabilities?.canDownload === false, dur: sc ? undefined : Number(f.videoMediaMetadata?.durationMillis) || undefined });
      if (isAudio) scan.audio++; else scan.videos++;
      if (sc) scan.shortcuts++;
    } else scan.others.push(`${f.name} (${mime || 'unknown type'})`);
  }
  return { videos, scan };
}
async function listVideos(folderId){
  const all = []; let pageToken = '';
  do {
    const p = new URLSearchParams({
      q: `'${folderId}' in parents and trashed=false`,
      fields: 'nextPageToken,files(id,name,size,mimeType,thumbnailLink,capabilities(canDownload),videoMediaMetadata(durationMillis),shortcutDetails(targetId,targetMimeType))', pageSize: '1000',
      supportsAllDrives: 'true', includeItemsFromAllDrives: 'true'
    });
    if (pageToken) p.set('pageToken', pageToken);
    const j = await (await api(`${API}/files?${p}`)).json();
    all.push(...(j.files || [])); pageToken = j.nextPageToken || '';
  } while (pageToken);
  const { videos, scan } = classifyFolderFiles(all);
  S.dThumb ||= {}; for (const f of all) if (f.thumbnailLink && !f.shortcutDetails) S.dThumb[f.id] = f.thumbnailLink;   // Drive's own thumbnails: the links expire after a few hours, so they're kept in memory only (modern.js mThumbs)
  // Shortcuts don't report the target's size; seeking needs it, so look it up.
  for (const v of videos.filter(v => v.shortcut)){
    try {
      const m = await (await api(`${API}/files/${v.id}?fields=size,thumbnailLink,capabilities(canDownload),videoMediaMetadata(durationMillis)&supportsAllDrives=true`)).json();
      if (m.thumbnailLink) S.dThumb[v.id] = m.thumbnailLink;
      v.size = m.size; v.noDownload = m.capabilities?.canDownload === false; v.dur = Number(m.videoMediaMetadata?.durationMillis) || undefined;
    } catch {}
  }
  scan.at = new Date();
  S.lastScan = scan;
  setTimeout(() => mThumbs(), 1500);
  return videos;
}
async function findConfig(folderId){
  const p = new URLSearchParams({
    q: `name='${CONFIG_NAME}' and '${folderId}' in parents and trashed=false`,
    fields: 'files(id)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true'
  });
  const j = await (await api(`${API}/files?${p}`)).json();
  return j.files?.[0]?.id || null;
}
function normalizeCfg(c){
  c = c && typeof c === 'object' ? c : {};
  c.version = 1;
  c.items = Array.isArray(c.items) ? c.items : [];
  c.profiles = Array.isArray(c.profiles) ? c.profiles : [];
  const maxNum = c.items.reduce((m, i) => Math.max(m, i.num || 0), 0);
  c.nextNumber = Math.max(Number(c.nextNumber) || 1, maxNum + 1);
  c.profiles.forEach(p => {
    p.playlists = Array.isArray(p.playlists) ? p.playlists : [];
    p.schedule = p.schedule && typeof p.schedule === 'object' ? p.schedule : {};
    for (const k of Object.keys(p.schedule)) p.schedule[k] = [].concat(p.schedule[k] || []).filter(Boolean); // weekday → [playlist ids]
    p.repeats = Array.isArray(p.repeats) ? p.repeats.filter(r => r && r.pl && r.freq && r.start) : [];             // repeating plans with start/until
    p.dated = p.dated && typeof p.dated === 'object' ? p.dated : {};                                          // 'YYYY-MM-DD' → [playlist ids]
    for (const k of Object.keys(p.dated)) p.dated[k] = [].concat(p.dated[k] || []).filter(Boolean);
    p.history = Array.isArray(p.history) ? p.history : [];
    p.programs = Array.isArray(p.programs) ? p.programs : [];
  });
  normalizeCatalog(c);
  return c;
}
async function readConfig(id){
  const r = await api(`${API}/files/${id}?alt=media&supportsAllDrives=true`);
  return normalizeCfg(await r.json());
}
async function createConfig(folderId, obj){
  const b = 'fp' + uid();
  const meta = { name: CONFIG_NAME, parents: [folderId], mimeType: 'application/json' };
  const body = `--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(meta)}\r\n--${b}\r\nContent-Type: application/json\r\n\r\n${JSON.stringify(obj, null, 1)}\r\n--${b}--`;
  const r = await api(`${UPLOAD}/files?uploadType=multipart&supportsAllDrives=true&fields=id`,
    { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body });
  return (await r.json()).id;
}
async function writeConfig(id, obj){
  await api(`${UPLOAD}/files/${id}?uploadType=media&supportsAllDrives=true`,
    { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj, null, 1) });
}
/* Every edit re-reads the latest file, applies the change, then writes —
   so two family members editing at different times never overwrite each other. */
let saving = Promise.resolve();
function saveCfg(mutator, opts = {}){
  if (S.offline){
    S.lastSaveError = "you're offline";
    if (!opts.quiet) toast("You're offline — this change can't be saved until you're back online", 4500);
    return Promise.resolve(null);
  }
  const run = saving.then(async () => {
    if (!tokenValid() && tokenClient) await requestToken('');   // sign-in lasts ~1 hour; renew it before saving
    if (!S.cfgId) S.cfgId = await findConfig(S.folderId);         // opened signed-out from an older saved copy
    const latest = await readConfig(S.cfgId);
    const res = mutator(latest);
    latest.updatedAt = new Date().toISOString();
    await writeConfig(S.cfgId, latest);
    S.cfg = latest; cacheCfg(); S.cfgReadAt = Date.now(); try { placePull(); } catch {} render();
    return res === undefined ? true : res;
  });
  saving = run.catch(() => {});
  return run.catch(e => { S.lastSaveError = e.message; if (!opts.quiet) toast('Save failed: ' + e.message, 4500); return null; });
}

/* Move an item from number `from` to `to`. If `to` is taken, the two swap.
   Every profile's playlists are rewritten so they keep pointing at the same files. */
function renumberItem(cfg, from, to){
  const a = cfg.items.find(i => i.num === from);
  if (!a) throw new Error(`#${from} is not in the library`);
  if (from === to) return true;
  const b = cfg.items.find(i => i.num === to);
  a.num = to;
  if (b) b.num = from;
  const map = n => n === from ? to : (b && n === to) ? from : n;
  cfg.profiles.forEach(p => p.playlists.forEach(pl => { pl.items = pl.items.map(map); }));
  cfg.nextNumber = Math.max(cfg.nextNumber, to + 1);
  return true;
}

/* ---------- library sync ---------- */
function applySync(cfg, files){
  let added = 0, changed = false;
  const present = new Set(files.map(f => f.id));
  const known = new Map(cfg.items.filter(i => i.type === 'drive').map(i => [i.id, i]));
  for (const it of known.values()){
    if (it.linked) continue;   // added from a link, not from the folder
    const miss = !present.has(it.id);
    if (!!it.missing !== miss){ if (miss) it.missing = true; else delete it.missing; changed = true; }
  }
  files.slice().sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })).forEach(f => {
    const it = known.get(f.id);
    if (it){
      if (f.size && it.size !== f.size){ it.size = f.size; changed = true; }
      if (it.file !== f.name){ it.file = f.name; changed = true; }
      if (f.media && it.media !== f.media){ it.media = f.media; changed = true; }
      if (f.noDownload !== undefined && !!it.noDownload !== f.noDownload){ if (f.noDownload) it.noDownload = true; else delete it.noDownload; changed = true; }
      if (f.dur && it.dur !== f.dur){ it.dur = f.dur; changed = true; }
      return;
    }
    cfg.items.push({ num: cfg.nextNumber++, type: 'drive', id: f.id, title: f.name.replace(/\.[^.]+$/, ''), file: f.name, size: f.size, media: f.media || 'video', ...(f.noDownload ? { noDownload: true } : {}), ...(f.dur ? { dur: f.dur } : {}) });
    added++; changed = true;
  });
  return { added, changed };
}
async function syncFolder(quiet){
  if (S.syncing) return;
  S.syncing = true; render();
  try {
    const files = await listVideos(S.folderId);
    const probe = applySync(structuredClone(S.cfg), files);
    if (probe.changed){
      const r = await saveCfg(cfg => applySync(cfg, files));
      if (r && (!quiet || r.added)) toast(r.added ? `Added ${r.added} new file${r.added > 1 ? 's' : ''}` : 'Library updated');
    } else if (!quiet) toast('Library is up to date');
  } catch (e){
    S.lastScan = { error: e.message, at: new Date() };
    if (!quiet || !(e instanceof AuthErr)) toast('Sync failed: ' + e.message, 4500);
  }
  S.syncing = false; render();
}

async function fetchYTTitle(id){
  const watch = encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  for (const url of [`https://www.youtube.com/oembed?url=${watch}&format=json`, `https://noembed.com/embed?url=${watch}`]){
    try { const r = await fetch(url); if (r.ok){ const j = await r.json(); if (j.title) return j.title; } } catch {}
  }
  return null;
}
async function addYouTube(input){
  const id = parseYouTubeId(input);
  if (!id) return toast('That doesn\'t look like a YouTube link');
  const dup = S.cfg.items.find(i => i.type === 'youtube' && i.id === id);
  if (dup) return toast(`Already in library as #${dup.num}`);
  toast('Adding…');
  const title = await fetchYTTitle(id) || prompt('Couldn\'t fetch the title. Name this video:', 'YouTube video') || 'YouTube ' + id;
  const n = await saveCfg(cfg => {
    const ex = cfg.items.find(i => i.type === 'youtube' && i.id === id);
    if (ex) return ex.num;
    const num = cfg.nextNumber++;
    cfg.items.push({ num, type: 'youtube', id, title });
    return num;
  });
  if (n){ toast(`Added as #${n}`); ensureYTApi().catch(() => {}); }
}

/* ---------- lookups ---------- */
const isDevNum = n => typeof n === 'string' && /^d\d+$/i.test(n);
const itemByNum = n => isDevNum(n) ? S.dev.find(i => i.num === n.toUpperCase()) : S.cfg.items.find(i => i.num === Number(n) && i.type !== 'local');
const numLabel = n => isDevNum(String(n)) ? String(n) : '#' + n;
const curProfile = (cfg = S.cfg) => cfg?.profiles.find(p => p.id === S.profileId);

/* When you come back to the app (it can stay open for days on a phone), read the shared config again, so sections,
   meditations and links that someone else added show up. Read only: nothing is written, and a save in progress,
   an open dialog or being offline or signed out skips it. */
S.cfgReadAt = Date.now();
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || S.offline || !S.cfgId || !tokenValid() || Date.now() - S.cfgReadAt < 60e3) return;
  if (S.savingEditor || document.querySelector('dialog[open]')) return;
  S.cfgReadAt = Date.now();
  try {
    await saving;   // let any save finish first
    const latest = await readConfig(S.cfgId);
    if (latest.updatedAt && latest.updatedAt !== S.cfg?.updatedAt && !document.querySelector('dialog[open]')){ S.cfg = latest; cacheCfg(); try { placePull(); } catch {} render(); }
  } catch {}
});

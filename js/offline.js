/* ======================================================================
   FILES ON THIS DEVICE + OFFLINE MODE
   Files picked from this phone/computer are copied into the browser's
   storage (IndexedDB) on this device only. Each gets a normal library
   number; other devices see it as "on <device> only". A copy of the
   library/catalog is also kept here so the player opens with no internet.
   ====================================================================== */
const idbOpen = (() => { let p; return () => p ||= new Promise((res, rej) => {
  const r = indexedDB.open('family-player', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('files'); r.result.createObjectStore('meta'); };
  r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
}); })();
async function idbReq(storeName, mode, fn){
  const db = await idbOpen();
  return new Promise((res, rej) => {
    const tx = db.transaction(storeName, mode), req = fn(tx.objectStore(storeName));
    tx.oncomplete = () => res(req?.result); tx.onerror = tx.onabort = () => rej(tx.error || new Error('storage error'));
  });
}
const idbGet = (st, k) => idbReq(st, 'readonly', o => o.get(k));
const idbPut = (st, k, v) => idbReq(st, 'readwrite', o => o.put(v, k));
const idbDel = (st, k) => idbReq(st, 'readwrite', o => o.delete(k));
const idbKeys = st => idbReq(st, 'readonly', o => o.getAllKeys());
const DEVICE_ID = store.get('fp_device') || (() => { const id = 'd' + uid() + uid(); store.set('fp_device', id); return id; })();
function deviceName(){
  const saved = store.get('fp_device_name'); if (saved) return saved;
  const ua = navigator.userAgent, kind = /iPhone/.test(ua) ? 'iPhone' : /iPad|Macintosh.*Mobile/.test(ua) ? 'iPad' : /Android/.test(ua) ? 'Android phone'
    : /Macintosh/.test(ua) ? 'Mac' : /Windows/.test(ua) ? 'PC' : 'device';
  const n = `${curProfile()?.name || 'This'}'s ${kind}`; store.set('fp_device_name', n); return n;
}
S.localIds = new Set(); S.dev = [];
/* Files on this device have their own numbers, D1, D2…, kept only on this device (IndexedDB),
   so they never use up the family's shared numbers. */
const devItem = d => ({ type: 'local', id: d.id, num: 'D' + d.n, dn: d.n, title: d.title, file: d.file, size: d.size, media: d.media, deviceId: DEVICE_ID });
async function loadLocalIndex(){
  try { S.localIds = new Set(await idbKeys('files')); } catch { S.localIds = new Set(); }
  try { S.copies = new Map(Object.entries((await idbGet('meta', 'copies')) || {})); } catch { S.copies = new Map(); }
  try { S.ciOff = new Map(Object.entries((await idbGet('meta', 'ciofl')) || {})); } catch { S.ciOff = new Map(); }
  try { S.dev = ((await idbGet('meta', 'devitems')) || []).map(devItem); } catch { S.dev = []; }
}
function saveDev(){
  return idbPut('meta', 'devitems', S.dev.map(d => ({ id: d.id, n: d.dn, title: d.title, file: d.file, size: d.size, media: d.media }))).catch(e => toast('Couldn\'t save the device file list: ' + e.message, 5000));
}
const nextDevNum = () => { const n = Math.max(S.dev.reduce((m, d) => Math.max(m, d.dn), 0), Number(store.get('fp_devmax') || 0)) + 1; store.set('fp_devmax', String(n)); return n; };
const isHere = it => it?.type === 'local' && S.localIds.has(it.id) && S.dev.some(d => d.id === it.id);
/* Earlier versions gave device files shared numbers. Give them D-numbers here, take them out of the
   shared library, point playlists at the D-numbers, and hand back the shared numbers they used. */
async function migrateLegacyLocal(){
  const legacy = S.cfg.items.filter(i => i.type === 'local' && i.deviceId === DEVICE_ID).sort((a, b) => a.num - b.num);
  if (!legacy.length) return;
  const map = {};
  for (const it of legacy){
    let d = S.dev.find(x => x.id === it.id);
    if (!d){ d = devItem({ id: it.id, n: nextDevNum(), title: it.title, file: it.file, size: it.size, media: it.media }); S.dev.push(d); }
    map[it.num] = d.num;
  }
  await saveDev();
  if (S.offline || !tokenValid()) return;   // shared library tidied the next time we're signed in
  const ok = await saveCfg(cfg => {
    const moved = new Set(cfg.items.filter(i => i.type === 'local' && i.deviceId === DEVICE_ID).map(i => i.num));
    cfg.items = cfg.items.filter(i => !(i.type === 'local' && i.deviceId === DEVICE_ID));
    cfg.profiles.forEach(pr => pr.playlists.forEach(pl => { pl.items = pl.items.map(x => map[x] ?? x); }));
    const top = cfg.items.reduce((m, i) => Math.max(m, typeof i.num === 'number' ? i.num : 0), 0);
    let free = true; for (let k = top + 1; k < cfg.nextNumber; k++) if (!moved.has(k)) free = false;
    if (free) cfg.nextNumber = top + 1;   // only the device files used those numbers: give them back
  }, { quiet: true });
  if (ok) toast(`Files saved on this device now have their own numbers: ${Object.values(map).join(', ')}`, 6000);
}
function playable(it){
  if (!it || it.missing) return false;
  if (it.type === 'local') return isHere(it);
  if (hasCopy(it)) return true;
  return !S.offline;
}
function cacheCfg(){
  if (!S.folderId || !S.cfg || S.offline) return;
  if (S.cfgId) store.set('fp_cfgid_' + S.folderId, S.cfgId);
  idbPut('meta', 'cfg_' + S.folderId, S.cfg).then(() => store.set('fp_hascache', '1')).catch(() => {});
}
/* Signed out (token expired) but this device has a saved copy of the library: open the app anyway.
   The catalog, history, playlists, YouTube and files saved on this device all work; a Drive video
   or a change asks for one tap to sign in, then everything refreshes from Drive. */
async function enterSignedOut(){
  S.folderId = store.get('fp_folder');
  let cached = null; try { cached = S.folderId && await idbGet('meta', 'cfg_' + S.folderId); } catch {}
  if (!cached) return false;
  S.signedOut = true; S.cfg = normalizeCfg(cached); S.cfgId = store.get('fp_cfgid_' + S.folderId);
  S.profileId = store.get('fp_profile_' + S.folderId);
  if (!curProfile()){ S.signedOut = false; S.cfg = null; return false; }
  await migrateLegacyLocal(); showApp(); recoverLiveSession(); runPendingPlay();
  showAuthBanner();
  return true;
}
/* Just signed in again after a signed-out start: get the latest library from Drive, quietly. */
async function goOnline(){
  if (!S.folderId) return;
  try {
    if (!S.cfgId) S.cfgId = await findConfig(S.folderId);
    if (!S.cfgId) return;
    S.cfg = await readConfig(S.cfgId); cacheCfg(); try { placePull(); } catch {}
    if (!curProfile()) return showGate('profile');
    await migrateLegacyLocal(); render();
  } catch {}
  syncFolder(true).then(ensureCatalog).then(() => scheduleHistFlush(500));
}
async function enterOffline(reason){
  S.folderId = store.get('fp_folder');
  let cached = null; try { cached = S.folderId && await idbGet('meta', 'cfg_' + S.folderId); } catch {}
  if (!cached) return showGate('offlinenone');
  S.offline = true; S.cfg = normalizeCfg(cached); S.cfgId = null;
  S.profileId = store.get('fp_profile_' + S.folderId);
  if (!curProfile()) return showGate('profile');
  await migrateLegacyLocal(); showApp(); recoverLiveSession();
  if (reason) toast(reason, 5000);
}
const fmtBytes = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? Math.round(b / 1e6) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
async function updateStorageInfo(){
  const el = $('#storageinfo'); if (!el || !navigator.storage?.estimate) return;
  try {
    const [{ usage = 0, quota = 0 }, persisted] = await Promise.all([navigator.storage.estimate(), navigator.storage.persisted?.() ?? false]);
    const mine = S.dev.filter(isHere), cps = S.cfg.items.filter(hasCopy).length;
    el.innerHTML = `${[mine.length || !cps ? `${mine.length} device file${mine.length === 1 ? '' : 's'}` : '', cps ? `${cps} Drive file${cps === 1 ? '' : 's'} kept offline` : ''].filter(Boolean).join(' + ')} on this device · using ${fmtBytes(usage)} of about ${fmtBytes(quota)} this browser allows. `
      + (persisted ? '<span class="ok">Protected from automatic cleanup.</span>'
                   : '<span class="warn">The browser may clear these copies if the player isn\'t opened for a while — on iPhone, add it to your Home Screen (Share → Add to Home Screen) to keep them.</span>');
  } catch {}
}
async function addLocalFiles(fileList, replaceId){
  const files = [...fileList].filter(f => /^(video|audio)\//.test(f.type) || VIDEO_EXT.test(f.name) || AUDIO_EXT.test(f.name));
  if (!files.length) return toast('Pick video or audio files');
  try { await navigator.storage?.persist?.(); } catch {}
  if (replaceId){   // put a cleared copy back, same number
    toast('Saving on this device…', 60000);
    try { await idbPut('files', replaceId, files[0]); S.localIds.add(replaceId); toast('Saved — it plays again'); render(); }
    catch (e){ toast(`Couldn't save on this device: ${e.message}. Storage may be full.`, 6000); }
    return;
  }
  const added = [], dupes = [];
  for (const [i, f] of files.entries()){
    if (S.dev.some(it => it.file === f.name && it.size === f.size && S.localIds.has(it.id))){ dupes.push(f.name); continue; }
    toast(`Saving ${i + 1} of ${files.length} on this device…`, 120000);
    const id = 'l' + uid() + uid();
    try { await idbPut('files', id, f); S.localIds.add(id); }
    catch (e){ toast(`Couldn't save "${f.name}" on this device: ${e.message}. Storage may be full.`, 6000); continue; }
    const audio = AUDIO_EXT.test(f.name) || (f.type.startsWith('audio/') && !VIDEO_EXT.test(f.name));
    added.push({ id, name: f.name, size: f.size, media: audio ? 'audio' : 'video' });
  }
  if (!added.length){ if (dupes.length) toast(`Already on this device: ${dupes.join(', ')}`, 5000); return; }
  const nums = [];
  for (const a of added){ const d = devItem({ id: a.id, n: nextDevNum(), title: a.name.replace(/\.[^.]+$/, ''), file: a.name, size: a.size, media: a.media }); S.dev.push(d); nums.push(d.num); }
  await saveDev();
  toast(`Added ${nums.join(', ')} on this device${dupes.length ? ` (${dupes.length} already here)` : ''}`, 4000);
}
/* ---------- Drive files kept offline ----------
   A copy of a shared Drive file saved on this device, under the SAME number (#3 stays #3).
   Playback uses the copy first, so it works with no internet and when Drive has paused
   downloads of the file ("download limit"). Copies are per device; nothing is shared. */
S.copies = new Map();   // Drive file id -> { size, dsize (Drive size when saved), at, how }
const copyKey = id => 'c:' + id;
const hasCopy = it => it?.type === 'drive' && S.copies.has(it.id) && S.localIds.has(copyKey(it.id));
const copyOld = it => { const c = S.copies.get(it.id); return !!(c && it.size && c.dsize && Number(it.size) !== Number(c.dsize)); };
const saveCopies = () => idbPut('meta', 'copies', Object.fromEntries(S.copies)).catch(e => toast('Couldn\'t save the offline list: ' + e.message, 5000));
async function putCopy(it, blob, how){
  try { await navigator.storage?.persist?.(); } catch {}
  await idbPut('files', copyKey(it.id), blob);
  S.localIds.add(copyKey(it.id));
  S.copies.set(it.id, { size: blob.size, dsize: it.size ? Number(it.size) : null, at: Date.now(), how });
  await saveCopies();
}
async function removeCopy(it){
  await idbDel('files', copyKey(it.id)).catch(() => {});
  S.localIds.delete(copyKey(it.id)); S.copies.delete(it.id); await saveCopies();
}
function driveErrText(msg){
  if (/quota|limit|too many/i.test(msg)) return 'Google Drive has paused downloads of this file for now (too many plays or downloads recently). Try again later, or choose the same file from this device below.';
  if (/cannot be downloaded|cannotDownload/i.test(msg)) return 'The owner turned off downloads for this file, so it can\'t be saved from Drive. Choose the same file from this device below.';
  return 'Drive said: ' + msg;
}
async function downloadCopy(it){
  if (S.offline) return toast('You\'re offline — connect to the internet to save a copy from Drive', 4500);
  if (!tokenValid()) return withToken(() => downloadCopy(it));
  if (S.dl) return toast('Another file is still being saved — wait for it to finish', 3500);
  const ctrl = new AbortController();
  S.dl = { id: it.id, got: 0, total: Number(it.size) || 0, ctrl };
  renderOffDlg(it); refreshDlRow(it);
  try {
    const r = await api(`${API}/files/${encodeURIComponent(it.id)}?alt=media&supportsAllDrives=true`, { signal: ctrl.signal });
    S.dl.total = Number(r.headers.get('Content-Length')) || S.dl.total;
    const parts = [], rd = r.body.getReader(); let last = 0;
    for (;;){
      const { done, value } = await rd.read(); if (done) break;
      parts.push(value); S.dl.got += value.length;
      if (Date.now() - last > 400){ last = Date.now(); renderOffDlg(it, true); refreshDlRow(it); }
    }
    const type = r.headers.get('Content-Type') || (it.media === 'audio' ? 'audio/mp4' : 'video/mp4');
    const blob = new Blob(parts, { type });
    if (it.size && blob.size !== Number(it.size)) throw new Error(`the download stopped early (${fmtBytes(blob.size)} of ${fmtBytes(Number(it.size))})`);
    await putCopy(it, blob, 'drive');
    S.dl = null;
    if (!S.batch) toast(`#${it.num} is kept on this device — it plays without internet`, 4000);
    if ($('#offdlg').open && S.offId === it.id) renderOffDlg(it);
    render();
    return true;
  } catch (e){
    const cancelled = e.name === 'AbortError';
    S.dl = null;
    if (!cancelled){ S.offErr = { id: it.id, text: e instanceof AuthErr ? 'Your Google sign-in expired — sign in again, then retry.' : /storage|quota.*exceeded|QuotaExceeded/i.test(e.name + e.message) && !/download/i.test(e.message) ? 'There isn\'t enough storage on this device for this file.' : driveErrText(e.message) }; }
    toast(cancelled ? 'Stopped — nothing was saved' : `Couldn't save #${it.num} for offline`, 3500);
    if (cancelled && S.batch) S.batch.stop = true;
  }
  if ($('#offdlg').open && S.offId === it.id) renderOffDlg(it);
  render();
  return false;
}
function refreshDlRow(it){
  const pct = S.dl?.id === it.id ? Math.round(100 * S.dl.got / (S.dl.total || 1)) : null;
  const b = document.querySelector(`#librows .dlp[data-n="${it.num}"]`);
  if (b && pct != null) b.textContent = pct + '%';
  if (S.batch && pct != null) toast(`Saving "${S.batch.name}" offline · ${S.batch.i} of ${S.batch.n} · ${pct}%`, 60000);
}
/* Device files (D-numbers) that may be the same file: same size first. */
function devMatches(it){
  const sz = Number(it.size) || -1, norm = t => String(t || '').toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '');
  return S.dev.filter(isHere).map(d => ({ d, same: d.size === sz, name: norm(d.file || d.title) === norm(it.file || it.title) }))
    .sort((a, b) => (b.same - a.same) || (b.name - a.name) || a.d.dn - b.d.dn);
}
function renderOffDlg(it, progressOnly){
  if (!$('#offdlg').open || S.offId !== it.id) return;
  const dl = S.dl?.id === it.id ? S.dl : null, pct = dl ? Math.round(100 * dl.got / (dl.total || 1)) : 0;
  if (progressOnly && dl && $('#offprog')){ $('#offprog').innerHTML = `<div class="bar"><i style="width:${pct}%"></i></div>Saving… ${fmtBytes(dl.got)}${dl.total ? ' of ' + fmtBytes(dl.total) : ''}`; return; }
  const c = S.copies.get(it.id), have = hasCopy(it), err = S.offErr?.id === it.id ? S.offErr.text : '';
  const where = /iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer';
  const matches = devMatches(it);
  $('#offbody').innerHTML = `<h2 id="off-h">#${it.num} · ${esc(it.title)}</h2>
    ${have ? `<p class="ok" style="margin:.2rem 0">✓ Kept on this ${where}${c?.size ? ` · ${fmtBytes(c.size)}` : ''}${c?.at ? ` · saved ${new Date(c.at).toLocaleDateString()}` : ''}${c?.how === 'device' ? ' · chosen from this device' : ''}.</p>
      <p class="mute" style="font-size:.88rem;margin:.2rem 0">#${it.num} plays from this copy — with or without internet — and doesn't use Drive's download limit.</p>
      ${copyOld(it) ? '<p class="warn" style="font-size:.88rem">The file in Drive has changed since this copy was saved. Save it again to get the new version.</p>' : ''}`
    : `<p class="mute" style="font-size:.9rem;margin:.2rem 0">Keep a copy on this ${where} under the same number, #${it.num}. Playlists and the catalog stay as they are; #${it.num} then plays from this copy, with or without internet, and even when Drive has paused downloads of the file.${it.size ? ` Size: ${fmtBytes(Number(it.size))}.` : ''}</p>`}
    ${dl ? `<div id="offprog"><div class="bar"><i style="width:${pct}%"></i></div>Saving… ${fmtBytes(dl.got)}${dl.total ? ' of ' + fmtBytes(dl.total) : ''}</div>
      <p class="mute" style="font-size:.85rem">Keep this page open until it finishes.</p>` : ''}
    ${err ? `<p class="warn" role="alert" style="font-size:.9rem">${esc(err)}</p>` : ''}
    <div class="opts">
      ${dl ? '<button class="btn" data-act="offcancel">Stop saving</button>' : `
      ${it.noDownload ? '' : `<button class="btn ${have && !copyOld(it) ? '' : 'pri'}" data-act="offdl" ${S.offline ? 'disabled' : ''}>⬇ ${have ? 'Save again from Drive' : 'Save from Drive'}${S.offline ? ' (needs internet)' : ''}</button>`}
      <button class="btn" data-act="offpick">📁 Choose the same file from this ${where}…</button>
      ${matches.length ? `<p class="mute" style="font-size:.85rem;margin:.4rem 0 0">Or use a file already saved here as a D-number. It moves to #${it.num}, and playlists using it switch to #${it.num}:</p>
        ${matches.map(({ d, same, name }) => `<button class="btn" data-act="offuse" data-d="${d.num}">↪ Use ${d.num} · ${esc(d.title)}${same ? ' <span class="ok">· same size</span>' : name ? ' <span class="mute">· same name</span>' : ''}</button>`).join('')}` : ''}
      ${have ? '<button class="btn danger" data-act="offrm">Remove the copy from this device</button>' : ''}`}
    </div>
    <p class="mute" style="font-size:.82rem;margin:.3rem 0 .8rem">Copies are kept per device and use its storage. If the player isn't opened for a few weeks, an iPhone may clear them — adding it to the Home Screen helps.</p>
    <div class="row"><span class="sp"></span><button class="btn" data-act="offclose">Close</button></div>`;
}
function openOffDlg(it){
  S.offId = it.id; if (S.offErr?.id !== it.id) S.offErr = null;
  const d = $('#offdlg'); if (!d.open) d.showModal();
  renderOffDlg(it);
}
const offItem = () => S.cfg.items.find(i => i.type === 'drive' && i.id === S.offId);
/* Turn a device file (D-number) into the offline copy of a Drive file: the blob moves, the D-number
   goes away, and playlists / catalog links that used it now use the shared number. */
async function useDevAsCopy(it, d){
  const blob = await idbGet('files', d.id).catch(() => null);
  if (!blob) return toast(`${d.num} isn't on this device any more`, 4000);
  if (Number(it.size) && blob.size !== Number(it.size) && !confirm(`${d.num} "${d.title}" is ${fmtBytes(blob.size)} but #${it.num} in Drive is ${fmtBytes(Number(it.size))}, so they may not be the same file.\n\nUse it for #${it.num} anyway?`)) return;
  const oldRef = refOf(d), newRef = refOf(it);
  const usedIn = cfg => cfg.profiles.some(pr => pr.playlists.some(pl => pl.items.includes(d.num)))
    || (cfg.catalog?.sections || []).some(sec => sec.items.some(ci => ['link', 'intro', 'alt'].some(f => ci[f]?.ref === oldRef)));
  if (usedIn(S.cfg)){
    const ok = await saveCfg(cfg => {
      cfg.profiles.forEach(pr => pr.playlists.forEach(pl => { pl.items = pl.items.map(x => x === d.num ? it.num : x); }));
      (cfg.catalog?.sections || []).forEach(sec => sec.items.forEach(ci => ['link', 'intro', 'alt'].forEach(f => { if (ci[f]?.ref === oldRef) ci[f] = { ref: newRef }; })));
    });
    if (!ok) return;   // offline or save failed: nothing changed
  }
  try { await putCopy(it, blob, 'device'); } catch (e){ return toast(`Couldn't save: ${e.message}`, 5000); }
  S.dev = S.dev.filter(x => x.id !== d.id); await saveDev();
  await idbDel('files', d.id).catch(() => {}); S.localIds.delete(d.id);
  S.queue = S.queue.map(q => q === d ? it : q);
  toast(`${d.num} is now #${it.num}, kept on this device`, 4000);
  renderOffDlg(it); render(); renderPlayer();
}
function setLocalURL(url){ if (S.localURL) URL.revokeObjectURL(S.localURL); S.localURL = url; }


/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  localpick: async (b, { e, a, n, i, p }) => { $('#localpick').click(); },
  offl: async (b, { e, a, n, i, p }) => { { const it = itemByNum(n); if (it?.type === 'drive') openOffDlg(it); return; } },
  offdl: async (b, { e, a, n, i, p }) => { { const it = offItem(); if (it){ S.offErr = null; downloadCopy(it); } return; } },
  offcancel: async (b, { e, a, n, i, p }) => { S.dl?.ctrl.abort(); },
  offpick: async (b, { e, a, n, i, p }) => { $('#copypick').click(); },
  offuse: async (b, { e, a, n, i, p }) => { { const it = offItem(), d = S.dev.find(x => x.num === b.dataset.d); if (it && d) await useDevAsCopy(it, d); return; } },
  offrm: async (b, { e, a, n, i, p }) => { { const it = offItem(); if (!it || !confirm(`Remove the copy of #${it.num} from this device? #${it.num} will stream from Drive again (needs internet).`)) return;
    if (S.fromCopy && curItem() === it) return toast('It\'s playing right now — stop it first', 3500);
    await removeCopy(it); toast('Copy removed'); renderOffDlg(it); render(); return; } },
  offclose: async (b, { e, a, n, i, p }) => { $('#offdlg').close(); },
  localre: async (b, { e, a, n, i, p }) => { S.reId = b.dataset.id; $('#localre').click(); },
  gooffline: async (b, { e, a, n, i, p }) => { enterOffline(''); },
  saveoffpl: async (b, { e, a, n, i, p }) => { { const pl = p.playlists.find(x => x.id === b.dataset.id); if (pl) saveAllOffline(pl); return; } },
});

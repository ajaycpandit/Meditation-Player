/* ---------- start-up: opening the app, signing in, choosing a profile ----------
   Loads last, so everything it uses already exists. */

/* Links into the player: #folder=<id> and/or #play=4 or #play=3,7,12 (used by catalog.html). */
function readHashFolder(){
  const h = decodeURIComponent(location.hash);
  const m = h.match(/folder=([\w-]+)/);
  const p = h.match(/play=([\dDd,\s-]+)/), t = h.match(/\b(breathe)\b/);
  if (m) store.set('fp_folder', m[1]);
  if (p) S.pendingPlay = p[1];
  if (t){ S.tab = 'breathe'; S.psub = 'br'; if (S.cfg && curProfile()) render(); }
  if (m || p || t) history.replaceState(null, '', location.pathname + location.search);
}
function runPendingPlay(){
  if (!S.pendingPlay || !S.cfg || !curProfile()) return;
  const { nums } = parseNumbers(S.pendingPlay);
  S.pendingPlay = null;
  if (nums.length) playQueue(nums, 'From catalog');
}
window.addEventListener('hashchange', () => { readHashFolder(); runPendingPlay(); });
async function boot(opts = {}){
  if (S.booted) return; S.booted = true;
  readHashFolder();
  if (CLIENT_ID.startsWith('PASTE')) return showGate('setup');
  if (!('serviceWorker' in navigator)) return showGate('nosw');
  await loadLocalIndex();
  if (opts.offline){   // Google sign-in couldn't load: no internet
    try { await setupSW(); } catch {}
    return enterOffline("You're offline — files saved on this device can play.");
  }
  try { await setupSW(); }
  catch (e){ return showGate('swfail', e.message); }
  try {
    let t = JSON.parse(store.get('fp_tok') || 'null');
    if (!t){   // older versions kept it per tab: move it
      t = JSON.parse(sessionStorage.getItem('fp_tok') || 'null'); sessionStorage.removeItem('fp_tok');
      if (t) store.set('fp_tok', JSON.stringify(t));
    }
    if (t && t.exp > Date.now()){ S.token = t.token; S.tokenExp = t.exp; sendTokenToSW(); scheduleRefresh(); }
  } catch {}
  if (!tokenValid()){
    if (!store.get('fp_signedout') && await enterSignedOut()) return;   // not after you pressed Sign out
    return showGate('signin');
  }
  afterSignIn();
}
async function afterSignIn(){
  S.folderId = store.get('fp_folder');
  if (!S.folderId) return showGate('folder');
  showGate('loading');
  try {
    S.cfgId = await findConfig(S.folderId);
    if (!S.cfgId) S.cfgId = await createConfig(S.folderId, normalizeCfg({}));
    S.cfg = await readConfig(S.cfgId); try { placePull(); } catch {}
    cacheCfg();
  } catch (e){
    if (e instanceof AuthErr){ if (await enterSignedOut()) return; return showGate('signin'); }
    if (!navigator.onLine || e instanceof TypeError) return enterOffline("Couldn't reach Google Drive — showing files saved on this device.");
    return showGate('error', e.message);
  }
  S.profileId = store.get('fp_profile_' + S.folderId); try { placePull(); } catch {}
  if (S.cfg.items.some(i => i.type === 'youtube')) ensureYTApi().catch(() => {});
  if (!curProfile()) return showGate('profile');
  showApp();
  runPendingPlay();
  recoverLiveSession();
  migrateLegacyLocal().then(() => render());
  syncFolder(true).then(ensureCatalog).then(() => scheduleHistFlush(500));
}
function pickProfile(id){ S.profileId = id; try { placePull(); } catch {} S.navBooted = false; S.ntab = null; store.set('fp_profile_' + S.folderId, id); S.editing = null; showApp(); runPendingPlay(); recoverLiveSession(); (S.lastScan ? Promise.resolve() : syncFolder(true)).then(ensureCatalog).then(() => scheduleHistFlush(500)); }

/* ---------- run ---------- */
setupVideoEvents();
applyTheme();

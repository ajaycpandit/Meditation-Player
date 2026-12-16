/* ---------- Google sign-in ---------- */
let tokenClient = null, pendingTok = null, refreshTimer = null;
function gisLoaded(){
  if (!CLIENT_ID.startsWith('PASTE')){
    tokenClient = google.accounts.oauth2.initTokenClient({ client_id: CLIENT_ID, scope: SCOPE, callback: onToken, error_callback: onTokenError });
  }
  boot();
}
function requestToken(prompt = '', appData = false){
  return new Promise((res, rej) => { pendingTok = { res, rej }; tokenClient.requestAccessToken(appData ? { prompt, scope: SCOPE + ' ' + APPDATA, include_granted_scopes: true } : { prompt }); });
}
function onToken(r){
  const p = pendingTok; pendingTok = null;
  if (r.error){ p?.rej(new Error(r.error)); return; }
  if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)){ p?.rej(new Error('Drive access was not allowed — tick the Drive box when signing in')); return; }
  S.token = r.access_token;
  S.tokenExp = Date.now() + (Number(r.expires_in || 3600) - 120) * 1000;
  // Kept in this browser (not just this tab) so coming back to the player — or iOS reloading it after
  // you switch apps — doesn't ask you to sign in again. Google tokens stop working after ~1 hour anyway.
  store.set('fp_tok', JSON.stringify({ token: S.token, exp: S.tokenExp })); store.set('fp_signedout', null);
  sendTokenToSW(); scheduleRefresh(); $('#authbar').hidden = true; $('#authchip').hidden = true; sessionStorage.removeItem('fp_authlater');
  if (S.signedOut){ S.signedOut = false; goOnline(); }
  p?.res();
}
function onTokenError(err){
  const p = pendingTok; pendingTok = null;
  p?.rej(new Error(err?.type === 'popup_failed_to_open' ? 'Pop-up was blocked' : (err?.type || 'Sign-in failed')));
  if (S.cfg) showAuthBanner();
}
const tokenValid = () => !!S.token && Date.now() < S.tokenExp;
function scheduleRefresh(){
  clearTimeout(refreshTimer);
  refreshTimer = setTimeout(() => { if (!tokenValid() && S.cfg) showAuthBanner(); }, Math.max(10000, S.tokenExp - Date.now() + 1000));
}
function withToken(fn){
  if (tokenValid()) return fn();
  requestToken('').then(fn).catch(e => { toast(e.message, 4000); showAuthBanner(); });
}
function showAuthBanner(msg){
  if (!S.cfg || S.offline) return;
  // "Not now" hides the bar until the app is next opened; a small ☁ Sign in chip stays in the header
  if (sessionStorage.getItem('fp_authlater') === '1'){ $('#authbar').hidden = true; $('#authchip').hidden = false; return; }
  $('#authbar span').textContent = msg || (S.signedOut ? 'Signed out of Google. Saved files still play.' : 'Google sign-in expired.');
  $('#authbar [data-act=reauth]').textContent = S.signedOut ? 'Sign in' : 'Sign in again';
  $('#authbar').hidden = false; $('#authchip').hidden = true;
}
function sendTokenToSW(){ navigator.serviceWorker?.controller?.postMessage({ type: 'token', token: S.token }); }

/* ---------- service worker (streams Drive videos with your sign-in) ---------- */
async function setupSW(){
  navigator.serviceWorker.addEventListener('message', e => {
    if (e.data?.type === 'auth-expired'){
      S.tokenExp = 0;
      if (curItem()?.type === 'drive' && !S.fromCopy && !$('#vid').hidden && !S.resumeAt) S.resumeAt = $('#vid').currentTime || 0;
      showAuthBanner();
    }
  });
  navigator.serviceWorker.addEventListener('controllerchange', sendTokenToSW);
  await navigator.serviceWorker.register('sw.js');
  const reg = await navigator.serviceWorker.ready;
  if (!navigator.serviceWorker.controller){
    // Usually a hard refresh (Ctrl+Shift+R), which skips the helper. Ask it to take over.
    const got = new Promise(res => {
      const t = setTimeout(res, 3000);
      navigator.serviceWorker.addEventListener('controllerchange', () => { clearTimeout(t); res(); }, { once: true });
    });
    reg.active?.postMessage({ type: 'claim' });
    await got;
  }
  if (!navigator.serviceWorker.controller){
    // Last resort: one normal reload, which always goes through the helper.
    let tried = false;
    try { tried = sessionStorage.getItem('fp_swreload') === '1'; } catch {}
    if (!tried){
      try { sessionStorage.setItem('fp_swreload', '1'); } catch {}
      location.reload();
      return new Promise(() => {});
    }
    try { sessionStorage.removeItem('fp_swreload'); } catch {}
    throw new Error('This browser isn\'t letting the streaming helper run. Private/incognito windows or strict privacy settings can block it — try a normal window.');
  }
  try { sessionStorage.removeItem('fp_swreload'); } catch {}
}

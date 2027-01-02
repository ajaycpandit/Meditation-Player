/* Meditation Player service worker.
   Streams Google Drive videos to the <video> player by adding your sign-in
   token to each request (a plain <video src> can't send it). Supports seeking
   by passing the browser's Range requests straight through to Drive.
   It also keeps a copy of the page itself, so the player opens with no
   internet (offline mode plays files saved on this device). */

const TOKEN_CACHE = 'fp-token';
const TOKEN_KEY = new URL('__fp_token', self.registration.scope).href;
let token = null;
const SHELL_CACHE = 'fp-shell-v2';
const SHELL_URL = new URL('index.html', self.registration.scope).href;
// Logo + home-screen file, kept so the player looks right when opened offline
const ASSETS = ['manifest.webmanifest', 'icons/icon.svg', 'icons/icon-32.png', 'icons/apple-touch-icon.png', 'icons/icon-192.png']
  .map(p => new URL(p, self.registration.scope).href);
// The app's code. Keep this list in step with the <script>/<link> tags in index.html (see README → Code structure).
const CODE = ['css/app.css', ...['core', 'google', 'drive', 'player', 'views', 'breathe', 'affirmations', 'affsets', 'voice', 'meditate', 'jap', 'yoga', 'points', 'words', 'music', 'gita', 'pxtime', 'pxpath', 'ptabs', 'device',
  'journal-store', 'journal', 'translate', 'indictrans', 'settings', 'offline', 'catalog', 'notepad', 'listentop', 'catimport', 'smartpl', 'sbseq', 'pxall', 'gcal', 'gcstays', 'gcsday', 'playerlayout', 'addlist', 'youtube', 'history', 'place', 'goals', 'practice', 'panchang', 'pjday', 'calendar', 'calview', 'festcard', 'modern', 'sbaudio', 'subliminal', 'musmatch', 'sbtts', 'voices', 'kundali', 'calsearch', 'events', 'share', 'app'].map(n => `js/${n}.js`)]
  .map(p => new URL(p, self.registration.scope).href);

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL_CACHE).then(c => Promise.all([SHELL_URL, ...ASSETS, ...CODE].map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => {})))));
});
self.addEventListener('activate', e => e.waitUntil(caches.delete('fp-shell-v1').then(() => self.clients.claim())));

self.addEventListener('message', e => {
  const d = e.data || {};
  if (d.type === 'token' && d.token) {
    token = d.token;
    e.waitUntil(caches.open(TOKEN_CACHE).then(c => c.put(TOKEN_KEY, new Response(token))));
  } else if (d.type === 'claim') {
    // Page was loaded with a hard refresh (Ctrl+Shift+R), which bypasses this
    // helper; take control of it now.
    e.waitUntil(self.clients.claim());
  } else if (d.type === 'signout') {
    token = null;
    e.waitUntil(caches.delete(TOKEN_CACHE));
  }
});

async function getToken() {
  if (token) return token;
  // The browser may have stopped and restarted this worker; recover the token.
  const c = await caches.open(TOKEN_CACHE);
  const r = await c.match(TOKEN_KEY);
  if (r) token = await r.text();
  return token;
}

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // the on-device translation engine (Transformers.js + its WebAssembly runtime) is kept so it works offline;
  // model files are cached by the engine itself. Nothing from the journal goes through here.
  if (url.href.startsWith('https://cdn.jsdelivr.net/npm/@huggingface/transformers@') || url.href.startsWith('https://cdn.jsdelivr.net/npm/onnxruntime-web@')){ e.respondWith(caches.open('fp-tr-lib').then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r; })); return; }
  // the Subliminal maker's downloadable voice (sbtts.js): voice model, ONNX Runtime and the Piper phonemizer, kept in
  // 'fp-voice' once downloaded so the voice also works offline. Only these files; your affirmation text never leaves the page.
  if (url.href.startsWith('https://huggingface.co/diffusionstudio/piper-voices/') || url.href.startsWith('https://huggingface.co/rhasspy/piper-voices/') || url.href.startsWith('https://cdnjs.cloudflare.com/ajax/libs/onnxruntime-web/1.18.0/')
    || url.href.startsWith('https://cdn.jsdelivr.net/npm/@diffusionstudio/piper-wasm@1.0.0/') || url.href.startsWith('https://cdn.jsdelivr.net/npm/@diffusionstudio/vits-web@1.0.3/')
    || url.href.startsWith('https://cdn.jsdelivr.net/npm/kokoro-js@') || url.href.startsWith('https://cdn.jsdelivr.net/npm/phonemizer@')
    || url.href.startsWith('https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX/resolve/main/voices/')){   // Kokoro: library, phonemizer and the small voice files (the model itself is kept by Transformers.js)
    e.respondWith(caches.open('fp-voice').then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r; })); return; }
  if (url.origin !== self.location.origin) return;
  // Only the player page itself (scope/ or scope/index.html) is kept for offline use.
  // the astronomy library (planets, eclipses): fetched the first time the Calendar needs it, then kept
  if (url.origin === self.location.origin && url.pathname.includes('/vendor/')){ e.respondWith(caches.open('fp-vendor').then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()); return r; })); return; }
  // the Gita text and the longer explanations (one file per chapter): fetched once, then kept; a new ?v= replaces only that file
  if (url.origin === self.location.origin && /\/gita\/(gita|more\/c\d+)\.json$/.test(url.pathname)){ e.respondWith(caches.open('fp-gita').then(async c => { const hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok){ for (const k of await c.keys()) if (new URL(k.url).pathname === url.pathname) await c.delete(k); c.put(e.request.url, r.clone()); } return r; })); return; }
  if (ASSETS.includes(url.href.split(/[?#]/)[0])) { e.respondWith(asset(e.request)); return; }
  if (CODE.includes(url.href.split(/[?#]/)[0])) { e.respondWith(code(e.request)); return; }
  if (e.request.mode === 'navigate' && (url.href.split(/[?#]/)[0] === self.registration.scope || url.href.split(/[?#]/)[0] === SHELL_URL)) { e.respondWith(page(e.request)); return; }
  // Lock-screen artwork the page made (a frame of the video, or a title card), kept in Cache Storage.
  if (/\/art\/[\w.-]+$/.test(url.pathname)) { e.respondWith(caches.open('fp-art').then(c => c.match(url.href.split(/[?#]/)[0])).then(r => r || new Response('', { status: 404 }))); return; }
  const m = url.pathname.match(/\/drive-stream\/([\w-]+)$/);
  if (!m) return;
  e.respondWith(stream(m[1], Number(url.searchParams.get('size')) || 0, e.request));
});

// Opening the page: always try the network first (so updates arrive), keep the
// latest copy, and fall back to it when there's no connection.
async function page(req) {
  const c = await caches.open(SHELL_CACHE);
  try {
    const r = await fetch(req);
    if (r.ok && (r.headers.get('Content-Type') || '').includes('text/html')) c.put(SHELL_URL, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    return (await c.match(SHELL_URL)) || new Response('<h1>Offline</h1><p>Open the player once while online first.</p>', { status: 503, headers: { 'Content-Type': 'text/html' } });
  }
}

// The app's code files: network first (so updates arrive together with the page), the latest copy when offline.
// Saved under the plain file name, so the ?v= on the page's tags doesn't leave old copies behind.
async function code(req) {
  const c = await caches.open(SHELL_CACHE), key = req.url.split(/[?#]/)[0];
  try { const r = await fetch(req); if (r.ok) c.put(key, r.clone()).catch(() => {}); return r; }
  catch (err) { return (await c.match(key)) || new Response('', { status: 504 }); }
}

// Logo files: network first (so a new logo shows up), saved copy when offline.
async function asset(req) {
  const c = await caches.open(SHELL_CACHE);
  try { const r = await fetch(req); if (r.ok) c.put(req.url, r.clone()).catch(() => {}); return r; }
  catch (err) { return (await c.match(req.url)) || new Response('', { status: 504 }); }
}

async function stream(id, size, req) {
  const t = await getToken();
  if (!t) { notifyAuth(); return fail(401, 'Not signed in (streaming helper has no sign-in token)'); }

  const headers = { Authorization: 'Bearer ' + t };
  const range = req.headers.get('range');
  if (range) headers.Range = range;

  let r;
  try {
    r = await fetch(`https://www.googleapis.com/drive/v3/files/${id}?alt=media&supportsAllDrives=true`, { headers });
  } catch (err) {
    return fail(502, 'Could not reach Google Drive: ' + err.message);
  }
  if (!r.ok) {
    if (r.status === 401) { token = null; notifyAuth(); }
    let body = '';
    try { body = await r.text(); } catch {}
    return fail(r.status, body); // pass Drive's own error message through for diagnosis
  }

  const h = new Headers({ 'X-FP-SW': '1' });
  h.set('Content-Type', r.headers.get('Content-Type') || 'video/mp4');
  h.set('Accept-Ranges', 'bytes');
  const len = r.headers.get('Content-Length');
  if (len) h.set('Content-Length', len);

  // Content-Range may be hidden by CORS; rebuild it from the request + known file size.
  let cr = r.headers.get('Content-Range');
  if (r.status === 206 && !cr && range && size) {
    const mm = range.match(/bytes=(\d+)-(\d*)/);
    if (mm) {
      const start = Number(mm[1]);
      const end = len ? start + Number(len) - 1 : (mm[2] ? Math.min(Number(mm[2]), size - 1) : size - 1);
      cr = `bytes ${start}-${end}/${size}`;
    }
  }
  if (cr) h.set('Content-Range', cr);

  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

// Error responses are marked X-FP-SW so the page can tell "this helper answered"
// apart from "the request fell through to the web host".
function fail(status, text) {
  return new Response(text || '', { status, headers: { 'Content-Type': 'text/plain', 'X-FP-SW': '1' } });
}

async function notifyAuth() {
  const list = await self.clients.matchAll({ type: 'window' });
  list.forEach(c => c.postMessage({ type: 'auth-expired' }));
}

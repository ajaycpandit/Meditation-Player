/* =================== JOURNAL ===================
   Text and photos per day, per profile.
   • Stored on this device (IndexedDB). With a passphrase it is end-to-end encrypted (PBKDF2 → AES-256-GCM)
     before it is stored or leaves the device: Google, iCloud or anyone with those accounts see only scrambled data.
   • Optional private sync to the person's own Google account (the hidden app-data area, not the shared folder).
   • Optional lock (Face ID / device passkey) and a single-file copy for iCloud Drive. */
const APPDATA = 'https://www.googleapis.com/auth/drive.appdata';
const jKey = () => 'journal_' + S.profileId;
const jSecKey = () => 'jsec_' + S.profileId;
const J_ITERS = 310000, J_CHECK = 'meditation-player-journal-ok';
/* ---- crypto ---- */
function b64(buf){ const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
const unb64 = s => { const bin = atob(s), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; };
async function deriveKey(pass, saltB64, iters = J_ITERS){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: unb64(saltB64), iterations: iters, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encRaw(key, bytes){ const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: b64(iv), ct: await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes) }; }
async function decRaw(key, x){ return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(x.iv) }, key, x.ct instanceof ArrayBuffer ? x.ct : typeof x.ct === 'string' ? unb64(x.ct) : x.ct); }
async function encJSON(key, obj){ const r = await encRaw(key, new TextEncoder().encode(JSON.stringify(obj))); return { enc: 1, iv: r.iv, ct: b64(r.ct) }; }
async function decJSON(key, x){ return JSON.parse(new TextDecoder().decode(await decRaw(key, x))); }
async function checkKey(key, sec){ try { return (await decJSON(key, sec.check)) === J_CHECK; } catch { return false; } }
/* ---- security settings (per profile, on this device) ---- */
async function jSec(){ if (S.jSecProf !== S.profileId){ S.jSecV = await idbGet('meta', jSecKey()).catch(() => null); S.jSecProf = S.profileId; S.jKey = null; S.jData = null; S.jUnlocked = false; } return S.jSecV; }
async function setSec(sec){ S.jSecV = sec; S.jSecProf = S.profileId; if (sec) await idbPut('meta', jSecKey(), sec); else await idbDel('meta', jSecKey()); }
async function rememberedKey(){ return idbGet('meta', 'jkey_' + S.profileId).catch(() => null); }
/* Is the journal open (key in memory, lock passed)? Tries the remembered key first. */
async function jReady(){
  const sec = await jSec(); if (!sec) return true;
  if (S.jKey && (S.jUnlocked || !sec.lock)) return true;
  if (!S.jKey && sec.remember){ const k = await rememberedKey(); if (k && await checkKey(k, sec)) S.jKey = k; }
  return !!S.jKey && (!sec.lock || S.jUnlocked);
}
class JLocked extends Error {}
/* ---- local storage ---- */
async function jLoad(){
  if (S.jProf === S.profileId && S.jData) return S.jData;
  const sec = await jSec(), raw = await idbGet('meta', jKey()).catch(() => null);
  if (sec){ if (!await jReady()) throw new JLocked(); S.jData = raw?.enc ? await decJSON(S.jKey, raw) : (raw || { days: {} }); }
  else S.jData = raw?.enc ? { days: {} } : (raw || { days: {} });
  S.jData.days ||= {}; S.jProf = S.profileId; return S.jData;
}
async function jSave(noSync){
  try { await navigator.storage?.persist?.(); } catch {}
  const sec = await jSec();
  await idbPut('meta', jKey(), sec ? await encJSON(S.jKey, S.jData) : S.jData);
  if (sec?.sync && !noSync){ clearTimeout(S.jSyncT); S.jSyncT = setTimeout(() => jSync(), 4000); }
}
const jLive = ([k, v]) => v && !v.del && k[0] !== '_';
function jDay(d){ const v = S.jData?.days?.[d]; return v && !v.del ? v : { text: '', photos: [] }; }
const jHasContent = e => Object.entries(e).some(([k, v]) => !['at', 'del'].includes(k) && (Array.isArray(v) ? v.some(x => x && (typeof x !== 'object' || Object.values(x).some(Boolean))) : typeof v === 'string' ? v.trim() : v != null && v !== false && v !== 0));
function jPut(d, e){ e.at = Date.now(); delete e.del; S.jData.days[d] = jHasContent(e) ? e : { del: true, at: e.at }; }
async function jSetField(d, patch){ await jLoad(); jPut(d, { ...jDay(d), ...patch }); await jSave(); }
function jSavedNote(err){ const el = $('#jsaved'); if (el) el.textContent = err ? (err instanceof JLocked ? 'Locked — not saved' : 'Not saved: ' + err.message) : 'Saved ✓ ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); }
async function jSetText(d, text){ await jLoad(); jPut(d, { ...jDay(d), text }); await jSave(); }
async function jPutPhoto(id, blob){
  const sec = await jSec();
  await idbPut('meta', id, sec ? { enc: 1, type: blob.type || 'image/jpeg', ...(await encRaw(S.jKey, await blob.arrayBuffer())) } : blob);
}
async function jGetPhoto(id){
  const x = await idbGet('meta', id).catch(() => null); if (!x) return null;
  if (x instanceof Blob) return x;
  if (x.enc){ if (!S.jKey) return null; try { return new Blob([await decRaw(S.jKey, x)], { type: x.type }); } catch { return null; } }
  return null;
}
async function shrinkImage(file){
  try { const bmp = await createImageBitmap(file); const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height)); const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85)); return b || file; } catch { return file; }
}
async function jAddPhotos(d, files){
  await jLoad(); const e = { ...jDay(d) }; e.photos = [...(e.photos || [])];
  for (const f of files){ const id = 'jp_' + uid(); await jPutPhoto(id, await shrinkImage(f)); e.photos.push(id); }
  jPut(d, e); await jSave();
}
async function jDelPhoto(d, id){ await jLoad(); const e = { ...jDay(d) }; e.photos = (e.photos || []).filter(x => x !== id); jPut(d, e); await jSave(); await idbDel('meta', id).catch(() => {}); }
S.jURLs = new Map();
async function jThumb(id){ if (S.jURLs.has(id)) return S.jURLs.get(id); const b = await jGetPhoto(id); if (!b) return ''; const u = URL.createObjectURL(b); S.jURLs.set(id, u); return u; }
function jForget(){   // lock: drop decrypted data and picture links from memory
  S.jData = null; S.jProf = null; S.jURLs.forEach(u => URL.revokeObjectURL(u)); S.jURLs.clear();
}
function jLockNow(){ const sec = S.jSecV; S.jUnlocked = false; if (!sec?.remember) S.jKey = null; jForget(); if (S.tab === 'journal') render(); }
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') S.jHiddenAt = Date.now();
  else if (S.jSecV && S.jHiddenAt && Date.now() - S.jHiddenAt > 5 * 60000) jLockNow();
});
/* Re-encrypt everything on this device with a key (null = store plain). */
async function jRewrap(fromKey, toKey){
  const raw = await idbGet('meta', jKey()).catch(() => null);
  const data = raw?.enc ? await decJSON(fromKey, raw) : (raw || { days: {} });
  for (const [, v] of Object.entries(data.days)) for (const id of v.photos || []){
    const x = await idbGet('meta', id).catch(() => null); if (!x) continue;
    const bytes = x instanceof Blob ? await x.arrayBuffer() : x.enc ? await decRaw(fromKey, x) : null; if (!bytes) continue;
    const type = x.type || 'image/jpeg';
    await idbPut('meta', id, toKey ? { enc: 1, type, ...(await encRaw(toKey, bytes)) } : new Blob([bytes], { type }));
  }
  await idbPut('meta', jKey(), toKey ? await encJSON(toKey, data) : data);
  return data;
}
/* ---- Face ID / device passkey lock (a gate on this device; the encryption is what protects the data) ---- */
async function canFaceId(){ try { return !!window.PublicKeyCredential && await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch { return false; } }
async function lockCreate(){
  const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: 'Meditation Player' },
    user: { id: crypto.getRandomValues(new Uint8Array(16)), name: (curProfile()?.name || 'me') + ' · journal', displayName: (curProfile()?.name || 'Me') + ' · Journal' },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }, timeout: 60000 } });
  return b64(cred.rawId);
}
async function lockCheck(id){ await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 } }); }
/* ---- private Google sync: the hidden app-data area of the person's own Google account ---- */
class ScopeErr extends Error {}
async function adApi(url, opts){ try { return await api(url, opts); } catch (e){ if (/insufficient.*scope|insufficientPermissions|appDataFolder|not granted|requested spaces/i.test(e.message)) throw new ScopeErr(e.message); throw e; } }
async function adFind(name){ const r = await adApi(`${API}/files?spaces=appDataFolder&q=${encodeURIComponent(`name='${name}' and trashed=false`)}&fields=files(id,name,modifiedTime)&pageSize=10`); return (await r.json()).files?.[0] || null; }
async function adList(prefix){ let out = [], tok = ''; do { const r = await adApi(`${API}/files?spaces=appDataFolder&q=${encodeURIComponent(`name contains '${prefix}' and trashed=false`)}&fields=nextPageToken,files(id,name)&pageSize=1000${tok ? '&pageToken=' + tok : ''}`); const j = await r.json(); out = out.concat(j.files || []); tok = j.nextPageToken || ''; } while (tok); return out; }
async function adCreate(name, mime, body){
  const b = 'fp' + uid(), meta = JSON.stringify({ name, parents: ['appDataFolder'], mimeType: mime });
  const r = await adApi(`${UPLOAD}/files?uploadType=multipart&fields=id`, { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` },
    body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${meta}\r\n--${b}\r\nContent-Type: ${mime}\r\n\r\n`, body, `\r\n--${b}--`]) });
  return (await r.json()).id;
}
async function adUpdate(id, mime, body){ await adApi(`${UPLOAD}/files/${id}?uploadType=media`, { method: 'PATCH', headers: { 'Content-Type': mime }, body }); }
async function adGet(id){ return adApi(`${API}/files/${id}?alt=media`); }
async function adDelete(id){ try { await adApi(`${API}/files/${id}`, { method: 'DELETE' }); } catch {} }
const jRemoteName = () => `journal-${S.profileId}.json`;
/* Ask Google once for the extra "app data" permission (needs a tap). */
function grantAppData(){ return requestToken('', true).then(() => { S.jNeedScope = false; }); }
async function jRemoteEnvelope(){ const f = await adFind(jRemoteName()); if (!f) return null; const env = await (await adGet(f.id)).json(); return { id: f.id, env }; }
function jMerge(a = {}, b = {}){
  const out = {}; let toA = false, toB = false;
  for (const d of new Set([...Object.keys(a), ...Object.keys(b)])){
    const x = a[d], y = b[d];
    if (!y){ out[d] = x; toB = true; } else if (!x){ out[d] = y; toA = true; }
    else if ((x.at || 0) >= (y.at || 0)){ out[d] = x; if (JSON.stringify(x) !== JSON.stringify(y)) toB = true; }
    else { out[d] = y; toA = true; }
  }
  return { days: out, toA, toB };
}
async function jSync(manual){
  const sec = await jSec();
  if (!sec?.sync || S.offline) return;
  if (!S.jKey){ return; }
  if (!tokenValid()){ if (manual) withToken(() => jSync(true)); return; }
  if (S.jSyncing){ S.jSyncAgain = true; return; }
  S.jSyncing = true; jStatus('Syncing…');
  try {
    await jLoad();
    const sk = 'jsync_' + S.profileId, meta = (await idbGet('meta', sk).catch(() => null)) || {};
    const rem = await jRemoteEnvelope();
    let rdata = { days: {}, pfiles: {} };
    if (rem){
      if (rem.env.salt !== sec.salt) throw new Error('the journal in your Google account uses a different passphrase — use “Connect” with that passphrase, or change it there first');
      rdata = await decJSON(S.jKey, rem.env.data);
    }
    const m = jMerge(S.jData.days, rdata.days), pfiles = { ...(rdata.pfiles || {}) };
    let toB = m.toB || !rem;
    const want = new Set(); Object.values(m.days).forEach(v => !v.del && (v.photos || []).forEach(id => want.add(id)));
    for (const id of want){
      const local = await idbGet('meta', id).catch(() => null);
      if (!pfiles[id] && local?.enc){ const iv = unb64(local.iv), ct = new Uint8Array(local.ct); const buf = new Uint8Array(12 + ct.length); buf.set(iv, 0); buf.set(ct, 12);
        pfiles[id] = { fid: await adCreate(id + '.bin', 'application/octet-stream', buf), type: local.type }; toB = true; }
      else if (pfiles[id] && !local){ const buf = new Uint8Array(await (await adGet(pfiles[id].fid)).arrayBuffer());
        await idbPut('meta', id, { enc: 1, type: pfiles[id].type || 'image/jpeg', iv: b64(buf.slice(0, 12)), ct: buf.slice(12).buffer }); }
    }
    for (const id of Object.keys(pfiles)) if (!want.has(id)){ adDelete(pfiles[id].fid); delete pfiles[id]; toB = true; }
    if (m.toA){ S.jData.days = m.days; await jSave(true); }
    if (toB){
      const env = JSON.stringify({ app: 'Meditation Player', kind: 'journal', v: 1, salt: sec.salt, iters: sec.iters, check: sec.check, hint: sec.hint || '', data: await encJSON(S.jKey, { days: m.days, pfiles }) });
      if (rem) await adUpdate(rem.id, 'application/json', env); else await adCreate(jRemoteName(), 'application/json', env);
    }
    meta.last = Date.now(); await idbPut('meta', sk, meta);
    S.jSyncErr = null; jStatus('');
    if (m.toA && S.tab === 'journal') fillJournal();
    if (m.toA && S.tab === 'breathe') fillAff();
  } catch (e){
    if (e instanceof ScopeErr){ S.jNeedScope = true; S.jSyncErr = 'Google needs your OK once to keep the journal in your account.'; }
    else if (e instanceof AuthErr) S.jSyncErr = 'Sign in to Google to sync.';
    else S.jSyncErr = 'Sync failed: ' + e.message;
    jStatus('');
  } finally {
    S.jSyncing = false;
    if (S.tab === 'journal') renderJSec();
    if (S.jSyncAgain){ S.jSyncAgain = false; setTimeout(() => jSync(), 800); }
  }
}
function jStatus(t){ const el = $('#jsyncst'); if (el && t) el.textContent = t; }
/* ---- set up protection / connect another device / change / remove ---- */
async function jProtect({ pass, hint, remember, lock, sync }){
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), key = await deriveKey(pass, salt);
  const check = await encJSON(key, J_CHECK);
  await jRewrap(null, key);
  const sec = { salt, iters: J_ITERS, check, hint: hint || '', remember, lock: null, sync, at: Date.now() };
  if (lock){ try { sec.lock = { kind: 'faceid', id: await lockCreate() }; } catch (e){ toast('Face ID lock wasn\'t set up: ' + (e.message || e.name), 5000); } }
  await setSec(sec); S.jKey = key; S.jUnlocked = true; jForget();
  if (remember) await idbPut('meta', 'jkey_' + S.profileId, key); else await idbDel('meta', 'jkey_' + S.profileId).catch(() => {});
  if (sync) await jSync(true);
}
async function jConnect({ env, pass, remember, lock }){
  const key = await deriveKey(pass, env.salt, env.iters || J_ITERS);
  if (!await checkKey(key, env)) throw new Error('That passphrase doesn\'t match the journal in your Google account.');
  const local = await idbGet('meta', jKey()).catch(() => null), oldSec = await jSec();
  if (local?.enc && !oldSec) throw new Error('local journal is encrypted but its settings are missing');
  await jRewrap(oldSec ? S.jKey : null, key);   // anything already on this device joins under the same passphrase
  const sec = { salt: env.salt, iters: env.iters || J_ITERS, check: env.check, hint: env.hint || '', remember, lock: null, sync: true, at: Date.now() };
  if (lock){ try { sec.lock = { kind: 'faceid', id: await lockCreate() }; } catch {} }
  await setSec(sec); S.jKey = key; S.jUnlocked = true; jForget();
  if (remember) await idbPut('meta', 'jkey_' + S.profileId, key);
  await jSync(true);
}
async function jChangePass(oldPass, newPass, hint){
  const sec = await jSec(), oldKey = await deriveKey(oldPass, sec.salt, sec.iters);
  if (!await checkKey(oldKey, sec)) throw new Error('The current passphrase isn\'t right.');
  const salt = b64(crypto.getRandomValues(new Uint8Array(16))), key = await deriveKey(newPass, salt);
  await jRewrap(oldKey, key);
  const ns = { ...sec, salt, iters: J_ITERS, check: await encJSON(key, J_CHECK), hint: hint ?? sec.hint, at: Date.now() };
  await setSec(ns); S.jKey = key; jForget();
  if (ns.remember) await idbPut('meta', 'jkey_' + S.profileId, key);
  if (ns.sync && !S.offline && tokenValid()){   // the copy in Google was locked with the old passphrase: replace it
    try { for (const f of await adList('jp_')) await adDelete(f.id); const r = await adFind(jRemoteName()); if (r) await adDelete(r.id); await idbDel('meta', 'jsync_' + S.profileId); } catch {}
    await jSync(true);
  }
}
async function jUnprotect(pass){
  const sec = await jSec(), key = await deriveKey(pass, sec.salt, sec.iters);
  if (!await checkKey(key, sec)) throw new Error('That passphrase isn\'t right.');
  await jRewrap(key, null);
  await setSec(null); await idbDel('meta', 'jkey_' + S.profileId).catch(() => {}); S.jKey = null; jForget();
}
/* ---- copy for iCloud Drive (or anywhere): one file, always the same name, the whole journal ---- */
const jFileName = () => `Meditation Journal - ${(curProfile()?.name || 'me').replace(/[\\/:*?"<>|]+/g, '_')}.html`;
const jWithAff = (live, data) => ({ ...Object.fromEntries(live), ...(data.days._aff && !data.days._aff.del ? { _aff: data.days._aff } : {}) });
async function jExportHtml(){
  const data = await jLoad(), sec = await jSec(), p = curProfile();
  const live = Object.entries(data.days).filter(jLive).sort((a, b) => b[0].localeCompare(a[0]));
  const imgs = {};
  for (const [, v] of live) for (const id of v.photos || []){
    const x = await idbGet('meta', id).catch(() => null); if (!x) continue;
    if (sec && x.enc) imgs[id] = { iv: x.iv, ct: b64(x.ct), type: x.type };
    else { const b = x instanceof Blob ? x : await jGetPhoto(id); if (b) imgs[id] = { type: b.type, raw: b64(await b.arrayBuffer()) }; }
  }
  const payload = sec ? { app: 'Meditation Player', kind: 'journal', v: 2, profile: p.name, at: new Date().toISOString(), salt: sec.salt, iters: sec.iters, check: sec.check, hint: sec.hint || '', data: await encJSON(S.jKey, { days: jWithAff(live, data) }), imgs }
    : { app: 'Meditation Player', kind: 'journal', v: 2, profile: p.name, at: new Date().toISOString(), days: jWithAff(live, data), imgs };
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  const viewer = `(async()=>{const d=JSON.parse(document.getElementById('meditation-player-journal').textContent),out=document.getElementById('out');
const u=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
async function show(days,img){out.innerHTML=Object.entries(days).filter(([k])=>k[0]!=='_').sort((a,b)=>b[0].localeCompare(a[0])).map(([k,v])=>'<h2>'+esc(new Date(k+'T12:00:00').toDateString())+'</h2>'+[['Mood',['','Hard','Low','Okay','Good','Great'][v.mood]],['One word',v.word],['Intention',v.aim],['Morning',v.mtext],['Grateful for',(v.grateful||[]).filter(Boolean).join(' · ')],['Practice',(v.extra||[]).map(x=>x.t+(x.min?' '+x.min+' min':'')).join(', ')],['What challenged me',v.challenge],['What I let go of',v.letgo],['Tomorrow',v.intent]].filter(x=>x[1]).map(x=>'<p><b>'+x[0]+':</b> '+esc(x[1])+'</p>').join('')+(v.text?'<p>'+esc(v.text)+'</p>':'')+(v.photos||[]).map(id=>img[id]?'<img src="'+img[id]+'" alt="">':'').join('')).join('');}
if(!d.salt){const img={};for(const[id,x]of Object.entries(d.imgs))img[id]='data:'+x.type+';base64,'+x.raw;return show(d.days,img);}
const f=document.getElementById('unlock');f.hidden=false;f.onsubmit=async e=>{e.preventDefault();const m=document.getElementById('msg');m.textContent='Opening…';
try{const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(f.p.value.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
const k=await crypto.subtle.deriveKey({name:'PBKDF2',salt:u(d.salt),iterations:d.iters,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
const dec=async x=>crypto.subtle.decrypt({name:'AES-GCM',iv:u(x.iv)},k,u(x.ct));const days=JSON.parse(new TextDecoder().decode(await dec(d.data)));const img={};
for(const[id,x]of Object.entries(d.imgs))img[id]=URL.createObjectURL(new Blob([await dec(x)],{type:x.type}));f.hidden=true;show(days.days,img);}catch(err){m.textContent='That passphrase didn\\'t open it.';}};})();`;
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meditation Journal · ${esc(p.name)}</title>
<style>body{font:16px/1.55 Georgia,serif;max-width:760px;margin:0 auto;padding:1rem;color:#1b1f33;background:#fbfaf6}h1{font-size:1.6rem}h2{font-size:1.15rem;margin:2rem 0 .3rem;border-bottom:1px solid #e3d6ad}p{white-space:pre-wrap}img{max-width:100%;border-radius:8px;margin:.3rem 0}form{display:flex;gap:.5rem;flex-wrap:wrap;margin:1rem 0}input,button{font:inherit;padding:.6rem .8rem;border-radius:8px;border:1px solid #ccc}button{background:#1b1630;color:#fff}</style></head><body>
<h1>Meditation Journal · ${esc(p.name)}</h1><p style="color:#777">Saved ${esc(new Date().toLocaleString())} · ${live.length} days${sec ? ' · 🔐 encrypted — enter your journal passphrase to read it here, or restore it in Meditation Player' : ''}</p>
<form id="unlock" hidden><input name="p" type="password" placeholder="Journal passphrase" autocomplete="current-password" aria-label="Journal passphrase">${sec?.hint ? `<span style="color:#777;align-self:center">Hint: ${esc(sec.hint)}</span>` : ''}<button>Open</button><span id="msg" style="align-self:center;color:#a33"></span></form>
<div id="out"></div>
<script type="application/json" id="meditation-player-journal">${json}<\/script><script>${viewer}<\/script></body></html>`;
}
async function jExport(){
  const html = await jExportHtml(), name = jFileName(), file = new File([html], name, { type: 'text/html' });
  const mobile = /iPhone|iPad|Android/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let how = '';
  try {
    if (mobile && navigator.canShare?.({ files: [file] })){ await navigator.share({ files: [file], title: name }); how = 'share'; }
    else if (window.showSaveFilePicker){
      let h = S.jHandle?.[S.profileId] || await idbGet('meta', 'jhandle_' + S.profileId).catch(() => null);
      if (h && (await h.requestPermission?.({ mode: 'readwrite' })) !== 'granted') h = null;
      if (!h){ h = await showSaveFilePicker({ suggestedName: name, types: [{ description: 'Journal', accept: { 'text/html': ['.html'] } }] }); try { await idbPut('meta', 'jhandle_' + S.profileId, h); } catch {} }
      (S.jHandle ||= {})[S.profileId] = h;
      const w = await h.createWritable(); await w.write(file); await w.close(); how = 'file';
    } else { saveBlob(file, name); how = 'download'; }
  } catch (e){ if (e.name === 'AbortError') return; saveBlob(file, name); how = 'download'; }
  await idbPut('meta', 'jexp_' + S.profileId, Date.now());
  toast(how === 'share' ? 'Choose “Save to Files” → iCloud Drive. Pick the same folder each time and replace the old copy.' : how === 'file' ? `Saved over “${name}” ✓` : 'Saved — keep the file somewhere safe (e.g. iCloud Drive)', 7000);
  renderJSec();
}
async function jImport(file){
  try {
    const el = new DOMParser().parseFromString(await file.text(), 'text/html').getElementById('meditation-player-journal');
    if (!el) throw new Error('this isn\'t a journal file');
    const x = JSON.parse(el.textContent);
    let days, fileKey = null;
    if (x.salt){
      const sec = await jSec();
      if (sec?.salt === x.salt && S.jKey) fileKey = S.jKey;
      else { const pass = prompt(`This journal file is encrypted.${x.hint ? `\nHint: ${x.hint}` : ''}\n\nEnter its passphrase:`); if (!pass) return; fileKey = await deriveKey(pass, x.salt, x.iters); if (!await checkKey(fileKey, x)) throw new Error('that passphrase doesn\'t open this file'); }
      days = (await decJSON(fileKey, x.data)).days;
    } else days = x.days;
    const data = await jLoad();
    if (!confirm(`Bring ${Object.keys(days).length} day(s) from this file into ${curProfile().name}'s journal?\n\nNewer versions of each day are kept; photos are added.`)) return;
    for (const [d, v] of Object.entries(days)){
      const cur = data.days[d];
      for (const id of v.photos || []){
        if (await idbGet('meta', id).catch(() => null)) continue;
        const im = x.imgs[id]; if (!im) continue;
        const bytes = im.raw ? unb64(im.raw) : new Uint8Array(await decRaw(fileKey, im));
        await jPutPhoto(id, new Blob([bytes], { type: im.type || 'image/jpeg' }));
      }
      if (!cur || cur.del || (v.at || 0) > (cur.at || 0)) data.days[d] = { ...v, at: v.at || Date.now() };
      else if (cur.text !== v.text && v.text && !cur.text.includes(v.text)){ data.days[d] = { ...cur, text: cur.text + '\n\n' + v.text, photos: [...new Set([...(cur.photos || []), ...(v.photos || [])])], at: Date.now() }; }
    }
    await jSave(); toast('Journal brought in ✓'); render();
  } catch (e){ toast(e instanceof JLocked ? 'Unlock the journal first' : 'Couldn\'t read that file: ' + e.message, 5000); }
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  jimport: async (b, { e, a, n, i, p }) => { $('#jimport').click(); },
  jsetup: async (b, { e, a, n, i, p }) => { S.jSetup = true; S.jConnectEnv = null; renderJSec(); setTimeout(() => $('#jp1')?.focus(), 50); },
  jsetupcancel: async (b, { e, a, n, i, p }) => { S.jSetup = false; renderJSec(); },
  jconnectcancel: async (b, { e, a, n, i, p }) => { S.jConnectEnv = null; renderJSec(); },
  jconnect: async (b, { e, a, n, i, p }) => { { try { if (!tokenValid()) await requestToken(''); let rem; try { rem = await jRemoteEnvelope(); } catch (err){ if (!(err instanceof ScopeErr)) throw err; await grantAppData(); rem = await jRemoteEnvelope(); }
      if (!rem){ jMsg('No protected journal was found in this Google account yet. Set one up with “Protect with a passphrase” on the device that has your journal.'); return; }
      S.jConnectEnv = rem.env; S.jSetup = false; renderJSec(); setTimeout(() => $('#jcp')?.focus(), 50); } catch (err){ jMsg(err.message); } return; } },
  jgrant: async (b, { e, a, n, i, p }) => { grantAppData().then(() => jSync(true)).catch(err => jMsg(err.message)); },
  jsyncnow: async (b, { e, a, n, i, p }) => { jSync(true); },
  jsynctoggle: async (b, { e, a, n, i, p }) => { { const sec = await jSec(); if (sec.sync && !confirm('Turn off Google sync on this device? The copy already in your Google account stays (encrypted).')) return;
      await setSec({ ...sec, sync: !sec.sync }); if (!sec.sync) jSync(true); renderJSec(); return; } },
  jlocktoggle: async (b, { e, a, n, i, p }) => { { const sec = await jSec(); if (sec.lock){ await setSec({ ...sec, lock: null }); }
      else { try { await setSec({ ...sec, lock: { kind: 'faceid', id: await lockCreate() } }); S.jUnlocked = true; toast('Face ID lock on'); } catch (err){ jMsg('Face ID wasn\'t set up: ' + (err.message || err.name)); } } renderJSec(); return; } },
  junlockface: async (b, { e, a, n, i, p }) => { { const sec = await jSec(); try { await lockCheck(sec.lock.id); S.jUnlocked = true; render(); if (sec.sync) jSync(); } catch (err){ jMsg('Face ID didn\'t unlock it — try again or use your passphrase.'); } return; } },
  jlocknow: async (b, { e, a, n, i, p }) => { jLockNow(); },
  junprotect: async (b, { e, a, n, i, p }) => { { const pass = prompt('Remove the passphrase on this device? The journal here will be stored unencrypted, and Google sync stops on this device.\n\nEnter your passphrase to confirm:'); if (!pass) return;
      try { await jUnprotect(pass); toast('Protection removed on this device'); render(); } catch (err){ jMsg(err.message); } return; } },
});

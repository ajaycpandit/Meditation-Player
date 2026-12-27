/* =================== PRIVATE TRANSLATION (on this device) ===================
   English → Marathi with a translation model that runs inside the app (Transformers.js, WebAssembly).
   Only the model is downloaded, once; journal text never leaves the phone. Translations are saved in the
   day's entry (day.tr.mr), so they are encrypted and synced with the journal like everything else. */
const TR_LIB = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1/dist/transformers.min.js';
const TR_MODELS = [
  { k: 'it2', id: 'it2/indictrans2-en-indic-dist-200M-int8', engine: 'it2', name: 'Recommended · IndicTrans2 English→Marathi', size: 'about 305 MB', mb: 305, note: 'Made for Indian languages by AI4Bharat (IIT Madras); much better Marathi than the small model, and light enough for an iPhone.' },
  { k: 'opus', id: 'fintutto/opus-mt-en-mr', name: 'Small · OPUS-MT English→Marathi', size: 'about 100–150 MB (estimate)', mb: 150, note: 'Quick. Basic quality: the meaning comes through, the wording can be stiff.' },
  { k: 'nllb', id: 'Xenova/nllb-200-distilled-600M', name: 'Large · NLLB-200 (600M)', size: 'about 900 MB', mb: 900, note: 'Computer only: it needs more memory than an iPhone or iPad allows a web page, so it can\'t run there.', src: 'eng_Latn', tgt: 'mar_Deva', noIOS: true }
];
function trModel(){ let c = null; try { c = JSON.parse(store.get('fp_trmodel') || 'null'); } catch {} if (c?.k === 'custom') return { ...c, id: c.id || '', name: c.id ? 'Custom · ' + c.id : 'Custom model', size: 'your own model' }; return TR_MODELS.find(m => m.k === c?.k) || TR_MODELS[0]; }
const trKey = c => c.id + '|' + (c.host || '');
const trReady = c => store.get('fp_trready_' + trKey(c)) === '1';
async function trLib(){ return S.trLibMod ||= await import(TR_LIB); }
async function trPipe(onProg){
  const c = trModel(), key = trKey(c);
  if (!c.id) throw new Error('Enter the custom model\'s name first.');
  if (S.trPipe && S.trPipeKey === key) return S.trPipe;
  if (c.noIOS && IS_IOS) throw new Error('This model is too big for an iPhone or iPad: the phone closes the page while loading it. Choose IndicTrans2.');
  if (c.engine === 'it2'){ const p = await it2Pipe(onProg); S.trPipe = p; S.trPipeKey = key; store.set('fp_trready_' + key, '1'); return p; }
  if (!trReady(c) && navigator.onLine === false) throw new Error('Download the model once while you are online (Wi-Fi is best).');
  const T = await trLib();
  T.env.allowLocalModels = false; T.env.useBrowserCache = true;
  if (c.host){ T.env.remoteHost = c.host.replace(/\/?$/, '/'); T.env.remotePathTemplate = '{model}/'; }
  else { T.env.remoteHost = 'https://huggingface.co/'; T.env.remotePathTemplate = '{model}/resolve/{revision}/'; }
  const files = {};
  const prog = p => { if (p.status === 'progress' && p.file){ files[p.file] = [p.loaded || 0, p.total || 0]; const v = Object.values(files), l = v.reduce((a, x) => a + x[0], 0), t = v.reduce((a, x) => a + x[1], 0); onProg?.(`Downloading the model · ${(l / 1e6).toFixed(0)} of ${(t / 1e6).toFixed(0)} MB`); } else if (p.status === 'ready') onProg?.('Preparing…'); };
  let pipe; try { pipe = await T.pipeline('translation', c.id, { dtype: 'q8', device: 'wasm', progress_callback: prog }); }
  catch (e){ if (c.k !== 'custom') throw e; pipe = await T.pipeline('translation', c.id, { dtype: 'fp32', device: 'wasm', progress_callback: prog }); }
  S.trPipe = pipe; S.trPipeKey = key; store.set('fp_trready_' + key, '1'); return pipe;
}
function trChunks(text){
  // keep paragraphs; split long ones into sentences of a manageable length
  return text.split(/\n/).map(par => { if (par.trim().length < 280) return [par]; const out = []; let cur = ''; for (const sn of par.match(/[^.!?।]+[.!?।]*\s*/g) || [par]){ if ((cur + sn).length > 280 && cur){ out.push(cur); cur = ''; } cur += sn; } if (cur) out.push(cur); return out; });
}
async function trText(text, onProg, done = { n: 0, of: 1 }){
  const pipe = await trPipe(onProg), c = trModel(), pars = trChunks(text), res = [];
  for (const par of pars){ const parts = [];
    for (const ch of par){ if (!ch.trim()){ parts.push(ch); continue; } done.n++; onProg?.(`Translating ${done.n} of ${done.of}…`); await new Promise(r => setTimeout(r, 20));
      const r = await pipe(ch.trim(), { ...(c.src ? { src_lang: c.src, tgt_lang: c.tgt } : {}), max_new_tokens: 512 }); parts.push((Array.isArray(r) ? r[0] : r)?.translation_text || ''); }
    res.push(parts.join(' ')); }
  return res.join('\n');
}
const TR_FIELDS = [['aim', 'आजचा संकल्प'], ['word', 'एक शब्द'], ['grateful', 'कृतज्ञ'], ['text', 'प्रिय डायरी'], ['mtext', 'सकाळची नोंद'], ['challenge', 'आव्हान'], ['letgo', 'सोडून दिले'], ['intent', 'उद्याचा संकल्प'], ['weekq', 'पुढच्या आठवड्यात']];
const trSource = e => JSON.stringify(TR_FIELDS.map(([k]) => e[k] || ''));
async function trDay(d){
  const e = jDay(d), st = $('#trstatus'), say = t => { const el = $('#trstatus'); if (el) el.textContent = t; };
  const todo = TR_FIELDS.filter(([k]) => Array.isArray(e[k]) ? e[k].some(x => String(x || '').trim()) : String(e[k] || '').trim());
  if (!todo.length){ toast('Nothing written on this day yet'); return; }
  if (S.trBusy) return; S.trBusy = true; if (st){ st.hidden = false; say('Starting…'); }
  try {
    const count = todo.reduce((a, [k]) => a + (Array.isArray(e[k]) ? e[k].filter(x => String(x || '').trim()).length : trChunks(e[k]).flat().filter(x => x.trim()).length), 0), prog = { n: 0, of: count }, out = {};
    for (const [k] of todo) out[k] = Array.isArray(e[k]) ? await Promise.all([]).then(async () => { const a = []; for (const x of e[k]) a.push(String(x || '').trim() ? await trText(x, say, prog) : ''); return a; }) : await trText(e[k], say, prog);
    const c = trModel();
    await jSetField(d, { tr: { ...(jDay(d).tr || {}), mr: { f: out, model: c.name, at: Date.now(), src: trSource(e) } } });
    S.trOpen = d; toast('Translated on this device'); fillJournal();
  } catch (err){ say(''); toast('Translation didn\'t work: ' + (err?.message || err).toString().slice(0, 140), 6000); }
  finally { S.trBusy = false; const el = $('#trstatus'); if (el) el.hidden = true; }
}
function trPanel(d, e){
  const t = e.tr?.mr; if (!t) return '';
  const stale = t.src !== trSource(e), when = new Date(t.at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const body = TR_FIELDS.filter(([k]) => t.f[k] && (Array.isArray(t.f[k]) ? t.f[k].some(Boolean) : String(t.f[k]).trim())).map(([k, l]) => `<div class="trf"><b>${l}</b>${Array.isArray(t.f[k]) ? `<ul>${t.f[k].filter(Boolean).map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : `<p>${esc(t.f[k])}</p>`}</div>`).join('');
  return `<details class="trpanel" ${S.trOpen === d ? 'open' : ''} lang="mr"><summary>मराठी अनुवाद <span class="mute">· ${esc(t.model)} · ${when}</span>${stale ? ' <span class="warn">· the entry changed since</span>' : ''}</summary>${body}
    <div class="row" style="margin-top:.5rem"><button class="btn sm" data-act="trday">↻ Translate again</button><button class="btn sm danger" data-act="trdel">Delete translation</button></div></details>`;
}
async function trRemove(c){
  if (c.engine === 'it2'){ await it2Remove(); store.set('fp_trready_' + trKey(c), null); if (S.trPipeKey === trKey(c)){ S.trPipe = null; S.trPipeKey = null; } return; }
  try { const cache = await caches.open('transformers-cache'); for (const r of await cache.keys()) if (r.url.includes('/' + c.id + '/')) await cache.delete(r); } catch {}
  store.set('fp_trready_' + trKey(c), null); if (S.trPipeKey === trKey(c)){ S.trPipe = null; S.trPipeKey = null; }
}
function trCard(){
  const c = trModel(), custom = (() => { try { const x = JSON.parse(store.get('fp_trmodel') || 'null'); return x?.k === 'custom' ? x : {}; } catch { return {}; } })();
  return `<details class="card jsecd trcard" ${S.trCardOpen ? 'open' : ''}><summary><h2>मराठी translation</h2><span class="mute">${trReady(c) ? '✓ ready, works offline' : 'private, on this device'}</span></summary>
    <p class="mute" style="font-size:.88rem">Translates a day's entry from English to Marathi <b>on this phone</b>. Only the translation model is downloaded, once; your journal is never sent anywhere. The translation is saved with the entry, encrypted like the rest of your journal.</p>
    <div class="trmodels" role="radiogroup" aria-label="Translation model">${[...TR_MODELS, { k: 'custom', name: 'Custom model', size: 'your own model or server', note: 'A Transformers.js translation model by its Hugging Face name, or files you host yourself.' }].map(m => { const on = c.k === m.k, ready = m.k !== 'custom' && trReady(m);
      const blocked = m.noIOS && IS_IOS;
      return `<label class="${on ? 'on' : ''} ${blocked ? 'off' : ''}"><input type="radio" name="trmodel" value="${m.k}" ${on ? 'checked' : ''} ${blocked ? 'disabled' : ''} data-trmodel="${m.k}"><b>${m.name}</b><span>${m.size}${ready ? ' · <span class="ok">downloaded</span>' : ''}</span><span>${m.note}</span>${ready ? `<button type="button" class="btn sm" data-act="trremove" data-k="${m.k}">Remove from phone</button>` : ''}</label>`; }).join('')}</div>
    ${c.k === 'custom' ? `<div class="afffields" style="margin-top:.6rem"><label>Model name<input id="trc-id" value="${esc(custom.id || '')}" placeholder="e.g. your-name/indictrans2-en-mr-onnx"></label><label>Your server (optional)<input id="trc-host" value="${esc(custom.host || '')}" placeholder="https://my-server.local/models/"></label><label>Source language code (optional)<input id="trc-src" value="${esc(custom.src || '')}" placeholder="eng_Latn"></label><label>Target language code (optional)<input id="trc-tgt" value="${esc(custom.tgt || '')}" placeholder="mar_Deva"></label></div>
      <p class="mute" style="font-size:.8rem;margin:.3rem 0 0">With your own server, the app loads <code>server/model-name/</code>config.json, tokenizer files and <code>onnx/</code>. The server must allow requests from this app's address (CORS).</p>` : ''}
    <div class="row" style="margin-top:.7rem">${trReady(c) ? '<span class="ok">✓ This model is on your phone.</span>' : `<button class="btn pri" data-act="trprep">⬇ Download ${c.k === 'custom' ? 'this model' : c.size.split(' (')[0]} now</button>`}<span class="mute" id="trprep" style="font-size:.85rem"></span></div>
    <p class="mute" style="font-size:.8rem;margin:.5rem 0 0">Use Wi-Fi for the download. Translated text is a reading aid; check anything important against your original.</p></details>`;
}
async function renderJSec(){
  const box = $('#jsec'); if (!box || S.tab !== 'journal') return;
  const sec = await jSec(), open = sec ? await jReady() : true, where = /iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer';
  const exp = await idbGet('meta', 'jexp_' + S.profileId).catch(() => null), sync = sec ? await idbGet('meta', 'jsync_' + S.profileId).catch(() => null) : null;
  const face = await canFaceId();
  const copyRow = `<div class="row" style="margin-top:.5rem"><button class="btn" data-act="jexport" ${open ? '' : 'disabled'}>☁ Save a copy (iCloud Drive)</button><button class="btn" data-act="jimport">Bring in a saved copy…</button></div>
    <p class="mute" style="font-size:.84rem;margin:.3rem 0 0">${exp ? `Last copy saved ${relAgo(exp)}.` : 'No copy saved yet.'} It's one file, <b>${esc(jFileName())}</b>, holding the whole journal${sec ? ', encrypted with your passphrase' : ''}. Save it to the same iCloud folder each time and replace the old one.</p>
    ${exp && Date.now() - exp > 14 * 864e5 ? '<p class="warn" style="font-size:.84rem">It\'s been a while — save a fresh copy.</p>' : ''}`;
  if (!sec){
    box.innerHTML = `<details class="card jsecd" ${S.jSecOpen || S.jSetup || S.jConnectEnv ? 'open' : ''}><summary><h2>Privacy & backup</h2><span class="mute">Not protected${exp ? '' : ' · no copy saved'}</span></summary>
      <p class="mute" style="font-size:.9rem">Right now the journal is saved only in this browser on this ${where}, not encrypted.</p>
      ${S.jSetup ? jSetupForm(face) : `<div class="row"><button class="btn pri" data-act="jsetup">🔐 Protect with a passphrase & sync privately</button><button class="btn" data-act="jconnect" ${S.offline ? 'disabled' : ''}>Connect a journal from another device</button></div>`}
      ${S.jConnectEnv ? jConnectForm(face) : ''}
      <p class="warn" id="jsetmsg" role="alert" style="font-size:.9rem"></p>
      ${copyRow}</details>`;
    return;
  }
  const last = sync?.last ? relAgo(sync.last) === 'today' ? new Date(sync.last).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) : relAgo(sync.last) : null;
  const attention = S.jNeedScope || S.jSyncErr;
  box.innerHTML = `<details class="card jsecd" ${S.jSecOpen || attention ? 'open' : ''}><summary><h2>Privacy & backup</h2><span class="mute">🔐 Encrypted${sec.sync ? ' · ' + (S.jSyncErr ? '<span class="warn">sync problem</span>' : last ? 'synced ' + esc(last) : 'sync on') : ''}${sec.lock ? ' · Face ID' : ''}</span></summary>
    <ul class="list secl">
      <li><span class="t">🔐 <b>Encrypted with your passphrase</b><span class="snip">Only someone with the passphrase can read it — not Google, Apple, or anyone else. If it's forgotten, the journal can't be recovered.</span></span></li>
      <li><span class="t">☁ <b>${sec.sync ? 'Synced privately to your Google account' : 'Google sync is off'}</b><span class="snip" id="jsyncst">${sec.sync ? (S.jSyncing ? 'Syncing…' : S.jSyncErr ? esc(S.jSyncErr) : last ? 'Last synced ' + esc(last) : 'Not synced yet') : 'Turn on to keep your phone and computer in step.'}</span></span>
        ${sec.sync ? `${S.jNeedScope ? '<button class="btn sm pri" data-act="jgrant">Allow</button>' : `<button class="btn sm" data-act="jsyncnow" ${S.offline || !open ? 'disabled' : ''}>Sync now</button>`}<button class="btn sm" data-act="jsynctoggle">Turn off</button>` : `<button class="btn sm" data-act="jsynctoggle" ${S.offline ? 'disabled' : ''}>Turn on</button>`}</li>
      <li><span class="t">🔒 <b>${sec.lock ? 'Face ID lock on' : sec.remember ? 'Opens without asking on this ' + where : 'Asks for the passphrase each time'}</b><span class="snip">${sec.lock ? 'Locks again after 5 minutes away.' : sec.remember ? 'Anyone holding this unlocked ' + where + ' could open it.' : ''}</span></span>
        ${sec.remember ? (sec.lock ? '<button class="btn sm" data-act="jlocktoggle">Turn off</button>' : face ? '<button class="btn sm" data-act="jlocktoggle">Use Face ID</button>' : '') : ''}</li>
    </ul>
    <details style="margin-top:.4rem"><summary>Change passphrase · remove protection</summary>
      <form class="grid2" id="jchangeform" style="margin-top:.5rem"><input type="password" id="jold" placeholder="Current passphrase" autocomplete="current-password" aria-label="Current passphrase"><input type="password" id="jnew" placeholder="New passphrase (8+ characters)" autocomplete="new-password" aria-label="New passphrase"><input type="password" id="jnew2" placeholder="New passphrase again" autocomplete="new-password" aria-label="New passphrase again"><input id="jnewhint" placeholder="Hint (optional — never the passphrase)" aria-label="Hint"><button class="btn">Change passphrase</button></form>
      <div class="row" style="margin-top:.6rem"><button class="btn danger sm" data-act="junprotect">Remove protection on this ${where}</button></div></details>
    <p class="warn" id="jsetmsg" role="alert" style="font-size:.9rem"></p>
    ${copyRow}</details>`;
}
function jSetupForm(face){
  return `<form id="jsetupform" class="jsetup">
    <p style="margin:.2rem 0 .6rem;font-size:.92rem">Choose a passphrase. Your journal is encrypted with it on this ${/iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer'} before it's stored or synced. <b>Write it down somewhere safe</b> — if it's lost, the journal can't be recovered by anyone.</p>
    <div class="grid2"><input type="password" id="jp1" placeholder="Passphrase (8+ characters)" autocomplete="new-password" aria-label="Passphrase"><input type="password" id="jp2" placeholder="Passphrase again" autocomplete="new-password" aria-label="Passphrase again"></div>
    <input id="jhint" placeholder="Hint (optional — never the passphrase itself)" aria-label="Hint" style="margin-top:.5rem">
    <label class="cb" style="margin-top:.6rem"><input type="checkbox" id="jsync" ${S.offline ? '' : 'checked'}> Sync privately to my Google account</label>
    <label class="cb" style="margin-top:.4rem"><input type="checkbox" id="jrem" checked> Remember on this device</label>
    ${face ? '<label class="cb" style="margin-top:.4rem"><input type="checkbox" id="jface" checked> Lock with Face ID</label>' : ''}
    <div class="row" style="margin-top:.7rem"><button class="btn pri">Protect my journal</button><button type="button" class="btn" data-act="jsetupcancel">Cancel</button></div></form>`;
}
function jConnectForm(face){
  const env = S.jConnectEnv;
  return `<form id="jconnectform" class="jsetup" style="margin-top:.6rem"><p style="margin:.2rem 0 .5rem">A protected journal was found in your Google account. Enter its passphrase to open it here.${env.hint ? ` <span class="mute">Hint: ${esc(env.hint)}</span>` : ''}</p>
    <input type="password" id="jcp" placeholder="Journal passphrase" autocomplete="current-password" aria-label="Journal passphrase">
    <label class="cb" style="margin-top:.5rem"><input type="checkbox" id="jcrem" checked> Remember on this device</label>
    ${face ? '<label class="cb" style="margin-top:.4rem"><input type="checkbox" id="jcface" checked> Lock with Face ID</label>' : ''}
    <div class="row" style="margin-top:.6rem"><button class="btn pri">Open journal</button><button type="button" class="btn" data-act="jconnectcancel">Cancel</button></div></form>`;
}
function jMsg(t){ const m = $('#jmsg') || $('#jsetmsg'); if (m) m.textContent = t; }
/* form submits */
document.addEventListener('submit', async e => {
  const f = e.target;
  if (f.id === 'caladdform'){ e.preventDefault();
    const key = S.calDay, id = $('#cal-pl').value, freq = $('#cal-freq').value;
    if (freq === 'once'){ const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; const arr = (pr.dated[key] ||= []); if (!arr.includes(id)) arr.push(id); }); if (ok) toast('Added to this day'); return; }
    const start = $('#cal-start').value || key, until = $('#cal-until').value || null;
    if (until && until < start){ toast('"Until" is before the start date'); return; }
    const days = [...document.querySelectorAll('[data-calday]')].filter(x => x.checked).map(x => Number(x.dataset.calday));
    if (freq === 'weekly' && !days.length){ toast('Pick at least one day'); return; }
    const r = { id: uid(), pl: id, freq, start, until, ...(freq === 'weekly' ? { days } : {}), ...(freq === 'everyN' ? { every: Math.max(2, Math.min(60, Number($('#cal-every').value) || 2)) } : {}) };
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; (pr.repeats ||= []).push(r); });
    if (ok){ toast(`Added · ${repLabel(r)}`, 3500); S.calF = { freq: 'once', pl: id }; render(); }
    return; }
  if (f.id === 'japaddform'){ e.preventDefault(); const name = $('#japaddname').value.trim(), deva = $('#japadddeva').value.trim(); if (!name && !deva) return;
    const id = 'c' + uid(); S.japSet = true; japSetOpt('m', id);
    const mean = ($('#japaddmean')?.value || '').trim();
    await saveCfg(cfg => { const pr = curProfile(cfg); pr.jap ||= {}; pr.jap.custom = [...(pr.jap.custom || []), { id, name: name || deva.slice(0, 30), deva: deva || name, tr: name || deva, ...(mean ? { mean: [mean, ''] } : {}) }]; }); return; }
  if (f.id === 'affaddform'){ e.preventDefault(); const t = $('#affaddtext').value.trim(), a = S.aff; if (!t || !a) return;
    a.items.push({ id: 'u' + uid(), area: S.affArea || 'health', kind: $('#affaddkind').value, text: t, on: true, fav: false }); try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); return; }
  if (f.id === 'jextraform'){ e.preventDefault(); const t = $('#jxt').value.trim(), m = Number($('#jxm').value) || null; if (!t) return; const d = S.jDate || localKey(new Date());
    try { await jSetField(d, { extra: [...(jDay(d).extra || []), { t, min: m }] }); fillJournal(); } catch (err){ jSavedNote(err); } return; }
  if (!['jsetupform', 'jconnectform', 'junlockform', 'jchangeform'].includes(f.id)) return;
  e.preventDefault();
  const btn = f.querySelector('button:not([type=button])'); btn.disabled = true;
  try {
    if (f.id === 'jsetupform'){
      const a = $('#jp1').value, b = $('#jp2').value;
      if (a.length < 8) throw new Error('Use at least 8 characters — a few words works well.');
      if (a !== b) throw new Error('The two passphrases don\'t match.');
      if ($('#jhint').value && a.toLowerCase().includes($('#jhint').value.toLowerCase().trim())) throw new Error('The hint shouldn\'t contain the passphrase.');
      const sync = $('#jsync').checked;
      if (sync){
        if (!tokenValid()) await requestToken('');
        try { const rem = await jRemoteEnvelope(); if (rem){ S.jSetup = false; S.jConnectEnv = rem.env; renderJSec(); return; } }
        catch (err){ if (err instanceof ScopeErr){ await grantAppData(); const rem = await jRemoteEnvelope(); if (rem){ S.jSetup = false; S.jConnectEnv = rem.env; renderJSec(); return; } } else throw err; }
      }
      btn.textContent = 'Encrypting…';
      await jProtect({ pass: a, hint: $('#jhint').value.trim(), remember: $('#jrem').checked, lock: !!$('#jface')?.checked, sync });
      S.jSetup = false; toast('Journal protected 🔐', 4000); render();
    } else if (f.id === 'jconnectform'){
      btn.textContent = 'Opening…';
      await jConnect({ env: S.jConnectEnv, pass: $('#jcp').value, remember: $('#jcrem').checked, lock: !!$('#jcface')?.checked });
      S.jConnectEnv = null; toast('Journal connected ✓', 4000); render();
    } else if (f.id === 'junlockform'){
      const sec = await jSec(), key = await deriveKey($('#jpass').value, sec.salt, sec.iters);
      if (!await checkKey(key, sec)) throw new Error('That passphrase isn\'t right.');
      S.jKey = key; S.jUnlocked = true; render(); if (sec.sync) jSync();
    } else if (f.id === 'jchangeform'){
      const a = $('#jnew').value; if (a.length < 8) throw new Error('Use at least 8 characters.'); if (a !== $('#jnew2').value) throw new Error('The new passphrases don\'t match.');
      btn.textContent = 'Re-encrypting…'; await jChangePass($('#jold').value, a, $('#jnewhint').value.trim() || undefined); toast('Passphrase changed ✓'); render();
    }
  } catch (err){ jMsg(err.message || String(err)); btn.disabled = false; }
});
function viewPlay(p){
  const lay = homeLayout();
  if (lay === 'classic' && curLook() === 'modern') return viewPlayModern(p);
  if (lay === 'simple') return viewSimple(p);
  if (lay === 'journey') return viewJourney(p);
  if (lay === 'today') return viewToday(p);
  if (lay === 'shelves') return viewShelves(p);
  const dn = DAYS[new Date().getDay()][1], plans = plansFor(p, localKey(new Date()));
  return `
  ${continueCard()}
  ${rightNowCard(p)}
  ${sbShelf()}
  ${programCard(p)}
  ${plans.length ? `<div class="card today"><h2>Today · ${dn}</h2>
    ${plans.map(({ pl }) => `<div class="row todayrow"><span class="big serif" style="flex:1;font-size:1.45rem">${esc(pl.name)} <span class="mute" style="font-family:inherit;font-size:.9rem">· ${pl.items.length} item${pl.items.length === 1 ? '' : 's'}</span></span>
      <button class="btn pri" data-act="playpl" data-id="${pl.id}">▶ Play</button></div>`).join('')}</div>` : ''}
  <div class="card quickbar"><label for="quick">Play by number</label>
    <input id="quick" inputmode="numeric" placeholder="e.g. 3, 7, 12 · 4-9 · D2" value="${esc(S.quick)}">
    <button class="btn pri" data-act="quickplay">▶ Play</button></div>
  ${viewCatalog()}
  ${p.playlists.length ? `<div class="card"><h2>${esc(p.name)}'s playlists</h2>
    <ul class="list">${p.playlists.map(pl => `<li><span class="t">${esc(pl.name)} <span class="mute">· ${pl.items.length}</span></span>
      <button class="btn sm" data-act="playpl" data-id="${pl.id}">▶ Play</button></li>`).join('')}</ul></div>` : ''}`;
}
function libRows(device = false){
  const f = S.filter.trim().toLowerCase();
  const list = device ? S.dev.slice().sort((a, b) => a.dn - b.dn) : S.cfg.items.filter(i => i.type !== 'local').sort((a, b) => a.num - b.num);
  const items = list.filter(i => !f || String(i.num).toLowerCase() === f || i.title.toLowerCase().includes(f));
  const mi = (act, label, extra = '') => `<button class="mitem" role="menuitem" data-act="${act}" data-n="${it_.num}" ${extra}>${label}</button>`;
  let it_;
  return items.map(it => { it_ = it; const open = S.rowMenu === String(it.num);
    return itemRow(it, `${S.dl?.id === it.id ? `<span class="dlp" data-n="${it.num}">${Math.round(100 * S.dl.got / (S.dl.total || 1))}%</span>` : ''}
    <button class="btn sm" data-act="playone" data-n="${it.num}" ${playable(it) ? '' : 'disabled'} title="Play now" aria-label="Play ${esc(it.title)}">▶</button>
    <span class="menuwrap rowmenu"><button class="btn sm" data-act="rowmenu" data-n="${it.num}" aria-haspopup="menu" aria-expanded="${open}" aria-label="More for ${esc(it.title)}">⋯</button>
    ${open ? `<div class="menu" role="menu">
      ${mi('enqueue', '＋ Add to queue', playable(it) ? '' : 'disabled')}
      ${it.type === 'drive' && !it.missing ? mi('offl', hasCopy(it) ? '✓ Kept offline · manage' : '⬇ Keep offline on this device') : ''}
      ${it.type === 'drive' || it.type === 'local' ? mi('musictoggle', it.music ? '♪ Not background music' : '♪ Use as background music') : ''}
      ${curLook() === 'modern' ? mi('mpic', S.mPic?.[refOf(it)] ? '🖼 Change picture' : '🖼 Add a picture') : ''}
      ${mi('renumber', '# Change number')}
      ${mi('rename', '✎ Rename')}
      ${it.type === 'youtube' || it.type === 'local' || it.missing || it.linked ? `<hr>${mi('remove', '✕ Remove', 'style="color:var(--bad)"')}` : ''}</div>` : ''}</span>`); }).join('')
    || `<li class="mute">${f ? 'No files match.' : device ? 'No files saved on this device yet.' : 'No files yet.'}</li>`;
}
function viewLibrary(){
  setTimeout(updateStorageInfo);
  const online = S.cfg.items.filter(i => i.type !== 'local').length;
  return `
  <div class="row" style="margin:1rem 0 .2rem"><input id="filter" placeholder="Search by name or number (12, D3)" value="${esc(S.filter)}"></div>
  ${sbShelf()}
  <div class="card libsec ${S.libClosed.has('on') ? 'closed' : ''}"><h2><button class="libhead" data-act="libsec" data-k="on" aria-expanded="${!S.libClosed.has('on')}">Online · Google Drive & YouTube · ${online}<span class="chev" aria-hidden="true">⌄</span></button></h2>
    <p class="mute libnote">Shared with the family. Numbers 1, 2, 3… Tap ⋯ → Keep offline to save a Drive file on this ${/iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer'} under the same number: it then plays without internet and even when Drive has paused downloads of it.</p>
    <div class="row" style="margin:.3rem 0 .7rem"><button class="btn pri" data-act="alopen">＋ Add videos from your list</button><button class="btn sm" data-act="alcopy" title="Copy every online video as a list: number, name and link">Copy as a list</button></div>
    <ul class="list" id="librows">${libRows()}</ul>
    <div class="row" style="margin-top:.8rem"><button class="btn" data-act="sync" ${S.syncing || S.offline ? 'disabled' : ''}>${S.syncing ? 'Syncing…' : '↻ Sync Drive folder'}</button>
      <input id="yturl" placeholder="Add a YouTube link" style="flex:1;min-width:12rem"><button class="btn" data-act="addyt">Add</button></div>
    ${scanInfo()}
    <p class="mute" style="font-size:.85rem">New video and audio files (.mp4, .m4a, .mp3 …) added to the Drive folder get the next number when you sync. Numbers only change when you change them with the # button; playlists follow automatically.</p>
  </div>
  <div class="card libsec ${S.libClosed.has('off') ? 'closed' : ''}"><h2><button class="libhead" data-act="libsec" data-k="off" aria-expanded="${!S.libClosed.has('off')}">Offline · On this device · ${S.dev.length}<span class="chev" aria-hidden="true">⌄</span></button></h2>
    <p class="mute libnote">Saved in the player on this ${/iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer'} only, so they play without internet. Their own numbers, D1, D2…, so the shared numbers above never change. Change a number with #. For a file that's also in the Drive folder, use ⋯ → Keep offline next to it above instead: it keeps its shared number.${/iPhone|iPad/.test(navigator.userAgent) ? ' Adding opens the Files app, including iCloud Drive.' : ''}</p>
    <ul class="list" id="devrows">${libRows(true)}</ul>
    <div class="row" style="margin-top:.8rem"><button class="btn pri" data-act="localpick">＋ Add files from this device</button></div>
    <input type="file" id="localpick" multiple accept="video/*,audio/*,.mp4,.m4v,.mov,.m4a,.mp3,.aac,.wav,.ogg,.opus,.flac">
    <input type="file" id="localre" accept="video/*,audio/*,.mp4,.m4v,.mov,.m4a,.mp3,.aac,.wav,.ogg,.opus,.flac">
    <p class="mute" id="storageinfo" style="font-size:.85rem;margin-bottom:0"></p>
  </div>`;
}
function scanInfo(){
  const s = S.lastScan;
  const folderLink = `<a href="https://drive.google.com/drive/folders/${encodeURIComponent(S.folderId)}" target="_blank" rel="noopener">open the folder this app is reading</a>`;
  if (!s) return `<p class="mute" style="font-size:.85rem">Drive folder not scanned yet — tap Sync. (${folderLink})</p>`;
  const when = s.at.toLocaleTimeString();
  if (s.error) return `<p class="warn" style="font-size:.85rem"><b>Last Drive scan failed (${when}):</b> ${esc(s.error)} · ${folderLink}</p>`;
  const parts = [`${s.videos} video${s.videos === 1 ? '' : 's'}, ${s.audio || 0} audio${s.shortcuts ? ` (${s.shortcuts} via shortcut)` : ''}`];
  if (s.folders) parts.push(`${s.folders} subfolder${s.folders === 1 ? '' : 's'} (not scanned — move videos up into this folder)`);
  if (s.others.length) parts.push(`${s.others.length} other file${s.others.length === 1 ? '' : 's'}: ${s.others.slice(0, 5).map(esc).join(', ')}${s.others.length > 5 ? ' …' : ''}`);
  return `<p class="mute" style="font-size:.85rem"><b>Last Drive scan (${when}):</b> Drive returned ${s.total} item${s.total === 1 ? '' : 's'} → ${parts.join(' · ')} · ${folderLink}</p>`;
}
function viewPlaylists(p){
  if (curLook() === 'modern') return viewPlaylistsModern(p);
  return `
  <div class="card"><h2>${esc(p.name)}'s playlists</h2>
    <ul class="list">${p.playlists.map(pl => { const o = plOffline(pl); return `<li class="plrow" data-plid="${pl.id}"><span class="t">${esc(pl.name)} <span class="mute">· ${pl.items.length} · ${pl.items.slice(0, 8).map(numLabel).join(' ')}${pl.items.length > 8 ? ' …' : ''}</span>${offStat(pl)}${plResumeNote(pl)}</span>
      <button class="btn sm" data-act="playpl" data-id="${pl.id}" aria-label="Play ${esc(pl.name)}">▶</button>
      ${o.canSave.length ? `<button class="btn sm" data-act="saveoffpl" data-id="${pl.id}" ${S.offline || S.batch ? 'disabled' : ''} title="Save its Drive files on this device">⬇ Save offline</button>` : ''}
      <button class="btn sm" data-act="editpl" data-id="${pl.id}">Edit</button></li>`; }).join('') || '<li class="mute">No playlists yet.</li>'}</ul>
    <p><button class="btn pri" data-act="newpl">＋ New playlist</button></p>
  </div>
  <div class="card"><h2>📅 Calendar</h2><p class="mute">Scheduling playlists by day, Hindu calendar days and the panchang are on the Calendar tab now.</p><p><button class="btn pri" data-act="gocal">Open the Calendar</button></p></div>`;
}
function edListHtml(){
  const e = S.editing;
  const ctl = i => `<button class="btn sm danger" data-act="ed-del" data-i="${i}" aria-label="Remove">✕</button><button class="drag" data-drag="ed" data-i="${i}" aria-label="Reorder: drag, or use the arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>`;
  return e.items.map((n, i) => { const it = itemByNum(n);
    return it ? itemRow(it, ctl(i)) : `<li><span class="num">${n}</span><span class="t warn">Not in library${isDevNum(String(n)) ? ' (or on another device)' : ''}</span><span class="acts">${ctl(i)}</span></li>`; }).join('')
    || '<li class="mute">Empty — pick meditations or files below.</li>';
}
/* What can be added: catalog meditations (by name) whose link is a library file, or any library / device file. */
function pickListHtml(){
  const q = (S.pickQ || '').trim().toLowerCase(), counts = {};
  S.editing.items.forEach(n => { counts[String(n)] = (counts[String(n)] || 0) + 1; });
  const hit = (...t) => !q || t.join(' ').toLowerCase().includes(q);
  const row = (it, label, sub) => { const c = counts[String(it.num)];
    return `<li><span class="num">${it.num}</span><span class="t"><b>${esc(label)}</b>${sub ? `<span class="hs">${esc(sub)}</span>` : ''}</span>
      ${c ? `<span class="ok picked" title="Already in this playlist">✓${c > 1 ? ' ×' + c : ''}</span>` : ''}
      <button class="btn sm pri" data-act="ed-pick" data-n="${it.num}" aria-label="Add ${esc(label)}">＋</button></li>`; };
  if (S.pickTab === 'files'){
    const files = [...S.cfg.items.filter(i => i.type !== 'local' && !i.missing).sort((a, b) => a.num - b.num), ...S.dev.slice().sort((a, b) => a.dn - b.dn)]
      .filter(it => hit(it.title, it.num));
    return files.map(it => row(it, it.title, it.type === 'local' ? 'On this device' : it.type === 'youtube' ? 'YouTube' : it.media === 'audio' ? 'Audio · Drive' : 'Drive')).join('')
      || `<li class="mute">${q ? 'No files match.' : 'No files yet.'}</li>`;
  }
  const html = (S.cfg.catalog?.sections || []).map(sec => {
    const rows = sec.items.map(ci => { const r = resolveLink(ci.link); return r?.kind === 'item' && !r.item.virtual ? { ci, it: r.item } : null; })
      .filter(x => x && hit(x.ci.part, x.ci.title, sec.title, x.it.num, x.it.title));
    return rows.length ? `<li class="pickgrp">${esc(sec.title)}</li>${rows.map(({ ci, it }) => row(it, ci.title, `${ci.part ? ci.part + ' · ' : ''}${it.title}`)).join('')}` : '';
  }).join('');
  return html || `<li class="mute">${q ? 'No meditations match.' : 'No catalog meditations are linked to a file yet — use “All files”.'}</li>`;
}
function viewEditor(){
  const e = S.editing;
  S.pickTab ||= 'catalog';
  return `
  <div class="card"><h2>${e.id ? 'Edit playlist' : 'New playlist'}</h2>
    <input id="ed-name" placeholder="Playlist name" value="${esc(e.name)}">
    <div class="edcal"><label>Calendar label <input id="ed-label" maxlength="3" placeholder="${esc(plLabel({ name: e.name || 'Playlist' }))}" value="${esc(e.label || '')}" aria-describedby="edcalhint"></label>
      <div class="edcolors" role="radiogroup" aria-label="Calendar colour">${PL_COLORS.map(c => `<label class="edsw" style="--pc:${c}"><input type="radio" name="edcolor" value="${c}" ${(e.color || plColor({ id: e.id || e.name, name: e.name })) === c ? 'checked' : ''}><span aria-hidden="true"></span><span class="vh">${c}</span></label>`).join('')}</div>
      <p class="mute" id="edcalhint" style="font-size:.78rem;margin:.2rem 0 0">Shown in the calendar on a phone. Up to 3 letters or an emoji; left empty, its initials are used.</p></div>
    <ol class="list" id="edlist" style="margin-top:.6rem">${edListHtml()}</ol>
    <div class="row" style="margin-top:1rem"><button class="btn pri" data-act="ed-save">Save</button><button class="btn" data-act="ed-cancel">Cancel</button>
      ${e.id ? '<button class="btn danger" data-act="ed-delete">Delete playlist</button>' : ''}</div>
  </div>
  <div class="card pickcard"><h2>Add to this playlist · <span id="edcount">${e.items.length}</span> in it</h2>
    <input id="pickq" type="search" placeholder="Search meditations and files…" value="${esc(S.pickQ || '')}" aria-label="Search">
    <div class="picktabs" role="tablist">
      <button class="fchip ${S.pickTab === 'catalog' ? 'on' : ''}" role="tab" aria-selected="${S.pickTab === 'catalog'}" data-act="ed-tab" data-tab2="catalog">Catalog</button>
      <button class="fchip ${S.pickTab === 'files' ? 'on' : ''}" role="tab" aria-selected="${S.pickTab === 'files'}" data-act="ed-tab" data-tab2="files">All files</button></div>
    <ul class="list picklist" id="picklist">${pickListHtml()}</ul>
    <details class="bynum"${S.byNum ? ' open' : ''}><summary>Or add by number</summary>
      <div class="row" style="margin-top:.5rem"><input id="ed-add" placeholder="e.g. 3, 5-8, D2"><button class="btn" data-act="ed-add">Add</button></div></details>
  </div>`;
}
function refreshEditor(){ $('#edlist').innerHTML = edListHtml(); $('#picklist').innerHTML = pickListHtml(); $('#edcount').textContent = S.editing.items.length; }

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  trday: async (b, { e, a, n, i, p }) => { trDay(S.jDate || localKey(new Date())); },
  trdel: async (b, { e, a, n, i, p }) => { { const d = S.jDate || localKey(new Date()), tr = { ...(jDay(d).tr || {}) }; delete tr.mr; await jSetField(d, { tr: Object.keys(tr).length ? tr : null }); fillJournal(); return; } },
  trprep: async (b, { e, a, n, i, p }) => { { const el = $('#trprep'), c = trModel();
    if (c.noIOS && IS_IOS) return toast('NLLB is too big for an iPhone or iPad. Choose IndicTrans2.', 5000);
    if (!trReady(c) && c.mb){ try { const est = await navigator.storage?.estimate?.(); if (est?.quota && est.quota - est.usage < c.mb * 1.25e6 && !confirm(`This needs about ${c.mb} MB, and this browser may not have that much room left. Try anyway?`)) return; } catch {} }
    try { await navigator.storage?.persist?.(); } catch {}   // ask the browser to keep the model (and the journal) when space runs low
    b.disabled = true; try { await trPipe(t => { if (el) el.textContent = t; }); toast('Translation model ready. It now works offline.'); } catch (err){ toast('Couldn\'t get the model: ' + String(err?.message || err).slice(0, 140), 6000); } $('#jtrcard') && ($('#jtrcard').innerHTML = trCard()); return; } },
  trremove: async (b, { e, a, n, i, p }) => { { const m = TR_MODELS.find(x => x.k === b.dataset.k); if (m && confirm(`Remove ${m.name} from this phone? Saved translations stay.`)){ await trRemove(m); $('#jtrcard').innerHTML = trCard(); toast('Removed'); } return; } },
});
onChange(async e => {
  if (e.target.dataset?.trmodel){ const k = e.target.dataset.trmodel; let prev = {}; try { prev = JSON.parse(store.get('fp_trmodel') || '{}') || {}; } catch {} store.set('fp_trmodel', JSON.stringify(k === 'custom' ? { ...prev, k } : { k })); S.trCardOpen = true; S.trPipe = null; S.trPipeKey = null; $('#jtrcard').innerHTML = trCard(); return true; }
});
onChange(async e => {
  if (['trc-id', 'trc-host', 'trc-src', 'trc-tgt'].includes(e.target.id)){ store.set('fp_trmodel', JSON.stringify({ k: 'custom', id: $('#trc-id').value.trim(), host: $('#trc-host').value.trim(), src: $('#trc-src').value.trim(), tgt: $('#trc-tgt').value.trim() })); S.trPipe = null; S.trPipeKey = null; return true; }
});

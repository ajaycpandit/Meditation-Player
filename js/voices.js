/* =================== VOICES FOR READING ALOUD (English, मराठी, हिन्दी) ===================
   Choose, per language, the voice the app reads aloud with everywhere: Gita, Yoga, Breathing, Meditation cues,
   Jap Mala and Affirmations. "Phone voice" is the built-in one; the others are downloaded once (Piper, or Kokoro for
   English) and speak on this phone, so nothing you read is sent anywhere. Settings → Voices. This device only:
   store 'fp_vx' = { en, mr, hi } (voice ids, '' = phone voice).
   How it works: every feature already builds a speech "utterance" and hands it to speakNow() (breathe.js). When a
   downloaded voice is chosen for that utterance's language, speakNow passes it here instead: the line is made once
   (kept in IndexedDB as 'vx_<voice>_<hash>'), then played, and the utterance's onend still fires, so sessions keep
   their timing. speechSynthesis.cancel() also stops it. If making the line fails, the phone voice says it instead. */
const VX_LANGS = [['en', 'English', 'Breathe in slowly, and let your shoulders soften.'], ['mr', 'मराठी', 'हळूहळू श्वास घ्या, आणि खांदे सैल सोडा.'], ['hi', 'हिन्दी', 'धीरे-धीरे साँस लीजिए, और कंधों को ढीला छोड़िए।']];
function vxPrefs(){ try { return JSON.parse(store.get('fp_vx') || '{}') || {}; } catch { return {}; } }
function vxSet(lang, id){ const o = vxPrefs(); o[lang] = id; store.set('fp_vx', JSON.stringify(o)); }
const vxReady = id => !!id && (window.SB_TTS_STUB || S.ttsHave?.has(id));
const vxChosen = lang => vxPrefs()[lang] || '';
const vxVoice = lang => { const id = vxChosen(lang); return vxReady(id) ? id : ''; };
const vxVoicesFor = lang => TTS_VOICES.filter(v => ttsLang(v[0]) === lang);
/* which language an utterance is in: the script decides between English and Devanagari; for Devanagari the voice or
   language the feature asked for decides Marathi or Hindi (Sanskrit is read with the Hindi voice, else the Marathi one) */
function vxLangOf(u){
  const t = u.text || '', hint = String(u.voice?.lang || u.lang || '').slice(0, 2).toLowerCase();
  if (!/[\u0900-\u097F]/.test(t)) return 'en';
  if (hint === 'mr') return vxVoice('mr') ? 'mr' : 'hi';
  return vxVoice('hi') ? 'hi' : 'mr';
}
/* called by speakNow: true when a downloaded voice takes the utterance */
function vxTake(u){
  if (!u?.text?.trim() || !Object.values(vxPrefs()).some(Boolean)) return false;
  const lang = vxLangOf(u), id = vxVoice(lang); if (!id) return false;
  vxPlay(u, id); return true;
}
const vxKey = (id, t) => 'vx_' + id + '_' + sbHash(t);
async function vxClip(id, text){
  const k = vxKey(id, text), mem = (S.vxMem ||= new Map()).get(k); if (mem) return mem;
  let blob = (await idbGet('meta', k).catch(() => null))?.blob;
  if (!blob){ const { x, sr } = await ttsSynth(id, text); blob = encodeWav({ getChannelData: () => x, sampleRate: sr }); idbPut('meta', k, { blob, at: Date.now() }).catch(() => {}); }
  const url = URL.createObjectURL(blob); S.vxMem.set(k, url); if (S.vxMem.size > 80){ const [k0, u0] = S.vxMem.entries().next().value; S.vxMem.delete(k0); URL.revokeObjectURL(u0); }
  return url;
}
async function vxPlay(u, id){
  vxStop(); const run = S.vxRun = (S.vxRun || 0) + 1, fire = f => { try { f?.({ type: 'end' }); } catch {} };
  S.vxCur = u;
  try {
    const url = await vxClip(id, u.text.trim()); if (run !== S.vxRun) return;
    const a = S.vxAud ||= new Audio(); a.src = url; a.volume = Math.max(0, Math.min(1, u.volume ?? 1));
    // the phone voices are set a little slow (0.8–0.9) to sound calm; these voices are already calm, so keep that relative
    a.playbackRate = Math.max(0.8, Math.min(1.15, (u.rate || 1) / 0.88)); try { a.preservesPitch = true; } catch {}
    a.onended = () => { if (run === S.vxRun){ S.vxCur = null; fire(u.onend); } };
    a.onerror = () => { if (run === S.vxRun){ S.vxCur = null; vxFallback(u); } };
    await a.play().catch(() => { if (run === S.vxRun){ S.vxCur = null; vxFallback(u); } });
  } catch (e){ if (run === S.vxRun){ S.vxCur = null; if (!S.vxWarned){ S.vxWarned = true; toast('The downloaded voice couldn\'t speak (' + e.message + '); using the phone voice', 5000); } vxFallback(u); } }
}
function vxFallback(u){ S.vxSkip = true; try { speakNow(u); } finally { S.vxSkip = false; } }
function vxStop(){ S.vxRun = (S.vxRun || 0) + 1; S.vxCur = null; try { S.vxAud?.pause(); } catch {} }
// every "stop talking" in the app goes through speechSynthesis.cancel(): make it stop these voices too
try { if ('speechSynthesis' in window && !speechSynthesis.__vx){ const c0 = speechSynthesis.cancel.bind(speechSynthesis); speechSynthesis.cancel = () => { S.spkGen = (S.spkGen || 0) + 1; vxStop(); c0(); }; speechSynthesis.__vx = true; speechSynthesis.__c0 = c0; } } catch {}
// iPhone/iPad only let a page play sound it was allowed to in a tap: let the shared player sound once, at the first tap
document.addEventListener('pointerdown', function vxUnlock(){ if (!Object.values(vxPrefs()).some(Boolean)) return; document.removeEventListener('pointerdown', vxUnlock, true);
  try { const a = S.vxAud ||= new Audio(); a.src = URL.createObjectURL(encodeWav({ getChannelData: () => new Float32Array(800), sampleRate: 8000 })); a.play().catch(() => {}); } catch {} }, true);

/* ---------- Settings → Voices ---------- */
function vxCardHTML(){
  if (!S.ttsHave){ S.ttsHave = new Set(); ttsScan(); }
  const dl = S.ttsDl, ph = l => { try { const v = brVoiceFor(l); return v && (l === 'en' || /^(mr|hi)/i.test(v.lang)) ? v.name : ''; } catch { return ''; } };
  const sect = ([lang, name]) => {
    const cur = vxChosen(lang), list = vxVoicesFor(lang).filter(v => lang !== 'en' || v[3] === 'k' || ['en_US-hfc_female-medium', 'en_US-ryan-medium', 'en_GB-alba-medium'].includes(v[0])), pv = ph(lang);
    const row = v => { const id = v[0], has = S.ttsHave.has(id), k = isKokoro(id), getting = dl && (dl.id === id || (k && isKokoro(dl.id)));
      return `<li><label class="sbcb"><input type="radio" name="vx${lang}" data-vxpick="${lang}" value="${id}" ${cur === id ? 'checked' : ''} ${has ? '' : 'disabled'}><span>${esc(v[1])}<span class="mute">${has ? 'on this device ✓' : k ? 'Kokoro · one download (about 90 MB) for all six' : `about ${lang === 'mr' ? 80 : 60} MB, once`}</span></span></label>
        ${getting ? `<span class="mute cxsmall">${dl.pct}%</span>` : has ? `<button class="btn sm" data-act="vxtry" data-k="${id}" data-l="${lang}">▶ Try</button><button class="btn sm" data-act="ttsrm" data-k="${id}" aria-label="Remove ${esc(v[1])}">✕</button>` : `<button class="btn sm" data-act="vxget" data-k="${id}" data-l="${lang}" ${dl ? 'disabled' : ''}>⬇ Get</button>`}</li>`; };
    return `<section class="vxsec"><h3>${name}</h3><ul class="ttslist">
      <li><label class="sbcb"><input type="radio" name="vx${lang}" data-vxpick="${lang}" value="" ${cur && S.ttsHave.has(cur) ? '' : 'checked'}><span>Phone voice<span class="mute">${pv ? esc(pv) : lang === 'en' ? 'built in' : `none for ${name} on this device${lang === 'mr' ? ' (a Hindi one is used if there is one)' : ''}`}</span></span></label>${pv || lang === 'en' ? `<button class="btn sm" data-act="vxtry" data-k="" data-l="${lang}">▶ Try</button>` : ''}</li>
      ${(() => { const ks = list.filter(v => v[3] === 'k'), kHave = ks.some(v => S.ttsHave.has(v[0])), kGet = dl && isKokoro(dl.id);
        const kRow = ks.length && !kHave ? `<li><span class="sbcb"><span>Kokoro voices · 6 more natural English voices<span class="mute">one download, about 90 MB, for all six</span></span></span>${kGet ? `<span class="mute cxsmall">${dl.pct}%</span>` : `<button class="btn sm" data-act="vxget" data-k="${ks[0][0]}" data-l="${lang}" ${dl ? 'disabled' : ''}>⬇ Get</button>`}</li>` : '';
        return list.filter(v => v[3] !== 'k').map(row).join('') + (kHave ? ks.map(row).join('') : kRow); })()}</ul></section>`; };
  return `<details class="card vxcard" id="vxcard" ${S.vxOpen ? 'open' : ''} data-vxcard><summary><b>🔊 Voices for reading aloud</b><span class="mute"> · ${VX_LANGS.map(([l, n]) => `${n}: ${vxVoice(l) ? 'downloaded' : 'phone'}`).join(' · ')}</span></summary>
    <p class="mute cxsmall">Used for the Gita, Yoga, Breathing, Meditation cues, Jap Mala and Affirmations. Downloaded voices speak on this device, so nothing you read is sent anywhere; each needs internet once, then works offline. Each new line takes a moment to make the first time, then it's kept.</p>
    ${VX_LANGS.map(sect).join('')}
    <p class="mute cxsmall">Sanskrit (Gita verses, mantras) is read with the Hindi voice if you have one, otherwise the Marathi one. The Subliminal maker has its own choice of voice.</p></details>`;
}
onAct({
  vxget: async b => { const id = b.dataset.k, lang = b.dataset.l; if (S.ttsDl) return; S.ttsDl = { id, pct: 0 }; render();
    try { await ttsDownload(id, (g, t) => { const p = t ? Math.round(100 * g / t) : 0; if (p !== S.ttsDl?.pct){ S.ttsDl.pct = p; const el = document.querySelector(`[data-vxcard] [data-act=vxget][data-k="${id}"]`); if (el) el.textContent = p + '%'; else render(); } });
      (isKokoro(id) ? KOKORO_IDS() : [id]).forEach(v => S.ttsHave.add(v)); if (!vxChosen(lang) || !S.ttsHave.has(vxChosen(lang))) vxSet(lang, id); toast(`${ttsName(id)} is ready, and set for ${VX_LANGS.find(x => x[0] === lang)[1]}`); }
    catch (e){ toast('Couldn\'t download the voice: ' + e.message, 6000); }
    finally { S.ttsDl = null; render(); } },
  vxtry: async b => { const id = b.dataset.k, lang = b.dataset.l, text = VX_LANGS.find(x => x[0] === lang)[2];
    try { speechSynthesis.cancel(); } catch {} vxStop(); speakUnlock?.();
    if (!id){ const u = new SpeechSynthesisUtterance(text), v = brVoiceFor(lang); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = lang + '-IN'; u.rate = 0.88; S.vxSkip = true; try { speakNow(u); } finally { S.vxSkip = false; } return; }
    const t0 = b.textContent; b.disabled = true; b.textContent = '…';
    try { const a = S.vxAud ||= new Audio(); a.src = await vxClip(id, text); a.playbackRate = 1; await a.play(); }
    catch (e){ toast('Couldn\'t speak: ' + e.message, 6000); }
    finally { b.disabled = false; b.textContent = t0; } },
  vxgo: async () => { S.vxOpen = true; S.tab = 'settings'; render(); setTimeout(() => document.getElementById('vxcard')?.scrollIntoView({ block: 'start' }), 60); },
});
onChange(async e => { const lang = e.target.dataset?.vxpick; if (!lang) return false; vxSet(lang, e.target.value); render(); return true; });
document.addEventListener('toggle', e => { if (e.target?.matches?.('[data-vxcard]')) S.vxOpen = e.target.open; }, true);

/* =================== GUIDED MEDITATIONS ===================
   Sound-led by default: a singing bowl marks each step, the step's words show on screen, and (chakra) a soft hum
   is tuned to each centre. Voice is optional: the phone voice slowed down, or the person's own recording per step
   (IndexedDB meta 'medrec_<med>_<step>'). Sessions log as 'breath:med-<key>' so they count in the Breathe streak. */
const MEDS = {
  anapana: { name: 'Ānāpānasati', sub: 'Mindfulness of breathing', icon: '🌬', lens: [10, 20, 30, 45], def: 20, hue: ['#2a6f78', '#9fd8cf'],
    note: 'You don\'t control the breath here; you only notice it. The glow on screen drifts slowly and is not a pace to follow.',
    steps: [
      { k: 'settle', t: 'Settling', g: 'Sit comfortably, spine upright, hands resting. Let the eyes close. Arrive here.', w: 1 },
      { k: 'know', t: 'Breathing in, breathing out', g: 'Notice the breath where it feels clearest, at the nostrils or the upper lip. Don\'t change it. Simply know: breathing in, breathing out. If the mind wanders, count breaths from one to ten, then begin again.', w: 2 },
      { k: 'long', t: 'Long and short', g: 'When a breath is long, know that it is long. When it is short, know that it is short.', w: 1.5 },
      { k: 'body', t: 'The whole body', g: 'Feel the whole body breathing, the gentle movement from head to toe.', w: 1.5 },
      { k: 'calm', t: 'Calming', g: 'With each out-breath, let the body soften: forehead, jaw, shoulders, belly.', w: 1.5 },
      { k: 'joy', t: 'Ease and gladness', g: 'Notice any ease or quiet gladness that comes with calm breathing. Let it be here.', w: 1 },
      { k: 'mind', t: 'The mind', g: 'Notice the state of the mind just as it is, busy or still, and let each breath steady it.', w: 1 },
      { k: 'letgo', t: 'Letting go', g: 'See each breath arise and pass away. Nothing to hold on to. Breathing in, breathing out, letting go.', w: 1.5 },
      { k: 'silence', t: 'Resting with the breath', g: 'Rest with the breath, without instructions. A bell will bring you back.', w: 3 },
      { k: 'close', t: 'Returning', g: 'Gently widen your attention to the room. Move the fingers. Open your eyes when you are ready.', fixed: 45 }
    ] },
  chakra: { name: 'Chakra meditation', sub: 'Seven centres, root to crown', icon: '🪷', lens: [10, 15, 21, 30], def: 15, hue: ['#3b2a6b', '#c9a6f2'],
    note: 'Each centre has its own bowl, colour and a soft hum. Silently repeat its bija sound if you like.',
    steps: [
      { k: 'settle', t: 'Settling', g: 'Sit tall and still. Take three slow breaths, longer on the out-breath. Let the body settle.', fixed: 60 },
      { k: 'root', t: 'Muladhara · Root', bija: 'LAM', where: 'base of the spine', col: '#e0444c', f: 130.81, g: 'Bring attention to the base of the spine. Feel the weight of the body held by the ground. Steady. Safe. Supported.', w: 1 },
      { k: 'sacral', t: 'Svadhisthana · Sacral', bija: 'VAM', where: 'below the navel', col: '#f08a24', f: 146.83, g: 'Let the breath flow down into the lower belly. Fluid, easy, open.', w: 1 },
      { k: 'solar', t: 'Manipura · Solar plexus', bija: 'RAM', where: 'above the navel', col: '#f2c230', f: 164.81, g: 'Feel a warm glow at the centre of the body. Confident. Clear. Enough.', w: 1 },
      { k: 'heart', t: 'Anahata · Heart', bija: 'YAM', where: 'centre of the chest', col: '#48b673', f: 174.61, g: 'Breathe into the space of the heart. Soft, kind and open, to yourself and to others.', w: 1 },
      { k: 'throat', t: 'Vishuddha · Throat', bija: 'HAM', where: 'the throat', col: '#3b95dc', f: 196.0, g: 'Relax the throat and the jaw. Let the breath pass freely. Honest, gentle, clear.', w: 1 },
      { k: 'brow', t: 'Ajna · Third eye', bija: 'OM', where: 'between the eyebrows', col: '#6a5be0', f: 220.0, g: 'Rest attention between the eyebrows. Quiet. Clear. Seeing.', w: 1 },
      { k: 'crown', t: 'Sahasrara · Crown', bija: 'silence', where: 'top of the head', col: '#b47be6', f: 246.94, g: 'Feel the top of the head open into space. Rest in silence, connected and complete.', w: 1.3 },
      { k: 'close', t: 'Returning', g: 'Let your attention travel slowly back down to the base of the spine. Feel the body, the breath, the room. Open your eyes when you are ready.', fixed: 60 }
    ] }
};
// Silent sitting: no guidance — a bowl to start, optional interval bells, three bowls to end
MEDS.silent = { name: 'Silent sitting', sub: 'A timer with bowls · no guidance', icon: '🪷', lens: [5, 10, 15, 20, 30, 45, 60], def: 20, hue: ['#3a3f7a', '#c9b8f0'],
  note: 'A bowl starts the sitting and three bowls end it. Interval bells ring softly in between, if you choose them. Counted in History like any session.',
  steps: [
    { k: 'settle', t: 'Settling', g: 'Sit comfortably, spine upright. Let the eyes close. Nothing to do — just sit.', fixed: 20 },
    { k: 'silence', t: 'Silence', g: 'Rest in awareness. If the mind wanders, notice it kindly and come back.' },
    { k: 'close', t: 'Returning', g: 'Slowly come back. Feel the body, the breath, the room. Open your eyes when you are ready.', fixed: 20 }
  ] };
const MED_HI = {
  silent: { name: 'मौन बैठक', sub: 'घंटियों के साथ टाइमर',
    settle: ['स्थिर होना', 'आराम से बैठिए, रीढ़ सीधी। आँखें बंद कीजिए। कुछ करना नहीं है — बस बैठिए।'],
    silence: ['मौन', 'सजगता में विश्राम कीजिए। मन भटके तो प्यार से देखिए और वापस आ जाइए।'],
    close: ['वापस लौटना', 'धीरे-धीरे वापस आइए। शरीर, सांस और कमरे को महसूस कीजिए। जब तैयार हों, आँखें खोलिए।'] },
  anapana: { name: 'आनापानसति', sub: 'सांस की सजगता',
    settle: ['स्थिर होना', 'आराम से बैठिए, रीढ़ सीधी, हाथ ढीले। धीरे से आँखें बंद कीजिए। यहीं, इसी क्षण में आ जाइए।'],
    know: ['आती-जाती सांस', 'सांस को वहाँ महसूस कीजिए जहाँ वह सबसे साफ़ लगे, नासिका पर या ऊपरी होंठ पर। उसे बदलिए मत। बस जानिए: सांस अंदर आ रही है, सांस बाहर जा रही है। मन भटके तो एक से दस तक सांसें गिनिए, फिर से शुरू कीजिए।'],
    long: ['लंबी और छोटी सांस', 'जब सांस लंबी हो, जानिए कि वह लंबी है। जब छोटी हो, जानिए कि वह छोटी है।'],
    body: ['पूरा शरीर', 'पूरे शरीर को सांस लेते हुए महसूस कीजिए, सिर से पैर तक की हल्की हलचल।'],
    calm: ['शांत होना', 'हर बाहर जाती सांस के साथ शरीर को ढीला छोड़िए: माथा, जबड़ा, कंधे, पेट।'],
    joy: ['सहजता और प्रसन्नता', 'शांत सांस के साथ आने वाली सहजता या हल्की प्रसन्नता को महसूस कीजिए। उसे यहीं रहने दीजिए।'],
    mind: ['मन', 'मन की अवस्था को जैसी है वैसी ही देखिए, व्यस्त या शांत, और हर सांस से उसे स्थिर होने दीजिए।'],
    letgo: ['छोड़ देना', 'हर सांस को उठते और जाते हुए देखिए। पकड़ने को कुछ नहीं। सांस अंदर, सांस बाहर, सब छोड़ते हुए।'],
    silence: ['सांस के साथ विश्राम', 'बिना किसी निर्देश के, सांस के साथ विश्राम कीजिए। घंटी आपको वापस ले आएगी।'],
    close: ['वापस लौटना', 'धीरे-धीरे ध्यान को कमरे तक फैलाइए। उंगलियाँ हिलाइए। जब तैयार हों, आँखें खोलिए।'] }
};
const medLang = key => MED_HI[key] && medOpt('lang_' + key, 'en') === 'hi' ? 'hi' : 'en';
const medStepText = (key, st) => { const h = medLang(key) === 'hi' && MED_HI[key][st.k]; return h ? { t: h[0], g: h[1] } : { t: st.t, g: st.g }; };
const medOpt = (k, def) => store.get(`fp_med${k}_${S.profileId}`) ?? def;
const medSetOpt = (k, v) => store.set(`fp_med${k}_${S.profileId}`, String(v));
function medPlan(key, mins){
  if (key === 'silent'){   // settle · silence split by the interval bell · close
    const [a, , c] = MEDS.silent.steps, body = Math.max(30, mins * 60 - a.fixed - c.fixed), ivl = Number(medOpt('ivl_silent', '0')) * 60;
    // bells exactly every interval; whatever is left over goes into the last stretch (merged if under 30 s)
    const parts = []; if (ivl){ let left = body; while (left > 0){ parts.push(Math.min(ivl, left)); left -= ivl; } if (parts.length > 1 && parts.at(-1) < 30) parts[parts.length - 2] += parts.pop(); } else parts.push(body);
    return [{ ...a, secs: a.fixed }, ...parts.map((secs, i) => ({ ...MEDS.silent.steps[1], secs: Math.round(secs), ivl: i > 0 })), { ...c, secs: c.fixed }];
  }
  const M = MEDS[key], total = mins * 60, fixed = M.steps.reduce((a, x) => a + (x.fixed || 0), 0), w = M.steps.reduce((a, x) => a + (x.w || 0), 0);
  return M.steps.map(x => ({ ...x, secs: Math.round(x.fixed || Math.max(30, (total - fixed) * x.w / w)) }));
}
S.medRecs = new Set();
const medTrack = key => { const n = medOpt('track_' + key, ''); const it = n && itemByNum(isNaN(n) ? n : Number(n)); return it && (it.type === 'local' || !it.missing) ? it : null; };
const medTrackRefs = () => Object.keys(MEDS).map(medTrack).filter(Boolean).map(refOf);
/* a real bowl recording (optional) replaces the synthesized bowl; kept in IndexedDB meta 'medbowl' */
async function medBowlLoad(){ if (S.medBowlTried) return; S.medBowlTried = true; try { const r = await idbGet('meta', 'medbowl'); if (!r?.blob) return; const a = ac(); if (!a) return; const raw = await r.blob.arrayBuffer(); S.medBowlBuf = await new Promise((res, rej) => { const pr = a.decodeAudioData(raw, res, rej); if (pr?.then) pr.then(res, rej); }); S.medBowlName = r.name || 'your recording'; } catch { S.medBowlBuf = null; } }
async function medRecScan(){ try { const keys = await idbReq('meta', 'readonly', o => o.getAllKeys()); S.medRecs = new Set(keys.map(String).filter(k => k.startsWith('medrec_')).map(k => k.slice(7))); } catch {} }
function viewMeds(p){
  if (!S.medScanned){ S.medScanned = true; medRecScan().then(() => { if (S.medRecs.size && S.tab === 'breathe') render(); }); }
  medBowlLoad();
  const items = [...(S.cfg?.items || []), ...(S.dev || [])].filter(it => (it.type === 'local' || !it.missing) && it.num != null).sort((a, b) => String(a.num).localeCompare(String(b.num), undefined, { numeric: true }));
  const card = key => { const M = MEDS[key], mins = Number(medOpt('len_' + key, M.def)), voice = medOpt('voice_' + key, 'off'), recN = M.steps.filter(x => S.medRecs.has(key + '_' + x.k)).length, tr = medTrack(key);
    return `<div class="medcard" style="--m1:${M.hue[0]};--m2:${M.hue[1]}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b class="medt">${M.icon} ${M.name}</b><div class="mute" style="font-size:.85rem">${M.sub}</div></div><button class="btn pri" data-act="medstart" data-k="${key}">▶ Begin</button></div>
      ${tr ? `<p class="medtrack">▶ Plays <b>${esc(numLabel(tr.num))} · ${esc(tr.title)}</b> from your library</p>` : `<div class="medlens" role="group" aria-label="Length">${M.lens.map(n => `<button data-act="medlen" data-k="${key}" data-n="${n}" aria-pressed="${n === mins}">${n} min</button>`).join('')}</div>`}
      <details class="medset" ${S.medOpen === key ? 'open' : ''}><summary data-act="medsettog" data-k="${key}">${tr ? 'Settings' : 'Voice: '}${tr ? '' : voice === 'off' ? 'bells and words on screen' : voice === 'phone' ? 'phone voice, slow and soft' : `your own voice (${recN} of ${M.steps.length} steps recorded)`}</summary>
        <label class="medsel">Session<select data-medtrack="${key}"><option value="">Built-in: bowls and words (${M.lens[0]}–${M.lens.at(-1)} min)</option>${items.map(it => `<option value="${esc(String(it.num))}" ${tr && String(tr.num) === String(it.num) ? 'selected' : ''}>Recording: ${esc(numLabel(it.num))} · ${esc(it.title)}</option>`).join('')}</select></label>
        <p class="mute" style="font-size:.8rem;margin:.25rem 0 .6rem">Add a guided recording (for example a downloaded Ānāpānasati session, or a YouTube video added in Library) to your Drive folder, the device or Library, then pick it here. It counts toward your breathing streak.</p>
        ${tr ? `<label class="cb medrecopt"><input type="checkbox" data-medopt="recscreen_${key}" ${medOpt('recscreen_' + key, '1') === '1' ? 'checked' : ''}> Show the meditation screen while it plays</label>
          <label class="cb medrecopt"><input type="checkbox" data-medopt="recbowl_${key}" ${medOpt('recbowl_' + key, '1') === '1' ? 'checked' : ''}> A bowl at the start and the end</label>
        <label style="display:flex;flex-direction:column;gap:.25rem;font-size:.85rem;color:var(--mute);margin-top:.3rem">Background<select id="medbg_${key}" data-medbg="${key}">${[{ k: '', name: 'Silence (bowls only)' }, ...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${medOpt('bg_' + key, '') === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
          <p class="mute" style="font-size:.8rem;margin:.4rem 0 0">${tr.type === 'youtube' ? 'A YouTube recording shows as a small window in the corner: YouTube requires its video to stay visible. It needs internet, and the screen has to stay on.' : 'The recording plays under the meditation screen, offline too if it\'s saved on this phone.'}</p>` : ''}
        ${!tr && MED_HI[key] ? `<div class="medlang" role="group" aria-label="Language">${[['en', 'English'], ['hi', 'हिन्दी']].map(([k, l]) => `<button data-act="medlang" data-k="${key}" data-l="${k}" aria-pressed="${medLang(key) === k}">${l}</button>`).join('')}<span class="mute">words on screen and the phone voice</span></div>` : ''}
        ${tr ? '' : `<div class="medvoice" role="radiogroup" aria-label="Voice">${[['off', 'Bells and words on screen', 'Quietest. A bowl rings at each step; read the words if you like.'], ['phone', 'Phone voice, slow and soft', 'Reads each step aloud. Still sounds synthetic.'], ['own', 'Your own voice', 'Record each step once; it plays back at that step.']].map(([k, l, d]) => `<label class="${voice === k ? 'on' : ''}"><input type="radio" name="medvoice_${key}" data-medvoice="${key}" value="${k}" ${voice === k ? 'checked' : ''}><b>${l}</b><span>${d}</span></label>`).join('')}</div>
        ${voice === 'own' ? `<ul class="list medrecs">${M.steps.map(x => { const id = key + '_' + x.k, has = S.medRecs.has(id), rec = S.medRecording?.id === id;
          return `<li><span class="t"><b>${esc(x.t)}</b><span class="mute">${esc(x.g.slice(0, 70))}${x.g.length > 70 ? '…' : ''}</span></span>${rec ? `<span class="recdot" aria-hidden="true"></span><button class="btn sm pri" data-act="medrecstop">■ Save</button>` : `${has ? `<button class="btn sm" data-act="medrecplay" data-id="${id}" aria-label="Listen">▶</button><button class="btn sm" data-act="medrecsave" data-id="${id}" aria-label="Save as an audio file" title="Save as an audio file">⬇</button>` : ''}<button class="btn sm ${has ? '' : 'pri'}" data-act="medrecstart" data-id="${id}">🎙 ${has ? 'Redo' : 'Record'}</button>${has ? `<button class="btn sm danger" data-act="medrecdel" data-id="${id}" aria-label="Delete">✕</button>` : ''}`}</li>`; }).join('')}</ul>
          <p class="mute" style="font-size:.82rem;margin:.4rem 0 0">Read each step slowly in your own words if you like. Steps you haven't recorded just ring the bowl. Saved on this device.</p>${recN ? voiceDepthUI() : ''}` : ''}
        ${key === 'chakra' ? `<label class="cb" style="margin-top:.5rem"><input type="checkbox" id="medhum" ${medOpt('hum', '1') === '1' ? 'checked' : ''}> Soft hum tuned to each chakra</label>
          <label class="medsel" style="margin-top:.5rem">Bija chant (LAM, VAM, RAM…) every few breaths<select id="medbija">${[['synth', 'Soft chanting voice (made in the app)'], ['own', 'Your own recordings'], ['off', 'Off']].map(([k, l]) => `<option value="${k}" ${medOpt('bija', 'synth') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
          ${medOpt('bija', 'synth') === 'own' ? `<ul class="list medrecs">${M.steps.filter(x => x.bija && x.bija !== 'silence').map(x => { const id = 'bija_' + x.k, has = S.medRecs.has(id), rec = S.medRecording?.id === id;
            return `<li><span class="t"><b>${x.bija} ${CHAKRA_ART[x.k].deva}</b><span class="mute">${esc(x.t)}</span></span>${rec ? `<span class="recdot" aria-hidden="true"></span><button class="btn sm pri" data-act="medrecstop">■ Save</button>` : `${has ? `<button class="btn sm" data-act="medrecplay" data-id="${id}" aria-label="Listen">▶</button><button class="btn sm" data-act="medrecsave" data-id="${id}" aria-label="Save as an audio file" title="Save as an audio file">⬇</button>` : ''}<button class="btn sm ${has ? '' : 'pri'}" data-act="medrecstart" data-id="${id}">🎙 ${has ? 'Redo' : 'Record'}</button>${has ? `<button class="btn sm danger" data-act="medrecdel" data-id="${id}" aria-label="Delete">✕</button>` : ''}`}</li>`; }).join('')}</ul>
            <p class="mute" style="font-size:.8rem;margin:.3rem 0 0">Chant each sound once, long and low: "laaammm". Ones you haven't recorded use the app's voice.</p>${voiceDepthUI()}` : ''}` : ''}
        <label class="medsel" style="margin-top:.6rem">Bowl sound<select id="medbowlnet"><option value="">${S.medBowlBuf ? 'Your recording: ' + esc(S.medBowlName) : 'Built-in (works offline)'}</option>${NETSOUNDS.filter(x => x.cat === 'bowl').map(x => `<option value="${x.k}" ${store.get('fp_medbowlnet') === x.k ? 'selected' : ''}>🌐 ${x.name} (online)</option>`).join('')}</select></label>
        <div class="medbowl"><span class="mute" style="font-size:.8rem">Or your own bowl file:</span><button class="btn sm" data-act="medbowlpick">${S.medBowlBuf ? 'Change' : 'Use a recording…'}</button>${S.medBowlBuf ? '<button class="btn sm" data-act="medbowltest">▶</button><button class="btn sm danger" data-act="medbowldel">Built-in</button>' : ''}<input type="file" accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.oga,.opus,.flac,.caf,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav" id="medbowlfile" hidden></div>
        <label style="display:flex;flex-direction:column;gap:.25rem;font-size:.85rem;color:var(--mute);margin-top:.5rem">Background<select id="medbg_${key}" data-medbg="${key}">${[{ k: '', name: 'Silence (bowls only)' }, ...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${medOpt('bg_' + key, '') === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}</select></label>
        <p class="mute" style="font-size:.82rem;margin:.5rem 0 0">${M.note}</p>`}</details></div>`; };
  const silent = () => { const M = MEDS.silent, mins = Number(medOpt('len_silent', M.def)), ivl = medOpt('ivl_silent', '0');
    return `<div class="medcard" style="--m1:${M.hue[0]};--m2:${M.hue[1]}"><div class="row" style="justify-content:space-between;align-items:flex-start"><div><b class="medt">${M.icon} ${M.name}</b><div class="mute" style="font-size:.85rem">${M.sub}</div></div><button class="btn pri" data-act="medstart" data-k="silent">▶ Begin</button></div>
      <div class="medlens" role="group" aria-label="Length">${M.lens.map(n => `<button data-act="medlen" data-k="silent" data-n="${n}" aria-pressed="${n === mins}">${n} min</button>`).join('')}</div>
      <label class="medsel" style="margin-top:.5rem">Interval bell<select id="medivl">${[['0', 'None — only at the start and end'], ['1', 'Every minute'], ['2', 'Every 2 minutes'], ['5', 'Every 5 minutes'], ['10', 'Every 10 minutes'], ['15', 'Every 15 minutes']].map(([v, l]) => `<option value="${v}" ${v === ivl ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <details class="medset" ${S.medOpen === 'silent' ? 'open' : ''}><summary data-act="medsettog" data-k="silent">Bowl and background</summary>
        <label class="medsel" style="margin-top:.4rem">Bowl sound<select id="medbowlnet2"><option value="">${S.medBowlBuf ? 'Your recording: ' + esc(S.medBowlName) : 'Built-in (works offline)'}</option>${NETSOUNDS.filter(x => x.cat === 'bowl').map(x => `<option value="${x.k}" ${store.get('fp_medbowlnet') === x.k ? 'selected' : ''}>${esc(x.name)} (online)</option>`).join('')}</select></label>
        <label style="display:flex;flex-direction:column;gap:.25rem;font-size:.85rem;color:var(--mute);margin-top:.5rem">Background<select data-medbg="silent">${[{ k: '', name: 'Silence (bowls only)' }, ...SOUNDS].map(x => `<option value="${x.k}" ${medOpt('bg_silent', '') === x.k ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>
        <p class="mute" style="font-size:.82rem;margin:.5rem 0 0">${M.note}</p></details></div>`; };
  return `<div class="card"><h2>Meditations</h2>${silent()}${card('anapana')}${card('chakra')}</div>`;
}
/* ---------- chakra lotus: petals, inner shape and bija letter, drawn as SVG ---------- */
const CHAKRA_ART = {
  root: { petals: 4, shape: 'square', deva: 'लं' }, sacral: { petals: 6, shape: 'moon', deva: 'वं' }, solar: { petals: 10, shape: 'tri', deva: 'रं' },
  heart: { petals: 12, shape: 'star', deva: 'यं' }, throat: { petals: 16, shape: 'circle', deva: 'हं' }, brow: { petals: 2, shape: 'eye', deva: 'ॐ' }, crown: { petals: 0, shape: 'crown', deva: '' }
};
function petalRing(n, r0, len, wid, cls, rot = 0){
  let h = ''; for (let i = 0; i < n; i++){ const a = rot + i * 360 / n;
    h += `<path class="${cls}" transform="rotate(${a.toFixed(2)} 150 150)" d="M150 ${150 - r0} C ${150 - wid} ${150 - r0 - len * 0.35}, ${150 - wid * 0.55} ${150 - r0 - len * 0.85}, 150 ${150 - r0 - len} C ${150 + wid * 0.55} ${150 - r0 - len * 0.85}, ${150 + wid} ${150 - r0 - len * 0.35}, 150 ${150 - r0} Z"/>`; }
  return h;
}
function chakraSVG(k, col){
  const A = CHAKRA_ART[k]; let petals = '', inner = '';
  if (k === 'crown') petals = petalRing(48, 52, 62, 9, 'pt p3', 3.75) + petalRing(32, 48, 52, 12, 'pt p2', 5.6) + petalRing(16, 44, 40, 15, 'pt p1');
  else if (k === 'brow') petals = `<path class="pt p1" d="M95 150 C 40 110, 10 130, 8 150 C 10 170, 40 190, 95 150 Z"/><path class="pt p1" d="M205 150 C 260 110, 290 130, 292 150 C 290 170, 260 190, 205 150 Z"/>`;
  else petals = petalRing(A.petals * 2, 58, 34, 22 * 4 / Math.max(4, A.petals), 'pt p2', 180 / A.petals / 2) + petalRing(A.petals, 56, 70, 34 * 4 / Math.max(4, A.petals) + 8, 'pt p1');
  const tri = (r, up) => { const pts = [0, 120, 240].map(a => { const t = (a + (up ? -90 : 90)) * Math.PI / 180; return `${(150 + r * Math.cos(t)).toFixed(1)},${(150 + r * Math.sin(t)).toFixed(1)}`; }); return `<polygon class="geo" points="${pts.join(' ')}"/>`; };
  if (A.shape === 'square') inner = '<rect class="geo" x="108" y="108" width="84" height="84"/>';
  if (A.shape === 'moon') inner = '<path class="geo" d="M108 128 A 46 46 0 0 0 192 128 A 40 34 0 0 1 108 128 Z"/>';
  if (A.shape === 'tri') inner = tri(50, false);
  if (A.shape === 'star') inner = tri(50, true) + tri(50, false);
  if (A.shape === 'circle') inner = tri(54, false) + '<circle class="geo" cx="150" cy="158" r="20"/>';
  if (A.shape === 'eye') inner = '<circle class="geo" cx="150" cy="150" r="40"/>';
  if (A.shape === 'crown') inner = '<circle class="geo" cx="150" cy="150" r="30"/>';
  return `<svg class="lotus" viewBox="0 0 300 300" style="color:${col}" aria-hidden="true">
    <defs><radialGradient id="lg-${k}"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="currentColor" stop-opacity=".9"/><stop offset=".7" stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
    <circle class="aura" cx="150" cy="150" r="148" fill="url(#lg-${k})"/>
    <g class="ring r2">${petals}</g>
    <circle class="disc" cx="150" cy="150" r="${k === 'brow' ? 52 : 58}"/>
    <g class="inner">${inner}</g>
    ${A.deva ? `<text class="bijaltr" x="150" y="150" text-anchor="middle" dominant-baseline="central">${A.deva}</text>` : '<circle class="dot" cx="150" cy="150" r="7"/>'}
  </svg>`;
}
function chakraScene(md, st){
  const box = $('#mds-fig'); if (!box) return;
  const ks = md.M.steps.filter(x => x.col), idx = ks.findIndex(x => x.k === st.k);
  const spine = `<div class="spine" aria-hidden="true">${ks.slice().reverse().map(x => { const i = ks.indexOf(x); return `<i style="--c:${x.col}" class="${i === idx ? 'on' : i < idx || st.k === 'close' ? 'past' : ''}"></i>`; }).join('')}</div>`;
  const motes = st.col ? `<div class="motes" aria-hidden="true">${[...Array(14)].map((_, i) => `<i style="--x:${(8 + (i * 37) % 84)}%;--d:${(i * 0.9) % 9}s;--s:${7 + (i * 3) % 6}s"></i>`).join('')}</div>` : '';
  const art = st.col ? chakraSVG(st.k, st.col) : md.figSVG;
  const old = box.querySelector('.scene'); const sc = document.createElement('div'); sc.className = 'scene in'; sc.innerHTML = motes + art + spine;
  if (old){ old.classList.add('out'); setTimeout(() => old.remove(), 1600); }
  box.appendChild(sc);
}
/* ---------- bija chant: a soft synthesized voice (formant synthesis), or your own recordings ---------- */
const BIJA_SND = { root: 'l', sacral: 'v', solar: 'r', heart: 'y', throat: 'h', brow: 'o' };
let bijaVerb = null;
function bijaReverb(a){
  if (bijaVerb && bijaVerb.context === a) return bijaVerb;
  const len = a.sampleRate * 3.2, ir = a.createBuffer(2, len, a.sampleRate);
  for (let c = 0; c < 2; c++){ const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6) * 0.5; }
  const cv = a.createConvolver(); cv.buffer = ir; const wet = a.createGain(); wet.gain.value = 0.55; cv.connect(wet); wet.connect(a.destination); bijaVerb = cv; bijaVerb.context2 = a; return cv;
}
function bijaSynth(k, f0, vol = 0.11){
  const a = ac(); if (!a) return; const t = a.currentTime + 0.05, c = BIJA_SND[k] || 'l', dur = 3.6;
  const out = a.createGain(); out.gain.value = 0; out.connect(a.destination); out.connect(bijaReverb(a));
  // voice source: two slightly detuned saws + a sub-octave for depth, with gentle vibrato
  const vib = a.createOscillator(), vg = a.createGain(); vib.frequency.value = 4.6; vg.gain.value = f0 * 0.006; vib.connect(vg);
  const src = a.createGain(); src.gain.value = 7;   // narrow formant filters keep only a little of the source
  [[1, 'sawtooth', 0.5], [1.004, 'sawtooth', 0.4], [0.5, 'triangle', 0.35]].forEach(([m, ty, v]) => { const o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.value = f0 * m; vg.connect(o.frequency); g.gain.value = v; o.connect(g); g.connect(src); o.start(t); o.stop(t + dur + 0.2); });
  vib.start(t); vib.stop(t + dur + 0.2);
  // breath noise for h / v onsets
  if (c === 'h' || c === 'v'){ const n = a.createBufferSource(), nb = a.createBuffer(1, a.sampleRate * 0.4, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const nf = a.createBiquadFilter(), ng = a.createGain(); nf.type = 'bandpass'; nf.frequency.value = c === 'h' ? 1500 : 3500; nf.Q.value = 0.8; ng.gain.setValueAtTime(c === 'h' ? 0.35 : 0.12, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.3); n.buffer = nb; n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); }
  // formants: consonant → "a" (or "o" for OM) → "m"
  const vow = c === 'o' ? [500, 860, 2450] : [720, 1100, 2500], nas = [260, 1000, 2300];
  const onset = { l: [380, 1250, 2700], v: [320, 1450, 2400], r: [420, 1300, 1700], y: [300, 2100, 2900], h: vow, o: vow }[c];
  const tOn = t + (c === 'h' ? 0.18 : 0.08), tV = tOn + 0.18, tM = t + 1.7, tEnd = t + dur;
  [0, 1, 2].forEach(i => { const bp = a.createBiquadFilter(), g = a.createGain(); bp.type = 'bandpass'; bp.Q.value = [6, 9, 12][i];
    bp.frequency.setValueAtTime(onset[i], t); bp.frequency.linearRampToValueAtTime(vow[i], tV); bp.frequency.setValueAtTime(vow[i], tM - 0.25); bp.frequency.linearRampToValueAtTime(nas[i], tM + 0.15);
    const gv = [1, 0.6, 0.22][i]; g.gain.setValueAtTime(gv * (c === 'l' || c === 'y' ? 0.6 : 0.8), t); g.gain.linearRampToValueAtTime(gv, tV); g.gain.setValueAtTime(gv, tM - 0.2); g.gain.linearRampToValueAtTime(i === 0 ? gv * 1.2 : gv * 0.12, tM + 0.2);
    src.connect(bp); bp.connect(g); g.connect(out); });
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(vol, tOn + 0.12); out.gain.setValueAtTime(vol, tM); out.gain.linearRampToValueAtTime(vol * 0.85, tM + 0.4); out.gain.linearRampToValueAtTime(0, tEnd);
}
async function bijaChant(md, st){
  if (!st.bija || st.bija === 'silence') return;
  const fig = $('#mds-fig .lotus'); if (fig){ fig.classList.remove('chant'); void fig.getBoundingClientRect(); fig.classList.add('chant'); }
  const mode = medOpt('bija', 'synth');
  if (mode === 'own' && S.medRecs.has('bija_' + st.k)){ const r = await idbGet('meta', 'medrec_bija_' + st.k).catch(() => null); if (r?.blob && S.md === md){ const a = S.bijaAudio ||= new Audio(); a.src = await voiceUrl('bija_' + st.k + '_' + (r.at || 0), r.blob, 2.4); a.play().catch(() => {}); return; } }
  bijaSynth(st.k, st.f * 0.75);
}
function bijaSchedule(md, st){
  clearTimeout(S.bijaT); clearInterval(S.bijaI); if (medOpt('bija', 'synth') === 'off' || !st.bija || st.bija === 'silence') return;
  const first = md.voice === 'off' ? 3200 : 9000;
  S.bijaT = setTimeout(() => { if (S.md !== md) return; if (!md.paused) bijaChant(md, st); S.bijaI = setInterval(() => { if (S.md === md && !md.paused && md.plan[md.i] === st) bijaChant(md, st); }, 9000); }, first);
}
/* ---------- sounds: singing bowl and hum ---------- */
function bowl(freq = 220, vol = 0.22, dur = 9){
  const onb = netDef(store.get('fp_medbowlnet') || ''); if (onb && navigator.onLine !== false){ const el = netAudio(onb, new Audio()); el.preservesPitch = false; el.webkitPreservesPitch = false; el.playbackRate = Math.max(0.6, Math.min(1.6, Math.sqrt(freq / 330))); el.volume = Math.min(1, vol * 3.5); el.play().catch(() => {}); return; }
  const a = ac(); if (!a) return;
  if (S.medBowlBuf){ const s = a.createBufferSource(), g = a.createGain(); s.buffer = S.medBowlBuf; s.playbackRate.value = Math.max(0.6, Math.min(1.6, Math.sqrt(freq / 330))); g.gain.value = vol * 3.2; s.connect(g); g.connect(a.destination); s.start(); return; } const t = a.currentTime, out = a.createGain(); out.gain.value = vol; out.connect(a.destination);
  [[1, 1, 0], [1.003, 0.6, 0], [2.76, 0.45, 0.6], [2.765, 0.3, 0], [5.4, 0.18, 0], [8.93, 0.07, 0]].forEach(([m, v]) => {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.value = freq * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0006, t + dur * (m > 3 ? 0.45 : 1));
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.1); });
  const n = a.createBufferSource(), nb = a.createBuffer(1, a.sampleRate * 0.03, a.sampleRate), d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
  const nf = a.createBiquadFilter(), ng = a.createGain(); nf.type = 'bandpass'; nf.frequency.value = freq * 4; ng.gain.value = 0.25; n.buffer = nb; n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t);
}
function humStart(freq){
  const a = ac(); if (!a) return; humStop(3);
  const t = a.currentTime, out = a.createGain(), lp = a.createBiquadFilter(), f1 = a.createBiquadFilter(), lfo = a.createOscillator(), lg = a.createGain();
  lp.type = 'lowpass'; lp.frequency.value = 900; f1.type = 'peaking'; f1.frequency.value = 500; f1.gain.value = 6; f1.Q.value = 2;
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.05, t + 4);
  lfo.frequency.value = 0.09; lg.gain.value = 0.018; lfo.connect(lg); lg.connect(out.gain); lfo.start(t);
  const oscs = [[1, 'sawtooth', 0.35], [1.0025, 'sawtooth', 0.3], [0.5, 'sine', 0.6], [2, 'sine', 0.12]].map(([m, ty, v]) => { const o = a.createOscillator(), g = a.createGain(); o.type = ty; o.frequency.value = freq * m; g.gain.value = v; o.connect(g); g.connect(f1); o.start(t); return o; });
  f1.connect(lp); lp.connect(out); out.connect(a.destination);
  S.hum = { out, oscs: [...oscs, lfo] };
}
function humStop(fade = 2){ const h = S.hum; if (!h) return; S.hum = null; const a = ac(); const t = a.currentTime; try { h.out.gain.cancelScheduledValues(t); h.out.gain.setValueAtTime(h.out.gain.value, t); h.out.gain.linearRampToValueAtTime(0, t + fade); h.oscs.forEach(o => o.stop(t + fade + 0.1)); } catch {} }
/* ---------- the session ---------- */
async function medStart(key){
  focusStart('meditate');
  const tr = medTrack(key);
  if (tr){ if (medOpt('recscreen_' + key, '1') === '1') return medStartRec(key, tr); playQueue([tr.num], MEDS[key].name); return; }   // a guided recording: the meditation screen over it, or the normal player
  const M = MEDS[key], mins = Number(medOpt('len_' + key, M.def)), voice = medOpt('voice_' + key, 'off');
  ac(); if (voice === 'phone') speakUnlock();
  const plan = medPlan(key, mins), audio = S.medAudio ||= new Audio();
  if (voice === 'own'){ audio.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAESsAACJWAAACABAAZGF0YQAAAAA='; audio.play().catch(() => {}); }   // unlock playback inside the tap
  S.md = { key, M, plan, i: -1, t0: Date.now(), stepT0: 0, paused: false, pausedAt: 0, voice, done: false };
  const o = $('#mds'); o.hidden = false; o.dataset.k = key; o.style.setProperty('--m1', M.hue[0]); o.style.setProperty('--m2', M.hue[1]); document.body.style.overflow = 'hidden';
  $('#mds-done').hidden = true; $('.mds-main').hidden = false; $('#mds-title').textContent = medLang(key) === 'hi' ? MED_HI[key].name : M.name; $('#mds-pause').textContent = '⏸';
  const fig = key === 'chakra' ? `<svg class="seated" viewBox="0 0 200 260" aria-hidden="true"><defs><radialGradient id="mdsg"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="currentColor" stop-opacity=".85"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>
      <path class="body" d="M100 18a24 24 0 1 1 0 48a24 24 0 1 1 0-48zM100 70c-26 0-40 14-44 40l-6 52c-24 8-40 20-40 34c0 18 40 24 90 24s90-6 90-24c0-14-16-26-40-34l-6-52c-4-26-18-40-44-40z"/>
      ${M.steps.filter(x => x.col).map((x, i) => `<g class="ck" data-k="${x.k}" style="color:${x.col}"><circle cx="100" cy="${[196, 178, 158, 132, 100, 46, 16][i]}" r="22" fill="url(#mdsg)" class="halo"/><circle cx="100" cy="${[196, 178, 158, 132, 100, 46, 16][i]}" r="5.5" fill="currentColor"/></g>`).join('')}</svg>`
    : '<div class="orb" aria-hidden="true"></div>';
  $('#mds-fig').innerHTML = key === 'chakra' ? '' : fig;
  S.md.figSVG = fig; if (key === 'chakra') chakraScene(S.md, M.steps[0]);
  wakeOn(); const bg = medOpt('bg_' + key, ''); if (bg && !S.music) startMusic(bg, true);
  bowl(196, 0.24); setTimeout(() => bowl(196, 0.18), 2600); setTimeout(() => { if (S.md?.key === key) medNext(); }, 4200);
  S.mdT = setInterval(medTick, 250);
}
/* a recording from the library guides the session: it plays in the normal player (YouTube as a small corner window, as
   YouTube requires), the meditation screen shows the breathing orb, the time left and your background music */
function medStartRec(key, tr){
  const M = MEDS[key];
  playQueue([tr.num], M.name);   // first, while we're still inside the tap
  ac();
  S.md = { key, M, plan: [], i: 0, t0: Date.now(), stepT0: Date.now(), paused: false, voice: 'off', done: false, rec: tr, recRef: refOf(tr) };
  const o = $('#mds'); o.hidden = false; o.dataset.k = key; o.style.setProperty('--m1', M.hue[0]); o.style.setProperty('--m2', M.hue[1]); document.body.style.overflow = 'hidden';
  $('#mds-done').hidden = true; $('.mds-main').hidden = false; $('#mds-title').textContent = medLang(key) === 'hi' ? MED_HI[key].name : M.name; $('#mds-pause').textContent = '⏸'; $('#mds-left').textContent = '';
  $('#mds-fig').innerHTML = '<div class="orb" aria-hidden="true"></div>';
  $('#mds-st').textContent = tr.title; $('#mds-bija').textContent = '';
  $('#mds-g').textContent = medLang(key) === 'hi' ? 'साँस पर ध्यान रखें। रिकॉर्डिंग आपका मार्गदर्शन करेगी।' : 'Rest your attention on the breath. The recording guides you.';
  $('#mds-dots').innerHTML = '';
  document.body.classList.toggle('mds-yt', tr.type === 'youtube');
  wakeOn(); const bg = medOpt('bg_' + key, ''); if (bg && !S.music) startMusic(bg, true);
  if (medOpt('recbowl_' + key, '1') === '1') bowl(196, 0.2);
  S.mdT = setInterval(medTickRec, 500);
}
function medRecPos(){
  const it = curItem(); if (!it) return null;
  try { if (it.type === 'youtube') return { t: ytPlayer?.getCurrentTime?.() || 0, d: ytPlayer?.getDuration?.() || 0, ended: ytPlayer?.getPlayerState?.() === 0 }; } catch { return null; }
  const v = $('#vid'); return { t: v.currentTime || 0, d: isFinite(v.duration) ? v.duration : 0, ended: v.ended };
}
function medTickRec(){
  const md = S.md; if (!md || md.done || !md.rec) return;
  const it = curItem();
  if ((!it || refOf(it) !== md.recRef) && Date.now() - md.t0 > 8000) return medEnd(true);   // it finished, or something else is playing now
  const p = medRecPos(); if (!p) return;
  $('#mds-left').textContent = p.d ? fmtClock(Math.max(0, Math.round(p.d - p.t))) : p.t ? fmtClock(Math.round(p.t)) : '';
  const paused = isPaused() && !p.ended; if (paused !== md.paused && Date.now() - md.t0 > 3000){ md.paused = paused; $('#mds-pause').textContent = paused ? '▶' : '⏸'; $('#mds-pause').setAttribute('aria-label', paused ? 'Resume' : 'Pause'); }
  if (p.ended) medEnd(true);
}
function medStepAudio(st){
  const md = S.md; if (!md) return;
  if (md.voice === 'phone'){ const hiV = pickVoice(/^hi/i), hi = medLang(md.key) === 'hi' && (hiV || vxHas('hi')), tx = medStepText(md.key, st), v = hi ? hiV : pickVoice(/^en-(IN|GB)/i) || pickVoice(/^en/i);
    const u = new SpeechSynthesisUtterance(hi ? tx.t + '। ' + tx.g : st.t.split(' · ')[0] + '. ' + st.g); if (v){ u.voice = v; u.lang = v.lang; } else if (hi) u.lang = 'hi-IN'; u.rate = hi ? 0.82 : 0.78; u.pitch = 0.92; u.volume = 0.85; setTimeout(() => { if (S.md === md) speakNow(u); }, 2200); }
  if (md.voice === 'own'){ const id = md.key + '_' + st.k; if (S.medRecs.has(id)) idbGet('meta', 'medrec_' + id).then(async r => { if (!r?.blob || S.md !== md) return; const u = await voiceUrl('med_' + id + '_' + (r.at || 0), r.blob, 1.8); if (S.md !== md) return; const a = S.medAudio; a.src = u; setTimeout(() => { if (S.md === md && !md.paused) a.play().catch(() => {}); }, 2200); }); }
}
function medNext(){
  const md = S.md; if (!md) return; md.i++;
  if (md.i >= md.plan.length) return medEnd(true);
  const st = md.plan[md.i], o = $('#mds'); md.stepT0 = Date.now(); md.stepPaused = 0;
  if (st.col){ o.style.setProperty('--m1', st.col); o.style.setProperty('--m2', st.col); }
  else if (st.k === 'close'){ o.style.setProperty('--m1', md.M.hue[0]); o.style.setProperty('--m2', md.M.hue[1]); }
  if (md.key === 'chakra'){ if (md.i > 0) chakraScene(md, st); if (st.k === 'close') setTimeout(() => document.querySelectorAll('#mds-fig .ck').forEach(g => g.classList.add('past')), 300); bijaSchedule(md, st); }
  bowl(st.f ? st.f * 2 : md.i === 0 ? 196 : 261.63, st.k === 'silence' ? 0.14 : 0.2);
  if (md.key === 'chakra'){ if (st.f && st.k !== 'crown' && medOpt('hum', '1') === '1') humStart(st.f); else humStop(4); }
  const box = $('#mds-step'); box.classList.remove('in'); void box.offsetWidth; box.classList.add('in');
  const tx = medStepText(md.key, st); $('#mds-st').textContent = tx.t; $('#mds-g').textContent = tx.g; $('#mds-step').lang = medLang(md.key);
  $('#mds-bija').textContent = st.bija ? (st.bija === 'silence' ? 'silence' : st.bija + (CHAKRA_ART[st.k]?.deva ? ' ' + CHAKRA_ART[st.k].deva : '')) + ' · ' + st.where : '';
  $('#mds-dots').innerHTML = md.plan.length > 16 ? '' : md.plan.map((x, j) => `<i class="${j < md.i ? 'done' : j === md.i ? 'cur' : ''}" style="${x.col ? `--c:${x.col}` : ''}"></i>`).join('');
  medStepAudio(st);
}
function medTick(){
  const md = S.md; if (!md || md.paused || md.i < 0 || md.done) return;
  const st = md.plan[md.i], el = (Date.now() - md.stepT0 - (md.stepPaused || 0)) / 1000;
  const left = md.plan.slice(md.i).reduce((a, x) => a + x.secs, 0) - el;
  $('#mds-left').textContent = fmtClock(Math.max(0, Math.round(left)));
  if (el >= st.secs) medNext();
}
function medPause(){ const md = S.md; if (!md) return;
  if (md.rec){ const was = isPaused(); was ? mediaPlay() : mediaPause(); md.paused = !was; $('#mds-pause').textContent = md.paused ? '▶' : '⏸'; $('#mds-pause').setAttribute('aria-label', md.paused ? 'Resume' : 'Pause'); return; }
  md.paused = !md.paused; $('#mds-pause').textContent = md.paused ? '▶' : '⏸'; $('#mds-pause').setAttribute('aria-label', md.paused ? 'Resume' : 'Pause');
  if (md.paused){ md.pausedAt = Date.now(); S.medAudio?.pause(); S.bijaAudio?.pause(); try { speechSynthesis.pause?.(); } catch {} if (S.hum) S.hum.out.gain.setTargetAtTime(0, ac().currentTime, 0.6); }
  else { md.stepPaused = (md.stepPaused || 0) + (Date.now() - md.pausedAt); try { speechSynthesis.resume?.(); } catch {} if (S.hum) S.hum.out.gain.setTargetAtTime(0.05, ac().currentTime, 1); } }
function medEnd(completed){
  const md = S.md; if (!md || md.done) return; md.done = true; focusEnd(); clearInterval(S.mdT); humStop(4); clearTimeout(S.bijaT); clearInterval(S.bijaI); S.bijaAudio?.pause(); S.medAudio?.pause(); try { speechSynthesis.cancel(); } catch {}
  const secs = Math.round((Date.now() - md.t0) / 1000);
  if (md.rec){ document.body.classList.remove('mds-yt'); if (!completed) mediaPause(); md.noBowl = medOpt('recbowl_' + md.key, '1') !== '1'; }
  if (secs >= 30){ const e = { id: uid(), at: new Date(md.t0).toISOString(), ref: 'breath:med-' + md.key, title: md.M.name, num: null, heard: secs, dur: secs, done: completed };
    const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e); }
  if (completed && !md.noBowl){ bowl(196, 0.22); setTimeout(() => bowl(196, 0.18), 2400); setTimeout(() => bowl(196, 0.14), 4800); }
  if (S.music?.withBreath) setTimeout(() => { if (S.music?.withBreath) stopMusic(); }, completed ? 7000 : 0);
  wakeOff();
  if (!completed && secs < 30) return medClose();
  $('.mds-main').hidden = true; $('#mds-done').hidden = false;
  $('#mds-sum').innerHTML = `${esc(md.M.name)} · <b>${fmtClock(secs)}</b>${completed ? '' : ' (ended early)'}<br><span style="opacity:.75">Counted in History and your breathing streak.</span>`;
}
function medClose(){ document.body.classList.remove('mds-yt'); if (S.md?.rec && !S.md.done) mediaPause(); clearInterval(S.mdT); humStop(1); clearTimeout(S.bijaT); clearInterval(S.bijaI); S.bijaAudio?.pause(); S.medAudio?.pause(); $('#mds').hidden = true; document.body.style.overflow = ''; S.md = null; wakeOff(); if (S.music?.withBreath) stopMusic(); render(); }
/* recording one step in your own voice */
async function medRecStart(id){
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder){ toast('This browser can\'t record audio.'); return; }
  if (S.medRecording) return;
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { toast('Microphone permission was not given.'); return; }
  const type = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported?.(t)) || '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined), chunks = [];
  rec.ondataavailable = e => e.data.size && chunks.push(e.data);
  S.medRecording = { id, rec, stream, chunks, t0: Date.now() }; rec.start(250); render();
}
function medRecStop(){
  const r = S.medRecording; if (!r) return; S.medRecording = null;
  r.rec.onstop = async () => { r.stream.getTracks().forEach(t => t.stop()); const secs = (Date.now() - r.t0) / 1000;
    if (secs < 0.8){ toast('Too short. Try again.'); render(); return; }
    await idbPut('meta', 'medrec_' + r.id, { blob: new Blob(r.chunks, { type: r.rec.mimeType || 'audio/mp4' }), secs, at: Date.now() }); S.medRecs.add(r.id); toast(`Saved · ${secs.toFixed(0)} s`); render(); };
  try { r.rec.stop(); } catch { r.stream.getTracks().forEach(t => t.stop()); render(); }
}
document.addEventListener('keydown', e => { if (!S.md || $('#mds').hidden || S.md.done) return; if (e.key === 'Escape') medEnd(false); else if (e.key === ' ' && !e.target.closest?.('button')){ e.preventDefault(); medPause(); } });

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  medstart: async (b, { e, a, n, i, p }) => { medStart(b.dataset.k); },
  medlang: async (b, { e, a, n, i, p }) => { medSetOpt('lang_' + b.dataset.k, b.dataset.l); S.medOpen = b.dataset.k; render(); if (b.dataset.l === 'hi' && medOpt('voice_' + b.dataset.k, 'off') === 'phone' && !pickVoice(/^hi/i)) toast('No Hindi voice on this phone yet: Settings → Accessibility → Spoken Content → Voices → Hindi.', 5000); },
  medbowlpick: async (b, { e, a, n, i, p }) => { $('#medbowlfile')?.click(); },
  medbowltest: async (b, { e, a, n, i, p }) => { bowl(261.63, 0.22); },
  medbowldel: async (b, { e, a, n, i, p }) => { await idbDel('meta', 'medbowl').catch(() => {}); S.medBowlBuf = null; S.medBowlName = ''; render(); },
  medlen: async (b, { e, a, n, i, p }) => { medSetOpt('len_' + b.dataset.k, b.dataset.n); render(); },
  medsettog: async (b, { e, a, n, i, p }) => { S.medOpen = S.medOpen === b.dataset.k ? null : b.dataset.k; },
  mdspause: async (b, { e, a, n, i, p }) => { medPause(); },
  mdsend: async (b, { e, a, n, i, p }) => { if (S.md?.done) medClose(); else medEnd(false); },
  mdsclose: async (b, { e, a, n, i, p }) => { medClose(); },
  mdsjournal: async (b, { e, a, n, i, p }) => { medClose(); S.drill = null; S.ntab = null; S.tab = 'journal'; S.jDate = null; render(); },
  medrecstart: async (b, { e, a, n, i, p }) => { medRecStart(b.dataset.id); },
  medrecstop: async (b, { e, a, n, i, p }) => { medRecStop(); },
  medrecplay: async (b, { e, a, n, i, p }) => { { const r = await idbGet('meta', 'medrec_' + b.dataset.id).catch(() => null); if (r?.blob){ const a = S.medAudio ||= new Audio(); a.onended = null; a.src = await voiceUrl('med_' + b.dataset.id + '_' + (r.at || 0), r.blob, 1.8); a.play().catch(() => {}); } return; } },
  medrecsave: async b => saveRecording('medrec_' + b.dataset.id),
  medrecdel: async (b, { e, a, n, i, p }) => { if (confirm('Delete this recording?')){ await idbDel('meta', 'medrec_' + b.dataset.id).catch(() => {}); S.medRecs.delete(b.dataset.id); render(); } },
});
onChange(async e => {
  if (e.target.id === 'wakemed'){ store.set('fp_wakemed', e.target.checked ? '1' : null); if (!e.target.checked && !S.br) wakeOff(); return true; }
});
onChange(async e => {
  if (e.target.dataset?.medtrack){ medSetOpt('track_' + e.target.dataset.medtrack, e.target.value); S.medOpen = e.target.dataset.medtrack; render(); return true; }
});
onChange(async e => {
  if (e.target.id === 'medbowlfile'){ const f = e.target.files?.[0]; e.target.value = ''; if (!f) return true; await idbPut('meta', 'medbowl', { blob: f, name: f.name.replace(/\.[^.]+$/, ''), at: Date.now() }); S.medBowlTried = false; S.medBowlBuf = null; await medBowlLoad();
    if (S.medBowlBuf){ toast('Bowl sound saved'); bowl(261.63, 0.22); } else toast('That file couldn\'t be played here.'); render(); return true; }
});
onChange(async e => {
  if (e.target.dataset?.medvoice){ medSetOpt('voice_' + e.target.dataset.medvoice, e.target.value); S.medOpen = e.target.dataset.medvoice; render(); return true; }
});
onChange(async e => {
  if (e.target.dataset?.medbg){ medSetOpt('bg_' + e.target.dataset.medbg, e.target.value); return true; }
  if (e.target.dataset?.medopt){ medSetOpt(e.target.dataset.medopt, e.target.checked ? '1' : '0'); render(); return true; }
});
onChange(async e => {
  if (e.target.id === 'medbowlnet'){ store.set('fp_medbowlnet', e.target.value || null); if (e.target.value) bowl(261.63, 0.2); return true; }
});
onChange(async e => {
  if (e.target.id === 'medbija'){ medSetOpt('bija', e.target.value); S.medOpen = 'chakra'; render(); if (e.target.value === 'synth') bijaSynth('root', 98); return true; }
});
onChange(async e => {
  if (e.target.id === 'medhum'){ medSetOpt('hum', e.target.checked ? '1' : '0'); return true; }
});

onChange(async e => {
  if (e.target.id === 'medivl'){ medSetOpt('ivl_silent', e.target.value); return true; }
  if (e.target.id === 'medbowlnet2'){ store.set('fp_medbowlnet', e.target.value || null); if (e.target.value) bowl(196, 0.2); return true; }
  return false;
});

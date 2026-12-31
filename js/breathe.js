/* =================== BREATHING PRACTICES ===================
   Guided by an animated circle, soft chimes and (optionally) the phone's built-in voice.
   Works offline; sessions count in History and the streak like meditations do. */
const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const BREATHS = {
  anulom: { name: 'Anulom Vilom', sub: 'Alternate-nostril breathing', desc: 'Balancing and calming. Right thumb closes the right nostril, ring finger closes the left. Breathe slowly and silently.',
    opts: { rounds: 10, inh: 4, hold: 0, exh: 8 }, defs: [['rounds', 'Rounds', 3, 40], ['inh', 'Breathe in (s)', 2, 12], ['hold', 'Hold (s)', 0, 20], ['exh', 'Breathe out (s)', 2, 20]] },
  bhramari: { name: 'Bhramari', sub: 'Humming bee breath', desc: 'Soothing for a busy mind. Close the ears gently with the thumbs, fingers resting over the eyes, and hum softly on each breath out.',
    opts: { rounds: 7, inh: 4, exh: 8, rest: 3 }, defs: [['rounds', 'Rounds', 3, 21], ['inh', 'Breathe in (s)', 2, 10], ['exh', 'Hum out (s)', 4, 20], ['rest', 'Rest between (s)', 0, 15]] },
  kapal: { name: 'Kapalbhati', sub: 'Skull-shining breath', desc: 'Energising. Short, sharp breaths out through the nose by pulling the belly in; the breath in happens by itself. Rest and breathe normally between rounds.',
    caution: 'Not advised during pregnancy or menstruation, or with high blood pressure, heart conditions, hernia, epilepsy or recent abdominal surgery. Best on an empty stomach. Stop if you feel dizzy.',
    opts: { rounds: 3, strokes: 30, pace: 1, rest: 30 }, defs: [['rounds', 'Rounds', 1, 6], ['strokes', 'Breaths per round', 10, 120], ['pace', 'Seconds per breath', 0.5, 2], ['rest', 'Rest between (s)', 10, 90]] },
  box: { name: 'Box breathing', sub: 'Steady focus', desc: 'Equal counts in, hold, out, hold. Calms the nervous system and sharpens focus.',
    opts: { mins: 4, side: 4 }, defs: [['mins', 'Minutes', 1, 20], ['side', 'Count each side (s)', 3, 8]] },
  b478: { name: '4-7-8 breath', sub: 'Wind down for sleep', desc: 'In through the nose for 4, hold for 7, out through the mouth with a soft whoosh for 8.',
    opts: { rounds: 4 }, defs: [['rounds', 'Rounds', 2, 8]] },
  silent: { name: 'Silent meditation', sub: 'Timer with white noise', desc: 'Sit in silence for a set time. A steady sound masks the room, a bell opens and closes the sitting, and optional bells mark the intervals.',
    opts: { mins: 10, bell: 0 }, defs: [['mins', 'Minutes', 1, 120], ['bell', 'Interval bell every (min, 0 = off)', 0, 30]], sound: true },
  calm: { name: 'Calm breathing', sub: 'Slow, longer out-breath', desc: 'Gentle and easy for anyone: a slow breath in and a longer breath out.',
    opts: { mins: 5, inh: 4, exh: 6 }, defs: [['mins', 'Minutes', 1, 30], ['inh', 'Breathe in (s)', 2, 8], ['exh', 'Breathe out (s)', 3, 12]] }
};
const brKey = k => `fp_${k}_${S.folderId}_${S.profileId}`;
function brOpts(key){ let m = {}; try { m = JSON.parse(store.get(brKey('brset')) || '{}'); } catch {} return { ...BREATHS[key].opts, ...(m[key] || {}) }; }
function setBrOpt(key, k, v){ let m = {}; try { m = JSON.parse(store.get(brKey('brset')) || '{}'); } catch {} m[key] = { ...(m[key] || {}), [k]: v }; store.set(brKey('brset'), JSON.stringify(m)); }
const brFlag = (k, def) => { const v = store.get(brKey(k)); return v == null ? def : v === '1'; };
/* phases: { k: prep|in|hold|out|rest|pump, s: seconds, text, hint, say, side, n (pumps), pace } */
function brPhases(key){
  const o = brOpts(key), P = [];
  const add = x => P.push(x);
  if (key === 'anulom'){
    add({ k: 'prep', s: 7, text: 'Get ready', hint: 'Sit tall. Rest the left hand on the knee. Bring the right thumb to the right nostril.', say: 'Sit tall. Bring your right thumb to your right nostril.' });
    for (let r = 1; r <= o.rounds; r++){
      add({ k: 'in', s: o.inh, side: 'L', text: 'Breathe in', hint: 'Right nostril closed · in through the LEFT', say: r === 1 ? 'Close the right nostril. Breathe in through the left.' : 'In, left.', round: r });
      if (o.hold) add({ k: 'hold', s: o.hold, text: 'Hold', hint: 'Close both nostrils gently', say: 'Hold.', round: r });
      add({ k: 'out', s: o.exh, side: 'R', text: 'Breathe out', hint: 'Close the left with the ring finger · out through the RIGHT', say: r === 1 ? 'Close the left. Breathe out through the right.' : 'Out, right.', round: r });
      add({ k: 'in', s: o.inh, side: 'R', text: 'Breathe in', hint: 'Left still closed · in through the RIGHT', say: r === 1 ? 'Breathe in through the right.' : 'In, right.', round: r });
      if (o.hold) add({ k: 'hold', s: o.hold, text: 'Hold', hint: 'Close both nostrils gently', say: 'Hold.', round: r });
      add({ k: 'out', s: o.exh, side: 'L', text: 'Breathe out', hint: 'Close the right with the thumb · out through the LEFT', say: r === 1 ? 'Close the right. Breathe out through the left.' : 'Out, left.', round: r });
    }
    add({ k: 'rest', s: 12, text: 'Rest', hint: 'Lower the hand. Breathe naturally and notice how you feel.', say: 'Lower your hand and breathe naturally.' });
  } else if (key === 'bhramari'){
    add({ k: 'prep', s: 8, text: 'Get ready', hint: 'Close the ears gently with the thumbs, fingers resting over the closed eyes.', say: 'Close your ears gently with your thumbs. Rest your fingers over your eyes.' });
    for (let r = 1; r <= o.rounds; r++){
      add({ k: 'in', s: o.inh, text: 'Breathe in', hint: 'Slowly, through the nose', say: r === 1 ? 'Breathe in through the nose.' : 'In.', round: r });
      add({ k: 'out', s: o.exh, text: 'Hum… mmm', hint: 'Lips closed, a soft steady hum like a bee', say: r === 1 ? 'Hum softly as you breathe out.' : 'Hum.', round: r });
      if (o.rest && r < o.rounds) add({ k: 'rest', s: o.rest, text: 'Pause', hint: 'Feel the vibration', say: '', round: r });
    }
    add({ k: 'rest', s: 15, text: 'Sit quietly', hint: 'Lower the hands. Notice the stillness and the gentle vibration.', say: 'Lower your hands. Sit quietly.' });
  } else if (key === 'kapal'){
    add({ k: 'prep', s: 7, text: 'Get ready', hint: 'Sit tall, hands on the knees, shoulders relaxed.', say: 'Sit tall with your hands on your knees.' });
    for (let r = 1; r <= o.rounds; r++){
      add({ k: 'in', s: 4, text: 'Deep breath in', hint: `Round ${r} of ${o.rounds}`, say: r === 1 ? 'Take a deep breath in.' : `Round ${r}. Deep breath in.`, round: r });
      add({ k: 'pump', s: o.strokes * o.pace, n: o.strokes, pace: o.pace, text: 'Sharp out', hint: 'Sharp breath out through the nose, belly pulls in · the breath in is passive', say: 'Begin.', round: r });
      add({ k: 'in', s: 4, text: 'Breathe in fully', hint: 'Then let it go slowly', say: 'Breathe in fully, and relax.', round: r });
      add({ k: 'rest', s: r < o.rounds ? o.rest : 20, text: 'Breathe normally', hint: r < o.rounds ? 'Rest before the next round' : 'Sit quietly and notice the energy', say: 'Breathe normally.', round: r });
    }
  } else if (key === 'box'){
    const n = Math.max(1, Math.round(o.mins * 60 / (4 * o.side)));
    for (let r = 1; r <= n; r++){
      add({ k: 'in', s: o.side, text: 'Breathe in', hint: '', say: r === 1 ? 'Breathe in.' : '', round: r });
      add({ k: 'hold', s: o.side, text: 'Hold', hint: 'Full', say: r === 1 ? 'Hold.' : '', round: r });
      add({ k: 'out', s: o.side, text: 'Breathe out', hint: '', say: r === 1 ? 'Breathe out.' : '', round: r });
      add({ k: 'hold', s: o.side, text: 'Hold', hint: 'Empty', say: r === 1 ? 'Hold.' : '', hold0: true, round: r });
    }
  } else if (key === 'b478'){
    add({ k: 'prep', s: 5, text: 'Get ready', hint: 'Tip of the tongue behind the upper front teeth.', say: 'Rest the tip of your tongue behind your upper teeth.' });
    for (let r = 1; r <= o.rounds; r++){
      add({ k: 'in', s: 4, text: 'Breathe in', hint: 'Quietly through the nose', say: r === 1 ? 'Breathe in through the nose.' : 'In.', round: r });
      add({ k: 'hold', s: 7, text: 'Hold', hint: '', say: 'Hold.', round: r });
      add({ k: 'out', s: 8, text: 'Breathe out', hint: 'Through the mouth, a soft whoosh', say: r === 1 ? 'Breathe out through the mouth.' : 'Out.', round: r });
    }
  } else if (key === 'silent'){
    add({ k: 'prep', s: 10, text: 'Settle in', hint: 'Sit comfortably, close the eyes, let the sound hold the room.', say: 'Settle in. Close your eyes.' });
    const total = o.mins * 60, step = o.bell ? o.bell * 60 : total;
    for (let t = 0, r = 1; t < total; t += step, r++) add({ k: 'sit', s: Math.min(step, total - t), text: 'Silence', hint: '', say: '', bell: r > 1, round: o.bell ? r : 0 });
    add({ k: 'rest', s: 12, text: 'Gently return', hint: 'Take a deeper breath. Move the fingers. Open the eyes when ready.', say: '', endBell: true });
  } else {
    const n = Math.max(1, Math.round(o.mins * 60 / (o.inh + o.exh)));
    for (let r = 1; r <= n; r++){
      add({ k: 'in', s: o.inh, text: 'Breathe in', hint: '', say: r === 1 ? 'Breathe in.' : '', round: r });
      add({ k: 'out', s: o.exh, text: 'Breathe out', hint: 'Slow and soft', say: r === 1 ? 'And out, slowly.' : '', round: r });
    }
  }
  return P;
}
const brTotal = key => brPhases(key).reduce((a, x) => a + x.s, 0);
const brRounds = P => Math.max(0, ...P.map(x => x.round || 0));
/* sounds + voice */
function ac(){
  if (!S.ac){ const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; S.ac = new C(); S.musicGain = S.ac.createGain(); S.musicGain.gain.value = musicVol(); S.musicGain.connect(S.ac.destination); }
  if (S.ac.state === 'suspended') S.ac.resume().catch(() => {});
  return S.ac;
}
function chime(freq = 528, dur = 1.6, vol = 0.18){
  const a = ac(); if (!a) return;
  const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + dur); g.connect(a.destination);
  [[1, 1], [2.01, 0.35], [3.9, 0.12]].forEach(([m, v]) => { const o = a.createOscillator(), gg = a.createGain(); o.frequency.value = freq * m; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + dur + 0.05); });
}
function tick(){ const a = ac(); if (!a) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(180, t); o.frequency.exponentialRampToValueAtTime(90, t + 0.09); g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.14); }
/* spoken guidance in English, Hindi or Marathi. Marathi uses a Marathi voice if the device has one, else the Hindi voice
   (it reads Devanagari well); with no Hindi voice at all it falls back to English. */
const BR_SAY = {"Sit tall. Bring your right thumb to your right nostril.": ["सीधे बैठिए। दाहिने अंगूठे को दाहिनी नासिका पर रखिए।", "ताठ बसा. उजवा अंगठा उजव्या नाकपुडीवर ठेवा."], "Close the right nostril. Breathe in through the left.": ["दाहिनी नासिका बंद कीजिए। बाईं ओर से सांस लीजिए।", "उजवी नाकपुडी बंद करा. डावीकडून श्वास घ्या."], "In, left.": ["बाईं से लीजिए।", "डावीकडून घ्या."], "Close the left. Breathe out through the right.": ["बाईं नासिका बंद कीजिए। दाहिनी ओर से सांस छोड़िए।", "डावी नाकपुडी बंद करा. उजवीकडून श्वास सोडा."], "Out, right.": ["दाहिनी से छोड़िए।", "उजवीकडून सोडा."], "Breathe in through the right.": ["दाहिनी ओर से सांस लीजिए।", "उजवीकडून श्वास घ्या."], "In, right.": ["दाहिनी से लीजिए।", "उजवीकडून घ्या."], "Close the right. Breathe out through the left.": ["दाहिनी नासिका बंद कीजिए। बाईं ओर से सांस छोड़िए।", "उजवी नाकपुडी बंद करा. डावीकडून श्वास सोडा."], "Out, left.": ["बाईं से छोड़िए।", "डावीकडून सोडा."], "Hold.": ["रोकिए।", "रोखा."], "Lower your hand and breathe naturally.": ["हाथ नीचे कीजिए और सहज सांस लीजिए।", "हात खाली घ्या आणि सहज श्वास घ्या."], "Close your ears gently with your thumbs. Rest your fingers over your eyes.": ["अंगूठों से कानों को धीरे से बंद कीजिए। उंगलियाँ आँखों पर रखिए।", "अंगठ्यांनी कान हलकेच बंद करा. बोटं डोळ्यांवर ठेवा."], "Breathe in through the nose.": ["नाक से सांस लीजिए।", "नाकाने श्वास घ्या."], "In.": ["सांस लीजिए।", "श्वास घ्या."], "Hum softly as you breathe out.": ["सांस छोड़ते हुए धीरे से गुंजन कीजिए।", "श्वास सोडताना हळूवार गुंजन करा."], "Hum.": ["गुंजन कीजिए।", "गुंजन करा."], "Lower your hands. Sit quietly.": ["हाथ नीचे कीजिए। शांत बैठिए।", "हात खाली घ्या. शांत बसा."], "Sit tall with your hands on your knees.": ["हाथ घुटनों पर रखकर सीधे बैठिए।", "हात गुडघ्यांवर ठेवून ताठ बसा."], "Take a deep breath in.": ["गहरी सांस लीजिए।", "दीर्घ श्वास घ्या."], "Begin.": ["शुरू कीजिए।", "सुरू करा."], "Breathe in fully, and relax.": ["पूरी सांस लीजिए, और ढीला छोड़िए।", "पूर्ण श्वास घ्या, आणि सैल सोडा."], "Breathe normally.": ["सामान्य सांस लीजिए।", "नेहमीसारखा श्वास घ्या."], "Breathe in.": ["सांस लीजिए।", "श्वास घ्या."], "Breathe out.": ["सांस छोड़िए।", "श्वास सोडा."], "Rest the tip of your tongue behind your upper teeth.": ["जीभ की नोक ऊपर के दांतों के पीछे रखिए।", "जिभेचे टोक वरच्या दातांच्या मागे ठेवा."], "Breathe out through the mouth.": ["मुँह से सांस छोड़िए।", "तोंडाने श्वास सोडा."], "Out.": ["छोड़िए।", "सोडा."], "Settle in. Close your eyes.": ["आराम से बैठिए। आँखें बंद कीजिए।", "आरामात बसा. डोळे बंद करा."], "And out, slowly.": ["और धीरे-धीरे छोड़िए।", "आणि हळूहळू सोडा."], "Well done.": ["बहुत बढ़िया।", "छान झालं."]};
const brLang = () => store.get(brKey('brlang')) || 'en';
const voicesFor = re => { try { return speechSynthesis.getVoices().filter(v => re.test(v.lang)); } catch { return []; } };
/* Your chosen phone voices (Settings → Phone voice) win everywhere a voice is picked for that language. */
const vFamily = re => re.test('en-US') || re.test('en-IN') || re.test('en-GB') ? 'en' : re.test('hi-IN') ? 'hi' : null;
const myVoice = fam => { const uri = fam && store.get('fp_voice_' + fam); if (!uri) return null; try { return speechSynthesis.getVoices().find(v => v.voiceURI === uri) || null; } catch { return null; } };
const pickVoice = re => { const mine = myVoice(vFamily(re)); if (mine) return mine;
  const vs = voicesFor(re); return vs.find(v => /premium|enhanced|natural|google/i.test(v.name + v.voiceURI)) || vs.find(v => v.localService) || vs[0]; };
const vQuality = v => /premium/i.test(v.name + v.voiceURI) ? 'Premium' : /enhanced|natural|neural/i.test(v.name + v.voiceURI) ? 'Enhanced' : '';
const VREGION = { US: 'American', GB: 'British', IN: 'Indian', AU: 'Australian', IE: 'Irish', ZA: 'South African', CA: 'Canadian', NZ: 'New Zealand', SG: 'Singapore' };
function voicePickerHTML(){
  let all = []; try { all = speechSynthesis.getVoices(); } catch {}
  const row = (fam, label, re, sample) => { const vs = all.filter(v => re.test(v.lang)).sort((a, b) => (vQuality(b) ? 1 : 0) - (vQuality(a) ? 1 : 0) || a.lang.localeCompare(b.lang) || a.name.localeCompare(b.name)), cur = store.get('fp_voice_' + fam) || '';
    const nm = v => { const reg = VREGION[(v.lang.split(/[-_]/)[1] || '').toUpperCase()]; const q = vQuality(v); return `${v.name.replace(/\s*\(.*\)$/, '')}${reg && fam === 'en' ? ' · ' + reg : ''}${q ? ' · ' + q : ''}`; };
    return `<div class="vprow"><label>${label}<select id="vpick-${fam}"><option value="">Automatic</option>${vs.map(v => `<option value="${esc(v.voiceURI)}" ${cur === v.voiceURI ? 'selected' : ''}>${esc(nm(v))}</option>`).join('')}</select></label>
      <button class="btn sm" data-act="vptry" data-fam="${fam}" data-say="${esc(sample)}">▶ Try</button></div>${vs.length ? '' : `<p class="mute" style="font-size:.8rem;margin:.1rem 0 0">No ${label.toLowerCase()} voice on this device.</p>`}`; };
  return `${row('en', 'English voice', /^en/i, 'Stand tall. Breathe in, and raise the arms overhead.')}${row('hi', 'Hindi voice', /^hi/i, 'सीधे खड़े हो जाइए। सांस लें।')}
    <p class="mute" style="font-size:.8rem;margin:.35rem 0 0">More natural voices: on iPhone, Settings → Accessibility → Spoken Content → Voices → English (or Hindi) → pick one marked <b>Enhanced</b> or <b>Premium</b> and download it, then come back and choose it here. Used everywhere the app speaks: breathing, meditations, jap and yoga.</p>`;
}
if ('speechSynthesis' in window) try { speechSynthesis.addEventListener?.('voiceschanged', () => { if ($('#vpick-en') && !document.activeElement?.id?.startsWith('vpick')) document.querySelectorAll('.vpicker').forEach(el => { el.innerHTML = voicePickerHTML(); }); }); } catch {}
const vxHas = lang => typeof vxVoice === 'function' && !!(lang === 'mr' ? vxVoice('mr') || vxVoice('hi') : lang === 'hi' ? vxVoice('hi') || vxVoice('mr') : vxVoice('en'));
function brVoiceFor(lang){
  if (lang === 'mr') return pickVoice(/^mr/i) || pickVoice(/^hi/i);
  if (lang === 'hi') return pickVoice(/^hi/i);
  return pickVoice(/^en-(IN|GB)/i) || pickVoice(/^en/i);
}
function brSayText(txt, lang){
  if (lang === 'en' || /^\d+$/.test(txt)) return txt;
  const i = lang === 'hi' ? 0 : 1, t = BR_SAY[txt]; if (t) return t[i];
  const m = txt.match(/^Round (\d+)\. Deep breath in\.$/); if (m) return (lang === 'hi' ? 'चक्र ' + m[1] + '। ' : 'फेरी ' + m[1] + '. ') + BR_SAY['Take a deep breath in.'][i];
  return txt;
}
/* iPhone Safari only lets a page start speech from a tap, and can drop an utterance that comes right after
   cancel(). speakUnlock() is called inside taps that start sessions; speakNow() waits a moment after cancelling. */
function speakUnlock(){ if (!('speechSynthesis' in window) || S.speechUnlocked) return; try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0.01; u.rate = 2; speechSynthesis.speak(u); S.speechUnlocked = true; } catch {} }
function speakNow(u){
  if (!S.vxSkip && typeof vxTake === 'function' && vxTake(u)) return;   // a downloaded voice is chosen for this language (voices.js)
  if (typeof vxStop === 'function' && !S.vxSkip) vxStop();
  if (!('speechSynthesis' in window)) return;
  try { speechSynthesis.resume?.(); } catch {}
  clearTimeout(S.speakT);
  if (speechSynthesis.speaking || speechSynthesis.pending){ try { (speechSynthesis.__c0 || speechSynthesis.cancel.bind(speechSynthesis))(); } catch {} /* the plain cancel: a hand-over, not a stop */ S.speakT = setTimeout(() => { try { speechSynthesis.speak(u); } catch {} }, 90); }
  else try { speechSynthesis.speak(u); } catch {}
}
function say(txt){
  if (!txt || !brFlag('brvoice', true) || !('speechSynthesis' in window)) return;
  try { let lang = brLang(), v = brVoiceFor(lang); if (lang !== 'en' && !v && !vxHas(lang)){ lang = 'en'; v = brVoiceFor('en'); }
    const u = new SpeechSynthesisUtterance(brSayText(txt, lang)); u.rate = lang === 'en' ? 0.88 : 0.85; u.pitch = 0.95; u.volume = 1;
    if (v){ u.voice = v; u.lang = v.lang; } else u.lang = lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
    speakNow(u); } catch {}
}
if ('speechSynthesis' in window) try { speechSynthesis.addEventListener?.('voiceschanged', () => { if (S.tab === 'breathe' && $('#brlangnote')) $('#brlangnote').innerHTML = brLangNote(); }); } catch {}
function brLangNote(){
  const l = brLang(); if (l === 'en' || !('speechSynthesis' in window)) return '';
  if (l === 'mr' && voicesFor(/^mr/i).length) return '';
  if (l === 'mr' && voicesFor(/^hi/i).length) return 'No Marathi voice on this device, so the Hindi voice reads the Marathi words.';
  if (voicesFor(/^hi/i).length) return '';
  return 'This device has no Hindi voice, so guidance stays in English. On iPhone: Settings → Accessibility → Spoken Content → Voices → Hindi, download a voice (e.g. Lekha).';
}
async function wakeOn(){ try { if ('wakeLock' in navigator && !S.wake) { S.wake = await navigator.wakeLock.request('screen'); S.wake.addEventListener?.('release', () => { S.wake = null; }); } } catch {} }
function wakeOff(){ try { S.wake?.release(); } catch {} S.wake = null; }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (S.br?.running || (curItem() && !isPaused() && store.get('fp_wakemed') === '1'))) wakeOn(); });
/* runner */
function startBreath(key){
  focusStart('breathe');
  const P = brPhases(key);
  ac();   // unlock audio inside the tap
  if ('speechSynthesis' in window) try { speechSynthesis.getVoices(); } catch {}
  S.br = { key, P, i: -1, total: P.reduce((a, x) => a + x.s, 0), elapsed: 0, phaseT: 0, start: Date.now(), running: true, paused: false, rounds: brRounds(P) };
  $('#brs-title').textContent = BREATHS[key].name;
  $('#brs-done').hidden = true; $('.brs-ctl').hidden = false; $('#brs-pp').textContent = '❚❚ Pause';
  $('#brs').hidden = false; document.body.style.overflow = 'hidden';
  document.querySelectorAll('#brs .focusbtn').forEach(x => { x.hidden = !focusReady(); });
  wakeOn();
  const bg = BREATHS[key].sound ? (store.get(brKey('brsilentbg')) ?? 'white') : store.get(brKey('brbg'));
  if (bg && !S.music) startMusic(bg, true);
  brNext();
  clearInterval(S.brT); S.brT = setInterval(brTick, 100);
}
function brNext(){
  const b = S.br; b.i++; b.phaseT = 0;
  if (b.i >= b.P.length) return brEnd(true);
  const ph = b.P[b.i], ring = $('#brs-ring');
  ring.classList.remove('pump');
  const scale = ph.k === 'in' ? 1 : ph.k === 'out' ? 0.55 : ph.k === 'hold' ? (ph.hold0 ? 0.55 : null) : ph.k === 'sit' ? 0.8 : ph.k === 'rest' || ph.k === 'prep' ? 0.68 : null;
  if (ph.k === 'pump'){ ring.style.setProperty('--pace', ph.pace + 's'); ring.style.transition = 'none'; ring.classList.add('pump'); }
  else if (scale != null){ ring.style.transition = `transform ${ph.k === 'in' || ph.k === 'out' ? ph.s : 1.5}s ease-in-out`; requestAnimationFrame(() => { ring.style.transform = `scale(${scale})`; }); }
  $('#brs-phase').textContent = ph.text;
  $('#brs-hint').textContent = ph.hint || '';
  const side = $('#brs-side'); side.className = 'brs-side' + (ph.side ? ' ' + ph.side : ''); side.textContent = ph.side ? (ph.side === 'L' ? '◀ Left' : 'Right ▶') : '';
  if (ph.k === 'sit' || ph.endBell){ if (ph.k === 'sit' && b.i > 0 && b.P[b.i - 1].k === 'prep') chime(264, 6, 0.24); else if (ph.bell) chime(330, 4, 0.18); else if (ph.endBell){ chime(264, 6, 0.24); setTimeout(() => chime(264, 6, 0.2), 2200); setTimeout(() => chime(264, 7, 0.18), 4400); } }
  else if (brFlag('brchime', true) && ph.k !== 'pump') chime(ph.k === 'in' ? 528 : ph.k === 'out' ? 396 : ph.k === 'hold' ? 462 : 432, ph.k === 'rest' ? 2.4 : 1.4, ph.k === 'prep' ? 0.12 : 0.16);
  try { navigator.vibrate?.(ph.k === 'pump' ? 0 : 25); } catch {}
  say(ph.say);
  b.lastPump = -1;
}
function brTick(){
  const b = S.br; if (!b || !b.running || b.paused) return;
  b.phaseT += 0.1; b.elapsed += 0.1;
  const ph = b.P[b.i]; if (!ph) return;
  if (ph.k === 'pump'){
    const n = Math.min(ph.n, Math.floor(b.phaseT / ph.pace) + 1);
    if (n !== b.lastPump){ b.lastPump = n; if (brFlag('brchime', true)) tick(); if (n % 10 === 0 && n < ph.n) say(String(n)); }
    $('#brs-count').textContent = `${n} / ${ph.n}`;
  } else if (ph.k === 'sit') $('#brs-count').textContent = fmtClock(Math.max(0, Math.ceil(b.P.filter(x => x.k === 'sit').reduce((a, x) => a + x.s, 0) - (b.elapsed - (b.P[0].k === 'prep' ? b.P[0].s : 0)))));
  else $('#brs-count').textContent = ph.k === 'prep' ? '' : String(Math.max(1, Math.ceil(ph.s - b.phaseT)));
  const left = Math.max(0, b.total - b.elapsed);
  $('#brs-bar').style.width = Math.min(100, 100 * b.elapsed / b.total) + '%';
  $('#brs-info').textContent = `${ph.round && b.rounds ? `Round ${ph.round} of ${b.rounds} · ` : ''}${fmtClock(left)} left`;
  if (b.phaseT >= ph.s - 0.05) brNext();
}
function brPause(){
  const b = S.br; if (!b) return;
  b.paused = !b.paused;
  $('#brs-pp').textContent = b.paused ? '▶ Resume' : '❚❚ Pause';
  const ring = $('#brs-ring');
  if (b.paused){ const cs = getComputedStyle(ring).transform; ring.style.transition = 'none'; ring.style.transform = cs; ring.classList.remove('pump'); try { speechSynthesis.cancel(); } catch {} $('#brs-phase').textContent = 'Paused'; }
  else { b.i--; b.elapsed -= b.phaseT; brNext(); }
}
function brEnd(completed){
  const b = S.br; if (!b) return; focusEnd();
  clearInterval(S.brT); b.running = false;
  try { speechSynthesis.cancel(); } catch {}
  if (completed && b.key !== 'silent'){ chime(432, 3, 0.2); say('Well done.'); }
  const secs = Math.round(b.elapsed);
  const e = secs >= 30 ? { id: uid(), at: new Date(b.start).toISOString(), ref: 'breath:' + b.key, title: BREATHS[b.key].name, num: null, heard: secs, dur: Math.round(b.total), done: completed, via: undefined } : null;
  if (e){ delete e.via; const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e); }
  if (S.music?.withBreath) stopMusic();
  wakeOff();
  if (completed || e){
    $('.brs-ctl').hidden = true; $('#brs-done').hidden = false;
    $('#brs-phase').textContent = completed ? 'Complete' : 'Ended'; $('#brs-count').textContent = ''; $('#brs-hint').textContent = '';
    $('#brs-ring').classList.remove('pump'); $('#brs-ring').style.transform = 'scale(.68)';
    $('#brs-sum').textContent = `${BREATHS[b.key].name} · ${fmtClock(secs)}${completed ? '' : ' (ended early)'} · counted in History`;
  } else closeBreath();
}
function closeBreath(){
  $('#brs').hidden = true; document.body.style.overflow = ''; S.br = null; clearInterval(S.brT); wakeOff();
  if (S.run?.length) maybeReflect();
  render();
}
function brDays(p){ const mt = typeof medTrackRefs === 'function' ? medTrackRefs() : []; return new Set(profileHistory(p).filter(e => (String(e.ref).startsWith('breath:') || mt.includes(e.ref)) && (e.done || e.heard >= 120)).map(e => localKey(new Date(e.at)))); }
function brStreak(p){ const days = brDays(p); let n = 0; const d = new Date(); if (!days.has(localKey(d))) d.setDate(d.getDate() - 1); while (days.has(localKey(d))){ n++; d.setDate(d.getDate() - 1); } return n; }
/* Daily reminder: a calendar event that repeats every day (works on any phone, no server needed). */
function reminderIcs(time, keys){
  const [hh, mm] = time.split(':').map(Number), d = new Date(); d.setHours(hh, mm, 0, 0); if (d < new Date()) d.setDate(d.getDate() + 1);
  const pad = n => String(n).padStart(2, '0'), loc = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
  const end = new Date(d.getTime() + 15 * 60000), locE = `${end.getFullYear()}${pad(end.getMonth() + 1)}${pad(end.getDate())}T${pad(end.getHours())}${pad(end.getMinutes())}00`;
  const url = location.href.split('#')[0] + '#breathe', names = keys.map(k => BREATHS[k].name).join(', ');
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meditation Player//EN', 'BEGIN:VEVENT', `UID:${uid()}@meditation-player`, `DTSTAMP:${stamp}`, `DTSTART:${loc}`, `DTEND:${locE}`, 'RRULE:FREQ=DAILY',
    'SUMMARY:Breathing practice', `DESCRIPTION:${names}\\nOpen: ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Time for your breathing practice', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
/* The Practice page (ptabs.js) wraps every part in its row of tabs; brPart draws one practice. */
/* small drawn icons for each breathing practice (original, inline SVG) */
const BR_ICONS = {
  anulom: '<path d="M14 28c0-7 2.5-13 6-16 3.5 3 6 9 6 16" fill="none" stroke="#9fd8c4" stroke-width="2.2" stroke-linecap="round"/><path d="M10.5 23.5l3.5 4.5 3.5-4.5M29.5 16.5L26 12l-3.5 4.5" fill="none" stroke="#e8b860" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  bhramari: '<ellipse cx="13.5" cy="15" rx="5.5" ry="3.4" fill="#cfe3ff" opacity=".85" transform="rotate(-20 13.5 15)"/><ellipse cx="26.5" cy="15" rx="5.5" ry="3.4" fill="#cfe3ff" opacity=".85" transform="rotate(20 26.5 15)"/><ellipse cx="20" cy="23" rx="5.5" ry="7.5" fill="#e8b860"/><path d="M14.8 21.5h10.4M15.3 25.5h9.4" stroke="#3a3155" stroke-width="1.8"/><circle cx="20" cy="14.5" r="2.6" fill="#3a3155"/>',
  kapal: '<path d="M20 8.5c3.2 5.2 7.5 8.4 7.5 14.4a7.5 7.5 0 01-15 0c0-3.2 1.8-5.4 3.2-7.3.9 3 2.1 4.2 3.2 4.3-.3-4.3-.1-7.8 1.1-11.4z" fill="#f0997b"/><path d="M20 21c1.6 2.2 3 3.4 3 5.4a3 3 0 01-6 0c0-1.6 1.4-3.2 3-5.4z" fill="#fac775"/>',
  box: '<rect x="11.5" y="11.5" width="17" height="17" rx="2.5" fill="none" stroke="#85b7eb" stroke-width="2.2"/><circle cx="11.5" cy="11.5" r="2.8" fill="#e8b860"/><path d="M16 9.5h6M30.5 16v6M24 30.5h-6M9.5 24v-6" stroke="#85b7eb" stroke-width="1.4" stroke-linecap="round" opacity=".55"/>',
  b478: '<circle cx="12" cy="20" r="3.6" fill="#9fd8c4"/><circle cx="20" cy="20" r="4.6" fill="#e8b860"/><circle cx="28.5" cy="20" r="5.6" fill="#afa9ec"/><text x="12" y="21.6" font-size="4.6" text-anchor="middle" fill="#1e2340" font-family="sans-serif" font-weight="700">4</text><text x="20" y="21.8" font-size="5" text-anchor="middle" fill="#1e2340" font-family="sans-serif" font-weight="700">7</text><text x="28.5" y="22" font-size="5.4" text-anchor="middle" fill="#1e2340" font-family="sans-serif" font-weight="700">8</text>',
  silent: '<path d="M24.5 10.5a9.5 9.5 0 100 19 8 8 0 01-3.2-15.6 9 9 0 013.2-3.4z" fill="#fac775"/><circle cx="28.5" cy="13" r="1.2" fill="#e8e6f5"/><circle cx="30.5" cy="20" r=".9" fill="#e8e6f5"/><circle cx="26" cy="26.5" r="1" fill="#e8e6f5" opacity=".8"/>',
  calm: '<path d="M9 16c2.8-2.6 5.6-2.6 8.4 0s5.6 2.6 8.4 0 4.2-2 5.2-1" fill="none" stroke="#9fd8c4" stroke-width="2.2" stroke-linecap="round"/><path d="M9 21.5c2.8-2.6 5.6-2.6 8.4 0s5.6 2.6 8.4 0 4.2-2 5.2-1" fill="none" stroke="#85b7eb" stroke-width="2.2" stroke-linecap="round"/><path d="M9 27c2.8-2.6 5.6-2.6 8.4 0s5.6 2.6 8.4 0 4.2-2 5.2-1" fill="none" stroke="#afa9ec" stroke-width="2.2" stroke-linecap="round" opacity=".8"/>',
};
const brIcon = key => BR_ICONS[key] ? `<svg class="bricon" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#26315a"/>${BR_ICONS[key]}</svg>` : '';
function viewBreathe(p, part = 'all'){ return viewPractice(p, part); }
function brPart(p, part){
  if (part === 'aff'){ setTimeout(fillAff); return '<div id="affcard"></div>'; }
  if (part === 'jap') return viewJap(p);
  if (part === 'yoga') return viewYoga(p);
  if (part === 'pts') return viewPoints(p);
  if (part === 'gita') return viewGita(p);
  if (part === 'med') return viewMeds(p);
  if (part === 'snd') return viewMusic(p);
  if (part === 'sub') return viewSubliminal(p);
  const days = brDays(p), st = brStreak(p), today = localKey(new Date());
  const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const open = S.brOpen;
  const card = key => { const B = BREATHS[key], o = brOpts(key), mins = Math.max(1, Math.round(brTotal(key) / 60)), f = (S.brFold || []).includes(key);
    return `<div class="card brcard ${f ? 'open' : ''}"><div class="brhead"><button class="brsum" data-act="brfold" data-k="${key}" aria-expanded="${f}">${brIcon(key)}<span class="t"><b>${B.name}</b><span class="mute">${B.sub} · ${mins} min</span></span><span class="chev" aria-hidden="true">${f ? '⌃' : '⌄'}</span></button><button class="btn sm pri" data-act="brstart" data-k="${key}">▶ Start</button></div>
      ${B.caution ? `<p class="caution">⚠ ${B.caution}</p>` : ''}
      ${!f ? '' : `<p>${B.desc}</p>
      ${B.sound ? `<label class="mute" style="font-size:.85rem;display:flex;gap:.5rem;align-items:center">Sound <select id="brsilentbg" style="width:auto"><option value="" ${store.get(brKey('brsilentbg')) === '' ? 'selected' : ''}>Silence (bells only)</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, { k: 'in:any', name: 'Indian · surprise me' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${(store.get(brKey('brsilentbg')) ?? 'white') === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}${musicTracks().length ? `<option value="tracks" ${store.get(brKey('brsilentbg')) === 'tracks' ? 'selected' : ''}>Your music</option>` : ''}</select></label>` : ''}
      ${open === key ? `<div class="bropts">${B.defs.map(([k, l, mn, mx]) => `<label>${l}<input type="number" inputmode="decimal" data-br="${key}" data-k="${k}" min="${mn}" max="${mx}" step="${k === 'pace' ? 0.25 : 1}" value="${o[k]}"></label>`).join('')}</div>` : ''}
      <div class="row"><button class="btn sm" data-act="bradjust" data-k="${key}" aria-expanded="${open === key}">${open === key ? 'Done' : 'Adjust'}</button></div>`}</div>`; };
  return `<div class="card"><h2>Daily breathing practice · ${esc(p.name)}</h2>
    <div class="weekdots" aria-label="Last 7 days">${wk.map(d => `<span><i class="${days.has(localKey(d)) ? 'on' : ''} ${localKey(d) === today ? 'today' : ''}">${days.has(localKey(d)) ? '✓' : ''}</i>${DAYS[d.getDay()][1].slice(0, 2)}</span>`).join('')}</div>
    <p class="mute" style="margin:.2rem 0 .6rem">${st ? `${st}-day streak` : 'Practise a little every day — even 5 minutes.'}${days.has(today) ? ' · today ✓' : ''}</p>
    <details class="brset" ${S.brSetOpen ? 'open' : ''}><summary data-act="brsettog">Voice, chimes, background and reminder</summary>
    <div class="togrow"><label><input type="checkbox" data-brflag="brvoice" ${brFlag('brvoice', true) ? 'checked' : ''}> Spoken guidance</label><label>Voice <select id="brlang" style="width:auto" aria-label="Guidance language"><option value="en" ${brLang() === 'en' ? 'selected' : ''}>English</option><option value="hi" ${brLang() === 'hi' ? 'selected' : ''}>हिन्दी</option><option value="mr" ${brLang() === 'mr' ? 'selected' : ''}>मराठी</option></select></label><label><input type="checkbox" data-brflag="brchime" ${brFlag('brchime', true) ? 'checked' : ''}> Chimes</label>
      <label>Background <select id="brbg" style="width:auto"><option value="">None</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, { k: 'in:any', name: 'Indian · surprise me' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${store.get(brKey('brbg')) === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}${musicTracks().length ? `<option value="tracks" ${store.get(brKey('brbg')) === 'tracks' ? 'selected' : ''}>Your music</option>` : ''}</select></label></div>
    <p class="mute" id="brlangnote" style="font-size:.82rem;margin:.3rem 0 0">${brLangNote()}</p>
    <details style="margin-top:.5rem"><summary>Daily reminder</summary>
      <p class="mute" style="font-size:.9rem">Adds a repeating event to your phone's calendar, with an alert at that time. Tap the link in it to open the practice.</p>
      <div class="row"><input type="time" id="brtime" value="${esc(store.get(brKey('brtime')) || '07:00')}" style="width:auto"><button class="btn" data-act="brremind">Add to my calendar</button></div></details></details></div>
  <div class="brgrid">${Object.keys(BREATHS).map(card).join('')}</div>
  <p class="mute" style="font-size:.82rem;margin:.9rem .3rem">Breathe gently and never strain. If you have a medical condition, are pregnant, or feel dizzy or unwell, stop and check with your doctor or a qualified teacher.</p>`;
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  brstart: async (b, { e, a, n, i, p }) => { closeStartSheet(); speakUnlock(); startBreath(b.dataset.k); },
  bradjust: async (b, { e, a, n, i, p }) => { S.brOpen = S.brOpen === b.dataset.k ? null : b.dataset.k; render(); },
  brfold: async b => { const k = b.dataset.k, f = S.brFold || []; S.brFold = f.includes(k) ? f.filter(x => x !== k) : [...f, k]; if (!S.brFold.includes(k) && S.brOpen === k) S.brOpen = null; const y = scrollY; render(); scrollTo(0, y); },
  brsettog: async () => { S.brSetOpen = !S.brSetOpen; },
  brpause: async (b, { e, a, n, i, p }) => { brPause(); },
  brstop: async (b, { e, a, n, i, p }) => { if (S.br?.running){ if (S.br.elapsed < 30 || confirm('End this session?')) brEnd(false); } else closeBreath(); },
  brfinish: async (b, { e, a, n, i, p }) => { closeBreath(); },
  brremind: async (b, { e, a, n, i, p }) => { { const t = $('#brtime').value || '07:00'; store.set(brKey('brtime'), t); saveBlob(new Blob([reminderIcs(t, Object.keys(BREATHS))], { type: 'text/calendar' }), 'breathing-reminder.ics'); toast('Open the downloaded file and tap “Add” to put the daily reminder in your calendar', 7000); return; } },
  breath: async (b, { e, a, n, i, p }) => { S.breath = !S.breath; syncImm(); toast(S.breath ? 'Breathing guide on — the video keeps playing underneath' : 'Breathing guide off'); },
});
onChange(async e => {
  if (e.target.dataset.br){ const B = BREATHS[e.target.dataset.br], d = B.defs.find(x => x[0] === e.target.dataset.k); let v = Number(e.target.value); if (!isFinite(v)) return true; v = Math.min(d[3], Math.max(d[2], v)); e.target.value = v; setBrOpt(e.target.dataset.br, e.target.dataset.k, v); render(); return true; }
});
onChange(async e => {
  if (e.target.dataset.brflag){ store.set(brKey(e.target.dataset.brflag), e.target.checked ? '1' : '0'); return true; }
});
onChange(async e => {
  if (e.target.id === 'brbg'){ store.set(brKey('brbg'), e.target.value || null); return true; }
});
onChange(async e => {
  if (e.target.id === 'brsilentbg'){ store.set(brKey('brsilentbg'), e.target.value); return true; }
});
onChange(async e => {
  if (e.target.id === 'brtime'){ store.set(brKey('brtime'), e.target.value); return true; }
});
onChange(async e => {
  if (e.target.id === 'brlang'){ store.set(brKey('brlang'), e.target.value); $('#brlangnote').innerHTML = brLangNote(); say('Breathe in.'); return true; }
});
onAct({
  vptry: async b => { speakUnlock(); const v = pickVoice(b.dataset.fam === 'hi' ? /^hi/i : /^en/i); if (!v) return toast('No voice for that language on this device'); const u = new SpeechSynthesisUtterance(b.dataset.say); u.voice = v; u.lang = v.lang; u.rate = 0.9; speakNow(u); },
});
onChange(async e => { const m = /^vpick-(en|hi)$/.exec(e.target.id); if (!m) return false; store.set('fp_voice_' + m[1], e.target.value || null); const v = pickVoice(m[1] === 'hi' ? /^hi/i : /^en/i); toast(e.target.value ? `Using ${v?.name || 'that voice'} everywhere` : 'Choosing a voice automatically'); return true; });

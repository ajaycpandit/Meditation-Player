/* =================== AFFIRMATIONS ===================
   Original statements in four areas of life, three kinds each: thanks for what you have, the goal
   as if it's already done, and loving the action that gets you there, plus "My affirmations".
   Saved with the profile in the Drive config (p.affirm); older versions kept them in the journal (see affLoad). */
const AFF_AREAS = [
  { k: 'mine', name: 'My affirmations', icon: '🙏', c1: '#6a4fc2', c2: '#c3b1f7' },
  { k: 'health', name: 'Health', icon: '🌿', c1: '#2f8f6b', c2: '#7fd1a6' },
  { k: 'rel', name: 'Relationships', icon: '💗', c1: '#b8436a', c2: '#f2a0b8' },
  { k: 'career', name: 'Work & purpose', icon: '✨', c1: '#b27a12', c2: '#f3cf6b' },
  { k: 'money', name: 'Money & abundance', icon: '🌾', c1: '#1f7f86', c2: '#7fd6d0' }
];
/* Your own groups (a.groups in the affirmations data): same shape as the built-in ones, shown and practised the same way */
const AFF_G_ICONS = ['🕉', '🌸', '🔥', '🌙', '☀️', '🦋', '💎', '🌊', '🏡', '📿', '🎯', '🕊', '🧘', '📚', '🌻', '⭐'];
const AFF_G_COLS = [['#6a4fc2', '#c3b1f7'], ['#2f8f6b', '#7fd1a6'], ['#b8436a', '#f2a0b8'], ['#b27a12', '#f3cf6b'], ['#1f7f86', '#7fd6d0'], ['#9a3d2e', '#f0997b'], ['#3c5aa8', '#9cb8f0'], ['#6b6f2a', '#d4d88a']];
const affAreas = () => [...AFF_AREAS, ...(S.aff?.groups || []).filter(g => g && g.k && g.name)];
const AFF_KINDS = { thanks: 'Thank you', done: 'It is done', act: 'I love doing this' };
const AFF_FIELDS = [['partner', 'Partner\'s name', 'e.g. Priya'], ['weight', 'Healthy weight (kg)', 'e.g. 68'], ['role', 'Next role or milestone', 'e.g. Lead Engineer'], ['income', 'Monthly income goal', 'e.g. ₹3 lakh'], ['savings', 'Savings (% of income)', 'e.g. 25']];
const AFF_STARTER = [
  ['health', 'thanks', 'Thank you, body. Every breath, every heartbeat and every step today is a gift.'],
  ['health', 'thanks', 'I\'m grateful for a strong immune system that quietly protects me, day and night.'],
  ['health', 'done', 'I feel light, strong and proud at my healthy weight of {weight} kg.'],
  ['health', 'done', 'I wake up rested and clear, full of steady energy for the whole day.'],
  ['health', 'act', 'I love moving my body every morning: walking, stretching, breathing deeply.'],
  ['health', 'act', 'I enjoy choosing fresh, simple food that nourishes me.'],
  ['rel', 'thanks', 'Thank you for my parents and my family. Their love is the ground I stand on.'],
  ['rel', 'thanks', 'I\'m grateful for friends who understand me and lift me up.'],
  ['rel', 'done', '{partner} and I share a home full of love, respect, laughter and closeness.'],
  ['rel', 'done', 'I am at peace with myself. I like who I am and enjoy my own company.'],
  ['rel', 'act', 'I love listening fully: phone down, heart open.'],
  ['rel', 'act', 'I happily make time every week for the people who matter most.'],
  ['career', 'thanks', 'Thank you for work that lets me grow, solve problems and serve others.'],
  ['career', 'thanks', 'I\'m grateful for colleagues and clients who trust me, and whom I trust.'],
  ['career', 'done', 'I\'m celebrating my new role as {role}, earned with skill and ease.'],
  ['career', 'done', 'My work is respected, my ideas are valued, and I make a real difference.'],
  ['career', 'act', 'I love giving my full attention and my best effort to every task.'],
  ['career', 'act', 'I own my results completely. I learn, adjust and keep going.'],
  ['money', 'thanks', 'Thank you for all the money in my life and the security it gives my family.'],
  ['money', 'thanks', 'I\'m grateful that our needs are always met, with plenty left to share.'],
  ['money', 'done', 'I save {savings}% of everything I earn, and my savings grow every month.'],
  ['money', 'done', 'I earn {income} a month from work I enjoy and income that flows while I rest.'],
  ['money', 'act', 'I love creating value. Money follows the value I give.'],
  ['money', 'act', 'I manage money calmly and wisely, and I enjoy watching it grow.']
];
/* Ajay's set, from a BK Shivani video (his own transcription, grammar tidied), English and Marathi.
   Added per profile with one tap (affaddbks), into the "My affirmations" area. Marathi is worded so it
   suits anyone (mostly "… आहे" forms), since every profile can add the set. */
const AFF_BKS = [
  ['I am a powerful soul.', 'मी एक शक्तिशाली आत्मा आहे.'],
  ['I am always calm and stable, no matter what.', 'काहीही झाले तरी मी नेहमी शांत आणि स्थिर आहे.'],
  ['I am always happy, healthy and energetic.', 'मी नेहमी आनंदी, निरोगी आणि उत्साही आहे.'],
  ['I am fearless.', 'मी निर्भय आहे.'],
  ['I am confident.', 'मी आत्मविश्वासपूर्ण आहे.'],
  ['I always make quick and accurate decisions.', 'माझे निर्णय नेहमी जलद आणि अचूक असतात.'],
  ['I say no respectfully and with dignity.', 'आदराने आणि सन्मानाने \'नाही\' म्हणणे मला सहज जमते.'],
  ['I am always early, at work and wherever I go.', 'कामावर आणि जिथे जाईन तिथे, मी नेहमी वेळेआधी पोहोचणारी व्यक्ती आहे.'],
  ['I am successful in every area of my life.', 'माझ्या आयुष्याच्या प्रत्येक क्षेत्रात मी यशस्वी आहे.'],
  ['My mind and body are always perfect and healthy.', 'माझे मन आणि शरीर नेहमी परिपूर्ण आणि निरोगी आहे.'],
  ['I accept people, and people accept me.', 'मी आणि लोक एकमेकांना मनापासून स्वीकारतो.'],
  ['My family is always united.', 'माझे कुटुंब नेहमी एकसंध आहे.'],
  ['I have plenty of time, energy, money, focus, clarity and guidance.', 'माझ्याकडे भरपूर वेळ, ऊर्जा, पैसा, एकाग्रता, स्पष्टता आणि मार्गदर्शन आहे.'],
  ["I am my family's first conscious multi-millionaire.", 'मी माझ्या कुटुंबातील पहिली जाणीवपूर्वक कोट्यधीश झालेली व्यक्ती आहे.'],
  ['The past is past; it is over and finished.', 'भूतकाळ हा भूतकाळ आहे; तो संपला, पूर्ण झाला.'],
  ['From now on, only the best of the best happens for me and my family.', 'आतापासून माझ्यासाठी आणि माझ्या कुटुंबासाठी फक्त सर्वोत्तमातील सर्वोत्तमच घडते.'],
  ['I am successful in my career.', 'मी माझ्या करिअरमध्ये यशस्वी आहे.'],
  ['Success is certain for me.', 'माझे यश निश्चित आहे.'],
  ['I prosper wherever I turn.', 'मी जिकडे वळेन तिकडे माझी भरभराट होते.'],
  ['I am the most fortunate person in the whole world.', 'मी या संपूर्ण जगातील सर्वात भाग्यवान व्यक्ती आहे.'],
  ['The whole universe is my well-wisher.', 'संपूर्ण विश्व माझे हितचिंतक आहे.'],
  ['Everything always works out for me.', 'माझ्यासाठी सगळे नेहमी चांगलेच घडते.'],
  ['Day by day, in every way, I am becoming better and better.', 'दिवसेंदिवस, प्रत्येक बाबतीत, मी अधिकाधिक चांगली व्यक्ती बनत आहे.'],
  ['The rest of my life is the best of my life.', 'माझे उरलेले आयुष्य हा माझ्या आयुष्यातील सर्वोत्तम काळ आहे.'],
  ["God's peace and power surround me and my family like a circle of light.", 'परमात्म्याची शांती आणि शक्ती प्रकाशाच्या वर्तुळासारखी माझ्याभोवती आणि माझ्या कुटुंबाभोवती आहे.']
];
const affHasBks = a => a.items.some(x => x.set === 'bks');
function affAddBks(a){ AFF_BKS.forEach(([text, mr], i) => { if (!a.items.some(x => x.id === 'b' + i)) a.items.push({ id: 'b' + i, area: 'mine', kind: 'done', text, mr, on: true, fav: false, set: 'bks' }); }); }
/* language: en, mr (Marathi where there is one), or both (English with Marathi underneath) */
const affLang = () => { const l = affOpt('lang', 'en'); return ['en', 'mr', 'both'].includes(l) ? l : 'en'; };
const affMain = (it, f) => affLang() === 'mr' && it.mr?.trim() ? it.mr.trim() : affFill(it, f);
const affSub = it => affLang() === 'both' && it.mr?.trim() ? it.mr.trim() : '';
const affSeed = () => ({ items: AFF_STARTER.map(([area, kind, text], i) => ({ id: 's' + i, area, kind, text, on: true, fav: false })), fields: {}, at: 0 });
/* Affirmations are saved with the profile (the Drive config, like playlists), so they open without unlocking
   the journal. Older versions kept them inside the journal: the first time the journal is open, they move out. */
async function affLoad(){
  const p = curProfile(); if (p?.affirm?.items) return p.affirm;
  const sec = await jSec();
  if (sec && !await jReady()) return null;            // still inside a locked journal: unlock once to move them
  let old = null; try { const d = await jLoad(), x = d.days._aff; if (x && !x.del && x.items) old = x; } catch {}
  const a = old || affSeed();
  await affSave(a);
  if (old){ try { S.jData.days._aff = { del: true, at: Date.now() }; await jSave(); } catch {} toast('Affirmations moved out of the journal: no unlock needed from now on', 4500); }
  return a;
}
async function affSave(a){ a.at = Date.now(); S.aff = a; const pid = S.profileId; await saveCfg(cfg => { const pr = cfg.profiles.find(x => x.id === pid); if (pr) pr.affirm = a; }, { quiet: true }); }
const affMissing = (it, f) => [...it.text.matchAll(/\{(\w+)\}/g)].map(m => m[1]).filter(k => !String(f[k] || '').trim());
const affFill = (it, f) => it.text.replace(/\{(\w+)\}/g, (_, k) => String(f[k] || '').trim() || '…');
const affReady = (a) => a.items.filter(it => it.on && it.text.trim() && !affMissing(it, a.fields).length);
const affDays = p => new Set(profileHistory(p).filter(e => String(e.ref).startsWith('aff:') && (e.done || e.heard >= 60)).map(e => localKey(new Date(e.at))));
function affStreak(p){ const days = affDays(p); let n = 0; const d = new Date(); if (!days.has(localKey(d))) d.setDate(d.getDate() - 1); while (days.has(localKey(d))){ n++; d.setDate(d.getDate() - 1); } return n; }
const affOpt = (k, def) => store.get(`fp_aff${k}_${S.profileId}`) ?? def;
const affSetOpt = (k, v) => store.set(`fp_aff${k}_${S.profileId}`, v);
function affSpot(a){ const r = affReady(a); if (!r.length) return null; const favs = r.filter(x => x.fav), pool = favs.length >= 3 ? favs : r, d = localKey(new Date()); return pool[d.split('-').reduce((x, y) => x * 31 + Number(y), 7) % pool.length]; }
async function fillAff(){
  const box = $('#affcard'); if (!box || S.tab !== 'breathe') return;
  let a; try { a = S.aff = await affLoad(); } catch (e){ box.innerHTML = `<div class="card"><p class="warn">Couldn't open affirmations: ${esc(e.message)}</p></div>`; return; }
  if (!a){ box.innerHTML = `<div class="card affhero"><h2>✨ Affirmations</h2><p class="mute">Your affirmations are still inside your locked journal from an earlier version. Unlock the journal once and they'll move out; after that, Affirmations opens without unlocking.</p><button class="btn pri" data-act="affunlock">🔒 Unlock journal once</button></div>`; return; }
  const p = curProfile(), days = affDays(p), st = affStreak(p), today = localKey(new Date()), r = affReady(a), spot = affSpot(a), ar = spot && affAreas().find(x => x.k === spot.area);
  const wk = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
  const focus = document.activeElement?.id, sel = focus && $('#' + focus) ? [$('#' + focus).selectionStart, $('#' + focus).selectionEnd] : null;
  const count = k => r.filter(x => x.area === k).length;
  box.innerHTML = `<div class="card affhero" ${ar ? `style="--a1:${ar.c1};--a2:${ar.c2}"` : ''}>
    <div class="affglow" aria-hidden="true"></div>
    <div class="row" style="justify-content:space-between;align-items:center;position:relative"><h2 style="margin:0">✨ Affirmations</h2><span class="mute" style="font-size:.85rem">${st ? `🔥 ${st}-day streak` : ''}${days.has(today) ? ' · today ✓' : ''}</span></div>
    ${spot ? `<figure class="affspot"><figcaption>${ar.icon} ${ar.name} · today's affirmation</figcaption><blockquote>${esc(affMain(spot, a.fields))}${affSub(spot) ? `<small class="affmr">${esc(affSub(spot))}</small>` : ''}</blockquote></figure>` : `<p class="mute" style="position:relative">Turn on a few affirmations and fill in your details to begin.</p>`}
    ${!affHasBks(a) && affOpt('bksno', '0') !== '1' ? `<div class="affoffer"><p>🙏 Add the 25 affirmations from BK Shivani's video, in English and Marathi?</p><div class="row"><button class="btn sm pri" data-act="affaddbks">Add them</button><button class="btn sm" data-act="affbksno">Not now</button></div></div>` : ''}
    ${a.items.some(x => x.mr?.trim()) ? `<div class="seg afflang" role="group" aria-label="Language">${[['en', 'English'], ['mr', 'मराठी'], ['both', 'Both']].map(([k, l]) => `<button data-act="afflang" data-k="${k}" aria-pressed="${affLang() === k}">${l}</button>`).join('')}</div>` : ''}
    <div class="weekdots" aria-label="Last 7 days" style="position:relative">${wk.map(d => `<span><i class="${days.has(localKey(d)) ? 'on' : ''} ${localKey(d) === today ? 'today' : ''}">${days.has(localKey(d)) ? '✓' : ''}</i>${DAYS[d.getDay()][1].slice(0, 2)}</span>`).join('')}</div>
    <div class="row affgo">
      <button class="btn pri" data-act="affstart" data-k="quick" ${r.length ? '' : 'disabled'}>▶ Quick · one per area · ${pxFmt(pxAffSecs('quick'))}</button>
      <button class="btn" data-act="affstart" data-k="all" ${r.length ? '' : 'disabled'}>Full · ${r.length} · ${pxFmt(pxAffSecs('all'))}</button>
      ${r.some(x => x.fav) ? `<button class="btn" data-act="affstart" data-k="fav">♥ Favourites · ${r.filter(x => x.fav).length}</button>` : ''}
      <button class="btn sm" data-act="affedit" aria-expanded="${!!S.affEdit}">${S.affEdit ? 'Done' : '✎ Make them yours'}</button></div>
    <div class="affareas" role="group" aria-label="Practise one area">${affAreas().map(x => `<button style="--a1:${x.c1};--a2:${x.c2}" data-act="affstart" data-k="area:${x.k}" ${count(x.k) ? '' : 'disabled'}><span>${x.icon}</span>${esc(x.name)}<small>${count(x.k)}</small></button>`).join('')}<button class="affnewg" data-act="affgnew">＋ New group</button></div>
    ${affSettings()}
    ${S.affEdit ? affEditor(a) : ''}
  </div>${typeof affSetsHTML === 'function' ? affSetsHTML(a) : ''}`;
  if (focus && $('#' + focus)){ const el = $('#' + focus); el.focus(); try { el.setSelectionRange(...sel); } catch {} }
}
/* ---------- session settings (⚙ on the Affirmations card) ---------- */
const AFF_DEF = { reps: '3', rounds: '1', order: 'list', intro: '1', auto: '0', pace: '1', gap: '2', voice: '0', vrate: '0.9', chime: '1', tts: '', ttsmr: '' };
const affO = k => affOpt(k, AFF_DEF[k]);
function affSettings(){
  const sel = (k, label, opts, id = '') => `<label>${label}<select ${id ? `id="${id}"` : `data-affopt="${k}"`}>${opts.map(([v, l]) => `<option value="${v}" ${affO(k) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
  const tog = (k, label) => `<label class="cb"><input type="checkbox" data-affopt="${k}" ${affO(k) === '1' ? 'checked' : ''}> ${label}</label>`;
  const bg = affOpt('bg', 'in:auto');
  return `<details class="affsetbox" ${S.affSetOpen ? 'open' : ''}><summary data-act="affsettog">⚙ Session settings <span class="mute">· say each ${affO('reps')}×${affO('auto') === '1' ? ' · auto' : ''}${affO('voice') === '1' ? ' · voice' : ''}${bg ? ' · music' : ''}</span></summary>
    <div class="affsetgrid">
      <h4>Repetition</h4>
      ${sel('reps', 'Say each affirmation', [1, 2, 3, 5, 7, 11, 21].map(n => [n, n + '×']), 'affreps')}
      ${sel('rounds', 'Go through the set', [[1, 'Once'], [2, 'Twice'], [3, '3 times']])}
      ${sel('order', 'Order', [['list', 'As listed'], ['shuffle', 'Shuffled']])}
      ${tog('intro', 'Show each area’s title screen')}
      <h4>Auto mode</h4>
      ${tog('auto', 'Start in auto mode (moves on by itself)')}
      ${sel('pace', 'Speed', [['1.5', 'Slow'], ['1.2', 'Relaxed'], ['1', 'Normal'], ['0.75', 'Quick']])}
      ${sel('gap', 'Pause before the next one', [[1, '1 second'], [2, '2 seconds'], [4, '4 seconds'], [8, '8 seconds']])}
      <h4>Voice and sound</h4>
      ${tog('voice', 'Read each affirmation aloud')}
      ${(() => { if (!S.ttsHave){ S.ttsHave = new Set(); ttsScan().then(() => { if (document.querySelector('[data-affopt="tts"]')) fillAff(); }); }
        // every voice downloaded on this device (Settings → Voices or the Subliminal maker), by the language of the line
        const vx = typeof vxVoice === 'function' ? vxVoice : () => '', have = TTS_VOICES.filter(([id]) => S.ttsHave.has(id));
        const en = have.filter(([id]) => ttsLang(id) === 'en'), dv = have.filter(([id]) => ttsLang(id) !== 'en');
        const same = l => { const id = vx(l); return `As in Settings → Voices (${id ? esc(ttsName(id)) : 'phone voice'})`; };
        return sel('tts', 'Voice for English lines', [['', same('en')], ...en.map(([id]) => [id, esc(ttsName(id))])])
          + sel('ttsmr', 'Voice for मराठी lines', [['', same('mr')], ...dv.map(([id]) => [id, esc(ttsName(id))])])
          + `<p class="mute" style="font-size:.8rem;margin:.1rem 0 .4rem">${have.length ? '' : 'No voices downloaded yet. '}<button class="linkbtn" data-act="vxgo">🔊 Get or try voices</button> — English, मराठी and हिन्दी, made on this phone.</p>`; })()}
      ${sel('vrate', 'Voice speed', [['0.7', 'Slow'], ['0.8', 'Relaxed'], ['0.9', 'Normal'], ['1.05', 'Brisk']])}
      ${tog('chime', 'Chimes')}
      <label>Music <select id="affbg"><option value="" ${bg === '' ? 'selected' : ''}>None</option>${[...SOUNDS, { k: 'in:auto', name: 'Indian · for this time of day' }, { k: 'in:any', name: 'Indian · surprise me' }, ...INDIAN, ...NETSOUNDS.map(x => ({ ...x, name: '🌐 ' + x.name }))].map(x => `<option value="${x.k}" ${bg === x.k ? 'selected' : ''}>${x.name}</option>`).join('')}${musicTracks().length ? `<option value="tracks" ${bg === 'tracks' ? 'selected' : ''}>Your music</option>` : ''}</select></label>
      <label>Music volume<input type="range" id="musicvol" min="0.05" max="1" step="0.05" value="${musicVol()}"></label>
    </div><p class="mute" style="font-size:.8rem;margin:.5rem 0 0">🔊 and ⏵ at the top of a session still switch voice and auto mode on the spot.</p></details>`;
}
function affSetSum(){ const s = document.querySelector('.affsetbox summary .mute'); if (s) s.textContent = ` · say each ${affO('reps')}×${affO('auto') === '1' ? ' · auto' : ''}${affO('voice') === '1' ? ' · voice' : ''}${affOpt('bg', 'in:auto') ? ' · music' : ''}`; }
function affEditor(a){
  const area = S.affArea || (a.items.some(x => x.area === 'mine') ? 'mine' : 'health');
  const items = a.items.filter(x => x.area === area);
  const bg = affOpt('bg', 'in:auto');
  return `<div class="affedit">
    <details ${AFF_FIELDS.some(([k]) => a.items.some(it => it.on && it.text.includes('{' + k + '}')) && !String(a.fields[k] || '').trim()) ? 'open' : ''}><summary>Your details <span class="mute">(fill the blanks in your affirmations)</span></summary>
      <div class="afffields">${AFF_FIELDS.map(([k, l, ph]) => `<label>${l}<input id="aff-f-${k}" data-afff="${k}" value="${esc(a.fields[k] || '')}" placeholder="${esc(ph)}"></label>`).join('')}</div></details>
    <div class="affareatabs" role="tablist">${affAreas().map(x => `<button role="tab" aria-selected="${x.k === area}" class="${x.k === area ? 'on' : ''}" data-act="affarea" data-k="${x.k}">${x.icon} ${esc(x.name)}</button>`).join('')}<button class="affnewg" data-act="affgnew">＋ New group</button></div>
    ${a.groups?.some(g => g.k === area) ? `<p class="row" style="gap:.4rem;margin:.2rem 0 .5rem"><button class="btn sm" data-act="affgedit" data-k="${area}">✎ Edit group</button><button class="btn sm" data-act="affgdel" data-k="${area}">Delete group</button></p>` : ''}
    <ul class="affitems">${items.map(it => { const miss = affMissing(it, a.fields);
      return `<li class="${it.on ? '' : 'off'}"><div class="affrowtop"><select data-affkind="${it.id}" aria-label="Kind">${Object.entries(AFF_KINDS).map(([k, l]) => `<option value="${k}" ${it.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <span class="row" style="gap:.2rem"><button class="iconbtn" data-act="afffav" data-id="${it.id}" aria-pressed="${!!it.fav}" aria-label="Favourite">${it.fav ? '♥' : '♡'}</button><label class="affon"><input type="checkbox" data-affon="${it.id}" ${it.on ? 'checked' : ''}> On</label><button class="iconbtn" data-act="affdel" data-id="${it.id}" aria-label="Delete">✕</button></span></div>
        <textarea id="aff-t-${it.id}" data-afft="${it.id}" rows="2" aria-label="Affirmation">${esc(it.text)}</textarea>
        ${it.mr != null || it.area === 'mine' ? `<textarea id="aff-m-${it.id}" data-affmr="${it.id}" rows="2" lang="mr" aria-label="Affirmation in Marathi" placeholder="मराठी (optional)">${esc(it.mr || '')}</textarea>` : ''}
        ${miss.length ? `<p class="affmiss">Fill in ${miss.map(k => AFF_FIELDS.find(f => f[0] === k)?.[1] || k).join(', ')} under <b>Your details</b> to include this one.</p>` : ''}</li>`; }).join('')}</ul>
    ${area === 'mine' && !affHasBks(a) ? `<p><button class="btn sm" data-act="affaddbks">🙏 Add the 25 from BK Shivani's video</button></p>` : ''}
    <form class="row" id="affaddform"><select id="affaddkind" aria-label="Kind">${Object.entries(AFF_KINDS).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select><input id="affaddtext" placeholder="Write your own…" aria-label="New affirmation" style="flex:1;min-width:12rem"><button class="btn sm">Add</button></form>
    <details class="afftips"><summary>How to write a strong affirmation</summary><ul class="steps">
      <li><b>Start with thanks</b> for what you already have. Gratitude is the warm-up.</li>
      <li><b>Say the goal as if it's done</b>, in the present tense, and be specific: "I am…", "I have…", not "I want…" or "I will…".</li>
      <li><b>Name the result, not the how.</b> Leave the method out.</li>
      <li><b>Add a feeling</b>: proud, light, calm, grateful. Ask what you'll feel the day it's true.</li>
      <li><b>Love the action.</b> For every goal, add "I love…" about the habit that gets you there.</li>
      <li><b>Stay positive</b>: "I am calm" works better than "I am not stressed".</li>
      <li><b>Say it with energy</b>, out loud if you can, and feel it for a moment.</li></ul></details>
    <p style="margin:.6rem 0 0"><button class="btn sm" data-act="affreset">Bring back the starter set</button></p></div>`;
}
/* ---------- the session ---------- */
function affBuild(mode, a){
  const r = affReady(a);
  let list = mode === 'fav' ? r.filter(x => x.fav) : mode.startsWith('area:') ? r.filter(x => x.area === mode.slice(5)) : r;
  if (mode === 'quick'){ const d = localKey(new Date()), seed = d.split('-').reduce((x, y) => x * 31 + Number(y), 3); list = affAreas().map(ar => { const xs = r.filter(x => x.area === ar.k), f = xs.filter(x => x.fav); const pool = f.length ? f : xs; return pool[seed % (pool.length || 1)]; }).filter(Boolean); }
  const order = { thanks: 0, done: 1, act: 2 };
  return affAreas().flatMap(ar => list.filter(x => x.area === ar.k).sort((x, y) => order[x.kind] - order[y.kind]));
}
function affStart(mode, over = {}){   // over: { auto, voice } for this session only (the sets' ▶ Play)
  const a = S.aff; if (!a) return; focusStart('affirm');
  let list = affBuild(mode, a); if (!list.length) return toast('Nothing to practise there yet');
  if (affO('order') === 'shuffle') list = affAreas().flatMap(ar => list.filter(x => x.area === ar.k).map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]));
  const rounds = Number(affO('rounds')) || 1; if (rounds > 1) list = Array.from({ length: rounds }, () => list).flat();
  ac(); if ('speechSynthesis' in window) try { speechSynthesis.getVoices(); } catch {} if (affOpt('voice', '0') === '1' || over.voice){ speakUnlock(); if (affO('tts') || (typeof vxPrefs === 'function' && Object.values(vxPrefs()).some(Boolean))) affAudUnlock(); }
  S.af = { list, i: -1, rep: 0, reps: Number(affO('reps')), auto: affO('auto') === '1', voice: affO('voice') === '1', start: Date.now(), mode, seen: 0, area: null, ...over };
  $('#afs').hidden = false; document.body.style.overflow = 'hidden'; $('#afs-done').hidden = true; $('.afs-main').hidden = false;
  affSyncToggles(); wakeOn();
  const bg = affOpt('bg', 'in:auto'); if (bg && !S.music) startMusic(bg, true);
  affChime(396, 3, 0.14); affNext(1);
}
const affChime = (...x) => { if (affO('chime') === '1') chime(...x); };
function affSyncToggles(){ const f = S.af; $('#afs-voice').setAttribute('aria-pressed', f.voice); $('#afs-voice').classList.toggle('on', f.voice); $('#afs-auto').setAttribute('aria-pressed', f.auto); $('#afs-auto').classList.toggle('on', f.auto); }
function affNext(dir = 1){
  const f = S.af; if (!f) return; clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {} affAudStop();
  f.i += dir; f.rep = 0;
  if (f.i < 0) f.i = 0;
  if (f.i >= f.list.length) return affEnd(true);
  f.seen = Math.max(f.seen, f.i + 1);
  const it = f.list[f.i], ar = affAreas().find(x => x.k === it.area), box = $('#afs');
  box.style.setProperty('--a1', ar.c1); box.style.setProperty('--a2', ar.c2);
  $('#afs-prog').innerHTML = f.list.map((x, j) => `<i class="${j < f.i ? 'done' : j === f.i ? 'cur' : ''}"></i>`).join('');
  const show = () => {
    $('#afs-intro').hidden = true; $('.afs-card').hidden = false;
    $('#afs-area').textContent = `${ar.icon} ${ar.name}`;
    $('#afs-kind').textContent = it.area === 'mine' ? '' : AFF_KINDS[it.kind];
    const text = affMain(it, S.aff.fields), sub = affSub(it);
    $('#afs-text').innerHTML = text.split(/\s+/).map((w, j) => `<span style="animation-delay:${(0.15 + j * 0.11).toFixed(2)}s">${esc(w)}</span>`).join(' ') + (sub ? `<small class="afs-mr">${esc(sub)}</small>` : '');
    $('#afs-text').setAttribute('aria-label', text);
    $('#afs-fav').textContent = it.fav ? '♥' : '♡'; $('#afs-fav').setAttribute('aria-pressed', !!it.fav);
    affReps();
    if (f.auto && f.voice) setTimeout(() => { if (S.af === f && f.list[f.i] === it) affAuto(text); }, 500);   // auto + voice: each step waits for the voice to finish
    else { if (f.voice) setTimeout(() => affSay(text).then(() => sub && S.af === f && f.list[f.i] === it ? affSay(sub) : null), 500); if (f.auto) affAuto(text); }
  };
  if (f.area !== it.area && dir > 0 && affO('intro') === '1'){
    f.area = it.area; $('.afs-card').hidden = true; const intro = $('#afs-intro'); intro.hidden = false;
    intro.innerHTML = `<div class="afs-introic">${ar.icon}</div><h2>${ar.name}</h2><p>${f.list.filter(x => x.area === it.area).length} ${f.list.filter(x => x.area === it.area).length === 1 ? 'affirmation' : 'affirmations'} · breathe in, and feel it</p>`;
    intro.classList.remove('in'); void intro.offsetWidth; intro.classList.add('in');
    if (f.voice) affSay(ar.name);
    S.afT = setTimeout(show, 2600);
  } else { f.area = it.area; const c = $('.afs-card'); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); show(); }
}
/* Auto-play. Without a voice: a pause sized to the line. With a voice: say it, wait until the voice has finished
   (a downloaded voice can take a moment to make a line the first time), then a short pause before the next repetition
   or line, so nothing is cut off mid-sentence. A safety timer moves on if the voice never reports the end. */
function affAuto(text){
  const f = S.af; if (!f) return; const words = text.split(/\s+/).length, pace = Number(affO('pace')) || 1; clearTimeout(S.afT);
  const est = (1600 + words * 420) * pace * (f.voice ? 0.9 / (Number(affO('vrate')) || 0.9) : 1);
  if (!f.voice){ S.afT = setTimeout(() => { if (S.af !== f || !f.auto) return; affSaid(); if (f.rep < f.reps) affAuto(text); }, est); return; }
  const turn = S.affTurn = (S.affTurn || 0) + 1; let fired = false;
  const after = () => { if (fired) return; fired = true; clearTimeout(guard);
    if (S.af !== f || !f.auto || turn !== S.affTurn) return;
    affWarm(f.list[f.i + 1]);   // make the next line while this pause runs
    S.afT = setTimeout(() => { if (S.af !== f || !f.auto || turn !== S.affTurn) return; affSaid(); if (f.rep < f.reps) affAuto(text); }, 1000 * pace);
  };
  const vxOn = typeof vxPrefs === 'function' && Object.values(vxPrefs()).some(id => id && S.ttsHave?.has(id));
  const dl = vxOn || !!(affO('tts') && S.ttsHave?.has(affO('tts')) && !/[\u0900-\u097F]/.test(text));
  const sub = affSub(f.list[f.i]) || '';   // "Both": the Marathi line is read after the English one
  const guard = setTimeout(after, (dl ? Math.max(est * 2.5, 25000) : est * 1.5 + 1500) * (sub ? 2 : 1));   // a downloaded voice may need time to make the line; the phone's voice sometimes never reports the end
  affSay(text).then(() => sub && S.af === f && turn === S.affTurn ? affSay(sub) : null).then(after, after);
}
/* make the next line's clip ahead of time with the downloaded voice, so it starts without a wait */
function affWarm(it){
  const id = affO('tts'); if (!it || !id || !S.ttsHave?.has(id) || /[\u0900-\u097F]/.test(affMain(it, S.aff.fields))) return;
  const t = affMain(it, S.aff.fields); S.affWarmP = (S.affWarmP || Promise.resolve()).then(() => ttsLine(id, { key: 'aff' + affHash(t), text: t })).catch(() => {});
}
function affReps(){ const f = S.af; $('#afs-reps').innerHTML = [...Array(f.reps)].map((_, j) => `<i class="${j < f.rep ? 'on' : ''}"></i>`).join(''); $('#afs-saidl').innerHTML = f.rep >= f.reps ? 'Next ›' : f.reps > 1 ? `I said it <small>${f.rep + 1} of ${f.reps}</small>` : 'I said it'; }
function affSaid(){
  const f = S.af; if (!f) return;
  if (f.rep >= f.reps) return affNext(1);
  f.rep++; affReps(); try { navigator.vibrate?.(20); } catch {}
  const ring = $('#afs-pulse'); ring.classList.remove('go'); void ring.offsetWidth; ring.classList.add('go');
  affChime([432, 486, 528][Math.min(2, f.rep - 1)], 2.2, 0.13);
  if (f.rep >= f.reps){ clearTimeout(S.afT); S.afT = setTimeout(() => { if (S.af === f && f.rep >= f.reps) affNext(1); }, f.auto ? (Number(affO('gap')) || 2) * 1000 : 1400); }
}
/* reading aloud in a downloaded voice: made on this phone the first time, then kept (IndexedDB subtts_<voice>_aff<hash>) */
const affHash = t => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h << 5) + h + t.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
function affAudUnlock(){ try { const a = S.affAud ||= new Audio(); a.src = URL.createObjectURL(encodeWav({ data: new Float32Array(800), sampleRate: 8000 })); a.play().catch(() => {}); } catch {} }
function affAudStop(){ try { S.affAud?.pause(); } catch {} S.affSayN = (S.affSayN || 0) + 1; }
async function affSayTts(t, id){   // resolves true when the line has been spoken (or was cancelled), false if the voice failed
  const n = S.affSayN = (S.affSayN || 0) + 1;
  try { await (S.affWarmP || Promise.resolve());   // don't run two clips through the voice at once
    const blob = await ttsLine(id, { key: 'aff' + affHash(t), text: t }); if (n !== S.affSayN || !S.af?.voice) return true;
    const a = S.affAud ||= new Audio(); a.src = URL.createObjectURL(blob); a.playbackRate = (Number(affO('vrate')) || 0.9) / 0.9; a.preservesPitch = a.webkitPreservesPitch = true;
    const done = new Promise(r => { a.onended = () => r(); a.onerror = () => r(); });
    await a.play(); await Promise.race([done, new Promise(r => { const chk = setInterval(() => { if (n !== S.affSayN){ clearInterval(chk); r(); } }, 300); a.addEventListener('ended', () => clearInterval(chk), { once: true }); })]);
    return true; }
  catch { return false; }
}
function affSay(t){   // a promise that resolves when the line has been spoken
  const vx = typeof vxVoice === 'function' ? vxVoice : () => '';
  const pick = k => { const v = affO(k); return v && S.ttsHave?.has(v) ? v : ''; };
  const mr = /[\u0900-\u097F]/.test(t), id = mr ? (pick('ttsmr') || vx('mr') || vx('hi') || (S.ttsHave?.has('ne_NP-google-medium') && affO('tts') === 'ne_NP-google-medium' ? 'ne_NP-google-medium' : '')) : (pick('tts') || vx('en'));
  if (id && S.ttsHave?.has(id)) return affSayTts(t, id).then(ok => ok ? undefined : affSaySys(t));   // falls back to the iPhone voice if the downloaded one fails
  return affSaySys(t);
}
function affSaySys(t){ if (!('speechSynthesis' in window)) return Promise.resolve(); return new Promise(done => { try { const u = new SpeechSynthesisUtterance(t), mr = /[\u0900-\u097F]/.test(t); u.onend = u.onerror = () => done(); u.rate = (Number(affO('vrate')) || 0.9) * (mr ? 0.95 : 1); u.pitch = 1;
  const v = mr ? brVoiceFor('mr') : speechSynthesis.getVoices().find(v => /en-(IN|GB)/.test(v.lang)) || speechSynthesis.getVoices().find(v => /^en/.test(v.lang)); if (v){ u.voice = v; u.lang = v.lang; } else if (mr) u.lang = 'mr-IN'; speakNow(u); } catch { done(); } }); }
function affEnd(completed){
  const f = S.af; if (!f) return; focusEnd(); clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {} affAudStop();
  const secs = Math.round((Date.now() - f.start) / 1000), n = completed ? f.list.length : f.seen;
  if ((completed || secs >= 20) && n){ const e = { id: uid(), at: new Date(f.start).toISOString(), ref: 'aff:' + f.mode, title: 'Affirmations', num: null, heard: secs, dur: secs, done: completed };
    const key = pendKey(); store.set(key, JSON.stringify([...readPending(key), e].slice(-500))); scheduleHistFlush(); noteRunEntry(e); }
  if (S.music?.withBreath) setTimeout(() => { if (S.music?.withBreath && !S.af?.running) stopMusic(); }, completed ? 6000 : 0);
  wakeOff();
  if (!completed && secs < 20){ affClose(); return; }
  f.running = false;
  affChime(528, 4, 0.16); setTimeout(() => affChime(660, 4, 0.12), 350); setTimeout(() => affChime(792, 5, 0.1), 700);
  $('.afs-main').hidden = true; $('#afs-done').hidden = false; $('#afs-prog').innerHTML = '';
  const p = curProfile(), st = affStreak(p) || 1;
  $('#afs-sum').innerHTML = `<b>${n}</b> ${n === 1 ? 'affirmation' : 'affirmations'} · <b>${Math.max(1, Math.round(secs / 60))}</b> min${st > 1 ? ` · <b>${st}</b>-day streak 🔥` : ''}`;
  const burst = $('#afs-burst'); burst.innerHTML = [...Array(18)].map((_, j) => `<i style="--r:${j * 20}deg;--d:${(j % 3) * 0.12}s"></i>`).join(''); burst.classList.remove('go'); void burst.offsetWidth; burst.classList.add('go');
}
function affClose(){ $('#afs').hidden = true; document.body.style.overflow = ''; clearTimeout(S.afT); try { speechSynthesis.cancel(); } catch {} affAudStop(); S.af = null; wakeOff(); if (S.run?.length) maybeReflect(); render(); }
document.addEventListener('toggle', e => { if (e.target.classList?.contains('trcard')) S.trCardOpen = e.target.open; else if (e.target.classList?.contains('trpanel')) S.trOpen = e.target.open ? (S.jDate || localKey(new Date())) : null; else if (e.target.id === 'jbrowse') S.jBrowse = e.target.open; else if (e.target.classList?.contains('jsecd')) S.jSecOpen = e.target.open; }, true);
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeStartSheet(); });
document.addEventListener('keydown', e => { if (!S.af || $('#afs').hidden || !$('#afs-done').hidden) return;
  if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'Enter'){ if (e.target.closest?.('button') && e.key !== 'ArrowRight') return; e.preventDefault(); affSaid(); }
  else if (e.key === 'ArrowLeft'){ e.preventDefault(); affNext(-1); } else if (e.key === 'Escape') affEnd(false); });

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  affunlock: async (b, { e, a, n, i, p }) => { S.tab = 'journal'; render(); },
  affedit: async (b, { e, a, n, i, p }) => { S.affEdit = !S.affEdit; fillAff(); },
  affarea: async (b, { e, a, n, i, p }) => { S.affArea = b.dataset.k; fillAff(); },
  affstart: async (b, { e, a, n, i, p }) => { affStart(b.dataset.k); },
  affaddbks: async () => { const a = S.aff; if (!a) return; affAddBks(a); S.affArea = 'mine'; try { await affSave(a); toast('Added 25 affirmations to My affirmations'); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); },
  affbksno: async () => { affSetOpt('bksno', '1'); fillAff(); },
  afflang: async b => { affSetOpt('lang', b.dataset.k); fillAff(); },
  afffav: (...x) => ACTS['affreset'](...x),
  affdel: (...x) => ACTS['affreset'](...x),
  affreset: async (b, { e, a, n, i, p }) => { { const a = S.aff; if (!a) return;
    if (b.dataset.act === 'affreset'){ if (!confirm('Bring back the starter affirmations? Your own ones stay; edited starter ones go back to the original wording.')) return; const seed = affSeed(); a.items = [...seed.items.map(x => ({ ...x, fav: a.items.find(y => y.id === x.id)?.fav || false })), ...a.items.filter(x => !x.id.startsWith('s'))]; }
    else { const it = a.items.find(x => x.id === b.dataset.id); if (!it) return; if (b.dataset.act === 'afffav') it.fav = !it.fav; else { if (!confirm('Delete this affirmation?')) return; a.items = a.items.filter(x => x !== it); } }
    try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); return; } },
  afssaid: async (b, { e, a, n, i, p }) => { affSaid(); },
  afsprev: async (b, { e, a, n, i, p }) => { affNext(-1); },
  afsstop: async (b, { e, a, n, i, p }) => { if (S.af && $('#afs-done').hidden) affEnd(false); else affClose(); },
  afsclose: async (b, { e, a, n, i, p }) => { affClose(); },
  afsjournal: async (b, { e, a, n, i, p }) => { if (S.jm) japClose(); else affClose(); S.tab = 'journal'; S.jDate = null; render(); },
  affsettog: async () => { S.affSetOpen = !S.affSetOpen; },
  afsvoice: async (b, { e, a, n, i, p }) => { S.af.voice = !S.af.voice; affSetOpt('voice', S.af.voice ? '1' : '0'); affSyncToggles(); if (!S.af.voice){ try { speechSynthesis.cancel(); } catch {} affAudStop(); } else if (affO('tts')) affAudUnlock(); },
  afsauto: async (b, { e, a, n, i, p }) => { S.af.auto = !S.af.auto; affSetOpt('auto', S.af.auto ? '1' : '0'); affSyncToggles(); clearTimeout(S.afT); if (S.af.auto && $('#afs-intro').hidden) affAuto($('#afs-text').getAttribute('aria-label') || ''); },
  afsfav: async (b, { e, a, n, i, p }) => { { const it = S.af?.list[S.af.i]; if (!it) return; const real = S.aff.items.find(x => x.id === it.id); if (real){ real.fav = !real.fav; it.fav = real.fav; b.textContent = real.fav ? '♥' : '♡'; b.setAttribute('aria-pressed', real.fav); if (real.fav) chime(660, 1.4, 0.1); try { await affSave(S.aff); } catch {} } return; } },
});
onChange(async e => {
  if (e.target.dataset?.affon || e.target.dataset?.affkind){ const a = S.aff, t = e.target, it = a?.items.find(x => x.id === (t.dataset.affon || t.dataset.affkind)); if (!it) return true;
    if (t.dataset.affon) it.on = t.checked; else it.kind = t.value; try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } fillAff(); return true; }
});
onChange(async e => {
  if (e.target.id === 'affbg' || e.target.id === 'affreps'){ affSetOpt(e.target.id === 'affbg' ? 'bg' : 'reps', e.target.value); affSetSum(); return true; }
  if (e.target.dataset?.affopt){ const t = e.target; affSetOpt(t.dataset.affopt, t.type === 'checkbox' ? (t.checked ? '1' : '0') : t.value); affSetSum(); return true; }
});

/* New / edit group: name, icon and colours, with a live preview */
const affGKeep = () => { if (S.affG && $('#affgname')) S.affG.name = $('#affgname').value; };
function affGRedraw(){ const d = S.affG; affGroupDlg(d.k, d); }
function affGroupDlg(k, keep){
  const g = (S.aff.groups || []).find(x => x.k === k), d = S.affG = keep || { k: g?.k || '', name: g?.name || '', icon: g?.icon || AFF_G_ICONS[0], col: g ? AFF_G_COLS.findIndex(c => c[0] === g.c1) : (S.aff.groups || []).length % AFF_G_COLS.length };
  if (d.col < 0) d.col = 0;
  let dl = $('#affgdlg'); if (!dl){ dl = document.createElement('dialog'); dl.id = 'affgdlg'; document.body.appendChild(dl); }
  dl.innerHTML = `<h2>${g ? 'Edit group' : 'New affirmation group'}</h2>
    <label class="affglbl">Name<input id="affgname" maxlength="32" placeholder="e.g. Spiritual growth" value="${esc(d.name)}"></label>
    <p class="affglbl">Icon</p><div class="affgics" role="radiogroup" aria-label="Icon">${AFF_G_ICONS.map(ic => `<button type="button" role="radio" data-act="affgicon" data-k="${ic}" aria-checked="${ic === d.icon}">${ic}</button>`).join('')}</div>
    <p class="affglbl">Colour</p><div class="affgcols" role="radiogroup" aria-label="Colour">${AFF_G_COLS.map(([a1, a2], i) => `<button type="button" role="radio" data-act="affgcol" data-k="${i}" aria-checked="${i === d.col}" aria-label="Colour ${i + 1}" style="background:linear-gradient(135deg,${a1},${a2})"></button>`).join('')}</div>
    <div class="affareas affgprev"><button type="button" tabindex="-1" style="--a1:${AFF_G_COLS[d.col][0]};--a2:${AFF_G_COLS[d.col][1]}"><span>${d.icon}</span><b id="affgpn">${esc(d.name || 'New group')}</b><small>${g ? S.aff.items.filter(it => it.area === g.k).length : 0}</small></button></div>
    <div class="row" style="justify-content:flex-end"><button class="btn" data-act="affgcancel">Cancel</button><button class="btn pri" data-act="affgsave">${g ? 'Save' : 'Create group'}</button></div>`;
  if (!dl.open){ dl.showModal(); setTimeout(() => $('#affgname')?.focus(), 50); }
}
document.addEventListener('input', e => { if (e.target.id === 'affgname' && S.affG){ S.affG.name = e.target.value; const n = $('#affgpn'); if (n) n.textContent = e.target.value.trim() || 'New group'; } });
onAct({
  affgnew: async () => affGroupDlg(''),
  affgedit: async b => affGroupDlg(b.dataset.k),
  affgicon: async b => { affGKeep(); S.affG.icon = b.dataset.k; affGRedraw(); },
  affgcol: async b => { affGKeep(); S.affG.col = Number(b.dataset.k); affGRedraw(); },
  affgcancel: async () => { $('#affgdlg')?.close(); S.affG = null; },
  affgsave: async () => {
    const d = S.affG, a = S.aff; if (!d || !a) return; const name = ($('#affgname')?.value || d.name).trim();
    if (!name) return toast('Give the group a name');
    if (affAreas().some(x => x.k !== d.k && x.name.toLowerCase() === name.toLowerCase())) return toast('There is already a group with that name');
    a.groups = Array.isArray(a.groups) ? a.groups : [];
    const [c1, c2] = AFF_G_COLS[d.col] || AFF_G_COLS[0], g = a.groups.find(x => x.k === d.k);
    if (g) Object.assign(g, { name, icon: d.icon, c1, c2 }); else { const k = 'g' + uid(); a.groups.push({ k, name, icon: d.icon, c1, c2 }); S.affArea = k; S.affEdit = true; }
    $('#affgdlg')?.close(); S.affG = null; await affSave(a); fillAff(); toast(g ? 'Group saved' : `“${name}” created · add its affirmations below`);
  },
  affgdel: async b => {
    const a = S.aff, g = (a.groups || []).find(x => x.k === b.dataset.k); if (!g) return;
    const n = a.items.filter(it => it.area === g.k).length;
    if (!confirm(`Delete the group “${g.name}”?${n ? ` Its ${n} affirmation${n === 1 ? '' : 's'} move to My affirmations.` : ''}`)) return;
    a.items.forEach(it => { if (it.area === g.k) it.area = 'mine'; }); a.groups = a.groups.filter(x => x !== g); S.affArea = 'mine';
    await affSave(a); fillAff(); toast('Group deleted');
  },
});

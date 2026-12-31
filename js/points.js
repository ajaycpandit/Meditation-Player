/* ---------- Jeevan Sutra (जीवन सूत्र): personal principles to live by, per profile ----------
   A card with one point comes up when you open the app (★ points come up more often); the whole list is on
   Practice → Jeevan Sutra, laid out in sections, in English and Marathi, and fully editable (add, change, star,
   drag to reorder, add sections). Saved with the profile in your Drive config, so it's on every device. */

const PT_LANGS = [['both', 'Both'], ['en', 'English'], ['mr', 'मराठी']];
const ptLang = () => { const v = store.get('fp_ptlang'); return PT_LANGS.some(x => x[0] === v) ? v : 'both'; };
const ptId = () => Math.random().toString(36).slice(2, 9);
function ptDefaults(){
  const sec = (en, mr, items) => ({ id: ptId(), en, mr, card: true, items: items.map(([e, m, star]) => ({ id: ptId(), en: e, mr: m, ...(star ? { star: true } : {}) })) });
  return { card: true, sections: [
    sec('Things to remember', 'लक्षात ठेवण्याच्या गोष्टी', [
      ['Be in awareness — analyze and observe the situation.', 'जागरूक राहा — परिस्थितीचे निरीक्षण आणि विश्लेषण करा.'],
      ['Act wisely — don\'t react; think before you act.', 'शहाणपणाने वागा — प्रतिक्रिया देऊ नका; कृतीपूर्वी विचार करा.'],
      ['Go inside — spend time with yourself.', 'अंतर्मुख व्हा — स्वतःसोबत वेळ घालवा.'],
      ['Gratitude, Ajapajap.', 'कृतज्ञता, अजपाजप.'],
      ['Surrender.', 'समर्पण.'],
      ['Don\'t judge anyone.', 'कोणालाही जज करू नका.'],
      ['Don\'t form opinions or make decisions.', 'कोणतेही मत बनवू नका, निर्णय घेऊ नका.'],
      ['Stop the mental chatter / overthinking.', 'मनातील बडबड / अतिविचार थांबवा.', true],
      ['Dream big.', 'मोठी स्वप्ने पाहा.'],
      ['Focus on self-growth.', 'आत्मविकासावर लक्ष केंद्रित करा.'],
      ['Align body, mind and soul.', 'शरीर, मन आणि आत्मा यांचा मेळ साधा.'],
      ['Stay neutral — calm yourself down.', 'तटस्थ राहा — स्वतःला शांत करा.'],
      ['Don\'t get stuck in 3D.', '3D मध्ये अडकू नका.'],
    ]),
    sec('Remember', 'लक्षात ठेवा', [
      ['Believing in yourself is the first secret to success.', 'स्वतःवर विश्वास ठेवणे हे यशाचे पहिले रहस्य आहे.', true],
      ['Meditate without getting caught up in society, sect or custom.', 'समाज, पंथ, रूढी न अडकता ध्यान.'],
      ['Don\'t dwell on what people think.', 'लोकांचा विचार न करणे.'],
    ]),
    { ...sec('The six inner enemies', 'षड्रिपू', [
      ['Desire', 'काम'], ['Anger', 'क्रोध'], ['Greed', 'लोभ'], ['Attachment', 'मोह'], ['Pride', 'मद'], ['Jealousy', 'मत्सर'],
    ]), oneCard: true },
    sec('Stop', 'बंद', [
      ['Digging for more information.', 'अधिक माहिती काढणं.'],
      ['Prying / following up on others.', 'माग घेणं.'],
      ['Over-analysing.', 'अतिचिकित्सा.'],
      ['Distrust.', 'अविश्वास.'],
      ['Too much curiosity.', 'अति उत्सुकता.'],
    ]),
  ] };
}
// first run of this version: every existing profile starts with the list (each can edit it, or turn the card off)
async function ptSeed(){
  if (!S.cfg || S.ptSeeding || (S.cfg.pointsSeeded && S.cfg.ptRename1 && S.cfg.ptOneCard1)) return;
  S.ptSeeding = true;
  await saveCfg(cfg => {
    if (!cfg.pointsSeeded) for (const pr of cfg.profiles || []) if (!pr.points) pr.points = ptDefaults();
    cfg.pointsSeeded = true;
    if (!cfg.ptRename1){   // the first section's title changed to "Things to remember" (only where it still has the old title)
      for (const pr of cfg.profiles || []) for (const sec of pr.points?.sections || []) if (sec.en === 'Tips for the 11:11 Portal'){ sec.en = 'Things to remember'; if (sec.mr === '११:११ पोर्टलसाठी सूचना') sec.mr = 'लक्षात ठेवण्याच्या गोष्टी'; }
      cfg.ptRename1 = true;
    }
    if (!cfg.ptOneCard1){ for (const pr of cfg.profiles || []) for (const sec of pr.points?.sections || []) if (sec.mr === 'षड्रिपू' || sec.en === 'The six inner enemies') sec.oneCard = true; cfg.ptOneCard1 = true; }
  });
  S.ptSeeding = false;
}
const ptData = (p = curProfile()) => p?.points || null;
const ptText = (x, big) => { const L = ptLang(), en = esc(x.en || ''), mr = esc(x.mr || '');
  if (L === 'en' || !mr) return `<span class="pt-en">${en || mr}</span>`;
  if (L === 'mr' || !en) return `<span class="pt-mr ${big ? 'solo' : ''}">${mr || en}</span>`;
  return `<span class="pt-en">${en}</span><span class="pt-mr">${mr}</span>`; };
const ptSecTitle = sec => { const L = ptLang(); return esc(L === 'mr' ? sec.mr || sec.en : L === 'en' ? sec.en || sec.mr : [sec.en, sec.mr].filter(Boolean).join(' · ')); };

/* ---- the card ---- */
function ptCardsOf(sec){ return sec.oneCard ? (sec.items.length ? [{ it: { id: 'all:' + sec.id, group: true, star: sec.items.some(i => i.star) }, sec }] : []) : sec.items.map(it => ({ it, sec })); }
const ptAllCards = (d, onlyCard) => d.sections.filter(s => !onlyCard || s.card !== false).flatMap(ptCardsOf);
function ptCycle(d){   // the order cards come up in: each point once, with ★ points slotted in about every third card
  const all = ptAllCards(d, true);
  const star = all.filter(x => x.it.star), rest = all.filter(x => !x.it.star);
  if (!rest.length) return star;
  const out = []; let k = 0;
  rest.forEach((x, i) => { out.push(x); if (star.length && (i + 1) % 3 === 0) out.push(star[k++ % star.length]); });
  while (k < star.length) out.push(star[k++]);
  return out;
}
/* the opening card draws from a shuffled deck: every point once per round, ★ points twice; reshuffled each round */
function ptShuffle(a){ for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function ptDeck(d, fresh = false){
  const elig = ptAllCards(d, true);
  if (!elig.length) return null;
  const byId = new Map(elig.map(x => [x.it.id, x]));
  let st = null; try { st = JSON.parse(store.get(prefKey('ptdeck')) || 'null'); } catch {}
  const same = st && Array.isArray(st.ids) && st.ids.every(id => byId.has(id)) && new Set(st.ids).size === byId.size;
  if (fresh || !same || st.i >= st.ids.length){
    const last = same ? st.ids[st.i - 1] : null;
    let ids = ptShuffle([...elig.map(x => x.it.id), ...elig.filter(x => x.it.star).map(x => x.it.id)]);
    for (let k = 1; k < ids.length; k++) if (ids[k] === ids[k - 1]){ const m = ids.findIndex((v, q) => q > k && v !== ids[k]); if (m > 0) [ids[k], ids[m]] = [ids[m], ids[k]]; }   // no ★ twice in a row
    if (ids.length > 1 && ids[0] === last) ids.push(ids.shift());
    st = { ids, i: 0 };
  }
  return { st, deck: st.ids.map(id => byId.get(id)) };
}
function ptShow(start, all = false, list = null){
  const d = ptData(); if (!d) return;
  const deck = list || (all ? ptAllCards(d) : ptCycle(d)); if (!deck.length) return;
  S.ptDeck = deck; S.ptAt = ((start ?? 0) % deck.length + deck.length) % deck.length; S.ptAll = all || !!list; S.ptOpening = false;
  let g = $('#ptcard'); if (!g){ g = document.createElement('dialog'); g.id = 'ptcard'; g.setAttribute('aria-label', 'Reminder'); document.body.appendChild(g);
    g.addEventListener('click', e => { if (e.target === g) ptClose(); });
    let sx = null; g.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    g.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) ptStep(dx < 0 ? 1 : -1); });
    g.addEventListener('cancel', e => { e.preventDefault(); ptClose(); });
    g.addEventListener('close', () => ytCardClosed()); }
  ptPaint(); if (!g.open){ ytCardOpened(); g.showModal(); }
}
function ptPaint(){
  const g = $('#ptcard'), x = S.ptDeck?.[S.ptAt]; if (!g || !x) return;
  const n = S.ptAll ? S.ptDeck.length : new Set(S.ptDeck.map(y => y.it.id)).size;
  g.innerHTML = `<div class="ptc ${x.it.star ? 'star' : ''}">
    <button class="iconbtn ptx" data-act="ptclose" aria-label="Close">✕</button>
    <div class="ptc-sec">${x.it.star ? '<span class="ptstar" aria-label="Important">★</span> ' : ''}${ptSecTitle(x.sec)}</div>
    <div class="ptc-text ${x.it.group ? 'group' : ''}" aria-live="polite">${x.it.group ? `<ol class="ptgroup">${x.sec.items.map(i => `<li class="${i.star ? 'star' : ''}">${ptText(i)}</li>`).join('')}</ol>` : ptText(x.it, true)}</div>
    <div class="ptc-nav"><button class="iconbtn" data-act="ptprev" aria-label="Previous">‹</button>
      <span class="mute">${S.ptAll ? `${S.ptAt + 1} of ${S.ptDeck.length}` : `${n} point${n === 1 ? '' : 's'}`}</span>
      <button class="iconbtn" data-act="ptnext" aria-label="Next">›</button></div>
    <div class="row ptc-btns"><button class="btn" data-act="ptall">See all</button><button class="btn pri" data-act="ptclose">Got it</button></div>
  </div>`;
}
function ptStep(d){ if (!S.ptDeck) return; S.ptAt = (S.ptAt + d + S.ptDeck.length) % S.ptDeck.length; ptPaint();
  if (S.ptOpening && d > 0){ const x = ptDeck(ptData()); if (x){ x.st.i = Math.min(x.st.ids.length, Math.max(x.st.i, S.ptAt + 1)); store.set(prefKey('ptdeck'), JSON.stringify(x.st)); } } }
function ptClose(){ const g = $('#ptcard'); if (g?.open) g.close(); }
/* when the app opens (or comes back after 20+ minutes away): one card, the next in the cycle */
function ptMaybeShow(){
  const p = curProfile(), d = ptData(p);
  if (window.PT_NO_CARD || !p || S.calm || $('#ptcard')?.open || document.querySelector('dialog[open]')) return;
  if (S.pendingPlay || (curItem() && !$('#vid').paused)) return;   // don't interrupt something already playing
  if (typeof festMaybeShow === 'function' && festMaybeShow(p)) return;   // a festival day (today in the morning, tomorrow in the evening) comes first
  if (!d || d.card === false) return;
  // what the opening card shows (Practice → Jeevan Sutra or Gita): a sutra, a Gita verse, or both taking turns
  const src = ptOpenSrc(d); let gita = src === 'gita';
  if (src === 'both'){ gita = store.get(prefKey('opennext')) === 'gita'; store.set(prefKey('opennext'), gita ? 'sutra' : 'gita'); }
  const sutra = () => { const x = ptDeck(d); if (!x) return;
    const i = x.st.i; x.st.i++; store.set(prefKey('ptdeck'), JSON.stringify(x.st)); S.ptShownAt = Date.now(); S.ptCardSeen = false;
    ptShow(i, false, x.deck); S.ptOpening = true; };
  if (gita){ S.ptShownAt = Date.now(); S.ptCardSeen = false; gtOpenCard().then(ok => { if (!ok && src === 'both') sutra(); }); return; }
  sutra();
}
const ptOpenSrc = d => d?.card === false ? 'off' : ['sutra', 'gita', 'both'].includes(d?.cardSrc) ? d.cardSrc : 'sutra';
/* the control lives in Settings → Opening card; the Jeevan Sutra and Gita pages show a line linking to it */
function ptOpenLine(){ const v = ptOpenSrc(ptData(curProfile()));
  return `<p class="mute openline">Opening card: ${{ off: 'off', sutra: 'a Jeevan Sutra card', gita: 'a Gita verse', both: 'Jeevan Sutra and Gita, taking turns' }[v]} · <button class="linkbtn" data-act="goopencard">change in Settings</button></p>`; }
function ptOpenCardHTML(p){ if (!ptData(p)) return '';
  return `<div class="card"><h2>Opening card</h2><p class="mute">A card that comes up when you open the app (and when you come back after 20 minutes away). It waits while something is playing.</p>${ptOpenSel()}${typeof festSettingHTML === 'function' ? festSettingHTML() : ''}</div>`; }
function ptOpenSel(){
  const v = ptOpenSrc(ptData(curProfile()));
  return `<label class="opensel" id="opensel">When I open the app, show
    <select data-opensrc="1">${[['off', 'Nothing'], ['sutra', 'A Jeevan Sutra card'], ['gita', 'A Gita verse with its meaning'], ['both', 'Both, taking turns']].map(([k, l]) => `<option value="${k}" ${v === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>`;
}
let ptHiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') ptHiddenAt = Date.now();
  else if (ptHiddenAt && Date.now() - ptHiddenAt > 20 * 60e3) setTimeout(ptMaybeShow, 500);
});

/* ---- the full page (Practice → Jeevan Sutra) ---- */
S.ptEdit = null;
function viewPoints(p){
  const d = ptData(p);
  if (!d) return `<div class="card"><h2>Jeevan Sutra</h2><p class="mute">Loading…</p></div>`;
  if (S.ptEdit) return viewPointsEdit();
  const n = d.sections.reduce((a, s) => a + s.items.length, 0);
  return `<div class="card pthead"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
      <h2 style="margin:0">Jeevan Sutra <span class="mute" style="font-weight:400;font-size:.9rem">जीवन सूत्र · ${esc(p.name)}</span></h2>
      <div class="row" style="gap:.4rem"><button class="btn sm" data-act="ptcards" ${n ? '' : 'disabled'}>▶ As cards</button><button class="btn sm" data-act="ptshuf" ${n ? '' : 'disabled'} title="All the points as cards, in a random order">🔀 Shuffle</button><button class="btn sm" data-act="ptedit">✎ Edit</button></div></div>
    <div class="ptlang" role="radiogroup" aria-label="Language">${PT_LANGS.map(([k, l]) => `<button role="radio" aria-checked="${ptLang() === k}" class="${ptLang() === k ? 'on' : ''}" data-act="ptlang" data-l="${k}">${l}</button>`).join('')}</div>
    ${ptOpenLine()}
    <p class="mute" style="font-size:.82rem;margin:.35rem 0 0">★ points come up more often. Tap any point to see it as a card.</p>
  </div>
  ${d.sections.map(sec => `<section class="card ptsec">
      <h3 class="ptsec-t">${sec.en ? `<span class="pt-en">${esc(sec.en)}</span>` : ''}${sec.mr && ptLang() !== 'en' ? `<span class="pt-mr">${esc(sec.mr)}</span>` : ''}${sec.card === false ? '<span class="mute ptnocard">not on the opening card</span>' : ''}</h3>
      <ol class="ptlist">${sec.items.map((it, i) => `<li class="${it.star ? 'star' : ''}"><span class="ptn">${it.star ? '★' : i + 1}</span><span class="ptt" data-act="ptone" data-sec="${sec.id}" data-i="${i}">${ptText(it)}</span></li>`).join('') || '<li class="empty">No points yet — tap ✎ Edit to add some.</li>'}</ol>
    </section>`).join('')}`;
}
function viewPointsEdit(){
  const e = S.ptEdit;
  return `<div class="card pthead"><div class="row" style="justify-content:space-between;align-items:center;gap:.5rem;flex-wrap:wrap">
      <h2 style="margin:0">Editing my points</h2>
      <div class="row" style="gap:.4rem"><button class="btn sm" data-act="ptcancel">Cancel</button><button class="btn pri sm" data-act="ptsave">Save</button></div></div>
    <p class="mute" style="font-size:.85rem;margin:.4rem 0 0">Each point has an English and a Marathi line (either can be empty). ☆ marks a point as important — it comes up more often on the opening card. Drag ⠿ to reorder.</p>
    ${ptTrOK() ? `<p class="mute" style="font-size:.85rem;margin:.4rem 0 0">✓ When you change an English line, its Marathi is filled in by the translator on this phone (marked <i>check</i> — please read it over). ↻ translates a line again.</p>`
      : `<p class="ptnote">To fill in Marathi automatically when you change an English line, get the translator once — it runs on this phone, nothing is sent anywhere. <button class="btn sm" data-act="pttrget">Get it (${esc(trModel().size || 'about 300 MB')}, once)</button></p>`}</div>
  ${e.sections.map((sec, si) => `<section class="card ptsec pted" data-sec="${sec.id}">
      <div class="pted-head"><input data-pted="sec-en" data-s="${si}" value="${esc(sec.en || '')}" placeholder="Section title (English)" aria-label="Section title in English">
        <span class="pted-mr"><input data-pted="sec-mr" data-s="${si}" value="${esc(sec.mr || '')}" placeholder="शीर्षक (मराठी)" aria-label="Section title in Marathi" lang="mr" class="${S.ptAuto?.has(sec.id) ? 'auto' : ''}">
          <button class="iconbtn pttr" data-act="pttr" data-s="${si}" title="Translate the English title into Marathi" aria-label="Translate into Marathi">↻</button></span></div>
      <div class="row pted-secrow"><label class="cb"><input type="checkbox" data-pted="sec-card" data-s="${si}" ${sec.card !== false ? 'checked' : ''}> On the opening card</label>
        <label class="cb"><input type="checkbox" data-pted="sec-one" data-s="${si}" ${sec.oneCard ? 'checked' : ''}> All on one card</label>
        <button class="btn sm danger" data-act="ptsecdel" data-s="${si}">Delete section</button></div>
      <ol class="ptlist edit">${sec.items.map((it, i) => `<li>
          ${sec.items.length > 1 ? gripBtn('pt', i, sec.id) : ''}
          <button class="iconbtn ptstarbtn ${it.star ? 'on' : ''}" data-act="ptstar" data-s="${si}" data-i="${i}" aria-pressed="${!!it.star}" aria-label="Important" title="Important">${it.star ? '★' : '☆'}</button>
          <span class="pted-f"><textarea rows="1" data-pted="en" data-s="${si}" data-i="${i}" placeholder="English" aria-label="Point in English">${esc(it.en || '')}</textarea>
            <span class="pted-mr"><textarea rows="1" data-pted="mr" data-s="${si}" data-i="${i}" placeholder="मराठी" aria-label="Point in Marathi" lang="mr" class="${S.ptAuto?.has(it.id) ? 'auto' : ''}">${esc(it.mr || '')}</textarea>
              <button class="iconbtn pttr" data-act="pttr" data-s="${si}" data-i="${i}" title="Translate the English line into Marathi" aria-label="Translate into Marathi">↻</button></span></span>
          <button class="iconbtn" data-act="ptdel" data-s="${si}" data-i="${i}" aria-label="Delete this point" title="Delete">✕</button></li>`).join('')}</ol>
      <button class="btn sm" data-act="ptadd" data-s="${si}">＋ Add a point</button>
    </section>`).join('')}
  <div class="row" style="gap:.5rem;margin:.2rem 0 1rem"><button class="btn" data-act="ptsecadd">＋ Add a section</button><button class="btn sm" data-act="ptreset">Start again from my original list</button></div>`;
}
const ptFit = () => setTimeout(() => document.querySelectorAll('.pted textarea').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }), 0);
function ptEditRender(){ const y = scrollY; render(); scrollTo(0, y); ptFit(); }
onAct({
  ptclose: async () => ptClose(),
  goopencard: async () => { const key = 'settings:Opening card'; settingsOpenCard(key);
    if (navStyle() === 'classic') S.tab = 'settings'; else setView('settings'); render();
    requestAnimationFrame(() => { const el = document.getElementById('opensel')?.closest('.card'); if (el){ el.scrollIntoView({ block: 'start' }); scrollBy(0, -80); el.classList.add('flash'); } }); },
  ptnext: async () => ptStep(1),
  ptprev: async () => ptStep(-1),
  ptall: async () => { ptClose(); setView('breathe:pts'); render(); scrollTo(0, 0); },
  ptcards: async () => ptShow(0, true),
  ptshuf: async () => { const d = ptData(); ptShow(0, true, ptShuffle(ptAllCards(d))); },
  ptone: async b => { const d = ptData(), cards = ptAllCards(d), sec = d.sections.find(s => s.id === b.dataset.sec);
    const k = cards.findIndex(c => c.sec.id === b.dataset.sec && (c.it.group || c.it.id === sec.items[+b.dataset.i]?.id)); ptShow(Math.max(0, k), true); },
  ptlang: async b => { store.set('fp_ptlang', b.dataset.l === 'both' ? null : b.dataset.l); render(); },
  ptedit: async () => { S.ptEdit = JSON.parse(JSON.stringify(ptData())); S.ptOrig = JSON.parse(JSON.stringify(ptData())); S.ptMrTouched = new Set(); S.ptAuto = new Set(); ptEditRender(); },
  pttr: async b => { const s = S.ptEdit?.sections[+b.dataset.s]; if (!s) return; const x = b.dataset.i != null ? s.items[+b.dataset.i] : s;
    if (!ptTrOK()) return ACTS.pttrget(); S.ptMrTouched.delete(x.id); await ptTranslateOne(x, true); },
  pttrget: async () => {
    if (!confirm(`Download the Marathi translator (${trModel().size || 'about 300 MB'}, once — Wi-Fi is best)? It runs on this phone; nothing you write is sent anywhere.`)) return;
    try { await trPipe(t => toast(t, 60000)); toast('Translator ready — it now works offline'); if (S.ptEdit) ptEditRender(); }
    catch (e){ toast('Couldn\'t get the translator: ' + (e.message || e), 6000); } },
  ptcancel: async () => { S.ptEdit = null; render(); },
  ptsave: async () => {
    const e = S.ptEdit; if (!e) return;
    clearTimeout(S.ptTrTimer);
    // English changed, Marathi not touched: translate now if we can, otherwise say so
    const stale = ptStale();
    if (stale.length && ptTrOK()){ for (const x of stale){ toast(`Translating ${stale.indexOf(x) + 1} of ${stale.length} into Marathi…`, 20000); await ptTranslateOne(x, false); } }
    const left = ptStale().length;
    e.sections.forEach(s => { s.items = s.items.filter(it => (it.en || '').trim() || (it.mr || '').trim()); s.en = (s.en || '').trim(); s.mr = (s.mr || '').trim(); });
    e.sections = e.sections.filter(s => s.en || s.mr || s.items.length);
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.points = { ...(pr.points || {}), sections: e.sections }; });
    if (ok){ S.ptEdit = null; toast(left ? `Saved — ${left} Marathi line${left === 1 ? '' : 's'} may still be the old wording (the English changed). Fix ${left === 1 ? 'it' : 'them'} in ✎ Edit, or get the translator there.` : 'Saved', left ? 7000 : 2500); render(); }
  },
  ptadd: async b => { S.ptEdit.sections[+b.dataset.s].items.push({ id: ptId(), en: '', mr: '' }); ptEditRender();
    setTimeout(() => { const t = [...document.querySelectorAll(`[data-pted=en][data-s="${b.dataset.s}"]`)].pop(); t?.focus(); }, 30); },
  ptdel: async b => { const s = S.ptEdit.sections[+b.dataset.s], it = s.items[+b.dataset.i];
    if ((it.en || it.mr) && !confirm(`Delete “${(it.en || it.mr).slice(0, 60)}”?`)) return; s.items.splice(+b.dataset.i, 1); ptEditRender(); },
  ptstar: async b => { const it = S.ptEdit.sections[+b.dataset.s].items[+b.dataset.i]; it.star = !it.star; if (!it.star) delete it.star; ptEditRender(); },
  ptsecadd: async () => { S.ptEdit.sections.push({ id: ptId(), en: '', mr: '', card: true, items: [{ id: ptId(), en: '', mr: '' }] }); ptEditRender();
    setTimeout(() => [...document.querySelectorAll('[data-pted=sec-en]')].pop()?.focus(), 30); },
  ptsecdel: async b => { const s = S.ptEdit.sections[+b.dataset.s]; if (!confirm(`Delete the section “${s.en || s.mr || 'untitled'}” and its ${s.items.length} point${s.items.length === 1 ? '' : 's'}?`)) return;
    S.ptEdit.sections.splice(+b.dataset.s, 1); ptEditRender(); },
  ptreset: async () => { if (!confirm('Replace what\'s here with your original 11:11 list? (Nothing is saved until you tap Save.)')) return; S.ptEdit = { ...S.ptEdit, sections: ptDefaults().sections }; ptEditRender(); },
});
onChange(async e => {
  const t = e.target;
  if (t.dataset?.opensrc){ const v = t.value; await saveCfg(cfg => { const pr = curProfile(cfg); if (pr?.points){ pr.points.card = v !== 'off'; if (v !== 'off') pr.points.cardSrc = v; } });
    toast({ off: 'No card when you open the app', sutra: 'A Jeevan Sutra card will come up when you open the app', gita: 'A Gita verse will come up when you open the app', both: 'A Jeevan Sutra card and a Gita verse will take turns when you open the app' }[v]);
    if (v !== 'off' && v !== 'sutra') gtLoad(); return true; }
  if (t.dataset?.pted === 'sec-card' && S.ptEdit){ S.ptEdit.sections[+t.dataset.s].card = t.checked; return true; }
  if (t.dataset?.pted === 'sec-one' && S.ptEdit){ const sc = S.ptEdit.sections[+t.dataset.s]; if (t.checked) sc.oneCard = true; else delete sc.oneCard; return true; }
  return false;
});
// typing in the editor updates the draft (no re-render, so the keyboard stays put)
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset?.pted; if (!k || !S.ptEdit) return;
  const s = S.ptEdit.sections[+t.dataset.s]; if (!s) return;
  const x = k.startsWith('sec') ? s : s.items[+t.dataset.i];
  if (k === 'sec-en' || k === 'en'){ x.en = t.value; ptAutoLater(x); }
  else if (k === 'sec-mr' || k === 'mr'){ x.mr = t.value; S.ptMrTouched.add(x.id); S.ptAuto.delete(x.id); t.classList.remove('auto'); }
  if (t.tagName === 'TEXTAREA'){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
});
/* Marathi from the on-phone translator (the same one the journal uses; nothing leaves the phone) */
function ptTrOK(){ try { const c = trModel(); return !!c.id && trReady(c) && !(c.noIOS && IS_IOS); } catch { return false; } }
function ptOrigOf(id){ for (const sec of S.ptOrig?.sections || []){ if (sec.id === id) return sec; const it = sec.items.find(i => i.id === id); if (it) return it; } return null; }
function ptStale(){   // lines whose English changed while their Marathi stayed as it was
  const out = [];
  for (const sec of S.ptEdit?.sections || []) for (const x of [sec, ...sec.items]){
    if (!(x.en || '').trim() || S.ptMrTouched.has(x.id) || S.ptAuto.has(x.id)) continue;
    const o = ptOrigOf(x.id);
    if (o ? (o.en || '') !== (x.en || '') && (o.mr || '') === (x.mr || '') : !(x.mr || '').trim()) out.push(x);
  }
  return out;
}
function ptAutoLater(x){ clearTimeout(S.ptTrTimer); if (!ptTrOK() || S.ptMrTouched.has(x.id)) return; S.ptTrTimer = setTimeout(() => ptTranslateOne(x, false), 1400); }
async function ptTranslateOne(x, loud){
  const en = (x.en || '').trim(); if (!en) return;
  const el = ptMrField(x.id); el?.classList.add('busy');
  try { const mr = (await trText(en)).trim(); if (!S.ptEdit || S.ptMrTouched.has(x.id) || (x.en || '').trim() !== en) return;
    x.mr = mr; S.ptAuto.add(x.id);
    const f = ptMrField(x.id); if (f){ f.value = mr; f.classList.add('auto'); if (f.tagName === 'TEXTAREA'){ f.style.height = 'auto'; f.style.height = f.scrollHeight + 'px'; } }
    if (loud) toast('Translated — please check the Marathi'); }
  catch (e){ if (loud) toast('Couldn\'t translate: ' + (e.message || e), 5000); }
  finally { ptMrField(x.id)?.classList.remove('busy'); }
}
function ptMrField(id){
  const e = S.ptEdit; if (!e) return null;
  for (let si = 0; si < e.sections.length; si++){ const sec = e.sections[si];
    if (sec.id === id) return document.querySelector(`[data-pted=sec-mr][data-s="${si}"]`);
    const i = sec.items.findIndex(it => it.id === id); if (i >= 0) return document.querySelector(`[data-pted=mr][data-s="${si}"][data-i="${i}"]`); }
  return null;
}
// a small card on the all-in-one practice page
function ptMini(p){
  const d = ptData(p); if (!d) return '';
  const dk = ptDeck(d); if (!dk) return '';
  const x = dk.deck[Math.max(0, dk.st.i - 1)] || dk.deck[0];
  return `<div class="card ptmini"><div class="row" style="justify-content:space-between;align-items:center"><span class="sub">Jeevan Sutra · जीवन सूत्र</span><button class="btn sm" data-act="ptall">See all</button></div>
    <div class="ptmini-t">${x.it.star ? '★ ' : ''}${ptText(x.it)}</div></div>`;
}

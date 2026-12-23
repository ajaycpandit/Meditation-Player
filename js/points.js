/* ---------- My points: personal reminders, per profile ----------
   A card with one point comes up when you open the app (★ points come up more often); the whole list is on
   Practice → My points, laid out in sections, in English and Marathi, and fully editable (add, change, star,
   drag to reorder, add sections). Saved with the profile in your Drive config, so it's on every device. */

const PT_LANGS = [['both', 'Both'], ['en', 'English'], ['mr', 'मराठी']];
const ptLang = () => { const v = store.get('fp_ptlang'); return PT_LANGS.some(x => x[0] === v) ? v : 'both'; };
const ptId = () => Math.random().toString(36).slice(2, 9);
function ptDefaults(){
  const sec = (en, mr, items) => ({ id: ptId(), en, mr, card: true, items: items.map(([e, m, star]) => ({ id: ptId(), en: e, mr: m, ...(star ? { star: true } : {}) })) });
  return { card: true, sections: [
    sec('Tips for the 11:11 Portal', '११:११ पोर्टलसाठी सूचना', [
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
    sec('The six inner enemies', 'षड्रिपू', [
      ['Desire', 'काम'], ['Anger', 'क्रोध'], ['Greed', 'लोभ'], ['Attachment', 'मोह'], ['Pride', 'मद'], ['Jealousy', 'मत्सर'],
    ]),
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
  if (!S.cfg || S.cfg.pointsSeeded || S.ptSeeding) return;
  S.ptSeeding = true;
  await saveCfg(cfg => { for (const pr of cfg.profiles || []) if (!pr.points) pr.points = ptDefaults(); cfg.pointsSeeded = true; });
  S.ptSeeding = false;
}
const ptData = (p = curProfile()) => p?.points || null;
const ptText = (x, big) => { const L = ptLang(), en = esc(x.en || ''), mr = esc(x.mr || '');
  if (L === 'en' || !mr) return `<span class="pt-en">${en || mr}</span>`;
  if (L === 'mr' || !en) return `<span class="pt-mr ${big ? 'solo' : ''}">${mr || en}</span>`;
  return `<span class="pt-en">${en}</span><span class="pt-mr">${mr}</span>`; };
const ptSecTitle = sec => { const L = ptLang(); return esc(L === 'mr' ? sec.mr || sec.en : L === 'en' ? sec.en || sec.mr : [sec.en, sec.mr].filter(Boolean).join(' · ')); };

/* ---- the card ---- */
function ptCycle(d){   // the order cards come up in: each point once, with ★ points slotted in about every third card
  const all = d.sections.filter(s => s.card !== false).flatMap(s => s.items.map(it => ({ it, sec: s })));
  const star = all.filter(x => x.it.star), rest = all.filter(x => !x.it.star);
  if (!rest.length) return star;
  const out = []; let k = 0;
  rest.forEach((x, i) => { out.push(x); if (star.length && (i + 1) % 3 === 0) out.push(star[k++ % star.length]); });
  while (k < star.length) out.push(star[k++]);
  return out;
}
function ptShow(start, all = false){
  const d = ptData(); if (!d) return;
  const deck = all ? d.sections.flatMap(s => s.items.map(it => ({ it, sec: s }))) : ptCycle(d); if (!deck.length) return;
  S.ptDeck = deck; S.ptAt = ((start ?? 0) % deck.length + deck.length) % deck.length; S.ptAll = all;
  let g = $('#ptcard'); if (!g){ g = document.createElement('dialog'); g.id = 'ptcard'; g.setAttribute('aria-label', 'Reminder'); document.body.appendChild(g);
    g.addEventListener('click', e => { if (e.target === g) ptClose(); });
    let sx = null; g.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    g.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 50) ptStep(dx < 0 ? 1 : -1); });
    g.addEventListener('cancel', e => { e.preventDefault(); ptClose(); }); }
  ptPaint(); if (!g.open) g.showModal();
}
function ptPaint(){
  const g = $('#ptcard'), x = S.ptDeck?.[S.ptAt]; if (!g || !x) return;
  const n = S.ptAll ? S.ptDeck.length : new Set(S.ptDeck.map(y => y.it.id)).size;
  g.innerHTML = `<div class="ptc ${x.it.star ? 'star' : ''}">
    <button class="iconbtn ptx" data-act="ptclose" aria-label="Close">✕</button>
    <div class="ptc-sec">${x.it.star ? '<span class="ptstar" aria-label="Important">★</span> ' : ''}${ptSecTitle(x.sec)}</div>
    <div class="ptc-text" aria-live="polite">${ptText(x.it, true)}</div>
    <div class="ptc-nav"><button class="iconbtn" data-act="ptprev" aria-label="Previous">‹</button>
      <span class="mute">${S.ptAll ? `${S.ptAt + 1} of ${n}` : `${n} point${n === 1 ? '' : 's'}`}</span>
      <button class="iconbtn" data-act="ptnext" aria-label="Next">›</button></div>
    <div class="row ptc-btns"><button class="btn" data-act="ptall">See all</button><button class="btn pri" data-act="ptclose">Got it</button></div>
  </div>`;
}
function ptStep(d){ if (!S.ptDeck) return; S.ptAt = (S.ptAt + d + S.ptDeck.length) % S.ptDeck.length; ptPaint(); if (!S.ptAll) store.set(prefKey('ptidx'), String(S.ptAt)); }
function ptClose(){ const g = $('#ptcard'); if (g?.open) g.close(); }
/* when the app opens (or comes back after 20+ minutes away): one card, the next in the cycle */
function ptMaybeShow(){
  const p = curProfile(), d = ptData(p);
  if (window.PT_NO_CARD || !p || !d || d.card === false || S.calm || $('#ptcard')?.open || document.querySelector('dialog[open]')) return;
  if (S.pendingPlay || (curItem() && !$('#vid').paused)) return;   // don't interrupt something already playing
  const deck = ptCycle(d); if (!deck.length) return;
  const last = store.get(prefKey('ptidx')), i = last == null ? 0 : Number(last) + 1 || 0;   // first time: the first point
  store.set(prefKey('ptidx'), String(i % deck.length)); S.ptShownAt = Date.now();
  ptShow(i % deck.length);
}
let ptHiddenAt = 0;
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') ptHiddenAt = Date.now();
  else if (ptHiddenAt && Date.now() - ptHiddenAt > 20 * 60e3) setTimeout(ptMaybeShow, 500);
});

/* ---- the full page (Practice → My points) ---- */
S.ptEdit = null;
function viewPoints(p){
  const d = ptData(p);
  if (!d) return `<div class="card"><h2>My points</h2><p class="mute">Loading…</p></div>`;
  if (S.ptEdit) return viewPointsEdit();
  const n = d.sections.reduce((a, s) => a + s.items.length, 0);
  return `<div class="card pthead"><div class="row" style="justify-content:space-between;align-items:center;flex-wrap:wrap;gap:.5rem">
      <h2 style="margin:0">My points <span class="mute" style="font-weight:400;font-size:.9rem">· ${esc(p.name)}</span></h2>
      <div class="row" style="gap:.4rem"><button class="btn sm" data-act="ptcards" ${n ? '' : 'disabled'}>▶ As cards</button><button class="btn sm" data-act="ptedit">✎ Edit</button></div></div>
    <div class="ptlang" role="radiogroup" aria-label="Language">${PT_LANGS.map(([k, l]) => `<button role="radio" aria-checked="${ptLang() === k}" class="${ptLang() === k ? 'on' : ''}" data-act="ptlang" data-l="${k}">${l}</button>`).join('')}</div>
    <label class="cb" style="margin-top:.6rem"><input type="checkbox" id="ptcardset" ${d.card !== false ? 'checked' : ''}> A card with one point when I open the app</label>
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
    <p class="mute" style="font-size:.85rem;margin:.4rem 0 0">Each point has an English and a Marathi line (either can be empty). ☆ marks a point as important — it comes up more often on the opening card. Drag ⠿ to reorder.</p></div>
  ${e.sections.map((sec, si) => `<section class="card ptsec pted" data-sec="${sec.id}">
      <div class="pted-head"><input data-pted="sec-en" data-s="${si}" value="${esc(sec.en || '')}" placeholder="Section title (English)" aria-label="Section title in English">
        <input data-pted="sec-mr" data-s="${si}" value="${esc(sec.mr || '')}" placeholder="शीर्षक (मराठी)" aria-label="Section title in Marathi" lang="mr"></div>
      <div class="row pted-secrow"><label class="cb"><input type="checkbox" data-pted="sec-card" data-s="${si}" ${sec.card !== false ? 'checked' : ''}> On the opening card</label>
        <button class="btn sm danger" data-act="ptsecdel" data-s="${si}">Delete section</button></div>
      <ol class="ptlist edit">${sec.items.map((it, i) => `<li>
          ${sec.items.length > 1 ? gripBtn('pt', i, sec.id) : ''}
          <button class="iconbtn ptstarbtn ${it.star ? 'on' : ''}" data-act="ptstar" data-s="${si}" data-i="${i}" aria-pressed="${!!it.star}" aria-label="Important" title="Important">${it.star ? '★' : '☆'}</button>
          <span class="pted-f"><textarea rows="1" data-pted="en" data-s="${si}" data-i="${i}" placeholder="English" aria-label="Point in English">${esc(it.en || '')}</textarea>
            <textarea rows="1" data-pted="mr" data-s="${si}" data-i="${i}" placeholder="मराठी" aria-label="Point in Marathi" lang="mr">${esc(it.mr || '')}</textarea></span>
          <button class="iconbtn" data-act="ptdel" data-s="${si}" data-i="${i}" aria-label="Delete this point" title="Delete">✕</button></li>`).join('')}</ol>
      <button class="btn sm" data-act="ptadd" data-s="${si}">＋ Add a point</button>
    </section>`).join('')}
  <div class="row" style="gap:.5rem;margin:.2rem 0 1rem"><button class="btn" data-act="ptsecadd">＋ Add a section</button><button class="btn sm" data-act="ptreset">Start again from my original list</button></div>`;
}
const ptFit = () => setTimeout(() => document.querySelectorAll('.pted textarea').forEach(t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }), 0);
function ptEditRender(){ const y = scrollY; render(); scrollTo(0, y); ptFit(); }
onAct({
  ptclose: async () => ptClose(),
  ptnext: async () => ptStep(1),
  ptprev: async () => ptStep(-1),
  ptall: async () => { ptClose(); setView('breathe:pts'); render(); scrollTo(0, 0); },
  ptcards: async () => ptShow(0, true),
  ptone: async b => { const d = ptData(); let k = 0; for (const s of d.sections){ if (s.id === b.dataset.sec){ k += +b.dataset.i; break; } k += s.items.length; } ptShow(k, true); },
  ptlang: async b => { store.set('fp_ptlang', b.dataset.l === 'both' ? null : b.dataset.l); render(); },
  ptedit: async () => { S.ptEdit = JSON.parse(JSON.stringify(ptData())); ptEditRender(); },
  ptcancel: async () => { S.ptEdit = null; render(); },
  ptsave: async () => {
    const e = S.ptEdit; if (!e) return;
    e.sections.forEach(s => { s.items = s.items.filter(it => (it.en || '').trim() || (it.mr || '').trim()); s.en = (s.en || '').trim(); s.mr = (s.mr || '').trim(); });
    e.sections = e.sections.filter(s => s.en || s.mr || s.items.length);
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.points = { ...(pr.points || {}), sections: e.sections }; });
    if (ok){ S.ptEdit = null; toast('Saved'); render(); }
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
  if (t.id === 'ptcardset'){ const on = t.checked; await saveCfg(cfg => { const pr = curProfile(cfg); if (pr?.points) pr.points.card = on; });
    toast(on ? 'A card will come up when you open the app' : 'No card when you open the app'); return true; }
  if (t.dataset?.pted === 'sec-card' && S.ptEdit){ S.ptEdit.sections[+t.dataset.s].card = t.checked; return true; }
  return false;
});
// typing in the editor updates the draft (no re-render, so the keyboard stays put)
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset?.pted; if (!k || !S.ptEdit) return;
  const s = S.ptEdit.sections[+t.dataset.s]; if (!s) return;
  if (k === 'sec-en') s.en = t.value; else if (k === 'sec-mr') s.mr = t.value;
  else if (k === 'en' || k === 'mr'){ s.items[+t.dataset.i][k] = t.value; if (t.tagName === 'TEXTAREA'){ t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } }
});
// a small card on the all-in-one practice page
function ptMini(p){
  const d = ptData(p); if (!d) return '';
  const deck = ptCycle(d); if (!deck.length) return '';
  const x = deck[(Number(store.get(prefKey('ptidx'))) || 0) % deck.length];
  return `<div class="card ptmini"><div class="row" style="justify-content:space-between;align-items:center"><span class="sub">My points</span><button class="btn sm" data-act="ptall">See all</button></div>
    <div class="ptmini-t">${x.it.star ? '★ ' : ''}${ptText(x.it)}</div></div>`;
}

/* =================== BHAGAVAD GITA ===================
   A Practice tab with flashcards and the whole Gita to read. The text lives in gita/gita.json (about 350 KB),
   fetched only when the Gita is first opened, then kept offline by sw.js.
   Sanskrit + transliteration: github.com/gita/gita (public domain dedication). English and Marathi
   meanings are plain-language meanings written for this app; every verse of all 18 chapters has them.
   Per profile on this device: cards, starred, bookmarks, last place read, language and display options. */
const GITA_V = 10;   // bump when gita.json changes, so phones fetch the new file
const GITA_CARDS = ['2.14', '2.20', '2.22', '2.23', '2.47', '2.48', '2.50', '2.56', '2.62', '2.63', '2.70', '3.8', '3.19', '3.21', '3.35',
  '4.7', '4.8', '6.5', '6.6', '6.26', '6.35', '9.22', '12.13', '12.15', '18.66',
  /* set 2: more of the most quoted verses */
  '2.7', '2.11', '2.13', '2.19', '2.27', '2.38', '2.40', '2.41', '2.55', '2.58', '2.69', '2.71', '3.5', '3.9', '3.27', '3.30', '3.37',
  '4.11', '4.18', '4.34', '4.38', '4.39', '5.10', '5.18', '5.22', '6.17', '6.19', '6.34', '7.7', '7.19', '8.5', '8.7', '9.26', '9.27', '9.34',
  '10.8', '10.20', '11.32', '12.8', '14.26', '15.7', '15.15', '16.21', '17.20', '18.46', '18.65', '18.78'];
const GITA_CARDS_SET = 2;   // profiles that saved their cards before a new set get its verses added once (ones they removed stay removed)
function gtPrefs(){
  const d = store.get(prefKey('gita')); let o = {}; try { o = d ? JSON.parse(d) : {}; } catch {}
  if (o.cards && (o.cset || 1) < GITA_CARDS_SET){ const had = new Set(o.cards), removed = new Set(o.rm || []);
    o.cards = [...o.cards, ...GITA_CARDS.slice(25).filter(k => !had.has(k) && !removed.has(k))]; o.cset = GITA_CARDS_SET; try { store.set(prefKey('gita'), JSON.stringify(o)); } catch {} }
  return { cards: o.cards || GITA_CARDS.slice(), cset: o.cards ? o.cset || 1 : GITA_CARDS_SET, rm: o.rm || [], bm: o.bm || [], last: o.last || null, lang: ['en', 'mr', 'both'].includes(o.lang) ? o.lang : 'both', sa: o.sa !== false, tr: !!o.tr, xen: !!o.xen, xmr: !!o.xmr };   // xen/xmr: longer explanations open (each language on its own)
}
function gtSave(fn){ const o = gtPrefs(); fn(o); store.set(prefKey('gita'), JSON.stringify(o)); }
/* ---------- the text ---------- */
function gtLoad(){
  if (S.gita || S.gitaLoading) return S.gitaLoading;
  return S.gitaLoading = fetch(`gita/gita.json?v=${GITA_V}`).then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }).then(d => {
    const idx = {}; d.vs.forEach((x, i) => { idx[x[0] + '.' + x[1]] = i; });
    S.gita = { ...d, idx }; S.gitaLoading = null; S.gitaErr = null;
    if (S.tab === 'breathe' || document.querySelector('.pxpage')) render();
  }).catch(e => { S.gitaLoading = null; S.gitaErr = e.message; if (document.querySelector('.gtwait')) render(); });
}
const gtV = k => { const i = S.gita?.idx[k]; return i == null ? null : S.gita.vs[i]; };
const gtKey = x => x[0] + '.' + x[1];
function gtMeaning(x, lang = gtPrefs().lang){
  const en = x[4], mr = x[5];
  if (!en && !mr) return `<p class="gtnone mute">Meaning for this chapter comes in a later update.</p>`;
  if (lang === 'en') return `<p class="gten">${esc(en)}</p>`;
  if (lang === 'mr') return `<p class="gtmr" lang="mr">${esc(mr || en)}</p>`;
  return `<p class="gten">${esc(en)}</p>${mr ? `<p class="gtmr" lang="mr">${esc(mr)}</p>` : ''}`;
}
/* Longer explanations (gita/more/c<N>.json, written for this app): fetched for a chapter when it's first shown, then kept.
   Under each short meaning, an English and a Marathi one, each folding on its own; the last open/folded choice for each
   language is remembered (o.xen / o.xmr). Chapters not written yet simply show the short meaning. */
const GITA_MORE = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]), GMORE_V = 2;
function gtMore(c){
  S.gtMore ||= {}; if (!GITA_MORE.has(c) || S.gtMore[c] || S.gtMoreP?.[c]) return S.gtMore[c] || null;
  (S.gtMoreP ||= {})[c] = fetch(`gita/more/c${c}.json?v=${GMORE_V}`).then(r => r.ok ? r.json() : null).then(d => { if (d?.x){ S.gtMore[c] = d.x; if (document.querySelector('.gv')) render(); } })
    .catch(() => {}).finally(() => { delete S.gtMoreP[c]; });
  return null;
}
function gtExplain(x, o){
  const m = gtMore(x[0])?.[String(x[1])]; if (!m) return '';
  const en = o.lang !== 'mr' && m[0], mr = o.lang !== 'en' && m[1];
  return `${en ? `<details class="gtx" data-gx="en" ${o.xen ? 'open' : ''}><summary>Explanation</summary><p>${esc(m[0])}</p></details>` : ''}${mr ? `<details class="gtx" data-gx="mr" lang="mr" ${o.xmr ? 'open' : ''}><summary>सविस्तर अर्थ</summary><p>${esc(m[1])}</p></details>` : ''}`;
}
document.addEventListener('toggle', e => { const d = e.target; if (!d.classList?.contains('gtx') || !e.isTrusted) return; const k = d.dataset.gx === 'mr' ? 'xmr' : 'xen'; if (!!gtPrefs()[k] !== d.open) gtSave(o => { o[k] = d.open; }); }, true);
function gtVerseHTML(x, o, { actions = true, big = false } = {}){
  const k = gtKey(x), inCards = o.cards.includes(k), bm = o.bm.includes(k);
  return `<div class="gv${big ? ' big' : ''}" id="gv-${x[0]}-${x[1]}" data-k="${k}">
    <div class="gvh"><b class="gvn">${k}</b>${actions ? `<span class="gvact"><button class="iconbtn" data-act="gtsay" data-k="${k}" aria-label="Read verse ${k} aloud">🔊</button><button class="iconbtn" data-act="gtbm" data-k="${k}" aria-pressed="${bm}" aria-label="${bm ? 'Remove bookmark' : 'Bookmark'} ${k}">${bm ? '🔖' : '📑'}</button><button class="iconbtn" data-act="gtcard" data-k="${k}" aria-pressed="${inCards}" aria-label="${inCards ? 'Remove from' : 'Add to'} my cards">${inCards ? '★' : '☆'}</button></span>` : ''}</div>
    ${o.sa ? `<p class="gtsa" lang="sa">${esc(x[2]).replace(/\n/g, '<br>')}</p>` : ''}
    ${o.tr ? `<p class="gttr">${esc(x[3]).replace(/\n/g, '<br>')}</p>` : ''}
    ${gtMeaning(x, o.lang)}${actions ? gtExplain(x, o) : ''}</div>`;
}
/* verse of the day: the same for everyone on a given day, from the verses that have meanings */
function gtToday(){
  if (!S.gita) return null; const pool = S.gita.vs.filter(x => x[4]);
  const d = new Date(), n = Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
  return pool[(n * 37) % pool.length];
}
const gtDone = () => { const c = {}; (S.gita?.vs || []).forEach(x => { c[x[0]] ||= [0, 0]; c[x[0]][0]++; if (x[4]) c[x[0]][1]++; }); return c; };
/* ---------- the tab ---------- */
function viewGita(p){
  if (!S.gita){ gtLoad(); return `<div class="card gtwait"><h2>Bhagavad Gita · श्रीमद्भगवद्गीता</h2><p class="mute">${S.gitaErr ? `Couldn't load the Gita (${esc(S.gitaErr)}). Check your connection and <button class="linkbtn" data-act="gtretry">try again</button>; once loaded it works offline.` : 'Loading the Gita…'}</p></div>`; }
  const o = gtPrefs();
  if (S.gch === 'book') return gtBook(p, o);
  if (S.gch) return gtChapter(p, S.gch, o);
  const vt = gtToday(), cnt = gtDone(), withM = Object.values(cnt).filter(([a, b]) => b === a).length;
  const last = o.last && gtV(o.last.k);
  return `<div class="card gthome"><span class="sub">श्रीमद्भगवद्गीता</span><h2>Bhagavad Gita</h2>
      <div class="row gtgo"><button class="btn pri" data-act="gtcards">▶ My cards · ${o.cards.length}</button><button class="btn" data-act="gtcards" data-shuffle="1">🔀 Shuffle</button>${last ? `<button class="btn" data-act="gtopen" data-c="${last[0]}" data-v="${last[1]}">Continue · ${o.last.k} ›</button>` : ''}</div>
      <div class="row gtgo"><button class="btn gtbookbtn" data-act="gtbook">📖 Read as one book${last ? ` · from ${o.last.k}` : ''}</button></div>
      ${gtDisplayHTML(o)}${ptData(p) ? ptOpenLine() : ''}</div>
    ${vt ? `<div class="card gtvotd"><span class="sub">Verse of the day</span>${gtVerseHTML(vt, o)}<div class="row"><button class="btn sm" data-act="gtopen" data-c="${vt[0]}" data-v="${vt[1]}">Read in chapter ${vt[0]} ›</button></div></div>` : ''}
    ${o.bm.length ? `<div class="card"><h3>🔖 Bookmarks</h3><ul class="list gtbms">${o.bm.map(k => { const x = gtV(k); return x ? `<li><button class="pxgo" data-act="gtopen" data-c="${x[0]}" data-v="${x[1]}"><span class="t"><b>${k}</b><span class="mute">${esc((x[4] || x[3]).slice(0, 90))}${(x[4] || x[3]).length > 90 ? '…' : ''}</span></span></button></li>` : ''; }).join('')}</ul></div>` : ''}
    <div class="card"><h3>Chapters</h3>
      <ol class="list gtchs">${S.gita.ch.map((c, i) => { const [n, m] = cnt[i + 1] || [0, 0];
        return `<li><button class="pxgo" data-act="gtopen" data-c="${i + 1}"><span class="gtcn">${i + 1}</span><span class="t"><b>${esc(c.en)}</b><span class="mute" lang="mr">${esc(c.mr)} · ${esc(c.sa)}</span><span class="mute">${n} verses${m < n ? (m ? ` · meanings for ${m}` : ' · Sanskrit only for now') : ''}</span></span></button></li>`; }).join('')}</ol>
      <p class="mute gtsrc">Meanings are plain-language meanings written for this app${withM < 18 ? `; chapters ${Object.entries(cnt).filter(([, [a, b]]) => b === a).map(([c]) => c).join(', ')} are done and the rest come in later updates` : ''}. Sanskrit text: the open, public-domain gita/gita project.</p></div>`;
}
function gtDisplayHTML(o){
  return `<div class="gtdisp"><div class="seg" role="group" aria-label="Meaning language">${[['en', 'English'], ['mr', 'मराठी'], ['both', 'Both']].map(([k, l]) => `<button data-act="gtlang" data-k="${k}" aria-pressed="${o.lang === k}">${l}</button>`).join('')}</div>
    <div class="togrow"><label><input type="checkbox" data-gtshow="sa" ${o.sa ? 'checked' : ''}> Sanskrit</label><label><input type="checkbox" data-gtshow="tr" ${o.tr ? 'checked' : ''}> Transliteration</label><button class="linkbtn" data-act="vxgo">🔊 Voices</button></div></div>`;
}
/* the bar over a chapter or the book: stays at the top while you scroll, so the way back is always in reach.
   Opening a chapter also adds a step to the browser's history, so the phone's Back button / back swipe returns to the list. */
function gtBar(title, right){
  return `<div class="gtbar" role="navigation" aria-label="Gita"><button class="btn sm gtback" data-act="gthome">‹ All chapters</button><span class="gtbart">${esc(title)}</span>${right}</div>`;
}
window.addEventListener('popstate', () => { if (S.gch && !history.state?.gt){ S.gch = null; S.gbook = null; render(); scrollTo(0, 0); } });
const gtPush = () => { try { if (!history.state?.gt) history.pushState({ gt: 1 }, ''); } catch {} };
function gtChapter(p, c, o){
  const ch = S.gita.ch[c - 1], vs = S.gita.vs.filter(x => x[0] === c);
  return `${gtBar(`Chapter ${c} · ${ch.en}`, `${c > 1 ? `<button class="btn sm" data-act="gtopen" data-c="${c - 1}" aria-label="Previous chapter">‹ ${c - 1}</button>` : ''}${c < 18 ? `<button class="btn sm" data-act="gtopen" data-c="${c + 1}" aria-label="Next chapter">${c + 1} ›</button>` : ''}`)}<div class="card gtchap">
      <span class="sub">Chapter ${c} · ${esc(ch.sa)}</span><h2>${esc(ch.en)}</h2><p class="mute" lang="mr" style="margin-top:-.3rem">${esc(ch.mr)} · ${vs.length} verses</p>
      ${gtDisplayHTML(o)}</div>
    <div class="gtverses">${vs.map(x => gtVerseHTML(x, o)).join('')}</div>
    <div class="row gtnav" style="margin:1rem 0">${c < 18 ? `<button class="btn pri" data-act="gtopen" data-c="${c + 1}">Chapter ${c + 1}: ${esc(S.gita.ch[c].en)} ›</button>` : `<button class="btn" data-act="gthome">‹ Back to the Gita</button>`}</div>`;
}
/* ---------- the whole Gita as one book ----------
   One continuous scroll. It opens at the chapter you were reading; the next chapter is added by itself as you near
   the end, and "↑ Chapter N" at the top adds the one before. Only the chapters you've scrolled through are drawn
   (S.gbook = { from, to }), so it stays light. Your place and bookmarks are the same as in the chapter reader. */
function gtBookChapter(c, o){
  const ch = S.gita.ch[c - 1], vs = S.gita.vs.filter(x => x[0] === c);
  return `<section class="gtbch" data-c="${c}" id="gtbch-${c}"><header class="gtbhead"><span class="sub">Chapter ${c} · ${esc(ch.sa)}</span><h2>${esc(ch.en)}</h2><p class="mute" lang="mr">${esc(ch.mr)} · ${vs.length} verses</p></header>
    <div class="gtverses">${vs.map(x => gtVerseHTML(x, o)).join('')}</div></section>`;
}
function gtBook(p, o){
  const b = S.gbook ||= { from: 1, to: 1 }, chs = []; for (let c = b.from; c <= b.to; c++) chs.push(gtBookChapter(c, o));
  return `${gtBar('The whole Gita', `<label class="gtjump"><span class="vh">Go to chapter</span><select id="gtbjump">${S.gita.ch.map((c, i) => `<option value="${i + 1}" ${i + 1 === b.from ? 'selected' : ''}>${i + 1} · ${esc(c.en)}</option>`).join('')}</select></label>`)}<div class="card gtchap gtbookhd">
      <span class="sub">श्रीमद्भगवद्गीता</span><h2>The whole Gita</h2><p class="mute" style="margin-top:-.3rem">All 18 chapters in one scroll · your place is remembered</p>
      ${gtDisplayHTML(o)}</div>
    ${b.from > 1 ? `<div class="row gtnav"><button class="btn sm gtbprev" data-act="gtbprev">↑ Chapter ${b.from - 1}: ${esc(S.gita.ch[b.from - 2].en)}</button></div>` : ''}
    <div class="gtbook">${chs.join('')}</div>
    ${b.to < 18 ? `<div id="gtbmore" class="gtbmore mute">Chapter ${b.to + 1}: ${esc(S.gita.ch[b.to].en)} …</div>` : `<div class="gtbend"><p lang="sa">॥ ॐ तत्सत् ॥</p><p class="mute">The end of the Bhagavad Gita</p><button class="btn" data-act="gthome">‹ Back to the Gita</button></div>`}`;
}
function gtBookMore(){   // add the next chapter in place, without redrawing what you're reading
  const b = S.gbook; if (!b || b.to >= 18 || S.gch !== 'book') return;
  b.to++; const o = gtPrefs(), box = document.querySelector('.gtbook'), more = document.getElementById('gtbmore'); if (!box) return;
  box.insertAdjacentHTML('beforeend', gtBookChapter(b.to, o));
  if (more){ if (b.to < 18) more.textContent = `Chapter ${b.to + 1}: ${S.gita.ch[b.to].en} …`; else more.outerHTML = `<div class="gtbend"><p lang="sa">॥ ॐ तत्सत् ॥</p><p class="mute">The end of the Bhagavad Gita</p><button class="btn" data-act="gthome">‹ Back to the Gita</button></div>`; }
}
function gtBookWatch(){   // called after every draw
  S.gtbObs?.disconnect(); const m = document.getElementById('gtbmore'); if (!m || !('IntersectionObserver' in window)) return;
  S.gtbObs = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)){ gtBookMore(); requestAnimationFrame(gtBookWatch); } }, { rootMargin: '0px 0px 1200px 0px' });
  S.gtbObs.observe(m);
}
function gtBookGo(c, v){
  gtPush(); S.gch = 'book'; S.gbook = { from: c, to: Math.min(18, c) }; render();
  requestAnimationFrame(() => { const el = v > 1 && document.getElementById(`gv-${c}-${v}`); (el || document.getElementById('gtbch-' + c) || document.body).scrollIntoView({ block: 'start' }); });
}
/* remember the verse you're reading (the one near the top of the screen) */
function gtTrack(){
  if (!document.querySelector('.gtverses')) return;
  clearTimeout(S.gtT); S.gtT = setTimeout(() => {
    const top = [...document.querySelectorAll('.gtverses .gv')].find(el => el.getBoundingClientRect().bottom > 120);
    if (top) gtSave(o => { o.last = { k: top.dataset.k, at: Date.now() }; });
  }, 400);
}
addEventListener('scroll', gtTrack, { passive: true });
/* ---------- flashcards ---------- */
function gtCardsOpen(shuffle, preset){
  if (preset) S.gtc = preset;
  else { const o = gtPrefs(); let list = o.cards.filter(k => gtV(k));
    if (!list.length) return toast('No cards yet: tap ☆ on any verse to add it');
    if (shuffle) list = list.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    S.gtc = { list, i: 0, show: false }; }
  let d = document.getElementById('gtcard');
  if (!d){ d = document.createElement('div'); d.id = 'gtcard'; d.className = 'gtcard'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-label', 'Gita cards'); document.body.appendChild(d);
    let sx = null; d.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
    d.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 60) gtCardGo(dx < 0 ? 1 : -1); }, { passive: true }); }
  ytCardOpened(); d.hidden = false; document.body.classList.add('gtcardopen'); gtCardPaint();
}
/* the card when the app opens: the next of your Gita cards (shuffled, each once before repeating), meaning shown */
async function gtOpenCard(){
  try { if (!S.gita) await gtLoad(); } catch {}
  if (!S.gita || document.querySelector('dialog[open]') || S.gtc) return false;
  const cards = gtPrefs().cards.filter(k => gtV(k)); if (!cards.length) return false;
  let st = {}; try { st = JSON.parse(store.get(prefKey('gtdeck')) || '{}'); } catch {}
  if (!Array.isArray(st.list) || st.i >= st.list.length || st.list.length !== cards.length || st.list.some(k => !cards.includes(k))){
    const last = st.list?.[st.i - 1]; st = { list: cards.map(k => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), i: 0 };
    if (st.list.length > 1 && st.list[0] === last) st.list.push(st.list.shift()); }
  const k = st.list[st.i++]; store.set(prefKey('gtdeck'), JSON.stringify(st));
  gtCardsOpen(false, { list: [k], i: 0, show: true, opening: true }); return true;
}
function gtCardPaint(){
  const d = document.getElementById('gtcard'), c = S.gtc; if (!d || !c) return;
  const k = c.list[c.i], x = gtV(k), o = gtPrefs(), ch = S.gita.ch[x[0] - 1];
  if (c.opening){
    d.innerHTML = `<div class="gtcbox"><div class="gtctop"><span class="mute">🪔 A verse for you</span><button class="iconbtn" data-act="gtcclose" aria-label="Close">✕</button></div>
      <span class="sub">Gita ${k} · ${esc(ch.en)}</span>
      <p class="gtsa big" lang="sa">${esc(x[2]).replace(/\n/g, '<br>')}</p>${o.tr ? `<p class="gttr">${esc(x[3]).replace(/\n/g, '<br>')}</p>` : ''}
      <div class="gtcm">${gtMeaning(x, o.lang)}</div>
      <div class="gtcnav"><button class="iconbtn" data-act="gtsay" data-k="${k}" aria-label="Read aloud">🔊</button><button class="btn sm" data-act="gtcread" data-c="${x[0]}" data-v="${x[1]}">Read in chapter ${x[0]} ›</button><button class="btn pri" data-act="gtcclose">Close</button></div></div>`;
    return;
  }
  d.innerHTML = `<div class="gtcbox"><div class="gtctop"><span class="mute">${c.i + 1} of ${c.list.length}</span><button class="iconbtn" data-act="gtcclose" aria-label="Close">✕</button></div>
    <span class="sub">Gita ${k} · ${esc(ch.en)}</span>
    <p class="gtsa big" lang="sa">${esc(x[2]).replace(/\n/g, '<br>')}</p>${o.tr ? `<p class="gttr">${esc(x[3]).replace(/\n/g, '<br>')}</p>` : ''}
    ${c.show ? `<div class="gtcm">${gtMeaning(x, o.lang)}</div>` : `<button class="btn pri gtreveal" data-act="gtcshow">Show meaning</button>`}
    <div class="gtcnav"><button class="btn" data-act="gtcgo" data-d="-1" ${c.i ? '' : 'disabled'} aria-label="Previous card">‹</button><button class="iconbtn" data-act="gtsay" data-k="${k}" aria-label="Read aloud">🔊</button><button class="iconbtn" data-act="gtcard" data-k="${k}" aria-pressed="${o.cards.includes(k)}" aria-label="Keep in my cards">${o.cards.includes(k) ? '★' : '☆'}</button>${c.i < c.list.length - 1 ? `<button class="btn" data-act="gtcgo" data-d="1" aria-label="Next card">›</button>` : `<button class="btn" data-act="gtcfirst" aria-label="Start again from the first card">↺ Start again</button>`}</div></div>`;
}
function gtCardGo(dir){ const c = S.gtc; if (!c || c.opening) return; const j = c.i + dir; if (j >= c.list.length || j < 0) return; /* the window closes only with ✕ or Close, never by going past the last card */ c.i = j; c.show = false; try { speechSynthesis.cancel(); } catch {} gtCardPaint(); }
function gtCardClose(){ const d = document.getElementById('gtcard'); if (d) d.hidden = true; document.body.classList.remove('gtcardopen'); S.gtc = null; try { speechSynthesis.cancel(); } catch {} render(); ytCardClosed(); }
/* ---------- reading aloud: Sanskrit with a Hindi voice, then the meaning ---------- */
function gtSay(k){
  const x = gtV(k); if (!x || (!('speechSynthesis' in window) && typeof vxTake !== 'function')) return;
  try { speechSynthesis.cancel(); } catch {}
  const o = gtPrefs(), parts = [];
  if (o.sa) parts.push([x[2].replace(/।।?/g, '. '), 'hi']);
  if (o.lang !== 'en' && x[5]) parts.push([x[5], 'mr']); else if (x[4]) parts.push([x[4], 'en']);
  // one after another (each starts when the last ends), so a downloaded voice can read some parts and the phone others
  const gen = S.spkGen || 0, us = parts.map(([t, l]) => { const u = new SpeechSynthesisUtterance(t), v = brVoiceFor(l); if (v){ u.voice = v; u.lang = v.lang; } else u.lang = l === 'en' ? 'en-IN' : l + '-IN'; u.rate = l === 'en' ? 0.9 : 0.8; return u; });
  us.forEach((u, i) => { if (us[i + 1]) u.onend = () => { if ((S.spkGen || 0) === gen) setTimeout(() => { if ((S.spkGen || 0) === gen) speakNow(us[i + 1]); }, 250); }; });
  if (us[0]) speakNow(us[0]);
}

/* ---------- what this feature's buttons do (registered with events.js) ---------- */
onAct({
  gtopen: async b => { const c = Number(b.dataset.c), v = Number(b.dataset.v || 0); gtPush(); S.gch = c; if (!v) gtSave(o => { o.last = { k: c + '.1', at: Date.now() }; }); render();
    requestAnimationFrame(() => { const el = v && document.getElementById(`gv-${c}-${v}`); if (el){ el.scrollIntoView({ block: 'start' }); scrollBy(0, -90); el.classList.add('flash'); } else scrollTo(0, 0); }); },
  gthome: async () => { if (history.state?.gt){ try { history.back(); return; } catch {} } S.gch = null; S.gbook = null; render(); scrollTo(0, 0); },
  gtbook: async () => { const o = gtPrefs(), k = o.last?.k && gtV(o.last.k) ? o.last.k : '1.1', [c, v] = k.split('.').map(Number); gtBookGo(c, v); },
  gtbprev: async () => { const b = S.gbook, box = document.querySelector('.gtbook'); if (!b || b.from <= 1 || !box) return;
    b.from--; const anchor = [...box.querySelectorAll('.gv')].find(el => el.getBoundingClientRect().bottom > 0) || box.firstElementChild, t0 = anchor.getBoundingClientRect().top;
    box.insertAdjacentHTML('afterbegin', gtBookChapter(b.from, gtPrefs()));   // added in place, no redraw
    const nav = document.querySelector('.gtbprev')?.closest('.gtnav');
    if (nav){ if (b.from > 1) nav.querySelector('.gtbprev').textContent = `↑ Chapter ${b.from - 1}: ${S.gita.ch[b.from - 2].en}`; else nav.remove(); }
    scrollBy(0, anchor.getBoundingClientRect().top - t0); },   // keep the verse you were on exactly where it was
  gtretry: async () => { S.gitaErr = null; gtLoad(); render(); },
  gtlang: async b => { gtSave(o => { o.lang = b.dataset.k; }); if (S.gtc) gtCardPaint(); const y = scrollY; render(); scrollTo(0, y); },
  gtbm: async b => { const k = b.dataset.k; gtSave(o => { o.bm = o.bm.includes(k) ? o.bm.filter(x => x !== k) : [...o.bm, k]; }); const y = scrollY; render(); scrollTo(0, y); },
  gtcard: async b => { const k = b.dataset.k; let added; gtSave(o => { added = !o.cards.includes(k); o.cards = added ? [...o.cards, k] : o.cards.filter(x => x !== k); o.rm = added ? o.rm.filter(x => x !== k) : [...new Set([...o.rm, k])]; });
    toast(added ? `Added ${k} to your cards` : `Removed ${k} from your cards`); if (S.gtc) gtCardPaint(); else { const y = scrollY; render(); scrollTo(0, y); } },
  gtcards: async b => { if (!S.gita){ await gtLoad(); } if (S.gita) gtCardsOpen(!!b.dataset.shuffle); },
  gtcshow: async () => { if (S.gtc){ S.gtc.show = true; gtCardPaint(); } },
  gtcgo: async b => gtCardGo(Number(b.dataset.d)),
  gtcfirst: async () => { if (!S.gtc) return; S.gtc.i = 0; S.gtc.show = false; try { speechSynthesis.cancel(); } catch {} gtCardPaint(); },
  gtcclose: async () => gtCardClose(),
  gtcread: async b => { gtCardClose(); store.set(prefKey('pxtab'), 'gita'); if (navStyle() === 'classic'){ S.tab = 'breathe'; S.psub = 'gita'; } else setView('breathe:gita');
    await ACTS.gtopen(b); },
  gtsay: async b => gtSay(b.dataset.k),
});
onChange(async e => {
  const k = e.target.dataset?.gtshow; if (!k) return;
  gtSave(o => { o[k] = e.target.checked; }); const y = scrollY; render(); scrollTo(0, y); return true;
});
onChange(e => { if (e.target.id !== 'gtbjump') return false; gtBookGo(Number(e.target.value), 1); return true; });

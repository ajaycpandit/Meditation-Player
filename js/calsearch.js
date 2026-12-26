/* =================== CALENDAR SEARCH & MUHURTA ===================
   One box on the Calendar tab. Finds, in the next two years (calculated for the place the calendar is set to):
   festivals and observances by name in English or Marathi and common spellings ("amavas", "poornima",
   "संकष्टी"); kinds of days ("ekadashi", "pradosh"); a tithi ("krishna ashtami", "कृ ८"); a nakshatra
   ("pushya") and the classical combinations (Guru-Pushya, Ravi-Pushya, Sarvartha Siddhi, Amrit Siddhi); eclipses;
   family dates and playlists; a date ("15 jan"); and muhurta days for griha pravesh, a vehicle, travel, new work,
   property or naming, from the classical tithi / nakshatra / weekday rules with the day's good Choghadiya
   windows. Words like "next", "march" or "2027" narrow the list. All offline. */
const CS_SYN = [
  [/\b(amavas[a-z]*|amavasy[a-z]*|new ?moon)\b|अमावा?स्या/i, e => e.id === 'amavasya'],
  [/\b(p[ou]+r?nima|pournima|full ?moon)\b|पौर्णिमा/i, e => e.id === 'purnima'],
  [/\b(ekadas?h?i|gyaras)\b|एकादशी/i, e => e.type === 'ekadashi'],
  [/\b(sankash?th?i|angarki)\b|संकष्टी|अंगारकी/i, e => e.id === 'sankashti'],
  [/\bvinayaki\b|विनायकी/i, e => e.id === 'vinayaki'],
  [/\bchaturthi\b|चतुर्थी/i, e => e.type === 'chaturthi' || e.id === 'ganesh'],
  [/\bpradosh\b|प्रदोष/i, e => /^pradosh/.test(e.id)],
  [/\bshiv ?ratri\b|शिवरात्री/i, e => e.id === 'shivratri' || e.id === 'mahashivratri'],
  [/\bsankranti\b|संक्रांती/i, e => e.type === 'sankranti'],
  [/\b(festival|festivals|sana?)\b|सण/i, e => e.type === 'fest'],
  [/\bswami|samarth\b|स्वामी/i, e => e.type === 'saint'],
  [/\b(diwali|deepavali)\b|दिवाळी/i, e => ['vasubaras', 'dhanteras', 'narak', 'lakshmi', 'padwa', 'bhaubeej'].includes(e.id)],
  [/\bnavratri\b|नवरात्र/i, e => e.id === 'ghatasthapana' || e.id === 'dasara'],
];
const CS_MUH = {   // [label, nakshatras, tithis (1–30 at sunrise), weekdays]
  griha: ['Griha pravesh · गृहप्रवेश', [3, 4, 11, 13, 16, 20, 25, 26], [2, 3, 5, 7, 10, 11, 12, 13], [1, 3, 4, 5]],
  vehicle: ['Buying a vehicle · वाहन खरेदी', [0, 4, 6, 7, 12, 13, 14, 16, 21, 22, 23, 26], [2, 3, 5, 6, 7, 10, 11, 12, 13, 15, 17, 18, 20, 21, 22, 25, 26, 27], [1, 3, 4, 5]],
  travel: ['Starting a journey · प्रवास', [0, 4, 6, 7, 12, 16, 21, 22, 26], [2, 3, 5, 7, 10, 11, 12, 13, 17, 18, 20, 22, 25, 26, 27], [1, 3, 4, 5]],
  work: ['Starting new work or a business · शुभारंभ', [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 25, 26], [2, 3, 5, 7, 10, 11, 13, 15], [1, 3, 4, 5]],
  property: ['Buying property or land · मालमत्ता', [3, 4, 6, 7, 11, 13, 16, 20, 21, 25, 26], [2, 3, 5, 6, 7, 10, 11, 12, 13, 15], [1, 3, 4, 5]],
  naming: ['Naming ceremony · नामकरण', [0, 3, 4, 6, 7, 11, 12, 13, 14, 16, 20, 21, 22, 23, 25, 26], [2, 3, 5, 7, 10, 11, 12, 13, 15], [1, 3, 4, 5]],
};
const CS_MUH_WORDS = [[/griha|gruha|house ?warming|new home|गृहप्रवेश|गृह प्रवेश/i, 'griha'], [/vehicle|\bcar\b|bike|scooter|वाहन|गाडी/i, 'vehicle'], [/travel|journey|trip|yatra|प्रवास|यात्रा/i, 'travel'],
  [/new work|business|shop|start(ing)? work|job|office|shubharambh|शुभारंभ|व्यवसाय/i, 'work'], [/property|land|plot|flat|house purchase|मालमत्ता|जमीन/i, 'property'], [/naming|namkaran|naamkaran|नामकरण|बारसे/i, 'naming']];
const CS_MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/* the next two years, one row a day: tithi, nakshatra and weekday at sunrise */
function csScan(place){
  const mk = 'csScan|' + place + '|' + localKey(new Date()); if (S[mk]) return S[mk];
  const loc = pjLoc(place), out = [], d0 = new Date(); d0.setHours(12, 0, 0, 0);
  for (let i = 0; i < 731; i++){ const d = new Date(d0); d.setDate(d0.getDate() + i); const key = localKey(d), r = pjSunTimes(key, loc).rise;
    out.push({ key, wd: d.getDay(), t: pjTithi(r), n: pjNak(r) }); }
  return S[mk] = out;
}
function csParseTithi(q){
  const MR = { 'प्रतिपदा': 1, 'द्वितीया': 2, 'तृतीया': 3, 'चतुर्थी': 4, 'पंचमी': 5, 'षष्ठी': 6, 'सप्तमी': 7, 'अष्टमी': 8, 'नवमी': 9, 'दशमी': 10, 'एकादशी': 11, 'द्वादशी': 12, 'त्रयोदशी': 13, 'चतुर्दशी': 14 };
  let n = 0; PJ_TN.slice(0, 14).forEach(([en], i) => { if (new RegExp('\\b' + en.slice(0, 5), 'i').test(q)) n = i + 1; });
  for (const [k, v] of Object.entries(MR)) if (q.includes(k)) n = v;
  const m = q.match(/(शु|कृ|shukla|krishna|sud|vad)\.?\s*([०-९\d]{1,2})/i); if (m){ n = Number(m[2].replace(/[०-९]/g, c => '०१२३४५६७८९'.indexOf(c))); }
  if (!n || n > 15) return null;
  const pak = /krishna|kṛṣṇa|vad|कृ|waning/i.test(q) ? 'k' : /shukla|sud|शु|waxing/i.test(q) ? 's' : '';
  return { n, pak };
}
function calSearch(qRaw, p){
  const q = qRaw.trim(); if (q.length < 2) return null;
  const place = pjPlace(), ql = q.toLowerCase(), today = localKey(new Date()), y0 = +today.slice(0, 4), res = [];
  const mon = CS_MON.findIndex(m => new RegExp('\\b' + m).test(ql)), yr = (ql.match(/\b(20\d\d)\b/) || [])[1], next = /\bnext\b|पुढ/.test(ql);
  const keep = k => k >= today && (mon < 0 || +k.slice(5, 7) - 1 === mon) && (!yr || k.startsWith(yr));
  const evAll = [y0, y0 + 1, y0 + 2].flatMap(y => pjYearCached(y, place));
  const add = (key, title, sub, col, extra = '') => res.push({ key, title, sub, col, extra });
  // muhurta
  const mk = (CS_MUH_WORDS.find(([re]) => re.test(q)) || [])[1];
  if (/marriage|wedding|vivah|lagna|विवाह|लग्न/i.test(q)) return { note: 'A marriage muhurta depends on both horoscopes, the months when Guru and Shukra are visible, and family tradition, so the app doesn\u2019t pick one. Your priest can, and the Calendar shows each day\u2019s panchang to help.', rows: [] };
  if (mk){ const [label, NK, TT, WD] = CS_MUH[mk];
    for (const d of csScan(place)){ if (!keep(d.key) || !NK.includes(d.n) || !TT.includes(d.t) || !WD.includes(d.wd)) continue;
      const i = pjDayInfo(d.key, place); if (i.bhadra.some(([a]) => !/\(/.test(a))) continue;   // a Bhadra starting that day: skip
      const sun = Math.floor(pjSid(i.rise) / 30), m = i.month.m;
      if (i.month.adhik) continue;                                                                  // no beginnings in an adhik month
      if (['griha', 'property', 'work'].includes(mk) && (sun === 8 || sun === 11)) continue;          // kharmas: the sun in Dhanu or Meena
      if (mk === 'griha' && ([4, 5, 6].includes(m) || (m === 3 && d.t >= 11) || (m === 7 && d.t <= 10))) continue;   // chaturmas
      const good = i.chogDay.filter(([n, t]) => PJ_CHOG[n][1] > 0 && t !== i.rahu[0]).map(([n, t]) => `${n} ${t}`);
      add(d.key, `${PJ_NK[d.n][1]} · ${pjTithiLong(i)}`, `Good windows from ${good.slice(0, 3).join(', ')} · avoid Rahu kaal ${i.rahu[0]}–${i.rahu[1]}`, '#7fd6c2');
      if (res.length >= (next ? 1 : 12)) break; }
    return { title: label, note: 'From the classical rules: good nakshatra, tithi and weekday; no Bhadra that day; no adhik month; for griha pravesh, property and new work not in kharmas (sun in Dhanu or Meena), and for griha pravesh not in chaturmas. Choghadiya times are when each good period begins; it lasts about 1½ hours. For griha pravesh, property or a naming ceremony, treat this as a starting point and confirm with your priest.', rows: res };
  }
  // eclipses
  if (/eclipse|grahan|grahana|ग्रहण/i.test(q)){ const ecl = pjEclipses(place);
    if (!ecl){ pjAstro().then(() => calSearchPaint()).catch(() => {}); return { note: 'Loading eclipse data…', rows: [] }; }
    return { title: 'Eclipses · ग्रहण', rows: ecl.map(e => ({ key: localKey(new Date(e.at)), title: `${e.en} · ${e.mr}`, sub: e.note, col: e.seen ? '#f29bb2' : '#8b90b0' })) };
  }
  // a date
  const dm = ql.match(/^(\d{1,2})[\s/.-]*([a-z]{3})[a-z]*(?:\s+(\d{4}))?$/) || ql.match(/^([a-z]{3})[a-z]*\s+(\d{1,2})(?:\s+(\d{4}))?$/);
  if (dm){ const [a, b, c] = dm.slice(1), day = /\d/.test(a) ? +a : +b, mi = CS_MON.indexOf((/\d/.test(a) ? b : a).slice(0, 3)); if (mi >= 0 && day >= 1 && day <= 31){
    let yy = c ? +c : y0; let k = localKey(new Date(yy, mi, day)); if (!c && k < today) k = localKey(new Date(yy + 1, mi, day));
    const i = pjDayInfo(k, place); return { rows: [{ key: k, title: keyToDate(k).toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), sub: `${pjTithiLong(i)} · ${PJ_NK[i.nak][1]}`, col: '#e9c46a' }] }; } }
  // nakshatra combinations
  const combos = [[/guru ?pushya|गुरु ?पुष्य/i, 'Guru-Pushya · गुरुपुष्यामृत', d => d.wd === 4 && d.n === 7], [/ravi ?pushya|रवि ?पुष्य/i, 'Ravi-Pushya · रविपुष्यामृत', d => d.wd === 0 && d.n === 7],
    [/sarvartha|सर्वार्थ/i, 'Sarvartha Siddhi yoga · सर्वार्थसिद्धी', d => [[12, 18, 11, 7, 0, 20, 25], [21, 3, 4, 7, 16], [0, 25, 2, 8], [3, 16, 12, 2, 4], [26, 16, 0, 6, 7], [26, 16, 0, 6, 21], [21, 3, 14]][d.wd].includes(d.n)],
    [/amrit ?siddhi|अमृतसिद्धी/i, 'Amrit Siddhi yoga · अमृतसिद्धी', d => [12, 4, 0, 16, 7, 26, 3][d.wd] === d.n]];
  for (const [re, label, f] of combos) if (re.test(q)){ for (const d of csScan(place)){ if (!keep(d.key) || !f(d)) continue; const i = pjDayInfo(d.key, place);
    add(d.key, `${DAYS[d.wd][1]} · ${PJ_NK[d.n][1]}`, `${pjTithiLong(i)} · nakshatra until ${i.nakEnd}`, '#e9c46a'); if (res.length >= (next ? 1 : 15)) break; }
    return { title: label, note: 'The nakshatra is the one at sunrise. A good day traditionally for buying gold, starting studies or new ventures.', rows: res }; }
  // observances by kind or name
  const syn = CS_SYN.filter(([re]) => re.test(q)).map(([, f]) => f), words = ql.replace(/\b(next|in|on|the|of|20\d\d|jan\w*|feb\w*|mar\w*|apr\w*|may|jun\w*|jul\w*|aug\w*|sep\w*|oct\w*|nov\w*|dec\w*)\b/g, ' ').trim();
  const evHits = evAll.filter(e => keep(e.date) && (syn.some(f => f(e)) || (words.length >= 3 && (e.en.toLowerCase().includes(words) || e.mr.includes(words.trim())))));
  const seen = new Set(); for (const e of evHits){ if (seen.has(e.date + e.en)) continue; seen.add(e.date + e.en); const i = pjDayInfo(e.date, place);
    add(e.date, calName(e), `${pjTithiLong(i)}${e.id === 'sankashti' ? ` · moonrise ${i.moonrise}` : ''}`, CAL_COL[e.type] || '#ccc'); }
  // family dates and playlists
  if (p && words.length >= 2){ for (const f of calFamily(p).filter(f => f.name.toLowerCase().includes(words))) for (let y = y0; y <= y0 + 2; y++) for (const k of f.by === 'date' ? [`${y}-${f.md}`] : pjTithiDates(f.m, f.t, y, place)) if (keep(k)) add(k, esc(f.name), 'Family date', '#c9b0f5');
    for (const pl of p.playlists.filter(x => x.name.toLowerCase().includes(words))) for (const d of csScan(place).slice(0, 120)) if (keep(d.key) && plansFor(p, d.key).some(x => x.pl.id === pl.id)){ add(d.key, esc(pl.name), 'Scheduled playlist', '#8f98ef'); if (res.filter(r => r.title === esc(pl.name)).length >= 6) break; } }
  // a tithi or a nakshatra
  if (!res.length){ const tq = csParseTithi(q);
    if (tq){ for (const d of csScan(place)){ const n = d.t > 15 ? d.t - 15 : d.t, pk = d.t > 15 ? 'k' : 's'; if (!keep(d.key) || n !== tq.n || (tq.pak && tq.pak !== pk) || d.t === 30 || d.t === 15) continue;
      const i = pjDayInfo(d.key, place); add(d.key, pjTithiLong(i), `${pjTithiEn(d.t)} · until ${i.tithiEnd}`, '#d4d8ea'); if (res.length >= (next ? 1 : 15)) break; } }
    else { const nk = PJ_NK.findIndex(([en, mr]) => new RegExp('\\b' + en.split(' ')[0].slice(0, 5), 'i').test(q) || q.includes(mr));
      if (nk >= 0) for (const d of csScan(place)){ if (!keep(d.key) || d.n !== nk) continue; const i = pjDayInfo(d.key, place); add(d.key, `${PJ_NK[nk][1]} · ${PJ_NK[nk][0]}`, `${pjTithiLong(i)} · until ${i.nakEnd}`, '#93cdf7'); if (res.length >= (next ? 1 : 15)) break; } } }
  res.sort((a, b) => a.key < b.key ? -1 : 1);
  return { rows: next ? res.slice(0, 1) : res.slice(0, 30) };
}
function calSearchHTML(){
  const q = S.calQ || '';
  return `<div class="cxsearch"><input type="search" id="calq" value="${esc(q)}" placeholder="Search: amavasya, grahan, guru pushya, griha pravesh, 15 jan…" aria-label="Search the calendar" autocomplete="off" enterkeyhint="search">
    ${q ? '' : `<div class="cxsugg">${['next amavasya', 'ekadashi', 'grahan', 'guru pushya', 'griha pravesh', 'vehicle', 'diwali'].map(s => `<button class="cxchip" data-act="calqs" data-q="${s}" aria-pressed="false">${s}</button>`).join('')}</div>`}
    <div id="calres" aria-live="polite">${calSearchBody(q)}</div></div>`;
}
function calSearchBody(q){
  const r = q ? calSearch(q, curProfile()) : null; if (!r) return '';
  const rows = r.rows.map(x => { const d = keyToDate(x.key);
    return `<li><span class="cxupd"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${calDig(d.getDate())}</b><span>${d.toLocaleDateString(undefined, { month: 'short', year: d.getFullYear() !== new Date().getFullYear() ? '2-digit' : undefined })}</span></span><i style="background:${x.col}"></i>
      <button class="cxupt" data-act="calgo" data-key="${x.key}"><span><b>${x.title}</b></span><span class="mute">${esc(x.sub).replace(/&lt;span class=&quot;pjmr&quot;&gt;|&lt;\/span&gt;/g, '')}</span></button></li>`; }).join('');
  return `${r.title ? `<h3 class="cxrt">${esc(r.title)}</h3>` : ''}${r.note ? `<p class="mute cxsmall">${esc(r.note)}</p>` : ''}${rows ? `<ul class="list cxup">${rows}</ul>` : r.note ? '' : `<p class="mute">Nothing found for “${esc(q)}”. Try a festival, a tithi (krishna ashtami), a nakshatra (pushya), grahan, or griha pravesh.</p>`}`;
}
function calSearchPaint(){ const box = $('#calres'); if (box) box.innerHTML = calSearchBody(S.calQ || ''); }
addEventListener('input', e => {
  if (e.target.id !== 'calq') return; S.calQ = e.target.value;
  clearTimeout(S.calQT); S.calQT = setTimeout(() => { calSearchPaint(); const sg = $('.cxsugg'); if (sg) sg.hidden = !!S.calQ; }, 250);
});

/* ---------- what this feature's buttons do (registered with events.js) ---------- */
onAct({
  calqs: async b => { S.calQ = b.dataset.q; render(); const i = $('#calq'); if (i){ i.focus(); i.setSelectionRange(i.value.length, i.value.length); } },
});

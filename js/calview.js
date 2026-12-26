/* =================== CALENDAR TAB ===================
   Its own tab in every layout. Month view with the tithi under each date and dots for Hindu days, playlists and
   family dates; a day panel with the day's observances (what they're for, the time that matters, a matching
   practice, a reminder), family dates, playlists (planning from calendar.js), and the full panchang
   (pjday.js); an Upcoming list with eclipses. Everything can be calculated for where you live or for India
   (Mumbai, like Kalnirnay); when an observance falls on another day in the other place, the day says so.
   Reminders go to the phone's own calendar as an .ics file, so the phone alerts even when the app is closed. */
const CAL_COL = { ekadashi: '#e9c46a', moon: '#d4d8ea', chaturthi: '#f0a35e', pradosh: '#5fc8bd', fest: '#f29bb2', saint: '#d9a86c', sankranti: '#93cdf7' };
const CAL_DO = {
  ekadashi: ['A day of fasting and remembering Vishnu.', 'ॐ नमो भगवते वासुदेवाय', 'jap'],
  pradosh: ['Shiva is worshipped at dusk, in the pradosh time after sunset.', 'ॐ नमः शिवाय', 'jap'],
  chaturthi: ['A day for Ganesh. On Sankashti, the fast ends after moonrise.', 'ॐ गं गणपतये नमः', 'jap'],
  moon: ['Full and new moons are good days for quiet practice; Amavasya is also for remembering ancestors.', '', 'sit'],
  sankranti: ['The sun moves into a new sign.', '', 'surya'],
  saint: ['A day to remember Shri Swami Samarth.', 'श्री स्वामी समर्थ जय जय स्वामी समर्थ', 'jap'],
  fest: ['', '', ''],
  datta: ['The birth of Lord Dattatreya, on Margashirsha Purnima.', 'दिगंबरा दिगंबरा श्रीपाद वल्लभ दिगंबरा', 'jap'],
  makar: ['The sun enters Capricorn and Uttarayan begins. तिळगूळ घ्या, गोड गोड बोला!', '', 'surya'],
  ganesh: ['The ten days of Ganesh begin.', 'ॐ गं गणपतये नमः', 'jap'],
  mahashivratri: ['The great night of Shiva: fasting and worship through the night.', 'ॐ नमः शिवाय', 'jap'],
  ramnavami: ['The birth of Shri Ram, at midday.', 'श्री राम जय राम जय जय राम', 'jap'],
  hanuman: ['The birth of Hanuman.', '', 'jap'],
  janmashtami: ['The birth of Shri Krishna, at midnight.', 'ॐ नमो भगवते वासुदेवाय', 'jap'],
  gurupurnima: ['A day to honour your teachers.', '', 'sit'],
};
const calPr = () => pjPrefs();
const calDig = x => calPr().mrdig ? pjMrNum(x) : String(x);
const calName = e => { const L = calPr().lang; return L === 'en' ? esc(e.en) : L === 'mr' ? esc(e.mr) : `${esc(e.en)} <span class="pjmr">${esc(e.mr)}</span>`; };
const calTypeOn = t => calPr().types.includes(t);
const calEvents = (key, place = pjPlace()) => calPr().on === false ? [] : pjYearCached(+key.slice(0, 4), place).filter(e => e.date === key && calTypeOn(e.type) && !(e.type === 'sankranti' && e.id === 'sank9' && calTypeOn('fest')));
const calRemSet = () => { try { return new Set(JSON.parse(store.get(prefKey('pjrem')) || '[]')); } catch { return new Set(); } };
const calRemOn = e => { const s = calRemSet(); return s.has('type:' + e.type) || s.has(e.date + e.id); };
/* family dates: [{ id, name, by: 'date'|'tithi', md: 'MM-DD', m, t }] on the profile */
const calFamily = p => (p.family || []);
function calFamOn(p, key){ const y = +key.slice(0, 4);
  return calPr().nofam ? [] : calFamily(p).filter(f => f.by === 'date' ? key.slice(5) === f.md : pjTithiDates(f.m, f.t, y).includes(key)); }
const calPlaceName = id => (PJ_PLACES.find(x => x[0] === id) || [])[1] || id;

function viewCalendar(p){
  const pr = calPr(), place = pjPlace(), today = localKey(new Date()), m = S.calMonth, y = m.getFullYear(), mo = m.getMonth();
  const startDow = new Date(y, mo, 1).getDay(), nDays = new Date(y, mo + 1, 0).getDate();
  const played = {}; for (const e of allHistory(p)){ const k = localKey(new Date(e.at)); played[k] = (played[k] || 0) + 1; }
  const ti = pjDayInfo(today, place);
  const soon = [0, 1, 2].map(i => { const d = new Date(); d.setDate(d.getDate() + i); return localKey(d); }).flatMap(k => calEvents(k).map(e => ({ ...e, k }))).find(e => e.id === 'sankashti' || e.type === 'ekadashi' || e.type === 'fest');
  const soonLine = soon ? `${soon.k === today ? 'Today' : soon.k === localKey(new Date(Date.now() + 864e5)) ? 'Tomorrow' : keyToDate(soon.k).toLocaleDateString(undefined, { weekday: 'long' })}: ${esc(soon.en)}${soon.id === 'sankashti' ? ` — moonrise ${pjDayInfo(soon.k, place).moonrise}` : ''}` : '';
  const cells = [];
  for (let i = 0; i < startDow; i++) cells.push('<span class="cxcell blank" aria-hidden="true"></span>');
  for (let d = 1; d <= nDays; d++){
    const key = localKey(new Date(y, mo, d)), t = pjTithiAt(key, place), ev = calEvents(key), plans = pr.nolists ? [] : plansFor(p, key), fam = calFamOn(p, key);
    const dots = [...new Set(ev.map(e => CAL_COL[e.type] || '#ccc'))].slice(0, 2); if (plans.length) dots.push('#8f98ef'); if (fam.length) dots.push('#c9b0f5');
    const label = `${keyToDate(key).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, ${pjTithiEn(t)}${ev.length ? ': ' + ev.map(e => e.en).join(', ') : ''}${fam.length ? ', ' + fam.map(f => f.name).join(', ') : ''}${plans.length ? ', ' + plans.map(x => x.pl.name).join(', ') : ''}${played[key] ? `, ${played[key]} played` : ''}`;
    cells.push(`<button class="cxcell ${key === today ? 'today' : ''} ${key === S.calDay ? 'sel' : ''}" data-act="calday" data-key="${key}" aria-label="${esc(label)}" aria-pressed="${key === S.calDay}">
      ${t === 15 || t === 30 ? `<i class="cxmoon ${t === 15 ? 'full' : ''}" aria-hidden="true"></i>` : ''}${played[key] ? '<i class="cxdone" aria-hidden="true">✓</i>' : ''}
      <span class="cxn">${calDig(d)}</span><span class="cxt ${t === 15 || t === 30 ? 'hi' : ''}">${pjTithiShort(t)}</span><span class="cxdots">${dots.slice(0, 3).map(c => `<i style="background:${c}"></i>`).join('')}</span></button>`);
  }
  const chip = (k, label, col, on) => `<button class="cxchip" data-act="calchip" data-k="${k}" aria-pressed="${on}"><i style="background:${col}"></i>${label}</button>`;
  return `<div class="card calx">
    <div class="cxhead"><h2>Calendar <span class="cxmrt">· दिनदर्शिका</span></h2>
      <button class="cxbtn" data-act="calmr" aria-pressed="${!!pr.mrdig}" aria-label="Marathi digits">१२३</button>
      <button class="cxbtn" data-act="calset" aria-expanded="${!!S.calSet}" aria-label="Calendar settings">${ICONS.gear || '⚙'}</button></div>
    <p class="cxsamv">${pjSamvat(today, place)}</p>
    <div class="cxplace" role="group" aria-label="Calculate for">
      <button data-act="calplace" data-k="home" aria-pressed="${pjMode() === 'home'}"><b>Where I live</b><span>${esc(calPlaceName(pjHome()).split(' (')[0])} · your clock</span></button>
      <button data-act="calplace" data-k="india" aria-pressed="${pjMode() === 'india'}"><b>India</b><span>Mumbai · like Kalnirnay</span></button></div>
    ${S.calSet ? calSettings(p) : ''}
    <div class="cxtoday"><b>Today · ${keyToDate(today).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</b> · ${pjTithiLong(ti)} · ${PJ_NK[ti.nak][1]} नक्षत्र<br>
      <span>ब्राह्म मुहूर्त ${ti.brahma[0]} – ${ti.brahma[1]}</span><br><span>Rahu kaal · राहुकाळ ${ti.rahu[0]} – ${ti.rahu[1]}</span>${soonLine ? `<br><span>${soonLine}</span>` : ''}</div>
    ${calSearchHTML()}
    <div class="seg cxview" role="group" aria-label="View"><button data-act="calview" data-k="month" aria-pressed="${S.calView !== 'up'}">Month</button><button data-act="calview" data-k="up" aria-pressed="${S.calView === 'up'}">Upcoming</button></div>
    <div class="cxchips">${chip('lists', 'Playlists', '#8f98ef', !pr.nolists)}${PJ_TYPES.map(([k, en]) => chip(k, esc(en.split(' &')[0].split(' ·')[0]), CAL_COL[k] || '#ccc', pr.types.includes(k))).join('')}${chip('family', 'Family', '#c9b0f5', !pr.nofam)}</div>
    ${S.calView === 'up' ? calUpcomingView(p) : `
    <div class="cxmhead"><button class="iconbtn" data-act="calnav" data-dir="-1" aria-label="Previous month">‹</button>
      <div class="cxmname"><b>${m.toLocaleDateString(undefined, { month: 'long' })} ${calDig(y)}</b><span>${calMonthsSpan(y, mo, place)}</span></div>
      <button class="btn sm" data-act="calnav" data-dir="0">Today</button><button class="iconbtn" data-act="calnav" data-dir="1" aria-label="Next month">›</button></div>
    <div class="cxgrid">${(pr.mrdig ? ['रवि', 'सोम', 'मंगळ', 'बुध', 'गुरु', 'शुक्र', 'शनि'] : DAYS.map(([, n]) => n.slice(0, 3))).map(n => `<span class="cxdow">${n}</span>`).join('')}${cells.join('')}</div>
    <p class="mute cxkey">Under each date: the tithi at sunrise (शु = waxing, कृ = waning) · ✓ practised · <i style="background:#8f98ef"></i> playlist · <i style="background:#c9b0f5"></i> family date</p>
    ${calDayPanel(p, S.calDay)}`}
  </div>`;
}
function calMonthsSpan(y, mo, place){
  const a = pjDayInfo(localKey(new Date(y, mo, 1)), place).month, b = pjDayInfo(localKey(new Date(y, mo + 1, 0)), place).month;
  const nm = x => (x.adhik ? 'अधिक ' : '') + PJ_MONTHS[x.m][1], ne = x => (x.adhik ? 'Adhik ' : '') + PJ_MONTHS[x.m][0];
  return a.m === b.m && a.adhik === b.adhik ? `${nm(a)} · ${ne(a)}` : `${nm(a)} – ${nm(b)} · ${ne(a)} – ${ne(b)}`;
}
function calSettings(p){
  const pr = calPr();
  return `<div class="cxset">
    <label class="medsel">Where I live<select id="pjhome">${PJ_PLACES.map(([k, l]) => `<option value="${k}" ${pjHome() === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
    <label class="medsel">Names<select id="pjlang">${[['both', 'English and मराठी'], ['en', 'English'], ['mr', 'मराठी']].map(([k, l]) => `<option value="${k}" ${pr.lang === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label class="medsel">My rashi<select id="pjmyr"><option value="">Not set</option>${PJ_RS.map(([en, mr], i) => `<option value="${i}" ${pr.myr === i ? 'selected' : ''}>${mr} · ${en}</option>`).join('')}</select></label>
    <label class="medsel">My nakshatra<select id="pjmyn"><option value="">Not set</option>${PJ_NK.map(([en, mr], i) => `<option value="${i}" ${pr.myn === i ? 'selected' : ''}>${mr} · ${en}</option>`).join('')}</select></label>
    <label class="cb"><input type="checkbox" id="pjon" ${pr.on !== false ? 'checked' : ''}> Show Hindu calendar days</label>
    <p class="mute" style="font-size:.8rem;margin:.3rem 0 0">Calculated on this phone from the sun and moon (no internet). Each observance follows the traditional time for it (sunrise for most, midday, evening, midnight or moonrise for some), so close calls can differ by a day from a printed almanac.</p></div>`;
}
function calDayPanel(p, key){
  const place = pjPlace(), info = pjDayInfo(key, place), d = keyToDate(key), today = localKey(new Date()), pr = calPr();
  const rel = key === today ? 'Today' : key === localKey(new Date(Date.now() + 864e5)) ? 'Tomorrow' : key < today ? 'Past' : '';
  const ev = calEvents(key), other = pjYearCached(+key.slice(0, 4), pjOther()).concat(pjYearCached(+key.slice(0, 4) + (key.slice(5) > '12-25' ? 1 : -1), pjOther()));
  const evHtml = ev.map(e => {
    const o = other.find(x => x.id === e.id && Math.abs(keyToDate(x.date) - keyToDate(e.date)) < 2.5 * 864e5);
    const oLine = o && o.date !== e.date ? `In ${pjMode() === 'india' ? esc(calPlaceName(pjHome()).split(' (')[0]) : 'India'}: ${keyToDate(o.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}` : '';
    let keyT = ''; if (e.id === 'sankashti') keyT = `Moonrise ${info.moonrise} — break the fast after moonrise`;
    else if (e.type === 'ekadashi'){ const pa = pjParan(key, place); keyT = `Break the fast (पारण) ${keyToDate(pa.key).toLocaleDateString(undefined, { weekday: 'long' })} ${pa.from} – ${pa.to}`; }
    else if (e.type === 'pradosh') keyT = `Pradosh time: from sunset ${info.sunset}, about 1½ hours`;
    const dd = CAL_DO[e.id] || CAL_DO[e.type] || CAL_DO.fest, on = calRemOn(e), rk = e.date + e.id;
    const act = dd[2] === 'jap' ? `<button class="btn sm pxq" data-act="japgo">▶ Jap Mala</button>` : dd[2] === 'sit' ? `<button class="btn sm pxq" data-act="medstart" data-k="silent">▶ Silent sitting</button>` : dd[2] === 'surya' ? `<button class="btn sm pxq" data-act="yostart" data-k="surya">▶ Surya Namaskar</button>` : '';
    return `<li class="cxev"><div class="cxevh"><i style="background:${CAL_COL[e.type] || '#ccc'}"></i><span class="t"><b>${calName(e)}</b><span class="mute">${esc((PJ_TYPES.find(x => x[0] === e.type) || [, ''])[1])}</span></span>
        <button class="iconbtn cxbell" data-act="calrem" data-k="${rk}" aria-pressed="${on}" aria-label="${on ? 'Reminder set for' : 'Set a reminder for'} ${esc(e.en)}">🔔</button></div>
      ${oLine ? `<p class="cxother">${oLine}</p>` : ''}${keyT ? `<p class="cxkeyt">${keyT}</p>` : ''}${dd[0] ? `<p class="cxabout">${esc(dd[0])}</p>` : ''}
      ${dd[1] || act ? `<div class="cxacts">${dd[1] ? `<span class="cxmantra" lang="mr">${dd[1]}</span>` : ''}${act}</div>` : ''}
      ${S.calRem === rk ? calRemForm(e) : ''}</li>`;
  }).join('');
  const fam = calFamOn(p, key);
  return `<div class="cxday"><h3>${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3>
    <p class="cxsub">${PJ_WDM[d.getDay()]} · ${pjTithiLong(info)}${rel ? ' · ' + rel : ''}</p>
    ${ev.length ? `<ul class="list cxevs">${evHtml}</ul>` : ''}
    ${fam.length ? `<ul class="list cxfam">${fam.map(f => `<li><i style="background:#c9b0f5"></i><span class="t"><b>${esc(f.name)}</b><span class="mute">${f.by === 'date' ? 'Every year on this date' : `${(PJ_MONTHS[f.m] || [])[1]} ${f.t <= 15 ? 'शु.' : 'कृ.'} ${pjMrNum(f.t <= 15 ? f.t : f.t - 15)} · repeats by tithi`}</span></span><button class="btn sm" data-act="calfamics" data-id="${f.id}" aria-label="Reminder for ${esc(f.name)}">🔔</button><button class="btn sm danger" data-act="calfamrm" data-id="${f.id}" aria-label="Remove ${esc(f.name)}">✕</button></li>`).join('')}</ul>` : ''}
    ${calPanchangHTML(info)}
    ${calSkyHTML(info)}
    ${calRashiHTML(info)}
    <div class="row cxadd"><button class="btn sm" data-act="calfam" aria-expanded="${!!S.calFam}">＋ Family date</button></div>
    ${S.calFam ? calFamForm(info) : ''}
    ${dayPanel(p, key)}</div>`;
}
function calPanchangHTML(i){
  const open = S.calPOpen !== false, ch = (S.calNight ? i.chogNight : i.chogDay);
  return `<div class="cxpan"><button class="cxpanh" data-act="calpan" aria-expanded="${open}"><span><b>Panchang · पंचांग</b><span class="mute">${pjMode() === 'india' ? 'Calculated for Mumbai, India time' : `Calculated for ${esc(calPlaceName(i.place).split(' (')[0])}, your clock`}</span></span><span aria-hidden="true">${open ? '⌃' : '⌄'}</span></button>
    ${!open ? '' : `<div class="cxlimbs">
      ${[['TITHI · तिथी', pjTithiLong(i), `${pjTithiEn(i.tithi)} · until ${i.tithiEnd}`], ['VARA · वार', PJ_WDM[i.wd], DAYS[i.wd][1]], ['NAKSHATRA · नक्षत्र', PJ_NK[i.nak][1], `${PJ_NK[i.nak][0]} · until ${i.nakEnd}`],
        ['YOGA · योग', PJ_YG[i.yoga], `until ${i.yogaEnd}`], ['KARANA · करण', i.karana, 'at sunrise'], ['MOON RASHI · चंद्र राशी', PJ_RS[i.rashi][1], `${PJ_RS[i.rashi][0]} · until ${i.rashiEnd}`]]
        .map(([k, v, s]) => `<div><span class="k">${k}</span><b>${v}</b><span class="s">${s}</span></div>`).join('')}</div>
      <div class="cxsun">${[['Sunrise', i.sunrise], ['Sunset', i.sunset], ['Moonrise', i.moonrise]].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('')}</div>
      <div class="cxbrahma"><span><span class="k">BRAHMA MUHURTA · ब्राह्म मुहूर्त</span><b>${i.brahma[0]} – ${i.brahma[1]}</b><span class="s">The traditional best time to meditate</span></span><button class="btn sm" data-act="calbrahma" data-t="${esc(i.brahma[0])}">Remind me</button></div>
      ${i.bhadra.map(([a, b]) => `<p class="cxwarn"><b>Bhadra · भद्रा</b> ${a} – ${b}<span>Vishti karana: many avoid starting new work in this time</span></p>`).join('')}
      ${i.panchak.map(([a, b]) => `<p class="cxwarn"><b>Panchak · पंचक</b> ${a} – ${b}<span>Moon in the last five nakshatras: some avoid certain work</span></p>`).join('')}
      <dl class="cxkaal">${[['Rahu kaal · राहुकाळ', `${i.rahu[0]} – ${i.rahu[1]}`, 'bad'], ['Yamaganda · यमगंड', `${i.yama[0]} – ${i.yama[1]}`], ['Gulika · गुलिक', `${i.gulika[0]} – ${i.gulika[1]}`],
        ['Durmuhurta · दुर्मुहूर्त', i.dur.map(([a, b]) => `${a}–${b}`).join(', ')], ['Abhijit muhurta · अभिजित', `${i.abhijit[0]} – ${i.abhijit[1]}`, 'good']].map(([k, v, c]) => `<div class="${c || ''}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      <div class="cxchogh"><b>Choghadiya · चौघडिया</b><div class="seg" role="group" aria-label="Day or night"><button data-act="calnight" data-k="0" aria-pressed="${!S.calNight}">Day</button><button data-act="calnight" data-k="1" aria-pressed="${!!S.calNight}">Night</button></div></div>
      <div class="cxchog">${ch.map(([n, t]) => { const [mr, g] = PJ_CHOG[n]; return `<div class="${g > 0 ? 'good' : g < 0 ? 'bad' : ''}"><b>${n} · ${mr}</b><span>${t}</span></div>`; }).join('')}</div>
      <p class="mute cxsmall">Green: good to begin something · red: traditionally avoided. Times are close calculations, within a few minutes of a printed panchang.</p>`}</div>`;
}
function calSkyHTML(i){
  const pl = pjPlanets(i.rise);
  if (!pl){ pjAstro().then(() => { if (document.querySelector('.cxsky.wait')) render(); }).catch(() => {}); return `<div class="cxsky wait"><b>Sky today · ग्रहस्थिती</b><p class="mute">Loading…</p></div>`; }
  const PN = [['Sun', 'रवि'], ['Moon', 'चंद्र'], ['Mars', 'मंगळ'], ['Mercury', 'बुध'], ['Jupiter', 'गुरु'], ['Venus', 'शुक्र'], ['Saturn', 'शनि'], ['Rahu', 'राहू'], ['Ketu', 'केतू']];
  return `<div class="cxsky"><b>Sky today · ग्रहस्थिती</b><div class="cxplanets">${PN.map(([k, mr]) => `<span><b>${mr}</b> ${PJ_RS[pl[k]][1]}</span>`).join('')}</div><p class="mute cxsmall">Sidereal signs (Lahiri) at sunrise</p></div>`;
}
function calRashiHTML(i){
  const pr = calPr(), link = `<a class="cxlink" href="https://www.kalnirnay.com/" target="_blank" rel="noopener">Read rashi bhavishya on Kalnirnay ↗</a>`;
  if (pr.myr == null && pr.myn == null) return `<div class="cxrashi"><b>For your rashi</b><p class="mute">Set your rashi and nakshatra in ⚙ to see Chandrabal and Tarabal for each day.</p>${link}</div>`;
  const rows = [];
  if (pr.myr != null){ const c = ((i.rashi - pr.myr + 12) % 12) + 1, g = [1, 3, 6, 7, 10, 11].includes(c);
    rows.push([`Chandrabal · चंद्रबळ <span class="mute">(moon ${c}${c === 1 ? 'st' : c === 2 ? 'nd' : c === 3 ? 'rd' : 'th'} from your rashi)</span>`, c === 8 ? 'Chandrashtama: take care' : g ? 'Good' : 'Not favourable', g ? 'good' : 'bad']); }
  if (pr.myn != null){ const t = ((i.nak - pr.myn + 27) % 27) % 9 + 1, TB = ['', 'Janma', 'Sampat', 'Vipat', 'Kshema', 'Pratyak', 'Sadhana', 'Naidhana', 'Mitra', 'Parama Mitra'], g = [2, 4, 6, 8, 9].includes(t);
    rows.push([`Tarabal · ताराबळ <span class="mute">(${TB[t]} tara)</span>`, g ? 'Good' : t === 1 ? 'Mixed' : 'Not favourable', g ? 'good' : t === 1 ? '' : 'bad']); }
  return `<div class="cxrashi"><b>For your rashi${pr.myr != null ? ' · ' + PJ_RS[pr.myr][1] : ''}</b><dl class="cxkaal">${rows.map(([k, v, c]) => `<div class="${c}"><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl><p class="mute cxsmall">Traditional rules for choosing a good day, not predictions.</p>${link}</div>`;
}
function calRemForm(e){
  const w = S.calRemWhen ||= { eve: true, morn: false }, all = S.calRemAll;
  return `<div class="cxremf"><b>Remind me</b><div class="row">${[['eve', 'Evening before · 7 pm'], ['morn', 'That morning · 6 am']].map(([k, l]) => `<button class="btn sm" data-act="calremw" data-k="${k}" aria-pressed="${!!w[k]}">${l}</button>`).join('')}</div>
    <div class="row">${[[0, 'Just this one'], [1, `Every ${esc((PJ_TYPES.find(x => x[0] === e.type) || [, 'one'])[1].split(' &')[0])} for 12 months`]].map(([k, l]) => `<button class="btn sm" data-act="calrema" data-k="${k}" aria-pressed="${!!all === !!k}">${l}</button>`).join('')}</div>
    <button class="btn pri" data-act="calremgo" data-k="${e.date + e.id}">Add to my phone's calendar</button><p class="mute cxsmall">Your phone's Calendar sends the alert, even when the app is closed.</p></div>`;
}
function calFamForm(i){
  const f = S.calFamF ||= { by: 'tithi', name: '' }, d = keyToDate(i.key);
  return `<form class="cxfamf" id="calfamform"><label>Name<input id="calfamname" value="${esc(f.name)}" placeholder="e.g. Aaji's birthday" maxlength="60" required></label>
    <div class="row" role="group" aria-label="Repeat each year by"><button type="button" class="btn sm" data-act="calfamby" data-k="date" aria-pressed="${f.by === 'date'}">By date · ${d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</button><button type="button" class="btn sm" data-act="calfamby" data-k="tithi" aria-pressed="${f.by === 'tithi'}">By tithi · ${pjTithiLong(i)}</button></div>
    <button class="btn pri">Save family date</button></form>`;
}
function calUpcomingView(p){
  const place = pjPlace(), rows = [], t0 = new Date(); t0.setHours(0, 0, 0, 0);
  for (let i = 0; i < 75 && rows.length < 24; i++){ const d = new Date(t0); d.setDate(t0.getDate() + i); const key = localKey(d);
    for (const e of calEvents(key)) rows.push({ key, i, html: `<b>${calName(e)}</b>`, col: CAL_COL[e.type], e });
    for (const f of calFamOn(p, key)) rows.push({ key, i, html: `<b>${esc(f.name)}</b> <span class="mute">family date</span>`, col: '#c9b0f5' }); }
  const ecl = pjEclipses(place);
  if (!ecl) pjAstro().then(() => { if (document.querySelector('.cxecl.wait')) render(); }).catch(() => {});
  return `<ul class="list cxup">${rows.map(r => { const d = keyToDate(r.key), on = r.e && calRemOn(r.e);
    return `<li><span class="cxupd"><span>${d.toLocaleDateString(undefined, { weekday: 'short' })}</span><b>${calDig(d.getDate())}</b><span>${d.toLocaleDateString(undefined, { month: 'short' })}</span></span><i style="background:${r.col}"></i>
      <button class="cxupt" data-act="calgo" data-key="${r.key}"><span>${r.html}</span><span class="mute">${r.i === 0 ? 'today' : r.i === 1 ? 'tomorrow' : `in ${r.i} days`}</span></button>${r.e ? `<span class="cxbellst" aria-label="${on ? 'reminder set' : ''}">${on ? '🔔' : ''}</span>` : ''}</li>`; }).join('') || '<li class="mute">Nothing in the next few weeks with these filters.</li>'}</ul>
    <div class="cxecl ${ecl ? '' : 'wait'}"><h3>Eclipses · ग्रहण</h3>${!ecl ? '<p class="mute">Loading…</p>' : ecl.map(e => `<div class="cxecli ${e.seen && e.kind !== 'penumbral' ? 'seen' : ''}"><b>${esc(e.en)} · ${e.mr}</b><span class="mute">${esc(e.date)}</span><p>${esc(e.note)}</p></div>`).join('')}</div>`;
}
/* ---------- reminders as an .ics file for the phone's calendar ---------- */
function calIcs(items){   // [{ date: 'YYYY-MM-DD', title, desc, alarms: [minutes from that midnight, e.g. -300 = 7 pm the evening before] }]
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), url = location.href.split('#')[0];
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meditation Player//EN'];
  for (const it of items){ const d = it.date.replace(/-/g, ''), d2 = pjNextKey(it.date).replace(/-/g, '');
    lines.push('BEGIN:VEVENT', `UID:${uid()}@meditation-player`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${d2}`, `SUMMARY:${it.title.replace(/[,;]/g, '\\$&')}`, `DESCRIPTION:${(it.desc || '').replace(/[,;]/g, '\\$&')}\\nOpen: ${url}`, `URL:${url}`);
    for (const a of it.alarms) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${it.title.replace(/[,;]/g, '\\$&')}`, `TRIGGER:${a < 0 ? '-' : ''}PT${Math.abs(a)}M`, 'END:VALARM');
    lines.push('END:VEVENT'); }
  lines.push('END:VCALENDAR'); return lines.join('\r\n');
}
function calFindEv(rk){ const y = +rk.slice(0, 4); return pjYearCached(y, pjPlace()).find(e => e.date + e.id === rk); }

/* ---------- what this feature's buttons do (registered with events.js) ---------- */
onAct({
  gocal: async () => { if (navStyle() === 'classic') S.tab = 'calendar'; else setView('calendar'); render(); scrollTo(0, 0); },
  calplace: async b => { pjSetPrefs({ mode: b.dataset.k }); render(); toast(b.dataset.k === 'india' ? 'Calculated for India (Mumbai), India time' : `Calculated for ${calPlaceName(pjHome())}`); },
  calmr: async () => { pjSetPrefs({ mrdig: !calPr().mrdig }); render(); },
  calset: async () => { S.calSet = !S.calSet; render(); },
  calview: async b => { S.calView = b.dataset.k === 'up' ? 'up' : 'month'; render(); },
  calchip: async b => { const k = b.dataset.k, pr = calPr();
    if (k === 'lists') pjSetPrefs({ nolists: !pr.nolists }); else if (k === 'family') pjSetPrefs({ nofam: !pr.nofam });
    else { const ty = new Set(pr.types); ty.has(k) ? ty.delete(k) : ty.add(k); pjSetPrefs({ types: [...ty] }); }
    const y = scrollY; render(); scrollTo(0, y); },
  calpan: async () => { S.calPOpen = S.calPOpen === false; const y = scrollY; render(); scrollTo(0, y); },
  calnight: async b => { S.calNight = b.dataset.k === '1'; const y = scrollY; render(); scrollTo(0, y); },
  calgo: async b => { const k = b.dataset.key; S.calDay = k; const d = keyToDate(k); S.calMonth = new Date(d.getFullYear(), d.getMonth(), 1); S.calView = 'month'; render();
    requestAnimationFrame(() => document.querySelector('.cxday')?.scrollIntoView({ block: 'start' })); },
  calrem: async b => { S.calRem = S.calRem === b.dataset.k ? null : b.dataset.k; S.calRemAll = false; const y = scrollY; render(); scrollTo(0, y); },
  calremw: async b => { const w = S.calRemWhen ||= { eve: true, morn: false }; w[b.dataset.k] = !w[b.dataset.k]; const y = scrollY; render(); scrollTo(0, y); },
  calrema: async b => { S.calRemAll = b.dataset.k === '1'; const y = scrollY; render(); scrollTo(0, y); },
  calremgo: async b => {
    const e = calFindEv(b.dataset.k); if (!e) return; const w = S.calRemWhen || { eve: true }, alarms = [...(w.eve ? [-300] : []), ...(w.morn ? [360] : [])];
    if (!alarms.length) return toast('Choose when to be reminded');
    let list = [e];
    if (S.calRemAll){ const y = +e.date.slice(0, 4), now = localKey(new Date()), end = localKey(new Date(Date.now() + 366 * 864e5));
      list = [...pjYearCached(y, pjPlace()), ...pjYearCached(y + 1, pjPlace())].filter(x => x.type === e.type && x.date >= now && x.date <= end && !(e.type === 'pradosh' && x.id === 'shivratri' && e.id !== 'shivratri')); }
    saveBlob(new Blob([calIcs(list.map(x => ({ date: x.date, title: x.en, desc: x.mr, alarms })))], { type: 'text/calendar' }), `${(S.calRemAll ? e.type : e.id)}-reminder.ics`);
    const s = calRemSet(); s.add(S.calRemAll ? 'type:' + e.type : e.date + e.id); store.set(prefKey('pjrem'), JSON.stringify([...s]));
    S.calRem = null; render(); toast(`Open the file to add ${list.length === 1 ? 'it' : list.length + ' dates'} to your calendar`, 4000); },
  calbrahma: async b => {
    const [h, rest] = b.dataset.t.split(':'), mm = parseInt(rest, 10), pm = /PM/.test(rest), hh = (Number(h) % 12) + (pm ? 12 : 0);
    const d = new Date(); d.setDate(d.getDate() + 1); const pad = n => String(n).padStart(2, '0'), st = `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(hh)}${pad(mm)}00`;
    const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), url = location.href.split('#')[0];
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Meditation Player//EN', 'BEGIN:VEVENT', `UID:${uid()}@meditation-player`, `DTSTAMP:${stamp}`, `DTSTART:${st}`, 'DURATION:PT48M', 'RRULE:FREQ=DAILY',
      'SUMMARY:Brahma muhurta · meditation', `DESCRIPTION:The time shifts with the seasons: check the Calendar tab.\\nOpen: ${url}`, `URL:${url}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Brahma muhurta', 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    saveBlob(new Blob([ics], { type: 'text/calendar' }), 'brahma-muhurta.ics'); toast('Open the file to add a daily reminder. Sunrise moves with the seasons, so update it now and then.', 5000); },
  calfam: async () => { S.calFam = !S.calFam; const y = scrollY; render(); scrollTo(0, y); },
  calfamby: async b => { const f = S.calFamF ||= {}; f.name = $('#calfamname')?.value || f.name || ''; f.by = b.dataset.k; const y = scrollY; render(); scrollTo(0, y); },
  calfamrm: async b => { const id = b.dataset.id; if (!confirm('Remove this family date?')) return; await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.family = (pr.family || []).filter(x => x.id !== id); }); toast('Removed'); },
  calfamics: async b => { const p = curProfile(), f = calFamily(p).find(x => x.id === b.dataset.id); if (!f) return; const y0 = new Date().getFullYear(), now = localKey(new Date()), dates = [];
    for (let y = y0; y < y0 + 6 && dates.length < 5; y++) for (const k of f.by === 'date' ? [`${y}-${f.md}`] : pjTithiDates(f.m, f.t, y)) if (k >= now && dates.length < 5) dates.push(k);
    saveBlob(new Blob([calIcs(dates.map(k => ({ date: k, title: f.name, desc: 'Family date', alarms: [-300] })))], { type: 'text/calendar' }), 'family-date.ics'); toast(`Open the file to add the next ${dates.length} to your calendar`); },
});
onChange(async e => {
  const t = e.target;
  if (t.id === 'pjhome'){ pjSetPrefs({ home: t.value }); render(); toast('Where I live: ' + calPlaceName(t.value)); return true; }
  if (t.id === 'pjmyr' || t.id === 'pjmyn'){ pjSetPrefs({ [t.id === 'pjmyr' ? 'myr' : 'myn']: t.value === '' ? null : Number(t.value) }); render(); return true; }
  return false;
});
addEventListener('submit', async e => {
  if (e.target.id !== 'calfamform') return; e.preventDefault();
  const name = $('#calfamname').value.trim(); if (!name) return; const f = S.calFamF || { by: 'tithi' }, info = pjDayInfo(S.calDay, pjPlace());
  const item = { id: uid(), name, by: f.by, md: S.calDay.slice(5), m: info.month.m, t: info.tithi };
  await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) (pr.family ||= []).push(item); });
  S.calFam = false; S.calFamF = null; toast(`Saved: ${name}${f.by === 'tithi' ? ' (repeats by tithi)' : ''}`);
});

/* =================== BIRTH CHART AND DAILY READING ===================
   Birth date, time and place are typed into Calendar ⚙ and kept only on this phone, per profile (never synced,
   never sent anywhere). The chart is worked out here: planets from the astronomy library, Lahiri ayanamsa, lagna
   from the local sidereal time, whole-sign houses, mean Rahu/Ketu, Vimshottari dasha (365.25-day years),
   Saturn's Sade Sati and dhaiyya spans and Jupiter's transit from the moon sign. The daily reading is built from
   the traditional rules (moon's house from your rashi, tara from your nakshatra, the running dasha, Saturn and
   Jupiter): it says what tradition associates with the day, not a forecast. */
const KN_CITIES = [
  ['India', [['mumbai', 'Mumbai', 19.076, 72.878], ['thane', 'Thane', 19.218, 72.978], ['pune', 'Pune', 18.520, 73.857], ['nagpur', 'Nagpur', 21.146, 79.088],
    ['nashik', 'Nashik', 19.998, 73.790], ['sambhajinagar', 'Chhatrapati Sambhajinagar (Aurangabad)', 19.876, 75.343], ['kolhapur', 'Kolhapur', 16.705, 74.243],
    ['solapur', 'Solapur', 17.660, 75.906], ['sangli', 'Sangli', 16.852, 74.581], ['satara', 'Satara', 17.680, 74.018], ['ratnagiri', 'Ratnagiri', 16.990, 73.312],
    ['ahmednagar', 'Ahilyanagar (Ahmednagar)', 19.095, 74.749], ['jalgaon', 'Jalgaon', 21.007, 75.563], ['amravati', 'Amravati', 20.937, 77.779], ['akola', 'Akola', 20.700, 77.008],
    ['nanded', 'Nanded', 19.138, 77.321], ['latur', 'Latur', 18.401, 76.560], ['panaji', 'Panaji (Goa)', 15.490, 73.828], ['belagavi', 'Belagavi', 15.850, 74.498],
    ['delhi', 'Delhi', 28.614, 77.209], ['bengaluru', 'Bengaluru', 12.972, 77.594], ['hyderabad', 'Hyderabad', 17.385, 78.487], ['chennai', 'Chennai', 13.083, 80.270],
    ['kolkata', 'Kolkata', 22.573, 88.364], ['ahmedabad', 'Ahmedabad', 23.023, 72.571], ['surat', 'Surat', 21.170, 72.831], ['vadodara', 'Vadodara', 22.307, 73.181],
    ['indore', 'Indore', 22.720, 75.858], ['bhopal', 'Bhopal', 23.260, 77.413], ['jaipur', 'Jaipur', 26.912, 75.787], ['lucknow', 'Lucknow', 26.847, 80.947],
    ['varanasi', 'Varanasi', 25.318, 82.974], ['patna', 'Patna', 25.594, 85.138], ['chandigarh', 'Chandigarh', 30.733, 76.779], ['kochi', 'Kochi', 9.931, 76.267]].map(c => [...c, 'Asia/Kolkata'])],
  ['United States', [['philadelphia', 'Philadelphia, PA', 39.953, -75.165, 'America/New_York'], ['newyork', 'New York, NY', 40.713, -74.006, 'America/New_York'],
    ['edison', 'Edison, NJ', 40.519, -74.412, 'America/New_York'], ['boston', 'Boston, MA', 42.360, -71.059, 'America/New_York'], ['washington', 'Washington, DC', 38.907, -77.037, 'America/New_York'],
    ['atlanta', 'Atlanta, GA', 33.749, -84.388, 'America/New_York'], ['chicago', 'Chicago, IL', 41.878, -87.630, 'America/Chicago'], ['houston', 'Houston, TX', 29.760, -95.370, 'America/Chicago'],
    ['dallas', 'Dallas, TX', 32.777, -96.797, 'America/Chicago'], ['denver', 'Denver, CO', 39.739, -104.990, 'America/Denver'], ['phoenix', 'Phoenix, AZ', 33.448, -112.074, 'America/Phoenix'],
    ['losangeles', 'Los Angeles, CA', 34.052, -118.244, 'America/Los_Angeles'], ['sanfrancisco', 'San Francisco, CA', 37.775, -122.419, 'America/Los_Angeles'],
    ['sanjose', 'San Jose, CA', 37.338, -121.886, 'America/Los_Angeles'], ['seattle', 'Seattle, WA', 47.606, -122.332, 'America/Los_Angeles']]],
  ['Elsewhere', [['london', 'London, UK', 51.507, -0.128, 'Europe/London'], ['toronto', 'Toronto, Canada', 43.653, -79.383, 'America/Toronto'], ['dubai', 'Dubai, UAE', 25.205, 55.271, 'Asia/Dubai'],
    ['singapore', 'Singapore', 1.352, 103.820, 'Asia/Singapore'], ['sydney', 'Sydney, Australia', -33.869, 151.209, 'Australia/Sydney'], ['kathmandu', 'Kathmandu, Nepal', 27.717, 85.324, 'Asia/Kathmandu']]]];
const knCity = id => { for (const [, l] of KN_CITIES){ const c = l.find(x => x[0] === id); if (c) return c; } return null; };
const KN_PL = [['Sun', 'रवि', 'र', 'Su'], ['Moon', 'चंद्र', 'चं', 'Mo'], ['Mars', 'मंगळ', 'मं', 'Ma'], ['Mercury', 'बुध', 'बु', 'Me'], ['Jupiter', 'गुरु', 'गु', 'Ju'],
  ['Venus', 'शुक्र', 'शु', 'Ve'], ['Saturn', 'शनि', 'श', 'Sa'], ['Rahu', 'राहू', 'रा', 'Ra'], ['Ketu', 'केतू', 'के', 'Ke']];
const knPmr = k => KN_PL.find(x => x[0] === k)[1];
const KN_DASHA = [['Ketu', 7], ['Venus', 20], ['Sun', 6], ['Moon', 10], ['Mars', 7], ['Rahu', 18], ['Jupiter', 16], ['Saturn', 19], ['Mercury', 17]];
const KN_YR = 365.25 * 864e5;
const KN_LORD = {   // what tradition links each period to, and its graha mantra
  Sun: ['self, father, standing and vitality', 'स्वतः, वडील, मान आणि ऊर्जा', 'ॐ सूं सूर्याय नमः'],
  Moon: ['the mind, mother, home and feelings', 'मन, आई, घर आणि भावना', 'ॐ सों सोमाय नमः'],
  Mars: ['energy, courage, land and siblings', 'ऊर्जा, धैर्य, जमीन आणि भावंडे', 'ॐ अं अंगारकाय नमः'],
  Mercury: ['learning, speech, trade and friends', 'शिक्षण, वाणी, व्यापार आणि मित्र', 'ॐ बुं बुधाय नमः'],
  Jupiter: ['wisdom, teachers, children and dharma', 'ज्ञान, गुरू, मुले आणि धर्म', 'ॐ बृं बृहस्पतये नमः'],
  Venus: ['relationships, comfort, art and family life', 'नाती, सुख, कला आणि संसार', 'ॐ शुं शुक्राय नमः'],
  Saturn: ['work, discipline, patience and service', 'कष्ट, शिस्त, संयम आणि सेवा', 'ॐ शं शनैश्चराय नमः'],
  Rahu: ['ambition, the unfamiliar and travel abroad', 'महत्त्वाकांक्षा, नवे अनुभव आणि परदेश', 'ॐ रां राहवे नमः'],
  Ketu: ['detachment, the inner search and spiritual practice', 'वैराग्य, अंतर्मुखता आणि साधना', 'ॐ कें केतवे नमः'] };
const KN_MOON = [   // the moon's house counted from your rashi (गोचर): [good?, English, मराठी]
  [1, 'The moon is over your own rashi. Tradition links this to body and mind: look after yourself, eat simply and keep calm.', 'चंद्र तुमच्याच राशीत. परंपरेनुसार हा शरीर आणि मनाचा दिवस: स्वतःची काळजी घ्या, साधे जेवण घ्या आणि मन शांत ठेवा.'],
  [0, 'The 2nd house is family, food and speech: a small expense or delay is possible; speak gently.', 'दुसरे स्थान कुटुंब, अन्न आणि वाणी यांचे: थोडा खर्च किंवा उशीर होऊ शकतो; सौम्य बोला.'],
  [1, 'The 3rd is counted good: effort, courage and short trips go well; a good day to finish what you began.', 'तिसरे स्थान शुभ मानले जाते: प्रयत्न, धैर्य आणि छोटे प्रवास यशस्वी होतात; सुरू केलेले काम पूर्ण करायला चांगला दिवस.'],
  [0, 'The 4th is home and peace of mind: tradition advises patience at home and not worrying needlessly.', 'चौथे स्थान घर आणि मनःशांतीचे: घरात संयम ठेवा आणि उगाच काळजी करू नका, असे परंपरा सांगते.'],
  [0, 'The 5th touches studies, children and plans: tradition says not to rush decisions today; think first, then act.', 'पाचवे स्थान अभ्यास, मुले आणि योजना यांचे: आज निर्णयांची घाई करू नका; आधी विचार, मग कृती.'],
  [1, 'The 6th is counted good for the moon: obstacles give way, work and service go well, and health is steady.', 'सहावे स्थान चंद्रासाठी शुभ: अडथळे दूर होतात, काम आणि सेवा चांगली होते, आरोग्य स्थिर राहते.'],
  [1, 'The 7th is counted good: time with your partner, meetings and dealings with others go smoothly.', 'सातवे स्थान शुभ: जोडीदारासोबत वेळ, भेटीगाठी आणि व्यवहार सुरळीत होतात.'],
  [-1, 'Chandrashtama: the moon is 8th from your rashi. Tradition advises care: avoid important beginnings, arguments and risky travel; a good day for quiet practice.', 'चंद्राष्टम: चंद्र तुमच्या राशीपासून आठवा. परंपरा काळजी घ्यायला सांगते: महत्त्वाची सुरुवात, वाद आणि धोक्याचा प्रवास टाळा; शांत साधनेसाठी चांगला दिवस.'],
  [0, 'The 9th is dharma and elders, but for the moon it is counted mixed: a day for prayer and respect to elders rather than new ventures.', 'नववे स्थान धर्म आणि वडीलधाऱ्यांचे; चंद्रासाठी ते मिश्र मानले जाते: नवे उपक्रम न करता प्रार्थना आणि वडीलधाऱ्यांचा आदर करण्याचा दिवस.'],
  [1, 'The 10th is counted good: work moves forward and efforts are noticed.', 'दहावे स्थान शुभ: काम पुढे जाते आणि प्रयत्नांची दखल घेतली जाते.'],
  [1, 'The 11th is the best place for the moon: gains, help from friends and wishes fulfilled.', 'अकरावे स्थान चंद्रासाठी सर्वोत्तम: लाभ, मित्रांची मदत आणि इच्छापूर्ती.'],
  [0, 'The 12th is expense and rest: keep spending in check and sleep well; good for meditation and charity.', 'बारावे स्थान खर्च आणि विश्रांतीचे: खर्चावर लक्ष ठेवा, पुरेशी झोप घ्या; ध्यान आणि दानासाठी चांगले.']];
const KN_TARA = [   // [English, मराठी, good (1) / mixed (0) / avoid (-1), English note, मराठी note]
  ['Janma', 'जन्म', 0, 'your own star; counted mixed, so keep the day simple', 'स्वतःचे नक्षत्र; मिश्र मानले जाते, दिवस साधा ठेवा'],
  ['Sampat', 'संपत्', 1, 'linked to prosperity', 'समृद्धीशी जोडलेली'], ['Vipat', 'विपत्', -1, 'tradition avoids new beginnings', 'नव्या सुरुवाती टाळाव्यात'],
  ['Kshema', 'क्षेम', 1, 'well-being and safety', 'कुशल आणि सुरक्षितता'], ['Pratyari', 'प्रत्यरी', -1, 'obstacles; be patient', 'अडथळे; संयम ठेवा'],
  ['Sadhaka', 'साधक', 1, 'efforts bear fruit', 'प्रयत्नांना यश'], ['Vadha', 'वध', -1, 'the least favoured; avoid important starts', 'सर्वात प्रतिकूल; महत्त्वाची सुरुवात टाळा'],
  ['Mitra', 'मित्र', 1, 'friendly and helpful', 'मैत्रीपूर्ण आणि साहाय्यक'], ['Parama Mitra', 'परम मित्र', 1, 'very friendly', 'अतिशय अनुकूल']];
const KN_ORD_MR = ['पहिल्या', 'दुसऱ्या', 'तिसऱ्या', 'चौथ्या', 'पाचव्या', 'सहाव्या', 'सातव्या', 'आठव्या', 'नवव्या', 'दहाव्या', 'अकराव्या', 'बाराव्या'];
const knOrd = n => n + ([, 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th');

/* ---------- storage: this phone only, per profile ---------- */
function knBirth(){ try { const b = JSON.parse(store.get(prefKey('birth')) || 'null'); return b && b.d && b.t && isFinite(b.lat) && isFinite(b.lon) && b.tz ? b : null; } catch { return null; } }
function knSetBirth(b){ store.set(prefKey('birth'), b ? JSON.stringify(b) : ''); S.knC = null; }
const knPlaceName = b => b.city && knCity(b.city) ? knCity(b.city)[1] : `${(+b.lat).toFixed(2)}°, ${(+b.lon).toFixed(2)}°`;

/* ---------- the chart ---------- */
function knUtc(d, t, tz){   // local birth date and time → UTC ms (the time zone's rules for that date, summer time included)
  const [y, m, dd] = d.split('-').map(Number), [h, mi] = t.split(':').map(Number), loc = Date.UTC(y, m - 1, dd, h, mi); let ms = loc;
  for (let i = 0; i < 3; i++) ms = loc - pjTzOff(ms, tz) * 60e3;
  return ms;
}
function knLon(A, body, ms){   // tropical longitude of date
  if (body === 'Moon') return A.EclipticGeoMoon(new Date(ms)).lon;
  if (body === 'Rahu'){ const T = (pjJD(ms) - 2451545) / 36525; return pjNorm(125.0445479 - 1934.1362891 * T + 0.0020754 * T * T); }   // mean node
  return A.Ecliptic(A.GeoVector(body, new Date(ms), true)).elon;
}
function knAsc(ms, lat, lon){   // tropical ascendant
  const A = window.Astronomy, T = (pjJD(ms) - 2451545) / 36525;
  const ramc = pjNorm(A.SiderealTime(new Date(ms)) * 15 + lon) * PJ_RAD, eps = (23.4392911 - 0.0130042 * T) * PJ_RAD, ph = lat * PJ_RAD;
  return pjNorm(Math.atan2(Math.cos(ramc), -(Math.sin(ramc) * Math.cos(eps) + Math.tan(ph) * Math.sin(eps))) / PJ_RAD);
}
function knChart(b = knBirth()){
  const A = window.Astronomy; if (!A || !b) return null; const ck = JSON.stringify(b); if (S.knC && S.knC.k === ck) return S.knC.v;
  const ms = knUtc(b.d, b.t, b.tz), ay = pjAyan(ms), lag = pjNorm(knAsc(ms, +b.lat, +b.lon) - ay), ls = Math.floor(lag / 30), pl = {};
  for (const [k] of KN_PL){ if (k === 'Ketu') continue;
    const l = pjNorm(knLon(A, k, ms) - ay), l2 = pjNorm(knLon(A, k, ms + 864e5) - pjAyan(ms + 864e5));
    pl[k] = { lon: l, sign: Math.floor(l / 30), retro: !['Sun', 'Moon', 'Rahu'].includes(k) && ((l2 - l + 540) % 360) - 180 < 0 }; }
  pl.Ketu = { lon: pjNorm(pl.Rahu.lon + 180), retro: false }; pl.Ketu.sign = Math.floor(pl.Ketu.lon / 30);
  for (const k in pl){ pl[k].house = (pl[k].sign - ls + 12) % 12 + 1; pl[k].nak = Math.floor(pl[k].lon / (40 / 3)); pl[k].pada = Math.floor((pl[k].lon % (40 / 3)) / (10 / 3)) + 1; }
  const mo = pl.Moon.lon, edge = (x, w) => Math.min(x % w, w - x % w);
  const v = { ms, lag, ls, pl, rashi: pl.Moon.sign, nak: pl.Moon.nak, pada: pl.Moon.pada, dasha: knDasha(mo, ms),
    lagEdge: edge(lag, 30) < 1, nakEdge: edge(mo, 40 / 3) < 0.3, rashiEdge: edge(mo, 30) < 0.3 };
  S.knC = { k: ck, v }; return v;
}
/* Vimshottari: the moon's nakshatra picks the first lord; the part of the nakshatra still to run is the balance */
function knDasha(mo, ms){
  const span = 40 / 3, frac = (mo % span) / span, out = []; let i = Math.floor(mo / span) % 9, start = ms - frac * KN_DASHA[i][1] * KN_YR;
  for (let n = 0; n < 10; n++, i = (i + 1) % 9){
    const [lord, yrs] = KN_DASHA[i], end = start + yrs * KN_YR, sub = []; let s = start;
    for (let j = 0; j < 9; j++){ const [l2, y2] = KN_DASHA[(i + j) % 9], e = s + yrs * y2 / 120 * KN_YR; sub.push({ lord: l2, start: s, end: e }); s = e; }
    out.push({ lord, start, end, sub }); start = end;
  }
  return out;
}
function knRunning(c, ms){ const md = c.dasha.find(d => d.start <= ms && ms < d.end); return md ? { md, ad: md.sub.find(d => d.start <= ms && ms < d.end) } : null; }
const knSignAt = (A, body, ms) => Math.floor(pjNorm(knLon(A, body, ms) - pjAyan(ms)) / 30);
/* Saturn's houses from the moon sign over the years: Sade Sati (12th, 1st, 2nd) and dhaiyya (4th, 8th) */
function knSaturn(rashi){
  const A = window.Astronomy; if (!A) return null; const mk = 'knsat' + rashi + localKey(new Date()); if (S[mk]) return S[mk];
  const t0 = Date.now() - 12 * KN_YR, t1 = Date.now() + 32 * KN_YR, segs = []; let cur = null;
  for (let t = t0; t < t1; t += 4 * 864e5){ const h = (knSignAt(A, 'Saturn', t) - rashi + 12) % 12 + 1; if (!cur || cur.h !== h){ if (cur) cur.end = t; segs.push(cur = { h, start: t }); } }
  cur.end = t1;
  const spans = (hs) => { const out = []; for (const s of segs.filter(s => hs.includes(s.h))){ const last = out[out.length - 1];
      if (last && s.start - last.end < 400 * 864e5){ last.end = s.end; last.parts.push(s); } else out.push({ start: s.start, end: s.end, parts: [s] }); }
    return out; };
  return S[mk] = { sade: spans([12, 1, 2]), d4: spans([4]), d8: spans([8]), segs };
}
function knSatNow(rashi, ms){ const s = knSaturn(rashi); if (!s) return null; const seg = s.segs.find(x => x.start <= ms && ms < x.end);
  const sp = [...s.sade, ...s.d4, ...s.d8].find(x => x.start <= ms && ms < x.end); return { h: seg ? seg.h : null, span: sp || null, next: s.sade.find(x => x.start > ms), all: s }; }

/* ---------- formatting ---------- */
const knMon = (ms, mr) => new Date(ms).toLocaleDateString(mr ? 'mr-IN' : undefined, { month: 'short', year: 'numeric' });
const knDeg = l => `${Math.floor(l % 30)}°${String(Math.floor((l % 1) * 60)).padStart(2, '0')}′`;
const knLang = () => calPr().lang || 'both';
function knBi(en, mr){ const L = knLang(); return L === 'en' ? `<p>${en}</p>` : L === 'mr' ? `<p lang="mr">${mr}</p>` : `<p>${en}</p><p class="knmr" lang="mr">${mr}</p>`; }
/* North Indian chart: house 1 at the top, counted anticlockwise; each house shows its sign number */
function knSvg(c){
  const W = 300, h = W / 2, q = W / 4, mr = knLang() !== 'en';
  const C = [[h, q], [q, q / 3], [q / 3, q], [q, h], [q / 3, 3 * q], [q, W - q / 3], [h, 3 * q], [3 * q, W - q / 3], [W - q / 3, 3 * q], [3 * q, h], [W - q / 3, q], [3 * q, q / 3]];
  const N = [[h, h - 18], [q, q - 16], [q - 16, q], [h - 18, h], [q - 16, 3 * q], [q, 3 * q + 16], [h, h + 26], [3 * q, 3 * q + 16], [3 * q + 16, 3 * q], [h + 18, h], [3 * q + 16, q], [3 * q, q - 16]];
  const inH = Array.from({ length: 12 }, () => []); inH[0].push(`<tspan class="knlag">${mr ? 'ल' : 'As'}</tspan>`);
  for (const [k, , s, e] of KN_PL){ const p = c.pl[k]; inH[p.house - 1].push(`${mr ? s : e}${p.retro ? (mr ? '(व)' : '(R)') : ''}`); }
  const txt = inH.map((a, i) => { const [x, y] = C[i], rows = []; for (let j = 0; j < a.length; j += 3) rows.push(a.slice(j, j + 3).join(' '));
    const y0 = (i === 1 || i === 11 ? y - 6 : i === 5 || i === 7 ? y - 2 : y) - (rows.length - 1) * 7;
    return rows.map((r, j) => `<text x="${x}" y="${y0 + j * 14}" class="knpl">${r}</text>`).join(''); }).join('');
  const num = N.map(([x, y], i) => `<text x="${x}" y="${y}" class="knnum">${calDig((c.ls + i) % 12 + 1)}</text>`).join('');
  return `<svg class="knsvg" viewBox="-2 -2 ${W + 4} ${W + 4}" role="img" aria-label="Birth chart, North Indian style. Lagna ${PJ_RS[c.ls][0]}.">
    <rect x="0" y="0" width="${W}" height="${W}"/><path d="M0 0L${W} ${W}M${W} 0L0 ${W}M${h} 0L${W} ${h}L${h} ${W}L0 ${h}Z"/>${num}${txt}</svg>`;
}

/* ---------- the chart card on the Calendar tab ---------- */
function knChartCard(){
  const b = knBirth(); if (!b) return '';
  const c = knChart(b); if (!c){ pjAstro().then(() => { if (document.querySelector('.knchart.wait')) render(); }).catch(() => {}); return `<div class="knchart wait"><b>Your chart · जन्मकुंडली</b><p class="mute">Working it out…</p></div>`; }
  const now = Date.now(), run = knRunning(c, now), open = !!S.knOpen, mr = knLang() === 'mr';
  const sum = `${PJ_RS[c.rashi][1]} राशी · ${PJ_NK[c.nak][1]} (${calDig(c.pada)}) · लग्न ${PJ_RS[c.ls][1]}${run ? ` · ${knPmr(run.md.lord)}–${knPmr(run.ad.lord)}` : ''}`;
  let body = '';
  if (open){
    const sat = knSatNow(c.rashi, now), J = knSignAt(window.Astronomy, 'Jupiter', now), jh = (J - c.rashi + 12) % 12 + 1;
    const rows = KN_PL.map(([k, m]) => { const p = c.pl[k]; return `<tr><th>${m} <span class="mute">${k}</span></th><td>${PJ_RS[p.sign][1]}</td><td>${knDeg(p.lon)}${p.retro ? (knLang() === 'en' ? ' (R)' : ' (व)') : ''}</td><td>${PJ_NK[p.nak][1]} ${calDig(p.pada)}</td><td>${calDig(p.house)}</td></tr>`; }).join('');
    const ci = run ? c.dasha.indexOf(run.md) : c.dasha.length, das = c.dasha.filter((d, n) => n <= ci + 2).map(d => { const cur = run && d === run.md;
      return `<li class="${cur ? 'cur' : ''}"><b>${knPmr(d.lord)} · ${d.lord}</b><span>${knMon(Math.max(d.start, c.ms), mr)} – ${knMon(d.end, mr)}</span>${cur ? `<ul>${d.sub.map(s => `<li class="${s === run.ad ? 'cur' : ''}"><span>${knPmr(s.lord)} · ${s.lord}</span><span>${knMon(s.start, mr)} – ${knMon(s.end, mr)}</span></li>`).join('')}</ul>` : ''}</li>`; }).join('');
    const sadeL = sat ? sat.all.sade.filter(x => x.end > now - 10 * KN_YR).map(x => `${knMon(x.start, mr)} – ${knMon(x.end, mr)}${x.start <= now && now < x.end ? ' ← now' : ''}`).join('<br>') : '';
    const warn = [c.lagEdge && 'Your lagna is within 1° of a sign edge: a birth time off by 4 minutes could change it.', (c.nakEdge || c.rashiEdge) && 'The moon was close to the edge of a nakshatra or rashi: a small error in the birth time could change it, and with it the dasha.'].filter(Boolean);
    body = `<div class="knbody">${knSvg(c)}
      <p class="cxsmall mute">Lagna ${PJ_RS[c.ls][0]} ${knDeg(c.lag)} · numbers are the signs (१ = मेष) · ${knLang() === 'en' ? '(R)' : '(व)'} = retrograde</p>
      ${warn.map(w => `<p class="cxwarn">${w}</p>`).join('')}
      <div class="kntbl"><table><thead><tr><th>Graha</th><th>Rashi</th><th>Degree</th><th>Nakshatra</th><th>House</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h4>Vimshottari dasha · विंशोत्तरी दशा</h4><ul class="kndasha">${das}</ul>
      <h4>Saturn and Jupiter now · शनि आणि गुरु</h4>
      ${sat ? knBi(sat.h === 12 || sat.h === 1 || sat.h === 2 ? KN_SADE[sat.h][0] : sat.h === 4 || sat.h === 8 ? KN_SADE[sat.h][0] : `Saturn is ${knOrd(sat.h)} from your moon sign: no Sade Sati now${sat.next ? `; the next one runs about ${knMon(sat.next.start)} – ${knMon(sat.next.end)}` : ''}.`,
        sat.h === 12 || sat.h === 1 || sat.h === 2 ? KN_SADE[sat.h][1] : sat.h === 4 || sat.h === 8 ? KN_SADE[sat.h][1] : `शनि चंद्रराशीपासून ${KN_ORD_MR[sat.h - 1]} स्थानी: सध्या साडेसाती नाही${sat.next ? `; पुढची साधारण ${knMon(sat.next.start, 1)} – ${knMon(sat.next.end, 1)}` : ''}.`) : ''}
      ${sadeL ? `<p class="cxsmall mute">Sade Sati spans: ${sadeL}</p>` : ''}
      ${knBi(knJupEn(jh), knJupMr(jh))}
      <p class="cxsmall mute">Born ${new Date(c.ms).toLocaleString(undefined, { timeZone: b.tz, dateStyle: 'medium', timeStyle: 'short' })} (${esc(b.tz)}) in ${esc(knPlaceName(b))}. Worked out on this phone: Lahiri ayanamsa, whole-sign houses, mean Rahu, 365¼-day dasha years. Positions match standard software to within a few arc-minutes; dasha dates can differ by some days from software using a different year length.</p></div>`;
  }
  return `<div class="knchart"><button class="cxpanh" data-act="knopen" aria-expanded="${open}"><span><b>Your chart · जन्मकुंडली</b><span class="mute">${sum}</span></span><span aria-hidden="true">${open ? '⌃' : '⌄'}</span></button>${body}</div>`;
}
const KN_SADE = {
  12: ['Sade Sati, first phase: Saturn is in the 12th from your moon sign. Tradition advises patience, steady work and Shani’s mantra.', 'साडेसाती, पहिला टप्पा: शनि चंद्रराशीपासून बाराव्या स्थानी. परंपरा संयम, सातत्याने काम आणि शनीचा मंत्र सुचवते.'],
  1: ['Sade Sati, middle phase: Saturn is over your moon sign. Tradition advises patience, steady work and Shani’s mantra.', 'साडेसाती, मधला टप्पा: शनि तुमच्या चंद्रराशीत. परंपरा संयम, सातत्याने काम आणि शनीचा मंत्र सुचवते.'],
  2: ['Sade Sati, last phase: Saturn is in the 2nd from your moon sign. Tradition advises patience, steady work and Shani’s mantra.', 'साडेसाती, शेवटचा टप्पा: शनि चंद्रराशीपासून दुसऱ्या स्थानी. परंपरा संयम, सातत्याने काम आणि शनीचा मंत्र सुचवते.'],
  4: ['Shani’s dhaiyya: Saturn is 4th from your moon sign, which tradition links to home and peace of mind.', 'शनीची ढैय्या: शनि चंद्रराशीपासून चौथ्या स्थानी; परंपरा याचा संबंध घर आणि मनःशांतीशी जोडते.'],
  8: ['Ashtama Shani: Saturn is 8th from your moon sign; tradition advises care with health and risks.', 'अष्टम शनि: शनि चंद्रराशीपासून आठव्या स्थानी; आरोग्य आणि जोखमीबाबत काळजी घ्या, असे परंपरा सांगते.'] };
const knJupGood = h => [2, 5, 7, 9, 11].includes(h);
const knJupEn = h => `Jupiter is ${knOrd(h)} from your moon sign: ${knJupGood(h) ? 'tradition counts this as a supportive time' : 'counted less supportive; steady effort helps'}.`;
const knJupMr = h => `गुरु चंद्रराशीपासून ${KN_ORD_MR[h - 1]} स्थानी: ${knJupGood(h) ? 'परंपरेनुसार हा अनुकूल काळ' : 'कमी अनुकूल मानले जाते; सातत्याने प्रयत्न करा'}.`;

/* ---------- the day panel: "Your day" from the traditional rules ---------- */
function knDayHTML(i){
  const pr = calPr(), b = knBirth(), c = b ? knChart(b) : null, link = `<a class="cxlink" href="https://www.kalnirnay.com/" target="_blank" rel="noopener">Read rashi bhavishya on Kalnirnay ↗</a>`;
  if (b && !c){ pjAstro().then(() => { if (document.querySelector('.cxrashi.wait')) render(); }).catch(() => {}); return `<div class="cxrashi wait"><b>Your day</b><p class="mute">Working it out…</p></div>`; }
  const myr = c ? c.rashi : pr.myr, myn = c ? c.nak : pr.myn;
  if (myr == null && myn == null) return `<div class="cxrashi"><b>Your day · आजचा दिवस</b><p class="mute">Add your birth details in ⚙ for your chart and a daily reading, or just pick your rashi and nakshatra there.</p>${link}</div>`;
  const parts = [], at = i.rise; let score = 0;
  if (myr != null){ const h = ((i.rashi - myr + 12) % 12) + 1, [g, en, mr] = KN_MOON[h - 1]; score += h === 8 ? -2 : g > 0 ? 1 : -0.5;
    const changes = i.rashiEnd && !/\(/.test(i.rashiEnd), h2 = h % 12 + 1;
    parts.push(`<div class="knline"><span class="k">Moon ${knOrd(h)} from your rashi · चंद्र ${KN_ORD_MR[h - 1]} स्थानी</span>${knBi(en, mr)}${changes ? `<p class="cxsmall mute">From ${i.rashiEnd} the moon moves on to your ${knOrd(h2)}${h2 === 8 ? ' (Chandrashtama)' : ''}.</p>` : ''}</div>`); }
  if (myn != null){ const t = ((i.nak - myn + 27) % 27) % 9, [en, mr, g, ne, nm] = KN_TARA[t]; score += g;
    parts.push(`<div class="knline"><span class="k">Tarabal · ताराबळ</span>${knBi(`${en} tara: ${ne}.`, `${mr} तारा: ${nm}.`)}</div>`); }
  const run = c && knRunning(c, at);
  if (run){ const [te, tm, mant] = KN_LORD[run.md.lord], [ae, am] = KN_LORD[run.ad.lord], mr = knLang() === 'mr';
    parts.push(`<div class="knline"><span class="k">Dasha · दशा</span>${knBi(`${run.md.lord} mahadasha (until ${knMon(run.md.end)}), ${run.ad.lord} antardasha (until ${knMon(run.ad.end)}). Tradition links these to ${te}, and ${ae}.`,
      `${knPmr(run.md.lord)} महादशा (${knMon(run.md.end, 1)} पर्यंत), ${knPmr(run.ad.lord)} अंतर्दशा (${knMon(run.ad.end, 1)} पर्यंत). परंपरेनुसार हा काळ ${tm} आणि ${am} यांचा.`)}</div>`); }
  if (myr != null && window.Astronomy){ const sat = knSatNow(myr, at);
    if (sat && KN_SADE[sat.h]) parts.push(`<div class="knline"><span class="k">Saturn · शनि</span>${knBi(KN_SADE[sat.h][0], KN_SADE[sat.h][1])}</div>`); }
  else if (myr != null) pjAstro().then(() => { if (document.querySelector('.cxrashi')) render(); }).catch(() => {});
  const v = score >= 1 ? ['good', 'Supportive day', 'अनुकूल दिवस'] : score > -1 ? ['', 'Mixed day', 'संमिश्र दिवस'] : ['bad', 'Take care today', 'आज काळजी घ्या'];
  const quiet = score < 0, mant = run ? KN_LORD[run.md.lord][2] : null;
  const act = quiet ? `<div class="cxacts"><span class="mute">A quiet day suits</span><button class="btn sm pxq" data-act="medstart" data-k="silent">▶ Silent sitting</button></div>`
    : mant ? `<div class="cxacts"><span class="cxmantra" lang="mr">${mant}</span><button class="btn sm pxq" data-act="japgo">▶ Jap Mala</button></div>` : '';
  return `<div class="cxrashi knday"><div class="knhead"><b>Your day · आजचा दिवस${myr != null ? ' · ' + PJ_RS[myr][1] : ''}</b><span class="knverdict ${v[0]}">${v[1]} · ${v[2]}</span></div>
    ${parts.join('')}${act}
    <p class="mute cxsmall">What tradition says about the day from ${c ? 'your birth chart' : 'your rashi and nakshatra'} (moon’s house, tara${c ? ', dasha, Saturn' : ''}). It is not a forecast.</p>${link}</div>`;
}

/* ---------- birth details form (inside Calendar ⚙) ---------- */
function knBirthForm(){
  const b = knBirth();
  if (b && !S.knEdit) return `<div class="knbirth"><b>Birth details · जन्म तपशील</b><p>${keyToDate(b.d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })} · ${esc(b.t)} · ${esc(knPlaceName(b))}</p>
    <div class="row"><button class="btn sm" data-act="knedit">Change</button><button class="btn sm danger" data-act="knrm">Remove</button></div>
    <p class="mute cxsmall">Kept only on this phone, for this profile. Never synced or sent anywhere. Your rashi and nakshatra come from these.</p></div>`;
  const f = S.knF ||= b ? { ...b } : { d: '', t: '', city: 'mumbai' }, other = f.city === 'other';
  const tzs = (() => { try { return Intl.supportedValuesOf('timeZone'); } catch { return ['Asia/Kolkata', 'America/New_York', 'America/Chicago', 'America/Denver', 'America/Los_Angeles', 'Europe/London']; } })();
  return `<form class="knbirth" id="knform"><b>Birth details · जन्म तपशील</b>
    <p class="mute cxsmall">For your chart and a daily reading. Kept only on this phone, for this profile. Never synced or sent anywhere.</p>
    <div class="row"><label>Date<input type="date" id="knd" value="${esc(f.d || '')}" required></label><label>Time<input type="time" id="knt" value="${esc(f.t || '')}" required></label></div>
    <label class="medsel">Place<select id="kncity">${KN_CITIES.map(([g, l]) => `<optgroup label="${g}">${l.map(([k, n]) => `<option value="${k}" ${f.city === k ? 'selected' : ''}>${esc(n)}</option>`).join('')}</optgroup>`).join('')}<option value="other" ${other ? 'selected' : ''}>Somewhere else…</option></select></label>
    ${other ? `<div class="row"><label>Latitude<input id="knlat" inputmode="decimal" value="${esc(f.lat ?? '')}" placeholder="18.52" required></label><label>Longitude<input id="knlon" inputmode="decimal" value="${esc(f.lon ?? '')}" placeholder="73.86 (west is −)" required></label></div>
      <label class="medsel">Time zone<select id="kntz">${tzs.map(z => `<option ${(f.tz || 'Asia/Kolkata') === z ? 'selected' : ''}>${esc(z)}</option>`).join('')}</select></label>
      <p class="mute cxsmall">Find the latitude and longitude of the town in any map app (north and east are +). The nearest big town is fine.</p>` : ''}
    <p class="mute cxsmall">Use the time from the birth certificate if you have it: the lagna moves one sign about every two hours.</p>
    <div class="row"><button class="btn pri">Save</button>${b ? '<button type="button" class="btn sm" data-act="knedit">Cancel</button>' : ''}</div></form>`;
}

onAct({
  knopen: async () => { S.knOpen = !S.knOpen; render(); },
  knedit: async () => { S.knEdit = !S.knEdit; S.knF = null; render(); },
  knrm: async () => { if (!confirm('Remove your birth details from this phone?')) return; knSetBirth(null); S.knEdit = false; S.knF = null; render(); toast('Birth details removed'); },
});
onChange(e => {
  const t = e.target, f = S.knF; if (!f || !['knd', 'knt', 'kncity', 'knlat', 'knlon', 'kntz'].includes(t.id)) return;
  f[{ knd: 'd', knt: 't', kncity: 'city', knlat: 'lat', knlon: 'lon', kntz: 'tz' }[t.id]] = t.value;
  if (t.id === 'kncity') render();
  return true;
});
document.addEventListener('submit', e => {
  if (e.target.id !== 'knform') return; e.preventDefault();
  const f = S.knF, v = id => (document.getElementById(id) || {}).value;
  f.d = v('knd'); f.t = v('knt'); f.city = v('kncity');
  let b;
  if (f.city === 'other'){ const lat = parseFloat(v('knlat')), lon = parseFloat(v('knlon'));
    if (!(Math.abs(lat) <= 66) || !(Math.abs(lon) <= 180)) return toast('Check the latitude and longitude');
    b = { d: f.d, t: f.t, city: 'other', lat, lon, tz: v('kntz') }; }
  else { const c = knCity(f.city); b = { d: f.d, t: f.t, city: c[0], lat: c[2], lon: c[3], tz: c[4] }; }
  if (!/^\d{4}-\d\d-\d\d$/.test(b.d) || !/^\d\d:\d\d/.test(b.t)) return toast('Add the date and time of birth');
  b.t = b.t.slice(0, 5); knSetBirth(b); S.knEdit = false; S.knF = null; S.knOpen = true; render(); toast('Saved on this phone');
});

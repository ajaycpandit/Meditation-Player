/* =================== PANCHANG FOR ONE DAY (Calendar tab) ===================
   Builds on panchang.js (sun, moon, tithi, sunrise). For a date and a place: the five limbs (tithi, vara,
   nakshatra, yoga, karana) with end times, moon rashi, sunrise/sunset/moonrise, Rahu kaal, Yamaganda, Gulika,
   Durmuhurta, Abhijit, Brahma muhurta, Choghadiya, Bhadra and Panchak. Also: which place the calendar is
   calculated for (where you live, or India like Kalnirnay), the amānta month of any moment (for family dates kept
   by tithi), the samvat line, and, through the astronomy library in vendor/ (loaded only when needed),
   planets by sign and the coming eclipses. Everything is calculated on the phone. */
const PJ_TN = [['Pratipada', 'प्रतिपदा'], ['Dwitiya', 'द्वितीया'], ['Tritiya', 'तृतीया'], ['Chaturthi', 'चतुर्थी'], ['Panchami', 'पंचमी'], ['Shashthi', 'षष्ठी'], ['Saptami', 'सप्तमी'], ['Ashtami', 'अष्टमी'], ['Navami', 'नवमी'], ['Dashami', 'दशमी'], ['Ekadashi', 'एकादशी'], ['Dwadashi', 'द्वादशी'], ['Trayodashi', 'त्रयोदशी'], ['Chaturdashi', 'चतुर्दशी'], ['Purnima', 'पौर्णिमा']];
const PJ_NK = [['Ashwini', 'अश्विनी'], ['Bharani', 'भरणी'], ['Krittika', 'कृत्तिका'], ['Rohini', 'रोहिणी'], ['Mrigashira', 'मृग'], ['Ardra', 'आर्द्रा'], ['Punarvasu', 'पुनर्वसू'], ['Pushya', 'पुष्य'], ['Ashlesha', 'आश्लेषा'], ['Magha', 'मघा'], ['Purva Phalguni', 'पूर्वा फाल्गुनी'], ['Uttara Phalguni', 'उत्तरा फाल्गुनी'], ['Hasta', 'हस्त'], ['Chitra', 'चित्रा'], ['Swati', 'स्वाती'], ['Vishakha', 'विशाखा'], ['Anuradha', 'अनुराधा'], ['Jyeshtha', 'ज्येष्ठा'], ['Mula', 'मूळ'], ['Purva Ashadha', 'पूर्वाषाढा'], ['Uttara Ashadha', 'उत्तराषाढा'], ['Shravana', 'श्रवण'], ['Dhanishtha', 'धनिष्ठा'], ['Shatabhisha', 'शततारका'], ['Purva Bhadrapada', 'पूर्वा भाद्रपदा'], ['Uttara Bhadrapada', 'उत्तरा भाद्रपदा'], ['Revati', 'रेवती']];
const PJ_YG = ['Vishkambha', 'Priti', 'Ayushman', 'Saubhagya', 'Shobhana', 'Atiganda', 'Sukarma', 'Dhriti', 'Shula', 'Ganda', 'Vriddhi', 'Dhruva', 'Vyaghata', 'Harshana', 'Vajra', 'Siddhi', 'Vyatipata', 'Variyan', 'Parigha', 'Shiva', 'Siddha', 'Sadhya', 'Shubha', 'Shukla', 'Brahma', 'Indra', 'Vaidhriti'];
const PJ_KR = ['Bava', 'Balava', 'Kaulava', 'Taitila', 'Gara', 'Vanija', 'Vishti (Bhadra)'];
const PJ_RS = [['Mesha', 'मेष'], ['Vrishabha', 'वृषभ'], ['Mithuna', 'मिथुन'], ['Karka', 'कर्क'], ['Simha', 'सिंह'], ['Kanya', 'कन्या'], ['Tula', 'तूळ'], ['Vrishchika', 'वृश्चिक'], ['Dhanu', 'धनु'], ['Makara', 'मकर'], ['Kumbha', 'कुंभ'], ['Meena', 'मीन']];
const PJ_WDM = ['रविवार', 'सोमवार', 'मंगळवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'];
const PJ_CHOG = { Amrit: ['अमृत', 1], Shubh: ['शुभ', 1], Labh: ['लाभ', 1], Char: ['चर', 0], Rog: ['रोग', -1], Kaal: ['काळ', -1], Udveg: ['उद्वेग', -1] };
const PJ_SAMV = 'प्रभव विभव शुक्ल प्रमोद प्रजापती अंगिरा श्रीमुख भाव युवा धाता ईश्वर बहुधान्य प्रमाथी विक्रम वृष चित्रभानू सुभानू तारण पार्थिव व्यय सर्वजित सर्वधारी विरोधी विकृती खर नंदन विजय जय मन्मथ दुर्मुखी हेमलंबी विलंबी विकारी शार्वरी प्लव शुभकृत शोभकृत क्रोधी विश्वावसू पराभव प्लवंग कीलक सौम्य साधारण विरोधकृत परिधावी प्रमादी आनंद राक्षस नल पिंगल कालयुक्त सिद्धार्थी रौद्र दुर्मती दुंदुभी रुधिरोद्गारी रक्ताक्षी क्रोधन क्षय'.split(' ');
const PJ_RITU = ['वसंत', 'वसंत', 'ग्रीष्म', 'ग्रीष्म', 'वर्षा', 'वर्षा', 'शरद', 'शरद', 'हेमंत', 'हेमंत', 'शिशिर', 'शिशिर'];

/* ---------- which place: where you live, or India (Mumbai, like Kalnirnay) ---------- */
function pjTzGuess(){
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  if (/Kolkata|Calcutta/.test(tz)) return 'mumbai';
  if (/New_York|Toronto|Detroit|Montreal|Indiana|Kentucky/.test(tz)) return 'useast';
  if (/Chicago|Winnipeg|Denver|Edmonton|Phoenix/.test(tz)) return 'uscentral';
  if (/Los_Angeles|Vancouver/.test(tz)) return 'uswest';
  if (/London|Dublin/.test(tz)) return 'london';
  return 'mumbai';
}
const pjHome = () => { const pr = pjPrefs(); return PJ_PLACES.some(x => x[0] === pr.home) ? pr.home : pr.place && pr.place !== 'mumbai' ? pr.place : pjTzGuess(); };
const pjMode = () => pjPrefs().mode === 'india' ? 'india' : 'home';
const pjPlace = () => pjMode() === 'india' ? 'mumbai' : pjHome();
const pjOther = () => pjMode() === 'india' ? pjHome() : 'mumbai';
const pjLoc = id => { const P = PJ_PLACES.find(p => p[0] === id) || PJ_PLACES[0]; return { id: P[0], name: P[1], lat: P[2], lon: P[3], tz: P[4] }; };

/* ---------- small helpers ---------- */
const pjSidM = ms => pjNorm(pjMoon(ms) - pjAyan(ms));
const pjNak = ms => Math.floor(pjSidM(ms) / (360 / 27));
const pjYog = ms => Math.floor(pjNorm(pjSidM(ms) + pjSid(ms)) / (360 / 27));
const pjKar = ms => Math.floor(pjElong(ms) / 6);
const pjRas = ms => Math.floor(pjSidM(ms) / 30);
const pjKarName = k => k === 0 ? 'Kimstughna' : k === 57 ? 'Shakuni' : k === 58 ? 'Chatushpada' : k === 59 ? 'Naga' : PJ_KR[(k - 1) % 7];
function pjNext(f, t0, maxDays = 3){ const v = f(t0); let lo = t0, hi = t0; do { hi += 1800e3; } while (f(hi) === v && hi - t0 < maxDays * 864e5); while (hi - lo > 30e3){ const m = (lo + hi) / 2; if (f(m) === v) lo = m; else hi = m; } return hi; }
function pjPrev(f, t0){ const v = f(t0); let lo = t0, hi = t0; do { lo -= 1800e3; } while (f(lo) === v && t0 - lo < 3 * 864e5); while (hi - lo > 30e3){ const m = (lo + hi) / 2; if (f(m) === v) hi = m; else lo = m; } return hi; }
const pjNextKey = key => { const [y, m, d] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10); };
function pjMidnight(key, tz){ const [y, m, d] = key.split('-').map(Number), t = Date.UTC(y, m - 1, d); return t - pjTzOff(t, tz) * 60e3; }
/* a time on the place's clock; " (Sat)" when it falls on another day than `ref` */
function pjT(ms, tz, ref){ if (ms == null) return '—';
  let s = new Date(ms).toLocaleTimeString('en-US', { timeZone: tz, hour: 'numeric', minute: '2-digit' });
  if (ref && pjLocalKey(ms, tz) !== ref) s += ' (' + new Date(ms).toLocaleDateString('en-US', { timeZone: tz, weekday: 'short' }) + ')';
  return s; }
/* the moon's altitude, with its main latitude term: rises come out within a few minutes */
function pjMoonAlt(ms, loc){
  const R = PJ_RAD, T = (ms / 864e5 + 2440587.5 - 2451545) / 36525, lam = pjMoon(ms) * R, F = (93.272 + 483202.0175 * T) * R, bet = 5.128 * Math.sin(F) * R, eps = 23.439 * R;
  const ra = Math.atan2(Math.sin(lam) * Math.cos(eps) - Math.tan(bet) * Math.sin(eps), Math.cos(lam)), dec = Math.asin(Math.sin(bet) * Math.cos(eps) + Math.cos(bet) * Math.sin(eps) * Math.sin(lam));
  const d = ms / 864e5 + 2440587.5 - 2451545, H = ((280.46061837 + 360.98564736629 * d) % 360 + loc.lon) * R - ra, phi = loc.lat * R;
  return Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H)) / R;
}
function pjMoonrise(key, loc){ const t0 = pjMidnight(key, loc.tz); let prev = pjMoonAlt(t0, loc) - 0.125;
  for (let t = t0 + 300e3; t <= t0 + 864e5; t += 300e3){ const a = pjMoonAlt(t, loc) - 0.125; if (prev < 0 && a >= 0) return t - 300e3 * a / (a - prev); prev = a; } return null; }
/* spans where f() holds, overlapping [from, to] */
function pjSpans(f, from, to){
  const out = []; let t = from, on = f(t), st = on ? pjPrev(f, t) : null;
  for (let guard = 0; t < to && guard < 12; guard++){ const n = pjNext(f, t, 2); if (on) out.push([st, n]); else st = n; on = !on; t = n + 1000; }
  if (on && st != null && st < to) out.push([st, pjNext(f, t, 2)]);
  return out.filter(([a, b]) => b > from && a < to);
}

/* ---------- one day at one place ---------- */
const PJ_DAYMEM = new Map();
function pjDayInfo(key, placeId = pjPlace()){
  const mk = key + '|' + placeId; if (PJ_DAYMEM.has(mk)) return PJ_DAYMEM.get(mk);
  const loc = pjLoc(placeId), tz = loc.tz, su = pjSunTimes(key, loc), r = su.rise, s = su.set, len = s - r, seg = len / 8, mu = len / 15;
  const wd = new Date(key + 'T12:00:00Z').getUTCDay(), nr = pjSunTimes(pjNextKey(key), loc).rise, nlen = nr - s;
  const T = ms => pjT(ms, tz), TR = ms => pjT(ms, tz, key), part = i => [T(r + seg * (i - 1)), T(r + seg * i)];
  const DSTART = [0, 3, 6, 2, 5, 1, 4], NSTART = [0, 2, 4, 6, 1, 3, 5], CD = ['Udveg', 'Char', 'Labh', 'Amrit', 'Kaal', 'Shubh', 'Rog'], CN = ['Shubh', 'Amrit', 'Char', 'Rog', 'Kaal', 'Labh', 'Udveg'];
  const RAHU = [8, 2, 7, 5, 6, 4, 3], YAMA = [5, 4, 3, 2, 1, 7, 6], GUL = [7, 6, 5, 4, 3, 2, 1], DUR = [[14], [9, 12], [4], [8], [6, 12], [4, 9], [1, 2]];
  const t = pjTithi(r), k = pjKar(r);
  const info = {
    key, place: placeId, tz, wd, rise: r, set: s,
    tithi: t, tithiEnd: TR(pjNext(pjTithi, r)), nak: pjNak(r), nakEnd: TR(pjNext(pjNak, r)), yoga: pjYog(r), yogaEnd: TR(pjNext(pjYog, r)), karana: pjKarName(k),
    rashi: pjRas(r), rashiEnd: TR(pjNext(pjRas, r)), sunrise: T(r), sunset: T(s), moonrise: (() => { const m = pjMoonrise(key, loc); return m ? T(m) : '—'; })(),
    rahu: part(RAHU[wd]), yama: part(YAMA[wd]), gulika: part(GUL[wd]), abhijit: [T(r + len / 2 - mu / 2), T(r + len / 2 + mu / 2)], brahma: [T(r - 96 * 60e3), T(r - 48 * 60e3)],
    dur: DUR[wd].map(i => [T(r + mu * (i - 1)), T(r + mu * i)]),
    chogDay: [...Array(8)].map((_, i) => [CD[(DSTART[wd] + i) % 7], T(r + seg * i)]),
    chogNight: [...Array(8)].map((_, i) => [CN[(NSTART[wd] + i) % 7], TR(s + nlen / 8 * i)]),
    bhadra: pjSpans(ms => { const x = pjKar(ms); return x > 0 && x < 57 && (x - 1) % 7 === 6; }, r, nr).map(([a, b]) => [TR(a), TR(b)]),
    panchak: pjSpans(ms => pjSidM(ms) >= 293 + 1 / 3, r, nr).map(([a, b]) => [TR(a), TR(b)]),
    month: pjMonthAt(r),
  };
  PJ_DAYMEM.set(mk, info); if (PJ_DAYMEM.size > 400) PJ_DAYMEM.delete(PJ_DAYMEM.keys().next().value);
  return info;
}
/* the amānta month a moment falls in: { m: 0 = Chaitra … 11 = Phalgun, adhik } */
const PJ_LUNMEM = [];
function pjMonthAt(ms){
  const hit = PJ_LUNMEM.find(x => ms >= x.a && ms < x.b); if (hit) return hit.v;
  const nm = t => pjFind(pjElong, 0, t, 6 * 3600e3, 140);
  let a = nm(ms - 30 * 864e5); if (!a) return { m: 0, adhik: false };
  for (let k = 0; k < 2; k++){ const a2 = nm(a + 20 * 864e5); if (a2 && a2 <= ms) a = a2; else break; }
  const b = nm(a + 20 * 864e5) || a + 29.53 * 864e5;
  const sa = Math.floor(pjSid(a) / 30), sb = Math.floor(pjSid(b) / 30), adhik = sa === sb, v = { m: adhik ? (sb + 1) % 12 : sb, adhik };
  PJ_LUNMEM.push({ a, b, v }); if (PJ_LUNMEM.length > 40) PJ_LUNMEM.shift(); return v;
}
/* "मार्गशीर्ष कृ. ३" */
const pjMrNum = x => String(x).replace(/\d/g, c => '०१२३४५६७८९'[c]);
function pjTithiLong(info){ const t = info.tithi, m = (info.month.adhik ? 'अधिक ' : '') + PJ_MONTHS[info.month.m][1];
  return t === 15 ? `${m} पौर्णिमा` : t === 30 ? `${m} अमावस्या` : `${m} ${t <= 15 ? 'शु.' : 'कृ.'} ${pjMrNum(t <= 15 ? t : t - 15)}`; }
const pjTithiShort = t => t === 15 ? 'पौर्णि.' : t === 30 ? 'अमा.' : (t <= 15 ? 'शु ' : 'कृ ') + pjMrNum(t <= 15 ? t : t - 15);
const pjTithiEn = t => t === 30 ? 'Amavasya' : `${t <= 15 ? 'Shukla' : 'Krishna'} ${PJ_TN[(t - 1) % 15][0]}`;
/* tithi at sunrise only (for month cells: cheaper than pjDayInfo) */
const PJ_TMEM = new Map();
function pjTithiAt(key, placeId = pjPlace()){ const mk = key + '|' + placeId; let v = PJ_TMEM.get(mk); if (v == null){ v = pjTithi(pjSunTimes(key, pjLoc(placeId)).rise); PJ_TMEM.set(mk, v); } return v; }

/* ---------- samvat line: शके १९४८ पराभव नाम संवत्सर · विक्रम संवत २०८३ · हेमंत ऋतू · दक्षिणायन ---------- */
function pjSamvat(key, placeId = pjPlace()){
  const y = +key.slice(0, 4), gudi = pjYearCached(y, placeId).find(e => e.id === 'gudi')?.date || `${y}-03-25`;
  const shaka = key >= gudi ? y - 78 : y - 79, info = pjDayInfo(key, placeId), sun = Math.floor(pjSid(info.rise) / 30);
  return `शके ${pjMrNum(shaka)} ${PJ_SAMV[(shaka + 11) % 60]} नाम संवत्सर · विक्रम संवत ${pjMrNum(shaka + 135)} · ${PJ_RITU[info.month.m]} ऋतू · ${sun >= 9 || sun <= 2 ? 'उत्तरायण' : 'दक्षिणायन'}`;
}

/* ---------- family dates kept by tithi: the day in a year with that month and tithi at sunrise ---------- */
const pjTithiDate = (m, t, year, placeId = pjPlace()) => pjTithiDates(m, t, year, placeId)[0] || null;
/* every day in a Gregorian year with that month and tithi (a lunar month can fall twice in one year) */
function pjTithiDates(m, t, year, placeId = pjPlace()){
  const mk = `td|${m}|${t}|${year}|${placeId}`; if (S[mk]) return S[mk];
  const loc = pjLoc(placeId), out = [], adh = [];
  for (let d = Date.UTC(year, 0, 1); d < Date.UTC(year + 1, 0, 1); d += 864e5){
    const key = new Date(d).toISOString().slice(0, 10), r = pjSunTimes(key, loc).rise;
    if (pjTithi(r) !== t) continue; const mo = pjMonthAt(r); if (mo.m !== m) continue;
    (mo.adhik ? adh : out).push(key);
  }
  return S[mk] = out.length ? out : adh.length ? adh : pjTithiKshaya(m, t, year, loc);
}
function pjTithiKshaya(m, t, year, loc){
  // a tithi that starts and ends between two sunrises (kshaya) never holds at sunrise: take the day it falls in
  for (let d = Date.UTC(year, 0, 1); d < Date.UTC(year + 1, 0, 1); d += 864e5){
    const key = new Date(d).toISOString().slice(0, 10), r = pjSunTimes(key, loc).rise, r2 = pjSunTimes(pjNextKey(key), loc).rise;
    const a = pjTithi(r), b = pjTithi(r2); if (b !== (t % 30) + 1 || a !== ((t + 28) % 30) + 1) continue;
    if (pjMonthAt(r2).m === m) return [key];
  }
  return [];
}

/* ---------- planets and eclipses (astronomy library, fetched on first use, then offline) ---------- */
function pjAstro(){
  if (window.Astronomy) return Promise.resolve(window.Astronomy);
  return S.pjAstroP ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/astronomy.min.js'; s.onload = () => ok(window.Astronomy); s.onerror = () => { S.pjAstroP = null; no(new Error('could not load')); }; document.head.appendChild(s); });
}
function pjPlanets(ms){
  const A = window.Astronomy; if (!A) return null; const t = new Date(ms), ay = pjAyan(ms), out = {};
  for (const b of ['Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']) out[b] = Math.floor(pjNorm(A.Ecliptic(A.GeoVector(b, t, true)).elon - ay) / 30);
  const T = (ms / 864e5 + 2440587.5 - 2451545) / 36525; out.Rahu = Math.floor(pjNorm(125.04452 - 1934.136261 * T - ay) / 30); out.Ketu = (out.Rahu + 6) % 12; out.Moon = pjRas(ms);
  return out;
}
/* eclipses in the next ~13 months, with what they mean at this place */
function pjEclipses(placeId = pjPlace()){
  const A = window.Astronomy; if (!A) return null; const mk = 'ecl|' + placeId + '|' + localKey(new Date()); if (S[mk]) return S[mk];
  const loc = pjLoc(placeId), obs = new A.Observer(loc.lat, loc.lon, 0), from = new Date(), to = Date.now() + 400 * 864e5, out = [];
  const T = d => pjT(d.getTime(), loc.tz), D = d => new Date(d).toLocaleDateString('en-US', { timeZone: loc.tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  try {
    for (let e = A.SearchLunarEclipse(from); e.peak.date < to; e = A.NextLunarEclipse(e.peak)){
      const eq = A.Equator('Moon', e.peak, obs, true, true), alt = A.Horizon(e.peak, obs, eq.ra, eq.dec).altitude, seen = alt > 0;
      const start = e.kind === 'penumbral' ? e.peak.date.getTime() - e.sd_penum * 60e3 : e.peak.date.getTime() - e.sd_partial * 60e3;
      out.push({ at: e.peak.date.getTime(), en: `Lunar eclipse (${e.kind})`, mr: 'चंद्रग्रहण', date: D(e.peak.date), seen, kind: e.kind,
        note: !seen ? 'Not visible here · no sutak' : e.kind === 'penumbral' ? 'Visible, but penumbral (मांद्य): traditionally no sutak' : `Visible · from ${T(new Date(start))}, peak ${T(e.peak.date)} · sutak from ${pjT(start - 9 * 3600e3, loc.tz, pjLocalKey(start, loc.tz))}` });
    }
    for (let e = A.SearchGlobalSolarEclipse(from); e.peak.date < to; e = A.NextGlobalSolarEclipse(e.peak)){
      const l = A.SearchLocalSolarEclipse(new Date(e.peak.date.getTime() - 2 * 864e5), obs), seen = Math.abs(l.peak.time.date - e.peak.date) < 864e5 && l.peak.altitude > 0;
      const b = l.partial_begin.time.date.getTime();
      out.push({ at: e.peak.date.getTime(), en: `Solar eclipse (${e.kind})`, mr: 'सूर्यग्रहण', date: D(e.peak.date), seen, kind: e.kind,
        note: !seen ? 'Not visible here · no sutak' : `Visible here as ${l.kind} · ${T(l.partial_begin.time.date)} – ${T(l.partial_end.time.date)} · sutak from ${pjT(b - 12 * 3600e3, loc.tz, pjLocalKey(b, loc.tz))}` });
    }
  } catch {}
  return S[mk] = out.sort((a, b) => a.at - b.at);
}
/* the next Ekadashi fast-breaking (पारण) window: after sunrise on Dwadashi, after its first quarter (Hari Vasara), in the morning */
function pjParan(ekKey, placeId = pjPlace()){
  const loc = pjLoc(placeId), k2 = pjNextKey(ekKey), su = pjSunTimes(k2, loc), ti = pjTithi(su.rise), pratah = su.rise + (su.set - su.rise) / 5;
  let start = su.rise, end = pratah;
  if (ti === 12 || ti === 27){ let ds = su.rise; while (pjTithi(ds - 600e3) === ti) ds -= 600e3; const de = pjNext(pjTithi, su.rise), hv = ds + (de - ds) / 4;
    start = Math.max(su.rise, hv); end = Math.min(de, pratah); if (end <= start) end = Math.min(de, su.set); }
  return { key: k2, from: pjT(start, loc.tz), to: pjT(end, loc.tz) };
}

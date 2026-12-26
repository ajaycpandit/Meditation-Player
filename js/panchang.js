/* ---------- Hindu calendar days, calculated on the phone (no internet, no account) ----------
   Sun and moon positions (Meeus, truncated series: about 0.01°, so tithi times within a few minutes), Lahiri
   ayanamsa for the sun's sidereal signs, and the Marathi amānta months (named by the sankranti inside them;
   a month with none is adhik). Each observance is placed on the civil day where its tithi holds at the time
   tradition uses (sunrise, midday, evening, midnight, moonrise…) at the chosen place. Close calls can differ
   by a day from a printed almanac such as Kalnirnay, which also follows its own conventions. */

const PJ_RAD = Math.PI / 180, pjNorm = x => ((x % 360) + 360) % 360;
const pjJD = ms => ms / 864e5 + 2440587.5;
function pjSun(ms){   // apparent tropical longitude of the sun, degrees
  const T = (pjJD(ms + 69e3) - 2451545) / 36525;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * PJ_RAD;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const om = (125.04 - 1934.136 * T) * PJ_RAD;
  return pjNorm(L0 + C - 0.00569 - 0.00478 * Math.sin(om));
}
const PJ_MOON = [ // [D, M, M', F, coefficient (1e-6 °)]
  [0, 0, 1, 0, 6288774], [2, 0, -1, 0, 1274027], [2, 0, 0, 0, 658314], [0, 0, 2, 0, 213618], [0, 1, 0, 0, -185116], [0, 0, 0, 2, -114332],
  [2, 0, -2, 0, 58793], [2, -1, -1, 0, 57066], [2, 0, 1, 0, 53322], [2, -1, 0, 0, 45758], [0, 1, -1, 0, -40923], [1, 0, 0, 0, -34720],
  [0, 1, 1, 0, -30383], [2, 0, 0, -2, 15327], [0, 0, 1, 2, -12528], [0, 0, 1, -2, 10980], [4, 0, -1, 0, 10675], [0, 0, 3, 0, 10034],
  [4, 0, -2, 0, 8548], [2, 1, -1, 0, -7888], [2, 1, 0, 0, -6766], [1, 0, -1, 0, -5163], [1, 1, 0, 0, 4987], [2, -1, 1, 0, 4036],
  [2, 0, 2, 0, 3994], [4, 0, 0, 0, 3861], [2, 0, -3, 0, 3665], [0, 1, -2, 0, -2689], [2, 0, -1, 2, -2602], [2, -1, -2, 0, 2390],
  [1, 0, 1, 0, -2348], [2, -2, 0, 0, 2236], [0, 1, 2, 0, -2120], [0, 2, 0, 0, -2069]];
function pjMoon(ms){   // tropical longitude of the moon, degrees (nutation left out: it moves sun and moon alike)
  const T = (pjJD(ms + 69e3) - 2451545) / 36525;
  const Lp = 218.3164477 + 481267.88123421 * T - 0.0015786 * T * T;
  const D = (297.8501921 + 445267.1114034 * T - 0.0018819 * T * T) * PJ_RAD, M = (357.5291092 + 35999.0502909 * T) * PJ_RAD;
  const Mp = (134.9633964 + 477198.8675055 * T + 0.0087414 * T * T) * PJ_RAD, F = (93.2720950 + 483202.0175233 * T - 0.0036539 * T * T) * PJ_RAD;
  const E = 1 - 0.002516 * T; let s = 0;
  for (const [d, m, mp, f, c] of PJ_MOON) s += c * (Math.abs(m) === 1 ? E : Math.abs(m) === 2 ? E * E : 1) * Math.sin(d * D + m * M + mp * Mp + f * F);
  const A1 = (119.75 + 131.849 * T) * PJ_RAD, A2 = (53.09 + 479264.29 * T) * PJ_RAD;
  s += 3958 * Math.sin(A1) + 1962 * Math.sin(Lp * PJ_RAD - F) + 318 * Math.sin(A2);
  return pjNorm(Lp + s / 1e6);
}
const pjElong = ms => pjNorm(pjMoon(ms) - pjSun(ms));
const pjTithi = ms => Math.floor(pjElong(ms) / 12) + 1;            // 1–15 shukla, 16–30 krishna (30 = amavasya)
const pjAyan = ms => 23.857 + (new Date(ms).getUTCFullYear() + new Date(ms).getUTCMonth() / 12 - 2000) * 0.013969;   // Lahiri
const pjSid = ms => pjNorm(pjSun(ms) - pjAyan(ms));
// the moment f(t) (an angle) reaches target, searching forward from t0 (f increasing, wraps at 360)
function pjFind(f, target, t0, step, maxSteps = 80){
  const diff = t => ((f(t) - target + 540) % 360) - 180;
  let a = t0, da = diff(a);
  for (let k = 0; k < maxSteps; k++){ const b = a + step, db = diff(b); if (da < 0 && db >= 0){ let lo = a, hi = b; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if (diff(m) < 0) lo = m; else hi = m; } return hi; } a = b; da = db; }
  return null;
}
/* time zones and the sun at a place */
function pjTzOff(ms, tz){   // minutes ahead of UTC
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms)).map(x => [x.type, x.value]));
  return (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second) - ms) / 60e3;
}
const pjLocalKey = (ms, tz) => { const d = new Date(ms + pjTzOff(ms, tz) * 60e3); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`; };
function pjSunTimes(key, loc){   // { rise, set } in UTC ms for local date key (NOAA formulas)
  const [y, m, d] = key.split('-').map(Number), noonGuess = Date.UTC(y, m - 1, d, 12) - loc.lon / 15 * 3600e3;
  const ev = (rising) => { let t = noonGuess; for (let i = 0; i < 3; i++){
      const n = pjJD(t) - 2451545, L = pjNorm(280.46 + 0.9856474 * n), g = pjNorm(357.528 + 0.9856003 * n) * PJ_RAD;
      const lam = (L + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * PJ_RAD, eps = 23.439 * PJ_RAD, dec = Math.asin(Math.sin(eps) * Math.sin(lam));
      const ra = Math.atan2(Math.cos(eps) * Math.sin(lam), Math.cos(lam)) / PJ_RAD, eqt = 4 * (pjNorm(L - ra + 180) - 180);   // minutes
      const cosH = (Math.sin(-0.833 * PJ_RAD) - Math.sin(loc.lat * PJ_RAD) * Math.sin(dec)) / (Math.cos(loc.lat * PJ_RAD) * Math.cos(dec));
      const H = Math.acos(Math.max(-1, Math.min(1, cosH))) / PJ_RAD, solarNoon = Date.UTC(y, m - 1, d, 12) - (loc.lon * 4 + eqt) * 60e3;
      t = solarNoon + (rising ? -H : H) * 4 * 60e3; } return t; };
  return { rise: ev(true), set: ev(false) };
}
/* the times each kind of observance is judged at, for a local day */
const PJ_RULE = {
  sunrise: (s) => s.rise + 60e3,
  noon: (s) => (s.rise + s.set) / 2,
  afternoon: (s) => s.rise + (s.set - s.rise) * 0.7,
  evening: (s) => s.set + 60 * 60e3,
  pradosh: (s) => s.set + 45 * 60e3,
  midnight: (s, n) => (s.set + n.rise) / 2,
  predawn: (s) => s.rise - 90 * 60e3,
  moonrise: (s) => { const e = pjElong(s.set); return s.set + Math.max(0, pjNorm(e - 180)) / 360 * 24.8 * 3600e3; },   // the moon rises ~50 min later each night after full moon
};
const PJ_MONTHS = [['Chaitra', 'चैत्र'], ['Vaishakh', 'वैशाख'], ['Jyeshtha', 'ज्येष्ठ'], ['Ashadh', 'आषाढ'], ['Shravan', 'श्रावण'], ['Bhadrapad', 'भाद्रपद'], ['Ashwin', 'आश्विन'], ['Kartik', 'कार्तिक'], ['Margashirsha', 'मार्गशीर्ष'], ['Paush', 'पौष'], ['Magh', 'माघ'], ['Phalgun', 'फाल्गुन']];
const PJ_EKADASHI = [['Kamada', 'कामदा', 'Varuthini', 'वरूथिनी'], ['Mohini', 'मोहिनी', 'Apara', 'अपरा'], ['Nirjala', 'निर्जला', 'Yogini', 'योगिनी'], ['Devshayani (Ashadhi)', 'देवशयनी (आषाढी)', 'Kamika', 'कामिका'],
  ['Shravan Putrada', 'श्रावण पुत्रदा', 'Aja', 'अजा'], ['Parivartini', 'परिवर्तिनी', 'Indira', 'इंदिरा'], ['Papankusha', 'पाशांकुशा', 'Rama', 'रमा'], ['Prabodhini (Kartiki)', 'प्रबोधिनी (कार्तिकी)', 'Utpatti', 'उत्पत्ती'],
  ['Mokshada', 'मोक्षदा', 'Saphala', 'सफला'], ['Paush Putrada', 'पौष पुत्रदा', 'Shattila', 'षटतिला'], ['Jaya', 'जया', 'Vijaya', 'विजया'], ['Amalaki', 'आमलकी', 'Papmochani', 'पापमोचनी']];
// [id, type, month (Chaitra=0), tithi, rule, English, Marathi]
const PJ_FEST = [
  ['gudi', 'fest', 0, 1, 'sunrise', 'Gudi Padwa · Marathi New Year', 'गुढीपाडवा'],
  ['swamiprakat', 'saint', 0, 2, 'sunrise', 'Shri Swami Samarth Prakat Din', 'श्री स्वामी समर्थ प्रकट दिन'],
  ['ramnavami', 'fest', 0, 9, 'noon', 'Ram Navami', 'राम नवमी'],
  ['hanuman', 'fest', 0, 15, 'sunrise', 'Hanuman Jayanti', 'हनुमान जयंती'],
  ['swamipunya', 'saint', 0, 28, 'sunrise', 'Shri Swami Samarth Punyatithi', 'श्री स्वामी समर्थ पुण्यतिथी'],
  ['akshaya', 'fest', 1, 3, 'sunrise', 'Akshaya Tritiya', 'अक्षय्य तृतीया'],
  ['vatpurnima', 'fest', 2, 15, 'sunrise', 'Vat Purnima', 'वटपौर्णिमा'],
  ['gurupurnima', 'fest', 3, 15, 'sunrise', 'Guru Purnima', 'गुरुपौर्णिमा'],
  ['nagpanchami', 'fest', 4, 5, 'sunrise', 'Nag Panchami', 'नागपंचमी'],
  ['narali', 'fest', 4, 15, 'sunrise', 'Narali Purnima · Raksha Bandhan', 'नारळी पौर्णिमा · रक्षाबंधन'],
  ['janmashtami', 'fest', 4, 23, 'midnight', 'Krishna Janmashtami', 'श्रीकृष्ण जन्माष्टमी'],
  ['ganesh', 'fest', 5, 4, 'noon', 'Ganesh Chaturthi', 'गणेश चतुर्थी'],
  ['anant', 'fest', 5, 14, 'sunrise', 'Anant Chaturdashi', 'अनंत चतुर्दशी'],
  ['ghatasthapana', 'fest', 6, 1, 'sunrise', 'Navratri begins · Ghatasthapana', 'घटस्थापना · नवरात्रारंभ'],
  ['dasara', 'fest', 6, 10, 'afternoon', 'Dasara · Vijayadashami', 'दसरा · विजयादशमी'],
  ['kojagiri', 'fest', 6, 15, 'midnight', 'Kojagiri Purnima', 'कोजागिरी पौर्णिमा'],
  ['vasubaras', 'fest', 6, 27, 'evening', 'Vasubaras', 'वसुबारस'],
  ['dhanteras', 'fest', 6, 28, 'pradosh', 'Dhanteras', 'धनत्रयोदशी'],
  ['narak', 'fest', 6, 29, 'predawn', 'Narak Chaturdashi', 'नरक चतुर्दशी'],
  ['lakshmi', 'fest', 6, 30, 'pradosh', 'Diwali · Lakshmi Pujan', 'लक्ष्मीपूजन'],
  ['padwa', 'fest', 7, 1, 'sunrise', 'Diwali Padwa · Bali Pratipada', 'दिवाळी पाडवा · बलिप्रतिपदा'],
  ['bhaubeej', 'fest', 7, 2, 'afternoon', 'Bhau Beej', 'भाऊबीज'],
  ['tulsivivah', 'fest', 7, 12, 'sunrise', 'Tulsi Vivah begins', 'तुलसी विवाहारंभ'],
  ['tripuri', 'fest', 7, 15, 'pradosh', 'Tripuri Purnima', 'त्रिपुरी पौर्णिमा'],
  ['datta', 'fest', 8, 15, 'evening', 'Datta Jayanti', 'दत्त जयंती'],
  ['vasant', 'fest', 10, 5, 'sunrise', 'Vasant Panchami', 'वसंत पंचमी'],
  ['mahashivratri', 'fest', 10, 29, 'midnight', 'Mahashivratri', 'महाशिवरात्री'],
  ['holi', 'fest', 11, 15, 'pradosh', 'Holi · Holika Dahan', 'होळी · होलिका दहन'],
  ['rangpanchami', 'fest', 11, 20, 'sunrise', 'Rang Panchami', 'रंगपंचमी'],
];
const PJ_TYPES = [['ekadashi', 'Ekadashi', 'एकादशी', '🪔'], ['moon', 'Purnima & Amavasya', 'पौर्णिमा व अमावस्या', '🌕'], ['chaturthi', 'Sankashti & Vinayaki Chaturthi', 'संकष्टी व विनायकी चतुर्थी', '🐘'],
  ['pradosh', 'Pradosh & Shivratri', 'प्रदोष व शिवरात्री', '🔱'], ['fest', 'Festivals', 'सण', '🎉'], ['saint', 'Swami Samarth days', 'श्री स्वामी समर्थ', '🙏'], ['sankranti', 'Sankranti (sun enters a sign)', 'संक्रांती', '☀️']];
const PJ_PLACES = [['mumbai', 'Mumbai (like Kalnirnay)', 19.076, 72.8777, 'Asia/Kolkata'], ['pune', 'Pune', 18.5204, 73.8567, 'Asia/Kolkata'], ['delhi', 'Delhi', 28.6139, 77.209, 'Asia/Kolkata'],
  ['useast', 'US East (New York · Philadelphia)', 40.0, -75.2, 'America/New_York'], ['uscentral', 'US Central (Chicago)', 41.88, -87.63, 'America/Chicago'], ['uswest', 'US West (Los Angeles)', 34.05, -118.24, 'America/Los_Angeles'], ['london', 'London', 51.507, -0.128, 'Europe/London']];
const PJ_SIGNS = [['Mesha', 'मेष'], ['Vrishabha', 'वृषभ'], ['Mithuna', 'मिथुन'], ['Karka', 'कर्क'], ['Simha', 'सिंह'], ['Kanya', 'कन्या'], ['Tula', 'तूळ'], ['Vrishchika', 'वृश्चिक'], ['Dhanu', 'धनु'], ['Makar', 'मकर'], ['Kumbha', 'कुंभ'], ['Meena', 'मीन']];

/* all observances of one Gregorian year at a place: [{ date, type, id, en, mr }] */
function pjYear(year, placeId){
  const P = PJ_PLACES.find(p => p[0] === placeId) || PJ_PLACES[0], loc = { lat: P[2], lon: P[3], tz: P[4] };
  const sunCache = new Map(), sun = key => { let s = sunCache.get(key); if (!s){ s = pjSunTimes(key, loc); sunCache.set(key, s); } return s; };
  const nextKey = key => { const [y, m, d] = key.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d + 1)); return t.toISOString().slice(0, 10); };
  const prevKey = key => { const [y, m, d] = key.split('-').map(Number); const t = new Date(Date.UTC(y, m - 1, d - 1)); return t.toISOString().slice(0, 10); };
  const ruleTime = (key, rule) => PJ_RULE[rule](sun(key), sun(nextKey(key)));
  // the civil day for tithi n starting near ts: the first day whose rule time falls inside the tithi; else the day it starts
  const dayFor = (n, ts, rule) => {
    const k0 = pjLocalKey(ts, loc.tz);
    for (const k of [prevKey(k0), k0, nextKey(k0)]){ const t = ruleTime(k, rule); if (t >= ts && pjTithi(t) === n){
      // evening observances (pradosh): when the tithi still holds a ghati (24 min) past sunset on the next day too, almanacs like Kalnirnay take the next day
      if (rule === 'pradosh'){ const k2 = nextKey(k), s2 = sun(k2).set + 24 * 60e3; if (pjTithi(s2) === n) return k2; }
      return k; } }
    return k0;
  };
  // new moons from a month before the year to a month after
  const t0 = Date.UTC(year - 1, 10, 15), t1 = Date.UTC(year + 1, 1, 15), nms = [];
  for (let t = t0; t < t1;){ const nm = pjFind(pjElong, 0, t, 6 * 3600e3, 160); if (!nm || nm > t1) break; nms.push(nm); t = nm + 20 * 864e5; }
  const out = [], push = (date, type, id, en, mr) => { if (date.startsWith(String(year))) out.push({ date, type, id, en, mr }); };
  for (let i = 0; i + 1 < nms.length; i++){
    const a = nms[i], b = nms[i + 1];
    // month name from the sankranti inside it (sidereal sun crossing a multiple of 30°)
    const sa = pjSid(a), sb = pjSid(b), signs = []; let x = Math.floor(sa / 30) + 1;
    for (let k = 0; k < 3; k++){ const deg = (x % 12) * 30; const span = pjNorm(sb - sa), into = pjNorm(deg - sa); if (into > 0 && into <= span) signs.push(x % 12); x++; }
    const adhik = signs.length === 0, mIdx = adhik ? (Math.floor(sb / 30) + 1) % 12 : signs[0];   // adhik takes the next month's name
    const mName = PJ_MONTHS[mIdx], label = (adhik ? ['Adhik ', 'अधिक '] : ['', '']);
    const tStart = n => pjFind(pjElong, (n - 1) * 12 % 360, a - 3600e3, 6 * 3600e3, 140);
    const tithiDay = (n, rule) => { const ts = n === 1 ? a : tStart(n); return ts && ts < b + 864e5 ? dayFor(n, ts, rule) : null; };
    // every month
    for (const [n, k] of [[11, 0], [26, 2]]){ const d = tithiDay(n, 'sunrise'); if (!d) continue;
      const nm = adhik ? (n === 11 ? ['Padmini', 'पद्मिनी'] : ['Parama', 'परमा']) : [PJ_EKADASHI[mIdx][k], PJ_EKADASHI[mIdx][k + 1]];
      push(d, 'ekadashi', 'ek' + n, `${nm[0]} Ekadashi`, `${nm[1]} एकादशी`); }
    { const d = tithiDay(15, 'sunrise'); if (d) push(d, 'moon', 'purnima', `${label[0]}${mName[0]} Purnima`, `${label[1]}${mName[1]} पौर्णिमा`); }
    { const d = tithiDay(30, 'sunrise'); if (d) push(d, 'moon', 'amavasya', `${label[0]}${mName[0]} Amavasya`, `${label[1]}${mName[1]} अमावस्या`); }
    { const d = tithiDay(19, 'moonrise'); if (d) push(d, 'chaturthi', 'sankashti', mIdx === 4 && !adhik ? 'Sankashti Chaturthi (Angarki if Tuesday)' : 'Sankashti Chaturthi', 'संकष्टी चतुर्थी'); }
    { const d = tithiDay(4, 'noon'); if (d && !(mIdx === 5 && !adhik)) push(d, 'chaturthi', 'vinayaki', 'Vinayaki Chaturthi', 'विनायकी चतुर्थी'); }
    for (const n of [13, 28]){ const d = tithiDay(n, 'pradosh'); if (d) push(d, 'pradosh', 'pradosh' + n, 'Pradosh', 'प्रदोष'); }
    { const d = tithiDay(29, 'midnight'); if (d && !(mIdx === 10 && !adhik)) push(d, 'pradosh', 'shivratri', 'Masik Shivratri', 'मासिक शिवरात्री'); }
    // festivals: not in an adhik month
    if (!adhik) for (const [id, type, m, n, rule, en, mr] of PJ_FEST){ if (m !== mIdx) continue; const d = tithiDay(n, rule); if (!d) continue; push(d, type, id, en, mr);
      if (id === 'holi') push(nextKey(d), 'fest', 'dhulivandan', 'Dhulivandan', 'धुलिवंदन');
      if (id === 'janmashtami') push(nextKey(d), 'fest', 'gopalkala', 'Gopalkala · Dahi Handi', 'गोपाळकाला · दहीहंडी'); }
  }
  // sankrantis (Makar Sankranti also as a festival): scan day by day for the sun changing sign; after sunset → the next day
  for (let t = Date.UTC(year - 1, 11, 20), prev = Math.floor(pjSid(t) / 30); t < Date.UTC(year + 1, 0, 10); t += 864e5){
    const sg = Math.floor(pjSid(t + 864e5) / 30); if (sg === prev) continue; prev = sg;
    let lo = t, hi = t + 864e5; for (let i = 0; i < 40; i++){ const m = (lo + hi) / 2; if (Math.floor(pjSid(m) / 30) === sg) hi = m; else lo = m; }
    let d = pjLocalKey(hi, loc.tz); if (hi > sun(d).set) d = nextKey(d);
    const sname = PJ_SIGNS[sg];
    if (sg === 9) push(d, 'fest', 'makar', 'Makar Sankranti', 'मकर संक्रांती');
    push(d, 'sankranti', 'sank' + sg, `${sname[0]} Sankranti`, `${sname[1]} संक्रांती`);
  }
  const seen = new Set();
  return out.filter(e => { const k = e.date + e.id; if (seen.has(k)) return false; seen.add(k); return true; }).sort((x, y) => x.date.localeCompare(y.date));
}

/* ---------- on the Calendar ---------- */
const PJ_DEF = { on: true, types: ['ekadashi', 'moon', 'chaturthi', 'fest', 'saint'], place: 'mumbai', lang: 'both' };
function pjPrefs(){ try { return { ...PJ_DEF, ...JSON.parse(store.get(prefKey('pj')) || '{}') }; } catch { return { ...PJ_DEF }; } }
function pjSetPrefs(ch){ store.set(prefKey('pj'), JSON.stringify({ ...pjPrefs(), ...ch })); }
const PJ_MEM = new Map();
function pjYearCached(year, place){
  const k = `${year}|${place}|v1`; if (PJ_MEM.has(k)) return PJ_MEM.get(k);
  let ev = null; try { ev = JSON.parse(localStorage.getItem('fp_pj_' + k) || 'null'); } catch {}
  if (!ev){ ev = pjYear(year, place); try { localStorage.setItem('fp_pj_' + k, JSON.stringify(ev)); } catch {} }
  PJ_MEM.set(k, ev); return ev;
}
function pjOn(key){   // this profile's chosen kinds of days on a date
  const pr = pjPrefs(); if (!pr.on) return [];
  return pjYearCached(+key.slice(0, 4), pjPlace()).filter(e => e.date === key && pr.types.includes(e.type));
}
const pjIcon = t => (PJ_TYPES.find(x => x[0] === t) || [])[3] || '•';
const pjName = e => { const L = pjPrefs().lang; return L === 'en' ? esc(e.en) : L === 'mr' ? esc(e.mr) : `${esc(e.en)} <span class="pjmr">${esc(e.mr)}</span>`; };
function pjCell(key){ const ev = pjOn(key); if (!ev.length) return '';
  const big = ev.find(e => e.type === 'fest' || e.type === 'saint');
  return `<span class="pjic" aria-hidden="true">${[...new Set(ev.map(e => pjIcon(e.type)))].slice(0, 2).join('')}</span>${big ? `<span class="pjtag">${esc((pjPrefs().lang === 'mr' ? big.mr : big.en).split(/[·(]/)[0].trim())}</span>` : ''}`; }
const pjLabel = key => pjOn(key).map(e => e.en).join(', ');
function pjDay(key){ const ev = pjOn(key); return ev.length ? `<ul class="list pjday">${ev.map(e => `<li><span class="pjbig" aria-hidden="true">${pjIcon(e.type)}</span><span class="t">${pjName(e)}</span></li>`).join('')}</ul>` : ''; }
function pjMonth(y, mo){
  const pr = pjPrefs();
  const pre = `${y}-${String(mo + 1).padStart(2, '0')}`, ev = pr.on ? pjYearCached(y, pjPlace()).filter(e => e.date.startsWith(pre) && pr.types.includes(e.type)) : [];
  const today = localKey(new Date());
  return `<details class="pjmonth" ${S.pjOpen ? 'open' : ''}><summary data-act="pjtog">🪔 Hindu calendar · ${pr.on ? `${new Date(y, mo, 1).toLocaleDateString(undefined, { month: 'long' })} <span class="mute">(${ev.length})</span>` : '<span class="mute">off</span>'}</summary>
    ${!pr.on ? '' : ev.length ? `<ul class="list">${ev.map(e => `<li class="${e.date < today ? 'past' : ''} ${e.date === today ? 'today' : ''}"><span class="upday">${keyToDate(e.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}</span><span class="pjbig" aria-hidden="true">${pjIcon(e.type)}</span><span class="t">${pjName(e)}</span></li>`).join('')}</ul>` : '<p class="mute">None of the kinds you chose this month.</p>'}
    <details class="pjset" ${S.pjSetOpen ? 'open' : ''}><summary data-act="pjsettog">Choose what to show</summary>
      <label class="cb"><input type="checkbox" id="pjon" ${pr.on ? 'checked' : ''}> Show Hindu calendar days</label>
      <div class="pjtypes">${PJ_TYPES.map(([k, en, mr, ic]) => `<label class="cb"><input type="checkbox" data-pjtype="${k}" ${pr.types.includes(k) ? 'checked' : ''}> ${ic} ${en} <span class="mute">${mr}</span></label>`).join('')}</div>
      <label class="medsel">Dates for<select id="pjplace">${PJ_PLACES.map(([k, l]) => `<option value="${k}" ${pr.place === k ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
      <label class="medsel">Names<select id="pjlang">${[['both', 'English and मराठी'], ['en', 'English'], ['mr', 'मराठी']].map(([k, l]) => `<option value="${k}" ${pr.lang === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <p class="mute" style="font-size:.8rem;margin:.4rem 0 0">Calculated on this phone from the sun and moon (no internet), using the Marathi amānta months and the traditional time for each day — sunrise for most, midday for Ganesh Chaturthi and Ram Navami, evening for Diwali and Holi, midnight for Janmashtami and Shivratri, moonrise for Sankashti. When a tithi is borderline, a day can differ from Kalnirnay, which follows its own conventions (Lakshmi Pujan 2025 and Holi 2026 were such years). Choose <b>Mumbai</b> to match Kalnirnay; choose your area for dates by your local sunrise.</p>
    </details></details>`;
}
function pjUpcoming(i, key){ const ev = pjOn(key); return ev.map(e => `<span class="upl pjup"><span aria-hidden="true">${pjIcon(e.type)}</span><span class="upn">${pjName(e)}</span></span>`).join(''); }
onAct({
  pjtog: async b => { S.pjOpen = !b.closest('details').open; },
  pjsettog: async b => { S.pjSetOpen = !b.closest('details').open; },
});
onChange(async e => {
  const t = e.target;
  if (t.id === 'pjon'){ pjSetPrefs({ on: t.checked }); S.pjOpen = S.pjSetOpen = true; render(); return true; }
  if (t.dataset?.pjtype){ const ty = new Set(pjPrefs().types); t.checked ? ty.add(t.dataset.pjtype) : ty.delete(t.dataset.pjtype); pjSetPrefs({ types: [...ty] }); S.pjOpen = S.pjSetOpen = true; render(); return true; }
  if (t.id === 'pjplace'){ pjSetPrefs({ place: t.value }); S.pjOpen = S.pjSetOpen = true; render(); toast('Dates calculated for ' + PJ_PLACES.find(x => x[0] === t.value)[1]); return true; }
  if (t.id === 'pjlang'){ pjSetPrefs({ lang: t.value }); S.pjOpen = S.pjSetOpen = true; render(); return true; }
  return false;
});

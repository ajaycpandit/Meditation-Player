/* ---------- Practice: "All" page, "new" marks and the it's-been-a-while card ----------
   Each profile remembers when it last opened each practice (store 'pxseen' = { key: time }). A practice never opened
   gets a small "new" mark on its tab and in the All page. Today shows one gentle suggestion: a practice you used to do
   but haven't for 10+ days, or one you've never tried; "Not now" hides that one for a week ('pxnudge' = { key: until }). */
const PX_DESC = {
  pts: 'Principles to live by, one card at a time',
  gita: 'Verse cards and all 18 chapters, with meanings in English and Marathi',
  aff: 'Say your affirmations by area, with voice, music and auto mode',
  sub: 'Make soft affirmation tracks over music, to play or save',
  jap: 'Count mantra repetitions on a mala, with daily goals',
  med: 'Guided and silent meditations, chakras, Anapana and more',
  yoga: 'Guided sessions such as Surya Namaskar',
  br: 'Guided breathing such as Anulom Vilom, with a pace to follow',
  snd: 'Drones, Indian music, rain and singing bowls to play under anything'
};
const PX_OTHER = [['📅', 'Calendar', 'Hindu calendar days, panchang and your playlist schedule', 'gocal'], ['📓', 'Journal', 'A private diary, locked with your passphrase', 'gojournal']];
const pxReal = k => k !== 'today' && k !== 'every';
function pxSeenAll(){
  let o = null; try { o = JSON.parse(store.get(prefKey('pxseen')) || 'null'); } catch {}
  if (o && typeof o === 'object') return o;
  // first time: count as already opened whatever you've clearly used, so only truly unopened practices look new
  o = {}; const p = curProfile(), now = Date.now();
  try { for (const k of Object.keys(PX_TEST)) if (pxLast(p, PX_TEST[k])) o[k] = now; } catch {}
  try { if (gtPrefs().last) o.gita = now; } catch {}
  try { if (sbTracks().length) o.sub = now; } catch {}
  try { if (store.get('fp_lastsnd')) o.snd = now; } catch {}
  const cur = store.get(prefKey('pxtab')); if (cur && pxReal(cur)) o[cur] = now;
  try { store.set(prefKey('pxseen'), JSON.stringify(o)); } catch {}
  return o;
}
function pxMark(k){ if (!pxReal(k)) return; const o = pxSeenAll(); if (o[k] && Date.now() - o[k] < 6e4) return; o[k] = Date.now(); try { store.set(prefKey('pxseen'), JSON.stringify(o)); } catch {} }
const pxNew = k => pxReal(k) && !pxSeenAll()[k];
/* last time you used it: the later of opening its tab and finishing a session in it */
function pxLastUse(k){
  let t = pxSeenAll()[k] || 0; const p = curProfile();
  try { if (PX_TEST[k]){ const e = [...profileHistory(p)].reverse().find(x => PX_TEST[k](String(x.ref))); if (e) t = Math.max(t, new Date(e.at).getTime()); } } catch {}
  return t;
}
function pxAgo(t){
  if (!t) return 'Not tried yet';
  const d = Math.floor((Date.now() - t) / 864e5); return d <= 0 ? 'Used today' : d === 1 ? 'Used yesterday' : d < 14 ? `Used ${d} days ago` : d < 60 ? `Used ${Math.round(d / 7)} weeks ago` : 'Used a while ago';
}
function pxAll(){
  const tiles = PX_TABS.filter(([k]) => pxReal(k)).map(([k, name, ic]) => { const t = pxLastUse(k), nw = pxNew(k);
    return `<li><button class="pxall-t" data-act="pxtab" data-k="${k}"><span class="pxall-ic" aria-hidden="true">${ic}</span><b>${esc(name)}${nw ? ' <i class="pxnew">new</i>' : ''}</b><span class="pxall-d">${esc(PX_DESC[k] || '')}</span><span class="mute pxall-w">${pxAgo(t)}</span></button></li>`; }).join('');
  const other = PX_OTHER.map(([ic, name, d, act]) => `<li><button class="pxall-t" data-act="${act}"><span class="pxall-ic" aria-hidden="true">${ic}</span><b>${name}</b><span class="pxall-d">${d}</span></button></li>`).join('');
  return `<div class="pxall"><p class="mute pxgreet">Everything you can practise here. Tap one to open it.</p><ul class="pxall-g">${tiles}</ul>
    <h3 class="pxall-h">Also in the app</h3><ul class="pxall-g">${other}</ul></div>`;
}
/* one gentle suggestion on Today */
function pxNudgePick(){
  let skip = {}; try { skip = JSON.parse(store.get(prefKey('pxnudge')) || '{}'); } catch {}
  const now = Date.now(), ok = k => !(skip[k] > now);
  const ks = PX_TABS.map(x => x[0]).filter(k => pxReal(k) && k !== 'snd' && ok(k));
  const lapsed = ks.map(k => [k, pxLastUse(k)]).filter(([, t]) => t && now - t >= 10 * 864e5).sort((a, b) => a[1] - b[1]);
  if (lapsed.length) return { k: lapsed[0][0], t: lapsed[0][1] };
  const fresh = ks.filter(k => !pxLastUse(k)); if (!fresh.length) return null;
  const day = Math.floor((now - new Date().getTimezoneOffset() * 6e4) / 864e5);
  return { k: fresh[day % fresh.length], t: 0 };   // a different never-tried one each day
}
function pxNudge(){
  const n = pxNudgePick(); if (!n) return '';
  const [, name, ic] = PX_TABS.find(x => x[0] === n.k), d = n.t ? Math.floor((Date.now() - n.t) / 864e5) : 0;
  const line = n.t ? `It's been ${d < 14 ? d + ' days' : Math.round(d / 7) + ' weeks'} since ${esc(name)}.` : `You haven't tried ${esc(name)} yet.`;
  return `<div class="card pxnudge" data-k="${n.k}"><span class="pxall-ic" aria-hidden="true">${ic}</span><span class="t"><b>${line}</b><span class="mute">${esc(PX_DESC[n.k] || '')}</span></span>
    <span class="pxnudge-b"><button class="btn sm pri" data-act="pxtab" data-k="${n.k}">Open</button><button class="btn sm" data-act="pxnudgeskip" data-k="${n.k}" aria-label="Not now: hide this suggestion for a week">Not now</button></span></div>`;
}
onAct({
  pxnudgeskip: async b => { let o = {}; try { o = JSON.parse(store.get(prefKey('pxnudge')) || '{}'); } catch {}
    o[b.dataset.k] = Date.now() + 7 * 864e5; store.set(prefKey('pxnudge'), JSON.stringify(o)); render(); },
});

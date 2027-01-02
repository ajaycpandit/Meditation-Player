/* =================== PRACTICE → TODAY: PATH, TIME CHIPS, GRID, SESSION MODE ===================
   Additions to Practice → Today; the list that was there stays, and is still the default.
   · List / Path (pref 'pxlook'): Path shows today's practices as numbered steps in your order, ✓ when done, with one
     button for the next one. ✎ Edit path: tick what's in it and drag to reorder (pref 'pxpath' {order, off}).
   · "I have … min" chips: picks the not-done steps of your path that fit the time, in path order, and offers them as a set.
   · All practices at a glance (classic look): a tile per practice with when you last did it; amber when it's been 3+ days.
   · Session mode: ▶ runs the steps one after another. Each practice opens its own screen as usual; a slim bar along the
     bottom says where you are. When a practice records that it's done, the next one starts after 30 seconds (or tap
     Start now). If you close a practice before the end, the bar asks whether to go on. The cards (Jeevan Sutra, Gita)
     have no "done", so closing them counts as done.
   Seen-today marks for the cards are kept on this phone (store 'fp_pxseen_<profile>'). */
const PXP_ALL = ['br', 'pts', 'gita', 'aff', 'jap', 'med', 'yoga'];
const pxpLook = () => store.get(prefKey('pxlook')) === 'path' ? 'path' : 'list';
function pxpCfg(){
  let c = null; try { c = JSON.parse(store.get(prefKey('pxpath')) || 'null'); } catch {}
  if (c?.order){ const order = [...c.order.filter(k => PXP_ALL.includes(k)), ...PXP_ALL.filter(k => !c.order.includes(k))]; return { order, off: c.off || [] }; }
  // first time: breathing, Gita cards, affirmations, jap and meditation; yoga and Jeevan Sutra if you've used them lately
  const p = curProfile(), recent = k => { try { return pxRecent(pxDays(p, PX_TEST[k])) || pxDays(p, PX_TEST[k]).has(localKey(new Date())); } catch { return false; } };
  return { order: [...PXP_ALL], off: ['pts', 'yoga'].filter(k => k === 'pts' || !recent(k)) };
}
const pxpSaveCfg = c => store.set(prefKey('pxpath'), JSON.stringify(c));
const pxpKeys = () => { const c = pxpCfg(); return c.order.filter(k => !c.off.includes(k)); };
/* the cards have no history entry: opening them marks them seen today */
const pxpSeenAll = () => { try { return JSON.parse(store.get('fp_pxseen_' + S.profileId) || '{}'); } catch { return {}; } };
const pxpSeen = k => { const a = pxpSeenAll(); a[k] = localKey(new Date()); store.set('fp_pxseen_' + S.profileId, JSON.stringify(a)); };
if (typeof ptShow === 'function'){ const f = ptShow; ptShow = function(...a){ pxpSeen('pts'); return f.apply(this, a); }; }
if (typeof gtCardsOpen === 'function'){ const f = gtCardsOpen; gtCardsOpen = function(...a){ pxpSeen('gita'); return f.apply(this, a); }; }

/* which meditation, yoga and breathing: the one you did last (as the list does) */
function pxpWhich(p){
  const mk = (pxLast(p, PX_TEST.med) || '').slice(11), med = MEDS[mk] ? mk : 'silent';
  const yk = (pxLast(p, PX_TEST.yoga) || '').slice(12); let yoga = 'surya'; try { if (ySession(yk, p)) yoga = yk; } catch {}
  const bk = (pxLast(p, PX_TEST.br) || '').slice(7), br = BREATHS[bk] ? bk : 'anulom';
  return { med, yoga, br };
}
/* one step: its name, a short line, seconds, done today, how to start it, whether its screen is open, how to close it */
function pxpStep(k, p, st = todayStatus(p), w = pxpWhich(p)){
  const t = localKey(new Date()), nm = PX_TABS.find(x => x[0] === k), seen = pxpSeenAll();
  const has = test => { try { return pxDays(p, test).has(t); } catch { return false; } };
  const vis = id => { const el = document.getElementById(id); return !!el && (el.tagName === 'DIALOG' ? el.open : !el.hidden && el.getClientRects().length > 0); };
  const base = { k, ic: nm?.[2] || '•', name: nm?.[1] || k };
  switch (k){
    case 'pts': return { ...base, sub: 'A few cards', secs: 120, done: seen.pts === t, start: () => ptShow(0, true), open: () => vis('ptcard'), close: () => ptClose() };
    case 'gita': return { ...base, sub: 'Your verse cards', secs: 120, done: seen.gita === t, start: async () => { if (!S.gita) await gtLoad(); if (S.gita) gtCardsOpen(false); }, open: () => vis('gtcard'), close: () => gtCardClose() };
    case 'aff': return { ...base, sub: 'Quick · one per area', secs: pxAffSecs('quick'), done: st.aff, start: async () => { S.aff ||= await affLoad().catch(() => null); if (S.aff) affStart('quick'); }, open: () => vis('afs'), close: () => affClose() };
    case 'jap': return { ...base, name: 'Jap · ' + japMantra(p).name, sub: `${st.jt.toLocaleString()} of ${st.jg.toLocaleString()}`, secs: pxJapSecs(st) || japTarget() * japSize() * 3, done: st.jt >= st.jg, start: () => japStart(!!japCur()), open: () => !!S.jm, close: () => japClose() };
    case 'med': return { ...base, name: MEDS[w.med].name, sub: 'Meditation', secs: Number(medOpt('len_' + w.med, MEDS[w.med].def)) * 60, done: has(PX_TEST.med), start: () => medStart(w.med), open: () => vis('mds') || !!document.querySelector('#player:not([hidden])'), close: () => { try { medClose(); } catch {} } };
    case 'yoga': { let secs = 0, name = 'Yoga'; try { secs = yPlanSecs(w.yoga); name = ySession(w.yoga, p)?.name || name; } catch {}
      return { ...base, name, sub: 'Yoga', secs, done: has(PX_TEST.yoga), start: () => yogaStart(w.yoga), open: () => vis('yos'), close: () => yogaClose() }; }
    case 'br': return { ...base, name: BREATHS[w.br].name, sub: 'Breathing', secs: brTotal(w.br), done: has(PX_TEST.br), start: () => { speakUnlock(); startBreath(w.br); }, open: () => vis('brs'), close: () => closeBreath() };
  }
  return null;
}
const pxpSteps = p => { const st = todayStatus(p), w = pxpWhich(p); return pxpKeys().map(k => { try { return pxpStep(k, p, st, w); } catch { return null; } }).filter(Boolean); };

/* ---- the top of Practice → Today: List / Path and the time chips ---- */
function pxpTopHTML(p){
  const look = pxpLook(), m = S.pxpMins;
  const seg = `<div class="pxp-seg" role="group" aria-label="Show today as">${[['list', 'List'], ['path', 'Path']].map(([k, l]) => `<button class="${look === k ? 'on' : ''}" data-act="pxplook" data-k="${k}" aria-pressed="${look === k}">${l}</button>`).join('')}</div>`;
  const chips = `<div class="pxp-chips" role="group" aria-label="How much time do you have?"><span class="mute">I have</span>${[5, 10, 20, 45, 60].map(n => `<button class="pxp-chip${m === n ? ' on' : ''}" data-act="pxpmins" data-n="${n}" aria-pressed="${m === n}">${n < 60 ? n : '1 h'}${n < 60 && m === n ? ' min' : ''}</button>`).join('')}</div>`;
  return `<div class="pxp-top">${seg}${chips}</div>${m ? pxpFitHTML(p, m) : ''}`;
}
/* the not-done steps that fit, in path order; a long one that doesn't fit is skipped for a shorter one after it */
function pxpFit(p, mins){
  const left = pxpSteps(p).filter(s => !s.done), out = []; let sum = 0;
  for (const s of left) if (s.secs && sum + s.secs <= mins * 60 + 60){ out.push(s); sum += s.secs; }
  return { out, sum };
}
function pxpFitHTML(p, mins){
  const { out, sum } = pxpFit(p, mins);
  if (!out.length) return `<div class="pxp-fit"><p class="mute cxsmall">${pxpSteps(p).some(s => !s.done) ? `Nothing left in your path fits in ${mins} minutes. Try a longer time, or shorten a practice in its own settings.` : 'Everything in your path is done today ✓'}</p></div>`;
  return `<div class="pxp-fit">${out.map(s => `<div class="pxp-fitrow"><span>${s.ic} ${esc(s.name)}</span><span class="mute">${pxFmt(s.secs)}</span></div>`).join('')}
    <button class="btn pri pxp-go" data-act="pxsgo" data-keys="${out.map(s => s.k).join(',')}">▶ Start this ${pxFmt(sum).replace('≈ ', '')} set</button></div>`;
}

/* ---- Path ---- */
function pxpPathHTML(p){
  if (S.pxpEdit) return pxpEditHTML();
  const steps = pxpSteps(p), done = steps.filter(s => s.done).length, cur = steps.find(s => !s.done), left = steps.filter(s => !s.done).reduce((a, s) => a + (s.secs || 0), 0);
  if (!steps.length) return `<div class="pxp"><p class="mute">Your path is empty.</p><button class="btn sm" data-act="pxpedit">✎ Choose practices</button></div>`;
  const rows = steps.map((s, i) => `<li class="pxp-step${s.done ? ' done' : ''}${s === cur ? ' cur' : ''}"><button class="pxp-open" data-act="pxpopen" data-k="${s.k}" aria-label="${esc(s.name)}${s.done ? ', done today' : ''}. Start it"><span class="pxp-n" aria-hidden="true">${s.done ? '✓' : i + 1}</span><span class="pxp-t"><b>${s.ic} ${esc(s.name)}</b><span class="mute">${esc(s.sub)}</span></span><span class="pxp-m mute">${s.secs ? pxFmt(s.secs).replace('≈ ', '') : ''}</span></button></li>`).join('');
  const rest = steps.slice(steps.indexOf(cur)).filter(s => !s.done).map(s => s.k).join(',');
  const go = cur ? `<button class="btn pri pxp-go" data-act="pxsgo" data-keys="${rest}">▶ ${done ? 'Continue' : 'Start'}: ${esc(cur.name)} · ${pxFmt(left).replace('≈ ', '')} left</button>` : `<p class="pxp-all">✓ All done today</p>`;
  return `<div class="pxp"><div class="pxp-h"><b>Today · ${done} of ${steps.length} done</b><button class="linkbtn" data-act="pxpedit">✎ Edit path</button></div>
    <div class="pxp-bar" role="progressbar" aria-valuemin="0" aria-valuemax="${steps.length}" aria-valuenow="${done}"><i style="width:${steps.length ? done / steps.length * 100 : 0}%"></i></div>
    <ol class="pxp-list">${rows}</ol>${go}<p class="mute cxsmall">▶ plays them one after another, with 30 seconds between. Tap a step to do just that one.</p></div>`;
}
function pxpEditHTML(){
  const c = pxpCfg();
  return `<div class="pxp"><div class="pxp-h"><b>Edit your path</b><button class="btn sm pri" data-act="pxpedit">Done</button></div>
    <p class="mute cxsmall">Tick what's in it; drag ⠿ to change the order.</p>
    <ul class="pxp-ed">${c.order.map((k, i) => { const t = PX_TABS.find(x => x[0] === k); return `<li><label><input type="checkbox" data-pxpon="${k}" ${c.off.includes(k) ? '' : 'checked'}> ${t[2]} ${esc(t[1])}</label>${gripBtn('pxp', i)}</li>`; }).join('')}</ul></div>`;
}

/* ---- All practices at a glance (classic look; the Modern look already has tiles) ---- */
function pxpAgo(p, k){
  const t = new Date(); t.setHours(0, 0, 0, 0);
  let last = 0;
  if (k === 'pts' || k === 'gita'){ const d = pxpSeenAll()[k]; if (d) last = keyToDate(d).getTime(); }
  else if (PX_TEST[k]) { const e = [...profileHistory(p)].reverse().find(x => PX_TEST[k](String(x.ref)) && (k === 'jap' || pxDone(x))); if (e) last = e.at; }
  else if (k === 'sub'){ const e = [...profileHistory(p)].reverse().find(x => /^(sb|sub):/.test(String(x.ref))); if (e) last = e.at; }
  if (!last) return { txt: 'not yet', old: false };
  const d = new Date(last); d.setHours(0, 0, 0, 0); const n = Math.round((t - d) / 864e5);
  return { txt: n <= 0 ? 'today' : n === 1 ? 'yesterday' : n < 7 ? `${n} days ago` : n < 14 ? '1 week ago' : n < 60 ? `${Math.floor(n / 7)} weeks ago` : 'a while ago', old: n >= 3 && n < 60 };
}
function pxpGridHTML(p){
  const open = store.get(prefKey('pxgrid')) !== '0';
  const tiles = PX_TABS.filter(x => !['every', 'today', 'snd'].includes(x[0])).map(([k, name, ic]) => { const a = pxpAgo(p, k);
    return `<button class="pxg-t${a.old ? ' old' : ''}" data-act="pxtab" data-k="${k}"><span class="pxg-ic" aria-hidden="true">${ic}</span><b>${esc(name)}</b><small>${a.txt}</small></button>`; }).join('');
  return `<details class="pxg" data-pxgrid ${open ? 'open' : ''}><summary><b>All practices at a glance</b> <span class="mute">when you last did each</span></summary><div class="pxg-grid">${tiles}</div><p class="mute cxsmall">Amber: it's been 3 days or more.</p></details>`;
}
document.addEventListener('toggle', e => { if (e.target?.matches?.('[data-pxgrid]')) store.set(prefKey('pxgrid'), e.target.open ? null : '0'); }, true);

/* ---- Session mode ---- */
function pxsBar(){
  let el = document.getElementById('pxsbar');
  if (!el){ el = document.createElement('div'); el.id = 'pxsbar'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); if ('popover' in el) el.popover = 'manual'; document.body.appendChild(el); }
  return el;
}
function pxsShow(on){
  const el = pxsBar(); document.body.classList.toggle('pxs-on', on);
  if (!on){ try { if (el.matches(':popover-open')) el.hidePopover(); } catch {} el.hidden = true; return; }
  el.hidden = false; try { if (el.popover && !el.matches(':popover-open')) el.showPopover(); } catch {}
}
function pxsPaint(){
  const s = S.pxs; if (!s) return pxsShow(false);
  const p = curProfile(), step = k => { try { return pxpStep(k, p); } catch { return null; } }, cur = step(s.keys[s.i]), nx = s.keys[s.i + 1] ? step(s.keys[s.i + 1]) : null;
  const of = `${Math.min(s.i + 1, s.keys.length)} of ${s.keys.length}`;
  let html;
  if (s.phase === 'end') html = `<span class="pxs-t"><b>🙏 Session complete</b><span>${s.keys.length} practice${s.keys.length === 1 ? '' : 's'}</span></span><button class="btn sm" data-act="pxsend">Close</button>`;
  else if (s.phase === 'gap') html = `<span class="pxs-t"><b>✓ ${esc(cur?.name || '')} done</b><span>${nx ? `Next: ${esc(nx.name)} in ${Math.max(0, Math.ceil((s.gapEnd - Date.now()) / 1000))} s` : 'That was the last one'}</span></span>${nx ? '<button class="btn sm pri" data-act="pxsnext">▶ Start now</button>' : ''}<button class="btn sm" data-act="pxsend">${nx ? 'End' : 'Finish'}</button>`;
  else if (s.phase === 'ask') html = `<span class="pxs-t"><b>${esc(cur?.name || '')} stopped early</b><span>${nx ? `Next: ${esc(nx.name)}` : 'It was the last one'}</span></span>${nx ? '<button class="btn sm pri" data-act="pxsnext">Go on ›</button>' : ''}<button class="btn sm" data-act="pxsagain">Again</button><button class="btn sm" data-act="pxsend">End</button>`;
  else html = `<span class="pxs-t"><b>Session · ${of} · ${esc(cur?.name || '')}</b><span>${nx ? `Next: ${esc(nx.name)}` : 'Last one'}</span></span>${s.started ? '' : `<button class="btn sm pri" data-act="pxsagain">▶ Start</button>`}${nx ? '<button class="btn sm" data-act="pxsskip">Skip ›</button>' : ''}<button class="btn sm" data-act="pxsend">End</button>`;
  const el = pxsBar(); el.innerHTML = html; pxsShow(true);
}
async function pxsRun(){
  const s = S.pxs; if (!s) return;
  if (s.i >= s.keys.length){ s.phase = 'end'; pxsPaint(); clearInterval(s.iv); setTimeout(() => { if (S.pxs === s) pxsEnd(); }, 8000); return; }
  const st = pxpStep(s.keys[s.i], curProfile());
  s.phase = 'run'; s.was = false; s.base = st.done; s.ids = pxsIds(st.k); s.started = false; s.t0 = Date.now(); pxsPaint();
  try { await st.start(); s.started = true; } catch {}
  // a start that needed a tap (some phones won't play sound without one) leaves ▶ Start on the bar
  setTimeout(() => { if (S.pxs === s && s.phase === 'run' && !pxpStep(s.keys[s.i], curProfile()).open()) { s.started = false; pxsPaint(); } }, 1500);
  pxsPaint();
}
function pxsTick(){
  const s = S.pxs; if (!s) return;
  if (s.phase === 'gap'){ if (Date.now() >= s.gapEnd) pxsAdvance(); else pxsPaint(); return; }
  if (s.phase !== 'run') return;
  const st = pxpStep(s.keys[s.i], curProfile()), open = st.open(); if (open){ s.was = true; if (!s.started){ s.started = true; pxsPaint(); } }
  // done: the cards were opened and closed; jap reached today's rounds; the others wrote a new history entry marked complete
  const done = st.k === 'pts' || st.k === 'gita' ? s.was && !open : st.k === 'jap' ? st.done && !s.base : pxsNew(st.k, s.ids).some(e => e.done);
  if (done){ s.phase = 'gap'; s.gapEnd = Date.now() + 30000; pxsPaint(); return; }
  if (s.was && !open){ s.phase = 'ask'; pxsPaint(); return; }
  // a dialog opened over the page (the cards): show the bar again so it stays on top of it
  const dlg = document.querySelector('dialog[open]'); if (dlg && dlg !== s.dlg){ s.dlg = dlg; try { const el = pxsBar(); if (el.matches(':popover-open')){ el.hidePopover(); el.showPopover(); } } catch {} }
}
const pxsIds = k => { try { return new Set(profileHistory(curProfile()).filter(e => PX_TEST[k]?.(String(e.ref))).map(e => e.id)); } catch { return new Set(); } };
const pxsNew = (k, ids) => { try { return profileHistory(curProfile()).filter(e => PX_TEST[k]?.(String(e.ref)) && !ids?.has(e.id)); } catch { return []; } };
function pxsCloseCur(){ const s = S.pxs; if (!s) return; try { const st = pxpStep(s.keys[s.i], curProfile()); if (st.open()) st.close(); } catch {} }
function pxsAdvance(){ const s = S.pxs; if (!s) return; pxsCloseCur(); s.i++; s.dlg = null; pxsRun(); }
function pxsEnd(){ const s = S.pxs; if (s) clearInterval(s.iv); S.pxs = null; pxsShow(false); if (S.tab === 'breathe' || document.querySelector('.pxpage')) render(); }
function pxsStart(keys){
  if (S.pxs) clearInterval(S.pxs.iv);
  S.pxs = { keys, i: 0, phase: 'run' }; S.pxs.iv = setInterval(pxsTick, 1000); pxsRun();
}

onAct({
  pxplook: async b => { store.set(prefKey('pxlook'), b.dataset.k === 'path' ? 'path' : null); S.pxpEdit = false; render(); },
  pxpmins: async b => { const n = Number(b.dataset.n); S.pxpMins = S.pxpMins === n ? 0 : n; render(); },
  pxpedit: async () => { S.pxpEdit = !S.pxpEdit; render(); },
  pxpopen: async b => { const st = pxpStep(b.dataset.k, curProfile()); if (st) await st.start(); },
  pxsgo: async b => { const keys = String(b.dataset.keys || '').split(',').filter(k => PXP_ALL.includes(k)); if (!keys.length) return; S.pxpMins = 0; speakUnlock(); pxsStart(keys); },
  pxsnext: async () => pxsAdvance(),
  pxsskip: async () => pxsAdvance(),
  pxsagain: async () => { const s = S.pxs; if (!s) return; pxsCloseCur(); pxsRun(); },
  pxsend: async () => { pxsCloseCur(); pxsEnd(); },
});
onChange(async e => { const k = e.target.dataset?.pxpon; if (!k) return false; const c = pxpCfg(); c.off = c.off.filter(x => x !== k); if (!e.target.checked) c.off.push(k); pxpSaveCfg(c); render(); return true; });

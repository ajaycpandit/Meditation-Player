/* =================== SHARING THE CATALOG, WHAT'S NEW, AND THE FAMILY CIRCLE ===================
   1 · Share a section: Catalog → a section's ⤴ → a link holding the names, numbers, notes and tags (Drive links only if
       ticked, since the other person may not have access). Made on the phone, in the link itself: no server.
       Format: <app>#catimp=<base64url of deflate-raw JSON> (plain JSON base64url when the browser can't compress).
   2 · Opening that link: the app keeps it (even through signing in), then shows what's in the section, which
       meditations match a file in your library (linked for you) and which need your own file; "Add to my catalog".
       A section with the same name gets only the meditations it lacks.
   3 · Same shared folder: meditations and sections record who added them and when (at, by). Each profile has a
       "seen up to" time in the shared file (catSeen); newer ones added by someone else show "New". A bar on the
       catalog counts them and offers "Show only what I'm missing" (no link and no file on this device) and "Mark all seen".
   4 · Family circle (Today tab, when the folder has 2 or more profiles): sittings this week (since Monday) and streaks
       per person, a shared weekly goal (cfg.circle.goal), ❤ Cheer (cfg.cheers: shown to them next time they open the
       app, once per person per day) and Invite (a message with the family link, sent from your phone).
       Only counts are shown; nothing from journals or affirmations. "Leave the circle" hides you (profile.circle.off). */

/* ---------- 1 · share a section ---------- */
const b64u = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
async function shPack(obj){
  const raw = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function'){ try { const buf = await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer(); return 'z' + b64u(new Uint8Array(buf)); } catch {} }
  let s = ''; for (let i = 0; i < raw.length; i += 8192) s += String.fromCharCode(...raw.subarray(i, i + 8192)); return 'j' + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
async function shUnpack(s){
  const kind = s[0], bytes = unb64u(s.slice(1));
  const raw = kind === 'z' ? new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : bytes;
  return JSON.parse(new TextDecoder().decode(raw));
}
function shDlg(html){
  let d = document.getElementById('shdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'shdlg'; d.className = 'shdlg'; document.body.append(d); }
  let box = d.querySelector('.shwrap'); if (!box){ box = document.createElement('div'); box.className = 'shwrap'; d.prepend(box); }
  box.innerHTML = html; if (!d.open) try { d.showModal(); } catch { d.setAttribute('open', ''); }
  return d;
}
const shClose = () => { const d = document.getElementById('shdlg'); if (d?.open) d.close(); };
function shShareHTML(sec){
  return `<h2>Share "${esc(sec.title)}"</h2><p class="mute">${sec.items.length} meditation${sec.items.length === 1 ? '' : 's'}. The other person opens the link in this app and adds it to their own catalog.</p>
    <label class="sbcb"><input type="checkbox" id="shnotes" checked><span>Notes and when / where icons</span></label>
    <label class="sbcb"><input type="checkbox" id="shlinks"><span>Drive and YouTube links<span class="mute">Off: they may not have access to your files; each person links their own. YouTube links work for anyone.</span></span></label>
    <div class="row shbtns"><button class="btn" data-act="shclose">Cancel</button><button class="btn" data-act="shcopy" data-sec="${sec.id}">Copy link</button>${navigator.share ? `<button class="btn pri" data-act="shsend" data-sec="${sec.id}">Share…</button>` : ''}</div>`;
}
async function shLink(secId){
  const sec = S.cfg.catalog.sections.find(s => s.id === secId); if (!sec) throw new Error('that section is gone');
  const notes = document.getElementById('shnotes')?.checked !== false, links = !!document.getElementById('shlinks')?.checked;
  const keepLink = l => { if (!links || !l) return null; const r = resolveLink(l); if (r?.kind === 'url') return { url: r.url || l.url }; if (r?.kind === 'item') return r.item.type === 'youtube' ? { url: 'https://youtu.be/' + r.item.id } : { url: 'https://drive.google.com/file/d/' + r.item.id + '/view' }; return l.url ? { url: l.url } : null; };
  const data = { v: 1, from: curProfile()?.name || '', at: Date.now(), sec: { title: sec.title, tag: sec.tag || '', items: sec.items.filter(ci => !ci.folder).map(ci => ({ p: ci.part || '', t: ci.title, ...(notes ? { n: ci.note || '', w: ci.when, h: ci.where, o: ci.pose || [] } : {}), ...(keepLink(ci.link) ? { l: keepLink(ci.link).url } : {}) })) } };
  return location.origin + location.pathname + '#catimp=' + await shPack(data);
}

/* ---------- 2 · opening a share link ---------- */
function shGrab(){   // runs before app.js reads the hash, and keeps the share through signing in; again when the link opens in an app that's already open
  const m = location.hash.match(/catimp=([\w-]+)/); if (!m) return;
  try { localStorage.setItem('fp_catimp', m[1]); } catch {}
  history.replaceState(null, '', location.pathname + location.search + location.hash.replace(/[#&]?catimp=[\w-]+/, '').replace(/^#?$/, ''));
}
shGrab(); window.addEventListener('hashchange', shGrab);
async function shCheck(){
  let code = null; try { code = localStorage.getItem('fp_catimp'); } catch {}
  if (!code || S.shBusy || !S.cfg?.catalog || !curProfile() || document.querySelector('dialog[open]')) return;
  S.shBusy = true;
  try { const d = await shUnpack(code); if (!d?.sec?.items) throw new Error('not a catalog share'); S.shImp = d; shDlg(shImportHTML(d)); }
  catch (e){ toast('That share link couldn\'t be read: ' + e.message, 5000); try { localStorage.removeItem('fp_catimp'); } catch {} }
  finally { S.shBusy = false; }
}
setInterval(shCheck, 1500);
/* which shared meditations already have a file in your library (by name), like Auto-link */
function shMatches(d){
  const secs = [{ id: 'x', title: d.sec.title, tag: d.sec.tag, items: d.sec.items.map(x => ({ ...newCI(x.p, x.t), link: x.l ? parseLinkInput(x.l, S.cfg).link || null : null })) }];
  try { autoLinkCatalog({ items: S.cfg.items, catalog: { sections: secs } }); } catch {}
  return secs[0].items;
}
function shImportHTML(d){
  const cis = shMatches(d), mine = S.cfg.catalog.sections.find(s => s.title.trim().toLowerCase() === d.sec.title.trim().toLowerCase());
  const have = new Set((mine?.items || []).map(c => c.title.trim().toLowerCase()));
  const rows = cis.map(ci => { const dup = have.has(ci.title.trim().toLowerCase()), r = ci.link ? resolveLink(ci.link) : null;
    return `<li><span class="shp">${esc(ci.part || '•')}</span><span class="sht">${esc(ci.title)}</span>${dup ? '<span class="shb ok">Already in yours</span>' : r?.kind === 'item' && !r.item.virtual ? `<span class="shb ok">Found: ${esc(numLabel(r.item.num))}</span>` : ci.link ? '<span class="shb ok">Link included</span>' : '<span class="shb need">Link your file</span>'}</li>`; }).join('');
  const n = cis.filter(ci => !have.has(ci.title.trim().toLowerCase())).length;
  return `<p class="mute">${d.from ? `From ${esc(d.from)} · ` : ''}${d.sec.items.length} meditation${d.sec.items.length === 1 ? '' : 's'}</p><h2>${esc(d.sec.title)}</h2>
    ${mine ? `<p class="mute cxsmall">You already have a section with this name: only the ${n} it doesn't have will be added to it.</p>` : ''}
    <ol class="shlist">${rows}</ol>
    <div class="row shbtns"><button class="btn" data-act="shlater">Not now</button><button class="btn" data-act="shdrop">Don't add</button><button class="btn pri" data-act="shadd" ${n ? '' : 'disabled'}>Add ${n} to my catalog</button></div>`;
}

/* ---------- 3 · what's new (same folder) ---------- */
const shSeen = (pr = curProfile()) => pr?.catSeen ?? null;
const shIsNew = ci => { const pr = curProfile(), seen = shSeen(pr); return !!(pr && seen != null && ci.at && ci.at > seen && ci.by && ci.by !== pr.id); };
const shMissing = ci => !ci.folder && (() => { const r = ciMain(ci); return !r || r.kind === 'missing'; })();
const shWho = id => S.cfg?.profiles.find(x => x.id === id)?.name || 'someone';
function shNewBadge(ci){ return shIsNew(ci) ? `<span class="cinew" title="Added by ${esc(shWho(ci.by))}, ${esc(relDay(new Date(ci.at).toISOString()))}">New · ${esc(shWho(ci.by))}</span>` : ''; }
function shBar(){
  const pr = curProfile(); if (!pr || !S.cfg?.catalog) return '';
  if (shSeen(pr) == null && !S.shSeenInit){ S.shSeenInit = true; saveCfg(cfg => { const x = curProfile(cfg); if (x && x.catSeen == null) x.catSeen = Date.now(); }, { quiet: true }); return ''; }
  const all = S.cfg.catalog.sections.flatMap(s => s.items), nw = all.filter(shIsNew).length, miss = all.filter(shMissing).length;
  if (!nw && !S.catMissing) return '';   // "what I'm missing" is also in the ⋯ menu, so the bar only comes up for news or while filtering
  return `<div class="card shbar"><span>${nw ? `<b>${nw} new</b> since your last visit` : 'Nothing new'}${miss ? ` · ${miss} without a file for you` : ''}</span><span class="row">
    ${miss || S.catMissing ? `<button class="btn sm ${S.catMissing ? 'pri' : ''}" data-act="shmissing" aria-pressed="${!!S.catMissing}">${S.catMissing ? 'Show everything' : `Show only what I'm missing (${miss})`}</button>` : ''}
    ${nw ? '<button class="btn sm" data-act="shseen">Mark all seen</button>' : ''}</span></div>`;
}
/* stamp who added something and when, for "New" (called where meditations and sections are created) */
const shStamp = o => Object.assign(o, { at: Date.now(), by: S.profileId || null });

/* ---------- 4 · family circle ---------- */
const shWeekStart = () => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); };
function shHist(pr){ return pr.id === S.profileId ? profileHistory(pr) : (pr.history || []); }
const shCounts = e => sessionCounts(e) || ((/^(aff|breath|jap|yoga|med):/.test(String(e.ref))) && (e.done || e.heard >= 60 || e.count > 0));
function shStats(pr){
  const h = shHist(pr).filter(shCounts), w0 = shWeekStart(), days = new Set(h.map(e => localKey(new Date(e.at))));
  const week = h.filter(e => new Date(e.at).getTime() >= w0).length;
  let sk = 0; const d = new Date(); if (!days.has(localKey(d))) d.setDate(d.getDate() - 1); while (days.has(localKey(d))){ sk++; d.setDate(d.getDate() - 1); }
  return { week, streak: sk, today: days.has(localKey(new Date())) };
}
const shInit = n => n.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
function shCircleCard(p){
  const all = S.cfg?.profiles || []; if (all.length < 2) return '';
  const me = curProfile(), out = !!me?.circle?.off, members = all.filter(x => !x.circle?.off);
  if (out) return `<section class="card shcircle"><h2>Family circle</h2><p class="mute">You've left the family circle, so others don't see your practice.</p><button class="btn sm" data-act="shjoin">Join again</button></section>`;
  const goal = Number(S.cfg.circle?.goal) || members.length * 7, st = members.map(x => ({ x, s: shStats(x) })), done = st.reduce((a, y) => a + y.s.week, 0);
  const today = localKey(new Date()), cheers = (S.cfg.cheers || []);
  const sent = to => cheers.some(c => c.from === S.profileId && c.to === to && localKey(new Date(c.at)) === today);
  const got = cheers.filter(c => c.to === S.profileId && c.at >= shWeekStart()).map(c => shWho(c.from));
  const rows = st.map(({ x, s }) => { const self = x.id === S.profileId;
    const line = `${s.streak > 1 ? `${s.streak}-day streak · ` : ''}${s.week ? `${s.week} sitting${s.week === 1 ? '' : 's'} this week` : 'not yet this week'}${s.today ? ' · practised today' : ''}`;
    const btn = self ? '<span class="mute cxsmall">you</span>' : s.week || s.today ? `<button class="btn sm" data-act="shcheer" data-to="${x.id}" ${sent(x.id) ? 'disabled' : ''}>${sent(x.id) ? '❤ Cheered' : '❤ Cheer'}</button>` : `<button class="btn sm" data-act="shinvite" data-to="${x.id}">Invite</button>`;
    return `<li><span class="shav" aria-hidden="true">${esc(shInit(x.name))}</span><span class="shm"><b>${esc(x.name)}</b><span class="mute">${line}</span></span>${btn}</li>`; }).join('');
  return `<section class="card shcircle" aria-label="Family circle"><h2>Family this week</h2>
    <div class="shgoal"><div class="shgbar"><i style="width:${Math.min(100, Math.round(done / goal * 100))}%"></i></div><span class="mute">${done} of ${goal} sittings · shared goal <button class="linkbtn" data-act="shgoal">change</button></span></div>
    ${got.length ? `<p class="shgot">❤ Cheers this week from ${esc([...new Set(got)].join(', '))}</p>` : ''}
    <ul class="shmembers">${rows}</ul>
    <p class="mute cxsmall">Only counts are shown: no journal, affirmations or details. <button class="linkbtn" data-act="shinvite" data-to="">Invite someone</button> · <button class="linkbtn" data-act="shleave">Leave the circle</button></p></section>`;
}
/* a cheer waiting for you: shown once, next time you open the app */
function shCheerCheck(){
  const pr = curProfile(); if (!pr || !S.cfg) return;
  const seen = pr.cheerSeen || 0, mine = (S.cfg.cheers || []).filter(c => c.to === pr.id && c.at > seen);
  if (!mine.length || S.shCheerShown === seen) return; S.shCheerShown = seen;
  const who = [...new Set(mine.map(c => shWho(c.from)))];
  toast(`❤ ${who.join(' and ')} cheered you on${mine.length > 1 ? ` (${mine.length})` : ''}`, 6000);
  saveCfg(cfg => { const x = curProfile(cfg); if (x) x.cheerSeen = Date.now(); }, { quiet: true });
}
setInterval(() => { if (!document.hidden) shCheerCheck(); }, 4000);
/* Invite: writes a short "join me" message and hands it to your phone's share sheet (WhatsApp, Messages…). The app sends nothing itself.
   Practice and time are tap choices; the message below them is exactly what goes out, and you can edit it. */
function shInvWhat(){
  const p = curProfile(), t = localKey(new Date()), out = [];
  try { for (const x of plansFor(p, t)) out.push(x.pl.name); } catch {}
  try { if (typeof pxpSteps === 'function') for (const st of pxpSteps(p)) out.push(st.k === 'jap' ? `jap (${japMantra(p).name})` : st.name); } catch {}
  try { for (const e of [...profileHistory(p)].reverse()) { if (/^(breath|aff|jap):/.test(String(e.ref))) continue; if (e.title) out.push(e.title); if (out.length > 14) break; } } catch {}
  const seen = new Set(); return out.filter(x => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase())).slice(0, 7);
}
const SH_WHEN = [['now', 'Now'], ['30', 'In 30 min'], ['19:00', '7:00 PM'], ['t06:00', 'Tomorrow 6 AM'], ['pick', 'Pick a time']];
function shInvText(v){
  const what = v.what || 'a meditation', link = location.origin + location.pathname + '#folder=' + S.folderId, T = hm => new Date(`2000-01-01T${hm}`).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  let when;
  if (v.when === 'now') when = 'now';
  else if (v.when === '30') when = 'in 30 minutes';
  else if (v.when.startsWith('t')) when = `tomorrow at ${T(v.when.slice(1))}`;
  else { const hm = v.when === 'pick' ? (v.pick || '19:00') : v.when, [h, m] = hm.split(':').map(Number), now = new Date(); when = `at ${T(hm)} ${h * 60 + m <= now.getHours() * 60 + now.getMinutes() ? 'tomorrow' : 'today'}`; }
  return `${v.name ? v.name + ', j' : 'J'}oin me for ${what} ${when} 🙏\nOpen the Meditation Player here: ${link}`;
}
function shInviteHTML(to){
  const who = to ? shWho(to) : '', picks = shInvWhat(), h = new Date().getHours();
  const v = S.shInv = { to, name: who, what: picks[0] || '', when: h < 18 ? '19:00' : h < 21 ? 'now' : 't06:00', pick: '', edited: false };
  return `<h2>Invite ${who ? esc(who) + ' ' : 'someone '}to practise with you</h2>
    <p class="mute cxsmall">This writes a short message asking them to join you, and opens your phone's share options (WhatsApp, Messages…) so you send it yourself. The app doesn't send anything or set a reminder for them.</p>
    <div class="shf"><span class="shl">Practice</span><div class="shchips" role="group" aria-label="Practice">${picks.map(t => `<button class="shchip${t === v.what ? ' on' : ''}" data-act="shinvwhat" data-v="${esc(t)}">${esc(t)}</button>`).join('')}<button class="shchip" data-act="shinvwhat" data-v="">Something else…</button></div>
      <input id="shwhat" class="shin" placeholder="Type a practice" value="" hidden></div>
    <div class="shf"><span class="shl">When</span><div class="shchips" role="group" aria-label="When">${SH_WHEN.map(([k, l]) => `<button class="shchip${k === v.when ? ' on' : ''}" data-act="shinvwhen" data-v="${k}">${l}</button>`).join('')}</div>
      <input id="shwhen" class="shin" type="time" value="19:00" hidden></div>
    <label class="shf"><span class="shl">Message <span class="mute">(you can change it)</span></span><textarea id="shmsg" class="shin" rows="4">${esc(shInvText(v))}</textarea></label>
    <div class="row shbtns"><button class="btn" data-act="shclose">Cancel</button><button class="btn pri" data-act="shinvsend">${navigator.share ? 'Share…' : 'Copy message'}</button></div>`;
}
/* redraw the chips' on-state and, unless you've typed in the message yourself, the message */
function shInvSync(){
  const v = S.shInv, d = document.getElementById('shdlg'); if (!v || !d) return;
  d.querySelectorAll('[data-act="shinvwhat"]').forEach(b => b.classList.toggle('on', v.other ? b.dataset.v === '' : b.dataset.v === v.what));
  d.querySelectorAll('[data-act="shinvwhen"]').forEach(b => b.classList.toggle('on', b.dataset.v === v.when));
  d.querySelector('#shwhat').hidden = !v.other; d.querySelector('#shwhen').hidden = v.when !== 'pick';
  if (!v.edited) d.querySelector('#shmsg').value = shInvText(v);
}
document.addEventListener('input', e => { const v = S.shInv; if (!v) return;
  if (e.target.id === 'shmsg') v.edited = true;
  else if (e.target.id === 'shwhat'){ v.what = e.target.value.trim(); shInvSync(); }
  else if (e.target.id === 'shwhen'){ v.pick = e.target.value; shInvSync(); } });
async function shOut(text, title){
  if (navigator.share){ try { await navigator.share({ title, text }); return true; } catch (e){ if (e.name === 'AbortError') return false; } }
  try { await navigator.clipboard.writeText(text); toast('Copied'); return true; } catch { prompt('Copy this:', text); return true; }
}

onAct({
  secshare: async b => { const sec = S.cfg.catalog.sections.find(s => s.id === b.dataset.sec); if (sec) shDlg(shShareHTML(sec)); },
  shclose: async () => shClose(),
  shcopy: async b => { try { const l = await shLink(b.dataset.sec); await navigator.clipboard.writeText(l).then(() => toast('Share link copied'), () => prompt('Copy this link:', l)); shClose(); } catch (e){ toast('Couldn\'t make the link: ' + e.message, 5000); } },
  shsend: async b => { try { const sec = S.cfg.catalog.sections.find(s => s.id === b.dataset.sec), l = await shLink(b.dataset.sec);
    if (await shOut(`${sec.title}: ${sec.items.length} meditations for the Meditation Player. Open to add them to your catalog:\n${l}`, sec.title)) shClose(); } catch (e){ toast('Couldn\'t share: ' + e.message, 5000); } },
  shlater: async () => { shClose(); S.shLaterAt = Date.now(); try { S.shPaused = localStorage.getItem('fp_catimp'); localStorage.removeItem('fp_catimp'); } catch {} toast('Open the link again any time to add it'); },
  shdrop: async () => { try { localStorage.removeItem('fp_catimp'); } catch {} shClose(); },
  shadd: async () => {
    const d = S.shImp; if (!d) return; const cis = shMatches(d).map((ci, i) => { const x = d.sec.items[i]; return shStamp({ ...ci, note: x.n || '', when: x.w || [], where: x.h || [], pose: x.o || [] }); });
    let added = 0;
    const ok = await saveCfg(cfg => {
      let sec = cfg.catalog.sections.find(s => s.title.trim().toLowerCase() === d.sec.title.trim().toLowerCase());
      if (!sec){ sec = shStamp({ id: uid(), title: d.sec.title, tag: d.sec.tag || '', items: [] }); cfg.catalog.sections.push(sec); }
      const have = new Set(sec.items.map(c => c.title.trim().toLowerCase()));
      for (const ci of cis) if (!have.has(ci.title.trim().toLowerCase())){ sec.items.push(ci); added++; }
    });
    try { localStorage.removeItem('fp_catimp'); } catch {} shClose();
    if (ok){ const need = cis.filter(ci => !ci.link).length; toast(`Added ${added} to "${d.sec.title}"${need ? ` · ${need} need your file: open Edit catalog to link them` : ''}`, 6000); render(); }
  },
  shmissing: async () => { S.menuOpen = false; S.catMissing = !S.catMissing; render(); },
  shseen: async () => { await saveCfg(cfg => { const x = curProfile(cfg); if (x) x.catSeen = Date.now(); }, { quiet: true }); render(); },
  shcheer: async b => { const to = b.dataset.to; b.disabled = true;
    const ok = await saveCfg(cfg => { (cfg.cheers ||= []).push({ id: uid(), to, from: S.profileId, at: Date.now() }); cfg.cheers = cfg.cheers.slice(-200); }, { quiet: true });
    if (ok){ toast(`❤ Sent. ${shWho(to)} will see it next time they open the app`); render(); } else b.disabled = false; },
  shinvite: async b => shDlg(shInviteHTML(b.dataset.to)),
  shinvwhat: async b => { const v = S.shInv; if (!v) return; v.other = b.dataset.v === ''; if (v.other){ v.what = document.getElementById('shwhat').value.trim(); shInvSync(); document.getElementById('shwhat').focus(); } else { v.what = b.dataset.v; shInvSync(); } },
  shinvwhen: async b => { const v = S.shInv; if (!v) return; v.when = b.dataset.v; if (v.when === 'pick') v.pick = document.getElementById('shwhen').value; shInvSync(); if (v.when === 'pick') document.getElementById('shwhen').focus(); },
  shinvsend: async () => { const msg = document.getElementById('shmsg')?.value.trim(); if (!msg) return toast('The message is empty');
    if (await shOut(msg, 'Practise together')) shClose(); },
  shgoal: async () => { const cur = Number(S.cfg.circle?.goal) || 0, v = prompt('Sittings for the whole family this week', cur || ''); if (v == null) return; const n = Math.max(1, Math.min(500, parseInt(v, 10) || 0)); if (!n) return;
    await saveCfg(cfg => { cfg.circle = { ...(cfg.circle || {}), goal: n, by: S.profileId }; }); render(); },
  shleave: async () => { if (!confirm('Leave the family circle? Others will no longer see your practice counts.')) return; await saveCfg(cfg => { const x = curProfile(cfg); if (x) x.circle = { ...(x.circle || {}), off: true }; }); render(); },
  shjoin: async () => { await saveCfg(cfg => { const x = curProfile(cfg); if (x) x.circle = { ...(x.circle || {}), off: false }; }); render(); },
});

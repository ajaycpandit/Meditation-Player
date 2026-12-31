/* ---------- events ---------- */
document.addEventListener('click', e => {
  if (S.rowMenu != null && !e.target.closest('.rowmenu .menu') && e.target.closest('[data-act=rowmenu]')?.dataset.n !== S.rowMenu){ S.rowMenu = null; document.querySelector('.rowmenu .menu')?.remove(); }
  else if (S.rowMenu != null && e.target.closest('.rowmenu .menu [data-act]')){ S.rowMenu = null; setTimeout(() => document.querySelector('.rowmenu .menu')?.remove()); }
  if (S.menuOpen && !e.target.closest('.menuwrap')){ S.menuOpen = false; document.querySelector('.menu')?.remove(); document.querySelector('[data-act=catmenu]')?.setAttribute('aria-expanded', 'false'); }
}, true);
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  const a = b.dataset.act, n = isDevNum(b.dataset.n || '') ? b.dataset.n.toUpperCase() : Number(b.dataset.n), i = Number(b.dataset.i), p = curProfile();
  if (ACTS[a]) return ACTS[a](b, { e, a, n, i, p });   // handled by the feature's own file (onAct)
  switch (a){
    case 'signin':
      requestToken('').then(afterSignIn).catch(err => toast(err.message, 4500)); break;
    case 'reauth':
      requestToken('').then(() => {
        const it = curItem();
        if (it?.type === 'drive' && !S.fromCopy && !$('#vid').hidden && (S.resumeAt || $('#vid').error)){ showDiag(''); resumeStream(it, S.resumeAt || $('#vid').currentTime); }
      }).catch(err => toast(err.message, 4500)); break;
    case 'usedrive': case 'alwaysdrive': {
      const it = curItem(); if (it?.type !== 'drive') return;
      (S.chosenViewer ||= new Set()).add(it.id); showDiag('');
      if (a === 'alwaysdrive'){ const ref = refOf(it); saveCfg(cfg => { const x = cfg.items.find(i => refOf(i) === ref); if (x) x.preferViewer = true; }); it.preferViewer = true; }
      playDriveViewer(it); break;
    }
    case 'undrive': {
      const it = curItem(); if (!it) return;
      S.chosenViewer?.delete(it.id); S.viewOnly.delete(it.id); delete it.preferViewer;
      const ref = refOf(it);
      await saveCfg(cfg => { const x = cfg.items.find(i => refOf(i) === ref); if (x) delete x.preferViewer; });
      const fresh = itemByRef(ref) || it; S.queue[S.qi] = fresh; playCurrent(); break;
    }
    case 'setfolder': {
      const id = parseFolderId($('#folderin').value);
      if (!id) return toast('Paste the folder\'s link from Google Drive');
      store.set('fp_folder', id); afterSignIn(); break;
    }
    case 'retry': afterSignIn(); break;
    case 'changefolder':
      if (S.cfg && !confirm('Switch to a different Drive folder?')) return;
      stopPlayer(true); store.set('fp_folder', null); S.cfg = null; showGate('folder'); break;
    case 'pickprofile': pickProfile(b.dataset.id); break;
    case 'createprofile': {
      const name = $('#newprof').value.trim(); if (!name) return toast('Type a name first');
      const id = uid();
      if (await saveCfg(cfg => { cfg.profiles.push({ id, name, playlists: [], schedule: {}, dated: {}, history: [] }); })) pickProfile(id);
      break;
    }
    case 'switchprofile': stopPlayer(true); showGate('profile'); break;
    case 'renameprofile': {
      const name = prompt('Rename profile', p.name); if (!name?.trim()) return;
      saveCfg(cfg => { const x = curProfile(cfg); if (x) x.name = name.trim(); }); break;
    }
    case 'deleteprofile':
      if (!confirm(`Delete profile "${p.name}" and all its playlists?`)) return;
      if (await saveCfg(cfg => { cfg.profiles = cfg.profiles.filter(x => x.id !== S.profileId); })){ S.profileId = null; showGate('profile'); }
      break;
    case 'ntab': { const nav = navStyle(), t = b.dataset.tab; S.drill = null; if (S.ntab === t && !navSubs(nav, t)){ scrollTo(0, 0); break; } S.ntab = t; setView(navHome(nav, t)); render(); scrollTo(0, 0); break; }
    case 'nsub': { setView(b.dataset.k); (S.nlast ||= {})[navStyle() + S.ntab] = b.dataset.k; render(); scrollTo(0, 0); break; }
    case 'ndrill': { S.drillFrom = S.ntab; S.drill = S.ntab === 'explore' ? 'Explore' : 'Practice'; setView(b.dataset.k); render(); scrollTo(0, 0); break; }
    case 'ndrillback': { S.drill = null; setView(navHome(navStyle(), S.ntab)); render(); scrollTo(0, 0); break; }
    case 'startsheet': { const sh = $('#startsheet'); $('#startsheetbody').innerHTML = startSheetHTML(p); sh.hidden = false; requestAnimationFrame(() => sh.classList.add('open')); break; }
    case 'sheetclose': closeStartSheet(); break;
    case 'sheetcontinue': { closeStartSheet(); const c = continueEntry(); if (c) startQueue([c.it], c.it.title, { solo: true }); break; }
    case 'affstartq': closeStartSheet(); S.aff ||= await affLoad().catch(() => null); if (S.aff) affStart('quick'); else { S.tab = 'breathe'; S.psub = 'aff'; render(); } break;
    case 'japgo': closeStartSheet(); japStart(!!japCur()); break;
    case 'gojournal': S.drill = null; S.ntab = null; setView('journal'); S.jDate = null; render(); scrollTo(0, 0); break;
    case 'simpleexit': S.tab = 'settings'; store.set(prefKey('nav'), null); render(); toast('Back to the Classic layout. Pick another under Appearance → Navigation.', 4500); break;
    case 'simplelisten': store.set(prefKey('nav'), null); S.tab = 'play'; render(); break;
    case 'setnav': { const k = b.dataset.k; S.navBooted = true; store.set(prefKey('nav'), k === 'classic' ? null : k); S.ntab = null; S.drill = null; if (k === 'classic') S.tab = 'settings'; else if (k !== 'simple'){ S.ntab = 'me'; setView('settings'); if (!navSubs(k, 'me')?.some(x => x[0] === 'settings')) S.ntab = null; } render(); toast(k === 'classic' ? 'Classic navigation' : k === 'simple' ? 'Simple: one screen of big buttons. Tap "Change how the app looks" at the bottom to switch back.' : NAVS[k].name + ' navigation', 4000); break; }
    case 'tab': S.psub = null; S.tab = b.dataset.tab === 'me' ? (store.get('fp_metab') || 'history') : b.dataset.tab; S.editing = null; if (['history', 'journal', 'settings'].includes(S.tab)) store.set('fp_metab', S.tab); render(); scrollTo(0, 0); break;
    /* catalog */
    /* right now */
    /* programs */
    /* reflection */
    /* history */
    /* calendar */
    case 'autonext': { const it = curItem(); if (!it?.dur) return; startAutoNext(it); break; }
    case 'autonextcancel': clearAutoNext(); if (curItem()) renderDriveNote(curItem()); break;
    case 'quickplay': {
      S.quick = $('#quick').value;
      const { nums, bad } = parseNumbers(S.quick);
      if (bad.length) toast(`Ignored: ${bad.join(' ')}`);
      if (!nums.length) return toast('Type some numbers first');
      playQueue(nums, 'Quick play'); break;
    }
    case 'playpl': closeStartSheet(); {
      const pl = p.playlists.find(x => x.id === b.dataset.id);
      if (!pl?.items.length) return toast('That playlist is empty');
      playQueue(pl.items, pl.name, { pl: pl.id }); break;
    }
    case 'playone': playQueue([n], ''); break;
    case 'enqueue': {
      const it = itemByNum(n);
      if (!S.queue.length) playQueue([n], 'Queue', { via: 'add' });
      else { S.queue.push(it); renderPlayer(); qSave(); toast(`#${n} added to queue`); }
      break;
    }
    case 'renumber': {
      const it = itemByNum(n);
      if (it?.type === 'local'){   // device file: D-numbers, kept on this device
        const ans = prompt(`New number for "${it.title}" (now ${it.num}). Type a number — e.g. 1 makes it D1:`, String(it.dn));
        if (ans == null || !ans.trim()) return;
        const to = Number(ans.trim().replace(/^d/i, ''));
        if (!Number.isInteger(to) || to < 1 || to > 9999) return toast('Use a whole number from 1 to 9999');
        if (to === it.dn) return;
        const from = it.num, toL = 'D' + to, other = S.dev.find(d => d.dn === to);
        if (other && !confirm(`${toL} is already "${other.title}".\n\nSwap them? "${it.title}" becomes ${toL} and "${other.title}" becomes ${from}. Playlists are updated to match.`)) return;
        const map = x => x === from ? toL : (other && x === toL) ? from : x;
        if (S.cfg.profiles.some(pr => pr.playlists.some(pl => pl.items.some(x => map(x) !== x)))){
          const ok = await saveCfg(cfg => cfg.profiles.forEach(pr => pr.playlists.forEach(pl => { pl.items = pl.items.map(map); })));
          if (!ok) return;   // couldn't update playlists (offline?) — nothing changed
        }
        const old = it.dn; it.dn = to; it.num = toL;
        if (other){ other.dn = old; other.num = from; }
        store.set('fp_devmax', String(Math.max(Number(store.get('fp_devmax') || 0), to)));
        await saveDev(); render(); renderPlayer();
        toast(other ? `Swapped: "${it.title}" is ${toL}, "${other.title}" is ${from}` : `"${it.title}" is now ${toL}`, 3500);
        break;
      }
      const ans = prompt(`New number for "${it.title}" (currently #${n})`, n);
      if (ans == null || !ans.trim()) return;
      const to = Number(ans.trim());
      if (!Number.isInteger(to) || to < 1 || to > 99999) return toast('Use a whole number from 1 to 99999');
      if (to === n) return;
      const other = itemByNum(to);
      if (other && !confirm(`#${to} is already "${other.title}".\n\nSwap them? "${it.title}" becomes #${to} and "${other.title}" becomes #${n}. Playlists are updated to match.`)) return;
      const key = { type: it.type, id: it.id };
      const ok = await saveCfg(cfg => {
        // Re-find by identity in the freshest config, in case numbers moved since we looked.
        const cur = cfg.items.find(q => q.type === key.type && q.id === key.id);
        if (!cur) throw new Error('that file is no longer in the library');
        return renumberItem(cfg, cur.num, to);
      });
      if (ok){
        S.queue = S.queue.map(q => S.cfg.items.find(i => i.type === q.type && i.id === q.id) || q);
        renderPlayer();
        toast(other ? `Swapped: "${it.title}" is #${to}, "${other.title}" is #${n}` : `"${it.title}" is now #${to}`, 3500);
      }
      break;
    }
    case 'rename': {
      const it = itemByNum(n); const t = prompt(`Rename ${numLabel(n)}`, it.title); if (!t?.trim()) return;
      if (it.type === 'local'){ it.title = t.trim(); await saveDev(); render(); break; }
      saveCfg(cfg => { const x = cfg.items.find(q => q.num === n); if (x) x.title = t.trim(); }); break;
    }
    case 'remove': {
      const it = itemByNum(n);
      if (it?.type === 'local'){
        if (!confirm(`Remove ${n} "${it.title}" from this device? Its saved copy is deleted. Its number won't be reused.`)) return;
        await idbDel('files', it.id).catch(() => {}); S.localIds.delete(it.id);
        S.dev = S.dev.filter(d => d.id !== it.id); await saveDev();
        saveCfg(cfg => cfg.profiles.forEach(pr => pr.playlists.forEach(pl => { pl.items = pl.items.filter(x => x !== n); })), { quiet: true });
        render(); break;
      }
      const lk = it?.type === 'drive' && it.linked;   // added from a link (your list), not from the Drive folder
      if (!confirm(lk ? `Remove #${n} "${it.title}"? It's taken out of every playlist and off the Play page. The file stays in Google Drive — this only removes it from the app. The number won't be reused.`
        : `Remove #${n} from the library? It will also be taken out of every playlist${it?.type === 'youtube' ? ' and off the Play page' : ''}. The number won't be reused.${it?.type === 'local' && it.deviceId === DEVICE_ID ? ' The copy saved on this device is deleted too.' : ''}`)) return;
      const ok = await saveCfg(cfg => {
        cfg.items = cfg.items.filter(q => q.num !== n);
        if ((lk || it?.type === 'youtube') && cfg.catalog){ const ref = refOf(it); cfg.catalog.sections = cfg.catalog.sections.filter(sec => { const had = sec.items.length; sec.items = sec.items.filter(ci => ci.link?.ref !== ref); return sec.items.length || !had; }); }   // a section this emptied goes too
        cfg.profiles.forEach(pr => pr.playlists.forEach(pl => { pl.items = pl.items.filter(x => x !== n); }));
      });
      if (ok && it?.type === 'local' && it.deviceId === DEVICE_ID){ await idbDel('files', it.id).catch(() => {}); S.localIds.delete(it.id); updateStorageInfo(); }
      break;
    }
    case 'theme': setTheme(b.dataset.k); render(); break;
    case 'backup': saveBlob(new Blob([backupHtml(S.cfg)], { type: 'text/html' }), `meditation-player-backup-${dateStamp()}.html`); toast('Backup downloaded — keep it somewhere safe', 4000); break;
    case 'backupcsv': saveBlob(new Blob([backupCsv(S.cfg)], { type: 'text/csv' }), `meditation-catalog-${dateStamp()}.csv`); break;
    case 'restore': $('#restorepick').click(); break;
    case 'authlater': try { sessionStorage.setItem('fp_authlater', '1'); } catch {} $('#authbar').hidden = true; $('#authchip').hidden = false; toast('Saved files, YouTube and practices still work. Tap ☁ Sign in at the top any time.', 4500); break;
    case 'reconnect':
      if (!navigator.onLine) return toast("Still offline — reconnect to Wi-Fi or mobile data first", 4000);
      location.reload(); break;
    case 'addyt': await addYouTube($('#yturl').value); break;
    case 'sync': syncFolder(false); break;
    case 'newpl': S.editing = { id: null, name: '', items: [] }; S.pickQ = ''; S.byNum = false; render(); break;
    case 'editpl': {
      const pl = p.playlists.find(x => x.id === b.dataset.id);
      S.editing = { id: pl.id, name: pl.name, items: pl.items.slice(), label: pl.label || '', color: pl.color || '' }; S.pickQ = ''; S.byNum = false; render(); break;
    }
    case 'ed-add': {
      S.editing.name = $('#ed-name').value; S.byNum = true;
      const { nums, bad } = parseNumbers($('#ed-add').value);
      if (bad.length) toast(`Ignored: ${bad.join(' ')}`);
      const unknown = nums.filter(x => !itemByNum(x));
      if (unknown.length) toast(`Not in library: #${unknown.join(', #')}`, 4000);
      S.editing.items.push(...nums.filter(x => itemByNum(x))); render(); break;
    }
    case 'ed-up': case 'ed-down': {
      S.editing.name = $('#ed-name').value;
      const arr = S.editing.items, j = a === 'ed-up' ? i - 1 : i + 1;
      if (j < 0 || j >= arr.length) return;
      [arr[i], arr[j]] = [arr[j], arr[i]]; render(); break;
    }
    case 'ed-del': S.editing.name = $('#ed-name').value; S.editing.items.splice(i, 1); render(); break;
    case 'ed-pick': {
      const it = itemByNum(n); if (!it) return;
      S.editing.items.push(n); refreshEditor();
      toast(`Added ${numLabel(n)} · ${S.editing.items.length} in the playlist`, 1600); break;
    }
    case 'ed-tab': S.pickTab = b.dataset.tab2; render(); break;
    case 'ed-cancel': S.editing = null; render(); break;
    case 'ed-save': {
      const ed = S.editing, name = $('#ed-name').value.trim();
      if (!name) return toast('Give the playlist a name');
      const ok = await saveCfg(cfg => {
        const pr = curProfile(cfg); if (!pr) return;
        const pl = ed.id && pr.playlists.find(x => x.id === ed.id);
        const label = ($('#ed-label')?.value || ed.label || '').trim().slice(0, 3), color = document.querySelector('input[name=edcolor]:checked')?.value || ed.color || '';
        if (pl){ pl.name = name; pl.items = ed.items; if (label) pl.label = label; else delete pl.label; if (color) pl.color = color; else delete pl.color; }
        else pr.playlists.push({ id: ed.id || uid(), name, items: ed.items, ...(label ? { label } : {}), ...(color ? { color } : {}) });
      });
      if (ok){ S.editing = null; render(); toast('Saved'); }
      break;
    }
    case 'ed-delete': {
      const ed = S.editing;
      if (!confirm('Delete this playlist?')) return;
      if (await saveCfg(cfg => {
        const pr = curProfile(cfg); if (!pr) return;
        pr.playlists = pr.playlists.filter(x => x.id !== ed.id);
        for (const k in pr.schedule) pr.schedule[k] = pr.schedule[k].filter(x => x !== ed.id);
        for (const k in pr.dated){ pr.dated[k] = pr.dated[k].filter(x => x !== ed.id); if (!pr.dated[k].length) delete pr.dated[k]; }
        pr.repeats = (pr.repeats || []).filter(r => r.pl !== ed.id);
      })){ S.editing = null; render(); }
      break;
    }
    case 'prev': prev(); break;
    case 'startover': startOver(); break;
    case 'setlayout': store.set(prefKey('layout'), b.dataset.k === 'classic' ? null : b.dataset.k); render(); toast(navStyle() === 'classic' ? 'Home screen changed — see the Play tab' : 'Catalog page changed — see Listen'); break;
    case 'setpstyle': store.set(prefKey('pstyle'), b.dataset.k === 'calm' ? 'calm' : null); render(); break;
    case 'pad': {
      const kk = b.dataset.k; let t = S.pad || '';
      if (kk === 'back') t = t.slice(0, -1);
      else if (kk === 'clear') t = '';
      else if (kk === ',') { if (t && !t.endsWith(',')) t += ','; }
      else if (kk === 'D') { if (!t || t.endsWith(',')) t += 'D'; }
      else if (t.length < 24) t += kk;
      S.pad = t; render(); break;
    }
    case 'padplay': { const { nums } = parseNumbers((S.pad || '').replace(/,$/, '')); if (nums.length) playQueue(nums, nums.length === 1 ? '' : 'Number pad'); break; }
    case 'padrecent': S.pad = b.dataset.n; render(); break;
    case 'libsec': { const k = b.dataset.k; S.libClosed.has(k) ? S.libClosed.delete(k) : S.libClosed.add(k); store.set('fp_libclosed', JSON.stringify([...S.libClosed])); render(); break; }
    case 'ctxclose': closeCtx(); break;
    case 'ctxpl': S.ctxPl = !S.ctxPl; openCtx(S.ctxEl); return;
    case 'addtopl': { const id = b.dataset.id, nn = /^\d+$/.test(n) ? Number(n) : n; closeCtx(); const plN = curProfile().playlists.find(x => x.id === id)?.name;
      const ok = await saveCfg(cfg => { const pl = cfg.profiles.find(x => x.id === S.profileId)?.playlists.find(x => x.id === id); if (pl) pl.items.push(nn); });
      if (ok) toast(`Added to “${plN}”`); break; }
    case 'playnext': closeCtx(); playNext(itemByNum(n)); break;
    case 'qnext': { closeCtx(); const i = Number(b.dataset.i), [q] = S.queue.splice(i, 1); S.queue.splice(S.qi + 1, 0, q); renderPlayer(); qSave(); toast(`“${q.title}” plays next`); break; }
    case 'qremove': { closeCtx(); const i = Number(b.dataset.i), t = S.queue[i]?.title || ''; if (!(i >= 0 && i < S.queue.length)) break;
      if (S.queue.length === 1){ stopPlayer(); break; }
      S.queue.splice(i, 1);
      if (i < S.qi) S.qi--;
      else if (i === S.qi){ if (S.qi >= S.queue.length) S.qi = S.loop ? 0 : S.queue.length - 1; playCurrent(); }   // removing the one that's playing moves on to the next
      renderPlayer(); qSave?.(); toast(`Removed “${t.slice(0, 40)}” from the queue`); break; }
    case 'plshuffle': { closeCtx(); const pl = p.playlists.find(x => x.id === b.dataset.id); if (pl){ const its = pl.items.map(itemByNum).filter(x => x && playable(x)).sort(() => Math.random() - 0.5); if (its.length) startQueue(its, pl.name + ' · shuffled'); } break; }
    case 'plqueue': { closeCtx(); const pl = p.playlists.find(x => x.id === b.dataset.id); if (pl){ const its = pl.items.map(itemByNum).filter(x => x && playable(x)); if (!S.queue.length) startQueue(its, pl.name); else { S.queue.push(...its); renderPlayer(); qSave(); toast(`${its.length} added to the queue`); } } break; }
    case 'rowmenu': S.rowMenu = S.rowMenu === b.dataset.n ? null : b.dataset.n; render(); break;
    case 'shelfplay': { const list = S.shelves?.[b.dataset.k]; if (list?.length) startQueue(list, b.closest('div')?.querySelector('h2')?.textContent || 'Shelf'); break; }
    case 'ratepin': { const it = curItem(); if (!it) break; const m = fileRates(), ref = refOf(it);
      if (m[ref] != null){ delete m[ref]; toast('Speed is for every file again'); } else { m[ref] = curRate(); toast(`${rateLabel(curRate())} will be used for "${it.title}" every time`, 4000); }
      store.set(fileRateKey(), Object.keys(m).length ? JSON.stringify(m) : null); applyRate(); renderRate(); break; }
    case 'backupdrive': backupToDrive(); break;
    case 'minigo': S.minimized = false; $('#player').classList.remove('pmin'); if (calmPref()) setCalm(true); else { updateMini(); const hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--hdrh')) || 0; scrollTo({ top: $('#player').getBoundingClientRect().top + scrollY - hdr - 6, behavior: 'smooth' }); } break;
    case 'pp': if (S.upNext){ next(); break; }   // waiting between files: ▶ means the next one
      isPaused() ? mediaPlay() : mediaPause(); setTimeout(syncImm, 150); break;
    case 'back15': mediaSeekBy(-15); break;
    case 'fwd15': mediaSeekBy(15); break;
    case 'contplay': { const c = continueEntry(); if (c && c.ref === b.dataset.ref) startQueue([c.it], 'Continue', { solo: true }); break; }
    case 'contclear': clearPos(b.dataset.ref); render(); break;
    case 'next': next(); break;
    case 'jump': S.qi = i; playCurrent(); break;
    case 'loop': S.loop = !S.loop; renderPlayer(); break;
    case 'full': toggleFull(); break;
    case 'close': stopPlayer(); break;
    case 'copylink': {
      const link = location.origin + location.pathname + '#folder=' + S.folderId;
      navigator.clipboard?.writeText(link).then(() => toast('Link copied')).catch(() => prompt('Copy this link:', link));
      if (!navigator.clipboard) prompt('Copy this link:', link);
      break;
    }
    case 'signout':
      if (!confirm('Sign out of Google on this device?')) return;
      stopPlayer(true);
      try { google.accounts.oauth2.revoke(S.token, () => {}); } catch {}
      S.token = null; S.tokenExp = 0; S.cfg = null; S.signedOut = false;
      store.set('fp_tok', null); store.set('fp_gctok', null); S.gcalTok = null; store.set('fp_signedout', '1');
      try { sessionStorage.removeItem('fp_tok'); } catch {}
      navigator.serviceWorker?.controller?.postMessage({ type: 'signout' });
      showGate('signin'); break;
  }
});
document.addEventListener('change', async e => {
  for (const f of CHANGES) if (await f(e)) return;   // handled by the feature's own file (onChange)
  if (e.target.id === 'ratesel'){ setRate(Number(e.target.value)); return; }
   // no redraw here: it would fight the field losing focus
  if (e.target.dataset?.jsec){ const o = jSections(); o[e.target.dataset.jsec] = e.target.checked; store.set('fp_jsections_' + S.profileId, JSON.stringify(o)); fillJournal(); return; }
  if (e.target.id === 'jdate'){ if (e.target.value) { S.jDate = e.target.value === localKey(new Date()) ? null : e.target.value; render(); } return; }
  if (e.target.id === 'jpick'){ const fs = [...(e.target.files || [])]; e.target.value = ''; if (fs.length){ toast('Adding photo…'); jAddPhotos(S.jDate || localKey(new Date()), fs).then(() => { toast(fs.length === 1 ? 'Photo added' : `${fs.length} photos added`); fillJournal(); }).catch(err => toast('Couldn\'t save the photo: ' + err.message, 5000)); } return; }
  if (e.target.id === 'jimport'){ const f = e.target.files?.[0]; e.target.value = ''; if (f) jImport(f); return; }
  if (e.target.id === 'restorepick'){ const f = e.target.files?.[0]; e.target.value = ''; if (f) restoreFrom(f); return; }
  if (e.target.id === 'ci-off'){
    if (e.target.value === '__add'){ e.target.value = S.offPrev || ''; $('#cioffpick').click(); }
    else S.offPrev = e.target.value;
    offHint(); return;
  }
  if (e.target.id === 'cioffpick'){
    const files = e.target.files; if (!files?.length) return;
    const before = new Set(S.dev.map(d => d.id));
    addLocalFiles([files[0]]).then(() => {
      e.target.value = '';
      const added = S.dev.find(d => !before.has(d.id))
        || S.dev.find(d => d.file === files[0].name && d.size === files[0].size && isHere(d));   // already on this device
      fillOffSelect(added?.id || S.offPrev || ''); S.offPrev = $('#ci-off').value;
    });
    return;
  }
  if (e.target.id === 'copypick'){
    const f = e.target.files?.[0], it = offItem(); e.target.value = '';
    if (!f || !it) return;
    (async () => {
      if (Number(it.size) && f.size !== Number(it.size) && !confirm(`"${f.name}" is ${fmtBytes(f.size)} but #${it.num} in Drive is ${fmtBytes(Number(it.size))}, so it may be a different file or version.\n\nUse it for #${it.num} anyway?`)) return;
      toast('Saving on this device…', 60000);
      try { await putCopy(it, f, 'device'); S.offErr = null; toast(`#${it.num} is kept on this device`); }
      catch (err){ toast(`Couldn't save on this device: ${err.message}. Storage may be full.`, 6000); }
      renderOffDlg(it); render();
    })();
    return;
  }
  if (e.target.id === 'localpick' || e.target.id === 'localre'){
    const files = e.target.files, re = e.target.id === 'localre' ? S.reId : null;
    if (files?.length) addLocalFiles(files, re).finally(() => { e.target.value = ''; if (S.tab === 'library') render(); });
    return;
  }
  const day = e.target.dataset?.day; if (!day) return;
  const val = e.target.value;
  saveCfg(cfg => { const pr = curProfile(cfg); if (!pr) return; if (val) pr.schedule[day] = val; else delete pr.schedule[day]; })
    .then(ok => ok && toast('Schedule saved'));
});
document.addEventListener('input', e => {
  if (e.target.id === 'filter'){ S.filter = e.target.value; $('#librows').innerHTML = libRows(); $('#devrows').innerHTML = libRows(true); }
  else if (e.target.id === 'catq'){ S.catQ = e.target.value; rerenderCatalog(); }
  else if (e.target.id === 'ed-name' && S.editing){ S.editing.name = e.target.value; }
  else if (e.target.id === 'jtext'){ const d = S.jDate || localKey(new Date()), v = e.target.value; $('#jsaved').textContent = 'Saving…'; clearTimeout(S.jT); S.jT = setTimeout(async () => { try { await jSetText(d, v); const el = $('#jsaved'); if (el) el.textContent = 'Saved ✓ ' + new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch (err){ const el = $('#jsaved'); if (el) el.textContent = err instanceof JLocked ? 'Locked — not saved' : 'Not saved: ' + err.message; } }, 600); }
  else if (e.target.dataset?.jf || e.target.dataset?.jg != null || e.target.id === 'jfstext'){
    const d = S.jDate || localKey(new Date()), t = e.target;
    if (t.id === 'jfstext'){ const ta = $('#jtext'); if (ta){ ta.value = t.value; ta.dispatchEvent(new Event('input', { bubbles: true })); } }
    else {
      const key = t.dataset.jf || 'grateful';
      $('#jsaved') && ($('#jsaved').textContent = 'Saving…');
      clearTimeout(S.jFT?.[key]); (S.jFT ||= {})[key] = setTimeout(async () => {
        try {
          if (t.dataset.jg != null){ const g = [...(jDay(d).grateful || ['', '', ''])]; while (g.length < 3) g.push(''); document.querySelectorAll('[data-jg]').forEach(x => { g[Number(x.dataset.jg)] = x.value; }); await jSetField(d, { grateful: g }); }
          else await jSetField(d, { [key]: t.value });
          jSavedNote();
        } catch (err){ jSavedNote(err); }
      }, 600);
    }
  }
  else if (e.target.dataset?.afft || e.target.dataset?.afff || e.target.dataset?.affmr){
    const a = S.aff, t = e.target; if (!a) return;
    if (t.dataset.afft){ const it = a.items.find(x => x.id === t.dataset.afft); if (it) it.text = t.value; }
    else if (t.dataset.affmr){ const it = a.items.find(x => x.id === t.dataset.affmr); if (it) it.mr = t.value; }
    else a.fields[t.dataset.afff] = t.value;
    clearTimeout(S.affT); S.affT = setTimeout(async () => { try { await affSave(a); } catch (err){ toast('Not saved: ' + err.message); } if (t.dataset.afff) fillAff(); }, 700);
  }
  else if (e.target.id === 'jq'){ S.jq = e.target.value; fillJList(); }
  else if (e.target.id === 'musicvol'){ const v = Number(e.target.value); store.set('fp_musicvol', String(v)); if (S.musicGain) S.musicGain.gain.setTargetAtTime(v, S.ac.currentTime, 0.05); }
  else if (e.target.id === 'shelfq'){ S.shelfQ = e.target.value; const pos = e.target.selectionStart; render(); const el = $('#shelfq'); if (el){ el.focus(); try { el.setSelectionRange(pos, pos); } catch {} } }
  else if (e.target.id === 'pickq'){ S.pickQ = e.target.value; $('#picklist').innerHTML = pickListHtml(); }
  else if (['ci-link', 'ci-intro', 'ci-alt'].includes(e.target.id)){ linkHint(e.target.id); if (e.target.id === 'ci-link') offHint(); }
  else if (e.target.id === 'quick') S.quick = e.target.value;
});
/* Keyboard (Windows, Mac, iPad with a keyboard): Space play/pause, ← → 15 s, Shift+← → previous/next file,
   ← → between Gita cards. Never while typing, and never while a practice screen or dialog has its own keys. */
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
  if (e.target.closest?.('input,textarea,select,[contenteditable],dialog[open]')) return;
  const gc = $('#gtcard'); if (gc && !gc.hidden && S.gtc){ if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); gtCardGo(e.key === 'ArrowRight' ? 1 : -1); } return; }
  if (S.md && !$('#mds').hidden || S.af && !$('#afs').hidden || S.jm && !$('#jms').hidden || S.br) return;   // those screens handle their own keys
  if (!S.queue?.length || $('#player').hidden) return;
  if (e.key === ' ' && !e.target.closest?.('button,a,summary,[role=button],[role=tab]')){ e.preventDefault(); document.querySelector('[data-act=pp]')?.click(); }
  else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ if (e.target.closest?.('[role=tablist],.pxbar,[role=slider],input[type=range]')) return; e.preventDefault();
    if (e.shiftKey) (e.key === 'ArrowRight' ? next : prev)(); else mediaSeekBy(e.key === 'ArrowRight' ? 15 : -15); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.menuOpen){ S.menuOpen = false; render(); return; }
  if (e.key === 'Escape' && S.br && !S.br.running){ closeBreath(); return; }
  if (e.key === 'Escape' && !$('#ctx').hidden){ closeCtx(); return; }
  if (e.key === 'Escape' && S.rowMenu != null){ S.rowMenu = null; render(); return; }
  if (e.key === 'Escape' && S.calm && !document.querySelector('dialog[open]')){ setCalm(false); return; }
  if (e.key !== 'Enter') return;
  if (['ci-part', 'ci-title', 'ci-link', 'ci-intro', 'ci-alt', 'ci-altlabel'].includes(e.target.id)){ e.preventDefault(); return saveEditor(); }
  if (e.target.id === 'rf-note' && S.reflect?.mood){ e.preventDefault(); return saveReflection(); }
  const map = { quick: 'quickplay', yturl: 'addyt', folderin: 'setfolder', newprof: 'createprofile', 'ed-add': 'ed-add' };
  const act = map[e.target.id]; if (act) document.querySelector(`[data-act="${act}"]`)?.click();
});

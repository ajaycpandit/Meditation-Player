/* =================== ADD FROM YOUR LIST ===================
   The way the family kept track before the app: a note with "#12 Morning meditation — <Drive or YouTube link>".
   Paste that note as it is; the app finds the number, the name and the link on each line (or a name line followed
   by a link line), shows what it found and checks each Drive link opens with this Google account, then adds them all
   under the note's own numbers. "Copy as a list" turns the library back into such a note, to share or keep.
   Drive files added by link (not in the Drive folder) are marked `linked`, so folder sync leaves them alone. */

const AL_EXAMPLE = '#1 Morning meditation https://youtu.be/…\n#2 Body scan - https://drive.google.com/file/d/…/view\n3. Evening calm\nhttps://www.youtube.com/watch?v=…';
const alDriveFolderId = u => (String(u).match(/drive\.google\.com\/drive\/(?:u\/\d+\/)?folders\/([\w-]{10,})/) || [])[1] || null;
const alResourceKey = u => (String(u).match(/[?&]resourcekey=([\w-]+)/i) || [])[1] || null;

// a link, with or without https:// — bare Drive/YouTube addresses count too
const AL_URL = /(?:https?:\/\/|\b(?:(?:www|m|music)\.)?(?:youtube\.com|youtu\.be|youtube-nocookie\.com|drive\.google\.com|docs\.google\.com)\/)[^\s<>"')\]]*/gi;
// one note → rows of { num, name, url, kind, id }
function alParse(text){
  const rows = [], skipped = []; let pending = null;
  const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  for (const line of lines){
    const urls = (line.match(AL_URL) || []).map(u => /^https?:\/\//i.test(u) ? u : 'https://' + u);   // notes often drop the https://
    let rest = line.replace(AL_URL, ' '), num = null;
    let m = rest.match(/#\s*(\d{1,4})\b/) || rest.match(/^\s*(?:no\.?|number)\s*(\d{1,4})\b/i) || rest.match(/^\s*(\d{1,4})(?=\s*[.):\-–—|,]|\s+\D)/) || rest.match(/\((\d{1,4})\)[\s:\-–—|,.]*$/);
    if (m){ num = Number(m[1]); rest = rest.replace(m[0], ' '); }
    const name = rest.replace(/^[\s\-–—:|,.()#*•]+|[\s\-–—:|,.()#*•]+$/g, '').replace(/\s{2,}/g, ' ').trim();
    if (!urls.length){ if (pending) skipped.push(pending.line); pending = { num, name, line }; continue; }   // a name line; its link may be on the next line
    if (pending && (name || num != null)) skipped.push(pending.line);   // a name line whose link never came
    for (const url of urls){
      const usePend = pending && !name && num == null;
      const r = { num: num ?? (usePend ? pending.num : null), name: name || (usePend ? pending.name : '') || '', url: url.replace(/[.,;]+$/, '') };
      const yt = parseYouTubeId(r.url), dr = !yt && parseDriveFileId(r.url), fo = !yt && !dr && alDriveFolderId(r.url);
      Object.assign(r, yt ? { kind: 'youtube', id: yt } : dr ? { kind: 'drive', id: dr, rk: alResourceKey(r.url) } : fo ? { kind: 'folder', id: fo } : { kind: 'other' });
      rows.push(r);
    }
    pending = null;
  }
  if (pending) skipped.push(pending.line);
  return { rows, skipped };
}
const alFind = r => S.cfg.items.find(i => i.type !== 'local' && i.type === (r.kind === 'youtube' ? 'youtube' : 'drive') && i.id === r.id);
// the numbers things will get: first every number the list asks for that's free (in list order), then the next free
// numbers for the rest — so a fallback never takes a number another line asked for
function alPlan(st){
  const rows = st.rows.filter(r => !r.off && (r.kind === 'youtube' || r.kind === 'drive'));
  const matched = new Set(rows.map(alFind).filter(Boolean));
  const taken = new Map(S.cfg.items.filter(i => i.type !== 'local' && !matched.has(i)).map(i => [i.num, i.title]));
  const want = r => (r.ex && (!st.useList || !(Number.isInteger(r.num) && r.num > 0))) ? r.ex.num : (Number.isInteger(r.num) && r.num > 0 ? r.num : null);
  for (const r of rows){ r.ex = alFind(r) || null; r.plan = null; r.clash = null; const w = want(r);
    if (w != null && !taken.has(w)){ r.plan = w; taken.set(w, r.name || 'another line'); }
    else if (w != null) r.clash = taken.get(w); }
  let next = Math.max(1, Number(S.cfg.nextNumber) || 1);
  for (const r of rows) if (r.plan == null){
    if (r.ex && !taken.has(r.ex.num)){ r.plan = r.ex.num; taken.set(r.plan, r.name); continue; }
    while (taken.has(next)) next++; r.plan = next; taken.set(next, r.name || '');
  }
  return rows;
}
// check each Drive link opens with this account (name, audio/video, size, thumbnail)
async function alCheckDrive(st){
  if (S.offline || !tokenValid()) return;
  for (const r of st.rows.filter(x => x.kind === 'drive' && !x.checked)){
    r.checked = true;
    try {
      const res = await fetch(`${API}/files/${encodeURIComponent(r.id)}?fields=id,name,mimeType,size,thumbnailLink,videoMediaMetadata(durationMillis)&supportsAllDrives=true`, { headers: { Authorization: 'Bearer ' + S.token, ...(r.rk ? { 'X-Goog-Drive-Resource-Keys': `${r.id}/${r.rk}` } : {}) } });
      if (res.ok){ const f = await res.json(); r.ok = true; r.file = f.name; r.size = f.size; r.thumb = f.thumbnailLink || null; r.media = /^audio\//.test(f.mimeType) ? 'audio' : 'video'; r.dur = f.videoMediaMetadata?.durationMillis ? Math.round(f.videoMediaMetadata.durationMillis / 1000) : null;
        if (!/^(video|audio)\//.test(f.mimeType)) r.warn = 'This Drive file isn\'t a video or audio file.'; }
      else { r.ok = false; if (!r.touched) r.off = true; r.warn = res.status === 404 || res.status === 403 ? 'Can\'t open it with this Google account. In Drive, share it with this account or set it to "Anyone with the link".' : `Drive answered ${res.status}.`; }
    } catch { r.ok = false; r.warn = 'Couldn\'t reach Drive to check it.'; }
    if (S.al === st && st.step === 2) alRender();
  }
}

/* ---------- the sheet ---------- */
function alOpen(){ S.al = { step: 1, text: S.al?.text || '', rows: [], skipped: [], useList: true, offline: false, sec: 'My list' }; alRender(); }
function alRender(){
  const st = S.al; let d = $('#addlist');
  if (!st){ d?.close(); return; }
  if (!d){ d = document.createElement('dialog'); d.id = 'addlist'; d.setAttribute('aria-labelledby', 'al-h'); document.body.appendChild(d); }
  if (st.step === 1) d.innerHTML = `<div class="al-head"><h2 id="al-h">Add videos from your list</h2><button class="iconbtn" data-act="alclose" aria-label="Close">✕</button></div>
    <p class="mute">Paste your list just as you have it: one video per line with its number, its name and its YouTube or Google Drive link. A name on one line with its link on the next works too.</p>
    <textarea id="al-text" rows="9" placeholder="${esc(AL_EXAMPLE)}" aria-label="Your list">${esc(st.text)}</textarea>
    <div class="row al-foot"><button class="btn" data-act="alpaste">📋 Paste</button><span style="flex:1"></span><button class="btn pri" data-act="alnext">Check my list →</button></div>`;
  if (st.step === 2){
    const rows = alPlan(st), all = st.rows, bad = all.filter(r => r.kind === 'folder' || r.kind === 'other'), drive = rows.filter(r => r.kind === 'drive'), needs = rows.filter(r => r.warn || r.plan !== r.num);
    const thumb = r => r.kind === 'youtube' ? `<img src="https://i.ytimg.com/vi/${encodeURIComponent(r.id)}/mqdefault.jpg" alt="" loading="lazy" onerror="this.replaceWith('▶')">` : r.thumb ? `<img src="${esc(r.thumb)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.replaceWith('▶')">` : `<span aria-hidden="true">${r.media === 'audio' ? '🎵' : '▶'}</span>`;
    const note = r => r.warn ? `<span class="warn">⚠ ${esc(r.warn)}</span>`
      : r.ex ? (r.ex.num === r.plan ? `Already in the app as #${r.ex.num}${st.useList && r.name && r.name !== r.ex.title ? ' · name will update' : ''}` : `Already in the app as #${r.ex.num} · moves to #${r.plan}`)
      : r.num == null ? `Gets #${r.plan}, the next free number` : r.plan !== r.num ? `<span class="warn">#${r.num} is ${itemByNum(r.num) ? `already “${esc(itemByNum(r.num).title)}”` : `also “${esc(r.clash || 'another line')}” in your list`} · this one gets #${r.plan}</span>`
      : r.kind === 'drive' ? (r.ok ? `Drive ✓ ${r.media === 'audio' ? 'audio' : 'video'}${r.size ? ' · ' + fmtBytes(Number(r.size)) : ''}` : r.checked ? '' : (S.offline || !tokenValid() ? 'Drive · checked when you\'re signed in' : 'Drive · checking…')) : 'YouTube';
    d.innerHTML = `<div class="al-head"><h2 id="al-h">Check your list</h2><button class="iconbtn" data-act="alclose" aria-label="Close">✕</button></div>
      <p class="mute">${rows.length} video${rows.length === 1 ? '' : 's'} found · ${rows.filter(r => r.kind === 'youtube').length} YouTube · ${drive.length} Drive${needs.length ? ` · ${needs.length} to look at` : ''}. Change a number or name if you like.</p>
      <ul class="al-list">${st.rows.map((r, i) => (r.kind === 'youtube' || r.kind === 'drive') ? `<li class="${r.off ? 'off' : ''}">
        <span class="al-th">${thumb(r)}</span>
        <span class="al-f"><span class="row al-ed"><label class="al-num">#<input inputmode="numeric" value="${r.num ?? ''}" placeholder="${r.plan ?? ''}" data-alnum="${i}" aria-label="Number"></label><input value="${esc(r.name)}" placeholder="${esc(r.file || (r.kind === 'youtube' ? 'YouTube video' : 'Drive file'))}" data-alname="${i}" aria-label="Name"></span>
          <small>${r.off ? (r.warn ? `<span class="warn">Left out · ⚠ ${esc(r.warn)}</span>` : 'Left out') : note(r)}</small></span>
        <button class="iconbtn" data-act="aloff" data-i="${i}" aria-label="${r.off ? 'Put back' : 'Leave out'}">${r.off ? '↶' : '✕'}</button></li>` : '').join('')}</ul>
      ${bad.length || st.skipped.length ? `<details class="al-skip" open><summary class="warn">⚠ ${bad.length + st.skipped.length} line${bad.length + st.skipped.length === 1 ? '' : 's'} not added</summary><ul>${bad.map(r => `<li>${esc(r.name || r.url)} · ${r.kind === 'folder' ? 'a Drive folder link: set the app\'s Drive folder in Library instead' : 'not a YouTube or Google Drive link'}</li>`).join('')}${st.skipped.map(s => `<li>${esc(s)} · no link</li>`).join('')}</ul></details>` : ''}
      <label class="al-sec">Show them on the Play page in the section <input id="al-sec" value="${esc(st.sec)}" placeholder="My list" list="al-secs"><datalist id="al-secs">${(S.cfg.catalog?.sections || []).map(x => `<option value="${esc(x.title)}">`).join('')}</datalist></label>
      ${rows.some(r => r.ex) ? `<label class="cb"><input type="checkbox" id="al-uselist" ${st.useList ? 'checked' : ''}> Use the names and numbers from my list for videos already in the app</label>` : ''}
      ${drive.length ? `<label class="cb"><input type="checkbox" id="al-off" ${st.offline ? 'checked' : ''}> Also keep the Drive videos on this ${/iPhone|iPad|Android/.test(navigator.userAgent) ? 'phone' : 'computer'}, so they play without internet <span class="mute">(YouTube videos always need internet)</span></label>` : ''}
      <div class="row al-foot"><button class="btn" data-act="alback">← Back</button><span style="flex:1"></span><button class="btn pri" data-act="alsave" ${rows.length ? '' : 'disabled'}>Add ${rows.length} video${rows.length === 1 ? '' : 's'}</button></div>`;
  }
  if (st.step === 3) d.innerHTML = `<div class="al-head"><h2 id="al-h">Done</h2><button class="iconbtn" data-act="alclose" aria-label="Close">✕</button></div>
    <p class="al-done">${st.result}</p>
    <div class="row al-foot"><button class="btn" data-act="alclose">Close</button><span style="flex:1"></span>${st.first != null ? `<button class="btn pri" data-act="alplay">▶ Play #${st.first}</button>` : ''}</div>`;
  if (!d.open) d.showModal();
}
async function alSave(){
  const st = S.al, rows = alPlan(st); if (!rows.length) return;
  for (const r of rows) if (r.kind === 'youtube' && !r.name) r.name = await fetchYTTitle(r.id).catch(() => null) || 'YouTube video';
  let added = 0, updated = 0;
  const ok = await saveCfg(cfg => {
    added = updated = 0;
    // videos already in the app first: they may swap numbers with each other (renumberItem swaps, playlists follow),
    // but never take a number from a video that isn't in this list; then the new ones go into the numbers left
    const exOf = r => cfg.items.find(i => i.type === (r.kind === 'youtube' ? 'youtube' : 'drive') && i.id === r.id);
    const inList = new Set(rows.map(exOf).filter(Boolean)), moved = new Set();
    for (const r of rows){ const ex = exOf(r); if (!ex) continue; let ch = false;
      const holder = cfg.items.find(i => i !== ex && i.num === r.plan && i.type !== 'local');
      if (ex.num !== r.plan && (!holder || inList.has(holder))){ renumberItem(cfg, ex.num, r.plan); ch = true; if (holder) moved.add(holder); }
      if (st.useList && r.name && ex.title !== r.name){ ex.title = r.name; ch = true; }
      if (ch || moved.has(ex)) updated++; }
    for (const r of rows){
      const type = r.kind === 'youtube' ? 'youtube' : 'drive';
      if (exOf(r)) continue;
      let num = r.plan; while (cfg.items.some(i => i.num === num && i.type !== 'local')) num++;   // someone else saved meanwhile
      cfg.items.push(type === 'youtube' ? { num, type, id: r.id, title: r.name }
        : { num, type, id: r.id, title: r.name || (r.file || 'Drive file').replace(/\.[^.]+$/, ''), linked: true, media: r.media || 'video', ...(r.file ? { file: r.file } : {}), ...(r.size ? { size: r.size } : {}), ...(r.dur ? { dur: r.dur } : {}), ...(r.rk ? { rk: r.rk } : {}) });
      cfg.nextNumber = Math.max(Number(cfg.nextNumber) || 1, num + 1); added++;
    }
    // the catalog section (the Play page): one entry per video, in the list's order; videos already there stay where they are
    const secName = (st.sec || '').trim();
    if (secName && cfg.catalog){
      let sec = cfg.catalog.sections.find(x => x.title.toLowerCase() === secName.toLowerCase());
      if (!sec){ sec = { id: uid(), title: secName, tag: '', items: [] }; cfg.catalog.sections.unshift(sec); }
      const inCat = new Set(cfg.catalog.sections.flatMap(x => x.items.map(ci => ci.link?.ref)).filter(Boolean));
      for (const r of rows){ const ref = `${r.kind === 'youtube' ? 'youtube' : 'drive'}:${r.id}`; if (inCat.has(ref)) continue;
        const it = cfg.items.find(i => refOf(i) === ref); const ci = newCI('', r.name || it?.title || ''); ci.link = { ref }; sec.items.push(ci); inCat.add(ref); }
    }
  });
  if (ok == null) return;   // saveCfg already explained
  const drv = rows.filter(r => r.kind === 'drive' && r.ok !== false).map(r => S.cfg.items.find(i => i.type === 'drive' && i.id === r.id)).filter(Boolean);
  st.first = rows[0]?.plan ?? null;
  st.result = `${added ? `Added ${added} video${added === 1 ? '' : 's'}` : 'Nothing new to add'}${updated ? `, updated ${updated}` : ''}. They're on the Play page${st.sec ? ` under “${esc(st.sec)}”` : ''} and in the Library under their numbers, ready to play or put in a playlist.${st.offline && drv.length ? ` Saving ${drv.length} Drive video${drv.length === 1 ? '' : 's'} on this device now; you can follow it in the Library.` : ''}${rows.some(r => r.rk) ? ' One or more links are older Drive share links; if one doesn\'t play, open it in Drive and share it with this account.' : ''}`;
  st.step = 3; alRender(); ensureYTApi?.().catch(() => {});
  if (st.offline && drv.length) alKeepOffline(drv.filter(it => !hasCopy(it)));
}
// save Drive copies one after another (the app saves one file at a time)
async function alKeepOffline(items){
  for (const it of items){
    while (S.dl) await new Promise(r => setTimeout(r, 1500));
    try { await downloadCopy(it); } catch {}
  }
}
// the library back as a note, in the same format
function alExportText(){
  return S.cfg.items.filter(i => i.type === 'youtube' || i.type === 'drive').sort((a, b) => a.num - b.num)
    .map(i => `#${i.num} ${i.title} - ${i.type === 'youtube' ? 'https://youtu.be/' + i.id : `https://drive.google.com/file/d/${i.id}/view`}`).join('\n');
}

onAct({
  alopen: async () => alOpen(),
  alclose: async () => { S.al = null; $('#addlist')?.close(); render(); },
  alpaste: async () => { try { const t = await navigator.clipboard.readText(); if (t){ $('#al-text').value = t; S.al.text = t; } } catch { toast('Tap and hold in the box, then choose Paste'); $('#al-text')?.focus(); } },
  alnext: async () => { const st = S.al; st.text = $('#al-text').value; const p = alParse(st.text);
    if (!p.rows.length) return toast('No YouTube or Google Drive links found. Each video needs its link.', 4500);
    st.rows = p.rows; st.skipped = p.skipped; st.step = 2; alRender(); alCheckDrive(st); },
  alback: async () => { S.al.step = 1; alRender(); },
  aloff: async (b, { i }) => { const r = S.al.rows[i]; r.off = !r.off; r.touched = true; alRender(); },
  alsave: async b => { b.disabled = true; try { await alSave(); } finally { if (S.al?.step === 2) b.disabled = false; } },
  alplay: async () => { const n = S.al?.first; S.al = null; $('#addlist')?.close(); if (n != null) playQueue([n], 'Your list'); },
  alcopy: async () => { const t = alExportText(); if (!t) return toast('No online videos yet');
    try { await navigator.clipboard.writeText(t); toast(`Copied ${t.split('\n').length} lines. Paste them in a note or a message.`, 4000); }
    catch { offerFile(new Blob([t], { type: 'text/plain' }), 'My video list.txt', 'Your library as a list: number, name and link on each line.'); } },
});
onChange(async e => {
  const st = S.al; if (!st) return false; const t = e.target;
  if (t.dataset.alnum != null){ const v = t.value.trim(); st.rows[Number(t.dataset.alnum)].num = /^\d{1,4}$/.test(v) ? Number(v) : null; alRender(); return true; }
  if (t.dataset.alname != null){ st.rows[Number(t.dataset.alname)].name = t.value.trim(); return true; }
  if (t.id === 'al-uselist'){ st.useList = t.checked; alRender(); return true; }
  if (t.id === 'al-off'){ st.offline = t.checked; return true; }
  if (t.id === 'al-text'){ st.text = t.value; return true; }
  if (t.id === 'al-sec'){ st.sec = t.value.trim(); return true; }
  return false;
});

/* ---------- player ---------- */
let ytApiP = null, ytPlayerP = null, ytPlayer = null;
function ensureYTApi(){
  if (ytApiP) return ytApiP;
  ytApiP = new Promise((res, rej) => {
    if (window.YT?.Player) return res();
    window.onYouTubeIframeAPIReady = () => res();
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.onerror = () => { ytApiP = null; rej(new Error('YouTube could not load')); };
    document.head.appendChild(s);
  });
  return ytApiP;
}
function ensureYT(){
  if (ytPlayerP) return ytPlayerP;
  ytPlayerP = ensureYTApi().then(() => new Promise(res => {
    ytPlayer = new YT.Player('ytmount', {
      width: '100%', height: '100%',
      playerVars: { autoplay: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: () => res(ytPlayer),
        onStateChange: e => { if (e.data === YT.PlayerState.PLAYING){ try { const r = curRate(); if (ytPlayer.getPlaybackRate?.() !== r) ytPlayer.setPlaybackRate(r); } catch {} }
          syncMediaState();
          if (e.data === YT.PlayerState.PAUSED) notePos();
          if (e.data === YT.PlayerState.ENDED && curItem()?.type === 'youtube'){ clearPos(refOf(curItem())); S.resumed = null; if (S.sess) S.sess.done = true; afterEnd(); } },
        onError: e => {
          const it = curItem();
          toast(`#${it?.num} can't be played here (YouTube error ${e.data}) — skipping`, 4000);
          setTimeout(next, 1500);
        }
      }
    });
  }));
  ytPlayerP.catch(() => { ytPlayerP = null; });
  return ytPlayerP;
}
const curItem = () => S.queue[S.qi];

function playQueue(nums, label, opts = {}){
  const items = [], skipped = [];
  nums.forEach(n => { const it = itemByNum(n); if (it && (it.type === 'local' || !it.missing)) items.push(it); else skipped.push(n); });
  if (skipped.length) toast(`Skipped ${skipped.map(numLabel).join(', ')} (not in library${skipped.some(isDevNum) ? ' or not on this device' : ''})`, 4000);
  if (!items.length) return;
  startQueue(items, label, opts);
}
function startQueue(items, label, opts = {}){   // opts.at: start at this item · opts.pl: the playlist it came from · opts.skip: leave out what was played today
  // One file while a list is playing: it plays now inside that list, and the rest of the list carries on after it.
  // One file while nothing plays but a list is waiting to be resumed: ask, so the waiting list isn't lost (qWaitAsk).
  if (items.length === 1 && !opts.asked && !opts.solo){
    const it = items[0], running = S.queue.length > 1 && !!S.queue[S.qi] && !$('#player').hidden;
    if (running) return playInList(it, opts.via);
    const r = (!S.queue.length || $('#player').hidden) ? qResumePlan() : null;
    if (r) return qWaitAsk(it, label, opts, r);
  }
  if (!opts.asked && opts.at == null && items.length > 1){ const done = items.filter(playedToday); if (done.length) return skipAsk(items, label, opts, done); }
  if (!opts.vwarned && opts.at == null && items.length > 1){ const v = viewerFiles(opts.skip ? items.filter(it => !playedToday(it)) : items); if (v.length) return viewerWarn(items, label, opts, v); }
  focusStart('play');
  endSession(); maybeReflect();   // ask about what was playing before, then start fresh
  const ok = items.filter(it => it.virtual ? !S.offline : playable(it));
  if (ok.length < items.length){
    const off = items.filter(it => !ok.includes(it));
    const elsewhere = off.find(it => it.type === 'local' && it.deviceId !== DEVICE_ID);
    toast(S.offline ? `Offline — skipped ${off.length} that need${off.length === 1 ? 's' : ''} the internet` :
      elsewhere ? `Skipped ${off.length}: saved on ${elsewhere.deviceName || 'another device'} only` : `Skipped ${off.length} not available on this device`, 5000);
  }
  items = ok;
  if (!items.length) return;
  S.queue = items; S.qi = Math.max(0, Math.min(opts.at || 0, items.length - 1)); S.qLabel = label; S.qRun = { pl: opts.pl || null, skip: !!opts.skip };
  if (opts.skip){ let i = S.qi; while (i < items.length && playedToday(items[i])) i++; if (i < items.length) S.qi = i; }   // played-today files stay in the queue (shown as skipped), playback starts at the first one not played
  $('#player').hidden = false;
  playCurrent();
  if (calmPref()) setCalm(true);
  $('#player').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
/* Files whose owner turned off downloads can't be streamed, but Google Drive's own viewer can still play
   them. It can't report when a video ends, so the queue moves on with Next or an optional timer. */
S.viewOnly = new Set();
/* Nudge an embedded player to redraw after it's shown (works around browsers leaving it blank
   until the next click elsewhere). */
function repaintEmbed(el){
  if (!el) return;
  requestAnimationFrame(() => {
    el.style.width = 'calc(100% - 1px)';
    requestAnimationFrame(() => { el.style.width = ''; });
  });
}
function hideDriveViewer(){
  const f = $('#drvframe');
  if (!f.hidden){ f.hidden = true; f.src = 'about:blank'; }
  $('#drvnote').hidden = true; $('#player').classList.remove('drvmode');
  clearAutoNext();
}
function clearAutoNext(){ clearInterval(S.autoNextT); S.autoNextT = null; S.autoNextAt = 0; }
/* Files that only play in Google Drive's player can't tell the app when they end, so a timer stands in:
   it starts by itself when the file opens (unless Autoplay is Off) and restarts when you tap into the video to press play. */
function startAutoNext(it){
  clearAutoNext(); S.autoNextAt = Date.now() + it.dur + 3000; S.autoNextFor = it;
  S.autoNextT = setInterval(() => {
    if (curItem() !== it){ clearAutoNext(); return; }
    if (Date.now() >= S.autoNextAt){ clearAutoNext(); afterEnd(); return; }   // same as a file ending in the app's player: honours the Autoplay pause / Off
    const btn = document.querySelector('[data-act=autonextcancel]');
    if (btn) btn.textContent = `⏱ Next in ${fmtDur(S.autoNextAt - Date.now())} · Cancel`;
  }, 1000);
  renderDriveNote(it);
}
window.addEventListener('blur', () => {   // focus moving into Google's player = a tap on it (usually play): count from now
  setTimeout(() => { const it = curItem(); if (document.activeElement?.id !== 'drvframe' || !it || S.autoNextFor !== it || !S.autoNextAt || S.autoNextTap === it) return;
    S.autoNextTap = it; startAutoNext(it); }, 0);
});
const fmtDur = ms => { const t = Math.max(0, Math.round(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, s2 = t % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s2).padStart(2, '0'); };
function renderDriveNote(it){
  const n = $('#drvnote'), more = S.qi + 1 < S.queue.length || S.loop;
  const timer = !more || !it.dur ? ''
    : S.autoNextAt ? `<button class="btn sm" data-act="autonextcancel">⏱ Next in ${fmtDur(S.autoNextAt - Date.now())} · Cancel</button><button class="btn sm" data-act="autonext" title="Start counting again from now">↻ Restart timer</button>`
    : `<button class="btn sm" data-act="autonext" title="Press after you start the video">⏱ Auto-next after ${fmtDur(it.dur)}</button>`;
  const stuck = it.preferViewer || S.chosenViewer?.has(it.id);
  const why = stuck ? 'the app switched this file to Google\'s player because it kept getting stuck here.'
    : 'the owner of this file has turned off downloads, so it can only play in Google\'s player.';
  const fix = stuck ? '' : `<details class="drvfix"><summary>How to fix</summary><ul>
      <li><b>Someone else's file</b> (your folder or list only links to it): ask the owner to open it in Google Drive → <b>Share</b> → ⚙ (top right) → tick <i>"Viewers and commenters can see the option to download, print, and copy"</i>.</li>
      <li><b>Your own file</b>: do the same in its Share settings.</li>
      <li><b>Or keep your own copy</b>: in Drive, right-click it → <b>Make a copy</b> (if the owner allows it), then use the copy's link in your list, or put the copy in your synced folder.</li>
    </ul>After that it plays in this app's player, with all the controls, Autoplay and offline copies.</details>`;
  n.innerHTML = `<span><b>Playing in Google Drive's player</b> — ${why} The app's buttons can't reach it: press play inside the video${more ? (S.autoNextAt ? '. Autoplay moves on by itself when the video\'s time is up (the timer restarts when you tap play in the video)' : ', and tap <b>Next</b> when it ends — the app can\'t tell') : ''}.</span>${fix}
    ${more ? '<button class="btn sm pri" data-act="next">Next ⏭</button>' : ''}${timer}
    <a class="btn" href="https://drive.google.com/file/d/${encodeURIComponent(it.id)}/view" target="_blank" rel="noopener">Open in Drive ↗</a>
    ${!it.noDownload && (it.preferViewer || S.chosenViewer?.has(it.id)) ? '<button class="btn sm" data-act="undrive">Use this app\'s player again</button>' : ''}`;
  n.hidden = false;
}
async function playDriveViewer(it){
  const vid = $('#vid');
  vid.pause(); vid.removeAttribute('src'); vid.load(); vid.hidden = true;
  showAudioArt(null); showTapToPlay(false); showDiag('');
  S.viewOnly.add(it.id);
  if (S.sess) S.sess.viewer = true;
  if (!it.dur && it.media !== 'audio' && tokenValid()){
    try { it.dur = Number((await (await api(`${API}/files/${encodeURIComponent(it.id)}?fields=videoMediaMetadata(durationMillis)&supportsAllDrives=true`)).json()).videoMediaMetadata?.durationMillis) || undefined; } catch {}
    if (curItem() !== it) return;
  }
  const f = $('#drvframe');
  f.src = `https://drive.google.com/file/d/${encodeURIComponent(it.id)}/preview`;
  f.hidden = false; $('#player').classList.add('drvmode');   // the app's own buttons can't reach Google's player: hide them
  repaintEmbed(f);
  S.autoNextTap = null;
  if (it.dur && (S.qi + 1 < S.queue.length || S.loop) && autoNextMode() !== 'off') startAutoNext(it);
  else renderDriveNote(it);
}
function playCurrent(){
  clearUpNext();
  qSave();
  const it = curItem(); if (!it) return;
  const vid = $('#vid'), ytw = $('#ytwrap');
  hideDriveViewer();
  notePos();   // remember where the previous file was left
  beginSession(it);
  S.stall = { key: it.id, tries: 0 }; S.stallT0 = 0; S.lastPos = -1;
  const ps = getPos(it);
  S.resumed = ps ? { ref: refOf(it), t: ps.t } : null;
  S.startAt = ps ? ps.t : 0;
  // Sign-in lasts ~1 hour and renewing needs a tap. If it runs low, renew now while this tap counts,
  // so a long meditation doesn't stop halfway.
  if (it.type === 'drive' && navigator.userActivation?.isActive && tokenClient && S.token && !pendingTok && S.tokenExp - Date.now() < 30 * 60e3)
    requestToken('').catch(() => {});
  S.fromCopy = false;
  if (it.type === 'local'){
    playBlob(it, it.id, () => {
      S.localIds.delete(it.id);
      showDiag(`#${it.num} isn't saved on this device any more (the browser cleared it). Add it again from Library → Files on this device.`);
      if (S.qi + 1 < S.queue.length) setTimeout(next, 3000);
    });
    renderPlayer(); return;
  }
  // A Drive file kept on this device plays from here: no internet needed, and it doesn't count
  // toward Drive's download limit for the file.
  if (hasCopy(it)){
    S.fromCopy = true;
    playBlob(it, copyKey(it.id), () => {
      S.localIds.delete(copyKey(it.id)); S.fromCopy = false; renderPlayer();
      if (!S.offline){ toast(`The copy of #${it.num} on this device was cleared — streaming from Drive`, 4000); playDriveNow(it); }
      else { showDiag(`#${it.num}'s copy on this device was cleared by the browser, and there's no internet to stream it.`); if (S.qi + 1 < S.queue.length) setTimeout(next, 3000); }
    });
    renderPlayer(); return;
  }
  playDriveNow(it);
  renderPlayer();
}
function playBlob(it, key, onMissing){
  const vid = $('#vid');
  try { ytPlayer?.stopVideo?.(); } catch {}
  $('#ytwrap').hidden = true; vid.hidden = false; showTapToPlay(false);
  showAudioArt(it.media === 'audio' ? it : null);
  idbGet('files', key).then(blob => {
    if (curItem() !== it) return;
    if (!blob) return onMissing();
    setLocalURL(URL.createObjectURL(blob));
    vid.src = S.localURL;
    vid.play().then(() => showTapToPlay(false)).catch(e => { if (e.name === 'NotAllowedError') showTapToPlay(true); });
  }).catch(e => showDiag(`Couldn't read #${it.num} from this device: ${e.message}`));
}
function playDriveNow(it){
  const vid = $('#vid'), ytw = $('#ytwrap');
  if (it.type === 'drive' && (it.noDownload || it.preferViewer || S.viewOnly.has(it.id))){
    try { ytPlayer?.stopVideo?.(); } catch {}
    ytw.hidden = true;
    playDriveViewer(it); return;
  }
  if (it.type === 'drive'){
    try { ytPlayer?.stopVideo?.(); } catch {}
    ytw.hidden = true; vid.hidden = false;
    showAudioArt(it.media === 'audio' ? it : null);
    const go = async () => {
      if (it.virtual && !it.size){ // pasted Drive link: look up size (for seeking) and whether it's audio
        try {
          const m = await (await api(`${API}/files/${encodeURIComponent(it.id)}?fields=size,mimeType,capabilities(canDownload),videoMediaMetadata(durationMillis)&supportsAllDrives=true`)).json();
          it.size = m.size; it.dur = Number(m.videoMediaMetadata?.durationMillis) || undefined;
          if (m.mimeType?.startsWith('audio/')){ it.media = 'audio'; showAudioArt(it); }
          if (m.capabilities?.canDownload === false){ if (curItem() === it){ playDriveViewer(it); } return; }
        } catch {}
        if (curItem() !== it) return;
      }
      vid.src = streamUrl(it);
      // Browsers may block auto-start after arriving from a link; offer a tap instead.
      vid.play().then(() => showTapToPlay(false)).catch(e => { if (e.name === 'NotAllowedError') showTapToPlay(true); });
    };
    if (tokenValid()) go(); else withToken(go);
  } else {
    vid.pause(); vid.removeAttribute('src'); vid.load();
    vid.hidden = true; ytw.hidden = false;
    showAudioArt(null); showTapToPlay(false);
    ensureYT().then(p => { const st = S.startAt; S.startAt = 0; p.loadVideoById(st ? { videoId: it.id, startSeconds: st } : it.id); repaintEmbed(p.getIframe?.()); }).catch(() => { toast('YouTube player failed to load — skipping'); setTimeout(next, 1500); });
  }
}
/* ---------- keep Drive streams moving ----------
   This player streams the original file; Drive's own player streams a lighter version. If the
   stream stops moving (slow connection, a dropped request, sign-in expired), reconnect from the
   same spot. If a file keeps sticking, offer Drive's own player for it. */
const streamUrl = it => `drive-stream/${encodeURIComponent(it.id)}?${it.size ? `size=${it.size}&` : ''}r=${Date.now().toString(36)}`;
function resumeStream(it, pos){
  const vid = $('#vid');
  S.resumeAt = pos > 0.5 ? pos : 0;
  vid.src = streamUrl(it);
  vid.play().catch(() => {});
}
function onStall(it, why){
  const vid = $('#vid'), pos = S.resumeAt || vid.currentTime || 0;
  if (!tokenValid()){
    S.resumeAt = pos;
    showDiag(`Paused at ${fmtDur(pos * 1000)}: your Google sign-in expired. Tap “Sign in again” at the top to continue from here.`);
    showAuthBanner(); return;
  }
  if (S.stall?.key !== it.id) S.stall = { key: it.id, tries: 0 };
  S.stall.tries++;
  if (S.stall.tries <= 3){
    showDiag(`The video got stuck ${why} — reconnecting from ${fmtDur(pos * 1000)}…`);
    resumeStream(it, pos);
  } else showDiag(`Still stuck after 3 reconnects at ${fmtDur(pos * 1000)}.`);
  if (S.stall.tries >= 2) renderStallNote(it);
}
function renderStallNote(it){
  const n = $('#drvnote');
  n.innerHTML = `<span><b>This video keeps getting stuck here.</b> Google Drive's own player streams a lighter version that usually copes better with a slow connection (it can't auto-advance to the next item).</span>
    <button class="btn sm pri" data-act="usedrive">Play in Drive's player</button>
    ${it.virtual ? '' : '<button class="btn sm" data-act="alwaysdrive">Always use Drive\'s player for this file</button>'}`;
  n.hidden = false;
}
function upNextIdx(){   // the file next() would play, or -1 when the queue is done
  if (!S.queue.length) return -1;
  let n = S.qi + 1;
  if (S.qRun?.skip && !S.loop){ while (n < S.queue.length && playedToday(S.queue[n])) n++; }   // finished elsewhere since the playlist started
  return n < S.queue.length ? n : S.loop ? 0 : -1;
}
function next(){
  if (!S.queue.length) return;
  clearUpNext();
  let n = S.qi + 1;
  if (S.qRun?.skip && !S.loop){ while (n < S.queue.length && playedToday(S.queue[n])) n++; }   // finished elsewhere since the playlist started
  if (n >= S.queue.length){
    if (S.loop) S.qi = 0;
    else { endSession(); maybeReflect(); toast(S.sleep?.mode === 'list' ? 'Finished — sleep timer done. Good night 🌙' : 'Finished'); sleepClear(); renderPlayer(); focusEnd(); qClear(); return; }
  } else S.qi = n;
  playCurrent();
}
function prev(){ if (!S.queue.length) return; S.qi = Math.max(0, S.qi - 1); playCurrent(); }
function showDiag(text){ const d = $('#diag'); d.textContent = text; d.hidden = !text; }
const MEDIA_ERR = { 1: 'playback aborted', 2: 'network error while loading', 3: 'video data could not be decoded', 4: 'format not supported, or the stream failed' };
/* After a Drive video fails, ask the streaming helper for the first 2 bytes
   to separate "Drive refused" from "browser can't play this format". */
async function diagnoseDrive(it, code){
  const parts = [`Player: ${MEDIA_ERR[code] || 'unknown error'} (code ${code ?? '?'}).`];
  if (!navigator.serviceWorker?.controller){
    parts.push('Streaming helper is not active on this page — reload the page and try again.');
    return parts.join(' ');
  }
  try {
    const r = await fetch(`drive-stream/${encodeURIComponent(it.id)}${it.size ? `?size=${it.size}` : ''}`, { headers: { Range: 'bytes=0-1' } });
    if (!r.headers.get('X-FP-SW')){
      parts.push(`Stream test: got ${r.status} from the web host, not the streaming helper — make sure sw.js is uploaded next to index.html, then reload.`);
    } else if (r.ok){
      parts.push(`Stream test OK (${r.status}, ${r.headers.get('Content-Type') || 'no type'}): Drive is delivering the file, so this browser can't play its video format. Phone-recorded videos are often HEVC/H.265 — try Safari or Edge, or convert the file to H.264 MP4.`);
    } else {
      let msg = '';
      try { const t = await r.text(); try { msg = JSON.parse(t).error?.message || t; } catch { msg = t; } } catch {}
      parts.push(`Stream test: Drive answered ${r.status}${msg ? ` — "${String(msg).slice(0, 240)}"` : ''}.`);
      if (r.status === 403 && /cannot be downloaded|cannotDownloadFile/i.test(msg)) parts.viewOnly = true;
    }
  } catch (e){ parts.push('Stream test could not run: ' + e.message); }
  return parts.viewOnly ? { viewOnly: true } : parts.join(' ');
}
function showTapToPlay(on){ $('#tapplay').hidden = !on; }
$('#tapplay').addEventListener('click', () => { $('#vid').play().then(() => showTapToPlay(false)).catch(() => {}); });
function showAudioArt(it){
  const a = $('#audioart');
  a.hidden = !it;
  a.innerHTML = it ? `<div class="note">♪</div><div class="ttl">${esc(it.title)}</div><div class="mute">#${it.num}</div>` : '';
}
function stopPlayer(leaving = false){
  clearUpNext(); sleepClear(); S.minimized = false; $('#player')?.classList.remove('pmin');   // leaving: switching profile/folder or signing out — don't ask how it felt
  notePos(); qSave(); S.resumed = null; S.startAt = 0;
  endSession(); if (leaving){ S.run = []; $('#reflect').hidden = true; } else { maybeReflect(); focusEnd(); }
  if (!leaving && S.tab === 'playlists' && !S.editing) render();   // show the "Stopped at" note on its row right away
  showDiag(''); hideDriveViewer();
  showAudioArt(null); showTapToPlay(false);
  const vid = $('#vid');
  vid.pause(); vid.removeAttribute('src'); vid.load();
  try { ytPlayer?.stopVideo?.(); } catch {}
  S.queue = []; S.qi = -1;
  $('#player').hidden = true;
  setCalm(false);
  updateMediaSession();
}
function toggleFull(){
  const st = $('#stage'), vid = $('#vid');
  if (document.fullscreenElement || document.webkitFullscreenElement){
    (document.exitFullscreen || document.webkitExitFullscreen).call(document); return;
  }
  if (st.requestFullscreen) st.requestFullscreen();
  else if (st.webkitRequestFullscreen) st.webkitRequestFullscreen();
  else if (curItem()?.type === 'drive' && vid.webkitEnterFullscreen) vid.webkitEnterFullscreen();
}
function setupVideoEvents(){
  const vid = $('#vid');
  vid.addEventListener('ended', () => { const it = curItem(); if (['drive', 'local'].includes(it?.type)){ clearPos(refOf(it)); S.resumed = null; if (S.sess) S.sess.done = true; afterEnd(); } });
  ['play', 'pause', 'playing'].forEach(ev => vid.addEventListener(ev, syncMediaState));
  vid.addEventListener('pause', () => { if (!vid.ended) notePos(); });
  vid.addEventListener('durationchange', syncMediaState);
  vid.addEventListener('playing', () => { clearTimeout(S.artT); S.artT = setTimeout(refreshArtwork, 2500); });
  vid.addEventListener('ratechange', syncMediaState);
  setInterval(() => { if (!isPaused()) notePos(); }, 5000);
  setupMediaSession();
  vid.addEventListener('play', () => { if (S.upNext){ vid.pause(); next(); } });   // the video's own ▶ or the lock screen's, while waiting: go on, don't replay
  $('#bgm').addEventListener('ended', () => { if (S.music?.k === 'tracks') playTrack(S.music.i + 1); });
  $('#bgm').addEventListener('error', () => { if (S.music?.k === 'tracks' && $('#bgm').getAttribute('src')) { toast('Couldn\'t play that track — skipping', 3000); setTimeout(() => playTrack(S.music.i + 1), 800); } });
  vid.addEventListener('play', () => { if (store.get('fp_wakemed') === '1') wakeOn(); });
  vid.addEventListener('pause', () => { if (!S.br) wakeOff(); });
  vid.addEventListener('timeupdate', () => {   // count only time actually played (not seeks)
    const x = S.sess; if (!x || !['drive', 'local'].includes(curItem()?.type)) return;
    const t = vid.currentTime;
    if (x.lastT != null){ const d = t - x.lastT; if (d > 0 && d < 2) x.heard += d * 1000; }
    x.lastT = t;
  });
  vid.addEventListener('seeking', () => { if (S.sess) S.sess.lastT = null; });
  vid.addEventListener('error', async () => {
    const it = curItem();
    if (S.fromCopy && it?.type === 'drive' && vid.getAttribute('src')){
      S.fromCopy = false; renderPlayer();
      if (!S.offline){ toast(`The copy of #${it.num} on this device couldn't play — streaming from Drive`, 4000); playDriveNow(it); return; }
      showDiag(`#${it.num} "${it.title}": the copy on this device couldn't play — this browser may not support the file's format.`);
      if (S.qi + 1 < S.queue.length || S.loop) setTimeout(next, 2500);
      return;
    }
    if (it?.type === 'local' && vid.getAttribute('src')){
      const more = S.qi + 1 < S.queue.length || S.loop;
      showDiag(`#${it.num} "${it.title}" couldn't play on this device — this browser may not support the file's format.`);
      if (more) setTimeout(next, 2500);
      return;
    }
    if (it?.type !== 'drive' || !vid.getAttribute('src')) return;
    const code = vid.error?.code;
    if (!tokenValid()){ onStall(it, ''); return; }
    // A network error, or a failure after it had been playing fine, is a dropped connection — reconnect.
    if ((code === 2 || (S.lastPos > 0 && code !== 3)) && (S.stall?.key !== it.id || S.stall.tries < 3)){ onStall(it, '(connection dropped)'); return; }
    const more = S.qi + 1 < S.queue.length || S.loop;
    showDiag(`#${it.num} couldn't play — checking why…`);
    const d = await diagnoseDrive(it, code);
    if (curItem() !== it) return;
    if (d?.viewOnly){ showDiag(''); playDriveViewer(it); toast('Downloads are off for this file — playing it in Google Drive\'s viewer', 4000); return; }
    toast(`#${it.num} couldn't play${more ? ' — skipping' : ''}. Details under the player.`, 4000);
    showDiag(`#${it.num} "${it.title}" couldn't play. ${d}`);
    if (more) setTimeout(next, 2500);
  });
  vid.addEventListener('playing', () => showDiag(''));
  // a new src resets the rate in some browsers: set it again as each file starts
  vid.addEventListener('loadedmetadata', applyRate);
  vid.addEventListener('play', applyRate);
  setInterval(() => {   // watchdog: playing but the position hasn't moved for 12 s → stuck
    const it = curItem();
    if (!it || it.type !== 'drive' || S.fromCopy || vid.hidden || !vid.getAttribute('src') || vid.paused || vid.ended){ S.stallT0 = 0; return; }
    if (vid.currentTime !== S.lastPos){ S.lastPos = vid.currentTime; S.stallT0 = 0; return; }
    S.stallT0 ||= Date.now();
    if (Date.now() - S.stallT0 > 12000){ S.stallT0 = 0; onStall(it, 'while loading'); }
  }, 2000);
  vid.addEventListener('loadedmetadata', () => {
    if (S.resumeAt){ vid.currentTime = S.resumeAt; S.resumeAt = 0; }
    else if (S.startAt){ if (!isFinite(vid.duration) || S.startAt < vid.duration - 5) vid.currentTime = S.startAt; S.startAt = 0; }
    if (S.sess && !S.sess.dur && isFinite(vid.duration)) S.sess.dur = Math.round(vid.duration);
  });
  setInterval(() => { if (S.sess) checkpointSession(); }, 10000);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden'){ checkpointSession(); notePos(); }
    else if (S.cfg && !S.offline && !tokenValid()) showAuthBanner();
  });
  setInterval(() => {   // YouTube: count seconds while its player reports "playing"
    const x = S.sess;
    if (!x || curItem()?.type !== 'youtube' || ytPlayer?.getPlayerState?.() !== 1) return;
    x.heard += 1000;
    if (!x.dur){ const d = ytPlayer.getDuration?.(); if (d) x.dur = Math.round(d); }
  }, 1000);
  window.addEventListener('pagehide', () => { notePos(); qSave(); endSession(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden){ notePos(); qSave(); placePush(); } });   // leaving the app: send your place to your other devices
}

/* ---------- unfinished queues: a playlist (or any queue of 2+ files) that stopped part-way ----------
   Saved per profile whenever the player moves to a file, stops, or the app closes. Where you were inside the
   file comes from the usual saved positions. Resuming a playlist uses the playlist as it is now. */
const qrKey = () => prefKey('qresume');
function qResume(){ try { const r = JSON.parse(store.get(qrKey()) || 'null'); return r && Date.now() - r.at < 14 * 864e5 && r.refs?.length > 1 ? r : null; } catch { return null; } }
function qSave(){
  if (!S.profileId || !S.qRun || S.queue.length < 2 || !S.queue[S.qi]) return;
  const refs = S.queue.map(refOf), pl = S.qRun.pl ? curProfile()?.playlists.find(x => x.id === S.qRun.pl) : null;
  // edited: files were added, removed or moved while it played, so Resume uses this list rather than the playlist as it is now
  const edited = !!pl && refs.join('|') !== pl.items.map(n => itemByNum(n)).filter(Boolean).map(refOf).join('|');
  const r = { label: S.qLabel || '', pl: S.qRun.pl, refs, qi: S.qi, at: Date.now(), edited };
  store.set(qrKey(), JSON.stringify(r)); placeMark('q', null, r);   // follows you to your other devices (place.js)
}
function qClear(){ const had = store.get(qrKey()); store.set(qrKey(), null); if (had){ const at = Date.now(); store.set(qrKey() + '_gone', String(at)); placeMark('q', null, { gone: 1, at }); } }
// the queue to resume: the playlist as it is now (or the saved list), starting at the file you were on —
// or, if that file is gone, at the next one that's still there
function qResumePlan(r = qResume()){
  if (!r) return null;
  const p = curProfile(), pl = r.pl ? p?.playlists.find(x => x.id === r.pl) : null, cur = r.refs[r.qi];
  const usePl = pl && !r.edited, ok = it => it && (it.virtual ? !S.offline : playable(it));
  const all = usePl ? pl.items.map(n => itemByNum(n)) : r.refs.map(ref => itemByRef(ref)), items = all.filter(ok);
  if (!items.length) return null;
  // the saved list: go by position (a file can be in it twice); the playlist as it is now: find the file
  let at = usePl ? items.findIndex(it => refOf(it) === cur) : (ok(all[r.qi]) ? all.slice(0, r.qi).filter(ok).length : -1);
  if (at < 0){ const after = r.refs.slice(r.qi + 1); at = Math.max(0, items.findIndex(it => after.includes(refOf(it)))); }
  const it = items[at], ps = getPos(it);
  return { r, pl, items, at, it, ps, label: pl ? pl.name : r.label || 'Your queue', done: at, total: items.length };
}
function qResumeCard(){
  const q = qResumePlan(); if (!q) return '';
  const frac = q.ps?.d ? q.ps.t / q.ps.d : 0, pct = Math.round(100 * (q.done + frac) / q.total);
  return `<div class="card contcard qrcard"><div>
    <div><h2 style="margin:0 0 .2rem">Continue where you left off</h2>
      <div class="big serif conttitle">${esc(q.label)}</div>
      <div class="mute" style="font-size:.86rem">${q.done} of ${q.total} done · stopped in ${q.it.virtual ? '' : '#' + esc(String(q.it.num)) + ' '}${esc(q.it.title)}${q.ps ? ' at ' + fmtClock(q.ps.t) : ''} · ${relDay(q.r.at)}${placeFrom(q.r)}</div>
      <div class="contbar" aria-hidden="true"><i style="width:${pct}%"></i></div></div>
    <div class="qrbtns"><button class="btn pri" data-act="qresume">▶ Resume${q.pl ? ' playlist' : ''}</button>
      <button class="btn sm" data-act="qforget" title="Forget where you stopped">Not now</button></div></div></div>`;
}
// small note on a playlist's row: "Stopped at 3 of 5 · Resume"
function plResumeNote(pl){
  const r = qResume(); if (!r || r.pl !== pl.id) return '';
  const q = qResumePlan(r); if (!q) return '';
  return `<span class="plresume">⏸ Stopped at ${q.at + 1} of ${q.total} <button class="linkbtn" data-act="qresume">Resume</button></span>`;
}
/* A file started while a list was playing joins the list: it plays now and the list carries on after it */
function playInList(it, via){
  const ref = refOf(it), cur = S.queue[S.qi];
  if (via === 'add'){ S.queue.push(it); renderPlayer(); qSave(); return toast(`“${it.title}” added to the queue · ${S.queue.length - S.qi - 1} up next`); }
  if (refOf(cur) === ref) return toast('Already playing');
  const old = S.queue.findIndex((q, i) => i > S.qi && refOf(q) === ref); if (old > 0) S.queue.splice(old, 1);   // it was further down: move it up rather than play it twice
  S.queue.splice(S.qi + 1, 0, it);
  if (via === 'next'){ renderPlayer(); qSave(); return toast(`“${it.title}” plays next`); }
  S.qi++; playCurrent();
  toast(`Playing “${it.title}” · ${S.qLabel || "your queue"} carries on after it`, 4000);
}
/* Nothing playing, but a list is waiting on Today to be resumed: add the file to that list, or play it on its own */
function qWaitAsk(it, label, opts, q){
  if (refOf(it) === refOf(q.it) && opts.via !== 'add') return startQueue(q.items, q.label, { at: q.at, pl: q.pl?.id, asked: true });   // it's the file the list stopped at: just resume
  S.qWait = { it, label, opts, q };
  let d = $('#qwaitdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'qwaitdlg'; document.body.appendChild(d); }
  const add = opts.via === 'add' || opts.via === 'next';
  d.innerHTML = `<h2>Add to “${esc(q.label)}”?</h2>
    <p>“${esc(q.label)}” is waiting to be resumed: ${q.done} of ${q.total} done, stopped in ${q.it.virtual ? '' : numLabel(q.it.num) + ' '}${esc(q.it.title)}.</p>
    <p class="mute" style="font-size:.86rem">${add ? `Add “${esc(it.title)}” to it and carry on, or start a new queue with it.` : `Play “${esc(it.title)}” now and carry on with the list after it, or play it on its own.`} On its own, the list stays on Today to resume, until you build a new queue of two or more files.</p>
    <div class="row" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn" data-act="qwaitsolo">${add ? 'Start a new queue' : 'Play just this'}</button>
      <button class="btn pri" data-act="qwaitjoin">${add ? '＋ Add and resume' : '▶ Play now, then the list'}</button></div>`;
  if (!d.open) d.showModal();
}
function qWaitGo(join){
  const w = S.qWait; $('#qwaitdlg')?.close(); S.qWait = null; if (!w) return;
  if (!join) return startQueue([w.it], w.label, { ...w.opts, solo: true });
  const { it, q } = w, via = w.opts.via, ref = refOf(it);
  const list = q.items.slice(), at = q.at;   // files before the stop point are already played and stay as they are
  for (let i = list.length - 1; i > at; i--) if (refOf(list[i]) === ref) list.splice(i, 1);   // a later copy moves rather than playing twice
  if (via === 'add') list.push(it);
  else if (via === 'next') list.splice(at + 1, 0, it);
  else list.splice(at, 0, it);
  startQueue(list, q.label, { at, pl: q.pl?.id, asked: true });
  if (via) toast(`“${it.title}” added · resuming ${q.label}`, 3500);
}
onAct({
  qwaitjoin: async () => qWaitGo(true),
  qwaitsolo: async () => qWaitGo(false),
  qresume: async () => { const q = qResumePlan(); if (!q) return toast('Nothing to resume'); startQueue(q.items, q.label, { at: q.at, pl: q.pl?.id, solo: true }); },
  qforget: async () => { qClear(); render(); },
});

/* ---------- skipping what was already played today ----------
   A file counts as played today when today's history has it finished (or 90% heard) — played on its own, from the
   catalog or from another playlist. Starting a queue that holds such files asks: skip them, or play everything
   (or skips them straight away with the "always" setting). While the queue plays, Next also passes over files
   finished elsewhere in the meantime. Resuming a stopped playlist doesn't ask: it starts where you stopped. */
function playedToday(it){
  if (!it) return false; const ref = refOf(it), today = localKey(new Date()), p = curProfile(); if (!p) return false;
  return allHistory(p).some(e => e.ref === ref && !e.live && localKey(new Date(e.at)) === today && (e.done || (e.dur && e.heard != null && e.heard >= e.dur * 0.9)));
}
const skipAlways = () => store.get(prefKey('skipplayed')) === '1';
/* Before a list starts: files that will open in Google's Drive player can't start by themselves, so say which ones,
   and offer to keep them offline first where Drive allows downloads (a copy kept on the device plays by itself). */
function viewerFiles(items){
  return [...new Map(items.filter(it => it.type === 'drive' && !it.missing && !hasCopy(it) && (it.noDownload || it.preferViewer || S.viewOnly.has(it.id))).map(it => [it.id, it])).values()];
}
function viewerWarn(items, label, opts, v){
  const go = () => startQueue(items, label, { ...opts, vwarned: true });
  const save = v.filter(it => !it.noDownload && !it.virtual), locked = v.length - save.length;
  if (store.get(prefKey('vwarn')) === 'off'){ toast(`${v.length} file${v.length === 1 ? '' : 's'} in this list will need a tap ▶ (Drive's player)`, 4000); return go(); }
  S.vwQ = { items, label, opts, save };
  let d = $('#vwdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'vwdlg'; document.body.appendChild(d); }
  const names = v.slice(0, 5).map(it => `<li>${it.virtual ? '' : numLabel(it.num) + ' '}${esc(it.title)} <span class="mute">· ${it.noDownload ? 'downloads turned off by its owner' : 'set to play in Drive\'s player'}</span></li>`).join('') + (v.length > 5 ? `<li class="mute">and ${v.length - 5} more</li>` : '');
  d.innerHTML = `<h2>${v.length} file${v.length === 1 ? '' : 's'} will need a tap</h2>
    <p>${v.length === 1 ? 'This opens' : 'These open'} in Google's Drive player, which the app can't start or move on from by itself. When ${v.length === 1 ? 'it comes' : 'each one comes'} up, tap ▶ in it; the list moves on with Next or the timer.</p>
    <ul class="skiplist">${names}</ul>
    ${save.length ? `<p class="mute" style="font-size:.86rem">Kept offline on this device, ${save.length === v.length ? (v.length === 1 ? 'it plays by itself' : 'they play by themselves') : save.length === 1 ? '1 of them plays by itself' : `${save.length} of them play by themselves`}${save.reduce((a, it) => a + (Number(it.size) || 0), 0) ? ` (${fmtBytes(save.reduce((a, it) => a + (Number(it.size) || 0), 0))})` : ''}.${locked ? ` ${locked} can't be kept: ${locked === 1 ? 'its owner has' : 'their owners have'} turned downloads off.` : ''}</p>`
      : `<p class="mute" style="font-size:.86rem">${v.length === 1 ? 'Its owner has' : 'Their owners have'} turned downloads off, so ${v.length === 1 ? 'it' : 'they'} can't be kept offline. Asking the owner to allow downloads, or putting your own copy in the folder, lets ${v.length === 1 ? 'it' : 'them'} play by ${v.length === 1 ? 'itself' : 'themselves'}.</p>`}
    <label class="cb"><input type="checkbox" id="vwoff"> Don't warn me again (a short note instead)</label>
    <div class="row" style="justify-content:flex-end;flex-wrap:wrap"><button class="btn" data-act="vwcancel">Not now</button>
      ${save.length ? `<button class="btn" data-act="vwgo">Start anyway</button><button class="btn pri" data-act="vwsave">⬇ Keep ${save.length} offline, then start</button>` : `<button class="btn pri" data-act="vwgo">▶ Start</button>`}</div>`;
  if (!d.open) d.showModal();
}
async function viewerGo(how){
  const q = S.vwQ; if ($('#vwoff')?.checked && how !== 'cancel'){ store.set(prefKey('vwarn'), 'off'); toast('Turned off: a short note shows instead. Turn it back on in Settings, next to Autoplay.', 4000); }
  $('#vwdlg')?.close(); S.vwQ = null; if (!q || how === 'cancel') return;
  if (how === 'save'){
    if (S.offline) return toast('You\'re offline: connect to keep copies from Drive', 4000);
    let ok = 0; S.batch = { n: q.save.length, i: 0, name: q.label || 'this list' };
    for (const it of q.save){ S.batch.i++; if (S.batch.stop) break; toast(`Keeping ${S.batch.i} of ${q.save.length} offline: ${it.title}…`, 60000);
      if (hasCopy(it) || await downloadCopy(it)){ ok++; delete it.preferViewer; S.viewOnly.delete(it.id); } }
    S.batch = null; toast(ok === q.save.length ? `Kept ${ok} offline ✓ · starting` : `${ok} of ${q.save.length} kept offline · starting`, 3500);
  }
  startQueue(q.items, q.label, { ...q.opts, vwarned: true });
}
onChange(async e => { if (e.target.id !== 'vwset') return false; store.set(prefKey('vwarn'), e.target.checked ? null : 'off'); return true; });
onAct({
  vwsave: async () => viewerGo('save'),
  vwgo: async () => viewerGo('go'),
  vwcancel: async () => viewerGo('cancel'),
});
function skipAsk(items, label, opts, done){
  const all = done.length === items.length;
  if (skipAlways() && !all){ toast(`Skipped ${done.length} played today`); return startQueue(items, label, { ...opts, asked: true, skip: true }); }
  S.skipQ = { items, label, opts };
  let d = $('#skipdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'skipdlg'; document.body.appendChild(d); }
  const names = done.slice(0, 4).map(it => `<li>${it.virtual ? '' : numLabel(it.num) + ' '}${esc(it.title)}</li>`).join('') + (done.length > 4 ? `<li class="mute">and ${done.length - 4} more</li>` : '');
  d.innerHTML = all
    ? `<h2>Already played today</h2><p>You've played all ${items.length} in ${esc(label || 'this list')} today.</p><ul class="skiplist">${names}</ul>
       <div class="row" style="justify-content:flex-end"><button class="btn" data-act="skipcancel">Not now</button><button class="btn pri" data-act="skipall">▶ Play them again</button></div>`
    : `<h2>${done.length} of ${items.length} played today</h2><p>Already played today in ${esc(label || 'this list')}:</p><ul class="skiplist">${names}</ul>
       <label class="cb"><input type="checkbox" id="skipalways"> Always skip them without asking</label>
       <div class="row" style="justify-content:flex-end"><button class="btn" data-act="skipall">Play all ${items.length}</button><button class="btn pri" data-act="skipdo">▶ Skip them · play ${items.length - done.length}</button></div>`;
  if (!d.open) d.showModal();
}
function skipGo(skip){
  const q = S.skipQ; $('#skipdlg')?.close(); S.skipQ = null; if (!q) return;
  if (skip && $('#skipalways')?.checked){ store.set(prefKey('skipplayed'), '1'); toast('Played files will be skipped without asking. Change it in Settings.', 4000); }
  startQueue(q.items, q.label, { ...q.opts, asked: true, skip });
}
onAct({
  skipdo: async () => skipGo(true),
  skipall: async () => skipGo(false),
  skipcancel: async () => { $('#skipdlg')?.close(); S.skipQ = null; },
});
onChange(async e => { if (e.target.id !== 'skipset') return false; store.set(prefKey('skipplayed'), e.target.checked ? '1' : null); toast(e.target.checked ? 'Played files will be skipped without asking' : 'You\'ll be asked each time'); return true; });

/* Autoplay: what happens when a file in a playlist ends (per profile).
   '0' straight away (the old behaviour) · '10'/'30'/'60' after a countdown · 'off' wait for a tap. */
const AUTONEXT_OPTS = [['0', 'On — next file starts right away'], ['10', 'On — after a 10-second pause'], ['30', 'On — after a 30-second pause'], ['60', 'On — after a 1-minute pause'], ['off', 'Off — stop after each file']];
const autoNextMode = () => { const v = store.get(prefKey('autonext')); return AUTONEXT_OPTS.some(o => o[0] === v) ? v : '0'; };
const autoNextSelect = id => `<select id="${id}" aria-label="Autoplay">${AUTONEXT_OPTS.map(([v, l]) => `<option value="${v}" ${v === autoNextMode() ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
function afterEnd(){
  if (S.sleep?.mode === 'file'){ sleepDone('end of the file'); return; }   // sleep timer: stop after this file
  const n = upNextIdx(), mode = autoNextMode();
  if (n < 0 || mode === '0') return next();
  S.upNext = { n, at: mode === 'off' ? 0 : Date.now() + Number(mode) * 1000, t: null };
  if (S.upNext.at) S.upNext.t = setInterval(() => { if (!S.upNext) return; if (Date.now() >= S.upNext.at){ next(); return; } renderUpNext(); }, 500);
  renderUpNext();
}
function clearUpNext(){ if (!S.upNext) return; clearInterval(S.upNext.t); S.upNext = null; const el = $('#upnext'); if (el){ el.hidden = true; el.innerHTML = ''; } }
function renderUpNext(){
  const el = $('#upnext'), u = S.upNext; if (!el || !u) return;
  const it = S.queue[u.n], name = esc(it?.title || ''), left = u.at ? Math.max(0, Math.ceil((u.at - Date.now()) / 1000)) : 0;
  const head = u.at ? `Up next in <b>${left} s</b>: “${name}”` : `✓ Finished. Autoplay is off — tap ▶ for the next one: “${name}”`;
  if (el.dataset.k === `${u.n}|${!!u.at}` && u.at){ const b = el.querySelector('.un-h b'); if (b){ b.textContent = left + ' s'; return; } }
  el.dataset.k = `${u.n}|${!!u.at}`;
  el.innerHTML = `<div class="un-h">${head}</div>
    <div class="row un-b"><button class="btn pri sm" data-act="upnextgo">▶ ${u.at ? 'Play now' : 'Play next'}</button>${u.at ? '<button class="btn sm" data-act="upnextwait">Wait</button>' : ''}
      <label class="un-set mute">Autoplay ${autoNextSelect('upnextsel')}</label></div>`;
  el.hidden = false;
}
onAct({
  upnextgo: async () => next(),
  upnextwait: async () => { if (!S.upNext) return; clearInterval(S.upNext.t); S.upNext.t = null; S.upNext.at = 0; renderUpNext(); },
});
onChange(async e => {
  if (e.target.id !== 'autonextset' && e.target.id !== 'upnextsel') return false;
  store.set(prefKey('autonext'), e.target.value === '0' ? null : e.target.value);
  toast('Autoplay ' + AUTONEXT_OPTS.find(o => o[0] === e.target.value)[1].replace(/^On/, 'on').replace(/^Off/, 'off') + ' (this profile)');
  if (e.target.id === 'upnextsel' && S.upNext){ const v = e.target.value; clearInterval(S.upNext.t); S.upNext.t = null;
    if (v === '0') return next(), true;
    S.upNext.at = v === 'off' ? 0 : Date.now() + Number(v) * 1000; if (S.upNext.at) S.upNext.t = setInterval(() => { if (!S.upNext) return; if (Date.now() >= S.upNext.at){ next(); return; } renderUpNext(); }, 500); renderUpNext(); }
  return true;
});

/* ---------- Sleep timer: stop after N minutes, at the end of this file, or at the end of the playlist.
   The sound fades over the last 30 seconds where the phone allows it (iPhones don't let pages change a video's
   volume, so there it simply pauses). Works for your files, Drive and YouTube. ---------- */
const SLEEP_OPTS = [[10, '10 minutes'], [20, '20 minutes'], [30, '30 minutes'], [45, '45 minutes'], [60, '1 hour'], [90, '1½ hours'], ['file', 'End of this file'], ['list', 'End of the playlist']];
function sleepSet(v){
  sleepClear(false);
  if (!v) { toast('Sleep timer off'); return; }
  S.sleep = typeof v === 'number' ? { mode: 'min', end: Date.now() + v * 60e3 } : { mode: v };
  S.sleep.t = setInterval(sleepTick, 1000); sleepTick();
  toast(typeof v === 'number' ? `Sleep timer: stops in ${v >= 60 ? (v / 60 + ' h').replace('1.5 h', '1½ h') : v + ' min'}` : v === 'file' ? 'Sleep timer: stops when this file ends' : 'Sleep timer: stops when the playlist ends');
}
function sleepClear(restore = true){
  if (!S.sleep) { sleepPaint(); return; }
  clearInterval(S.sleep.t); if (restore && S.sleep.faded) sleepVol(1); S.sleep = null; sleepPaint();
}
function sleepVol(f){
  const it = curItem(); f = Math.max(0, Math.min(1, f));
  try { if (it?.type === 'youtube') ytPlayer?.setVolume?.(Math.round(f * 100)); else $('#vid').volume = f; } catch {}
}
function sleepTick(){
  const z = S.sleep; if (!z) return;
  if (z.mode === 'list' && !curItem()) return sleepClear();
  if (z.mode === 'min'){
    const left = z.end - Date.now();
    if (left <= 30e3 && left > 0 && !isPaused()){ sleepVol(left / 30e3); z.faded = true; }
    if (left <= 0) return sleepDone();
  }
  sleepPaint();
}
function sleepDone(why){
  if (S.sleep?.mode === 'list' && why === 'end of the file') return;   // (only the 'file' mode stops at a file's end)
  mediaPause(); const faded = S.sleep?.faded; sleepClear(false); if (faded) setTimeout(() => sleepVol(1), 400);
  renderPlayer(); toast('Sleep timer — paused. Good night 🌙', 5000);
}
function sleepPaint(){
  const t = $('#sleeptxt'), b = $('#sleepbtn'); if (!t || !b) return;
  const z = S.sleep;
  t.textContent = !z ? '' : z.mode === 'file' ? 'file' : z.mode === 'list' ? 'list' : Math.max(1, Math.ceil((z.end - Date.now()) / 60e3)) + 'm';
  b.classList.toggle('on', !!z); b.setAttribute('aria-label', z ? `Sleep timer on: ${t.textContent}` : 'Sleep timer');
}
$('#vid')?.addEventListener('timeupdate', () => { if (S.sleep?.mode === 'min') sleepTick(); });   // keeps counting when the phone slows timers in the background
onAct({
  sleepmenu: async () => {
    let d = $('#sleepdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'sleepdlg'; document.body.appendChild(d); d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
    const z = S.sleep, cur = !z ? null : z.mode === 'min' ? null : z.mode;
    d.innerHTML = `<h3 style="margin:0 0 .3rem">🌙 Sleep timer</h3>
      <p class="mute" style="font-size:.85rem;margin:0 0 .7rem">${z ? (z.mode === 'min' ? `Stops in ${Math.max(1, Math.ceil((z.end - Date.now()) / 60e3))} min.` : z.mode === 'file' ? 'Stops when this file ends.' : 'Stops when the playlist ends.') : 'Pause playback after:'}</p>
      <div class="sleepgrid">${SLEEP_OPTS.map(([v, l]) => `<button class="btn ${cur === v ? 'pri' : ''}" data-act="sleepset" data-v="${v}">${l}</button>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;gap:.5rem;margin-top:.8rem">${z ? '<button class="btn" data-act="sleepset" data-v="0">Turn off</button>' : ''}<button class="btn" data-act="sleepx">Close</button></div>`;
    d.showModal();
  },
  sleepset: async b => { const v = b.dataset.v; $('#sleepdlg')?.close(); sleepSet(v === '0' ? null : /^\d+$/.test(v) ? Number(v) : v); },
  sleepx: async () => $('#sleepdlg')?.close(),
});

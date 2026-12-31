/* ---------- backup / restore ----------
   One self-contained .html file: readable in any browser without this website (links open
   Google Drive / YouTube directly), with the full player-config.json embedded for Restore. */
const driveFileUrl = id => `https://drive.google.com/file/d/${encodeURIComponent(id)}/view`;
const ytUrl = id => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
function itemUrl(it){ return !it ? '' : it.type === 'drive' ? driveFileUrl(it.id) : it.type === 'youtube' ? ytUrl(it.id) : ''; }
/* A catalog link (number ref or pasted URL) → { label, url } that works outside the player. */
function linkOut(link, cfg){
  if (!link) return null;
  if (link.url) return { label: link.url, url: link.url };
  const it = cfg.items.find(i => refOf(i) === link.ref) || S.dev.find(i => refOf(i) === link.ref);
  if (!it) return { label: String(link.ref).startsWith('local:') ? 'file saved on a device (not in Drive)' : 'file no longer in the library', url: '' };
  if (it.type === 'local') return { label: `${it.num} · on a device only: ${it.file || it.title}`, url: '' };
  return { label: `#${it.num} · ${it.title}${it.type === 'youtube' ? ' (YouTube)' : ''}`, url: itemUrl(it) };
}
const dateStamp = () => localKey(new Date());
function saveBlob(blob, name){
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
function backupHtml(cfg){
  const e = esc, A = (l) => l ? (l.url ? `<a href="${e(l.url)}" target="_blank" rel="noopener">${e(l.label)}</a>` : `<span class="m">${e(l.label)}</span>`) : '';
  const tagTxt = ci => [...(ci.when || []), ...(ci.where || []), ...(ci.pose || [])].map(k => TAG_LABEL[k] || k).join(', ');
  const byNum = n => cfg.items.find(i => i.num === n) || S.dev.find(d => d.num === n);
  const cat = (cfg.catalog?.sections || []).map(sec => `<h3>${e(sec.title)}</h3><table><tr><th>Part</th><th>Meditation</th><th>Link</th><th>Introduction</th><th>Alternate</th><th>When / where / position</th></tr>${sec.items.map(ci => `
    <tr><td>${e(ci.part || '')}</td><td><b>${e(ci.title)}</b>${ci.note ? `<div class="note">${e(ci.note)}</div>` : ''}</td><td>${A(linkOut(ci.link, cfg))}</td><td>${A(linkOut(ci.intro, cfg))}</td><td>${ci.alt ? `${e(ci.altLabel || 'Alternate')}: ${A(linkOut(ci.alt, cfg))}` : ''}</td><td>${e(tagTxt(ci))}</td></tr>`).join('')}</table>`).join('');
  const lib = cfg.items.slice().sort((a, b) => a.num - b.num).map(it => `<tr><td>#${it.num}</td><td>${e(it.title)}</td><td>${it.type === 'youtube' ? 'YouTube' : it.media === 'audio' ? 'Audio · Drive' : 'Drive'}${it.missing ? ' <span class="m">(removed from Drive)</span>' : ''}</td><td>${itemUrl(it) ? `<a href="${e(itemUrl(it))}" target="_blank" rel="noopener">open</a>` : ''}</td><td class="m">${e(it.file || it.name || '')}</td></tr>`).join('');
  const dev = S.dev.filter(isHere).sort((a, b) => a.dn - b.dn);
  const profs = cfg.profiles.map(p => `<h3>${e(p.name)}</h3>
    ${p.playlists.length ? `<p><b>Playlists</b></p><ul>${p.playlists.map(pl => `<li><b>${e(pl.name)}</b>: ${pl.items.map(n => { const it = byNum(n); const u = itemUrl(it); return u ? `<a href="${e(u)}" target="_blank" rel="noopener">${e(numLabel(n))} ${e(it.title)}</a>` : `${e(numLabel(n))}${it ? ' ' + e(it.title) : ''}`; }).join(' → ')}</li>`).join('')}</ul>` : '<p class="m">No playlists.</p>'}
    ${(p.programs || []).length ? `<p><b>Programs</b></p><ul>${p.programs.map(pg => `<li>${e(pg.title)} — ${pg.days} days from ${e(pg.start)} (${e(pg.when)})</li>`).join('')}</ul>` : ''}
    <p class="m">History: ${p.history.length} session${p.history.length === 1 ? '' : 's'} (kept in the data below for Restore).</p>`).join('');
  const json = JSON.stringify({ app: 'Meditation Player', kind: 'backup', v: 1, at: new Date().toISOString(), folderId: S.folderId, config: cfg }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Meditation Player backup ${dateStamp()}</title>
<style>body{font:15px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;max-width:1100px;margin:0 auto;padding:1rem;color:#1b1f33;background:#fbfaf6}
h1{font-size:1.5rem;margin:.2rem 0}h2{margin:1.8rem 0 .4rem;border-bottom:2px solid #e3d6ad;padding-bottom:.2rem}h3{margin:1.2rem 0 .3rem}
table{border-collapse:collapse;width:100%;font-size:.9rem}th,td{border:1px solid #ddd8c8;padding:.35rem .45rem;text-align:left;vertical-align:top}th{background:#f1ecdc}
.note{white-space:pre-wrap;color:#555;font-size:.85rem;margin-top:.25rem}.m{color:#777}a{color:#1d4ed8;word-break:break-word}.box{background:#fff;border:1px solid #e3d6ad;border-radius:8px;padding:.6rem .8rem}
@media(max-width:700px){table,tbody,tr,td,th{display:block}tr{border-bottom:2px solid #ddd8c8;margin-bottom:.4rem}th{display:none}td{border:0;padding:.15rem 0}}</style></head><body>
<h1>Meditation Player — backup</h1>
<p class="m">Saved ${e(new Date().toLocaleString())} · Drive folder: <a href="https://drive.google.com/drive/folders/${e(encodeURIComponent(S.folderId || ''))}" target="_blank" rel="noopener">open in Google Drive</a> · ${cfg.items.length} library files · ${cfg.profiles.length} profile${cfg.profiles.length === 1 ? '' : 's'}</p>
<div class="box">Links open the file in Google Drive or YouTube; you need access to them (sign in with the account they're shared with). To put everything back into the player: Settings → Backup → <b>Restore from a backup…</b> and choose this file.</div>
<h2>Catalog</h2>${cat || '<p class="m">No catalog.</p>'}
<h2>Library (numbers)</h2><table><tr><th>#</th><th>Title</th><th>Type</th><th>Link</th><th>File name</th></tr>${lib}</table>
${dev.length ? `<h2>Files on the device this backup was made from</h2><p class="m">These are saved in that browser only and are not part of the Drive folder — keep your own copies of them.</p><ul>${dev.map(d => `<li>${e(d.num)} · ${e(d.title)} <span class="m">(${e(d.file || '')})</span></li>`).join('')}</ul>` : ''}
<h2>Profiles</h2>${profs}
<script type="application/json" id="meditation-player-backup">${json}<\/script>
</body></html>`;
}
function backupCsv(cfg){
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lo = l => { const x = linkOut(l, cfg); return x ? [x.label, x.url] : ['', '']; };
  const rows = [['Section', 'Part', 'Title', 'When', 'Where', 'Position', 'Meditation', 'Meditation link', 'Introduction', 'Introduction link', 'Alternate label', 'Alternate', 'Alternate link', 'Notes']];
  for (const sec of cfg.catalog?.sections || []) for (const ci of sec.items)
    rows.push([sec.title, ci.part, ci.title, (ci.when || []).map(k => TAG_LABEL[k]).join(', '), (ci.where || []).map(k => TAG_LABEL[k]).join(', '), (ci.pose || []).map(k => TAG_LABEL[k]).join(', '),
      ...lo(ci.link), ...lo(ci.intro), ci.alt ? ci.altLabel || 'Alternate' : '', ...lo(ci.alt), ci.note]);
  return '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
}
/* Read a backup .html (or a raw player-config.json) → config object, or throw. */
async function readBackup(file){
  const text = await file.text();
  let data;
  if (/^\s*[{[]/.test(text)) data = JSON.parse(text);
  else {
    const el = new DOMParser().parseFromString(text, 'text/html').getElementById('meditation-player-backup');
    if (!el) throw new Error('this file isn\'t a Meditation Player backup');
    data = JSON.parse(el.textContent);
  }
  const cfg = data?.kind === 'backup' ? data.config : data;
  if (!cfg || !Array.isArray(cfg.items) || !Array.isArray(cfg.profiles)) throw new Error('no player data found in this file');
  return { cfg: normalizeCfg(JSON.parse(JSON.stringify(cfg))), at: data.at || cfg.updatedAt || '', folderId: data.folderId || '' };
}
async function restoreFrom(file){
  let b; try { b = await readBackup(file); } catch (e){ return toast('Couldn\'t read that file: ' + e.message, 6000); }
  const when = b.at ? new Date(b.at).toLocaleString() : 'unknown date';
  const other = b.folderId && b.folderId !== S.folderId ? '\n\nNote: this backup was made from a DIFFERENT Drive folder. Numbers point to that folder\'s files; files not in this folder will show as removed until you sync.' : '';
  if (!confirm(`Restore the backup from ${when}?\n\nIt has ${b.cfg.items.length} library files, ${b.cfg.catalog?.sections?.length || 0} catalog sections and ${b.cfg.profiles.length} profile(s). It REPLACES the catalog, library numbers, playlists, programs and history for everyone using this folder.\n\nGoogle Drive also keeps older versions of player-config.json if you need to undo.${other}`)) return;
  const ok = await saveCfg(cfg => { for (const k of Object.keys(cfg)) delete cfg[k]; Object.assign(cfg, b.cfg); });
  if (ok){
    if (!S.cfg.profiles.some(p => p.id === S.profileId)) S.profileId = S.cfg.profiles[0]?.id || null;
    toast('Backup restored', 4000); render();
  }
}
/* ---------- colour schemes ----------
   Per profile on this device (so each family member keeps theirs on a shared phone). Before a
   profile is chosen, the last one used on this device applies. */
const THEMES = [
  { k: 'auto', name: 'Auto', bg: 'linear-gradient(90deg,#0b0f2a 50%,#fbf7ee 50%)', ink: '#888', acc: '#e9c46a', meta: null },
  { k: 'night', name: 'Night sky', bg: '#0b0f2a', ink: '#eef0fb', acc: '#e9c46a', meta: '#0b0f2a' },
  { k: 'ivory', name: 'Ivory', bg: '#fbf7ee', ink: '#1d2536', acc: '#0f7c86', meta: '#fbf7ee' },
  { k: 'dawn', name: 'Dawn', bg: '#fbf0ec', ink: '#2b1f2c', acc: '#a23d4e', meta: '#fbf0ec' },
  { k: 'forest', name: 'Forest', bg: '#0c1912', ink: '#ecf3ec', acc: '#dcc77f', meta: '#0c1912' },
  { k: 'saffron', name: 'Saffron', bg: '#1d0e12', ink: '#f8ede6', acc: '#f4b740', meta: '#1d0e12' },
  { k: 'contrast', name: 'High contrast', bg: '#000', ink: '#fff', acc: '#ffd400', meta: '#000000' }
];
const themeKey = () => S.profileId ? `fp_theme_${S.folderId}_${S.profileId}` : 'fp_theme_last';
const curTheme = () => { const k = store.get(themeKey()) || store.get('fp_theme_last') || 'auto'; return THEMES.some(t => t.k === k) ? k : 'auto'; };
function applyTheme(){
  const k = curTheme(), t = THEMES.find(x => x.k === k);
  if (k === 'auto') document.documentElement.removeAttribute('data-theme'); else document.documentElement.dataset.theme = k;
  const meta = t.meta || (matchMedia('(prefers-color-scheme: light)').matches ? '#fbf7ee' : '#0b0f2a');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', meta);
  applyHl();
  if (typeof applyLook === 'function') applyLook();
}
/* ---------- selected highlight: how the chosen tab, chip or option is marked ----------
   Bright = the scheme's full accent (the original look). The rest are a soft tint with an outline.
   d = colour on dark schemes, l = on light ones. Per profile on this device, like the colour scheme. */
const HLS = [
  { k: 'soft', name: 'Soft accent' }, { k: 'bright', name: 'Bright accent' },
  { k: 'indigo', name: 'Indigo', d: '#a3abff', l: '#4650c0' }, { k: 'teal', name: 'Teal', d: '#6fd3c8', l: '#0e7470' },
  { k: 'sky', name: 'Sky', d: '#93cdf7', l: '#1d679f' }, { k: 'lavender', name: 'Lavender', d: '#c9b0f5', l: '#6b43a0' },
  { k: 'rose', name: 'Rose', d: '#f4a3b8', l: '#b0385a' }, { k: 'sage', name: 'Sage', d: '#a8d5a0', l: '#3d7339' },
  { k: 'copper', name: 'Copper', d: '#eeac86', l: '#a34f27' }, { k: 'silver', name: 'Silver', d: '#d4d8ea', l: '#4a5068' }
];
const hlKey = () => S.profileId ? `fp_hl_${S.folderId}_${S.profileId}` : 'fp_hl_last';
const curHl = () => { const k = store.get(hlKey()) || store.get('fp_hl_last') || 'soft'; return HLS.some(h => h.k === k) ? k : 'soft'; };
const hlLight = () => { const th = curTheme(); return th === 'ivory' || th === 'dawn' || (th === 'auto' && matchMedia('(prefers-color-scheme: light)').matches); };
function hlColour(h){ return h.k === 'soft' ? 'var(--gold)' : hlLight() ? h.l : h.d; }
function applyHl(){
  const r = document.documentElement.style, h = HLS.find(x => x.k === curHl()), props = ['--sel-bg', '--sel-ink', '--sel-bd', '--sel-ring', '--sel-glow'];
  if (h.k === 'bright'){ props.forEach(x => r.removeProperty(x)); ['--act-bg', '--act-ink'].forEach(x => r.removeProperty(x)); delete document.documentElement.dataset.hlx; return; }
  document.documentElement.dataset.hlx = h.k;   // turns on the button and link rules in app.css
  const c = hlColour(h), mix = (n) => CSS.supports?.('color', 'color-mix(in srgb, red 50%, transparent)') ? `color-mix(in srgb, ${c} ${n}%, transparent)` : h.k === 'soft' ? 'var(--gold-soft)' : c + Math.round(n * 2.55).toString(16).padStart(2, '0');
  const bd = mix(hlLight() ? 45 : 55);
  r.setProperty('--sel-bg', mix(hlLight() ? 13 : 17)); r.setProperty('--sel-ink', c); r.setProperty('--sel-bd', bd);
  r.setProperty('--sel-ring', `inset 0 0 0 1px ${bd}`); r.setProperty('--sel-glow', `inset 0 0 0 1px ${bd}`);
  // main buttons (▶ Start, Save…): a solid button in the chosen colour, a little quieter than the original gold
  const cm = CSS.supports?.('color', 'color-mix(in srgb, red 50%, transparent)'), m = (x, n, w) => cm ? `color-mix(in srgb, ${x} ${n}%, ${w})` : x;
  if (hlLight()){ r.setProperty('--act-bg', `linear-gradient(135deg, ${c}, ${m(c, 80, 'black')})`); r.setProperty('--act-ink', '#fff'); }
  else if (h.k === 'soft'){ r.setProperty('--act-bg', `linear-gradient(135deg, ${m(c, 86, 'var(--bg)')}, ${m(c, 70, 'var(--bg)')})`); r.setProperty('--act-ink', 'var(--acc-ink)'); }
  else { r.setProperty('--act-bg', `linear-gradient(135deg, ${m(c, 90, 'white')}, ${m(c, 80, 'var(--bg)')})`); r.setProperty('--act-ink', '#14162b'); }
}
function setHl(k){ if (S.profileId) store.set(hlKey(), k); store.set('fp_hl_last', k); applyHl(); }
try { matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => applyTheme()); } catch {}
function setTheme(k){
  if (S.profileId) store.set(themeKey(), k);
  store.set('fp_theme_last', k);
  applyTheme();
}
function viewSettings(p){
  return `<div class="row foldallbar"><span class="mute">Tap a section to open it</span><span style="flex:1"></span><button class="linkbtn" data-act="foldall" data-open="1">Open all</button><button class="linkbtn" data-act="foldall" data-open="0">Fold all</button></div>
  <div class="card"><h2>Profile</h2>
    <p class="big">${esc(p.name)}</p>
    <div class="row"><button class="btn" data-act="switchprofile">Switch profile</button><button class="btn" data-act="renameprofile">Rename</button><button class="btn danger" data-act="deleteprofile">Delete profile</button></div>
  </div>
  <div class="card"><h2>Playlists</h2>${!pipOK() && pipHomeApp() ? `<p class="mute" style="font-size:.85rem">Picture in Picture: the iPhone doesn't allow it in the home-screen app. Open the site in Safari to use it (the ⧉ button appears there).</p>` : ''}${pipOK() ? `<label class="cb"><input type="checkbox" id="pipautoset" ${pipAutoOn() ? 'checked' : ''}> When I leave the app while one of my videos is playing, keep it floating (Picture in Picture) <span class="mute">— this device; not for YouTube or Google's Drive player, and the phone may not allow it</span></label>` : ''}
    <label>Autoplay <span class="mute">— in a playlist, play the next file by itself (this profile)</span> ${autoNextSelect('autonextset')}</label><label class="cb"><input type="checkbox" id="skipset" ${skipAlways() ? 'checked' : ''}> When a playlist starts, skip what I've already played today without asking <span class="mute">(this profile)</span></label><label class="cb"><input type="checkbox" id="vwset" ${store.get(prefKey('vwarn')) !== 'off' ? 'checked' : ''}> Before a list starts, tell me which files will need a tap in Drive's player <span class="mute">(this profile)</span></label>
    <p class="mute" style="font-size:.82rem;margin:.2rem 0 0">Off: you're asked each time a playlist has files you finished today.</p></div>
  ${ytSettingsCard()}
  <div class="card"><h2>Phone voice</h2><div class="vpicker">${voicePickerHTML()}</div></div>
  <div class="card"><h2>Family link</h2>
    <p class="mute">Send this to family so the app opens straight to this folder. They still sign in with their own Google account.</p>
    <div class="row"><button class="btn pri" data-act="copylink">Copy family link</button><button class="btn" data-act="changefolder">Change folder</button></div>
  </div>
  <div class="card"><h2>Appearance</h2>
    <p class="mute">How the app looks for ${esc(p.name)} on this device. Colours: Auto follows the device's light or dark setting.</p>
    ${lookSettingsHTML()}
    <div class="seglbl">Navigation</div>
    <div class="navpick" role="group" aria-label="Navigation">${[['classic', 'Classic', 'Play · Library · Playlists · Breathe · Me'], ...Object.entries(NAVS).map(([k, v]) => [k, v.name, v.tabs.map(t => t[1]).join(' · ')]), ['simple', 'Simple', 'One screen of big buttons, no tabs']].map(([k, l, d]) => `<button data-act="setnav" data-k="${k}" aria-pressed="${navStyle() === k}"><b>${l}</b><span>${d}</span></button>`).join('')}</div>
    <p class="mute" style="font-size:.82rem;margin:.3rem 0 .2rem">Chosen per person on this device, so Aai can have Simple while you keep another.</p>
    <div class="seglbl">${navStyle() === 'classic' ? 'Home screen' : 'Catalog page'}</div>
    <div class="seg" role="group" aria-label="Home screen">${[['classic', 'Classic'], ['today', 'Today'], ['shelves', 'Shelves'], ['journey', 'Journey'], ['simple', 'Simple · number pad']].map(([k, l]) => `<button data-act="setlayout" data-k="${k}" aria-pressed="${homeLayout() === k}">${l}</button>`).join('')}</div>
    <div class="seglbl">Open the player in</div>
    ${plLayout() === 'F' ? `<p class="mute" style="font-size:.82rem;margin:0 0 .5rem">The Full screen player opens by itself. Calm view (night sky and breathing) is under More on the player. To open straight into Calm view instead, choose the Calm or Tools at hand player layout.</p>`
      : `<div class="seg" role="group" aria-label="Open the player in">${[['standard', 'The player layout'], ['calm', 'Calm view (night sky)']].map(([k, l]) => `<button data-act="setpstyle" data-k="${k}" aria-pressed="${(calmPref() ? 'calm' : 'standard') === k}">${l}</button>`).join('')}</div>`}
    <div class="seglbl">Colours</div>
    <div class="themes" role="group" aria-label="Colour scheme">${THEMES.map(t => `<button data-act="theme" data-k="${t.k}" aria-pressed="${curTheme() === t.k}"><span class="sw" style="background:${t.bg};color:${t.ink}"><b>Aa</b><i style="background:${t.acc}"></i></span>${t.name}</button>`).join('')}</div>
    <div class="seglbl">Selected highlight</div>
    <p class="mute" style="font-size:.82rem;margin:0 0 .35rem">Colours the tab or option you've picked, the main buttons and links. Bright accent keeps the original look.</p>
    <p class="row" style="gap:.5rem;margin:0 0 .5rem" aria-hidden="true"><button class="btn sm pri" tabindex="-1">▶ Start</button><button class="linkbtn" tabindex="-1">A link</button></p>
    <div class="hlpick" role="group" aria-label="Selected highlight">${HLS.map(h => `<button data-act="sethl" data-k="${h.k}" aria-pressed="${curHl() === h.k}"><span class="hlsw" style="${h.k === 'bright' ? 'background:var(--pri-bg)' : h.k === 'soft' ? 'background:var(--gold-soft);box-shadow:inset 0 0 0 1.5px var(--gold)' : `background:${hlColour(h)}`}" aria-hidden="true"></span>${h.name}</button>`).join('')}</div>
  </div>
  ${ptOpenCardHTML(p)}
  ${typeof vxCardHTML === 'function' ? vxCardHTML() : ''}
  ${viewFocus()}
  <div class="card"><h2>Backup</h2>
    <p class="mute">Download everything — catalog with links, notes and icons, the numbered library, every profile's playlists, programs and history — as one file you keep anywhere (email it to yourself, save it in iCloud or Drive). It opens in any web browser, even without this website, with clickable links to every meditation.</p>
    <div class="row"><button class="btn pri" data-act="backup">⬇ Download backup</button><button class="btn" data-act="backupdrive" ${S.offline ? 'disabled' : ''}>Save a dated copy in the Drive folder</button><button class="btn" data-act="backupcsv">Catalog as spreadsheet (.csv)</button><button class="btn" data-act="restore">Restore from a backup…</button></div>
    ${S.lastDriveBackup ? `<p class="ok" style="font-size:.88rem">Saved “${esc(S.lastDriveBackup.name)}” in the Drive folder${S.lastDriveBackup.link ? ` · <a href="${esc(S.lastDriveBackup.link)}" target="_blank" rel="noopener">open</a>` : ''}.</p>` : ''}
    <input type="file" id="restorepick" accept=".html,.htm,.json,text/html,application/json" style="display:none">
  </div>
  <div class="card"><h2>Account</h2>
    <p class="mute">Library: ${S.cfg.items.length} videos · ${S.cfg.profiles.length} profiles${S.cfg.updatedAt ? ' · last saved ' + new Date(S.cfg.updatedAt).toLocaleString() : ''}</p>
    <button class="btn danger" data-act="signout">Sign out</button>
    <p class="mute appver" style="font-size:.8rem;margin-top:.8rem">App version ${esc((document.querySelector('script[src*="js/core.js"]')?.getAttribute('src').match(/v=(\w+)/) || [])[1] || '?')}</p>
  </div>`;
}
/* ---------- playback speed ----------
   One speed per profile on this device. Applies to Drive streams, offline copies, device files
   (the browser's player, pitch kept) and YouTube (its own player; it rounds to rates it supports).
   Restricted Drive files in Drive's own embedded player can't be controlled from here. */
const RATES = [0.5, 0.75, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2];
const rateKey = () => `fp_rate_${S.folderId}_${S.profileId}`;
const curRate = () => { const f = fileRate(curItem()); if (f) return f; const r = Number(store.get(rateKey())); return RATES.includes(r) ? r : 1; };
const rateLabel = r => (r === 1 ? '1' : String(r).replace(/^0\./, '.')) + '×';
function applyRate(){
  const r = curRate(), v = $('#vid');
  v.defaultPlaybackRate = r; if (v.playbackRate !== r) v.playbackRate = r;
  v.preservesPitch = v.mozPreservesPitch = v.webkitPreservesPitch = true;
  try { if (curItem()?.type === 'youtube') ytPlayer?.setPlaybackRate?.(r); } catch {}
}
function setRate(r){
  const it0 = curItem();
  if (fileRate(it0)){ const m = fileRates(); m[refOf(it0)] = r; store.set(fileRateKey(), JSON.stringify(m)); }
  else store.set(rateKey(), r === 1 ? null : String(r));
  applyRate(); renderRate();
  const it = curItem(), inViewer = it && !$('#drvframe').hidden;
  if (inViewer) toast("This file plays in Google Drive's own player — use the ⚙ speed setting inside it", 5000);
  else if (it?.type === 'youtube'){
    setTimeout(() => { try { const got = ytPlayer?.getPlaybackRate?.(); if (got && got !== r) toast(`YouTube plays this video at ${got}× — the closest it supports`, 4000); } catch {} }, 600);
  }
}
function renderRate(){
  const r = curRate(), sel = $('#ratesel');
  if (!sel) return;
  if (!sel.options.length) sel.innerHTML = RATES.map(x => `<option value="${x}">${rateLabel(x)}</option>`).join('');
  sel.value = String(r);
  sel.closest('.ratebtn').classList.toggle('on', r !== 1);
  const pin = $('#ratepin'); if (pin){ const on = !!fileRate(curItem()); pin.setAttribute('aria-pressed', on); pin.classList.toggle('on', on); pin.title = on ? 'This file keeps its own speed — tap to use the usual speed' : 'Keep this speed for this file only'; }
}
function meSwitch(){
  return `<div class="mesw" role="group" aria-label="Me">${[['history', 'History'], ['journal', 'Journal'], ['settings', 'Settings']].map(([k, l]) => `<button data-act="tab" data-tab="${k}" class="${S.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>${curLook() === 'modern' && S.tab === 'history' ? mMeHeader() : ''}`;
}
/* ---------- lock screen, Control Center, headphones and car buttons (Media Session) ----------
   Works for files this app plays itself (Drive streams, offline copies, device files).
   YouTube and Drive's own player run inside their own frames, which show their own controls. */
const MS = 'mediaSession' in navigator ? navigator.mediaSession : null;
const vidMode = () => { const it = curItem(); return !!it && it.type !== 'youtube' && $('#drvframe').hidden; };
function mediaPlay(){ const it = curItem(); if (!it) return; if (it.type === 'youtube') { try { ytPlayer?.playVideo?.(); } catch {} } else $('#vid').play().catch(() => {}); }
function mediaPause(){ const it = curItem(); if (!it) return; if (it.type === 'youtube') { try { ytPlayer?.pauseVideo?.(); } catch {} } else $('#vid').pause(); }
function mediaSeekBy(sec){
  const it = curItem(); if (!it) return;
  if (it.type === 'youtube'){ try { ytPlayer.seekTo(Math.max(0, (ytPlayer.getCurrentTime?.() || 0) + sec), true); } catch {} return; }
  const v = $('#vid'); if (!v.getAttribute('src')) return;
  v.currentTime = Math.max(0, Math.min((v.duration || 1e9) - 0.5, v.currentTime + sec));
}
function isPaused(){ const it = curItem(); if (!it) return true; if (it.type === 'youtube'){ try { return ytPlayer?.getPlayerState?.() !== 1; } catch { return true; } } return $('#vid').paused; }
function setupMediaSession(){
  if (!MS) return;
  const h = (a, f) => { try { MS.setActionHandler(a, f); } catch {} };
  h('play', () => mediaPlay());
  h('pause', () => mediaPause());
  h('stop', () => stopPlayer());
  h('previoustrack', () => S.qi > 0 ? prev() : mediaSeekBy(-1e9));
  h('nexttrack', () => next());
  h('seekbackward', d => mediaSeekBy(-(d?.seekOffset || 15)));
  h('seekforward', d => mediaSeekBy(d?.seekOffset || 15));
  h('seekto', d => { if (!vidMode()) return; const v = $('#vid'); if (d.fastSeek && v.fastSeek) v.fastSeek(d.seekTime); else v.currentTime = d.seekTime; });
}
function updateMediaSession(){
  if (!MS) return;
  const it = curItem();
  if (!it){ try { MS.metadata = null; MS.playbackState = 'none'; } catch {} return; }
  const base = new URL('icons/', location.href).href;
  try {
    MS.metadata = new MediaMetadata({ title: it.title, artist: S.qLabel && S.qLabel !== it.title ? S.qLabel : 'Meditation Player',
      album: `${it.virtual ? '' : '#' + it.num + ' · '}${curProfile()?.name || ''}`,
      artwork: [{ src: base + 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: base + 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
  } catch {}
  syncMediaState();
  refreshArtwork();
}
function syncMediaState(){
  syncImm();
  if (!MS) return;
  try { MS.playbackState = curItem() ? (isPaused() ? 'paused' : 'playing') : 'none'; } catch {}
  if (vidMode()){ const v = $('#vid'); if (isFinite(v.duration) && v.duration > 0) try { MS.setPositionState({ duration: v.duration, position: Math.min(v.currentTime, v.duration), playbackRate: v.playbackRate || 1 }); } catch {} }
}
/* ---------- continue where you left off ----------
   Per profile on this device: the last position in each file (kept for 30 days, 40 files).
   Nothing is kept for the first 30 s or once you're within the last 30 s / 95 %. */
const posKey = () => `fp_pos_${S.folderId}_${S.profileId}`;
function posMap(){ try { return JSON.parse(store.get(posKey()) || '{}') || {}; } catch { return {}; } }
function savePos(it, t, d){
  if (!it || !S.profileId || !isFinite(t)) return;
  const m = posMap(), ref = refOf(it);
  d = isFinite(d) && d > 0 ? d : null;
  if (t < 30 || (d && (t > d - 30 || t / d > 0.95))){ if (m[ref]){ delete m[ref]; placeMark('pos', ref, null); } }
  else { m[ref] = { t: Math.round(t), d: d ? Math.round(d) : null, at: Date.now(), title: it.title }; placeMark('pos', ref, m[ref]); }
  Object.keys(m).sort((a, b) => m[b].at - m[a].at).slice(40).forEach(k => delete m[k]);
  store.set(posKey(), JSON.stringify(m));
}
function clearPos(ref){ const m = posMap(); if (m[ref]){ delete m[ref]; store.set(posKey(), JSON.stringify(m)); placeMark('pos', ref, null); } }
function getPos(it){ const x = it && posMap()[refOf(it)]; return x && Date.now() - x.at < 30 * 864e5 ? x : null; }
function notePos(){
  const it = curItem(); if (!it) return;
  if (it.type === 'youtube'){ try { const st = ytPlayer?.getPlayerState?.(); if (st === 1 || st === 2) savePos(it, ytPlayer.getCurrentTime(), ytPlayer.getDuration()); } catch {} return; }
  if (!$('#drvframe').hidden) return;
  const v = $('#vid'); if (v.getAttribute('src') && v.readyState > 0 && !S.startAt) savePos(it, v.currentTime, v.duration);
}
const fmtClock = sec => fmtDur(sec * 1000);
/* The newest unfinished file, for the "Continue" card. */
function continueEntry(){
  const m = posMap();
  for (const [ref, x] of Object.entries(m).sort((a, b) => b[1].at - a[1].at)){
    if (Date.now() - x.at > 7 * 864e5) break;
    const [type, ...rest] = ref.split(':'), id = rest.join(':');
    let it = itemByRef(ref);
    if (!it && (type === 'youtube' || type === 'drive') && !S.offline) it = { type, id, title: x.title, num: '↗', virtual: true, media: 'video' };
    if (!it || !(it.virtual ? !S.offline : playable(it))) continue;
    return { ref, it, x };
  }
  return null;
}
function continueCard(){
  const r = qResume(), c = continueEntry();
  if (r && (!c || r.refs.includes(c.ref) || r.at >= c.x.at - 60e3)){ const h = qResumeCard(); if (h) return h; }
  if (!c) return '';
  const pct = c.x.d ? Math.round(100 * c.x.t / c.x.d) : 0;
  return `<div class="card contcard"><div class="row" style="flex-wrap:nowrap;gap:.8rem">
    <div style="flex:1;min-width:0"><h2 style="margin:0 0 .2rem">Continue where you left off</h2>
      <div class="big serif conttitle">${esc(c.it.title)}</div>
      <div class="mute" style="font-size:.86rem">${c.it.virtual ? '' : '#' + esc(String(c.it.num)) + ' · '}stopped at ${fmtClock(c.x.t)}${c.x.d ? ' of ' + fmtClock(c.x.d) : ''} · ${relDay(c.x.at)}${placeFrom(c.x)}</div>
      ${pct ? `<div class="contbar" aria-hidden="true"><i style="width:${pct}%"></i></div>` : ''}</div>
    <div style="display:grid;gap:.4rem;flex:none"><button class="btn pri" data-act="contplay" data-ref="${esc(c.ref)}">▶ Continue</button>
      <button class="btn sm" data-act="contclear" data-ref="${esc(c.ref)}" title="Forget this position">Not now</button></div></div></div>`;
}
function startOver(){
  const it = curItem(); if (!it) return;
  clearPos(refOf(it)); S.resumed = null; S.startAt = 0;
  if (it.type === 'youtube'){ try { ytPlayer.seekTo(0, true); } catch {} }
  else { const v = $('#vid'); v.currentTime = 0; if (S.sess) S.sess.lastT = null; }
  renderPlayer();
}
function renderPlayer(){
  setTimeout(() => { try { wordsPaint(); } catch {} }, 0);   // the Words panel follows the current file
  const it = curItem();
  markNowPlaying();
  if (!it){ $('#player').hidden = true; updateMediaSession(); return; }
  $('#now').innerHTML = `<span class="num">${it.num}</span> <b>${esc(it.title)}</b>${S.fromCopy ? ' <span class="src offl" title="Playing the copy kept on this device">on this device</span>' : ''} <span class="mute">· ${S.qi + 1} of ${S.queue.length}${S.qLabel && S.qLabel !== it.title ? ' · ' + esc(S.qLabel) : ''}</span>`;
  document.querySelectorAll('#player .focusbtn').forEach(b => { b.hidden = !focusReady(); });
  if (S.resumed && S.resumed.ref === refOf(it)) $('#now').innerHTML += ` <button class="btn sm resumechip" data-act="startover" title="Play from the beginning">Continued from ${fmtClock(S.resumed.t)} · Start over</button>`;
  { const lb = $('#loopbtn'); lb.setAttribute('aria-pressed', !!S.loop); lb.classList.toggle('on', !!S.loop); lb.title = S.loop ? 'Loop is on' : 'Loop'; }
  const skipped = i => S.qRun?.skip && i !== S.qi && playedToday(S.queue[i]);   // stays in the queue, dimmed; ▶ still plays it
  { const later = S.queue.slice(S.qi + 1).map((q, k) => S.qi + 1 + k), up = later.filter(i => !skipped(i)).length, sk = later.length - up, sm = $('#queuebox summary');
    if (sm) sm.textContent = up > 0 ? `Up next · ${up}${sk ? ` · ${sk} skipped` : ''}` : sk ? `Queue · ${sk} skipped` : S.queue.length > 1 ? 'Queue' : 'Queue · just this one'; }
  renderRate(); renderFavBtn();
  updateMediaSession();
  $('#queue').innerHTML = S.queue.map((q, i) => `<li class="${i === S.qi ? 'cur' : ''}${skipped(i) ? ' qskip' : ''}" data-i="${i}"><span class="num">${q.num}</span><span class="t"><span class="qt">${esc(q.title)}</span>${skipped(i) ? `<small class="qskiptag">✓ played today · ${i > S.qi ? 'will be skipped' : 'skipped'}</small>` : ''}</span><button class="btn sm" data-act="jump" data-i="${i}" aria-label="Play ${esc(q.title)}">▶</button>${S.queue.length > 1 ? `<button class="btn sm qdel" data-act="qremove" data-i="${i}" aria-label="Remove ${esc(q.title)} from the queue" title="Remove from the queue">✕</button>` : ''}${S.queue.length > 1 ? `<button class="drag" data-drag="queue" data-i="${i}" aria-label="Reorder: drag, or use the arrow keys"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></button>` : ''}</li>`).join('');
  playerChrome();
}


/* ---------- selected highlight buttons (registered with events.js) ---------- */
onAct({
  sethl: async b => { setHl(b.dataset.k); render(); },
});

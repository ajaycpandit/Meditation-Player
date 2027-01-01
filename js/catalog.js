/* ======================================================================
   CATALOG — shared by the whole family, saved in player-config.json.
   Links point at a library file by identity (type:id), so renumbering
   a file never breaks the catalog.
   ====================================================================== */
/* Sections added after the first catalog (from Ajay's "Original Systematic Inner Work" chart). New catalogs start with
   them; existing ones get each set once (catalog.added), in front of their sections, never touching what's there.
   Deleting one of these sections later keeps it deleted. */
const CATALOG_ADDS = [
  { key: 'innerwork-1', sections: [
    { title: 'Basic Innerwork', tag: '', items: ['Karma Clearing', 'Energy Clearing', 'DNA Activation & Repair', 'DM DF Balancing', 'Telepathy'] },
    { title: 'Advanced Innerwork', tag: '', items: ['Meet My Twin', 'Breaking Soul Contract', 'Rewire Suppressed Emotions', 'Merkabah', 'Reprogram Subconscious', 'Inner Child Chakra Healing'] },
    { title: 'Super Advanced Innerwork', tag: '', items: ['Magical Prayer', 'Magical Reunion', '12 Chakra Activation', 'Quantum Shift', 'Timeline Cleansing'] } ] },
];
function catalogAdds(cfg){
  const c = cfg.catalog; if (!c) return 0; c.added = Array.isArray(c.added) ? c.added : [];
  let n = 0;
  for (const a of CATALOG_ADDS){
    if (c.added.includes(a.key)) continue;
    const have = new Set(c.sections.map(s => s.title.trim().toLowerCase()));
    const secs = a.sections.filter(s => !have.has(s.title.toLowerCase())).map(s => ({ id: uid(), title: s.title, tag: s.tag, items: s.items.map((t, i) => newCI(String(i + 1), t)) }));
    c.sections.unshift(...secs); c.added.push(a.key); n += secs.length;
    if (secs.length) autoLinkCatalog({ items: cfg.items, catalog: { sections: secs } });   // link to library files with matching names, these sections only
  }
  return n;
}
const CATALOG_SEED = [
  { title: 'Shared Field Master Class', tag: '', items: [
    ['sf-1', 'Part 1', 'Shared Field Part 1'], ['sf-2', 'Part 2', 'Shared Field Part 2'], ['sf-3', 'Part 3', 'Shared Field Part 3'],
    ['sf-4', 'Part 4', 'Shared Field Part 4'], ['sf-5', 'Part 5', 'Shared Field Part 5'], ['sf-6', 'Part 6', 'Shared Field Part 6'],
    ['sf-7ab', '7A & 7B', 'Shared Field Part 7A & 7B'], ['sf-8a', '8A', 'Shared Field Part 8A'],
    ['sf-dmdf', 'DMDF', 'Shared Field DMDF Manifestation'], ['sf-88', '88', '88 Portal Instant Energy Shift'],
    ['sf-9', 'Part 9', 'Shared Field Part 9'], ['sf-10', 'Part 10', 'Shared Field Part 10'], ['sf-11', 'Part 11', 'Shared Field Part 11'] ] },
  { title: 'Subliminal Meditations', tag: '', items: [
    'Alignment with God', 'Releasing Old Energies', 'Sacred Union', 'High Frequency Activation', 'DM DF Alignment Frequency Activation',
    'Complete Cleansing Package', 'Special Protection', 'Light Code Transmission', 'Sacred Codes', 'Merkabah Protection', 'Womb Healing',
    'Violet Flame Protection', 'Sacred Intimacy', 'Protecting Energy Leaks, Raising Union Frequency & Secret Codes',
    'Ultimate Wish Fulfilment & Protection from Mind Manipulation', 'Complete Protection',
    'Mastery of Neutralized Energies, Heal Blockages, Sexual Traumas, Inner Child Traumas', 'Cleanse, Pluck & Timeline Collapse',
    '8/8 Portal Highest Timeline Activation, Abundance & Nighttime Protection', 'Sophia Frequency', 'Fully Awakened Divine Masculine',
    'Release Push Pull Dynamics', 'Magical Permanent Harmonious Reunion'
  ].map((t, i) => [`sub-${i + 1}`, `Part ${i + 1}`, t]) }
];
const WHEN = [['morning', 'Morning'], ['evening', 'Evening']];
const WHERE = [['home', 'At home'], ['away', 'Away']];
const POSE = [['sit', 'Sitting'], ['lie', 'Lying down']];
const TAG_LABEL = Object.fromEntries([...WHEN, ...WHERE, ...POSE]);
const svg = (d, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICONS = {
  morning: svg('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M5.3 18.7l1.6-1.6M17.1 6.9l1.6-1.6"/>'),
  evening: svg('<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>'),
  home: svg('<path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5h4v5"/>'),
  away: svg('<path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"/>'),
  sit: svg('<circle cx="12" cy="4.6" r="2.1"/><path d="M9.2 13.2 12 7.4l2.8 5.8"/><path d="M5.5 13.6c2 .2 3.4-.1 4.4-1M18.5 13.6c-2 .2-3.4-.1-4.4-1"/><path d="M3.5 18.5c2.4-2.6 5.3-3.9 8.5-3.9s6.1 1.3 8.5 3.9"/><path d="M7 18.8h10"/>'),
  lie: svg('<circle cx="5" cy="10.8" r="2.1"/><path d="M8.3 12.2c2.5-.6 5.5-.6 8 0l3.9 0"/><path d="M2.5 15.6h19M4 15.6v2.2M20 15.6v2.2"/>'),
  note: svg('<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>'),
  edit: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>'),
  up: svg('<path d="m6 15 6-6 6 6"/>'),
  down: svg('<path d="m6 9 6 6 6-6"/>'),
  filter: svg('<path d="M3.5 5h17l-6.5 8v5.5l-4 2V13z"/>'),
  introi: svg('<circle cx="12" cy="12" r="8.5"/><path d="M10.2 8.6v6.8l5.6-3.4z"/>'),
  check: svg('<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.2 2.8 2.8L16.5 9"/>'),
  play: svg('<path d="M7.5 5.2v13.6L19 12z"/>', 'fill'),
  ext: svg('<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>'),
};

const refOf = it => `${it.type}:${it.id}`;
const itemByRef = (ref, cfg = S.cfg) => !ref ? null : (S.dev.find(i => refOf(i) === ref) || cfg.items.find(i => refOf(i) === ref));
/* ---------- catalog: offline file per device ----------
   A catalog meditation can have a file saved on THIS device (a D-number) as well as its link.
   The device file plays first (no internet needed); other devices, or this one if the file is
   cleared, use the link. Kept on the device only (IndexedDB 'meta' → 'ciofl'), never in Drive. */
S.ciOff = new Map();   // catalog entry id -> device file id
const playRef = it => it?.asRef || (it ? refOf(it) : '');
const ciOffItem = ci => { const id = ci && S.ciOff.get(ci.id); return id ? S.dev.find(d => d.id === id && isHere(d)) || null : null; };
const saveCiOff = () => idbPut('meta', 'ciofl', Object.fromEntries(S.ciOff)).catch(e => toast('Couldn\'t save on this device: ' + e.message, 5000));
/* What a catalog entry's ▶ plays: the device file when there is one here, otherwise the link.
   A library Drive file kept offline with ⬇ already plays from the device under its own number. */
function ciMain(ci, cfg = S.cfg){
  const r = resolveLink(ci.link, cfg), off = ciOffItem(ci);
  if (!off) return r;
  const online = r?.kind === 'item' ? r.item : null;
  if (online && online.type === 'drive' && !online.virtual && hasCopy(online)) return r;
  return { kind: 'item', item: { ...off, asRef: online ? refOf(online) : null }, offline: true, online: r };
}
function onlineLabel(r){
  if (!r || r.kind === 'missing') return '';
  if (r.kind === 'url') return hostLabel(r.host) + ' link';
  if (r.item.virtual) return r.item.type === 'youtube' ? 'YouTube' : 'Drive link';
  return numLabel(r.item.num) + (r.item.type === 'youtube' ? ' · YouTube' : '');
}
function resolveLink(link, cfg = S.cfg){
  if (!link) return null;
  if (link.url){
    let host = ''; try { host = new URL(link.url).hostname.replace(/^www\./, ''); } catch {}
    const v = virtualItem(link.url);
    if (v) return { kind: 'item', item: v, url: link.url, host };   // plays inside the player
    return { kind: 'url', url: link.url, host };                      // any other website: new tab
  }
  const it = itemByRef(link.ref, cfg);
  if (it?.type === 'local') return isHere(it) ? { kind: 'item', item: it } : { kind: 'missing', item: it, elsewhere: it.deviceId !== DEVICE_ID };
  if (!it && String(link.ref).startsWith('local:')) return { kind: 'missing', item: null, elsewhere: true, local: true };
  return it && !it.missing ? { kind: 'item', item: it } : { kind: 'missing', item: it };
}
/* A pasted YouTube or Google Drive file link that isn't in the library still plays in the player. */
function parseDriveFileId(u){
  const m = String(u).match(/(?:drive|docs)\.google\.com\/(?:u\/\d+\/)?(?:file\/(?:u\/\d+\/)?d\/|open\?(?:.*&)?id=|uc\?(?:.*&)?id=)([\w-]{10,})/);
  return m ? m[1] : null;
}
const virtualCache = new Map();
function virtualItem(url){
  if (virtualCache.has(url)) return virtualCache.get(url);
  const yt = parseYouTubeId(url), dr = !yt && parseDriveFileId(url);
  const v = yt ? { type: 'youtube', id: yt, num: '↗', title: 'YouTube video', virtual: true }
          : dr ? { type: 'drive', id: dr, num: '↗', title: 'Drive file', virtual: true, media: 'video' } : null;
  virtualCache.set(url, v);
  return v;
}
const hostLabel = h => /(^|\.)google\.com$/.test(h) ? 'Drive' : /youtu\.?be/.test(h) ? 'YouTube' : (h || 'Link');
function parseLinkInput(text, cfg = S.cfg){
  const s = String(text ?? '').trim();
  if (!s) return { link: null };
  const n = s.match(/^#?\s*(d?\d+)$/i);
  if (n){
    const key = isDevNum(n[1]) ? n[1].toUpperCase() : +n[1], it = itemByNum(key);
    return it ? { link: { ref: refOf(it) }, item: it } : { error: isDevNum(n[1]) ? `No file ${key} on this device` : `No file #${key} in the library` };
  }
  if (/^https?:\/\//i.test(s)){
    const yt = parseYouTubeId(s), dr = !yt && parseDriveFileId(s);
    const lib = (yt && cfg.items.find(i => i.type === 'youtube' && i.id === yt)) || (dr && cfg.items.find(i => i.type === 'drive' && i.id === dr));
    return lib ? { link: { ref: refOf(lib) }, item: lib } : { link: { url: s } };
  }
  return { error: 'Use a library number (like 12 or D3) or a link starting with https://' };
}
const linkStatus = r => !r ? '' : r.kind === 'url' ? `${hostLabel(r.host)} link · opens in a new tab`
  : r.kind === 'missing' ? (r.item?.type === 'local' || r.local ? `<span class="warn">${r.elsewhere ? `saved on ${esc(r.item?.deviceName || 'another device')} only` : 'copy cleared from this device'}</span>` : '<span class="warn">file removed from Drive</span>')
  : r.item.virtual ? `${r.item.type === 'youtube' ? 'YouTube' : 'Drive'} link · plays here`
  : `${numLabel(r.item.num)}${r.item.media === 'audio' ? ' · audio' : r.item.type === 'youtube' ? ' · YouTube' : ''}${r.item.type === 'local' ? ' · on this device' : hasCopy(r.item) ? ' · offline ✓' : S.offline ? ' · needs internet' : ''}`;
function linkInputValue(link){
  const r = resolveLink(link);
  if (!r) return '';
  if (r.url) return r.url;
  return r.item ? String(r.item.num) : '';
}

/* Auto-link: match catalog titles to library file names, e.g.
   "High Frequency Activation" ↔ "HighFrequencyActivationSubliminalMeditation.mp4".
   Files whose name contains "intro" become the item's introduction. Only unique matches are used. */
const normKey = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]/g, '');
function containsKey(hay, key){
  for (let i = hay.indexOf(key); i >= 0; i = hay.indexOf(key, i + 1)){
    const after = hay[i + key.length];
    if (!(/\d$/.test(key) && after && /\d/.test(after))) return true; // "part1" must not match "part12"
  }
  return false;
}
function autoLinkCatalog(cfg){
  let linked = 0;
  const lib = cfg.items.filter(i => !i.missing && i.type !== 'local').map(i => ({ i, n: normKey(i.title) }));
  for (const sec of cfg.catalog.sections){
    const secWord = normKey(sec.title.split(/\s+/)[0] || '');
    for (const ci of sec.items){
      const keys = [normKey(ci.title)];
      if (/\d/.test(ci.part)) keys.push(secWord + normKey(ci.part));
      const find = intro => {
        const hits = lib.filter(x => keys.some(k => k.length >= 6 && containsKey(x.n, k)) && x.n.includes('intro') === intro);
        return hits.length === 1 ? hits[0].i : null;
      };
      if (!ci.link && !ci.folder){ const h = find(false); if (h){ ci.link = { ref: refOf(h) }; linked++; } }
      if (!ci.intro){ const h = find(true); if (h){ ci.intro = { ref: refOf(h) }; linked++; } }
    }
  }
  return linked;
}
function newCI(part, title){ return { id: uid(), part, title, link: null, intro: null, alt: null, altLabel: '', when: [], where: [], pose: [], note: '' }; }
function seedCatalog(cfg, oldLinks){
  cfg.catalog = { sections: CATALOG_SEED.map(s => ({ id: uid(), title: s.title, tag: s.tag, items: s.items.map(([key, part, title]) => {
    const ci = newCI(part, title);
    if (oldLinks?.[key] != null){ const r = parseLinkInput(String(oldLinks[key]), cfg); if (r.link) ci.link = r.link; }
    return ci;
  }) })) };
  autoLinkCatalog(cfg);
  catalogAdds(cfg);
}
/* One-time import of links typed into the old stand-alone catalog.html, if it is still uploaded. */
async function readOldCatalogLinks(){
  try {
    const r = await fetch('catalog.html', { cache: 'no-store' }); if (!r.ok) return null;
    const m = (await r.text()).match(/const LINKS = \{([\s\S]*?)\};/); if (!m) return null;
    const out = {};
    for (const x of m[1].matchAll(/'((?:sf|sub)-[\w]+)'\s*:\s*(?:'([^']*)'|(\d+))/g)){ const v = x[3] ?? x[2]; if (v) out[x[1]] = v; }
    return out;
  } catch { return null; }
}
async function ensureCatalog(){
  if (S.cfg.catalog){
    const due = CATALOG_ADDS.some(a => !(S.cfg.catalog.added || []).includes(a.key));
    if (due){ let n = 0; await saveCfg(cfg => { n = catalogAdds(cfg); }, { quiet: true }); if (n){ toast(`Added ${n} catalog sections: Basic, Advanced and Super Advanced Innerwork`, 5000); render(); } }
    return;
  }
  const old = await readOldCatalogLinks();
  await saveCfg(cfg => { if (!cfg.catalog) seedCatalog(cfg, old); });
}
function normalizeCatalog(c){
  if (!c.catalog) return;
  if (!Array.isArray(c.catalog.sections)){ delete c.catalog; return; }
  c.catalog.sections.forEach(sec => {
    sec.id ||= uid(); sec.title ||= 'Untitled'; sec.items = Array.isArray(sec.items) ? sec.items : [];
    if (/^renew 2 months$/i.test(sec.tag || '')) sec.tag = '';   // label removed at Ajay's request
    sec.items.forEach(ci => {
      ci.id ||= uid(); ci.part ??= ''; ci.title ??= ''; ci.link ??= null; ci.intro ??= null; ci.alt ??= null; ci.altLabel ??= ''; ci.note ??= '';
      ci.when = Array.isArray(ci.when) ? ci.when : []; ci.where = Array.isArray(ci.where) ? ci.where : []; ci.pose = Array.isArray(ci.pose) ? ci.pose : [];
    });
  });
}

/* ---------- catalog: filters & rendering ---------- */
S.catF = new Set(); S.catQ = ''; S.catEdit = false; S.openNotes = new Set();
S.collapsed = new Set((() => { try { return JSON.parse(store.get('fp_collapsed') || '[]'); } catch { return []; } })());
S.catSel = false; S.sel = []; S.selIntros = false;   // select mode: S.sel holds {sec, ci} ids in tap order
S.showNotes = store.get('fp_shownotes') === '1';
S.showIntros = store.get('fp_showintros') === '1';   // introductions hidden unless switched on; each row has an Intro button
S.openIntros = new Set();
S.libClosed = new Set(JSON.parse(store.get('fp_libclosed') || '[]'));
S.filterOpen = false; S.menuOpen = false;
function matchCI(sec, ci){
  for (const k of S.catF) if (!ci.when.includes(k) && !ci.where.includes(k) && !ci.pose.includes(k)) return false;
  const words = S.catQ.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = `${ci.part} ${ci.title} ${ci.note} ${ci.altLabel} ${sec.title} ${(ci.folder?.files || []).map(f => f.name + ' ' + (f.sub || '')).join(' ')}`.toLowerCase();
  return words.every(w => hay.includes(w));
}
/* Play by number lives behind # in the catalog toolbar (or always, by choice); not where another Play-by-number box already shows */
const catNumOK = () => {
  return !(S.tab === 'play' && homeLayout() === 'today');   // the Today home layout keeps its own box
};
const catNumOn = () => !!S.numOpen || store.get(prefKey('numpad')) === '1';
onAct({
  catnum: async () => { S.numOpen = !S.numOpen; S.jumpOpen = false; render(); if (S.numOpen) setTimeout(() => $('#quick')?.focus(), 50); },
  catnumpin: async () => { const on = store.get(prefKey('numpad')) === '1'; store.set(prefKey('numpad'), on ? null : '1'); S.menuOpen = false; render(); },
  catjump: async () => { S.jumpOpen = !S.jumpOpen; S.menuOpen = false; render(); },
});
function viewCatalog(){
  const nF = S.catF.size;
  const chip = ([k, l]) => `<button class="fchip ${S.catF.has(k) ? 'on' : ''}" data-act="catf" data-k="${k}" aria-pressed="${S.catF.has(k)}">${ICONS[k]}<span>${l}</span></button>`;
  const panel = [['When', WHEN], ['Where', WHERE], ['Position', POSE]].map(([g, opts]) =>
    `<div class="fgroup"><span class="flabel">${g}</span>${opts.map(chip).join('')}</div>`).join('');
  const active = [...S.catF].map(k => `<button class="fchip on" data-act="catf" data-k="${k}" title="Remove this filter">${ICONS[k]}<span>${TAG_LABEL[k]}</span><span aria-hidden="true">✕</span></button>`).join('');
  const mi = (act, icon, label, on) => `<button class="mitem" role="menuitemcheckbox" aria-checked="${!!on}" data-act="${act}">${icon}<span>${label}</span>${on ? '<span class="mcheck">✓</span>' : ''}</button>`;
  return `
  <div class="cattools">
    ${!S.catEdit && !S.catSel ? npSwitch() : ''}
    <div class="catbar">
      <input id="catq" type="search" placeholder="Search meditations…" value="${esc(S.catQ)}" aria-label="Search the catalog">
      <button class="tbtn ${S.filterOpen || nF ? 'on' : ''}" data-act="catfilter" aria-expanded="${S.filterOpen}">${ICONS.filter}<span>Filter${nF ? ` · ${nF}` : ''}</span></button>
      ${catNumOK() ? `<button class="tbtn icon ${catNumOn() ? 'on' : ''}" data-act="catnum" aria-expanded="${catNumOn()}" aria-label="Play by number" title="Play by number">#</button>` : ''}
      ${!S.catEdit && !S.catSel && (S.cfg.catalog?.sections || []).length > 1 ? `<div class="menuwrap"><button class="tbtn" data-act="catjump" aria-haspopup="menu" aria-expanded="${!!S.jumpOpen}">Jump to ▾</button>
        ${S.jumpOpen ? `<div class="menu jumpmenu" role="menu">${S.cfg.catalog.sections.map(sec => `<button class="mitem" role="menuitem" data-act="secjump" data-sec="${sec.id}"><span>${esc(sec.title)}</span><span class="mute">${sec.items.length}</span></button>`).join('')}</div>` : ''}</div>` : ''}
      <div class="menuwrap"><button class="tbtn icon" data-act="catmenu" aria-haspopup="menu" aria-expanded="${S.menuOpen}" aria-label="More options">⋯</button>
        ${S.menuOpen ? `<div class="menu" role="menu">
          ${mi('catnotes', ICONS.note, 'Show notes', S.showNotes)}${mi('catintros', ICONS.introi, 'Show intros', S.showIntros)}${typeof shMissing === 'function' ? mi('shmissing', '∅', 'Only what I\'m missing', !!S.catMissing) : ''}<hr>
          ${catNumOK() ? mi('catnumpin', '#', 'Always show Play by number', store.get(prefKey('numpad')) === '1') + '<hr>' : ''}${mi('catsel', ICONS.check, 'Select to play…', S.catSel)}${mi('catedit', ICONS.edit, 'Edit catalog', S.catEdit)}<hr><button class="mitem" role="menuitem" data-act="alopen">＋<span>Add videos from your list</span></button><button class="mitem" role="menuitem" data-act="cimpopen">⇪<span>Import sections from text…</span></button></div>` : ''}</div>
    </div>
    ${catNumOK() && catNumOn() ? `<div class="quickbar catnum"><label for="quick">Play by number</label><input id="quick" inputmode="numeric" placeholder="e.g. 3, 7, 12 · 4-9 · D2" value="${esc(S.quick)}"><button class="btn pri" data-act="quickplay">▶ Play</button></div>` : ''}
    ${S.filterOpen ? `<div class="fpanel">${panel}${nF ? '<button class="linkbtn" data-act="catfclear">Clear filters</button>' : ''}</div>` : nF ? `<div class="fchips">${active}</div>` : ''}
    ${S.catSel ? `<div class="modestrip">${ICONS.check}<span><b>Select mode</b> · tap meditations in the order you want</span><button class="btn sm pri" data-act="catsel">Done</button></div>` : ''}
    ${S.catEdit ? `<div class="modestrip">${ICONS.edit}<span><b>Editing the catalog</b></span><button class="btn sm pri" data-act="catedit">Done</button></div>` : ''}
  </div>
  <div id="catbody">${catBody()}</div>
  <div id="selbarhost">${selBar()}</div>`;
}
function catBody(){
  const cat = S.cfg.catalog;
  if (!cat) return `<div class="card"><p class="mute">Setting up the catalog…</p></div>`;
  if (npOn()) return npBody();   // 📝 Notepad view of the same catalog (notepad.js)
  const filtering = S.catF.size > 0 || S.catQ.trim() !== '' || !!S.catMissing;
  const curRef = curItem() ? refOf(curItem()) : '';
  S.lastMap = {}; const pr = curProfile(); if (pr) for (const e of allHistory(pr)) S.lastMap[e.ref] ||= e.at;
  S.moodMap = pr ? moodStats(pr) : {};
  const secs = cat.sections.map((sec, si) => {
    const items = sec.items.filter(ci => matchCI(sec, ci) && (!S.catMissing || shMissing(ci)));
    if (filtering && !items.length && !S.catEdit) return '';
    const nums = sec.items.map(ci => resolveLink(ci.link)).filter(r => r?.kind === 'item').map(r => r.item.num);
    const tools = S.catEdit
      ? `<button class="btn sm" data-act="secadd" data-sec="${sec.id}">＋ Meditation</button>
         <button class="iconbtn" data-act="secedit" data-sec="${sec.id}" title="Rename section">${ICONS.edit}</button>
         ${filtering ? '' : gripBtn('sec', si)}
         <button class="btn sm danger" data-act="secdel" data-sec="${sec.id}">Delete</button>`
      : (nums.length > 1 ? `<button class="btn pri sm" data-act="secplay" data-sec="${sec.id}">${ICONS.play} Play all ${nums.length}</button>` : '')
        + (sec.items.length && typeof shShareHTML === 'function' ? `<button class="iconbtn secshare" data-act="secshare" data-sec="${sec.id}" title="Share this section" aria-label="Share ${esc(sec.title)}">⤴</button>` : '');
    const closed = S.collapsed.has(sec.id) && !filtering;   // a search or filter always shows its matches
    return `<section class="card catsec ${closed ? 'closed' : ''}" id="sec-${sec.id}" data-dragrow>
      <header class="sechead"><button class="secbtn" data-act="sectoggle" data-sec="${sec.id}" aria-expanded="${!closed}">
          <span class="chev">${ICONS.down}</span><span><h2 class="sectitle">${esc(sec.title)}</h2>
          <span class="seccount">${sec.items.length} meditation${sec.items.length === 1 ? '' : 's'}${closed && nums.length ? ` · ${nums.length} linked` : ''}</span>${sec.tag ? `<span class="sectag">${esc(sec.tag)}</span>` : ''}</span></button>
        <div class="row">${closed ? (S.catEdit && !filtering ? gripBtn('sec', si) : '') : tools}</div></header>
      <ol class="cilist" ${closed ? 'hidden' : ''}>${items.map((ci, ii) => ciRow(sec, ci, ii, curRef)).join('') || `<li class="empty">${filtering ? 'No meditations match.' : 'Empty section.'}</li>`}</ol>
    </section>`;
  }).join('');
  const none = filtering && !secs.trim()
    ? `<div class="card"><p class="mute">Nothing matches.${S.catF.size ? ' Meditations without those icons are hidden while a filter is on — add them with Edit catalog.' : ''}</p></div>` : '';
  const foot = S.catEdit ? `<div class="row catfoot"><button class="btn" data-act="secnew">＋ Add section</button><button class="btn" data-act="catautolink">✦ Auto-link from library</button></div>` : '';
  return (S.catEdit || typeof shBar !== 'function' ? '' : shBar()) + secs + (S.catEdit ? '' : ytSections()) + none + foot;
}
const catFiltering = () => S.catF.size > 0 || S.catQ.trim() !== '';
function ciRow(sec, ci, idx, curRef){
  if (ci.folder) return ciFolderRow(sec, ci, idx, curRef);
  const r = ciMain(ci), ri = resolveLink(ci.intro);
  const tags = [...ci.when, ...ci.where, ...ci.pose].filter(k => ICONS[k]).map(k => `<span class="tagi" role="img" title="${TAG_LABEL[k]}" aria-label="${TAG_LABEL[k]}">${ICONS[k]}</span>`).join('');
  const status = r?.offline ? `${numLabel(r.item.num)} · <span class="ok">offline ✓</span>${onlineLabel(r.online) ? ` · online: ${esc(onlineLabel(r.online))}` : ''}` : r ? linkStatus(r) : 'No link yet';
  const noteOpen = S.showNotes || S.openNotes.has(ci.id);
  const noteBtn = ci.note ? `<button class="iconbtn ${noteOpen ? 'on' : ''}" data-act="cinote" title="${noteOpen ? 'Hide' : 'Show'} note" aria-expanded="${noteOpen}">${ICONS.note}</button>` : '';
  const selIdx = S.sel.findIndex(x => x.ci === ci.id);
  const selectable = r?.kind === 'item';
  const action = S.catSel
    ? `<button class="selbtn ${selIdx >= 0 ? 'on' : ''}" data-act="cisel" aria-pressed="${selIdx >= 0}" aria-label="Select ${esc(ci.title)}" ${selectable ? '' : 'disabled title="Can\'t be added: no playable link"'}>${selIdx >= 0 ? selIdx + 1 : ''}</button>`
    : S.catEdit
    ? `<button class="iconbtn" data-act="ciedit" title="Edit">${ICONS.edit}</button>
       ${catFiltering() ? '' : gripBtn('ci', sec.items.indexOf(ci), sec.id)}`
    : r && r.kind !== 'missing'
      ? `${r.kind === 'item' ? `<button class="qadd" data-act="ciqueue" aria-label="Add ${esc(ci.title)} to the queue" title="Add to queue">＋</button>` : ''}<button class="playbtn" data-act="ciplay" aria-label="${r.kind === 'url' ? 'Open' : 'Play'} ${esc(ci.title)}" title="${r.kind === 'url' ? 'Opens in a new tab' : 'Play'}">${r.kind === 'url' ? ICONS.ext : ICONS.play}</button>`
      : `<span class="playbtn off" aria-hidden="true">${ICONS.play}</span>`;
  let intro = '';
  const introOpen = S.showIntros || S.openIntros.has(ci.id);
  const introChip = ci.intro && !S.showIntros && !S.catEdit ? `<button class="introchip" data-act="ciintrotog" aria-expanded="${introOpen}" title="${introOpen ? 'Hide' : 'Show'} the introduction">Intro</button>` : '';
  if (ci.intro && introOpen){
    const both = r?.kind === 'item' && ri?.kind === 'item';
    const ist = linkStatus(ri);
    intro = `<div class="ci-intro">↳ <b>Introduction</b> <span>${ist}</span>
      ${ri && ri.kind !== 'missing' && !S.catEdit && !S.catSel ? `<button class="btn sm" data-act="ciintro">${ri.kind === 'url' ? 'Open intro ↗' : '▶ Intro'}</button>` : ''}
      ${both && !S.catEdit && !S.catSel ? `<button class="btn sm" data-act="ciboth">▶ Intro, then meditation</button>` : ''}</div>`;
  }
  if (ci.alt){
    const ra = resolveLink(ci.alt);
    intro += `<div class="ci-intro ci-alt">⇄ <b>${esc(ci.altLabel || 'Alternate')}</b> <span>${linkStatus(ra)}</span>
      ${ra && ra.kind !== 'missing' && !S.catEdit && !S.catSel ? `<button class="btn sm" data-act="cialt">${ra.kind === 'url' ? 'Open ↗' : '▶ Play'}</button>` : ''}</div>`;
  }
  const pref = r?.kind === 'item' ? playRef(r.item) : '';
  const isNow = !!pref && pref === curRef;
  return `<li class="ci ${!r ? 'unlinked' : ''} ${isNow ? 'now' : ''} ${selIdx >= 0 ? 'sel' : ''}" data-sec="${sec.id}" data-ci="${ci.id}" data-ref="${esc(pref)}">
    <div class="ci-main" ${S.catSel && selectable ? 'data-act="cisel"' : ''}>${rowThumb(r?.kind === 'item' ? r.item : null, ci.title, ci.part, sec.title)}<span class="part${listThumbs() && ci.part ? ' vh' : ''}">${esc(ci.part || '•')}</span>
      <div class="ci-text"><div class="ci-title">${esc(ci.title)}${typeof shNewBadge === 'function' ? shNewBadge(ci) : ''}</div><div class="ci-meta">${tags}<span>${status}</span>${introChip}${pref && S.lastMap?.[pref] ? `<span class="lastp">· ${relDay(S.lastMap[pref])}</span>` : ''}${pref && S.moodMap?.[pref] ? `<span class="lastp" title="Average of ${S.moodMap[pref].n} rating(s)">· ${moodFace(Math.round(S.moodMap[pref].avg))} ${S.moodMap[pref].avg}</span>` : ''}</div></div>
      ${noteBtn}${action}</div>${intro}
    ${ci.note && noteOpen ? `<div class="ci-note">${esc(ci.note)}</div>` : ''}</li>`;
}
/* A Drive folder from your list: a heading (no play button of its own, but ▶ All) with its files under it,
   grouped by subfolder. The files have no library numbers; they play as pasted-link items. */
const CIF_ITEMS = new Map();
function cifItem(f){
  let it = CIF_ITEMS.get(f.id);
  if (!it){ it = { type: 'drive', id: f.id, num: '↗', title: f.name.replace(/\.[^.]+$/, ''), virtual: true, media: f.media || 'video', ...(f.size ? { size: f.size } : {}), ...(f.dur ? { dur: f.dur } : {}) }; CIF_ITEMS.set(f.id, it); }
  return it;
}
function ciFolderRow(sec, ci, idx, curRef){
  S.cifClosed ||= new Set();
  const files = ci.folder.files || [], n = files.length;
  const words = S.catQ.toLowerCase().split(/\s+/).filter(Boolean);
  const headHit = words.length && words.every(w => `${ci.title} ${ci.note} ${sec.title}`.toLowerCase().includes(w));
  const shown = words.length && !headHit ? files.filter(f => words.every(w => `${f.name} ${f.sub || ''}`.toLowerCase().includes(w))) : files;
  const open = !S.cifClosed.has(ci.id) || (words.length && !headHit);
  const dur = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : '';
  const action = S.catEdit
    ? `<button class="iconbtn" data-act="ciedit" title="Edit">${ICONS.edit}</button>
       ${catFiltering() ? '' : gripBtn('ci', sec.items.indexOf(ci), sec.id)}`
    : S.catSel ? '' : n > 1 ? `<button class="btn sm" data-act="cifall" title="Play every file in this folder, in order">${ICONS.play} All ${n}</button>` : '';
  let lastSub = null;
  const rows = shown.map(f => {
    const i = files.indexOf(f), ref = 'drive:' + f.id, now = ref === curRef;
    const head = (f.sub || '') !== lastSub && f.sub ? `<li class="cifsub">📁 ${esc(f.sub)}</li>` : ''; lastSub = f.sub || '';
    return `${head}<li class="ciff ${now ? 'now' : ''} ${f.sub ? 'insub' : ''}" data-fi="${i}" data-ref="${esc(ref)}">
      <span class="ciff-t">${esc(f.name.replace(/\.[^.]+$/, ''))}</span>
      <span class="ciff-m">${f.media === 'audio' ? '🎵 ' : ''}${dur(f.dur)}${S.lastMap?.[ref] ? ` · ${relDay(S.lastMap[ref])}` : ''}</span>
      ${S.catEdit || S.catSel ? '' : `<button class="qadd" data-act="cifqueue" aria-label="Add ${esc(f.name)} to the queue" title="Add to queue">＋</button><button class="playbtn" data-act="cifplay" aria-label="Play ${esc(f.name)}" title="Play">${ICONS.play}</button>`}</li>`;
  }).join('');
  return `<li class="ci cifolder" data-sec="${sec.id}" data-ci="${ci.id}">
    <div class="ci-main"><span class="part" aria-hidden="true">📁</span>
      <div class="ci-text"><div class="ci-title">${esc(ci.title)}</div><div class="ci-meta"><span>${ci.folder.num != null ? `#${ci.folder.num} · ` : ''}Drive folder · ${n} file${n === 1 ? '' : 's'}</span></div></div>
      <button class="iconbtn cif-tog" data-act="ciftog" aria-expanded="${!!open}" title="${open ? 'Hide' : 'Show'} the files">${open ? ICONS.up : ICONS.down}</button>${action}</div>
    ${open ? `<ol class="ciffiles">${rows || '<li class="empty">No files</li>'}</ol>` : ''}
    ${ci.note && (S.showNotes || S.openNotes.has(ci.id)) ? `<div class="ci-note">${esc(ci.note)}</div>` : ''}</li>`;
}
onAct({
  cifplay: async b => { const li = b.closest('li.ci'), { ci } = findCI(li.dataset.sec, li.dataset.ci), f = ci?.folder?.files?.[+b.closest('.ciff').dataset.fi];
    if (f) startQueue([cifItem(f)], `${ci.title} — ${cifItem(f).title}`); },
  cifqueue: async b => { const li = b.closest('li.ci'), { ci } = findCI(li.dataset.sec, li.dataset.ci), f = ci?.folder?.files?.[+b.closest('.ciff').dataset.fi];
    if (f) enqueueItem(cifItem(f), ci.title); },
  cifall: async b => { const li = b.closest('li.ci'), { ci } = findCI(li.dataset.sec, li.dataset.ci);
    if (ci?.folder?.files?.length) startQueue(ci.folder.files.map(cifItem), ci.title); },
  ciftog: async b => { S.cifClosed ||= new Set(); const id = b.closest('li.ci').dataset.ci; S.cifClosed.has(id) ? S.cifClosed.delete(id) : S.cifClosed.add(id); rerenderCatalog(); if (!document.getElementById('catbody')) render(); },
});
function rerenderCatalog(){ const b = $('#catbody'); if (b) b.innerHTML = catBody(); updateSelBar(); }
function selBar(){
  document.body.classList.toggle('has-sel', S.catSel && S.sel.length > 0);
  if (!S.catSel || !S.sel.length) return '';
  const n = S.sel.length;
  return `<div id="selbar" role="region" aria-label="Selection">
    <span class="count">${n} selected</span>
    <label class="cb"><input type="checkbox" data-act="selintros" ${S.selIntros ? 'checked' : ''}>Include intros</label>
    <span class="sp"></span>
    <button class="btn pri" data-act="selplay">${ICONS.play} Play ${n}</button>
    <button class="btn" data-act="selsave">Save as playlist</button>
    <button class="btn" data-act="selclear">Clear</button></div>`;
}
function updateSelBar(){ const h = $('#selbarhost'); if (h) h.innerHTML = selBar(); }
/* Selected catalog entries → queue items, in tap order (intro first when "Include intros" is on). */
function selectionItems(){
  const out = [];
  for (const { sec, ci: id } of S.sel){
    const { ci } = findCI(sec, id); if (!ci) continue;
    const r = ciMain(ci); if (r?.kind !== 'item') continue;
    if (S.selIntros){ const ri = resolveLink(ci.intro); if (ri?.kind === 'item') out.push(asQueued(ri.item, `${ci.title} — introduction`)); }
    out.push(asQueued(r.item, ci.title));
  }
  return out;
}
function markNowPlaying(){
  const ref = playRef(curItem());
  document.querySelectorAll('li.ci').forEach(li => li.classList.toggle('now', !!ref && li.dataset.ref === ref));
}

/* ---------- catalog: actions ---------- */
function findCI(secId, ciId, cfg = S.cfg){
  const sec = cfg.catalog?.sections.find(s => s.id === secId);
  return { sec, ci: sec?.items.find(i => i.id === ciId) };
}
const asQueued = (it, title) => it.virtual ? { ...it, title } : it;
function openLink(link, label){
  const r = resolveLink(link);
  if (!r) return toast('No link yet — use Edit catalog to add one');
  if (r.kind === 'missing') return toast('That file is no longer in the Drive folder');
  if (r.kind === 'url') return void window.open(r.url, '_blank', 'noopener');
  startQueue([asQueued(r.item, label)], label);
}
function fillChecks(fs, opts, chosen){
  fs.innerHTML = fs.querySelector('legend').outerHTML + opts.map(([k, l]) =>
    `<label class="cb"><input type="checkbox" value="${k}" ${chosen.includes(k) ? 'checked' : ''}>${ICONS[k]}<span>${l}</span></label>`).join('');
}
function linkHint(inputId){
  const v = $('#' + inputId).value, h = $('#' + inputId + '-h'), r = parseLinkInput(v);
  h.className = 'hint' + (r.error ? ' bad' : r.link ? ' ok' : '');
  const vi = r.link?.url && virtualItem(r.link.url);
  h.textContent = r.error || (r.item ? `${numLabel(r.item.num)} · ${r.item.title}` : vi ? `${vi.type === 'youtube' ? 'YouTube' : 'Drive'} link · plays in the player` : r.link?.url ? 'Website · opens in a new tab' : '');
}
function openEditor(secId, ciId){
  const { ci } = ciId ? findCI(secId, ciId) : { ci: newCI('', '') };
  S.dlg = { secId, ciId };
  $('#cidlg-h').textContent = ciId ? 'Edit meditation' : 'Add meditation';
  $('#ci-part').value = ci.part; $('#ci-title').value = ci.title;
  $('#ci-link').value = linkInputValue(ci.link); $('#ci-intro').value = linkInputValue(ci.intro);
  $('#ci-alt').value = linkInputValue(ci.alt); $('#ci-altlabel').value = ci.altLabel || '';
  $('#ci-note').value = ci.note;
  fillChecks($('#ci-when'), WHEN, ci.when); fillChecks($('#ci-where'), WHERE, ci.where); fillChecks($('#ci-pose'), POSE, ci.pose || []);
  $('#ci-del').hidden = !ciId;
  editorError('');
  linkHint('ci-link'); linkHint('ci-intro'); linkHint('ci-alt');
  fillOffSelect(ciId ? S.ciOff.get(ciId) || '' : ''); S.offPrev = $('#ci-off').value;
  document.querySelectorAll('#cidlg .cifold').forEach(d => { d.open = false; }); ciFoldSums();
  $('#cidlg').showModal();
  if (!ciId) $('#ci-title').focus();
}
function fillOffSelect(val){
  const devs = S.dev.filter(isHere).sort((a, b) => a.dn - b.dn);
  if (val && !devs.some(d => d.id === val)) val = '';
  $('#ci-off').innerHTML = `<option value="">None — use the link</option>${devs.map(d => `<option value="${d.id}" ${d.id === val ? 'selected' : ''}>${d.num} · ${esc(d.title)}</option>`).join('')}<option value="__add">＋ Add a file from this device…</option>`;
  $('#ci-off').value = val;
  offHint();
}
/* A library Drive file is kept offline with ⬇ under its own number, so the field isn't needed there. */
function offHint(){
  const r = parseLinkInput($('#ci-link').value), it = r.item, v = $('#ci-off').value, h = $('#ci-off-h');
  const driveLib = it?.type === 'drive' && !it.virtual;
  h.className = 'hint';
  h.textContent = '';
  if (v) h.textContent = 'Saved on this device only. Other devices play the link above.';
  else if (driveLib && hasCopy(it)){ h.className = 'hint ok'; h.textContent = `#${it.num} is already kept offline on this device (⬇ in Library) — nothing else needed.`; }
  else if (driveLib) h.textContent = `Or use ⋯ → Keep offline next to #${it.num} in Library to keep the Drive file itself offline, under #${it.num}.`;
  else if (it?.type === 'youtube' || r.link?.url) h.textContent = 'YouTube videos can\'t be saved by the player. If you have the file, add it here to play it without internet.';
}
function editorError(msg){ const e = $('#ci-err'); e.textContent = msg || ''; e.hidden = !msg;
  if (msg) document.querySelectorAll('#cidlg .cifold').forEach(d => { if (d.querySelector('.hint.bad')) d.open = true; });   // a problem inside a folded section opens it
  if (msg) e.scrollIntoView({ block: 'nearest' }); }
/* Folded sections of the catalog editor say what's inside, so they can stay shut */
function ciFoldSums(){
  const v = id => $('#' + id)?.value.trim() || '', set = (k, t) => { const e = $('#ci-sum-' + k); if (e) e.textContent = t ? ' · ' + t : ' · none'; };
  set('vids', [v('ci-intro') && 'intro ' + v('ci-intro'), v('ci-alt') && (v('ci-altlabel') || 'alternate') + ' ' + v('ci-alt')].filter(Boolean).join(' · ').slice(0, 60));
  const o = $('#ci-off'); set('off', o?.value ? o.selectedOptions[0]?.textContent.trim().slice(0, 40) : '');
  const n = [...document.querySelectorAll('#ci-when input:checked, #ci-where input:checked, #ci-pose input:checked')].map(x => x.closest('label').textContent.trim());
  set('tags', n.join(', ').slice(0, 60));
  const t = v('ci-note'); set('note', t ? t.split('\n')[0].slice(0, 40) + (t.length > 40 ? '…' : '') : '');
}
document.addEventListener('input', e => { if (e.target.closest?.('#cidlg')) ciFoldSums(); });
document.addEventListener('change', e => { if (e.target.closest?.('#cidlg')) ciFoldSums(); });
async function saveEditor(){
  if (S.savingEditor) return;
  editorError('');
  const L = parseLinkInput($('#ci-link').value), I = parseLinkInput($('#ci-intro').value);
  if (L.error) return editorError('Meditation: ' + L.error);
  if (I.error) return editorError('Introduction: ' + I.error);
  const Al = parseLinkInput($('#ci-alt').value);
  if (Al.error) return editorError('Alternate: ' + Al.error);
  const title = $('#ci-title').value.trim();
  if (!title) return editorError('Give the meditation a title');
  const checked = id => [...document.querySelectorAll(`#${id} input:checked`)].map(x => x.value);
  const data = { part: $('#ci-part').value.trim(), title, link: L.link, intro: I.link, alt: Al.link, altLabel: $('#ci-altlabel').value.trim(),
    when: checked('ci-when'), where: checked('ci-where'), pose: checked('ci-pose'), note: $('#ci-note').value.replace(/\s+$/, '') };
  const { secId, ciId } = S.dlg;
  const offVal = $('#ci-off').value === '__add' ? '' : $('#ci-off').value;
  const cur = ciId ? findCI(secId, ciId).ci : null;
  const same = cur && Object.keys(data).every(k => JSON.stringify(cur[k] ?? null) === JSON.stringify(data[k] ?? null));
  const newId = ciId || uid();
  const btn = $('#ci-save'); S.savingEditor = true; btn.disabled = true; btn.textContent = 'Saving…';
  const ok = same ? true : await saveCfg(cfg => {
    const { sec, ci } = findCI(secId, ciId, cfg);
    if (!sec) throw new Error('that section was removed by someone else');
    if (ciId){ if (!ci) throw new Error('that meditation was removed by someone else'); Object.assign(ci, data); }
    else sec.items.push(shStamp({ id: newId, ...data }));   // who added it and when, for "New" (share.js)
  });
  if (ok && (S.ciOff.get(newId) || '') !== offVal){
    if (offVal) S.ciOff.set(newId, offVal); else S.ciOff.delete(newId);
    await saveCiOff(); render();
  }
  S.savingEditor = false; btn.disabled = false; btn.textContent = 'Save';
  if (ok){ $('#cidlg').close(); toast(same ? 'Saved on this device' : 'Saved'); }
  else editorError(`Couldn't save: ${S.lastSaveError || 'unknown error'}. Your changes are still here — check your connection or sign-in and press Save again.`);
}

/* ---------- what this feature's buttons and fields do (registered with events.js) ---------- */
onAct({
  catf: async (b, { e, a, n, i, p }) => { { const k = b.dataset.k; S.catF.has(k) ? S.catF.delete(k) : S.catF.add(k); render(); return; } },
  catnotes: async (b, { e, a, n, i, p }) => { S.menuOpen = false; S.showNotes = !S.showNotes; store.set('fp_shownotes', S.showNotes ? '1' : null); S.openNotes.clear(); render(); },
  catintros: async (b, { e, a, n, i, p }) => { S.menuOpen = false; S.showIntros = !S.showIntros; store.set('fp_showintros', S.showIntros ? '1' : null); S.openIntros.clear(); render(); },
  catmenu: async (b, { e, a, n, i, p }) => { S.menuOpen = !S.menuOpen; S.filterOpen = false; render(); },
  catfilter: async (b, { e, a, n, i, p }) => { S.filterOpen = !S.filterOpen; S.menuOpen = false; render(); },
  catfclear: async (b, { e, a, n, i, p }) => { S.catF.clear(); render(); },
  catedit: async (b, { e, a, n, i, p }) => { S.menuOpen = false; S.catEdit = !S.catEdit; if (S.catEdit){ S.catSel = false; S.sel = []; } render(); },
  sectoggle: async (b, { e, a, n, i, p }) => { {
    const id = b.dataset.sec;
    S.collapsed.has(id) ? S.collapsed.delete(id) : S.collapsed.add(id);
    store.set('fp_collapsed', JSON.stringify([...S.collapsed]));
    rerenderCatalog(); return;
    } },
  catsel: async (b, { e, a, n, i, p }) => { S.menuOpen = false; S.catSel = !S.catSel; S.sel = []; if (S.catSel) S.catEdit = false; render(); },
  cisel: async (b, { e, a, n, i, p }) => { {
    const li = b.closest('li.ci'), key = { sec: li.dataset.sec, ci: li.dataset.ci };
    const i0 = S.sel.findIndex(x => x.ci === key.ci);
    if (i0 >= 0) S.sel.splice(i0, 1); else S.sel.push(key);
    rerenderCatalog(); return;
    } },
  selintros: async (b, { e, a, n, i, p }) => { S.selIntros = b.checked; },
  selclear: async (b, { e, a, n, i, p }) => { S.sel = []; rerenderCatalog(); },
  selplay: async (b, { e, a, n, i, p }) => { {
    const items = selectionItems();
    if (!items.length) return toast('Nothing playable selected');
    startQueue(items, 'Selection'); return;
    } },
  selsave: async (b, { e, a, n, i, p }) => { {
    const items = selectionItems();
    const nums = items.filter(it => !it.virtual).map(it => it.num);
    const skipped = items.length - nums.length;
    if (!nums.length) return toast('These are pasted links, not library files — add them to the Library to save them in a playlist', 5000);
    const name = prompt(`Name for this playlist (${nums.length} item${nums.length === 1 ? '' : 's'})`); if (!name?.trim()) return;
    const ok = await saveCfg(cfg => { const pr = curProfile(cfg); if (pr) pr.playlists.push({ id: uid(), name: name.trim(), items: nums }); });
    if (ok) toast(`Saved "${name.trim()}" to ${p.name}'s playlists${skipped ? ` — ${skipped} pasted link${skipped === 1 ? '' : 's'} left out (not in the Library)` : ''}`, 5000);
    return;
    } },
  cinote: (...x) => ACTS['ciintrotog'](...x),
  ciplay: (...x) => ACTS['ciintrotog'](...x),
  ciintro: (...x) => ACTS['ciintrotog'](...x),
  ciboth: (...x) => ACTS['ciintrotog'](...x),
  cialt: (...x) => ACTS['ciintrotog'](...x),
  ciedit: (...x) => ACTS['ciintrotog'](...x),
  cimove: (...x) => ACTS['ciintrotog'](...x),
  ciqueue: (...x) => ACTS['ciintrotog'](...x),
  cinext: (...x) => ACTS['ciintrotog'](...x),
  ciintrotog: async (b, { e, a, n, i, p }) => { {
    const li = b.closest('li.ci'), { sec, ci } = findCI(li.dataset.sec, li.dataset.ci);
    if (!ci) return;
    if (a === 'cinote'){
      if (S.showNotes){ S.showNotes = false; store.set('fp_shownotes', null); sec.items.forEach(x => x.note && x.id !== ci.id && S.openNotes.add(x.id)); }
      else S.openNotes.has(ci.id) ? S.openNotes.delete(ci.id) : S.openNotes.add(ci.id);
      render();
    } else if (a === 'ciqueue' || a === 'cinext'){ closeCtx(); const r = ciMain(ci); if (r?.kind === 'item'){ const it = asQueued(r.item, ci.title); a === 'cinext' ? playNext(it, ci.title) : enqueueItem(it, ci.title); } else toast('Nothing to queue — this meditation has no playable link');
    } else if (a === 'ciintrotog'){ S.openIntros.has(ci.id) ? S.openIntros.delete(ci.id) : S.openIntros.add(ci.id); rerenderCatalog?.() ; if (!document.getElementById('catbody')) render();
    } else if (a === 'ciplay'){ const r = ciMain(ci); if (r?.offline) startQueue([r.item], ci.title); else openLink(ci.link, ci.title); }
    else if (a === 'ciintro') openLink(ci.intro, `${ci.title} — introduction`);
    else if (a === 'cialt') openLink(ci.alt, `${ci.title} — ${ci.altLabel || 'alternate'}`);
    else if (a === 'ciboth'){
      const r = ciMain(ci), ri = resolveLink(ci.intro);
      if (r?.kind === 'item' && ri?.kind === 'item') startQueue([asQueued(ri.item, `${ci.title} — introduction`), asQueued(r.item, ci.title)], ci.title);
    } else if (a === 'ciedit') openEditor(sec.id, ci.id);
    else if (a === 'cimove'){
      const dir = Number(b.dataset.dir), secId = sec.id, ciId = ci.id;
      saveCfg(cfg => { const s = cfg.catalog.sections.find(x => x.id === secId); const i0 = s?.items.findIndex(x => x.id === ciId); const j = i0 + dir;
        if (s && i0 >= 0 && j >= 0 && j < s.items.length) [s.items[i0], s.items[j]] = [s.items[j], s.items[i0]]; });
    }
    return;
    } },
  cisave: async (b, { e, a, n, i, p }) => { saveEditor(); },
  ciclose: async (b, { e, a, n, i, p }) => { $('#cidlg').close(); },
  cidelete: async (b, { e, a, n, i, p }) => { {
    const { secId, ciId } = S.dlg, { ci } = findCI(secId, ciId);
    if (!confirm(`Delete "${ci?.title}" from the catalog? (The file stays in your library.)`)) return;
    if (await saveCfg(cfg => { const s = cfg.catalog.sections.find(x => x.id === secId); if (s) s.items = s.items.filter(x => x.id !== ciId); })){ $('#cidlg').close(); toast('Deleted'); }
    return;
    } },
  secplay: async (b, { e, a, n, i, p }) => { {
    const sec = S.cfg.catalog.sections.find(s => s.id === b.dataset.sec);
    startQueue(sec.items.map(ci => [ci, ciMain(ci)]).filter(([, r]) => r?.kind === 'item').map(([ci, r]) => asQueued(r.item, ci.title)), sec.title); return;
    } },
  secadd: async (b, { e, a, n, i, p }) => { openEditor(b.dataset.sec, null); },
  secnew: async (b, { e, a, n, i, p }) => { {
    const title = prompt('Name of the new section'); if (!title?.trim()) return;
    saveCfg(cfg => { cfg.catalog.sections.push(shStamp({ id: uid(), title: title.trim(), tag: '', items: [] })); }); return;
    } },
  secedit: async (b, { e, a, n, i, p }) => { {
    const sec = S.cfg.catalog.sections.find(s => s.id === b.dataset.sec);
    const title = prompt('Section name', sec.title); if (title == null || !title.trim()) return;
    const tag = prompt('Small label under the name (leave empty for none)', sec.tag || ''); if (tag == null) return;
    saveCfg(cfg => { const s = cfg.catalog.sections.find(x => x.id === sec.id); if (s){ s.title = title.trim(); s.tag = tag.trim(); } }); return;
    } },
  secmove: async (b, { e, a, n, i, p }) => { {
    const id = b.dataset.sec, dir = Number(b.dataset.dir);
    saveCfg(cfg => { const L = cfg.catalog.sections, i0 = L.findIndex(x => x.id === id), j = i0 + dir; if (i0 >= 0 && j >= 0 && j < L.length) [L[i0], L[j]] = [L[j], L[i0]]; }); return;
    } },
  secdel: async (b, { e, a, n, i, p }) => { {
    const sec = S.cfg.catalog.sections.find(s => s.id === b.dataset.sec);
    if (!confirm(`Delete the section "${sec.title}" and its ${sec.items.length} catalog entries? (Files stay in your library.)`)) return;
    saveCfg(cfg => { cfg.catalog.sections = cfg.catalog.sections.filter(x => x.id !== sec.id); }); return;
    } },
  catautolink: async (b, { e, a, n, i, p }) => { {
    const n = await saveCfg(cfg => autoLinkCatalog(cfg));
    if (n !== null) toast(n ? `Linked ${n} item${n === 1 ? '' : 's'} by matching file names` : 'No new unique matches found — link the rest by number');
    return;
    } },
  secjump: async (b, { e, a, n, i, p }) => { S.jumpOpen = false; rerenderCatalog?.() ?? render(); jumpToSection(b.dataset.sec); },
  todaycat: async (b, { e, a, n, i, p }) => { S.todayCat = true; render(); },
});

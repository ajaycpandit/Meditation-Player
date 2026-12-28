/* =================== CATALOG · IMPORT FROM TEXT (⋯ → Import from text…) ===================
   Paste notes or open a .txt file. A line starting with # or ending with ":" (or underlined with === / ---) starts a
   section; the lines under it are meditations. "Part 3 – Title", "Day 2: Title" or "3. Title" set the part; a YouTube
   or Drive link on the line, or a library number in brackets like [12] or [D3], becomes its link. Nothing is replaced:
   a section with the same name gets only the meditations it doesn't already have, and the change is saved onto the
   latest shared catalog, like every other edit. */
const CIMP_EXAMPLE = `# Morning practice
Part 1 – Gratitude https://youtu.be/xxxxxxxxxxx
Part 2 – Body scan [12]
Part 3 – Silent sitting

Evening:
1. Yoga Nidra
2. Sleep affirmations [D3]`;
function catParse(text){
  const lines = String(text || '').replace(/\r/g, '').split('\n'), secs = []; let cur = null;
  const under = l => /^\s*(=+|-{3,})\s*$/.test(l || '');
  for (let i = 0; i < lines.length; i++){
    const t = lines[i].replace(/\t/g, ' ').trim(); if (!t || under(t)) continue;
    let title = null;
    if (/^#{1,6}\s+/.test(t)) title = t.replace(/^#{1,6}\s+/, '');
    else if (/:$/.test(t) && !/https?:\/\//.test(t)) title = t.slice(0, -1);
    else if (under(lines[i + 1])) title = t;
    if (title !== null){ cur = { title: title.replace(/^[*_]+|[*_]+$/g, '').trim() || 'Untitled', items: [] }; secs.push(cur); continue; }
    if (!cur){ cur = { title: 'Imported', items: [] }; secs.push(cur); }
    cur.items.push(catParseItem(t));
  }
  return secs;
}
function catParseItem(t){
  let s = t.replace(/^[-*•·–—]\s+/, ''), linkText = '';
  const url = s.match(/https?:\/\/\S+/); if (url){ linkText = url[0].replace(/[),.;]+$/, ''); s = s.replace(url[0], ' '); }
  const num = s.match(/\[\s*#?(d?\d+)\s*\]/i); if (num){ if (!linkText) linkText = num[1]; s = s.replace(num[0], ' '); }
  s = s.replace(/\s+[-–—|:]\s*$/, '').replace(/\s{2,}/g, ' ').trim();
  let part = '', m = s.match(/^((?:part|day|ep\.?|episode|session|भाग|दिवस)\s*\d+[a-z]?)\s*(?:[-–—:.)|]\s*|\s+)(.+)$/i);
  if (m){ part = m[1].replace(/\s+/g, ' '); part = part[0].toUpperCase() + part.slice(1); s = m[2]; }
  else if ((m = s.match(/^(\d+[a-z]?)\s*[.)\-–—:]\s+(.+)$/i))){ part = m[1]; s = m[2]; }
  const r = linkText ? parseLinkInput(linkText) : { link: null };
  return { part, title: s.trim() || '(untitled)', link: r.link || null, linkText, linkErr: r.error || '' };
}
/* what importing would do: new sections, or additions to sections that already exist (same name, any case) */
function catPlan(secs, cfg = S.cfg){
  const cat = cfg.catalog?.sections || [], key = s => String(s).trim().toLowerCase();
  const plan = [];
  for (const s of secs){
    const ex = cat.find(c => key(c.title) === key(s.title)), have = new Set((ex?.items || []).map(x => key(x.title)));
    const prev = plan.find(p => key(p.title) === key(s.title)), seen = new Set(prev ? prev.add.map(x => key(x.title)) : []);
    const add = s.items.filter(x => !have.has(key(x.title)) && !seen.has(key(x.title)) && seen.add(key(x.title)));
    if (prev){ prev.add.push(...add); prev.skipped += s.items.length - add.length; }
    else plan.push({ title: s.title, existing: !!ex, add, skipped: s.items.length - add.length });
  }
  return plan;
}
function cimpLinkLabel(x){
  if (x.linkErr) return `<span class="warn">${esc(x.linkErr)}</span>`;
  if (!x.link) return '<span class="mute">no link yet</span>';
  const r = resolveLink(x.link); return r?.kind === 'item' ? (r.item.virtual ? (r.item.type === 'youtube' ? 'YouTube link' : 'Drive link') : esc(numLabel(r.item.num))) : r?.kind === 'url' ? esc(hostLabel(r.host)) + ' link' : '';
}
function cimpPreviewHTML(){
  const text = S.cimpText || '';
  if (!text.trim()) return `<p class="mute">The preview shows here as you type or paste.</p>`;
  const plan = catPlan(catParse(text)), n = plan.reduce((a, p) => a + p.add.length, 0), sk = plan.reduce((a, p) => a + p.skipped, 0);
  return `<p class="cimpsum"><b>${n} meditation${n === 1 ? '' : 's'}</b> in ${plan.length} section${plan.length === 1 ? '' : 's'}${sk ? ` · ${sk} already in the catalog, skipped` : ''}</p>
    ${plan.map(p => `<div class="cimpsec"><div class="cimph"><b>${esc(p.title)}</b><span class="chip">${p.existing ? 'adds to this section' : 'new section'}</span></div>
      ${p.add.length ? `<ol>${p.add.map(x => `<li>${x.part ? `<span class="part">${esc(x.part)}</span>` : ''}<span class="t">${esc(x.title)}</span><span class="l">${cimpLinkLabel(x)}</span></li>`).join('')}</ol>` : '<p class="mute">Nothing new here.</p>'}
      ${p.skipped ? `<p class="mute cxsmall">${p.skipped} already there</p>` : ''}</div>`).join('')}`;
}
function cimpOpen(){
  let d = $('#cimp');
  if (!d){ d = document.createElement('dialog'); d.id = 'cimp'; d.className = 'cimp'; d.setAttribute('aria-labelledby', 'cimp-h'); document.body.appendChild(d);
    d.addEventListener('close', () => { S.cimpOpen = false; }); }
  S.cimpOpen = true; S.cimpText = S.cimpText || '';
  d.innerHTML = `<form method="dialog" class="cimpbox"><h2 id="cimp-h">Import from text</h2>
    <p class="mute">Paste your notes or open a .txt file. A line starting with <b>#</b> or ending with <b>:</b> starts a section; the lines under it become meditations.
      “Part 3 – Title” or “3. Title” sets the part. A YouTube or Drive link on the line, or a library number in brackets like <b>[12]</b>, becomes its link.</p>
    <details class="cimpex"><summary>Example</summary><pre>${esc(CIMP_EXAMPLE)}</pre></details>
    <label class="vh" for="cimptext">Text to import</label><textarea id="cimptext" rows="8" placeholder="# Section name&#10;Part 1 – First meditation&#10;Part 2 – Second meditation">${esc(S.cimpText)}</textarea>
    <div class="row"><label class="btn sm">Open a .txt file<input type="file" id="cimpfile" accept=".txt,.md,text/plain" hidden></label>
      <span class="mute cxsmall">Nothing is replaced: existing sections only gain what they don't have.</span></div>
    <div id="cimpprev" class="cimpprev" aria-live="polite">${cimpPreviewHTML()}</div>
    <div class="row cimpbtns"><button class="btn" value="cancel">Cancel</button><button type="button" class="btn pri" data-act="cimpgo">Add to the catalog</button></div></form>`;
  if (!d.open) d.showModal();
}
const cimpPaint = () => { const el = $('#cimpprev'); if (el) el.innerHTML = cimpPreviewHTML(); };
async function cimpImport(){
  const plan = catPlan(catParse(S.cimpText)), n = plan.reduce((a, p) => a + p.add.length, 0);
  if (!n) return toast('Nothing new to add');
  const btn = $('[data-act=cimpgo]'); if (btn){ btn.disabled = true; btn.textContent = 'Adding…'; }
  let added = 0;
  const ok = await saveCfg(cfg => {
    cfg.catalog ||= { sections: [] };
    for (const p of catPlan(catParse(S.cimpText), cfg)){   // planned again on the latest shared copy, so nobody's edits are lost
      if (!p.add.length) continue;
      let sec = cfg.catalog.sections.find(c => c.title.trim().toLowerCase() === p.title.trim().toLowerCase());
      if (!sec){ sec = { id: uid(), title: p.title, tag: '', items: [] }; cfg.catalog.sections.push(sec); }
      for (const x of p.add){ sec.items.push({ ...newCI(x.part, x.title), link: x.link }); added++; }
    }
  });
  if (btn){ btn.disabled = false; btn.textContent = 'Add to the catalog'; }
  if (ok){ $('#cimp')?.close(); S.cimpText = ''; toast(`Added ${added} meditation${added === 1 ? '' : 's'} to the catalog`, 4000); }
  else toast(`Couldn't save: ${S.lastSaveError || 'check your connection or sign-in'}. Your text is still there.`, 6000);
}
onAct({
  cimpopen: async () => { S.menuOpen = false; render(); cimpOpen(); },
  cimpgo: async () => cimpImport(),
});
document.addEventListener('input', e => { if (e.target.id === 'cimptext'){ S.cimpText = e.target.value; clearTimeout(S.cimpT); S.cimpT = setTimeout(cimpPaint, 200); } });
document.addEventListener('change', async e => { if (e.target.id !== 'cimpfile') return; const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
  if (f.size > 300000) return toast('That file is too big for a list of meditations');
  S.cimpText = await f.text(); const ta = $('#cimptext'); if (ta) ta.value = S.cimpText; cimpPaint(); });

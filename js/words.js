/* ---------- Words: the text of a chant or mantra, shown with the video or audio while it plays ----------
   📜 in the player's tools opens a panel under the video (also in calm view). Type or paste any words —
   Devanagari, English letters, meaning — or fill them from a built-in mantra. Saved per file (by its link)
   in the library config, so everyone using this library sees them, on every device. */

const wordsOf = it => it ? S.cfg?.words?.[refOf(it)] || null : null;
const wordsOpen = () => store.get('fp_wordsopen') === '1';
const wordsSize = () => Math.min(1.8, Math.max(0.8, Number(store.get('fp_wordssize')) || 1));
function wordsPaint(){
  const box = $('#wordsbox'), btn = $('#wordsbtn'), it = curItem(); if (!box || !btn) return;
  const w = wordsOf(it), show = !!it && wordsOpen();
  btn.setAttribute('aria-pressed', String(show)); btn.classList.toggle('has', !!w);
  box.hidden = !show; if (!show){ box.innerHTML = ''; return; }
  box.style.setProperty('--wsz', wordsSize());
  box.innerHTML = w
    ? `<div class="wtext" lang="${/[\u0900-\u097F]/.test(w.text) ? 'hi' : 'en'}">${esc(w.text).replace(/\n/g, '<br>')}</div>
       <div class="row wtools"><button class="btn sm" data-act="wordssz" data-d="-1" aria-label="Smaller text">A−</button><button class="btn sm" data-act="wordssz" data-d="1" aria-label="Bigger text">A+</button><span class="ptsp"></span><button class="btn sm" data-act="wordsedit">✎ Edit</button></div>`
    : `<p class="mute" style="margin:0 0 .5rem">No words for <b>${esc(it.title)}</b> yet.</p><button class="btn sm pri" data-act="wordsedit">✎ Add the words</button>`;
}
// repainted from renderPlayer (settings.js) whenever the player redraws
onAct({
  wordstog: async () => { store.set('fp_wordsopen', wordsOpen() ? null : '1'); wordsPaint(); if (wordsOpen()) $('#wordsbox')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
  wordssz: async b => { store.set('fp_wordssize', String(Math.round((wordsSize() + 0.15 * +b.dataset.d) * 100) / 100)); wordsPaint(); },
  wordsedit: async () => {
    const it = curItem(); if (!it) return;
    const w = wordsOf(it);
    let d = $('#wordsdlg'); if (!d){ d = document.createElement('dialog'); d.id = 'wordsdlg'; document.body.appendChild(d); }
    d.innerHTML = `<h3 style="margin:0 0 .2rem">📜 Words</h3><p class="mute" style="font-size:.85rem;margin:0 0 .6rem">For <b>${esc(it.title)}</b>. Shown under the video while it plays, for everyone using this library.</p>
      <label class="medsel">Fill from a mantra<select id="wordsfill"><option value="">—</option>${japMantras(curProfile()).map(m => `<option value="${esc(m.id)}">${esc(m.name)}</option>`).join('')}</select></label>
      <textarea id="wordstext" rows="9" placeholder="Paste or type the words — Devanagari, English letters, meaning…" style="width:100%;box-sizing:border-box;margin-top:.5rem;font:inherit;line-height:1.5">${esc(w?.text || '')}</textarea>
      <div class="row" style="justify-content:space-between;margin-top:.7rem;gap:.5rem">${w ? '<button class="btn sm danger" data-act="wordsdel">Remove</button>' : '<span></span>'}<span class="row" style="gap:.5rem"><button class="btn" data-act="wordsx">Cancel</button><button class="btn pri" data-act="wordssave">Save</button></span></div>`;
    d.showModal(); setTimeout(() => $('#wordstext')?.focus(), 50);
  },
  wordsx: async () => $('#wordsdlg')?.close(),
  wordssave: async () => {
    const it = curItem(), text = ($('#wordstext')?.value || '').trim(); if (!it) return;
    const ref = refOf(it);
    const ok = await saveCfg(cfg => { cfg.words ||= {}; if (text) cfg.words[ref] = { text, title: it.title, at: new Date().toISOString() }; else delete cfg.words[ref]; });
    if (ok){ $('#wordsdlg')?.close(); store.set('fp_wordsopen', '1'); wordsPaint(); toast(text ? 'Words saved' : 'Words removed'); }
  },
  wordsdel: async () => { if (!confirm('Remove the words for this file?')) return; $('#wordstext').value = ''; ACTS.wordssave(); },
});
onChange(async e => {
  if (e.target.id !== 'wordsfill') return false;
  const m = japMantras(curProfile()).find(x => x.id === e.target.value); if (!m) return true;
  const t = $('#wordstext'), parts = [m.deva, m.tr !== m.deva && m.tr !== m.name ? m.tr : '', ...(m.mean || [])].filter(Boolean);
  t.value = (t.value.trim() ? t.value.trim() + '\n\n' : '') + parts.join('\n\n'); return true;
});
onChange(async e => {
  if (e.target.id !== 'japmean') return false;
  japSetOpt('mean', e.target.checked ? '1' : '0'); return true;
});

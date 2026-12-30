/* ---------- Pick up where you left off on another device ----------
   Per profile, two things follow you through the Drive config (profile.place):
     pos — the spot reached in each Drive or YouTube file (the same rules as "Continue": after 30 s, cleared near the end)
     q   — the unfinished list waiting on Today to be resumed
   Each entry carries the time it changed and the device it came from; the newest wins, a cleared one too (gone).
   Files saved on one device (D-numbers) and built-in practices stay on that device.
   Changes are collected on the device (fp_place_…) and sent with the history sync: a few seconds after a file stops,
   on leaving the app, and at most once a minute while something plays. Pulled whenever the config is read
   (opening the app, coming back to it after a minute). */
const placeKey = () => `fp_place_${S.folderId}_${S.profileId}`;
const placeShared = ref => /^(drive|youtube):/.test(ref || '');
function placeDirty(){ try { return JSON.parse(store.get(placeKey()) || '{}') || {}; } catch { return {}; } }
function placeMark(kind, ref, val){   // kind 'pos' (ref = file) or 'q'
  if (!S.profileId || !S.folderId || S.placePulling) return;
  if (kind === 'pos' && !placeShared(ref)) return;
  const d = placeDirty(); d.pos ||= {};
  const v = { ...(val || { gone: 1 }), at: val?.at || Date.now(), dev: deviceName() };
  if (kind === 'pos') d.pos[ref] = v; else d.q = v;
  store.set(placeKey(), JSON.stringify(d));
  if (!S.placeT) S.placeT = setTimeout(() => { S.placeT = null; placePush(); }, 60e3);   // at most once a minute while playing
}
/* send what changed here; merged into the profile, newest entry per file wins */
async function placePush(){
  clearTimeout(S.placeT); S.placeT = null;
  const d = placeDirty(); if ((!d.pos || !Object.keys(d.pos).length) && !d.q) return true;
  if (!S.cfgId || !curProfile() || !tokenValid() || S.offline) return false;
  const ok = await saveCfg(cfg => {
    const pr = curProfile(cfg); if (!pr) return;
    const pl = pr.place = pr.place && typeof pr.place === 'object' ? pr.place : {}; pl.pos ||= {};
    for (const [ref, v] of Object.entries(d.pos || {})) if (!pl.pos[ref] || pl.pos[ref].at < v.at) pl.pos[ref] = v;
    if (d.q && (!pl.q || pl.q.at < d.q.at)) pl.q = d.q;
    const month = Date.now() - 30 * 864e5;   // keep 60 newest; drop anything older than a month
    Object.keys(pl.pos).sort((a, b) => pl.pos[b].at - pl.pos[a].at).forEach((k, i) => { if (i >= 60 || pl.pos[k].at < month) delete pl.pos[k]; });
  }, { quiet: true });
  if (ok){
    const now = placeDirty();   // keep anything that changed while saving
    for (const [ref, v] of Object.entries(d.pos || {})) if (now.pos?.[ref]?.at === v.at) delete now.pos[ref];
    if (now.q?.at === d.q?.at) delete now.q;
    store.set(placeKey(), (now.pos && Object.keys(now.pos).length) || now.q ? JSON.stringify(now) : null);
  }
  return !!ok;
}
/* take newer entries from the config into this device's Continue positions and Resume list */
function placePull(){
  const pl = curProfile()?.place; if (!pl || !S.profileId) return;
  S.placePulling = true;
  try {
    const m = posMap(); let posChanged = false;
    for (const [ref, v] of Object.entries(pl.pos || {})){
      const mine = m[ref], dirty = placeDirty().pos?.[ref];
      if ((mine && mine.at >= v.at) || (dirty && dirty.at >= v.at)) continue;
      if (v.gone){ if (mine){ delete m[ref]; posChanged = true; } continue; }
      if (Date.now() - v.at > 30 * 864e5) continue;
      m[ref] = { t: v.t, d: v.d ?? null, at: v.at, title: v.title || '', dev: v.dev }; posChanged = true;
    }
    if (posChanged) store.set(posKey(), JSON.stringify(m));
    const q = pl.q;
    if (q){
      let mine = null; try { mine = JSON.parse(store.get(qrKey()) || 'null'); } catch {}
      const mineAt = Math.max(mine?.at || 0, Number(store.get(qrKey() + '_gone')) || 0, placeDirty().q?.at || 0);
      if (q.at > mineAt && !(S.queue.length && !$('#player').hidden)){   // never swap the list under something playing here
        if (q.gone) store.set(qrKey(), null);
        else if (q.refs?.length > 1) store.set(qrKey(), JSON.stringify({ label: q.label || '', pl: q.pl || null, refs: q.refs, qi: q.qi || 0, at: q.at, edited: !!q.edited, dev: q.dev }));
        store.set(qrKey() + '_gone', String(q.at));
      }
    }
  } finally { S.placePulling = false; }
}
/* "on iPad" after the time, when the spot or list came from another device */
const placeFrom = x => x?.dev && x.dev !== deviceName() ? ` on ${esc(x.dev)}` : '';

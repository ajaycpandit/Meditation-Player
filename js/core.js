/* ---------- what buttons and fields do ----------
   Each feature file registers its own handlers, so a feature lives in one file:
     onAct({ myaction: async (b, { e, a, n, i, p }) => { … } })   for a button whose data-act is myaction
       b = the button, e = the click, a = the action name, n/i = its data-n/data-i, p = the current profile
     onChange(async e => { if (e.target.id === 'myfield'){ …; return true; } })   return true when handled
   js/events.js runs these first, then its own app-wide cases. Registering one name twice stops the app loudly. */
const ACTS = {}, CHANGES = [];
function onAct(map){ for (const k of Object.keys(map)){ if (ACTS[k]) throw new Error(`data-act "${k}" is registered twice`); ACTS[k] = map[k]; } }
function onChange(fn){ CHANGES.push(fn); }

/* ---------- small helpers ---------- */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 10);
const store = {
  get(k){ try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v){ try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} }
};
function toast(msg, ms = 2800){ const t = $('#toast');
  const host = document.querySelector('dialog[open]') || document.body; // dialogs sit above everything; put the toast inside
  if (t.parentNode !== host) host.appendChild(t); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, ms); }
class AuthErr extends Error { constructor(){ super('Signed out — tap "Sign in again"'); } }

/* ---------- parsers (pure) ---------- */
function parseNumbers(text){
  const nums = [], bad = [];
  const norm = String(text).replace(/\s*[-–]\s*/g, '-');
  for (const part of norm.split(/[\s,;]+/).filter(Boolean)){
    const r = part.match(/^(\d+)-(\d+)$/);
    if (r){
      const a = +r[1], b = +r[2];
      if (Math.abs(b - a) > 500){ bad.push(part); continue; }
      const step = a <= b ? 1 : -1;
      for (let n = a; n !== b + step; n += step) nums.push(n);
    } else if (/^\d+$/.test(part)) nums.push(+part);
    else if ((r2 => r2 && (() => {            // device files: D3, D2-5, D2-D5
      const a = +r2[1], b = r2[2] ? +r2[2] : a;
      if (Math.abs(b - a) > 500) return false;
      const step = a <= b ? 1 : -1;
      for (let n = a; n !== b + step; n += step) nums.push('D' + n);
      return true;
    })())(part.match(/^d(\d+)(?:-d?(\d+))?$/i))) {}
    else bad.push(part);
  }
  return { nums, bad };
}
function parseYouTubeId(input){
  const s = String(input).trim();
  const valid = id => /^[\w-]{11}$/.test(id || '') ? id : null;
  if (valid(s)) return s;
  let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, '');
  if (host === 'youtu.be') return valid(u.pathname.slice(1).split('/')[0]);
  if (host === 'youtube.com' || host === 'youtube-nocookie.com'){
    if (u.searchParams.get('v')) return valid(u.searchParams.get('v'));
    const m = u.pathname.match(/^\/(?:embed|shorts|live|v)\/([\w-]{11})/);
    if (m) return m[1];
  }
  return null;
}
function parseFolderId(input){
  const s = String(input).trim();
  const m = s.match(/\/folders\/([\w-]+)/) || s.match(/[?&]id=([\w-]+)/);
  if (m) return m[1];
  return /^[\w-]{10,}$/.test(s) ? s : null;
}

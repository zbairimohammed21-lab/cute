// Atelier : l'app du propriétaire (jamais liée depuis son site). Style iOS, sans dépendance.
// Tout passe par l'API GitHub avec un jeton fine-grained gardé dans ce téléphone (localStorage).
//   Œuvres      prochaine surprise (compte à rebours), à venir / brouillons / archive, aperçu, date, file d'attente
//   Calendrier  œuvres, notifications planifiées et dates importantes (_atelier/dates.json)
//   Notifs      envoyer maintenant, planifier (jour ou heure précise), messages du quotidien
//   Carnet      idées d'œuvres et de messages (_atelier/carnet.json)
//   Réglages    alertes sur ce téléphone (_atelier/owner.json), son site, fuseau, activité, compte
// Icônes : Lucide (licence ISC), tracées en ligne.
'use strict';

const onPages = location.hostname.endsWith('.github.io');
const OWNER = onPages ? location.hostname.split('.')[0] : 'zbairimohammed21-lab';
const REPO = onPages ? location.pathname.split('/')[1] : 'cute';
const BRANCH = 'main';
const SITE = `https://${OWNER}.github.io/${REPO}/`;
const VAPID_PUBLIC = 'BMogyW3yP33RbNsvf-Ai08ahhK4E4J81bYpra3npVq27mPJFrc43Z0HNQLDwrXmn69tIEssQrdXVHJwhf7FoOB0';
const NEW_ART_MSG = 'Une nouvelle surprise t\'attend 💌'; // même texte que push/send.mjs
const APP_VERSION = '2026-12-18.5'; // affichée en bas des Réglages : permet de voir si l'app est à jour
const FOLDER = { draft: '_drafts', pending: '_pending', live: 'live' };
const FILES = {
  planned: ['push/planned.json', {}], messages: ['push/messages.json', []], sent: ['push/sent.json', {}],
  config: ['push/config.json', {}], dates: ['_atelier/dates.json', []], ideas: ['_atelier/carnet.json', []], owner: ['_atelier/owner.json', {}],
  moment: ['moment.json', {}],
};
const TABS = [['art', 'Œuvres', 'palette'], ['cal', 'Calendrier', 'calendar'], ['push', 'Notifs', 'bell'], ['ideas', 'Carnet', 'bulb'], ['more', 'Réglages', 'sliders']];
const TITLES = { art: 'Œuvres', cal: 'Calendrier', push: 'Notifications', ideas: 'Carnet', more: 'Réglages' };

// ---------- Icônes (Lucide) ----------
const P = {
  palette: '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.65-.75 1.65-1.69 0-.44-.18-.84-.44-1.13-.29-.29-.44-.65-.44-1.13a1.64 1.64 0 0 1 1.67-1.67h2c3.05 0 5.55-2.5 5.55-5.55C21.97 6.01 17.46 2 12 2z"/>',
  calendar: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  bulb: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6M10 22h4"/>',
  sliders: '<path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/>',
  chevR: '<path d="m9 18 6-6-6-6"/>', chevL: '<path d="m15 18-6-6 6-6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  loader: '<path d="M21 12a9 9 0 1 1-6.22-8.56"/>',
  eye: '<path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>', up: '<path d="m5 12 7-7 7 7M12 19V5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>',
  sparkles: '<path d="M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96L15.5 14.06a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  flask: '<path d="M10 2v7.527a2 2 0 0 1-.211.896L4.72 20.55a1 1 0 0 0 .9 1.45h12.76a1 1 0 0 0 .9-1.45l-5.069-10.127A2 2 0 0 1 14 9.527V2"/><path d="M8.5 2h7"/><path d="M7 16h10"/>',
  msg: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  zap: '<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  skip: '<path d="m5 4 10 8-10 8z"/><path d="M19 5v14"/>',
  listPlus: '<path d="M11 12H3M16 6H3M16 18H3M18 9v6M21 12h-6"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>',
  history: '<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5M12 7v5l4 2"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-14.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  pin: '<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  circle: '<circle cx="12" cy="12" r="9"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/>',
  pen: '<path d="M12 20h9"/><path d="M16.376 3.622a1 1 0 0 1 3.002 3.002L7.368 18.635a2 2 0 0 1-.855.506l-2.872.838a.5.5 0 0 1-.62-.62l.838-2.872a2 2 0 0 1 .506-.854z"/>',
  star: '<path d="M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z"/>',
  timer: '<line x1="10" x2="14" y1="2" y2="2"/><line x1="12" x2="15" y1="14" y2="11"/><circle cx="12" cy="14" r="8"/>', checkCircle: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;

// ---------- Outils ----------
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const todayL = () => ymd(new Date());
const localNow = () => { const d = new Date(); return `${ymd(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const todayUTC = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const dayDiff = d => Math.round((Date.parse(d.slice(0, 10) + 'T00:00:00Z') - Date.parse(todayL() + 'T00:00:00Z')) / 864e5);
const fmt = (d, o) => new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', o);
const relDay = d => { const n = dayDiff(d); return n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : n === -1 ? 'hier' : n > 1 && n < 7 ? fmt(d, { weekday: 'long' }) : fmt(d, { weekday: 'short', day: 'numeric', month: 'short' }); };
const fmtAt = at => `${relDay(at)} à ${at.slice(11, 16)}`;
const morningTime = () => new Date(Date.parse(todayUTC() + 'T07:00:00Z')).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const haptic = (p = 8) => { try { navigator.vibrate?.(p); } catch (_) {} };
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function hud(msg, kind = 'ok', ms = 2400) {
  const h = $('#hud');
  h.className = `glass on ${kind}`;
  h.innerHTML = ic(kind === 'ok' ? 'checkCircle' : kind === 'bad' ? 'alert' : 'loader') + `<span>${esc(msg)}</span>`;
  clearTimeout(hud.t); if (ms) hud.t = setTimeout(() => h.classList.remove('on'), ms);
  if (kind === 'ok') haptic(10); if (kind === 'bad') haptic([20, 60, 20]);
}
// ---------- Annuler (comme Gmail) ----------
// L'action s'affiche tout de suite, mais n'est envoyée à GitHub qu'après 5 s : d'ici là, « Annuler » remet tout comme avant.
const UNDO_MS = 5000;
let undoJob = null;
function undoBar() {
  let el = $('#undo');
  if (!el) {
    el = document.createElement('div'); el.id = 'undo'; el.className = 'glass'; el.setAttribute('role', 'status');
    el.innerHTML = '<span class="u-msg"></span><button type="button" class="u-btn">Annuler</button><i class="u-bar"></i>';
    document.body.append(el);
  }
  return el;
}
function withUndo(label, { apply, undo, commit }) {
  flushUndo();
  apply(); renderAll(false); haptic(8);
  const el = undoBar(), job = { undo, commit };
  el.querySelector('.u-msg').textContent = label;
  const bar = el.querySelector('.u-bar'); bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = '';
  el.classList.add('on');
  job.timer = setTimeout(flushUndo, UNDO_MS);
  undoJob = job;
  el.querySelector('.u-btn').onclick = () => {
    if (undoJob !== job) return;
    clearTimeout(job.timer); undoJob = null; el.classList.remove('on');
    job.undo(); renderAll(false); haptic(6); hud('Annulé');
  };
}
async function flushUndo() {
  const job = undoJob; if (!job) return;
  undoJob = null; clearTimeout(job.timer); $('#undo')?.classList.remove('on');
  try { await job.commit(); }
  catch (e) { job.undo(); renderAll(false); hud(e.message.startsWith('Failed') ? 'Pas de connexion : rien n\'a changé' : 'Échec : ' + e.message, 'bad', 4500); }
}
// fermer l'app pendant les 5 s : on envoie tout de suite
document.addEventListener('visibilitychange', () => { if (document.hidden) flushUndo(); });
// un fichier de données, modifié avec « Annuler »
function undoSave(key, data, message, label) {
  const old = S.f[key].data;
  withUndo(label, { apply: () => { S.f[key].data = data; }, undo: () => { S.f[key].data = old; }, commit: () => save(key, data, message) });
}

function busy(on) { $('#refresh').classList.toggle('spin', on); }

// ---------- GitHub ----------
let TOKEN = localStorage.getItem('atelier-token') || '';
async function gh(path, opts = {}) {
  const r = await fetch(`https://api.github.com/repos/${OWNER}/${REPO}${path}`, {
    ...opts, cache: 'no-store',
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(opts.body ? { 'Content-Type': 'application/json' } : {}) },
  });
  if (!r.ok) { let m = ''; try { m = (await r.json()).message; } catch (_) {} const e = new Error(`${r.status} ${m}`); e.status = r.status; throw e; }
  return r.status === 204 ? null : r.json();
}
const b64dec = b => new TextDecoder().decode(Uint8Array.from(atob(b.replace(/\s/g, '')), c => c.charCodeAt(0)));
const b64enc = s => { let x = ''; for (const c of new TextEncoder().encode(s)) x += String.fromCharCode(c); return btoa(x); };
async function getJSON(path, dflt) {
  try { const f = await gh(`/contents/${path}?ref=${BRANCH}`); return { data: JSON.parse(b64dec(f.content)), sha: f.sha }; }
  catch (e) { if (e.status === 404) return { data: dflt, sha: null }; throw e; }
}
async function putJSON(path, data, sha, message) {
  const r = await gh(`/contents/${path}`, { method: 'PUT', body: JSON.stringify({ message, content: b64enc(JSON.stringify(data, null, 2) + '\n'), sha: sha || undefined, branch: BRANCH }) });
  return r.content.sha;
}
async function save(key, data, message) {
  await flushUndo();
  const [path, dflt] = FILES[key], f = S.f[key] ??= { data: dflt, sha: null };
  try { f.sha = await putJSON(path, data, f.sha, message); }
  catch (e) {
    if (e.status !== 409 && e.status !== 422) throw e;
    f.sha = (await getJSON(path, dflt)).sha;          // modifié ailleurs : on reprend la dernière version
    f.sha = await putJSON(path, data, f.sha, message);
  }
  f.data = data; cacheState();
  if (key === 'dates') await save('moment', { ...S.f.moment?.data, days: data.map(d => ({ title: d.title, date: d.date, yearly: d.yearly !== false })) }, 'Atelier : dates pour les œuvres');
}
// Lance un workflow GitHub Actions et attend sa fin (≈ 20-60 s).
async function runWorkflow(file, inputs, label) {
  const since = Date.now() - 10000;
  await gh(`/actions/workflows/${file}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: BRANCH, inputs }) });
  hud(label, 'wait', 0);
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 5000));
    try {
      const { workflow_runs: [run] } = await gh(`/actions/workflows/${file}/runs?per_page=1&event=workflow_dispatch`);
      if (run && Date.parse(run.created_at) >= since && run.status === 'completed') return run.conclusion;
    } catch (_) {}
  }
  return 'timeout';
}

// ---------- État ----------
let S = null;
const ui = { tab: sessionStorage.getItem('atelier-tab') || 'art', artSeg: 'up', ideasSeg: 'all', kind: 'art', cal: null, sel: todayL(), skip: false, moment: {}, themeMode: window.THEME?.get().mode || 'auto' };
function cacheState() { try { localStorage.setItem('atelier-cache', JSON.stringify(S)); } catch (_) {} }

async function load() {
  if (!TOKEN) return;
  busy(true);
  try {
    const keys = Object.keys(FILES);
    const [tree, live, sched, ...files] = await Promise.all([
      gh(`/git/trees/${BRANCH}?recursive=1`), getJSON('art/live/index.json', []), getJSON('art/schedule.json', {}),
      ...keys.map(k => getJSON(...FILES[k])),
    ]);
    const byId = {};
    for (const t of tree.tree) {
      const m = t.path.match(/^art\/(_drafts|_pending|live)\/([^/]+)\/(.+)$/);
      if (m) (byId[m[2]] ??= { id: m[2], kind: { _drafts: 'draft', _pending: 'pending', live: 'live' }[m[1]], files: [] }).files.push(m[3]);
    }
    const pieces = Object.values(byId).sort((a, b) => a.id < b.id ? -1 : 1);
    for (const p of pieces) { p.type = p.files.includes('art.html') ? 'html' : p.files.includes('art.txt') ? 'ascii' : null; delete p.files; }
    await Promise.all(pieces.filter(p => p.kind !== 'live').map(async p => {
      const r = await getJSON(`art/${FOLDER[p.kind]}/${p.id}/meta.json`, {}); p.meta = r.data; p.metaSha = r.sha; p.title = r.data.title || p.id;
    }));
    S = {
      pieces, sched: { everyDays: 2, time: '06:00', ...sched.data },
      live: live.data.map(l => ({ ...(byId[l.id] || { kind: 'live' }), ...l })),
      f: Object.fromEntries(keys.map((k, i) => [k, files[i]])),
    };
    S.pending = plan();
    cacheState(); renderAll(false);
  } catch (e) {
    if (e.status === 401) return logout('Jeton refusé ou expiré. Crée-en un nouveau.');
    hud(e.message.startsWith('Failed') ? 'Pas de connexion' : 'Erreur : ' + e.message, 'bad', 4000);
  } finally { busy(false); }
}

// Même calcul que tools/art.mjs plan() : date imposée, sinon dernière + waitDays (jamais avant demain).
function plan() {
  let last = S.live.length ? S.live[S.live.length - 1].showAt.slice(0, 10) : null;
  const earliest = addDays(todayUTC(), 1);
  return S.pieces.filter(p => p.kind === 'pending').map(p => {
    const wait = p.meta.waitDays ?? S.sched.everyDays;
    let date = p.meta.date || (last ? addDays(last, wait) : earliest);
    if (date < earliest && !p.meta.date) date = earliest;
    last = date;
    return { ...p, wait, showAt: `${date}T${p.meta.time || S.sched.time}` };
  });
}
const upcoming = () => [...S.live.filter(l => l.showAt > localNow()).map(l => ({ ...l, published: true })), ...S.pending].sort((a, b) => a.showAt < b.showAt ? -1 : 1);
const shownLive = () => S.live.filter(l => l.showAt <= localNow());
const drafts = () => S.pieces.filter(p => p.kind === 'draft');
const findPiece = id => upcoming().find(p => p.id === id) || S.live.find(p => p.id === id) || S.pieces.find(p => p.id === id);
const planned = () => S.f.planned.data || {};
const isPrecise = k => k.includes('T');

// Message qu'elle recevra le matin du jour d (même ordre que push/send.mjs)
function messageFor(d) {
  if (planned()[d]) return { text: planned()[d], why: 'Message planifié' };
  if ([...S.live, ...S.pending].some(p => p.showAt.slice(0, 10) === d)) return { text: NEW_ART_MSG, why: 'Une œuvre apparaît ce jour-là' };
  const m = S.f.messages.data || [];
  if (!m.length) return { text: '—', why: 'Aucun message du quotidien' };
  return { text: m[Math.floor(Date.parse(d + 'T07:00:00Z') / 864e5) % m.length], why: 'Message du quotidien' };
}
function nextNotif() {
  const mDay = new Date().getUTCHours() < 7 ? todayUTC() : addDays(todayUTC(), 1);
  const morning = { at: Date.parse(mDay + 'T07:00:00Z'), ...messageFor(mDay), label: `${cap(relDay(mDay))} vers ${morningTime()}` };
  const sent = S.f.sent.data || {};
  const precise = Object.entries(planned()).filter(([k]) => isPrecise(k) && !sent[k] && new Date(k) > new Date())
    .map(([k, text]) => ({ at: +new Date(k), text, why: 'Heure précise', label: `${cap(fmtAt(k))} pile` })).sort((a, b) => a.at - b.at)[0];
  return precise && precise.at < morning.at ? precise : morning;
}
function nextOcc(x) {
  if (x.yearly === false) return x.date;
  let n = todayL().slice(0, 4) + x.date.slice(4);
  if (n < todayL()) n = (+todayL().slice(0, 4) + 1) + x.date.slice(4);
  return n;
}
const occursOn = (x, d) => x.yearly === false ? x.date === d : x.date.slice(5) === d.slice(5) && d >= x.date.slice(0, 4) + '-01-01';

// ---------- Rendu : briques ----------
let anim = true;
const row = ({ lead = '', title, sub = '', trail = '', act, id = '', cls = '', chev = true, clamp = false, tag = 'button' }) =>
  `<${tag} class="list-row ${cls}" ${act ? `data-act="${act}"` : ''} data-id="${esc(id)}">${lead}<span class="row-main"><span class="row-title${clamp ? ' clamp' : ''}">${title}</span>${sub ? `<span class="row-sub">${sub}</span>` : ''}</span>${trail}${chev ? `<span class="chev">${ic('chevR')}</span>` : ''}</${tag}>`;
const list = (rows, cls = '') => `<div class="list ${cls} ${anim ? 'stagger' : ''}">${rows.map((r, i) => r.replace('class="list-row', `style="--i:${i}" class="list-row`)).join('')}</div>`;
const head = (title, action = '') => `<div class="section-head"><h2>${title}</h2>${action}</div>`;
const plainBtn = (act, label, id = '') => `<button class="btn btn--plain" data-act="${act}" data-id="${esc(id)}">${label}</button>`;
const empty = (icon, text) => `<div class="list"><div class="empty">${ic(icon)}${text}</div></div>`;
const dblock = (d, c = '') => `<span class="dblock ${c}"><b>${+d.slice(8, 10)}</b><small>${fmt(d, { month: 'short' }).replace('.', '')}</small></span>`;
const icoBox = (name, c) => `<span class="ico ${c}">${ic(name)}</span>`;
const segmented = (key, items) => `<div class="segmented" role="group" data-seg="${key}"><span class="thumb"></span>${items.map(([k, l]) => `<button type="button" aria-pressed="${ui[key] === k}" data-k="${k}">${l}</button>`).join('')}</div>`;
function placeThumbs(root = document) {
  for (const s of root.querySelectorAll('.segmented')) {
    const b = s.querySelector('[aria-pressed="true"]'), t = s.querySelector('.thumb'); if (!b || !t) continue;
    t.style.left = '0'; t.style.width = b.offsetWidth + 'px'; t.style.transform = `translateX(${b.offsetLeft}px)`;
  }
}
const typeLabel = p => p.type === 'html' ? 'Animée' : p.type === 'ascii' ? 'ASCII' : 'Sans fichier';

function countdownHTML(at) {
  const ms = new Date(at) - Date.now();
  if (ms <= 0) return '<div><b>✓</b><span>en ligne</span></div>';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  return `<div><b>${d}</b><span>jour${d > 1 ? 's' : ''}</span></div><div><b>${h}</b><span>heure${h > 1 ? 's' : ''}</span></div><div><b>${m}</b><span>min</span></div>`;
}
setInterval(() => { const c = $('#countdown'); if (c) c.innerHTML = countdownHTML(c.dataset.at); }, 15000);

// ---------- Écran : Œuvres ----------
function artBody() {
  if (ui.artSeg === 'up') {
    const up = upcoming();
    return up.length ? list(up.map(p => row({
      lead: dblock(p.showAt), title: esc(p.title), act: 'piece', id: p.id,
      sub: `${p.showAt.slice(11, 16)} · ${p.published ? 'publiée' : p.meta?.date ? 'date fixée' : `rythme +${p.wait} j`}`,
    })), 'leading') : empty('sparkles', 'File d\'attente vide.<br>Mets un brouillon en file pour la suite.');
  }
  if (ui.artSeg === 'drafts') {
    const d = drafts();
    return d.length ? list(d.map(p => row({ lead: icoBox('palette', p.type ? 'rose' : 'gray'), title: esc(p.title), sub: `${typeLabel(p)} · ${esc(p.id)}`, act: 'piece', id: p.id }))) : empty('palette', 'Aucun brouillon.');
  }
  const a = shownLive().reverse();
  return a.length ? list(a.map(p => row({ lead: dblock(p.showAt, 'gray'), title: esc(p.title), sub: cap(relDay(p.showAt)), act: 'piece', id: p.id })), 'leading') : empty('history', 'Encore rien dans l\'archive.');
}
function renderArt() {
  const up = upcoming(), next = up[0], cur = shownLive().at(-1);
  let h = '<h1 class="large-title">Œuvres</h1><div class="hero">';
  h += `<div class="eyebrow">${ic('sparkles')} Prochaine surprise</div>`;
  if (next) {
    h += `<div class="hero-title">${esc(next.title)}</div><div class="hero-sub">${esc(cap(fmtAt(next.showAt)))}${next.published ? ' · publiée' : ''}</div>
      <div class="countdown" id="countdown" data-at="${next.showAt}" aria-label="Compte à rebours">${countdownHTML(next.showAt)}</div>
      <div class="btn-row"><button class="btn btn--prominent" data-act="view" data-id="${esc(next.id)}">${ic('eye')} Voir</button><button class="btn btn--tinted" data-act="piece" data-id="${esc(next.id)}">Options</button></div>`;
  } else h += '<div class="hero-title">Rien de prévu</div><div class="hero-sub">Mets un brouillon en file d\'attente pour la suite.</div>';
  if (cur) h += `<button class="hero-now" data-act="view" data-id="${esc(cur.id)}">${icoBox('phone', 'rose')}<span class="row-main"><span class="row-sub">En ce moment chez elle</span><span class="row-title">${esc(cur.title)}</span></span><span class="chev">${ic('chevR')}</span></button>`;
  h += '</div>';
  h += `<button class="btn btn--tinted btn--block" data-act="create" style="margin-top:14px">${ic('plus')} Créer une œuvre</button>`;
  h += segmented('artSeg', [['up', `À venir ${up.length}`], ['drafts', `Brouillons ${drafts().length}`], ['archive', `Archive ${shownLive().length}`]]);
  h += `<div class="seg-body" data-body="artSeg" style="margin-top:14px">${artBody()}</div>`;
  h += `<p class="footnote">Une œuvre tous les ${S.sched.everyDays} jours à ${S.sched.time}, heure de son téléphone. Publication automatique chaque soir.</p>`;
  return h;
}

// ---------- Écran : Calendrier ----------
function marks(d) {
  return {
    art: [...S.live, ...S.pending].filter(p => p.showAt.startsWith(d)),
    msg: Object.entries(planned()).filter(([k]) => k.slice(0, 10) === d),
    date: (S.f.dates.data || []).filter(x => occursOn(x, d)),
  };
}
function renderCal() {
  const base = ui.cal || new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  ui.cal = base;
  const y = base.getFullYear(), mo = base.getMonth(), days = new Date(y, mo + 1, 0).getDate(), off = (new Date(y, mo, 1).getDay() + 6) % 7;
  const cells = Math.ceil((off + days) / 7) * 7;
  let g = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'].map(d => `<div class="cal-dow" aria-hidden="true">${d}</div>`).join('');
  for (let i = 0; i < cells; i++) {
    const dt = new Date(y, mo, 1 - off + i), d = ymd(dt), m = marks(d);
    const cls = [dt.getMonth() !== mo && 'other', d === todayL() && 'today', d === ui.sel && 'sel'].filter(Boolean).join(' ');
    const label = [fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }), m.art.length && `${m.art.length} œuvre`, m.msg.length && `${m.msg.length} notification`, m.date.length && m.date.map(x => x.title).join(', ')].filter(Boolean).join(', ');
    g += `<button class="cal-day ${cls}" data-act="calday" data-id="${d}" aria-label="${esc(label)}" aria-pressed="${d === ui.sel}"><span class="n">${dt.getDate()}</span><span class="dots">${m.art.length ? '<i class="dot art"></i>' : ''}${m.msg.length ? '<i class="dot msg"></i>' : ''}${m.date.length ? '<i class="dot date"></i>' : ''}</span></button>`;
  }
  let h = `<h1 class="large-title">Calendrier</h1><div class="cal">
    <div class="cal-head"><h2>${base.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</h2>
    <div class="nav"><button data-act="calmove" data-id="-1" aria-label="Mois précédent">${ic('chevL')}</button><button data-act="calmove" data-id="1" aria-label="Mois suivant">${ic('chevR')}</button></div></div>
    <div class="cal-grid">${g}</div>
    <div class="legend"><span><i class="dot art"></i>Œuvre</span><span><i class="dot msg"></i>Notification</span><span><i class="dot date"></i>Date importante</span></div></div>`;
  const m = marks(ui.sel), rows = [
    ...m.art.map(p => row({ lead: icoBox('palette', 'rose'), title: esc(p.title), sub: `Œuvre · ${p.showAt.slice(11, 16)}`, act: 'piece', id: p.id })),
    ...m.msg.map(([k, t]) => row({ lead: icoBox('bell', 'blue'), title: esc(t), clamp: true, sub: `Notification · ${isPrecise(k) ? k.slice(11, 16) + ' pile' : 'vers ' + morningTime()}`, act: 'editplan', id: k })),
    ...m.date.map(x => row({ lead: icoBox('heart', 'orange'), title: esc(x.title), sub: 'Date importante', act: 'editdate', id: x.id })),
  ];
  h += head(cap(fmt(ui.sel, { weekday: 'long', day: 'numeric', month: 'long' })));
  h += rows.length ? list(rows) : empty('calendar', 'Rien de prévu ce jour-là.');
  h += `<div class="btn-row"><button class="btn btn--tinted" data-act="addplan" data-id="${ui.sel}">${ic('bell')} Message</button><button class="btn btn--tinted" data-act="adddate" data-id="${ui.sel}">${ic('heart')} Date</button></div>`;
  const dates = (S.f.dates.data || []).map(x => ({ ...x, next: nextOcc(x) })).sort((a, b) => a.next < b.next ? -1 : 1);
  h += head('Dates importantes', plainBtn('adddate', 'Ajouter'));
  h += dates.length ? list(dates.map(x => row({
    lead: dblock(x.next, 'orange'), title: esc(x.title), act: 'editdate', id: x.id,
    sub: `${cap(relDay(x.next))} · ${x.yearly === false ? 'une fois' : 'chaque année'}${x.remind ? ` · rappel ${x.remind} j avant` : ''}`,
  })), 'leading') : empty('heart', 'Anniversaire, rencontre, fêtes…<br>Tu recevras un rappel avant chaque date.');
  return h;
}

// ---------- Écran : Notifications ----------
function renderPush() {
  const n = nextNotif(), sent = S.f.sent.data || {}, today = todayL();
  let h = `<h1 class="large-title">Notifications</h1><div class="hero">
    <div class="eyebrow">${ic('bell')} Prochaine notification</div>
    <div class="hero-title" style="font-size:1.25rem;line-height:25px">${esc(n.text)}</div>
    <div class="hero-sub">${esc(n.label)} · ${esc(n.why.toLowerCase())}</div></div>`;
  if (testMode()) h += `<button class="test-banner" data-act="testmode"><span class="tb-ico">🧪</span><span><b>Mode test</b> : les notifications arrivent sur ton téléphone, pas sur le sien.${alertsOn() ? '' : ' <b>Active « Recevoir les alertes » dans Réglages.</b>'}</span></button>`;
  h += head('Envoyer maintenant');
  h += `<div class="composer"><textarea class="field" id="sendtxt" rows="2" placeholder="Ton message… (vide = message automatique)" aria-label="Message à envoyer"></textarea>
    <button class="btn btn--prominent btn--block" data-act="sendnow" style="margin-top:6px">${ic('send')} Envoyer maintenant</button></div>`;
  const all = Object.entries(planned()).sort(([a], [b]) => a < b ? -1 : 1);
  const status = k => { const s = sent[k]; return !isPrecise(k) || !s ? '' : s === 'en cours' ? ' <span class="tag warn">en cours</span>' : s.startsWith('échec') ? ' <span class="tag bad">échec</span>' : ' <span class="tag ok">envoyée</span>'; };
  const future = all.filter(([k]) => k.slice(0, 10) >= today), past = all.filter(([k]) => k.slice(0, 10) < today).slice(-5).reverse();
  const prow = ([k, t], c = '') => row({ lead: dblock(k, c || 'blue'), title: esc(t), clamp: true, act: 'editplan', id: k, sub: (isPrecise(k) ? `${k.slice(11, 16)} pile` : `vers ${morningTime()}`) + status(k) });
  h += head('Planifiées', plainBtn('addplan', 'Ajouter'));
  h += future.length ? list(future.map(r => prow(r)), 'leading') : empty('clock', 'Aucun message planifié.<br>Choisis un jour, ou une heure précise comme 00:00.');
  if (past.length) { h += head('Passées'); h += list(past.map(r => prow(r, 'gray').replace('class="list-row', 'class="list-row past')), 'leading'); }
  const msgs = S.f.messages.data || [], mDay = new Date().getUTCHours() < 7 ? todayUTC() : addDays(todayUTC(), 1);
  const nextIdx = msgs.length ? Math.floor(Date.parse(mDay + 'T07:00:00Z') / 864e5) % msgs.length : -1;
  h += head('Messages du quotidien', plainBtn('addmsg', 'Ajouter'));
  h += msgs.length ? list(msgs.map((m, i) => row({ lead: icoBox('msg', 'gray'), title: esc(m), clamp: true, act: 'editmsg', id: i, trail: i === nextIdx && messageFor(mDay).why === 'Message du quotidien' ? `<span class="tag ok">${relDay(mDay)}</span>` : '' }))) : empty('msg', 'Aucun message du quotidien.');
  h += '<p class="footnote">Chaque matin, elle reçoit à tour de rôle un de ces messages, sauf si un message est planifié ou qu\'une œuvre apparaît ce jour-là.</p>';
  return h;
}

// ---------- Écran : Carnet ----------
function ideasBody() {
  const all = (S.f.ideas.data || []).slice().sort((a, b) => a.at < b.at ? 1 : -1).filter(x => ui.ideasSeg === 'all' || x.kind === ui.ideasSeg);
  const irow = x => row({ lead: icoBox(x.kind === 'msg' ? 'msg' : 'palette', x.done ? 'gray' : x.kind === 'msg' ? 'blue' : 'rose'), title: esc(x.text), clamp: true, act: 'idea', id: x.id, cls: x.done ? 'done' : '', sub: cap(relDay(x.at.slice(0, 10))) });
  const open = all.filter(x => !x.done), done = all.filter(x => x.done);
  let h = open.length ? list(open.map(irow)) : empty('bulb', 'Note ici chaque idée dès qu\'elle te vient.');
  if (done.length) h += head('Réalisées') + list(done.map(irow));
  return h;
}
function renderIdeas() {
  return `<h1 class="large-title">Carnet</h1>
    <div class="composer"><textarea class="field" id="ideatxt" rows="2" placeholder="Une idée d'œuvre ou de message…" aria-label="Nouvelle idée"></textarea>
    <div class="bar">${segmented('kind', [['art', 'Œuvre'], ['msg', 'Message']])}<button class="send-btn" data-act="addidea" id="ideaSend" aria-label="Ajouter l'idée" disabled>${ic('up')}</button></div></div>
    ${segmented('ideasSeg', [['all', 'Tout'], ['art', 'Œuvres'], ['msg', 'Messages']])}
    <div class="seg-body" data-body="ideasSeg" style="margin-top:14px">${ideasBody()}</div>`;
}

// ---------- Écran : Réglages ----------
const testMode = () => !!S?.f.config.data?.test;
async function toggleTest() {
  const on = !testMode();
  if (!on && !await confirmSheet({ title: 'Quitter le mode test ?', message: 'Ses notifications repartiront vers son téléphone.', ok: 'Réactiver pour elle' })) return renderAll(false);
  haptic(6); hud('Enregistrement…', 'wait', 0);
  await save('config', { ...S.f.config.data, test: on }, `Atelier : mode test ${on ? 'activé' : 'désactivé'}`);
  hud(on ? 'Mode test activé 🧪' : 'Notifications réactivées pour elle 💌'); renderAll(false);
}
function alertsOn() { const e = S?.f.owner.data?.endpoint; return !!e && localStorage.getItem('atelier-sub') === e; }
function renderMore() {
  const tz = S.f.config.data?.timezone || 'Europe/Paris';
  let h = '<h1 class="large-title">Réglages</h1>';
  h += head('Alertes sur ce téléphone');
  h += list([row({ tag: 'div', lead: icoBox('bell', 'rose'), title: 'Recevoir les alertes', chev: false, trail: `<button class="switch" role="switch" aria-checked="${alertsOn()}" data-act="alerts" aria-label="Recevoir les alertes"></button>` })]);
  h += '<p class="footnote">Chaque matin, si aucune œuvre n\'est prévue dans les 3 jours, et avant chaque date importante.</p>';
  h += head('Son site');
  h += list([
    row({ lead: icoBox('phone', 'rose'), title: 'Voir son site maintenant', act: 'site' }),
    row({ lead: icoBox('clock', 'purple'), title: 'Voir son site à une date', act: 'siteat' }),
  ]);
  const place = S.f.moment?.data?.place;
  h += list([row({ lead: icoBox('pin', 'green'), title: 'Sa ville', trail: `<span class="row-trail">${esc(place?.name || 'Toulouse')}</span>`, act: 'city' })]);
  h += '<p class="footnote">Pour la météo et le soleil dans les œuvres qui réagissent au moment.</p>';
  h += head('Notifications');
  h += list([row({ tag: 'div', lead: icoBox('flask', 'orange'), title: 'Mode test', chev: false, trail: `<button class="switch" role="switch" aria-checked="${testMode()}" data-act="testmode" aria-label="Mode test"></button>` })]);
  h += `<p class="footnote">${testMode() ? 'Activé : toutes ses notifications partent vers <b>ton</b> téléphone (il faut « Recevoir les alertes » activé). Elle ne reçoit rien.' : 'Pour essayer : toutes ses notifications partent vers ton téléphone au lieu du sien.'}</p>`;
  h += list([row({ lead: icoBox('globe', 'blue'), title: 'Fuseau horaire', trail: `<span class="row-trail">${esc(tz.split('/').pop().replace('_', ' '))}</span>`, act: 'tz' })]);
  h += '<p class="footnote">Les heures précises suivent le fuseau de son téléphone.</p>';
  h += head('Apparence');
  h += segmented('themeMode', [['auto', 'Auto'], ['light', 'Clair'], ['dark', 'Sombre']]);
  if (window.THEME) {
    const cur = THEME.get().accent, dark = document.documentElement.dataset.scheme === 'dark';
    h += `<div class="list" style="margin-top:14px"><div class="swatches" role="group" aria-label="Couleur">${Object.entries(THEME.ACCENTS).map(([k, a]) => `<button class="swatch" data-act="accent" data-id="${k}" aria-pressed="${k === cur}" aria-label="${a.name}" style="--c:${a[dark ? 'd' : 'l'][1]}"><span>${ic('check')}</span></button>`).join('')}</div></div>`;
  }
  h += `<p class="footnote">Auto suit le réglage du téléphone. Couleur : ${esc(window.THEME ? THEME.ACCENTS[THEME.get().accent].name : 'Rose')}. Seulement sur ce téléphone.</p>`;
  h += head('Activité') + '<div id="runs"><div class="skeleton" style="height:150px"></div></div>';
  h += head('Compte');
  h += list([
    row({ lead: icoBox('ext', 'gray'), title: 'Ouvrir le dépôt sur GitHub', act: 'gh' }),
    row({ lead: icoBox('logout', 'gray'), title: '<span style="color:var(--red)">Se déconnecter</span>', act: 'logout', chev: false }),
  ]);
  h += `<p class="footnote" style="text-align:center;margin-top:20px">${esc(OWNER)}/${esc(REPO)} · version ${APP_VERSION}</p>`;
  return h;
}
async function loadRuns() {
  const box = $('#runs'); if (!box) return;
  try {
    const { workflow_runs: runs } = await gh('/actions/runs?per_page=40');
    const keep = runs.filter(r => r.event !== 'dynamic' && !/pages/i.test(r.name) && !(r.name.startsWith('Notifications à l') && r.event === 'schedule' && Date.parse(r.updated_at) - Date.parse(r.created_at) < 120000)).slice(0, 10);
    const label = r => r.name === 'Atelier' ? r.display_title.replace(/^Atelier : /, '')
      : r.name.startsWith('Notifications à l') ? 'Notification à l\'heure précise'
      : r.event === 'schedule' ? (new Date(r.created_at).getUTCHours() >= 12 ? 'Publication du soir' : 'Notification du matin') : 'Envoi ou publication manuels';
    const state = r => r.status !== 'completed' ? '<span class="tag warn">en cours</span>' : r.conclusion === 'success' ? '<span class="tag ok">réussi</span>' : `<span class="tag bad">${esc(r.conclusion === 'failure' ? 'échec' : r.conclusion)}</span>`;
    box.innerHTML = keep.length ? list(keep.map(r => row({ tag: 'div', chev: false, title: esc(label(r)), sub: esc(cap(new Date(r.created_at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))), trail: state(r) }))) : empty('history', 'Aucune activité.');
  } catch (e) { box.innerHTML = empty('alert', esc(e.message)); }
}

// ---------- Rendu global ----------
const RENDER = { art: renderArt, cal: renderCal, push: renderPush, ideas: renderIdeas, more: renderMore };
function renderScreen(name, animate) {
  const el = document.querySelector(`[data-screen="${name}"]`);
  if (!S) { el.innerHTML = `<h1 class="large-title">${TITLES[name]}</h1><div class="skeleton" style="height:190px"></div><div class="skeleton" style="height:32px;margin-top:18px;border-radius:9px"></div><div class="skeleton" style="height:240px;margin-top:14px"></div>`; return; }
  anim = animate; el.innerHTML = RENDER[name](); anim = true;
  if (!el.hidden) placeThumbs(el);
  if (name === 'more' && !el.hidden) loadRuns();
  if (name === ui.tab) observeTitle();
}
function renderAll(animate) { for (const n of Object.keys(RENDER)) renderScreen(n, animate && n === ui.tab); }

// ---------- Onglets, barre de navigation ----------
function buildTabs() {
  $('#tabbar').insertAdjacentHTML('beforeend', TABS.map(([k, l, i]) => `<button class="tab" data-tab="${k}" aria-label="${l}">${ic(i)}<span>${l}</span></button>`).join(''));
  $('#refresh').innerHTML = ic('refresh'); $('#ptr').innerHTML = ic('refresh');
  $('#vclose').innerHTML = ic('x'); $('#vskip').innerHTML = ic('skip'); $('#vreload').innerHTML = ic('refresh'); $('#vmoment').innerHTML = ic('sun');
  $('#loginChev').innerHTML = ic('chevR');
}
function placePill() {
  const b = $(`.tab[data-tab="${ui.tab}"]`), p = $('#tabPill'); if (!b) return;
  p.style.left = '0'; p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`;
}
function showTab(name) {
  ui.tab = name; sessionStorage.setItem('atelier-tab', name);
  for (const s of document.querySelectorAll('.screen')) s.hidden = s.dataset.screen !== name;
  for (const t of document.querySelectorAll('.tab')) { if (t.dataset.tab === name) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); }
  $('#navTitle').textContent = TITLES[name];
  renderScreen(name, true); placePill(); scrollTo(0, 0);
}
$('#tabbar').addEventListener('click', e => {
  const b = e.target.closest('.tab'); if (!b) return;
  haptic(6);
  if (b.dataset.tab === ui.tab) return scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  if (document.startViewTransition && !reduced()) document.startViewTransition(() => showTab(b.dataset.tab));
  else showTab(b.dataset.tab);
});
let titleObs;
function observeTitle() {
  titleObs?.disconnect();
  const t = document.querySelector(`[data-screen="${ui.tab}"] .large-title`); if (!t) return;
  titleObs = new IntersectionObserver(([e]) => $('#navbar').classList.toggle('scrolled', !e.isIntersecting), { rootMargin: '-52px 0px 0px 0px' });
  titleObs.observe(t);
}
addEventListener('resize', () => { placePill(); placeThumbs(); });

// ---------- Modales : le bouton retour d'Android ferme la feuille / l'aperçu ----------
const modals = [];
function pushModal(close) { modals.push(close); history.pushState({ modal: modals.length }, ''); }
addEventListener('popstate', () => { const c = modals.pop(); if (c) c(); });

// Feuille iOS : poignée, glisser vers le bas pour fermer, Annuler / titre / action.
function openSheet({ title = '', body, cancel = 'Annuler', ok = '', plain = false, onOk, mount }) {
  return new Promise(resolve => {
    const layer = document.createElement('div'); layer.className = 'sheet-layer';
    layer.innerHTML = `<div class="sheet-backdrop"></div><div class="sheet ${plain ? 'plain' : ''}" role="dialog" aria-modal="true" aria-label="${esc(title || 'Feuille')}">
      <div class="sheet-grabber"></div>
      ${title || ok ? `<div class="sheet-head"><button class="btn btn--plain" data-x="cancel">${cancel}</button><h2>${esc(title)}</h2>${ok ? `<button class="btn btn--plain strong" data-x="ok">${ok}</button>` : '<span></span>'}</div>` : ''}
      <div class="sheet-body">${body}</div></div>`;
    document.body.append(layer);
    const panel = layer.querySelector('.sheet');
    let result = null, closing = false;
    void layer.offsetHeight; layer.classList.add('open');   // reflow forcé : la transition part de l'état fermé
    pushModal(() => { layer.classList.remove('open'); setTimeout(() => layer.remove(), 400); resolve(result); });
    const close = v => { if (closing) return; closing = true; result = v; history.back(); };
    layer.querySelector('.sheet-backdrop').onclick = () => close(null);
    layer.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]'); if (!x) return;
      if (x.dataset.x === 'cancel') close(null);
      else if (x.dataset.x === 'val') { haptic(6); close(x.dataset.v); }
      else if (x.dataset.x === 'ok') {
        const v = onOk ? await onOk(panel) : true;
        if (v !== false && v != null) { haptic(10); close(v); }
      }
    });
    // glisser pour fermer
    let y0 = null, dy = 0;
    panel.addEventListener('pointerdown', e => {
      if (!e.target.closest('.sheet-grabber, .sheet-head') || e.target.closest('button')) return;
      y0 = e.clientY; dy = 0; layer.classList.add('dragging'); panel.setPointerCapture(e.pointerId);
    });
    panel.addEventListener('pointermove', e => { if (y0 == null) return; dy = Math.max(0, e.clientY - y0); panel.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 == null) return; y0 = null; layer.classList.remove('dragging'); panel.style.transform = ''; if (dy > 110) close(null); };
    panel.addEventListener('pointerup', end); panel.addEventListener('pointercancel', end);
    mount?.(panel);
  });
}
// Feuille de confirmation (action sheet)
function confirmSheet({ title, message = '', ok, destructive = false, quote = '' }) {
  return openSheet({ plain: true, body: `<div class="sheet-msg"><h3>${esc(title)}</h3>${message ? `<p>${message}</p>` : ''}</div>${quote}
    <div class="sheet-actions"><button class="btn btn--block ${destructive ? 'btn--destructive' : 'btn--prominent'}" data-x="val" data-v="1">${esc(ok)}</button>
    <button class="btn btn--block btn--gray" data-x="cancel">Annuler</button></div>` }).then(v => v === '1');
}
const formRow = (label, control) => `<div class="list-row" style="min-height:48px"><span class="row-main"><span class="row-title">${label}</span></span>${control}</div>`;
const sw = (name, on) => `<button type="button" class="switch" role="switch" data-name="${name}" aria-checked="${!!on}" aria-label="${name}"></button>`;
document.addEventListener('click', e => {
  const s = e.target.closest('.switch:not([data-act])'); if (!s) return;
  s.setAttribute('aria-checked', s.getAttribute('aria-checked') !== 'true'); haptic(6);
  s.dispatchEvent(new Event('change', { bubbles: true }));
});
const val = (panel, sel) => panel.querySelector(sel)?.value?.trim() ?? '';
const swOn = (panel, name) => panel.querySelector(`.switch[data-name="${name}"]`)?.getAttribute('aria-checked') === 'true';
function formError(panel, msg) { const e = panel.querySelector('.form-error'); if (e) e.textContent = msg; haptic([20, 60, 20]); return false; }

// ---------- Aperçu plein écran ----------
let current = null;
const momentQS = () => Object.entries(ui.moment).filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
const withQS = (url, extra) => !extra ? url : url + (url.includes('?') ? '&' : '?') + extra;
function openViewer(p) {
  current = p; tellSW();
  const body = $('#vbody'); body.innerHTML = '';
  $('#vtitle').textContent = p.title || p.id;
  $('#vskip').hidden = p.type !== 'html' || !!p.url || !!p.srcdoc; $('#vskip').classList.toggle('on', ui.skip);
  $('#vmoment').hidden = !!p.srcdoc || (!p.url && p.type !== 'html'); $('#vmoment').classList.toggle('on', !!momentQS());
  if (p.srcdoc) { const f = document.createElement('iframe'); f.srcdoc = p.srcdoc; f.allow = 'autoplay; fullscreen'; body.append(f); }
  else if (p.url) { const f = document.createElement('iframe'); f.src = withQS(p.url, momentQS()); body.append(f); }
  else if (p.type === 'html') { const f = document.createElement('iframe'); f.src = withQS(`view/art/${FOLDER[p.kind]}/${p.id}/art.html${ui.skip ? '?skip' : ''}`, momentQS()); f.allow = 'autoplay; fullscreen'; body.append(f); }
  else if (p.type === 'ascii') {
    fetch(`view/art/${FOLDER[p.kind]}/${p.id}/art.txt`).then(r => r.text()).then(t => {
      const lines = t.replace(/\s+$/, '').split('\n'), cols = Math.max(...lines.map(l => l.length)), rows = lines.length;
      const pre = document.createElement('pre'); pre.textContent = lines.join('\n');
      pre.style.fontSize = Math.min(innerWidth * .94 / (cols * .6), innerHeight * .85 / (rows * 1.15), 22) + 'px';
      body.append(pre);
    });
  } else body.innerHTML = '<div class="empty" style="color:#aaa;padding-top:40vh">Cette œuvre n\'a ni art.html ni art.txt.</div>';
  if ($('#viewer').hidden) { $('#viewer').hidden = false; pushModal(() => { $('#viewer').hidden = true; $('#vbody').innerHTML = ''; const cb = current?.onClose; current = null; cb?.(); }); }
  dimBar();
}
function dimBar() { const b = $('#vbar'); b.classList.remove('dim'); clearTimeout(dimBar.t); dimBar.t = setTimeout(() => b.classList.add('dim'), 3000); }
$('#vclose').onclick = () => history.back();
$('#vreload').onclick = () => current && openViewer(current);
$('#vskip').onclick = () => { ui.skip = !ui.skip; current && openViewer(current); };
$('#vmoment').onclick = () => momentSheet();
// Simuler le moment (heure du jour, météo, jour spécial) pour les œuvres qui utilisent moment.js
async function momentSheet(piece) {
  const opt = (name, cur, list) => `<select class="field" name="${name}">${list.map(([v, l]) => `<option value="${v}" ${v === (cur || '') ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  const days = (S?.f.dates.data || []).map(d => [d.title, d.title]);
  const v = await openSheet({
    title: 'Simuler le moment', ok: 'Appliquer',
    body: `<div class="form-group">${formRow('Moment', opt('phase', ui.moment.phase, [['', 'Réel'], ['aube', 'Aube'], ['jour', 'Jour'], ['crepuscule', 'Crépuscule'], ['nuit', 'Nuit']]))}
      ${formRow('Météo', opt('sky', ui.moment.sky, [['', 'Réelle'], ['clair', 'Ciel clair'], ['nuages', 'Nuages'], ['brouillard', 'Brouillard'], ['pluie', 'Pluie'], ['neige', 'Neige'], ['orage', 'Orage']]))}
      ${formRow('Jour spécial', opt('day', ui.moment.day, [['', 'Réel'], ...days, ...(days.some(d => /anniv/i.test(d[0])) ? [] : [['Anniversaire', 'Anniversaire (test)']])]))}</div>
      <p class="footnote">Pour les œuvres qui réagissent au moment (moment.js). Sur son téléphone, tout est réel.</p>`,
    onOk: panel => ({ phase: val(panel, '[name=phase]'), sky: val(panel, '[name=sky]'), day: val(panel, '[name=day]') }),
  });
  if (!v) return;
  ui.moment = v; if (piece) ui.skip = false;
  const p = piece || current; if (p) openViewer(p);
}
$('#vbar').addEventListener('pointerdown', dimBar);

// ---------- Feuilles métier ----------
async function pieceSheet(p) {
  const firstPending = upcoming().find(x => !x.published);
  const status = p.kind === 'draft' ? 'Brouillon' : p.kind === 'pending' ? 'En file d\'attente' : p.showAt > localNow() ? 'Publiée, pas encore visible' : 'Déjà vue';
  const actions = [
    ['view', 'eye', 'Voir', 'rose'],
    p.type === 'html' && ['moment', 'sun', 'Voir à un autre moment', 'orange'],
    p.type === 'html' && ['skip', 'skip', 'Voir sans l\'intro', 'purple'],
    p.kind === 'pending' && ['date', 'calendar', 'Changer la date', 'blue'],
    p.kind === 'draft' && ['queue', 'listPlus', 'Mettre en file d\'attente', 'green'],
    p.kind === 'pending' && ['unqueue', 'undo', 'Remettre en brouillon', 'gray'],
    p.kind === 'pending' && firstPending?.id === p.id && ['now', 'zap', 'Publier maintenant', 'orange'],
  ].filter(Boolean);
  const info = [['Statut', status], p.showAt && ['Apparition', cap(fmtAt(p.showAt))], ['Type', typeLabel(p)], ['Identifiant', p.id]].filter(Boolean);
  const v = await openSheet({
    title: p.title, cancel: 'Fermer',
    body: `<div class="list" style="margin-bottom:16px">${info.map(([k, x]) => `<div class="list-row" style="min-height:44px"><span class="row-main"><span class="row-sub" style="white-space:normal">${k}</span></span><span class="row-trail" style="max-width:62%;text-align:right">${esc(x)}</span></div>`).join('')}</div>
      <div class="list">${actions.map(([k, i, l, c]) => `<button class="list-row" data-x="val" data-v="${k}">${icoBox(i, c)}<span class="row-main"><span class="row-title">${l}</span></span><span class="chev">${ic('chevR')}</span></button>`).join('')}</div>`,
  });
  if (!v) return;
  if (v === 'view' || v === 'skip') { ui.skip = v === 'skip'; return openViewer(p); }
  if (v === 'date') return dateSheet(p);
  if (v === 'moment') return momentSheet(p);
  if (v === 'queue' || v === 'unqueue') {
    const piece = S.pieces.find(x => x.id === p.id), was = piece.kind;
    return withUndo(v === 'queue' ? `« ${p.title} » mise en file` : `« ${p.title} » remise en brouillon`, {
      apply: () => { piece.kind = v === 'queue' ? 'pending' : 'draft'; S.pending = plan(); },
      undo: () => { piece.kind = was; S.pending = plan(); },
      commit: async () => {
        const r = await runWorkflow('atelier.yml', { cmd: v, id: p.id }, v === 'queue' ? 'Mise en file…' : 'Retrait…');
        r === 'success' ? hud(v === 'queue' ? 'Ajoutée à la file d\'attente' : 'Remise en brouillon') : hud(`Échec (${r}), voir Réglages › Activité`, 'bad', 4500);
        load();
      },
    });
  }
  if (v === 'now') {
    if (!await confirmSheet({ title: 'Publier tout de suite ?', message: `« ${esc(p.title)} » apparaîtra immédiatement sur son téléphone, au lieu de ${esc(fmtAt(p.showAt))}.`, ok: 'Publier maintenant', destructive: true })) return;
    const r = await runWorkflow('daily.yml', { action: 'publier', now: 'true' }, 'Publication…');
    r === 'success' ? hud('Publiée, visible d\'ici 1 à 2 min') : hud(`Échec (${r})`, 'bad', 4500);
    return load();
  }
}

async function dateSheet(p) {
  const auto = !p.meta.date;
  const v = await openSheet({
    title: 'Date d\'apparition', ok: 'Enregistrer',
    body: `<div class="form-group">${formRow('Suivre le rythme', sw('auto', auto))}
      ${formRow('Jour', `<input class="field" type="date" name="d" value="${esc(p.showAt.slice(0, 10))}" min="${addDays(todayUTC(), 1)}" ${auto ? 'disabled' : ''}>`)}
      ${formRow('Heure', `<input class="field" type="time" name="t" value="${esc(p.meta.time || S.sched.time)}">`)}</div>
      <p class="form-error" role="alert"></p>
      <p class="footnote">Heure de son téléphone. « Suivre le rythme » : ${S.sched.everyDays} jours après l'œuvre précédente.</p>`,
    mount: panel => panel.addEventListener('change', e => { if (e.target.matches('.switch')) panel.querySelector('[name=d]').disabled = swOn(panel, 'auto'); }),
    onOk: panel => {
      const d = val(panel, '[name=d]'), t = val(panel, '[name=t]');
      if (!swOn(panel, 'auto') && !d) return formError(panel, 'Choisis un jour.');
      return { auto: swOn(panel, 'auto'), d, t };
    },
  });
  if (!v) return;
  const meta = { ...p.meta };
  if (v.auto) delete meta.date; else meta.date = v.d;
  if (v.t && v.t !== S.sched.time) meta.time = v.t; else delete meta.time;
  hud('Enregistrement…', 'wait', 0);
  await putJSON(`art/_pending/${p.id}/meta.json`, meta, p.metaSha, `Atelier : date de ${p.id}`);
  hud('Date enregistrée'); load();
}

async function planSheet(key, preset = {}) {
  const editing = key && planned()[key] != null;
  const day = editing ? key.slice(0, 10) : preset.day || addDays(todayL(), 1);
  const precise = editing ? isPrecise(key) : !!preset.time;
  const noteFor = on => on ? 'Envoyée à la minute près (heure de son téléphone).' : `Envoyée le matin vers ${morningTime()}, à la place du message automatique.`;
  const v = await openSheet({
    title: editing ? 'Notification' : 'Planifier', ok: 'Enregistrer',
    body: `<div class="form-group">${formRow('Jour', `<input class="field" type="date" name="d" value="${day}" min="${todayL()}">`)}
      ${formRow('Heure précise', sw('precise', precise))}
      <div data-time ${precise ? '' : 'hidden'}>${formRow('Heure', `<input class="field" type="time" name="t" value="${editing && precise ? key.slice(11, 16) : preset.time || '00:00'}">`)}</div></div>
      <div class="form-label">Message</div>
      <div class="form-group"><textarea class="field" name="m" placeholder="Ce qu'elle lira…" aria-label="Message">${esc(editing ? planned()[key] : preset.text || '')}</textarea></div>
      <p class="form-error" role="alert"></p>
      <p class="footnote" data-note>${noteFor(precise)}</p>
      ${editing ? '<div class="sheet-actions" style="margin-top:18px"><button class="btn btn--block btn--destructive-tinted" data-x="val" data-v="delete">Supprimer la notification</button></div>' : ''}`,
    mount: panel => panel.addEventListener('change', e => {
      if (!e.target.matches('.switch')) return;
      const on = swOn(panel, 'precise');
      panel.querySelector('[data-time]').hidden = !on;
      panel.querySelector('[data-note]').textContent = noteFor(on);
    }),
    onOk: panel => {
      const d = val(panel, '[name=d]'), t = val(panel, '[name=t]'), m = val(panel, '[name=m]'), p = swOn(panel, 'precise');
      if (!d) return formError(panel, 'Choisis un jour.');
      if (!m) return formError(panel, 'Écris le message.');
      if (p && new Date(`${d}T${t}`) <= new Date()) return formError(panel, 'Cette heure est déjà passée.');
      const k = p ? `${d}T${t}` : d;
      if (k !== key && planned()[k] != null) return formError(panel, 'Un message est déjà prévu à ce moment-là.');
      return { k, m };
    },
  });
  if (!v) return;
  const data = { ...planned() };
  if (v === 'delete') { delete data[key]; return undoSave('planned', data, `Atelier : notification du ${key} supprimée`, 'Notification supprimée'); }
  else { if (editing) delete data[key]; data[v.k] = v.m; }
  hud('Enregistrement…', 'wait', 0);
  await save('planned', Object.fromEntries(Object.entries(data).sort(([a], [b]) => a < b ? -1 : 1)), v === 'delete' ? `Atelier : notification du ${key} supprimée` : `Atelier : notification du ${v.k}`);
  hud(v === 'delete' ? 'Supprimée' : isPrecise(v.k) ? `Prévue ${fmtAt(v.k)}` : `Prévue ${relDay(v.k)} matin`);
  renderAll(false);
  // heure précise dans moins de 90 min : on lance l'envoi tout de suite (GitHub met ~1 min à démarrer, puis attend
  // la minute exacte) au lieu d'attendre le prochain passage planifié, souvent en retard
  if (v !== 'delete' && isPrecise(v.k) && new Date(v.k) - Date.now() < 90 * 60e3)
    gh('/actions/workflows/precise.yml/dispatches', { method: 'POST', body: JSON.stringify({ ref: BRANCH }) }).catch(() => hud('Lancement impossible, réessaie', 'bad', 3500));
}

async function msgSheet(idx) {
  const msgs = S.f.messages.data || [], editing = idx != null;
  const v = await openSheet({
    title: editing ? 'Message du quotidien' : 'Nouveau message', ok: editing ? 'Enregistrer' : 'Ajouter',
    body: `<div class="form-group"><textarea class="field" name="m" placeholder="sbah lkhir…" aria-label="Message">${esc(editing ? msgs[idx] : '')}</textarea></div><p class="form-error" role="alert"></p>
      ${editing ? '<div class="sheet-actions"><button class="btn btn--block btn--destructive-tinted" data-x="val" data-v="delete">Supprimer le message</button></div>' : ''}`,
    onOk: panel => val(panel, '[name=m]') || formError(panel, 'Écris le message.'),
  });
  if (!v) return;
  const data = msgs.slice();
  if (v === 'delete') { data.splice(idx, 1); return undoSave('messages', data, 'Atelier : message du quotidien supprimé', 'Message supprimé'); }
  else if (editing) data[idx] = v; else data.push(v);
  hud('Enregistrement…', 'wait', 0);
  await save('messages', data, v === 'delete' ? 'Atelier : message du quotidien supprimé' : 'Atelier : messages du quotidien');
  hud(v === 'delete' ? 'Supprimé' : 'Enregistré'); renderAll(false);
}

async function dateImpSheet(id, presetDay) {
  const all = S.f.dates.data || [], x = all.find(d => d.id === id), editing = !!x;
  const remind = x?.remind ?? 3;
  const v = await openSheet({
    title: editing ? 'Date importante' : 'Nouvelle date', ok: editing ? 'Enregistrer' : 'Ajouter',
    body: `<div class="form-group"><input class="field" name="title" placeholder="Anniversaire, rencontre…" value="${esc(x?.title || '')}" aria-label="Nom" style="background:none;border-radius:0;min-height:48px"></div>
      <div class="form-group">${formRow('Date', `<input class="field" type="date" name="d" value="${esc(x?.date || presetDay || todayL())}">`)}
      ${formRow('Chaque année', sw('yearly', x ? x.yearly !== false : true))}
      ${formRow('Rappel', `<select class="field" name="r">${[0, 1, 3, 7, 14].map(n => `<option value="${n}" ${n === remind ? 'selected' : ''}>${n ? `${n} j avant` : 'Le jour même'}</option>`).join('')}</select>`)}</div>
      <p class="form-error" role="alert"></p>
      <p class="footnote">L'alerte arrive le matin sur ton téléphone (active les alertes dans Réglages), avec aussi un rappel le jour même. Les œuvres connaissent aussi ce jour (nom et date sont lisibles sur son site).</p>
      ${editing ? '<div class="sheet-actions" style="margin-top:18px"><button class="btn btn--block btn--destructive-tinted" data-x="val" data-v="delete">Supprimer la date</button></div>' : ''}`,
    onOk: panel => {
      const title = val(panel, '[name=title]'), d = val(panel, '[name=d]');
      if (!title) return formError(panel, 'Donne un nom à cette date.');
      if (!d) return formError(panel, 'Choisis la date.');
      return { title, date: d, yearly: swOn(panel, 'yearly'), remind: +val(panel, '[name=r]') };
    },
  });
  if (!v) return;
  let data = all.slice();
  if (v === 'delete') return undoSave('dates', data.filter(d => d.id !== id), 'Atelier : dates importantes', `« ${x.title} » supprimée`);
  else if (editing) data = data.map(d => d.id === id ? { ...d, ...v } : d);
  else data.push({ id: uid(), ...v });
  hud('Enregistrement…', 'wait', 0);
  await save('dates', data, 'Atelier : dates importantes');
  hud(v === 'delete' ? 'Supprimée' : 'Enregistrée');
  if (v !== 'delete') { ui.sel = nextOcc(v); ui.cal = new Date(+ui.sel.slice(0, 4), +ui.sel.slice(5, 7) - 1, 1); }
  renderAll(false);
}

async function ideaSheet(id) {
  const all = S.f.ideas.data || [], x = all.find(i => i.id === id); if (!x) return;
  const v = await openSheet({
    title: x.kind === 'msg' ? 'Idée de message' : 'Idée d\'œuvre', ok: 'Enregistrer',
    body: `<div class="form-group"><textarea class="field" name="m" aria-label="Idée">${esc(x.text)}</textarea></div><p class="form-error" role="alert"></p>
      <div class="sheet-actions">
      ${x.kind === 'msg' ? `<button class="btn btn--block btn--tinted" data-x="val" data-v="plan">${ic('bell')} Planifier ce message</button>` : ''}
      <button class="btn btn--block btn--gray" data-x="val" data-v="toggle">${ic(x.done ? 'circle' : 'checkCircle')} ${x.done ? 'Remettre à faire' : 'Marquer comme réalisée'}</button>
      <button class="btn btn--block btn--destructive-tinted" data-x="val" data-v="delete">Supprimer l'idée</button></div>
      <p class="footnote">Ajoutée ${esc(relDay(x.at.slice(0, 10)))}.</p>`,
    onOk: panel => val(panel, '[name=m]') ? { text: val(panel, '[name=m]') } : formError(panel, 'L\'idée est vide.'),
  });
  if (!v) return;
  if (v === 'plan') return planSheet(null, { text: x.text, day: addDays(todayL(), 1) });
  if (v === 'delete') return undoSave('ideas', all.filter(i => i.id !== id), 'Atelier : carnet', 'Idée supprimée');
  const data = v === 'delete' ? all.filter(i => i.id !== id) : all.map(i => i.id !== id ? i : v === 'toggle' ? { ...i, done: !i.done } : { ...i, ...v });
  hud('Enregistrement…', 'wait', 0);
  await save('ideas', data, 'Atelier : carnet');
  hud(v === 'delete' ? 'Supprimée' : v === 'toggle' ? (x.done ? 'Remise à faire' : 'Réalisée 🎉') : 'Enregistrée'); renderAll(false);
}

const b64url = s => { const r = atob((s + '='.repeat((4 - s.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };
async function toggleAlerts(el) {
  if (!('PushManager' in window) || !('Notification' in window)) return hud('Notifications indisponibles ici', 'bad', 3500);
  const reg = await navigator.serviceWorker.ready, on = !alertsOn();
  el.setAttribute('aria-checked', on); haptic(6);
  try {
    if (on) {
      if (await Notification.requestPermission() !== 'granted') { el.setAttribute('aria-checked', false); return hud('Autorise les notifications pour l\'Atelier', 'bad', 4000); }
      const sub = (await reg.pushManager.getSubscription()) || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64url(VAPID_PUBLIC) });
      const json = sub.toJSON();
      hud('Activation…', 'wait', 0);
      await save('owner', json, 'Atelier : alertes activées');
      localStorage.setItem('atelier-sub', json.endpoint); hud('Alertes activées');
    } else {
      hud('Désactivation…', 'wait', 0);
      await (await reg.pushManager.getSubscription())?.unsubscribe();
      await save('owner', {}, 'Atelier : alertes désactivées');
      localStorage.removeItem('atelier-sub'); hud('Alertes désactivées');
    }
  } catch (e) { el.setAttribute('aria-checked', !on); throw e; }
}

const TZS = ['Europe/Paris', 'Africa/Casablanca', 'Europe/Brussels', 'Europe/Madrid', 'Europe/London', 'America/Montreal', 'America/New_York', 'Asia/Dubai'];
async function citySheet() {
  let found = [];
  const v = await openSheet({
    title: 'Sa ville', cancel: 'Fermer',
    body: `<div class="form-group"><input class="field" name="q" type="search" placeholder="Rechercher une ville…" aria-label="Ville" autocomplete="off" style="background:none;border-radius:0;min-height:48px"></div>
      <div data-res class="list" hidden></div><p class="footnote" data-msg>La ville n'est utilisée que par les œuvres (météo, lever et coucher du soleil).</p>`,
    mount: panel => {
      const q = panel.querySelector('[name=q]'), res = panel.querySelector('[data-res]'), msg = panel.querySelector('[data-msg]');
      let t; q.addEventListener('input', () => {
        clearTimeout(t); const term = q.value.trim(); if (term.length < 2) { res.hidden = true; return; }
        t = setTimeout(async () => {
          try {
            const j = await (await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=6&language=fr`)).json();
            found = j.results || [];
            res.hidden = !found.length; msg.textContent = found.length ? '' : 'Aucune ville trouvée.';
            res.innerHTML = found.map((c, i) => `<button class="list-row" data-x="val" data-v="${i}"><span class="row-main"><span class="row-title">${esc(c.name)}</span><span class="row-sub">${esc([c.admin1, c.country].filter(Boolean).join(', '))}</span></span></button>`).join('');
          } catch (_) { msg.textContent = 'Pas de connexion.'; }
        }, 300);
      });
      setTimeout(() => q.focus(), 350);
    },
  });
  if (v == null || !found[+v]) return;
  const c = found[+v];
  hud('Enregistrement…', 'wait', 0);
  await save('moment', { ...S.f.moment?.data, place: { name: c.name, lat: +c.latitude.toFixed(4), lon: +c.longitude.toFixed(4) } }, `Atelier : ville ${c.name}`);
  hud(`Ville : ${c.name}`); renderAll(false);
}
async function tzSheet() {
  const cur = S.f.config.data?.timezone || 'Europe/Paris';
  const opts = [...new Set([cur, Intl.DateTimeFormat().resolvedOptions().timeZone, ...TZS])];
  const v = await openSheet({
    title: 'Fuseau horaire', cancel: 'Fermer',
    body: `<div class="list">${opts.map(z => `<button class="list-row" data-x="val" data-v="${esc(z)}"><span class="row-main"><span class="row-title">${esc(z.split('/').pop().replace('_', ' '))}</span><span class="row-sub">${esc(z)}</span></span>${z === cur ? `<span style="color:var(--accent-text)">${ic('check')}</span>` : ''}</button>`).join('')}</div>`,
  });
  if (!v || v === cur) return;
  hud('Enregistrement…', 'wait', 0);
  await save('config', { ...S.f.config.data, timezone: v }, `Atelier : fuseau ${v}`);
  hud('Fuseau enregistré'); renderAll(false);
}

async function siteAtSheet() {
  const v = await openSheet({
    title: 'Son site à une date', ok: 'Voir',
    body: `<div class="form-group">${formRow('Date et heure', `<input class="field" type="datetime-local" name="at" value="${localNow()}">`)}</div><p class="footnote">Avec les œuvres publiées et celles de la file, à leur date prévue.</p>`,
    onOk: panel => val(panel, '[name=at]') || false,
  });
  if (!v) return;
  // son vrai site, servi depuis le dépôt par le service worker de l'Atelier, avec la file en plus
  const extra = S.pending.map(p => ({ id: p.id, type: p.type, showAt: p.showAt, dir: '_pending' }));
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(extra))));
  openViewer({ title: `Son site, ${fmtAt(v)}`, url: `view/fleurs.html?at=${encodeURIComponent(v.slice(0, 16))}&plan=${encodeURIComponent(b64)}` });
}

// ---------- Actions ----------
// ---------- Créer une œuvre depuis un modèle (admin/models/*.html) ----------
// Le modèle est une page autonome avec « /*DATA*/null » : on y met le texte (et « photo.jpg »), puis on enregistre
// art.html + meta.json (+ photo.jpg) en un seul commit, dans les brouillons ou directement dans la file d'attente.
const MODELS = {
  photo:  { name: 'Photo + message', icon: 'image', color: 'rose', desc: 'Ta photo, et ton message qui apparaît mot à mot.' },
  lettre: { name: 'Lettre écrite à la main', icon: 'pen', color: 'orange', desc: 'Une feuille, l\'encre écrit ta lettre, cachet de cire.' },
  ciel:   { name: 'Ciel étoilé', icon: 'star', color: 'purple', desc: 'Les étoiles dessinent un cœur, puis ton texte.' },
  compte: { name: 'Compte à rebours', icon: 'timer', color: 'blue', desc: 'Jusqu\'au moment choisi, puis ton message.' },
};
let creating = null; // { model, v: {champs du formulaire}, photo: dataURL }
const slugify = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'surprise';
const nextPieceId = title => `${String(Math.max(0, ...[...S.pieces, ...S.live].map(p => parseInt(p.id, 10) || 0)) + 1).padStart(3, '0')}-${slugify(title)}`;

// Photo réduite (1600 px au plus, JPEG) : légère à envoyer et à charger sur son téléphone
async function photoData(file) {
  let img;
  try { img = await createImageBitmap(file, { imageOrientation: 'from-image' }); }
  catch (_) { img = new Image(); img.src = URL.createObjectURL(file); await img.decode(); }
  const w = img.width, h = img.height, k = Math.min(1, 1600 / Math.max(w, h));
  const c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .85);
}
// Les données que lit le modèle
function modelData(model, v, photoSrc) {
  if (model === 'photo') return { photo: photoSrc, message: v.message, signature: v.signature };
  if (model === 'lettre') return { text: v.message, signature: v.signature };
  if (model === 'ciel') return { text: v.message, subtext: v.signature };
  return { title: v.ctitle, target: `${v.tday}T${v.ttime || '00:00'}`, message: v.message };
}
async function buildPiece(model, v, photoSrc) {
  const r = await fetch(`models/${model}.html`); if (!r.ok) throw new Error('modèle introuvable');
  const json = JSON.stringify(modelData(model, v, photoSrc)).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, ' ');
  return (await r.text()).replace('/*DATA*/null', () => json);
}
// Plusieurs fichiers en un seul commit (API Git de GitHub)
async function commitFiles(files, message) {
  const blobs = await Promise.all(files.map(f => gh('/git/blobs', { method: 'POST', body: JSON.stringify(f.b64 ? { content: f.b64, encoding: 'base64' } : { content: f.text, encoding: 'utf-8' }) })));
  for (let attempt = 0; ; attempt++) {
    const ref = await gh(`/git/ref/heads/${BRANCH}`), head = ref.object.sha, base = await gh(`/git/commits/${head}`);
    const tree = await gh('/git/trees', { method: 'POST', body: JSON.stringify({ base_tree: base.tree.sha, tree: files.map((f, i) => ({ path: f.path, mode: '100644', type: 'blob', sha: blobs[i].sha })) }) });
    const commit = await gh('/git/commits', { method: 'POST', body: JSON.stringify({ message, tree: tree.sha, parents: [head] }) });
    try { await gh(`/git/refs/heads/${BRANCH}`, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) }); return; }
    catch (e) { if (e.status !== 422 || attempt >= 2) throw e; } // quelqu'un a poussé entre-temps : on recommence sur le nouveau commit
  }
}

async function createFlow() {
  const m = await openSheet({
    title: 'Créer une œuvre', cancel: 'Fermer',
    body: `<div class="list">${Object.entries(MODELS).map(([k, x]) => `<button class="list-row" data-x="val" data-v="${k}">${icoBox(x.icon, x.color)}<span class="row-main"><span class="row-title">${x.name}</span><span class="row-sub" style="white-space:normal">${x.desc}</span></span><span class="chev">${ic('chevR')}</span></button>`).join('')}</div>
      <p class="footnote">Tu remplis, tu regardes l'aperçu, puis tu la mets en file ou tu la gardes en brouillon.</p>`,
  });
  if (!m) return;
  creating = { model: m, v: {}, photo: null };
  return createForm();
}
async function createForm() {
  const { model, v } = creating, M = MODELS[model];
  const ta = (ph, rows = 4) => `<textarea class="field" name="message" dir="auto" rows="${rows}" placeholder="${ph}" aria-label="Texte">${esc(v.message || '')}</textarea>`;
  const input = (name, label, ph, extra = '') => formRow(label, `<input class="field" name="${name}" dir="auto" placeholder="${ph}" value="${esc(v[name] || '')}" ${extra}>`);
  let body = '';
  if (model === 'photo') body += `<div class="form-group" style="padding:12px">
      <img class="pick-prev" alt="" ${creating.photo ? `src="${creating.photo}"` : 'hidden'} style="display:block;width:100%;max-height:42vh;object-fit:cover;border-radius:10px;margin-bottom:10px">
      <label class="btn btn--tinted btn--block" style="cursor:pointer">${ic('image')} <span class="pick-label">${creating.photo ? 'Changer de photo' : 'Choisir une photo'}</span><input type="file" accept="image/*" name="photo" hidden></label></div>`;
  if (model === 'compte') body += `<div class="form-group">${input('ctitle', 'Titre', 'bach ntla9aw…')}
      ${formRow('Jour', `<input class="field" type="date" name="tday" value="${esc(v.tday || '')}" min="${todayL()}">`)}
      ${formRow('Heure', `<input class="field" type="time" name="ttime" value="${esc(v.ttime || '00:00')}">`)}</div>
      <p class="form-label">Message quand on arrive à zéro</p>`;
  else body += `<p class="form-label">${model === 'lettre' ? 'Ta lettre' : 'Ton message'}</p>`;
  body += `<div class="form-group">${model === 'lettre' ? ta('3omri…', 9) : ta(model === 'compte' ? 'wsselna 💗' : 'nbghik…')}</div>`;
  if (model !== 'compte') body += `<div class="form-group">${input('signature', model === 'ciel' ? 'Petite phrase' : 'Signature', model === 'ciel' ? 'sous le texte (facultatif)' : 'facultatif')}</div>`;
  body += `<p class="form-label">Dans l'Atelier</p><div class="form-group">${input('title', 'Nom de l\'œuvre', M.name.toLowerCase())}
      ${formRow('Jour d\'apparition', `<input class="field" type="date" name="day" value="${esc(v.day || '')}" min="${addDays(todayUTC(), 1)}">`)}
      ${formRow('Heure', `<input class="field" type="time" name="time" value="${esc(v.time || S.sched.time)}">`)}</div>
      <p class="form-error" role="alert"></p>
      <p class="footnote">Écris en darija, en lettres latines ou arabes. Sans jour choisi, elle suit le rythme (${S.sched.everyDays} jours après la précédente), heure de son téléphone.</p>`;
  const r = await openSheet({
    title: M.name, ok: 'Aperçu', body,
    mount: panel => panel.querySelector('[name=photo]')?.addEventListener('change', async e => {
      const f = e.target.files[0]; if (!f) return;
      const lab = panel.querySelector('.pick-label'); lab.textContent = 'Préparation…';
      try {
        creating.photo = await photoData(f);
        const im = panel.querySelector('.pick-prev'); im.src = creating.photo; im.hidden = false; lab.textContent = 'Changer de photo';
      } catch (_) { lab.textContent = 'Choisir une photo'; formError(panel, 'Cette photo ne s\'ouvre pas, essaie une autre.'); }
    }),
    onOk: panel => {
      const x = {}; for (const el of panel.querySelectorAll('[name]')) if (el.name !== 'photo') x[el.name] = el.value.trim();
      Object.assign(creating.v, x);
      if (model === 'photo' && !creating.photo) return formError(panel, 'Choisis une photo.');
      if (model === 'compte' && !x.tday) return formError(panel, 'Choisis le jour du compte à rebours.');
      if (model === 'compte' && !x.ctitle) return formError(panel, 'Écris un titre.');
      if (model !== 'compte' && !x.message) return formError(panel, 'Écris ton message.');
      return x;
    },
  });
  if (!r) return; // fermée : le brouillon en cours reste en mémoire jusqu'au prochain « Créer »
  return createPreview();
}
async function createPreview() {
  const { model, v } = creating;
  let html; try { html = await buildPiece(model, v, creating.photo); } catch (e) { return hud('Erreur : ' + e.message, 'bad', 4000); }
  openViewer({ title: v.title || MODELS[model].name, srcdoc: html, onClose: () => setTimeout(createDecide, 350) });
}
async function createDecide() {
  if (!creating) return;
  const d = await openSheet({ plain: true, body: `<div class="sheet-msg"><h3>${esc(creating.v.title || MODELS[creating.model].name)}</h3><p>Elle te plaît ?</p></div>
    <div class="sheet-actions">
      <button class="btn btn--block btn--prominent" data-x="val" data-v="queue">Mettre en file d'attente</button>
      <button class="btn btn--block btn--tinted" data-x="val" data-v="draft">Garder en brouillon</button>
      <button class="btn btn--block btn--gray" data-x="val" data-v="edit">Modifier</button>
      <button class="btn btn--block btn--gray" data-x="val" data-v="preview">Revoir l'aperçu</button>
      <button class="btn btn--block btn--destructive-tinted" data-x="val" data-v="drop">Abandonner</button>
    </div>` });
  if (d === 'edit') return createForm();
  if (d === 'preview') return createPreview();
  if (d === 'drop') { if (await confirmSheet({ title: 'Abandonner cette œuvre ?', message: 'Ce que tu as écrit sera perdu.', ok: 'Abandonner', destructive: true })) creating = null; else createDecide(); return; }
  if (d !== 'queue' && d !== 'draft') return; // fermée sans choisir : on garde tout, « Créer une œuvre » la reprendra
  const { model, v } = creating, title = v.title || MODELS[model].name, id = nextPieceId(title), dir = d === 'queue' ? '_pending' : '_drafts';
  const meta = { title, model, ...(v.day ? { date: v.day } : {}), ...(v.time && v.time !== S.sched.time ? { time: v.time } : {}) };
  hud(d === 'queue' ? 'Mise en file…' : 'Enregistrement…', 'wait', 0);
  try {
    const files = [
      { path: `art/${dir}/${id}/art.html`, text: await buildPiece(model, v, creating.photo ? 'photo.jpg' : '') },
      { path: `art/${dir}/${id}/meta.json`, text: JSON.stringify(meta, null, 2) + '\n' },
    ];
    if (creating.photo) files.push({ path: `art/${dir}/${id}/photo.jpg`, b64: creating.photo.split(',')[1] });
    await commitFiles(files, `Atelier : nouvelle œuvre ${id} (${MODELS[model].name.toLowerCase()})${d === 'queue' ? ', en file' : ''}`);
    creating = null;
    hud(d === 'queue' ? 'En file d\'attente 💌' : 'Gardée en brouillon');
    ui.artSeg = d === 'queue' ? 'up' : 'drafts'; showTab('art'); load();
  } catch (e) {
    hud(e.status === 403 || e.status === 404 ? 'Accès refusé : le jeton doit pouvoir écrire (Contents)' : 'Échec : ' + e.message, 'bad', 5000);
  }
}
async function resumeCreate() {
  if (!creating) return createFlow();
  const r = await openSheet({ plain: true, body: `<div class="sheet-msg"><h3>Une œuvre est en cours</h3><p>« ${esc(creating.v.title || MODELS[creating.model].name)} », pas encore enregistrée.</p></div>
    <div class="sheet-actions"><button class="btn btn--block btn--prominent" data-x="val" data-v="resume">La reprendre</button>
    <button class="btn btn--block btn--gray" data-x="val" data-v="new">En créer une autre</button></div>` });
  if (r === 'resume') return createForm();
  if (r === 'new') { creating = null; return createFlow(); }
}

async function act(a, id, el) {
  if (!S) return;
  try {
    switch (a) {
      case 'view': haptic(6); return openViewer(findPiece(id));
      case 'piece': haptic(6); return pieceSheet(findPiece(id));
      case 'calday': haptic(4); ui.sel = id; if (id.slice(0, 7) !== ymd(ui.cal).slice(0, 7)) ui.cal = new Date(+id.slice(0, 4), +id.slice(5, 7) - 1, 1); return renderScreen('cal', false);
      case 'calmove': haptic(4); ui.cal = new Date(ui.cal.getFullYear(), ui.cal.getMonth() + +id, 1); return renderScreen('cal', false);
      case 'addplan': return planSheet(null, { day: id || undefined });
      case 'editplan': return planSheet(id);
      case 'addmsg': return msgSheet(null);
      case 'editmsg': return msgSheet(+id);
      case 'adddate': return dateImpSheet(null, id || undefined);
      case 'editdate': return dateImpSheet(id);
      case 'idea': return ideaSheet(id);
      case 'alerts': return toggleAlerts(el);
      case 'tz': return tzSheet();
      case 'city': return citySheet();
      case 'create': haptic(6); return resumeCreate();
      case 'accent': haptic(6); THEME.set({ accent: id }); return renderScreen('more', false);
      case 'testmode': return el?.classList.contains('test-banner') ? showTab('more') : toggleTest();
      case 'site': return openViewer({ title: 'Son site, maintenant', url: SITE + 'fleurs.html' });
      case 'siteat': return siteAtSheet();
      case 'gh': return open(`https://github.com/${OWNER}/${REPO}`, '_blank');
      case 'logout': if (await confirmSheet({ title: 'Se déconnecter ?', message: 'Le jeton sera effacé de ce téléphone.', ok: 'Se déconnecter', destructive: true })) logout(); return;
      case 'sendnow': {
        const txt = $('#sendtxt').value.trim();
        if (!await confirmSheet({ title: 'Envoyer maintenant ?', quote: `<div class="quote"><small>Pour toi 💌</small>${esc(txt || messageFor(todayUTC()).text)}</div>`, ok: 'Envoyer' })) return;
        const r = await runWorkflow('daily.yml', { action: 'notifier', message: txt }, 'Envoi…');
        if (r === 'success') { hud('Notification envoyée 💌'); $('#sendtxt').value = ''; } else hud(`Échec (${r}), voir Réglages › Activité`, 'bad', 4500);
        return;
      }
      case 'addidea': {
        const text = $('#ideatxt').value.trim(); if (!text) return;
        el.disabled = true;
        await save('ideas', [...(S.f.ideas.data || []), { id: uid(), text, kind: ui.kind, at: new Date().toISOString(), done: false }], 'Atelier : nouvelle idée');
        hud('Ajoutée au carnet'); if (ui.ideasSeg !== 'all' && ui.ideasSeg !== ui.kind) ui.ideasSeg = 'all';
        return renderScreen('ideas', true);
      }
    }
  } catch (e) {
    if (e.status === 401) logout('Jeton refusé ou expiré.');
    else if (e.status === 403 || e.status === 404) hud('Accès refusé : vérifie les droits du jeton', 'bad', 4500);
    else hud(e.message.startsWith('Failed') ? 'Pas de connexion' : 'Erreur : ' + e.message, 'bad', 4500);
    if (a === 'addidea' && el) el.disabled = false;
  }
}
document.addEventListener('click', e => {
  const seg = e.target.closest('.segmented button');
  if (seg) {
    const s = seg.closest('.segmented'), key = s.dataset.seg; if (ui[key] === seg.dataset.k) return;
    ui[key] = seg.dataset.k; haptic(4);
    if (key === 'themeMode') { window.THEME?.set({ mode: ui[key] }); return renderScreen('more', false); }
    for (const b of s.querySelectorAll('button')) b.setAttribute('aria-pressed', b === seg);
    placeThumbs(s.parentElement);
    const body = document.querySelector(`[data-body="${key}"]`);
    if (body) body.innerHTML = key === 'artSeg' ? artBody() : ideasBody();
    return;
  }
  const b = e.target.closest('[data-act]'); if (!b || b.closest('.sheet')) return;
  e.preventDefault(); act(b.dataset.act, b.dataset.id, b);
});
document.addEventListener('input', e => { if (e.target.id === 'ideatxt') $('#ideaSend').disabled = !e.target.value.trim(); });
$('#refresh').onclick = () => { haptic(6); load(); };

// ---------- Tirer pour actualiser ----------
let ptrY = null, ptrD = 0, ptrHit = false;
addEventListener('touchstart', e => { ptrY = scrollY <= 0 && !modals.length && !e.target.closest('textarea, .sheet, #viewer') ? e.touches[0].clientY : null; ptrD = 0; ptrHit = false; }, { passive: true });
addEventListener('touchmove', e => {
  if (ptrY == null) return;
  ptrD = Math.max(0, e.touches[0].clientY - ptrY);
  const p = $('#ptr'); p.style.opacity = Math.min(1, ptrD / 90); p.style.transform = `translateY(${Math.min(ptrD * .45, 46) - 20}px) rotate(${ptrD * 3}deg)`;
  if (ptrD > 90 && !ptrHit) { ptrHit = true; haptic(6); }
}, { passive: true });
addEventListener('touchend', () => {
  if (ptrY == null) return;
  const p = $('#ptr');
  if (ptrD > 90) { p.classList.add('go'); load().finally(() => { p.classList.remove('go'); p.style.opacity = 0; }); }
  else p.style.opacity = 0;
  ptrY = null;
});

// ---------- Connexion ----------
const cfgData = () => TOKEN ? { owner: OWNER, repo: REPO, branch: BRANCH, token: TOKEN } : null;
// le service worker des aperçus a besoin du jeton : on le lui donne directement, et il peut aussi le demander
function tellSW() { try { navigator.serviceWorker?.controller?.postMessage({ type: 'atelier-cfg', cfg: cfgData() }); } catch (_) {} }
navigator.serviceWorker?.addEventListener('message', e => { if (e.data?.type === 'atelier-cfg?' && e.ports[0]) e.ports[0].postMessage(cfgData() || {}); });
navigator.serviceWorker?.addEventListener('controllerchange', tellSW);
async function saveCfg() {
  tellSW();
  try {
    const c = await caches.open('atelier-cfg');
    if (TOKEN) await c.put('cfg', new Response(JSON.stringify({ owner: OWNER, repo: REPO, branch: BRANCH, token: TOKEN })));
    else await c.delete('cfg');
  } catch (_) {}
}
function logout(msg) {
  TOKEN = ''; localStorage.removeItem('atelier-token'); localStorage.removeItem('atelier-cache'); S = null; saveCfg();
  $('#login').hidden = false; $('#tokerr').textContent = msg || '';
}
$('#tokok').onclick = async () => {
  TOKEN = $('#tok').value.trim(); $('#tokerr').textContent = '';
  if (!TOKEN) return;
  $('#tokok').disabled = true;
  try {
    await gh(''); await gh('/actions/workflows');
    localStorage.setItem('atelier-token', TOKEN); saveCfg();
    $('#login').hidden = true; $('#tok').value = ''; haptic(10); load();
  } catch (e) {
    TOKEN = ''; haptic([20, 60, 20]);
    $('#tokerr').textContent = e.status === 401 ? 'Ce jeton n\'est pas valide.' : `Accès refusé (${e.message}). Vérifie le dépôt choisi et les permissions.`;
  } finally { $('#tokok').disabled = false; }
};

// ---------- Démarrage ----------
const DO = new URLSearchParams(location.search).get('do');
if (DO) history.replaceState(null, '', location.pathname);
(async () => {
  buildTabs();
  try { const c = JSON.parse(localStorage.getItem('atelier-cache')); if (c?.f && TOKEN) { S = c; S.pending = plan(); } } catch (_) {}
  renderAll(false);
  showTab(TITLES[ui.tab] ? ui.tab : 'art');
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js');
    // les aperçus passent par le service worker de l'Atelier : attendre qu'il contrôle la page
    const ctl = navigator.serviceWorker.controller;
    if (!ctl || !ctl.scriptURL.includes('/admin/sw.js')) await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 2500))]);
  }
  if (!TOKEN) { $('#login').hidden = false; return; }
  saveCfg(); await load();
  // raccourcis de l'icône (appui long) : ?do=idea / ?do=notif
  if (DO === 'idea') { showTab('ideas'); setTimeout(() => $('#ideatxt')?.focus(), 350); }
  else if (DO === 'notif' && S) { showTab('push'); planSheet(null); }
  else if (DO === 'create' && S) { showTab('art'); createFlow(); }
})();

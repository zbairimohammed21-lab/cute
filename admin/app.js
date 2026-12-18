// Atelier : l'app du propriétaire (jamais liée depuis son site).
// Tout passe par l'API GitHub avec un jeton fine-grained gardé dans ce téléphone (localStorage).
//   - Œuvres : en ce moment / à venir / brouillons / archive, aperçu plein écran, date, file d'attente.
//   - Notifs : envoyer maintenant, messages planifiés (push/planned.json), messages du quotidien (push/messages.json).
//   - Plus   : son site tel qu'elle le voit (à une date donnée), activité GitHub Actions, jeton.
'use strict';

const onPages = location.hostname.endsWith('.github.io');
const OWNER = onPages ? location.hostname.split('.')[0] : 'zbairimohammed21-lab';
const REPO = onPages ? location.pathname.split('/')[1] : 'cute';
const BRANCH = 'main';
const SITE = `https://${OWNER}.github.io/${REPO}/`;
const NEW_ART_MSG = 'Une nouvelle surprise t\'attend 💌'; // même texte que push/send.mjs
const FOLDER = { draft: '_drafts', pending: '_pending', live: 'live' };

let TOKEN = localStorage.getItem('atelier-token') || '';
let S = null;            // état chargé depuis GitHub
let skip = false;        // aperçu : sauter l'intro
let current = null;      // œuvre ouverte dans l'aperçu

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const localNow = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`; };
const todayUTC = () => new Date().toISOString().slice(0, 10);
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const dayDiff = d => Math.round((Date.parse(d.slice(0, 10) + 'T00:00:00Z') - Date.parse(localNow().slice(0, 10) + 'T00:00:00Z')) / 86400000);
function fmtDay(d) {
  const s = new Date(d.slice(0, 10) + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  const n = dayDiff(d);
  return s + (n === 0 ? ' · aujourd\'hui' : n === 1 ? ' · demain' : n === -1 ? ' · hier' : n > 1 ? ` · dans ${n} j` : '');
}
const fmtAt = at => `${fmtDay(at)} · ${at.slice(11, 16)}`;

function toast(m, ms = 2600) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.h); toast.h = setTimeout(() => t.classList.remove('on'), ms); }
function busy(on, label = '') { $('#head').innerHTML = on ? `<span class="spin">✿</span> ${esc(label || 'Atelier')}` : 'Atelier'; }

// ---------- GitHub ----------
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
// Lance un workflow puis attend sa fin (≈ 20-60 s).
async function runWorkflow(file, inputs, label) {
  const since = Date.now() - 10000;
  await gh(`/actions/workflows/${file}/dispatches`, { method: 'POST', body: JSON.stringify({ ref: BRANCH, inputs }) });
  busy(true, label);
  for (let i = 0; i < 30; i++) {
    await new Promise(r => setTimeout(r, 6000));
    try {
      const { workflow_runs: [run] } = await gh(`/actions/workflows/${file}/runs?per_page=1&event=workflow_dispatch`);
      if (run && Date.parse(run.created_at) >= since && run.status === 'completed') { busy(false); return run.conclusion; }
    } catch (_) {}
  }
  busy(false); return 'timeout';
}

// ---------- Chargement ----------
async function load() {
  busy(true, 'Chargement');
  try {
    const [tree, live, sched, planned, messages] = await Promise.all([
      gh(`/git/trees/${BRANCH}?recursive=1`),
      getJSON('art/live/index.json', []), getJSON('art/schedule.json', {}),
      getJSON('push/planned.json', {}), getJSON('push/messages.json', []),
    ]);
    const byId = {};
    for (const t of tree.tree) {
      const m = t.path.match(/^art\/(_drafts|_pending|live)\/([^/]+)\/(.+)$/);
      if (m) (byId[m[2]] ??= { id: m[2], kind: { _drafts: 'draft', _pending: 'pending', live: 'live' }[m[1]], files: [] }).files.push(m[3]);
    }
    const pieces = Object.values(byId).sort((a, b) => a.id < b.id ? -1 : 1);
    for (const p of pieces) p.type = p.files.includes('art.html') ? 'html' : p.files.includes('art.txt') ? 'ascii' : null;
    await Promise.all(pieces.filter(p => p.kind !== 'live').map(async p => {
      const r = await getJSON(`art/${FOLDER[p.kind]}/${p.id}/meta.json`, {}); p.meta = r.data; p.metaSha = r.sha;
    }));
    const liveIdx = live.data.map(l => ({ ...l, ...(byId[l.id] || { kind: 'live', files: [] }), title: l.title, showAt: l.showAt }));
    S = { pieces, live: liveIdx, sched: { everyDays: 2, time: '06:00', ...sched.data }, planned, messages };
    S.pending = plan();
    render();
  } catch (e) {
    if (e.status === 401) return logout('Jeton refusé ou expiré.');
    toast('Erreur : ' + e.message, 5000);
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
    return { ...p, title: p.meta.title || p.id, showAt: `${date}T${p.meta.time || S.sched.time}` };
  });
}

// ---------- Rendu ----------
const btn = (act, id, label, cls = '') => `<button data-act="${act}" data-id="${esc(id)}" class="${cls}">${label}</button>`;
function card(p, { date, extra = '', cls = '', chips = '' }) {
  return `<div class="card ${cls}">
    ${date ? `<div class="d">${esc(date)}</div>` : ''}
    <div class="t">${esc(p.title || p.meta?.title || p.id)}${chips}</div>
    <div class="s">${esc(p.id)} · ${p.type === 'html' ? 'animée' : p.type === 'ascii' ? 'ASCII' : '⚠ sans art'}</div>
    <div class="row">${btn('view', p.id, '👁 Voir', 'main')}${extra}</div></div>`;
}

function renderArt() {
  const now = localNow();
  const shown = S.live.filter(l => l.showAt <= now), current = shown[shown.length - 1];
  const upcoming = [...S.live.filter(l => l.showAt > now).map(l => ({ ...l, published: true })), ...S.pending].sort((a, b) => a.showAt < b.showAt ? -1 : 1);
  const drafts = S.pieces.filter(p => p.kind === 'draft');
  let h = '<h2>En ce moment chez elle</h2>';
  h += current ? card(current, { date: 'depuis ' + fmtAt(current.showAt), cls: 'now' }) : '<div class="empty">Rien d\'affiché pour l\'instant.</div>';
  h += `<h2>À venir · ${upcoming.length}</h2>`;
  h += upcoming.length ? upcoming.map((p, i) => card(p, {
    date: fmtAt(p.showAt),
    chips: p.published ? '<span class="chip ok">publiée</span>' : p.meta?.date ? '<span class="chip">date fixée</span>' : `<span class="chip">+${p.meta?.waitDays ?? S.sched.everyDays} j</span>`,
    extra: p.published ? '' : btn('date', p.id, '📅 Date') + btn('unqueue', p.id, '↩ Brouillon') + (i === upcoming.findIndex(x => !x.published) ? btn('now', p.id, '⚡ Maintenant', 'warn') : ''),
  })).join('') : `<div class="empty">File d'attente vide. Pense à préparer la prochaine 🌸</div>`;
  h += `<h2>Brouillons · ${drafts.length}</h2>`;
  h += drafts.length ? drafts.map(p => card({ ...p, title: p.meta.title }, { extra: btn('queue', p.id, '➕ File d\'attente') })).join('') : '<div class="empty">Aucun brouillon.</div>';
  h += `<h2>Archive · ${shown.length}</h2>`;
  h += shown.slice().reverse().map(p => card(p, { date: fmtAt(p.showAt) })).join('') || '<div class="empty">Encore rien.</div>';
  h += `<p class="s" style="text-align:center;margin:18px 0">Rythme : une œuvre tous les ${S.sched.everyDays} j à ${S.sched.time} (heure de son téléphone).<br>Publication automatique chaque soir à 20:00 UTC.</p>`;
  $('#tab-art').innerHTML = h;
}

// Message qu'elle recevra le jour D (même ordre que push/send.mjs)
function messageFor(d) {
  if (S.planned.data[d]) return { text: S.planned.data[d], why: 'planifié' };
  const newArt = [...S.live, ...S.pending].some(p => p.showAt.slice(0, 10) === d);
  if (newArt) return { text: NEW_ART_MSG, why: 'nouvelle œuvre ce jour-là' };
  const m = S.messages.data;
  if (!m.length) return { text: '—', why: 'aucun message' };
  return { text: m[Math.floor(Date.parse(d + 'T07:00:00Z') / 86400000) % m.length], why: 'message du quotidien' };
}

function renderPush() {
  const next = new Date().getUTCHours() < 7 ? todayUTC() : addDays(todayUTC(), 1);
  const nx = messageFor(next);
  const planned = Object.entries(S.planned.data).sort(([a], [b]) => a < b ? -1 : 1);
  const today = todayUTC();
  let h = `<h2>Prochaine notification</h2>
  <div class="card now"><div class="d">${esc(fmtDay(next))} · vers 08:00</div><div class="t">${esc(nx.text)}</div><div class="s">${esc(nx.why)}</div></div>
  <h2>Envoyer maintenant</h2>
  <div class="card"><textarea id="sendtxt" placeholder="Ton message… (vide = message automatique du jour)"></textarea>
  <div class="row"><button class="main" data-act="send">📨 Envoyer</button></div></div>
  <h2>Planifiées · ${planned.filter(([d]) => d >= today).length}</h2>
  <div class="card">${planned.length ? planned.map(([d, m]) => `<div class="msg ${d < today ? 'past' : ''}"><div><div class="d">${esc(fmtDay(d))}</div>${esc(m)}</div>${btn('editplan', d, '✏️')}${btn('delplan', d, '🗑')}</div>`).join('<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">') : '<div class="empty">Aucun message planifié.</div>'}
  <div class="row"><button class="main" data-act="addplan">➕ Planifier un message</button></div></div>
  <h2>Messages du quotidien · ${S.messages.data.length}</h2>
  <p class="s" style="margin:0 4px 8px">Quand rien n'est planifié et qu'aucune œuvre n'apparaît, elle reçoit un de ceux-ci (un différent chaque jour, à tour de rôle).</p>
  <div class="card">${S.messages.data.map((m, i) => `<div class="msg"><div>${esc(m)}</div>${btn('delmsg', i, '🗑')}</div>`).join('<hr style="border:0;border-top:1px solid var(--line);margin:10px 0">') || '<div class="empty">Vide.</div>'}
  <div class="row"><button data-act="addmsg">➕ Ajouter</button></div></div>`;
  $('#tab-push').innerHTML = h;
}

async function renderMore() {
  $('#tab-more').innerHTML = `<h2>Son site</h2>
  <div class="card"><div class="row" style="margin-top:0"><button class="main" data-act="site">👁 Voir son site maintenant</button></div>
  <label>Voir son site à une autre date (œuvres déjà publiées)</label><input id="at" type="datetime-local" value="${localNow()}">
  <div class="row"><button data-act="siteat">🕰 Voir à cette date</button></div></div>
  <h2>Activité</h2><div class="card" id="runs"><div class="empty"><span class="spin">✿</span></div></div>
  <h2>Connexion</h2><div class="card"><div class="s">Dépôt ${esc(OWNER)}/${esc(REPO)} · jeton enregistré sur ce téléphone.</div>
  <div class="row"><button data-act="gh">Ouvrir GitHub</button><button class="warn" data-act="logout">Se déconnecter</button></div></div>`;
  try {
    const { workflow_runs: runs } = await gh('/actions/runs?per_page=12');
    const label = r => r.name === 'Atelier' ? r.display_title : r.event === 'schedule' ? (new Date(r.created_at).getUTCHours() >= 12 ? 'Publication du soir' : 'Notification du matin') : r.name + ' (manuel)';
    $('#runs').innerHTML = runs.map(r => `<div class="msg"><div><b>${esc(label(r))}</b><div class="s">${esc(new Date(r.created_at).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div></div>
      ${r.status !== 'completed' ? '<span class="chip run">en cours</span>' : r.conclusion === 'success' ? '<span class="chip ok">ok</span>' : `<span class="chip ko">${esc(r.conclusion)}</span>`}</div>`).join('<hr style="border:0;border-top:1px solid var(--line);margin:8px 0">') || '<div class="empty">Rien.</div>';
  } catch (e) { $('#runs').innerHTML = `<div class="err">${esc(e.message)}</div>`; }
}

function render() { renderArt(); renderPush(); if (!$('#tab-more').hidden) renderMore(); }

// ---------- Boîte de dialogue ----------
function ask(title, body, okLabel = 'OK') {
  const d = $('#dlg'); $('#dlgt').textContent = title; $('#dlgb').innerHTML = body; $('#dlgok').textContent = okLabel;
  d.showModal();
  return new Promise(res => d.addEventListener('close', () => res(d.returnValue === 'ok' ? d : null), { once: true }));
}

// ---------- Aperçu ----------
function findPiece(id) { return S.live.find(p => p.id === id) || S.pending.find(p => p.id === id) || S.pieces.find(p => p.id === id); }
function openViewer(p) {
  current = p;
  const v = $('#viewer'), body = $('#vbody');
  v.hidden = false; $('#vtitle').textContent = p.title || p.meta?.title || p.id;
  $('#vskip').hidden = p.type !== 'html' || !!p.url; $('#vskip').textContent = skip ? '▶ avec intro' : '⏭ sans intro';
  body.innerHTML = '';
  if (p.url) { const f = document.createElement('iframe'); f.src = p.url; body.append(f); }
  else if (p.type === 'html') {
    const f = document.createElement('iframe');
    f.src = `view/art/${FOLDER[p.kind]}/${p.id}/art.html${skip ? '?skip' : ''}`;
    f.allow = 'autoplay; fullscreen'; body.append(f);
  } else if (p.type === 'ascii') {
    fetch(`view/art/${FOLDER[p.kind]}/${p.id}/art.txt`).then(r => r.text()).then(t => {
      const lines = t.replace(/\s+$/, '').split('\n'), cols = Math.max(...lines.map(l => l.length)), rows = lines.length;
      const pre = document.createElement('pre'); pre.textContent = lines.join('\n');
      pre.style.fontSize = Math.min(innerWidth * 0.94 / (cols * 0.6), innerHeight * 0.85 / (rows * 1.15), 22) + 'px';
      body.append(pre);
    });
  } else body.innerHTML = '<div class="empty">Cette œuvre n\'a ni art.html ni art.txt.</div>';
  fadeBar();
}
function fadeBar() { const b = $('#vbar'); b.classList.remove('hide'); clearTimeout(fadeBar.h); fadeBar.h = setTimeout(() => b.classList.add('hide'), 3500); }
function closeViewer() { $('#viewer').hidden = true; $('#vbody').innerHTML = ''; current = null; }
$('#vclose').onclick = closeViewer;
$('#vreload').onclick = () => current && openViewer(current);
$('#vskip').onclick = () => { skip = !skip; current && openViewer(current); };
$('#vbar').addEventListener('pointerdown', fadeBar);

// ---------- Actions ----------
async function act(a, id, el) {
  const p = id != null && S ? findPiece(id) : null;
  try {
    if (a === 'view') openViewer(p);

    else if (a === 'date') {
      const d = await ask(`Date de « ${p.title} »`, `<p>Vide = suivre le rythme (+${p.meta.waitDays ?? S.sched.everyDays} j après la précédente).</p>
        <label>Jour</label><input name="d" type="date" value="${esc(p.meta.date || p.showAt.slice(0, 10))}" min="${addDays(todayUTC(), 1)}">
        <label>Heure (heure de son téléphone)</label><input name="t" type="time" value="${esc(p.meta.time || S.sched.time)}">`, 'Enregistrer');
      if (!d) return;
      const meta = { ...p.meta }, day = d.querySelector('[name=d]').value, time = d.querySelector('[name=t]').value;
      if (day) meta.date = day; else delete meta.date;
      if (time && time !== S.sched.time) meta.time = time; else delete meta.time;
      busy(true, 'Enregistrement');
      await putJSON(`art/_pending/${p.id}/meta.json`, meta, p.metaSha, `Atelier : date de ${p.id}`);
      toast('Date enregistrée ✓'); await load();
    }

    else if (a === 'queue' || a === 'unqueue') {
      const ok = await ask(a === 'queue' ? 'Mettre en file d\'attente ?' : 'Remettre en brouillon ?',
        `<p>« ${esc(p.meta.title || p.id)} »${a === 'queue' ? ' sera publiée automatiquement à sa date.' : ' ne sera plus publiée.'}</p><p>GitHub s'en occupe, ça prend environ 30 secondes.</p>`, 'Confirmer');
      if (!ok) return;
      const r = await runWorkflow('atelier.yml', { cmd: a, id: p.id }, a === 'queue' ? 'Mise en file' : 'Retrait');
      toast(r === 'success' ? (a === 'queue' ? 'Ajoutée à la file ✓' : 'Remise en brouillon ✓') : `Échec (${r}) : voir Plus → Activité`, 4000);
      await load();
    }

    else if (a === 'now') {
      const ok = await ask('Publier tout de suite ?', `<p>« ${esc(p.title)} » apparaîtra <b>immédiatement</b> sur son téléphone, sans attendre le ${esc(fmtAt(p.showAt))}.</p>`, 'Publier maintenant');
      if (!ok) return;
      const r = await runWorkflow('daily.yml', { action: 'publier', now: 'true' }, 'Publication');
      toast(r === 'success' ? 'Publiée ✓ (visible d\'ici 1-2 min)' : `Échec (${r})`, 4000); await load();
    }

    else if (a === 'send') {
      const txt = $('#sendtxt').value.trim();
      const ok = await ask('Envoyer la notification ?', `<p>Elle va recevoir maintenant :</p><p style="color:var(--txt)"><b>Pour toi 💌</b><br>${esc(txt || messageFor(todayUTC()).text)}</p>`, 'Envoyer');
      if (!ok) return;
      const r = await runWorkflow('daily.yml', { action: 'notifier', message: txt }, 'Envoi');
      toast(r === 'success' ? 'Notification envoyée 💌' : `Échec (${r}) : voir Plus → Activité`, 4000);
      if (r === 'success') $('#sendtxt').value = '';
    }

    else if (a === 'addplan' || a === 'editplan') {
      const day = a === 'editplan' ? id : addDays(todayUTC(), 1);
      const d = await ask(a === 'editplan' ? 'Modifier le message' : 'Planifier un message', `<p>Envoyé ce jour-là vers 08:00, à la place du message automatique.</p>
        <label>Jour</label><input name="d" type="date" value="${day}" min="${todayUTC()}">
        <label>Message</label><textarea name="m">${esc(S.planned.data[id] || '')}</textarea>`, 'Enregistrer');
      if (!d) return;
      const nd = d.querySelector('[name=d]').value, m = d.querySelector('[name=m]').value.trim();
      if (!nd || !m) return toast('Il faut un jour et un message.');
      const data = { ...S.planned.data }; if (a === 'editplan') delete data[id]; data[nd] = m;
      busy(true, 'Enregistrement');
      S.planned.sha = await putJSON('push/planned.json', Object.fromEntries(Object.entries(data).sort()), S.planned.sha, `Atelier : message du ${nd}`);
      S.planned.data = data; renderPush(); toast('Planifié ✓');
    }

    else if (a === 'delplan') {
      if (!await ask('Supprimer ce message ?', `<p>${esc(fmtDay(id))} : « ${esc(S.planned.data[id])} »</p>`, 'Supprimer')) return;
      const data = { ...S.planned.data }; delete data[id];
      busy(true, 'Suppression');
      S.planned.sha = await putJSON('push/planned.json', data, S.planned.sha, `Atelier : message du ${id} supprimé`);
      S.planned.data = data; renderPush(); toast('Supprimé');
    }

    else if (a === 'addmsg') {
      const d = await ask('Nouveau message du quotidien', '<label>Message</label><textarea name="m"></textarea>', 'Ajouter');
      const m = d && d.querySelector('[name=m]').value.trim(); if (!m) return;
      busy(true, 'Enregistrement');
      const data = [...S.messages.data, m];
      S.messages.sha = await putJSON('push/messages.json', data, S.messages.sha, 'Atelier : nouveau message du quotidien');
      S.messages.data = data; renderPush(); toast('Ajouté ✓');
    }

    else if (a === 'delmsg') {
      const i = Number(id);
      if (!await ask('Supprimer ce message ?', `<p>« ${esc(S.messages.data[i])} »</p>`, 'Supprimer')) return;
      busy(true, 'Suppression');
      const data = S.messages.data.filter((_, k) => k !== i);
      S.messages.sha = await putJSON('push/messages.json', data, S.messages.sha, 'Atelier : message du quotidien supprimé');
      S.messages.data = data; renderPush(); toast('Supprimé');
    }

    else if (a === 'site') openViewer({ title: 'Son site, maintenant', url: SITE + 'fleurs.html' });
    else if (a === 'siteat') { const at = $('#at').value; if (at) openViewer({ title: 'Son site le ' + fmtAt(at), url: SITE + 'fleurs.html?at=' + encodeURIComponent(at.slice(0, 16)) }); }
    else if (a === 'gh') open(`https://github.com/${OWNER}/${REPO}`, '_blank');
    else if (a === 'logout') { if (await ask('Se déconnecter ?', '<p>Le jeton sera effacé de ce téléphone.</p>', 'Déconnecter')) logout(); }
  } catch (e) {
    if (e.status === 409 || e.status === 422) { toast('Le fichier a changé entre-temps : rechargé, réessaie.', 4000); load(); }
    else if (e.status === 403 || e.status === 404) toast('Accès refusé : vérifie les permissions du jeton (Contents + Actions en écriture).', 5000);
    else toast('Erreur : ' + e.message, 5000);
  } finally { busy(false); }
}
document.addEventListener('click', e => { const b = e.target.closest('button[data-act]'); if (b) { e.preventDefault(); act(b.dataset.act, b.dataset.id, b); } });

// ---------- Onglets ----------
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  for (const x of $('#tabs').children) x.classList.toggle('on', x === b);
  for (const s of document.querySelectorAll('.tab')) s.hidden = s.id !== 'tab-' + b.dataset.tab;
  if (b.dataset.tab === 'more') renderMore();
  scrollTo(0, 0);
});
const startTab = new URLSearchParams(location.search).get('tab'); // ?tab=push / more
if (startTab) setTimeout(() => document.querySelector(`#tabs [data-tab=${CSS.escape(startTab)}]`)?.click());
$('#refresh').onclick = () => load();

// ---------- Connexion ----------
async function saveCfg() {
  const c = await caches.open('atelier-cfg');
  if (TOKEN) await c.put('cfg', new Response(JSON.stringify({ owner: OWNER, repo: REPO, branch: BRANCH, token: TOKEN })));
  else await c.delete('cfg');
}
function logout(msg) {
  TOKEN = ''; localStorage.removeItem('atelier-token'); saveCfg();
  $('#login').hidden = false; $('#tokerr').textContent = msg || '';
}
$('#tokok').onclick = async () => {
  TOKEN = $('#tok').value.trim(); $('#tokerr').textContent = '';
  if (!TOKEN) return;
  try {
    await gh('');                          // accès au dépôt
    await gh('/actions/workflows');        // accès aux Actions
    localStorage.setItem('atelier-token', TOKEN); saveCfg();
    $('#login').hidden = true; $('#tok').value = ''; load();
  } catch (e) { TOKEN = ''; $('#tokerr').textContent = e.status === 401 ? 'Jeton invalide.' : `Accès refusé (${e.message}). Vérifie le dépôt et les permissions.`; }
};

// ---------- Démarrage ----------
(async () => { 
  if ('serviceWorker' in navigator) {
    await navigator.serviceWorker.register('sw.js');
    // les aperçus passent par le service worker : attendre qu'il contrôle la page
    const ctl = navigator.serviceWorker.controller;
    if (!ctl || !ctl.scriptURL.includes('/admin/sw.js')) {
      await Promise.race([new Promise(r => navigator.serviceWorker.addEventListener('controllerchange', r, { once: true })), new Promise(r => setTimeout(r, 3000))]);
    }
  }
  if (!TOKEN) { $('#login').hidden = false; return; }
  saveCfg(); load();
})();

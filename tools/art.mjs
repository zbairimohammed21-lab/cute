#!/usr/bin/env node
// Outil des œuvres programmées.
//
//   node tools/art.mjs new <nom> [--html]   crée un brouillon (ASCII par défaut, --html pour une page animée)
//   node tools/art.mjs queue <id>           brouillon → file d'attente (« mets-la en prod » = ceci)
//   node tools/art.mjs unqueue <id>         file d'attente → brouillon
//   node tools/art.mjs list                 en ligne, file d'attente avec dates prévues, brouillons
//   node tools/art.mjs preview [port]       serveur local d'aperçu (adresses affichées au lancement)
//   node tools/art.mjs publish [--now]      file → en ligne pour les œuvres prévues d'ici demain (GitHub Actions, le soir)
//   node tools/art.mjs is-new-today         affiche "yes" si une œuvre apparaît aujourd'hui (pour la notification)
//   node tools/art.mjs upcoming             JSON des apparitions (en ligne + file), pour les alertes de l'Atelier
//
// Dossiers :
//   art/_drafts/<NNN-nom>/    brouillons : jamais publiés automatiquement
//   art/_pending/<NNN-nom>/   file d'attente, publiée dans l'ordre des numéros
//   art/live/<NNN-nom>/       en ligne ; art/live/index.json donne l'heure d'apparition (showAt, heure du téléphone)
//   art/schedule.json         { "everyDays": 2, "time": "06:00" }
// Les dossiers commençant par "_" ne sont pas mis en ligne par GitHub Pages.
//
// Chaque œuvre : art.txt (ASCII) ou art.html (page autonome, plein écran) + meta.json :
//   { "title": "...", "date": "2026-12-25" (facultatif : jour imposé), "time": "06:00" (facultatif), "waitDays": 3 (facultatif) }

import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIRS = { draft: path.join(ROOT, 'art', '_drafts'), pending: path.join(ROOT, 'art', '_pending'), live: path.join(ROOT, 'art', 'live') };
const LIVE_INDEX = path.join(DIRS.live, 'index.json');
const SCHEDULE = path.join(ROOT, 'art', 'schedule.json');

const readJSON = (f, d) => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return d; } };
const writeJSON = (f, v) => fs.writeFileSync(f, JSON.stringify(v, null, 2) + '\n');
const today = () => new Date().toISOString().slice(0, 10); // date UTC (le soir en Europe/Maroc = même jour)
const addDays = (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const sched = () => ({ everyDays: 2, time: '06:00', ...readJSON(SCHEDULE, {}) });
const liveIndex = () => readJSON(LIVE_INDEX, []);

function listDir(kind) {
  const dir = DIRS[kind];
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort().map(id => describe(kind, id));
}
function describe(kind, id) {
  const dir = path.join(DIRS[kind], id);
  const meta = readJSON(path.join(dir, 'meta.json'), {});
  const type = fs.existsSync(path.join(dir, 'art.html')) ? 'html' : fs.existsSync(path.join(dir, 'art.txt')) ? 'ascii' : null;
  return { kind, id, dir, type, meta, title: meta.title || id };
}
function find(id) {
  for (const kind of ['draft', 'pending', 'live']) if (fs.existsSync(path.join(DIRS[kind], id))) return describe(kind, id);
  return null;
}
function problems(p) {
  const e = [];
  if (!p.type) e.push('ni art.txt ni art.html');
  if (!/^\d{3}-[a-z0-9-]+$/.test(p.id)) e.push('nom attendu : 000-nom-en-minuscules');
  if (p.meta.date && !/^\d{4}-\d{2}-\d{2}$/.test(p.meta.date)) e.push('date attendue : AAAA-MM-JJ');
  return e;
}

// Jour d'apparition de chaque œuvre en file : date imposée, sinon dernière + waitDays (jamais avant demain).
function plan() {
  const s = sched(), live = liveIndex();
  let last = live.length ? live[live.length - 1].showAt.slice(0, 10) : null;
  const earliest = addDays(today(), 1);
  return listDir('pending').map(p => {
    const wait = p.meta.waitDays ?? s.everyDays;
    let date = p.meta.date || (last ? addDays(last, wait) : earliest);
    if (date < earliest && !p.meta.date) date = earliest;
    last = date;
    return { ...p, date, showAt: `${date}T${p.meta.time || s.time}`, wait };
  });
}

const move = (p, kind) => { fs.mkdirSync(DIRS[kind], { recursive: true }); fs.renameSync(p.dir, path.join(DIRS[kind], p.id)); };

// ---------------------------------------------------------------------------
const [cmd, ...args] = process.argv.slice(2);
const arg = args.find(a => !a.startsWith('--'));
const die = m => { console.error(m); process.exit(1); };

if (cmd === 'new') {
  const name = (arg || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  if (!name) die('Usage : node tools/art.mjs new <nom> [--html]');
  const all = ['draft', 'pending', 'live'].flatMap(k => listDir(k).map(p => p.id));
  const id = `${String(all.reduce((m, i) => Math.max(m, parseInt(i, 10) || 0), 0) + 1).padStart(3, '0')}-${name}`;
  const dir = path.join(DIRS.draft, id);
  fs.mkdirSync(dir, { recursive: true });
  writeJSON(path.join(dir, 'meta.json'), { title: name.replace(/-/g, ' ') });
  if (args.includes('--html')) fs.copyFileSync(path.join(ROOT, 'tools', 'template.html'), path.join(dir, 'art.html'));
  else fs.writeFileSync(path.join(dir, 'art.txt'), '   _(\\_/)_\n  (  o.o  )   colle ton art ASCII ici\n   > ^ <\n');
  console.log(`Brouillon créé : art/_drafts/${id}/`);
  console.log(`Aperçu : http://localhost:8080/fleurs.html?preview=${id}   (après : node tools/art.mjs preview)`);
}

else if (cmd === 'queue' || cmd === 'unqueue') {
  const p = arg && find(arg);
  if (!p) die(`Introuvable : ${arg}`);
  const [from, to] = cmd === 'queue' ? ['draft', 'pending'] : ['pending', 'draft'];
  if (p.kind !== from) die(`${p.id} n'est pas dans ${from === 'draft' ? 'les brouillons' : "la file d'attente"} (il est : ${p.kind}).`);
  const errs = problems(p); if (cmd === 'queue' && errs.length) die(`${p.id} : ${errs.join(', ')}`);
  move(p, to);
  console.log(cmd === 'queue' ? `${p.id} ajoutée à la file d'attente.` : `${p.id} remise en brouillon.`);
  if (cmd === 'queue') { const x = plan().find(q => q.id === p.id); console.log(`Apparition prévue : ${x.showAt.replace('T', ' ')} (heure du téléphone).`); }
}

else if (cmd === 'list') {
  const s = sched();
  console.log(`Rythme : une œuvre tous les ${s.everyDays} jour(s), à ${s.time}   (art/schedule.json)\n`);
  console.log('En ligne :');
  for (const l of liveIndex()) console.log(`  ${l.showAt.replace('T', ' ')}  ${l.id}  — ${l.title}`);
  console.log("\nFile d'attente :");
  const p = plan();
  for (const x of p) { const e = problems(x); console.log(`  ${x.showAt.replace('T', ' ')}  ${x.id}  — ${x.title}  [${x.type || '?'}${x.meta.date ? ', date imposée' : `, +${x.wait} j`}]${e.length ? '  ⚠ ' + e.join(', ') : ''}`); }
  if (!p.length) console.log('  (vide)');
  console.log('\nBrouillons :');
  const d = listDir('draft');
  for (const x of d) console.log(`  ${x.id}  — ${x.title}  [${x.type || '?'}]`);
  if (!d.length) console.log('  (aucun)');
}

else if (cmd === 'publish') {
  const now = args.includes('--now');
  const limit = addDays(today(), 1);
  const first = plan().sort((a, b) => a.showAt < b.showAt ? -1 : 1)[0]; // --now : la plus proche par date
  const due = plan().filter(x => (now && x.id === first.id) || x.date <= limit);
  const out = v => process.env.GITHUB_OUTPUT && fs.appendFileSync(process.env.GITHUB_OUTPUT, `published=${v}\n`);
  if (!due.length) { const n = plan()[0]; console.log(n ? `Rien à publier. Prochaine : ${n.id} le ${n.showAt}.` : "File d'attente vide."); out(''); process.exit(0); }
  const live = liveIndex();
  for (const x of due) {
    const e = problems(x); if (e.length) die(`${x.id} invalide : ${e.join(', ')}`);
    const showAt = now ? `${today()}T00:00` : x.showAt;
    move(x, 'live');
    live.push({ id: x.id, type: x.type, title: x.title, showAt });
    console.log(`Publiée : ${x.id}  (apparaît le ${showAt.replace('T', ' ')}, heure du téléphone)`);
  }
  live.sort((a, b) => a.showAt < b.showAt ? -1 : 1);
  writeJSON(LIVE_INDEX, live);
  out(due.map(x => x.id).join(' '));
}

else if (cmd === 'upcoming') {   // JSON : toutes les apparitions connues (en ligne + file), pour les alertes de l'Atelier
  console.log(JSON.stringify([...liveIndex(), ...plan()].map(x => ({ id: x.id, title: x.title, showAt: x.showAt }))));
}

else if (cmd === 'is-new-today') {
  console.log(liveIndex().some(l => l.showAt.slice(0, 10) === today()) ? 'yes' : 'no');
}

else if (cmd === 'preview') {
  const port = Number(arg) || 8080;
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.txt': 'text/plain', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
  http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const send = (code, body, type) => { res.writeHead(code, { 'Content-Type': (type || 'text/plain') + '; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(body); };
    if (u.pathname === '/art/_lookup') {
      const p = find(u.searchParams.get('id') || '');
      if (!p) return send(404, '{}', 'application/json');
      const where = { draft: 'brouillon', pending: "file d'attente", live: 'en ligne' }[p.kind];
      const date = p.kind === 'pending' ? plan().find(x => x.id === p.id).showAt.replace('T', ' ') : null;
      return send(200, JSON.stringify({ base: `art/${path.basename(DIRS[p.kind])}/${p.id}/`, type: p.type, where, date }), 'application/json');
    }
    const file = path.join(ROOT, decodeURIComponent(u.pathname === '/' ? '/index.html' : u.pathname));
    if (!file.startsWith(ROOT)) return send(403, 'Interdit');
    fs.readFile(file, (err, data) => err ? send(404, 'Introuvable') : send(200, data, TYPES[path.extname(file)] || 'application/octet-stream'));
  }).listen(port, () => {
    const b = `http://localhost:${port}/fleurs.html`;
    console.log(`Site tel qu'elle le voit maintenant :  ${b}`);
    for (const x of [...plan(), ...listDir('draft')]) console.log(`Aperçu ${x.id.padEnd(28)} ${b}?preview=${x.id}`);
    console.log(`Simuler une heure :                    ${b}?at=2026-12-18T06:00   (seulement les œuvres déjà en ligne)`);
    console.log('Ctrl+C pour arrêter.');
  });
}

else {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(1, 26).map(l => l.replace(/^\/\/ ?/, '')).join('\n'));
}

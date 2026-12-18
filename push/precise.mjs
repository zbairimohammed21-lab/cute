// Notifications à l'heure précise. Lancé toutes les 30 min par .github/workflows/precise.yml.
//
// push/planned.json : une clé "AAAA-MM-JJTHH:MM" (heure de son téléphone, fuseau de push/config.json)
//   = message envoyé à cette minute-là. Les clés "AAAA-MM-JJ" seules restent pour le matin (send.mjs).
// GitHub lance les tâches planifiées avec du retard : chaque passage prend les messages des 90 prochaines
// minutes, les réserve dans push/sent.json (commit), puis attend la minute exacte pour envoyer.
// Un message en retard de moins de 6 h part tout de suite.
//
//   node push/precise.mjs --check   affiche "yes" s'il y a quelque chose à faire (sans rien installer)
//   DRY_RUN=1                       affiche sans envoyer ni commiter
import { readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { target } from './target.mjs';

const read = (f, d) => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')); } catch { return d; } };
const write = (f, v) => writeFileSync(new URL(f, import.meta.url), JSON.stringify(v, null, 2) + '\n');
const TZ = read('./config.json', {}).timezone || 'Europe/Paris';
const LOOKAHEAD = 90 * 60e3, LATE = 6 * 3600e3;

// "AAAA-MM-JJTHH:MM" dans le fuseau TZ → instant UTC (ms)
export function toUTC(local, tz = TZ) {
  const [d, t] = local.split('T'); const [Y, M, D] = d.split('-').map(Number); const [h, m] = t.split(':').map(Number);
  const guess = Date.UTC(Y, M - 1, D, h, m);
  const off = ts => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(ts).map(x => [x.type, x.value]));
    return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - ts;
  };
  return guess - off(guess - off(guess));
}

const planned = read('./planned.json', {}), sent = read('./sent.json', {});
const now = Date.now();
const due = Object.entries(planned)
  .filter(([k]) => k.includes('T') && !sent[k])
  .map(([k, body]) => ({ k, body, at: toUTC(k) }))
  .filter(x => x.at - now <= LOOKAHEAD && now - x.at <= LATE)
  .sort((a, b) => a.at - b.at);

if (process.argv.includes('--check')) { console.log(due.length ? 'yes' : 'no'); process.exit(0); }
if (!due.length) { console.log('Rien à envoyer.'); process.exit(0); }

const dry = !!process.env.DRY_RUN;
const commit = msg => {
  if (dry) return;
  execSync('git add push/sent.json', { stdio: 'inherit' });
  execSync(`git commit -q -m "${msg}"`, { stdio: 'inherit' });
  execSync('git pull -q --rebase && git push -q', { stdio: 'inherit' });
};

// 1. réserver (un autre passage ne les enverra pas une 2e fois)
for (const x of due) sent[x.k] = 'en cours';
write('./sent.json', sent);
commit(`Notifications réservées : ${due.map(x => x.k).join(', ')}`);

// 2. attendre la minute exacte, envoyer
const { VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
let webpush = null, to = null;
if (!dry) {
  to = target();
  if (!VAPID_PUBLIC || !VAPID_PRIVATE || !to) {
    console.log('Rien envoyé.');
    for (const x of due) sent[x.k] = 'échec : pas de destinataire';
    write('./sent.json', sent); commit('Notifications non envoyées (pas de destinataire)'); process.exit(1);
  }
  webpush = await import('web-push');
  webpush.setVapidDetails('mailto:noreply@users.noreply.github.com', VAPID_PUBLIC, VAPID_PRIVATE);
}
let failed = false;
for (const x of due) {
  const wait = x.at - Date.now();
  if (wait > 0) { console.log(`Attente de ${Math.round(wait / 1000)} s pour ${x.k}…`); await new Promise(r => setTimeout(r, wait)); }
  if (dry) { console.log(`[DRY] ${x.k} : ${x.body}`); continue; }
  try {
    await webpush.sendNotification(to.sub,
      JSON.stringify({ title: to.title, body: x.body, url: 'https://zbairimohammed21-lab.github.io/cute/' }), { TTL: 60 * 60 * 12, urgency: 'high' });
    sent[x.k] = new Date().toISOString();
    console.log(`Envoyée : ${x.k} : ${x.body}`);
  } catch (err) {
    failed = true; sent[x.k] = `échec ${err.statusCode || ''}`.trim();
    console.error('Échec :', err.statusCode, err.body || err.message);
  }
}
write('./sent.json', sent);
commit(`Notifications envoyées : ${due.map(x => x.k).join(', ')}`);
process.exit(failed ? 1 : 0);

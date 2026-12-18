// Alertes pour le propriétaire (sur son téléphone, via l'Atelier). Lancé chaque matin par daily.yml.
//   - aucune œuvre prévue dans les 3 prochains jours
//   - dates importantes (_atelier/dates.json) : rappel N jours avant (remind, 3 par défaut) et le jour même
// Abonnement du téléphone du propriétaire : _atelier/owner.json (écrit par l'Atelier).
// DRY_RUN=1 : affiche sans envoyer.
import { readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const read = (f, d) => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')); } catch { return d; } };
const today = new Date().toISOString().slice(0, 10); // lancé à 07:00 UTC
const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const fr = d => new Date(d + 'T12:00:00Z').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
const lines = [];

// 1. file d'attente
const up = JSON.parse(execSync('node tools/art.mjs upcoming', { cwd: new URL('..', import.meta.url) }).toString())
  .map(x => x.showAt.slice(0, 10)).filter(d => d > today).sort();
if (!up.some(d => days(today, d) <= 3)) {
  lines.push(up.length ? `🎨 Aucune œuvre dans les 3 prochains jours (prochaine : ${fr(up[0])}).` : '🎨 La file d\'attente est vide : prépare la prochaine surprise.');
}

// 2. dates importantes
for (const d of read('../_atelier/dates.json', [])) {
  if (!d.date) continue;
  let next = d.date;
  if (d.yearly !== false) {
    next = today.slice(0, 4) + d.date.slice(4);
    if (next < today) next = (+today.slice(0, 4) + 1) + d.date.slice(4);
  }
  const n = days(today, next), remind = d.remind ?? 3;
  if (n === 0) lines.push(`💝 Aujourd'hui : ${d.title}`);
  else if (n === remind || (n === 1 && remind > 1)) lines.push(`📅 ${n === 1 ? 'Demain' : `Dans ${n} jours`} : ${d.title} (${fr(next)})`);
}

if (!lines.length) { console.log('Aucune alerte.'); process.exit(0); }
const body = lines.join('\n');
if (process.env.DRY_RUN) { console.log(body); process.exit(0); }

const sub = read('../_atelier/owner.json', {});
const { VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
if (!sub.endpoint || !VAPID_PUBLIC || !VAPID_PRIVATE) { console.log('Alertes non activées dans l\'Atelier :\n' + body); process.exit(0); }
const webpush = await import('web-push');
webpush.setVapidDetails('mailto:noreply@users.noreply.github.com', VAPID_PUBLIC, VAPID_PRIVATE);
try {
  await webpush.sendNotification(sub, JSON.stringify({ title: 'Atelier', body, url: 'https://zbairimohammed21-lab.github.io/cute/admin/' }), { TTL: 60 * 60 * 12 });
  console.log('Alerte envoyée :\n' + body);
} catch (err) { console.error('Échec :', err.statusCode, err.body || err.message); }

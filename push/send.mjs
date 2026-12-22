// Envoie la notification du jour. Lancé par GitHub Actions (voir .github/workflows/daily.yml).
// Secrets requis : VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBSCRIPTION (le JSON copié depuis l'app).
//
// Choix du message, dans l'ordre :
//   1. MESSAGE           message tapé à la main en lançant l'Action
//   2. push/planned.json message prévu pour aujourd'hui : { "2026-12-18": "sbah lkhir a 3omri" }
//      Un message à l'heure précise est prévu ce matin ("2026-12-24T08:00", voir precise.mjs) : rien d'autre ne part,
//      pour ne pas la notifier deux fois ; s'il a échoué, son texte est renvoyé ici.
//   3. NEW_ART=yes       une œuvre est apparue aujourd'hui → « Une nouvelle surprise t'attend 💌 »
//   4. push/messages.json, un message différent chaque jour
// DRY_RUN=1 : affiche le message sans rien envoyer.
import * as webpush from 'web-push'; // web-push 4 : exports nommés seulement (pas de default)
import { readFileSync } from 'node:fs';
import { target } from './target.mjs';

const read = f => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')); } catch { return null; } };
const today = new Date().toISOString().slice(0, 10); // date UTC (07:00 UTC = matin au Maroc / en France)
const messages = read('./messages.json') || [];
const planned = read('./planned.json') || {};
const day = Math.floor(Date.now() / 86400000);
const sent = read('./sent.json') || {};
const precise = process.env.MESSAGE || planned[today] ? null : Object.keys(planned).find(k => k.startsWith(today + 'T') && k.slice(11) < '12:00');
if (precise && !String(sent[precise] || '').startsWith('échec')) { console.log(`Message de ${precise} à l'heure précise : pas d'autre notification ce matin.`); process.exit(0); }
const body = process.env.MESSAGE || planned[today] || planned[precise] ||
  (process.env.NEW_ART === 'yes' ? 'Une nouvelle surprise t\'attend 💌' : messages[day % messages.length]);

if (process.env.DRY_RUN) { console.log(`[${today}] ${body}`); process.exit(0); }

const { VAPID_PUBLIC, VAPID_PRIVATE } = process.env;
const to = target();
if (!VAPID_PUBLIC || !VAPID_PRIVATE || !to) {
  console.log('Rien envoyé.');
  process.exit(0);
}

webpush.setVapidDetails('mailto:noreply@users.noreply.github.com', VAPID_PUBLIC, VAPID_PRIVATE);

try {
  await webpush.sendNotification(
    to.sub,
    JSON.stringify({ title: to.title, body, url: 'https://zbairimohammed21-lab.github.io/cute/' }),
    { TTL: 60 * 60 * 12 },
  );
  console.log(`Notification envoyée : ${body}`);
} catch (err) {
  console.error('Échec :', err.statusCode, err.body || err.message);
  process.exit(1);
}

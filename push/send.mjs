// Envoie la notification du jour. Lancé par GitHub Actions (voir .github/workflows/daily.yml).
// Secrets requis : VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBSCRIPTION (le JSON copié depuis l'app).
//
// Choix du message, dans l'ordre :
//   1. MESSAGE           message tapé à la main en lançant l'Action
//   2. push/planned.json message prévu pour aujourd'hui : { "2026-12-18": "sbah lkhir a 3omri" }
//   3. NEW_ART=yes       une œuvre est apparue aujourd'hui → « Une nouvelle surprise t'attend 💌 »
//   4. push/messages.json, un message différent chaque jour
// DRY_RUN=1 : affiche le message sans rien envoyer.
import * as webpush from 'web-push'; // web-push 4 : exports nommés seulement (pas de default)
import { readFileSync } from 'node:fs';

const read = f => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')); } catch { return null; } };
const today = new Date().toISOString().slice(0, 10); // date UTC (07:00 UTC = matin au Maroc / en France)
const messages = read('./messages.json') || [];
const planned = read('./planned.json') || {};
const day = Math.floor(Date.now() / 86400000);
const body = process.env.MESSAGE || planned[today] ||
  (process.env.NEW_ART === 'yes' ? 'Une nouvelle surprise t\'attend 💌' : messages[day % messages.length]);

if (process.env.DRY_RUN) { console.log(`[${today}] ${body}`); process.exit(0); }

const { VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBSCRIPTION } = process.env;
if (!VAPID_PUBLIC || !VAPID_PRIVATE || !PUSH_SUBSCRIPTION) {
  console.log('Secrets manquants : rien à envoyer.');
  process.exit(0);
}

webpush.setVapidDetails('mailto:noreply@users.noreply.github.com', VAPID_PUBLIC, VAPID_PRIVATE);

try {
  await webpush.sendNotification(
    JSON.parse(PUSH_SUBSCRIPTION),
    JSON.stringify({ title: 'Pour toi 💌', body, url: 'https://zbairimohammed21-lab.github.io/cute/' }),
    { TTL: 60 * 60 * 12 },
  );
  console.log(`Notification envoyée : ${body}`);
} catch (err) {
  console.error('Échec :', err.statusCode, err.body || err.message);
  process.exit(1);
}

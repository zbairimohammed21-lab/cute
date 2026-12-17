// Envoie la notification du jour. Lancé par GitHub Actions (voir .github/workflows/daily.yml).
// Secrets requis : VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBSCRIPTION (le JSON copié depuis l'app).
import * as webpush from 'web-push'; // web-push 4 : exports nommés seulement (pas de default)
import { readFileSync } from 'node:fs';

const { VAPID_PUBLIC, VAPID_PRIVATE, PUSH_SUBSCRIPTION } = process.env;
if (!VAPID_PUBLIC || !VAPID_PRIVATE || !PUSH_SUBSCRIPTION) {
  console.log('Secrets manquants : rien à envoyer.');
  process.exit(0);
}

const messages = JSON.parse(readFileSync(new URL('./messages.json', import.meta.url), 'utf8'));
const day = Math.floor(Date.now() / 86400000);
const body = process.env.MESSAGE || messages[day % messages.length];

webpush.setVapidDetails('mailto:noreply@users.noreply.github.com', VAPID_PUBLIC, VAPID_PRIVATE);

try {
  await webpush.sendNotification(
    JSON.parse(PUSH_SUBSCRIPTION),
    JSON.stringify({ title: 'Pour toi 💌', body, url: 'https://zbairimohammed21-lab.github.io/cute/' }),
    { TTL: 60 * 60 * 12 },
  );
  console.log('Notification envoyée.');
} catch (err) {
  console.error('Échec :', err.statusCode, err.body || err.message);
  process.exit(1);
}

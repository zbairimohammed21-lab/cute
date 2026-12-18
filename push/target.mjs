// À qui envoyer ses notifications.
// push/config.json { "test": true } = mode test : tout part vers le téléphone du propriétaire
// (_atelier/owner.json, écrit par l'Atelier quand il active ses alertes), rien vers elle.
import { readFileSync } from 'node:fs';

const read = (f, d) => { try { return JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8')); } catch { return d; } };

export const TEST = !!read('./config.json', {}).test;

// → { sub, title } ou null (avec un message expliquant pourquoi)
export function target(title = 'Pour toi 💌') {
  if (TEST) {
    const sub = read('../_atelier/owner.json', null);
    if (!sub?.endpoint) { console.log('Mode test : aucun téléphone du propriétaire (active les alertes dans Atelier › Réglages). Rien envoyé.'); return null; }
    console.log('Mode test : envoi au téléphone du propriétaire seulement.');
    return { sub, title: '🧪 ' + title };
  }
  if (!process.env.PUSH_SUBSCRIPTION) { console.log('Secret PUSH_SUBSCRIPTION manquant.'); return null; }
  return { sub: JSON.parse(process.env.PUSH_SUBSCRIPTION), title };
}

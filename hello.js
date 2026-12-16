// =====================================================
//  âœï¸ Ã€ PERSONNALISER
// =====================================================
const SURNOMS = ['habibati', '3omri'];   // un des deux est choisi au hasard Ã  chaque ouverture
const DEPUIS = '2026-06-02';             // vide = pas de compteur
const MESSAGES = [
  "Tu me fais sourire sans mÃªme essayer ðŸŒ¸",
  "Une petite fleur pour illuminer ta journÃ©e ðŸŒ·",
  "Je pense Ã  toi, comme chaque jour ðŸ’—",
  "T'es la plus jolie des surprises ðŸŒ¼",
  "Aujourd'hui, je te souhaite plein de douceur âœ¨",
  "Avec toi, mÃªme les journÃ©es simples sont belles ðŸŒ¿",
  "Tu es ma personne prÃ©fÃ©rÃ©e, tout simplement ðŸ’ž",
  "Merci d'Ãªtre toi. C'est dÃ©jÃ  Ã©norme ðŸŒº",
  "Ton rire, c'est mon son prÃ©fÃ©rÃ© ðŸŽ¶",
  "OÃ¹ que tu sois aujourd'hui, je suis avec toi ðŸ’Œ",
  "Tu mÃ©rites tout le bonheur du monde ðŸŒŽðŸ’—",
  "Je suis fier de toi, chaque jour ðŸŒŸ",
  "Prends soin de toi, tu es prÃ©cieuse ðŸ«¶",
  "Je t'aime un peu plus qu'hier ðŸ’•",
  "Si tu lis Ã§a, fais-moi un bisou ce soir ðŸ˜˜",
];
// ClÃ© publique VAPID (gÃ©nÃ©rÃ©e avec `npx web-push generate-vapid-keys`). La clÃ© privÃ©e reste dans les secrets GitHub.
const VAPID_PUBLIC = 'BMogyW3yP33RbNsvf-Ai08ahhK4E4J81bYpra3npVq27mPJFrc43Z0HNQLDwrXmn69tIEssQrdXVHJwhf7FoOB0';
// =====================================================

const $ = id => document.getElementById(id);
const now = new Date();
const hour = now.getHours();
const nom = SURNOMS[Math.floor(Math.random() * SURNOMS.length)];

$('hl').textContent =
  hour < 6 ? `Douce nuit, ${nom} ðŸŒ™` :
  hour < 12 ? `Bonjour ${nom} â˜€ï¸` :
  hour < 18 ? `Coucou ${nom} ðŸŒ¸` :
  hour < 20 ? `Bonne soirÃ©e ${nom} ðŸŒ·` : `Douce nuit, ${nom} ðŸŒ™`;

let sub = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
if (DEPUIS) {
  const d = Math.floor((now - new Date(DEPUIS + 'T00:00:00')) / 86400000);
  if (d > 0) sub += `  Â·  ðŸ’ž ${d.toLocaleString('fr-FR')} jours avec toi`;
}
$('hd').textContent = sub;
const dayIdx = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
$('hm').textContent = MESSAGES[dayIdx % MESSAGES.length];

// Le mot apparaÃ®t, reste quelques secondes, puis laisse place au visuel (retouche l'Ã©cran pour le revoir)
const hello = $('hello');
const showHello = () => { hello.classList.add('show'); clearTimeout(showHello.t); showHello.t = setTimeout(() => hello.classList.remove('show'), 9000); };
setTimeout(showHello, 300);
addEventListener('dblclick', showHello);

// ---- Notifications ----
function toast(txt) { const t = $('toast'); t.textContent = txt; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 5000); }
const b64 = s => { const p = '='.repeat((4 - s.length % 4) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))); };

async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast("Ce navigateur ne gÃ¨re pas les notifications ðŸ˜¢");
  if (!VAPID_PUBLIC) return toast("Notifications pas encore configurÃ©es");
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') return toast("Notifications refusÃ©es. Tu peux les rÃ©activer dans les rÃ©glages du site.");
  const reg = await navigator.serviceWorker.ready;
  const s = (await reg.pushManager.getSubscription()) ||
    await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
  $('bell').classList.add('on');
  localStorage.setItem('push', '1');
  const json = JSON.stringify(s);
  // Envoie l'abonnement Ã  l'expÃ©diteur (partage Android â†’ WhatsApp, etc.)
  try {
    if (navigator.share) { await navigator.share({ title: 'Mon code de notif', text: json }); return toast("C'est activÃ© ðŸ’Œ"); }
  } catch (_) { /* partage annulÃ© : on copie Ã  la place */ }
  try { await navigator.clipboard.writeText(json); toast("ActivÃ© ! Code copiÃ© : envoie-le moi ðŸ’Œ"); }
  catch (_) { toast("ActivÃ© ! Mais copie impossible, rÃ©essaie."); }
}
$('bell').addEventListener('click', e => { e.stopPropagation(); enablePush(); });
$('bell').addEventListener('pointerdown', e => e.stopPropagation());
if (localStorage.getItem('push') && Notification.permission === 'granted') $('bell').classList.add('on');

// ---- PWA ----
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

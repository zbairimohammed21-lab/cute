// =====================================================
//  ✏️ À PERSONNALISER
// =====================================================
const SURNOMS = ['habibati', '3omri'];   // un des deux est choisi au hasard à chaque ouverture
const DEPUIS = '2026-06-02';             // vide = pas de compteur
const MESSAGES = [
  "sbah lkhiiiir habibati",
  "ntmena tkouni hlemti bya",
  "raki f bali diiiima",
  "ntmenalk nhar zwin w 3amer b sa3ada",
  "redi l bal l rassk w ma tnssaych ntya aham haja f 7yati",
];
// =====================================================

const $ = id => document.getElementById(id);
const now = new Date();
const hour = now.getHours();
const nom = SURNOMS[Math.floor(Math.random() * SURNOMS.length)];

$('hl').textContent =
  hour < 6 ? `Douce nuit, ${nom} 🌙` :
  hour < 12 ? `Bonjour ${nom} ☀️` :
  hour < 18 ? `Coucou ${nom} 🌸` :
  hour < 20 ? `Bonne soirée ${nom} 🌷` : `Douce nuit, ${nom} 🌙`;

let sub = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
if (DEPUIS) {
  const d = Math.floor((now - new Date(DEPUIS + 'T00:00:00')) / 86400000);
  if (d > 0) sub += `  ·  💞 ${d.toLocaleString('fr-FR')} jours avec toi`;
}
$('hd').textContent = sub;
// Les messages défilent dans l'ordre de la liste, en commençant par le premier.
// Un toucher sur le message passe au suivant (et revient au début après le dernier).
let msgIndex = 0;
$('hm').textContent = MESSAGES[msgIndex];
$('hm').addEventListener('pointerdown', e => e.stopPropagation());
$('hm').addEventListener('click', () => {
  const m = $('hm');
  msgIndex = (msgIndex + 1) % MESSAGES.length;
  m.classList.add('fade');
  setTimeout(() => { m.textContent = MESSAGES[msgIndex]; m.classList.remove('fade'); }, 350);
  try { navigator.vibrate && navigator.vibrate(15); } catch (_) {}
});

// Le mot apparaît en fondu et reste affiché en permanence
setTimeout(() => $('hello').classList.add('show'), 300);

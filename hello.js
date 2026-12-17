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
const dayIdx = Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
$('hm').textContent = MESSAGES[dayIdx % MESSAGES.length];

// Le mot apparaît, reste quelques secondes, puis laisse place au visuel (double-tap pour le revoir)
const hello = $('hello');
const showHello = () => { hello.classList.add('show'); clearTimeout(showHello.t); showHello.t = setTimeout(() => hello.classList.remove('show'), 10000); };
setTimeout(showHello, 300);
addEventListener('dblclick', showHello);

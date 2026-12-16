// Bouton 🔔 : active les notifications et partage le "code" d'abonnement avec l'expéditeur.
// Clé publique VAPID (la clé privée reste dans les secrets GitHub).
const VAPID_PUBLIC = 'BMogyW3yP33RbNsvf-Ai08ahhK4E4J81bYpra3npVq27mPJFrc43Z0HNQLDwrXmn69tIEssQrdXVHJwhf7FoOB0';

(() => {
  const $ = id => document.getElementById(id);
  const bell = $('bell');

  function toast(txt) {
    const t = $('toast'); t.textContent = txt; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 5000);
  }
  const b64 = s => {
    const p = '='.repeat((4 - s.length % 4) % 4);
    const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
    return Uint8Array.from([...r].map(c => c.charCodeAt(0)));
  };

  async function enablePush() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window)) return toast("Ce navigateur ne gère pas les notifications 😢");
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') return toast("Notifications refusées. Tu peux les réactiver dans les réglages du site.");
    const reg = await navigator.serviceWorker.ready;
    const s = (await reg.pushManager.getSubscription()) ||
      await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(VAPID_PUBLIC) });
    bell.classList.add('on');
    localStorage.setItem('push', '1');
    const json = JSON.stringify(s);
    // Envoie l'abonnement à l'expéditeur (partage Android → WhatsApp, etc.)
    try {
      if (navigator.share) { await navigator.share({ title: 'Mon code de notif', text: json }); return toast("C'est activé 💌"); }
    } catch (_) { /* partage annulé : on copie à la place */ }
    try { await navigator.clipboard.writeText(json); toast("Activé ! Code copié : envoie-le moi 💌"); }
    catch (_) { toast("Activé ! Mais copie impossible, réessaie."); }
  }

  bell.addEventListener('click', e => { e.stopPropagation(); enablePush(); });
  bell.addEventListener('pointerdown', e => e.stopPropagation());
  if (localStorage.getItem('push') && 'Notification' in window && Notification.permission === 'granted') bell.classList.add('on');

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
})();

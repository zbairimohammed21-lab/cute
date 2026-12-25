// Diagnostic provisoire (toucher bloqué depuis le signet de l'iPhone). Chargé seulement sur iPhone par fleurs.html. À retirer ensuite.
(() => {
  const b = document.createElement('div'); b.id = 'sonde';
  b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));z-index:99;padding:10px 14px;border-radius:16px;background:#ffd27a;color:#3a2600;font:600 14px/1.4 system-ui;pointer-events:none;white-space:pre-line';
  document.body.append(b);
  const n = { cadre: 0, oeuvre: 0, annule: 0 }; let sur = '-', err = '', vu = null, cache = '?';
  const nom = e => e && e.tagName ? e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') : '?';
  const suivre = (w, ou) => {
    w.addEventListener('pointerdown', e => { n[ou]++; sur = ou + ' ' + nom(e.target); }, true);
    w.addEventListener('pointercancel', () => n.annule++, true);
    w.addEventListener('error', e => { err = (e.message || 'fichier ' + nom(e.target)).slice(0, 90); }, true);
    w.addEventListener('unhandledrejection', e => { err = String(e.reason).slice(0, 90); });
  };
  suivre(window, 'cadre');
  if (window.caches) caches.keys().then(k => { cache = k.join(' ') || 'aucun'; }).catch(() => {});
  setInterval(() => {
    const f = document.getElementById('art'); let etat = 'pas de cadre', piece = '';
    try {
      const w = f && f.contentWindow, d = w && w.document;
      if (d && d.body && w.location.href !== 'about:blank') { if (d !== vu) { vu = d; suivre(w, 'oeuvre'); } etat = d.body.classList.contains('on') ? 'démarrée' : 'en attente (' + (w.etape || '?') + ')'; piece = f.src.split('/').slice(-2)[0].slice(0, 14); }
    } catch (e) { etat = 'inaccessible'; }
    b.textContent = `Essai S4 · ${navigator.standalone ? 'icône' : 'Safari'} · ${document.querySelectorAll('body > button').length} boutons\nTouchers : œuvre ${n.oeuvre}, cadre ${n.cadre}, annulés ${n.annule}\nDernier : ${sur}\n${piece} ${etat} · ${cache} · sw ${navigator.serviceWorker?.controller ? 'oui' : 'non'}${err ? '\nErreur : ' + err : ''}`;
  }, 250);
})();

// « Toutes tes surprises » : petit bouton sous le fond d'écran, qui ouvre la liste des œuvres déjà parues.
// Ne montre jamais ce qui arrive : la liste vient de window.Vitrine (stage.js), filtrée sur l'heure du téléphone.
// Image de chaque carte : vignette.jpg dans le dossier de l'œuvre, sinon photo.jpg, sinon un cœur.
// Le bouton « retour » du téléphone marche : œuvre revue → liste → œuvre du jour.
(() => {
  const V = window.Vitrine; if (!V) return;
  const style = document.createElement('style');
  style.textContent = `
  #arch { position: fixed; top: calc(100px + env(safe-area-inset-top)); right: 16px; z-index: 11; width: 32px; height: 32px; padding: 7px; border-radius: 50%; border: 1px solid rgba(255,255,255,.14); background: rgba(14,14,18,.45); color: rgba(255,255,255,.75); cursor: pointer; opacity: .55; transition: opacity .3s, transform .2s; }
  #arch::after { content: ''; position: absolute; inset: -7px; } #arch:active { transform: scale(.92); opacity: 1; }
  #arch svg, #retour svg, #fermer svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; display: block; }
  #retour { position: fixed; top: calc(12px + env(safe-area-inset-top)); left: 12px; z-index: 11; width: 40px; height: 40px; padding: 9px; border-radius: 50%; border: 1px solid rgba(255,255,255,.2); background: rgba(14,14,18,.6); color: #fff; cursor: pointer; }
  #retour[hidden] { display: none; }
  #liste { position: fixed; inset: 0; z-index: 20; overflow-y: auto; overscroll-behavior: contain; touch-action: pan-y; background: #2a0819; color: #fff0f4; padding: 0 16px calc(36px + env(safe-area-inset-bottom)); transform: translateY(100%); visibility: hidden; transition: transform .42s cubic-bezier(.2, .8, .2, 1), visibility 0s .42s; }
  #liste[hidden] { display: none; } #liste:not(.la) { pointer-events: none; }
  #liste.la { transform: none; visibility: visible; transition: transform .42s cubic-bezier(.2, .8, .2, 1), visibility 0s; }
  #liste header { position: sticky; top: 0; z-index: 1; padding: calc(14px + env(safe-area-inset-top)) 0 12px; background: #2a0819; display: flex; align-items: center; justify-content: space-between; gap: 12px; max-width: 760px; margin: 0 auto 6px; } #liste h1 { margin: 0; font-size: 28px; line-height: 1.15; font-weight: 700; }
  #fermer { flex: none; width: 44px; height: 44px; padding: 12px; border: 0; border-radius: 50%; background: #4d1631; color: #fff; cursor: pointer; }
  #cartes { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 20px 14px; align-items: start; max-width: 760px; margin: 0 auto; }
  #cartes button { display: block; padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; transition: transform .2s; } #cartes button:active { transform: scale(.97); }
  #cartes .im { display: grid; place-items: center; aspect-ratio: 9 / 15; border-radius: 18px; overflow: hidden; background: #4d1631; color: #ff8fab; font-size: 44px; } #cartes img { width: 100%; height: 100%; object-fit: cover; display: block; }
  #cartes b { display: block; margin-top: 9px; font-size: 16px; line-height: 1.25; font-weight: 600; } #cartes span { display: block; margin-top: 2px; font-size: 14px; color: #e3a9bd; }
  #liste button:focus-visible, #arch:focus-visible, #retour:focus-visible { outline: 3px solid #ff8fab; outline-offset: 3px; border-radius: 18px; }
  @media (prefers-reduced-motion: reduce) { #liste, #liste.la { transition: none; } }`;
  document.head.append(style);
  const el = (tag, attrs, html = '') => { const n = document.createElement(tag); for (const k in attrs) n.setAttribute(k, attrs[k]); n.innerHTML = html; return n; };
  const btn = el('button', { id: 'arch', 'aria-label': 'Toutes tes surprises' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>');
  const retour = el('button', { id: 'retour', 'aria-label': 'Retour à la liste', hidden: '' }, '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 5-7 7 7 7"/></svg>');
  const liste = el('section', { id: 'liste', 'aria-label': 'Toutes tes surprises', inert: '', hidden: '' }, '<header><h1>Toutes tes surprises</h1><button id="fermer" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button></header><div id="cartes"></div>');
  document.body.append(btn, retour, liste);
  const cartes = liste.querySelector('#cartes');

  const titre = t => { t = String(t || 'Surprise').replace(/\s*\([^)]*\)/g, '').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };
  const jour = (s, now) => {
    const d = new Date(s), a = new Date(now), opt = { day: 'numeric', month: 'long' };
    if (d.toDateString() === a.toDateString()) return "Aujourd'hui";
    if (d.getFullYear() !== a.getFullYear()) opt.year = 'numeric';
    return d.toLocaleDateString('fr-FR', opt);
  };
  function remplir() {
    const now = V.maintenant(), vues = V.parues().reverse(); // la plus récente en premier
    cartes.replaceChildren(...vues.map((it, i) => {
      const b = el('button', { type: 'button', 'data-id': it.id }), im = el('div', { class: 'im' }), t = document.createElement('b'), d = document.createElement('span');
      const img = new Image(), src = ['vignette.jpg', 'photo.jpg']; img.alt = ''; img.loading = i < 6 ? 'eager' : 'lazy'; img.decoding = 'async';
      img.onerror = () => { const s = src.shift(); if (s) img.src = V.dossier(it) + s; else im.textContent = '♥'; }; img.onerror(); im.append(img);
      t.textContent = titre(it.title); const j = jour(it.showAt, now); d.textContent = i ? j : j === "Aujourd'hui" ? j : `${j}, en ce moment`;
      b.append(im, t, d); b.addEventListener('click', () => (i ? revoir(it) : aller(0))); return b;
    }));
  }

  // 0 = œuvre du jour, 1 = liste, 2 = œuvre revue ; chaque étape est une entrée de l'historique
  let etape = 0, range = 0;
  function poser(n, id) {
    etape = n; const it = n === 2 && V.parues().find(x => x.id === id);
    if (n === 1) remplir();
    // fermée, la liste est retirée de la page : sinon certains téléphones lui donnent encore les touchers destinés à l'œuvre
    clearTimeout(range); if (n === 1) { liste.hidden = false; liste.offsetHeight; } else range = setTimeout(() => { liste.hidden = true; }, 450);
    liste.classList.toggle('la', n === 1); liste.inert = n !== 1; retour.hidden = n !== 2; btn.style.display = n === 2 ? 'none' : '';
    if (it) V.revoir(it); else if (n === 0) V.revenir();
  }
  const revoir = it => { history.pushState({ arch: 2, id: it.id }, ''); poser(2, it.id); };
  const aller = n => { if (etape > n) history.go(n - etape); };
  addEventListener('popstate', e => poser(e.state?.arch || 0, e.state?.id));
  if (history.state?.arch) history.replaceState(null, ''); // page rechargée : on repart de l'œuvre du jour
  btn.addEventListener('click', e => { e.stopPropagation(); if (etape) return; history.pushState({ arch: 1 }, ''); poser(1); liste.scrollTop = 0; });
  retour.addEventListener('click', () => aller(1));
  liste.querySelector('#fermer').addEventListener('click', () => aller(0));
  addEventListener('keydown', e => { if (e.key === 'Escape' && etape) aller(etape - 1); });
  V.nouvelle = () => { if (etape) aller(0); }; // une nouvelle surprise vient de paraître : on la montre
})();

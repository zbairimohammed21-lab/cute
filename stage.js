// Affiche l'œuvre du moment : la dernière de art/live/index.json dont l'heure "showAt"
// (heure locale du téléphone, ex. "2026-12-18T06:00") est passée. Change toute seule à l'heure prévue.
//
// Aperçu local (avec `node tools/art.mjs preview`) :
//   fleurs.html?preview=<id>             montre une œuvre des brouillons / de la file d'attente
//   fleurs.html?at=2026-12-18T06:00      simule l'heure du téléphone (ce qu'elle verra à ce moment-là)
(() => {
  const qs = new URLSearchParams(location.search);
  const PREVIEW_ID = qs.get('preview');
  const AT = qs.get('at');
  const t0 = Date.now(), atMs = AT ? new Date(AT).getTime() : null;
  const now = () => atMs ? atMs + (Date.now() - t0) : Date.now();
  const stage = document.getElementById('stage');
  let items = [], shownKey = null, revue = null, derniere = null; // revue : œuvre rouverte depuis l'archive

  // iPhone, depuis l'écran d'accueil : sans ceci, les touchers n'arrivent pas à l'œuvre (constaté le 25/12/2026, à ne pas retirer).
  // La page et l'œuvre écoutent les touchers, et un point invisible bouge 4 fois par seconde, pour que l'iPhone garde ses zones de toucher à jour.
  (() => {
    const rien = () => {}, ecouter = w => { for (const k of ['pointerdown', 'pointercancel', 'touchstart']) w.addEventListener(k, rien, { capture: true, passive: true }); };
    ecouter(window);
    let vu = null, n = 0, point = null;
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) {
      point = document.createElement('div'); point.id = 'reveil'; point.setAttribute('aria-hidden', 'true');
      point.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(14px + env(safe-area-inset-bottom));height:80px;z-index:9;opacity:.01;color:transparent;font-size:14px;overflow:hidden;pointer-events:none';
      document.body.append(point);
    }
    setInterval(() => {
      try {
        const w = document.getElementById('art')?.contentWindow, d = w?.document;
        if (d?.body && d !== vu && w.location.href !== 'about:blank') { vu = d; ecouter(w); }
      } catch (_) {}
      if (point) point.textContent = String(n = (n + 1) % 1000);
    }, 250);
  })();

  function banner(text) {
    const b = document.createElement('div');
    b.id = 'preview'; b.textContent = text;
    document.body.append(b);
  }

  function fitAscii(pre) {
    const lines = pre.textContent.split('\n');
    const cols = Math.max(1, ...lines.map(l => [...l].length));
    const box = stage.firstElementChild;
    const cs = getComputedStyle(box);
    const w = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const h = box.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    pre.style.fontSize = Math.max(5, Math.min(24, w / (cols * 0.62), h / (lines.length * 1.18))) + 'px';
  }

  async function show(base, type) {
    const key = base + type;
    if (key === shownKey) return;
    shownKey = key;
    if (type === 'ascii') {
      const box = document.createElement('div'); box.id = 'ascii';
      const pre = document.createElement('pre');
      box.append(pre); stage.replaceChildren(box);
      try { pre.textContent = (await (await fetch(base + 'art.txt', { cache: 'no-cache' })).text()).replace(/\s+$/, ''); }
      catch (_) { pre.textContent = '♡'; }
      fitAscii(pre);
    } else {
      const f = document.createElement('iframe');
      f.id = 'art'; f.title = 'Pour toi'; f.src = base + 'art.html' + (qs.has('skip') ? '?skip' : ''); // &skip : saute l'animation d'entrée (tests)
      stage.replaceChildren(f);
    }
  }

  function current() {
    const t = now();
    const ok = items.filter(i => new Date(i.showAt).getTime() <= t);
    return ok.length ? ok[ok.length - 1] : items[0];
  }

  // &plan=… (Atelier seulement) : œuvres de la file à ajouter à la simulation, [{id,type,showAt,dir}]
  let extra = [];
  try { if (qs.get('plan')) extra = JSON.parse(decodeURIComponent(escape(atob(qs.get('plan'))))); } catch (_) {}

  async function refresh(refetch) {
    if (refetch || !items.length) {
      try {
        const r = await fetch('art/live/index.json', { cache: 'no-cache' });
        if (r.ok) items = [...await r.json(), ...extra].sort((a, b) => a.showAt < b.showAt ? -1 : 1);
      } catch (_) { /* hors ligne : on garde la liste connue */ }
    }
    const it = current();
    if (!it) return;
    if (revue) { // elle regarde une ancienne œuvre : on ne la coupe que si une nouvelle vient de paraître
      if (it.id === derniere) return;
      revue = null;
    }
    const nouvelle = derniere && it.id !== derniere; derniere = it.id;
    show(dossier(it), it.type);
    if (nouvelle) window.Vitrine?.nouvelle?.();
  }
  const dossier = it => `art/${it.dir || 'live'}/${it.id}/`;

  addEventListener('resize', () => { const pre = stage.querySelector('pre'); if (pre) fitAscii(pre); });

  if (PREVIEW_ID) {
    fetch('art/_lookup?id=' + encodeURIComponent(PREVIEW_ID)).then(r => r.json()).then(x => {
      show(x.base, x.type);
      banner(`APERÇU · ${PREVIEW_ID} · ${x.where}${x.date ? ' · prévue le ' + x.date : ''}`);
    }).catch(() => banner(`APERÇU : « ${PREVIEW_ID} » introuvable (serveur d'aperçu lancé ?)`));
    return;
  }
  if (AT) banner(`SIMULATION · heure du téléphone : ${AT.replace('T', ' ')}`);

  // pour archive.js : seulement les œuvres déjà parues
  window.Vitrine = {
    maintenant: now, dossier,
    parues: () => items.filter(i => new Date(i.showAt).getTime() <= now()),
    revoir(it) { revue = it.id; show(dossier(it), it.type); },
    revenir() { revue = null; refresh(false); },
  };

  refresh(true);
  setInterval(() => refresh(false), 30000);                                         // bascule pile à l'heure si la page est ouverte
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(true); }); // et en revenant sur l'appli
})();

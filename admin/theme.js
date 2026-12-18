// Thème de l'Atelier : mode (auto / clair / sombre) et couleur d'accent, gardés sur ce téléphone.
// Chargé dans <head> pour éviter un éclair de la mauvaise couleur au démarrage.
// Contrastes vérifiés : texte d'accent sur le fond et texte blanc sur le remplissage ≥ 4,5:1, en clair comme en sombre.
(() => {
  const ACCENTS = {
    rose:     { name: 'Rose',     l: ['#e0306f', '#c81d5e', '#c2185b', 'rgba(224,48,111,.12)'], d: ['#ff5c93', '#d02a66', '#ff8fb3', 'rgba(255,92,147,.16)'] },
    violet:   { name: 'Violet',   l: ['#8e44d9', '#7b2fc9', '#7a2ec8', 'rgba(142,68,217,.12)'], d: ['#bf7cff', '#8a3fd6', '#cf9cff', 'rgba(191,124,255,.18)'] },
    bleu:     { name: 'Bleu',     l: ['#0a74e0', '#0062ce', '#0060c8', 'rgba(10,116,224,.12)'], d: ['#4aa3ff', '#0a6be0', '#7cbcff', 'rgba(74,163,255,.18)'] },
    vert:     { name: 'Vert',     l: ['#13955f', '#0f7a4e', '#0d7348', 'rgba(19,149,95,.12)'],  d: ['#3ad08a', '#13845a', '#6fe0a8', 'rgba(58,208,138,.18)'] },
    ambre:    { name: 'Ambre',    l: ['#d9650b', '#b94f00', '#a84800', 'rgba(217,101,11,.12)'], d: ['#ff9f43', '#b45300', '#ffb870', 'rgba(255,159,67,.18)'] },
    graphite: { name: 'Graphite', l: ['#48484a', '#3a3a3c', '#3a3a3c', 'rgba(72,72,74,.12)'],   d: ['#aeaeb2', '#636366', '#d1d1d6', 'rgba(174,174,178,.2)'] },
  };
  const KEY = 'atelier-theme', mq = matchMedia('(prefers-color-scheme: dark)');
  const get = () => { try { const t = JSON.parse(localStorage.getItem(KEY)) || {}; return { mode: ['auto', 'light', 'dark'].includes(t.mode) ? t.mode : 'auto', accent: ACCENTS[t.accent] ? t.accent : 'rose' }; } catch { return { mode: 'auto', accent: 'rose' }; } };
  function apply() {
    const t = get(), dark = t.mode === 'dark' || (t.mode === 'auto' && mq.matches), root = document.documentElement;
    root.dataset.scheme = dark ? 'dark' : 'light';
    const [a, fill, text, soft] = ACCENTS[t.accent][dark ? 'd' : 'l'];
    root.style.setProperty('--accent', a); root.style.setProperty('--accent-fill', fill);
    root.style.setProperty('--accent-text', text); root.style.setProperty('--accent-soft', soft);
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) { m.removeAttribute('media'); m.content = dark ? '#000000' : '#f2f2f7'; }
  }
  function set(patch) { localStorage.setItem(KEY, JSON.stringify({ ...get(), ...patch })); apply(); }
  mq.addEventListener?.('change', apply);
  window.THEME = { ACCENTS, get, set, apply };
  apply();
})();

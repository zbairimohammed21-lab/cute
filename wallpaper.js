// Bouton discret « fond d'écran » : enregistre l'œuvre affichée en image, au format de l'écran du téléphone.
// L'œuvre peut fournir sa propre image : window.wallpaper = () => canvas (ou Promise<canvas>), sinon on assemble
// ses <canvas> visibles (texte ASCII : redessiné). Partage Android (galerie, « définir comme fond d'écran ») ou téléchargement.
(() => {
  const btn = document.createElement('button');
  btn.id = 'wall'; btn.setAttribute('aria-label', 'Enregistrer en fond d\'écran');
  btn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="3"/><path d="m5 16 4-4 3 3 2-2 5 5"/><circle cx="14.5" cy="7.5" r="1.5"/></svg>';
  document.body.append(btn);
  const toast = txt => {
    const t = document.getElementById('toast'); if (!t) return;
    t.textContent = txt; t.classList.add('show');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 4000);
  };

  // taille réelle de l'écran, en portrait
  function screenSize() {
    const dpr = Math.min(devicePixelRatio || 1, 3);
    let w = screen.width, h = screen.height;
    if (w > h) [w, h] = [h, w];
    return { W: Math.round(w * dpr), H: Math.round(h * dpr) };
  }

  // dessine src en « cover » (remplit tout l'écran, centré)
  function cover(g, src, sw, sh, W, H) {
    const k = Math.max(W / sw, H / sh), w = sw * k, h = sh * k;
    g.drawImage(src, (W - w) / 2, (H - h) / 2, w, h);
  }

  async function capture() {
    const { W, H } = screenSize();
    const out = document.createElement('canvas'); out.width = W; out.height = H;
    const g = out.getContext('2d');
    const frame = document.getElementById('art');
    const asciiBox = document.getElementById('ascii');
    if (frame) {
      const win = frame.contentWindow, doc = frame.contentDocument;
      if (!doc) throw new Error('œuvre inaccessible');
      const bg = win.getComputedStyle(doc.body).backgroundColor;
      g.fillStyle = !bg || bg === 'transparent' || bg === 'rgba(0, 0, 0, 0)' ? '#000' : bg;
      g.fillRect(0, 0, W, H);
      if (typeof win.wallpaper === 'function') {
        const c = await win.wallpaper(W, H);
        cover(g, c, c.width, c.height, W, H);
      } else {
        const vw = win.innerWidth, vh = win.innerHeight;
        const cans = [...doc.querySelectorAll('canvas')].filter(c => c.width && c.height && win.getComputedStyle(c).display !== 'none' && win.getComputedStyle(c).visibility !== 'hidden');
        if (!cans.length) throw new Error('rien à enregistrer');
        // la vue entière, ramenée à l'écran ; chaque canvas à sa place
        const k = Math.max(W / vw, H / vh), ox = (W - vw * k) / 2, oy = (H - vh * k) / 2;
        for (const c of cans) {
          const r = c.getBoundingClientRect();
          g.globalAlpha = +win.getComputedStyle(c).opacity || 1;
          g.drawImage(c, ox + r.left * k, oy + r.top * k, r.width * k, r.height * k);
        }
        g.globalAlpha = 1;
      }
    } else if (asciiBox) {
      const pre = asciiBox.querySelector('pre'), lines = pre.textContent.split('\n');
      const cs = getComputedStyle(pre);
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      const cols = Math.max(1, ...lines.map(l => [...l].length));
      const fs = Math.min(W * .9 / (cols * .62), H * .8 / (lines.length * 1.18));
      g.font = `${fs}px ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'top';
      g.shadowColor = 'rgba(255,120,170,.35)'; g.shadowBlur = fs * .6;
      const top = (H - lines.length * fs * 1.18) / 2, left = (W - cols * fs * .62) / 2;
      lines.forEach((l, i) => g.fillText(l, left, top + i * fs * 1.18));
    } else throw new Error('rien à enregistrer');
    return new Promise((res, rej) => out.toBlob(b => b ? res(b) : rej(new Error('image impossible')), 'image/png'));
  }

  btn.addEventListener('pointerdown', e => e.stopPropagation());
  btn.addEventListener('click', async e => {
    e.stopPropagation();
    btn.classList.add('busy');
    try {
      const blob = await capture();
      const file = new File([blob], `pour-toi-${new Date().toISOString().slice(0, 10)}.png`, { type: 'image/png' });
      if (navigator.canShare?.({ files: [file] })) {
        try { await navigator.share({ files: [file], title: 'Pour toi 🌸' }); toast('Choisis « Galerie » ou « Définir comme fond d\'écran » 🌸'); }
        catch (err) { if (err.name !== 'AbortError') throw err; }
      } else {
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 10000);
        toast('Image enregistrée dans tes téléchargements 🌸');
      }
    } catch (err) { toast('Oups, image impossible pour cette œuvre'); console.warn(err); }
    finally { btn.classList.remove('busy'); }
  });
})();

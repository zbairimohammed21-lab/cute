// Outils de découpage : chaque forme est une feuille de papier avec son ombre et sa tranche claire.
const TAU = Math.PI * 2;
const hasard = g => () => (g = (g * 16807) % 2147483647) / 2147483647;   // tirage fixe : le même livre à chaque fois
function pap(c, col, f, o = 12) {   // o : hauteur de la feuille au-dessus de celle d'en dessous
  c.save(); c.beginPath(); f(c);
  if (o) { c.shadowColor = 'rgba(45,18,25,.38)'; c.shadowBlur = o * c.K * 1.3; c.shadowOffsetX = o * .35 * c.K; c.shadowOffsetY = o * .6 * c.K; }
  c.fillStyle = col; c.fill(); c.shadowColor = 'transparent';
  if (o) { c.clip(); c.lineWidth = 3; c.strokeStyle = 'rgba(255,250,240,.34)'; c.translate(.8, 1.2); c.stroke(); }
  c.restore();
}
const rect = (x, y, w, h, r = 0) => c => r ? c.roundRect(x, y, w, h, r) : c.rect(x, y, w, h);
const rond = (x, y, r, r2 = r) => c => c.ellipse(x, y, r, r2, 0, 0, TAU);
const poly = (...p) => c => { p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); };
const arche = (x, y, w, h) => c => { c.moveTo(x, y); c.lineTo(x, y - h + w / 2); c.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y); c.closePath(); };
const outre = (x, y, w, h) => c => {   // arc outrepassé marocain, en légère pointe
  const r = w * .56, m = x + w / 2, t = y - h + r; c.moveTo(x, y); c.lineTo(x, t + r * .45);
  c.bezierCurveTo(x - w * .1, t - r * .1, x + w * .06, t - r * .82, m, y - h); c.bezierCurveTo(x + w * .94, t - r * .82, x + w * 1.1, t - r * .1, x + w, t + r * .45); c.lineTo(x + w, y); c.closePath();
};
const coeur = (x, y, s) => c => { c.moveTo(x, y + s * .9); c.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .95, y - s * 1.15, x, y - s * .35); c.bezierCurveTo(x + s * .95, y - s * 1.15, x + s * 1.5, y - s * .1, x, y + s * .9); c.closePath(); };
const vague = (y, a, n, bas, ph = 0, x0 = 0, x1 = 1000) => c => { c.moveTo(x0, bas); for (let i = 0; i <= 60; i++) { const u = i / 60; c.lineTo(x0 + (x1 - x0) * u, y + Math.sin(u * n * TAU + ph) * a + Math.sin(u * n * 2.3 * TAU + ph * 2) * a * .35); } c.lineTo(x1, bas); c.closePath(); };
const feuille = (x, y, l, w, a) => c => { const k = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * k - v * s, y + u * s + v * k]; c.moveTo(x, y); c.quadraticCurveTo(...q(l * .45, w), ...q(l, 0)); c.quadraticCurveTo(...q(l * .45, -w), x, y); c.closePath(); };
const etoile = (x, y, r, n = 8, k = .6, a = 0) => c => { for (let i = 0; i < n * 2; i++) { const q = i % 2 ? r * k : r, t = a + i * Math.PI / n; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(t) * q, y + Math.sin(t) * q); } c.closePath(); };
const trait = (c, col, l, f) => { c.save(); c.beginPath(); f(c); c.strokeStyle = col; c.lineWidth = l; c.lineCap = c.lineJoin = 'round'; c.stroke(); c.restore(); };
function trou(c, f, o = 10) {   // découpe à jour, avec la tranche claire autour
  c.save(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); f(c); c.fill(); c.restore();
  c.save(); c.globalCompositeOperation = 'source-atop'; c.beginPath(); f(c); c.lineWidth = 5; c.strokeStyle = 'rgba(255,246,230,.5)'; c.stroke(); c.restore();
}
function briques(c, x, y, w, h, col = 'rgba(120,35,25,.16)', bw = 26, bh = 10) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.globalCompositeOperation = 'source-atop'; c.strokeStyle = col; c.lineWidth = 1.6; c.beginPath();
  for (let j = 0, v = y; v < y + h; v += bh, j++) { c.moveTo(x, v); c.lineTo(x + w, v); for (let u = x + (j % 2) * bw / 2; u < x + w; u += bw) { c.moveTo(u, v); c.lineTo(u, v + bh); } }
  c.stroke(); c.restore();
}
// Nous deux. (x, y) = les pieds, s = échelle ; environ 215 de haut à s = 1.
const PEAU = '#eebd98', PEAU2 = '#e4ab85', CHEV = '#2a1a1c';
function visage(c, x, y, joue) {
  for (const k of [-1, 1]) { trait(c, '#3a2020', 2.6, q => q.arc(x + k * 9.5, y + 1, 4, Math.PI * 1.1, Math.PI * 1.9)); c.globalAlpha = .5; c.fillStyle = joue; c.beginPath(); c.ellipse(x + k * 15, y + 8, 5, 3.4, 0, 0, TAU); c.fill(); c.globalAlpha = 1; }
}
function lui(c, x, y, s = 1, { haut = '#8fa6b8', bas = '#6d5647', assis = 0, robe = 0, penche = .05, chev = CHEV, barbe = 1, lun = 1 } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  if (!assis) { if (robe) pap(c, haut, q => { q.moveTo(-32, -140); q.quadraticCurveTo(-42, -60, -44, -6); q.lineTo(44, -6); q.quadraticCurveTo(42, -60, 32, -140); q.closePath(); }, 5);
    else { pap(c, bas, rect(-29, -82, 27, 78, 6), 4); pap(c, bas, rect(2, -82, 27, 78, 6), 4); }
    pap(c, '#3b2a28', rect(-34, -10, 32, 11, 5), 3); pap(c, '#3b2a28', rect(3, -10, 32, 11, 5), 3); }
  pap(c, haut, q => { q.moveTo(-20, -152); q.bezierCurveTo(-46, -150, -44, -110, -40, -76); q.lineTo(40, -76); q.bezierCurveTo(44, -110, 46, -150, 20, -152); q.closePath(); }, 5);
  if (robe) { trait(c, '#f3dca6', 3, q => { q.moveTo(0, -148); q.lineTo(0, -20); }); trait(c, '#f3dca6', 3, q => { q.moveTo(-14, -150); q.quadraticCurveTo(0, -132, 14, -150); }); }
  c.translate(0, -152); c.rotate(penche); pap(c, PEAU2, rect(-9, -10, 18, 20, 6), 0);
  pap(c, PEAU, rond(0, -32, 27, 30), 5);
  if (barbe) pap(c, chev, q => { q.moveTo(-27, -34); q.bezierCurveTo(-26, -14, -20, 3, 0, 4); q.bezierCurveTo(20, 3, 26, -14, 27, -34); q.bezierCurveTo(23, -22, 18, -20, 10, -20); q.quadraticCurveTo(0, -24, -10, -20); q.bezierCurveTo(-18, -20, -23, -22, -27, -34); q.closePath(); }, 2);
  trait(c, barbe ? PEAU : '#a5564c', 3.4, q => q.arc(0, -13, 6, .25, Math.PI - .25));
  pap(c, chev, q => { q.moveTo(-28, -36); q.bezierCurveTo(-38, -66, -18, -76, -2, -72); q.bezierCurveTo(16, -80, 38, -66, 28, -36); q.quadraticCurveTo(25, -50, 12, -53); q.quadraticCurveTo(-10, -48, -20, -52); q.quadraticCurveTo(-26, -46, -28, -36); q.closePath(); }, 4);
  visage(c, 0, -36, '#e58a78'); if (lun) for (const k of [-1, 1]) trait(c, '#4a3a3c', 2.4, q => q.roundRect(k * 10.5 - 8.5, -43, 17, 14, 6)); if (lun) trait(c, '#4a3a3c', 2.2, q => { q.moveTo(-2, -37); q.lineTo(2, -37); });
  c.restore();
}
function elle(c, x, y, s = 1, { haut = '#8a5a4a', bas = '#b9a08c', assis = 0, robe = 0, penche = -.09, or = '#f3dca6', chev = CHEV } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s);
  c.save(); c.translate(0, -138); c.rotate(penche); pap(c, chev, q => { q.moveTo(-26, -40); q.bezierCurveTo(-46, -10, -30, 14, -42, 52); q.bezierCurveTo(-24, 66, 24, 66, 42, 52); q.bezierCurveTo(30, 14, 46, -10, 26, -40); q.closePath(); }, 5); c.restore();
  if (!assis) { pap(c, robe ? haut : bas, q => { q.moveTo(-22, -92); q.quadraticCurveTo(-34, -46, robe ? -48 : -36, -5); q.quadraticCurveTo(0, 3, robe ? 48 : 36, -5); q.quadraticCurveTo(34, -46, 22, -92); q.closePath(); }, 5); if (robe) trait(c, or, 4, q => { q.moveTo(-45, -12); q.quadraticCurveTo(0, -4, 45, -12); }); }
  pap(c, haut, q => { q.moveTo(-15, -138); q.bezierCurveTo(-37, -136, -35, -104, -26, -74); q.lineTo(26, -74); q.bezierCurveTo(35, -104, 37, -136, 15, -138); q.closePath(); }, 5);
  if (robe) { trait(c, or, 3.4, q => { q.moveTo(0, -134); q.lineTo(0, -14); }); pap(c, or, rect(-25, -90, 50, 9, 3), 2); }
  c.translate(0, -138); c.rotate(penche); pap(c, PEAU2, rect(-7, -10, 14, 18, 6), 0); pap(c, PEAU, rond(0, -30, 25, 28), 4);
  pap(c, chev, q => { q.moveTo(-28, -14); q.bezierCurveTo(-40, -52, -22, -68, 0, -67); q.bezierCurveTo(24, -68, 40, -52, 28, -14); q.bezierCurveTo(27, -36, 16, -48, -4, -53); q.bezierCurveTo(-14, -44, -25, -34, -28, -14); q.closePath(); }, 4);
  visage(c, 0, -29, '#ec7f83'); trait(c, '#c2474f', 3, q => q.arc(0, -19, 5.5, .2, Math.PI - .2));
  c.restore();
}

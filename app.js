// ---- Message du jour (à remplacer par tes vrais messages) ----
const MESSAGES = [
  "Tu me fais sourire sans même essayer 🌸",
  "Une petite fleur pour illuminer ta journée 🌷",
  "Je pense à toi, comme chaque jour 💗",
  "T'es la plus jolie des surprises 🌼",
  "Aujourd'hui, je te souhaite plein de douceur ✨",
];
const today = new Date();
const dayIndex = Math.floor(today.getTime() / 86400000);
document.getElementById('msg').textContent = MESSAGES[dayIndex % MESSAGES.length];
document.getElementById('date').textContent = today.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
setTimeout(() => document.getElementById('card').classList.add('show'), 50);

// ---- Fleurs ----
const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
let W, H, dpr;
function resize() {
  dpr = window.devicePixelRatio || 1;
  W = innerWidth; H = innerHeight;
  canvas.width = W * dpr; canvas.height = H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
addEventListener('resize', resize); resize();

const PALETTES = [
  ['#ff8fb1', '#ffc2d6'], ['#ffb347', '#ffd9a0'], ['#b79cff', '#dcd0ff'],
  ['#ff6f91', '#ffb3c6'], ['#fff1a8', '#ffd45e'],
];
const flowers = [];
function addFlower(x, delay = 0) {
  const p = PALETTES[Math.floor(Math.random() * PALETTES.length)];
  flowers.push({
    x, baseY: H + 10, topY: H * (0.35 + Math.random() * 0.4),
    size: 16 + Math.random() * 18, petals: 5 + Math.floor(Math.random() * 3),
    c1: p[0], c2: p[1], t: -delay, sway: Math.random() * 6.28,
  });
}
const ease = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

function drawFlower(f, time) {
  if (f.t <= 0) return;
  const grow = ease(f.t / 1.6);
  const bloom = ease((f.t - 1.2) / 1.2);
  const sw = Math.sin(time * 1.2 + f.sway) * 6 * grow;
  const hx = f.x + sw, hy = f.baseY + (f.topY - f.baseY) * grow;
  // tige
  ctx.strokeStyle = '#7bbf8a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(f.x, f.baseY);
  ctx.quadraticCurveTo(f.x, (f.baseY + hy) / 2, hx, hy); ctx.stroke();
  if (bloom <= 0) return;
  // pétales
  const r = f.size * bloom;
  for (let i = 0; i < f.petals; i++) {
    const a = (i / f.petals) * Math.PI * 2 + time * 0.2;
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(a);
    const g = ctx.createRadialGradient(0, -r * .6, 1, 0, -r * .6, r);
    g.addColorStop(0, f.c2); g.addColorStop(1, f.c1);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, -r * .7, r * .45, r * .8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#ffd45e'; ctx.beginPath(); ctx.arc(hx, hy, r * .3, 0, Math.PI * 2); ctx.fill();
}

// Fleurs d'intro
const n = Math.max(6, Math.floor(W / 55));
for (let i = 0; i < n; i++) addFlower((i + 0.5) * (W / n) + (Math.random() - .5) * 20, i * 0.12);

// Pétales qui tombent
const petals = Array.from({ length: 22 }, () => ({
  x: Math.random() * W, y: Math.random() * H, s: 4 + Math.random() * 5,
  v: 20 + Math.random() * 30, ph: Math.random() * 6.28,
}));

addEventListener('pointerdown', e => {
  for (let i = 0; i < 3; i++) addFlower(e.clientX + (Math.random() - .5) * 50, i * 0.1);
});

let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  const time = now / 1000;
  ctx.clearRect(0, 0, W, H);
  for (const p of petals) {
    p.y += p.v * dt; p.x += Math.sin(time + p.ph) * 12 * dt;
    if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
    ctx.fillStyle = 'rgba(255,170,200,.7)';
    ctx.beginPath(); ctx.ellipse(p.x, p.y, p.s, p.s * .6, time + p.ph, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of flowers) { f.t += dt; drawFlower(f, time); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- PWA ----
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
